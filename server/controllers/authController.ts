import crypto from "node:crypto";
import { Request, Response } from "express";
import bcrypt from 'bcrypt'
import { User } from "../models/User.js";
import { EmailToken, type EmailTokenType } from "../models/EmailToken.js";
import { createDefaultWorkspace, ensureWorkspaceForUser } from "../services/workspaceService.js";
import { issueSession, revokeAllSessions, revokeSession, rotateSession } from "../services/tokenService.js";
import { frontendLink, sendPasswordResetEmail, sendVerificationEmail } from "../services/emailService.js";
import { AuthRequest } from "../middlewares/authMiddlewware.js";
import { isGoogleLoginEnabled } from "../config/passport.js";
import { ApiError, handle, validationError } from "../utils/apiError.js";
import { logError } from "../utils/redact.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 30 * 60 * 1000;

/** The user as every auth endpoint returns it. Never includes the hash. */
export const serializeUser = (user: any) => ({
    _id: user._id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl ?? null,
    provider: user.provider,
    emailVerified: !!user.emailVerified,
    role: user.role ?? "user",
    status: user.status ?? "active",
    timezone: user.timezone ?? "Africa/Porto-Novo",
    hasPassword: !!user.password,
    createdAt: user.createdAt,
})

const normaliseEmail = (value: unknown) => String(value ?? "").trim().toLowerCase();

const passwordProblems = (password: unknown): string[] => {
    if (typeof password !== "string" || password.length < 8) return ["Le mot de passe doit contenir au moins 8 caractères."];
    const problems: string[] = [];
    if (!/[A-Za-z]/.test(password)) problems.push("Le mot de passe doit contenir au moins une lettre.");
    if (!/\d/.test(password)) problems.push("Le mot de passe doit contenir au moins un chiffre.");
    if (password.length > 128) problems.push("Le mot de passe ne doit pas dépasser 128 caractères.");
    return problems;
}

const isValidTimezone = (tz: string) => {
    try {
        new Intl.DateTimeFormat("fr-FR", { timeZone: tz });
        return true;
    } catch {
        return false;
    }
}

const hashPassword = async (password: string) => bcrypt.hash(password, await bcrypt.genSalt(10));

// --- E-mail tokens -----------------------------------------------------------

const hashToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex");

const createEmailToken = async (userId: any, type: EmailTokenType, ttlMs: number) => {
    // A new link supersedes any earlier unused one of the same kind.
    await EmailToken.updateMany({ user: userId, type, usedAt: null }, { $set: { usedAt: new Date() } });
    const token = crypto.randomBytes(32).toString("base64url");
    await EmailToken.create({ user: userId, type, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + ttlMs) });
    return token;
}

/** Atomically marks the token used and returns its user id, or throws. */
const consumeEmailToken = async (token: unknown, type: EmailTokenType) => {
    if (!token || typeof token !== "string") throw new ApiError(400, "invalid_token", "Ce lien est invalide ou a expiré.");
    const record = await EmailToken.findOneAndUpdate(
        { tokenHash: hashToken(token), type, usedAt: null, expiresAt: { $gt: new Date() } },
        { $set: { usedAt: new Date() } },
    );
    if (!record) throw new ApiError(400, "invalid_token", "Ce lien est invalide ou a expiré.");
    return record.user;
}

const sendVerification = async (user: any) => {
    const token = await createEmailToken(user._id, "verify_email", VERIFY_TTL_MS);
    await sendVerificationEmail(user.email, user.name, frontendLink(`/verify-email/${token}`));
}

// --- Handlers ----------------------------------------------------------------

// POST /api/v1/auth/register
export const registerUser = handle(async (req: Request, res: Response) => {
    const name = String(req.body?.name ?? "").trim();
    const email = normaliseEmail(req.body?.email);
    const { password } = req.body ?? {};

    const details: Record<string, string[]> = {};
    if (!name) details.name = ["Le nom est obligatoire."];
    else if (name.length > 80) details.name = ["Le nom ne doit pas dépasser 80 caractères."];
    if (!EMAIL_PATTERN.test(email)) details.email = ["Adresse e-mail invalide."];
    const problems = passwordProblems(password);
    if (problems.length) details.password = problems;
    if (Object.keys(details).length) throw validationError(details);

    if (await User.exists({ email })) {
        throw new ApiError(409, "email_taken", "Un compte existe déjà avec cette adresse e-mail.", { email: ["Cette adresse est déjà utilisée."] });
    }

    const user = await User.create({ name, email, password: await hashPassword(password) });

    // Deliberately non-fatal. Failing after User.create already succeeded would
    // strand someone who can neither re-register (the email is unique) nor sign
    // in. `resolveWorkspace` repairs the account on its first request.
    let defaultWorkspaceId: string | undefined;
    try {
        const workspace = await createDefaultWorkspace(user);
        defaultWorkspaceId = workspace._id.toString();
    } catch (error) {
        logError(`Default workspace creation failed for user ${user._id}`, error);
    }

    await sendVerification(user);

    const session = await issueSession(user._id.toString(), req);
    res.status(201).json({ ...session, token: session.access, user: serializeUser(user), defaultWorkspaceId });
});

// POST /api/v1/auth/login
export const loginUser = handle(async (req: Request, res: Response) => {
    const email = normaliseEmail(req.body?.email);
    const { password } = req.body ?? {};
    if (!email || typeof password !== "string" || !password) {
        throw validationError({
            ...(!email ? { email: ["L'adresse e-mail est obligatoire."] } : {}),
            ...(!password ? { password: ["Le mot de passe est obligatoire."] } : {}),
        });
    }

    const user = await User.findOne({ email });

    // Accounts created through Google sign-in have no password hash.
    if (!user?.password || !(await bcrypt.compare(password, user.password))) {
        throw new ApiError(401, "invalid_credentials", "Adresse e-mail ou mot de passe incorrect.");
    }
    if (user.status === "suspended") {
        throw new ApiError(403, "account_suspended", "Votre compte est suspendu. Contactez le support.");
    }

    // A bootstrap hint so the client can pick an active workspace without a
    // round trip. GET /workspaces stays authoritative.
    let defaultWorkspaceId: string | undefined;
    try {
        const workspace = await ensureWorkspaceForUser(user);
        defaultWorkspaceId = workspace._id.toString();
    } catch (error) {
        logError(`Workspace resolution failed for user ${user._id}`, error);
    }

    user.lastLoginAt = new Date();
    await user.save();

    const session = await issueSession(user._id.toString(), req);
    res.json({ ...session, token: session.access, user: serializeUser(user), defaultWorkspaceId });
});

// POST /api/v1/auth/token/refresh   { refresh }
export const refreshSession = handle(async (req: Request, res: Response) => {
    const session = await rotateSession(req.body?.refresh, req);
    const user = await User.findById(session.userId);
    if (!user || user.status === "suspended") {
        await revokeAllSessions(session.userId);
        throw new ApiError(401, "invalid_refresh_token", "Votre session a expiré. Veuillez vous reconnecter.");
    }
    res.json({ access: session.access, refresh: session.refresh });
});

// POST /api/v1/auth/logout   { refresh }
export const logoutUser = handle(async (req: Request, res: Response) => {
    await revokeSession(req.body?.refresh);
    res.json({ message: "Vous êtes déconnecté." });
});

// GET /api/v1/auth/me
export const me = handle(async (req: AuthRequest, res: Response) => {
    const user = await User.findById(req.user._id);
    res.json(serializeUser(user));
});

// PATCH /api/v1/auth/me   { name?, timezone?, avatarUrl? }
export const updateMe = handle(async (req: AuthRequest, res: Response) => {
    const { name, timezone, avatarUrl } = req.body ?? {};
    const details: Record<string, string[]> = {};
    const update: Record<string, unknown> = {};

    if (name !== undefined) {
        const trimmed = String(name).trim();
        if (!trimmed) details.name = ["Le nom est obligatoire."];
        else if (trimmed.length > 80) details.name = ["Le nom ne doit pas dépasser 80 caractères."];
        else update.name = trimmed;
    }
    if (timezone !== undefined) {
        if (typeof timezone !== "string" || !isValidTimezone(timezone)) details.timezone = ["Fuseau horaire inconnu."];
        else update.timezone = timezone;
    }
    if (avatarUrl !== undefined) {
        if (avatarUrl !== null && (typeof avatarUrl !== "string" || !/^https:\/\/\S+$/.test(avatarUrl))) details.avatarUrl = ["L'URL de l'avatar doit commencer par https://."];
        else update.avatarUrl = avatarUrl ?? undefined;
    }
    if (Object.keys(details).length) throw validationError(details);

    const user = await User.findByIdAndUpdate(req.user._id, { $set: update }, { returnDocument: 'after' });
    res.json(serializeUser(user));
});

// POST /api/v1/auth/change-password   { currentPassword, newPassword }
export const changePassword = handle(async (req: AuthRequest, res: Response) => {
    const { currentPassword, newPassword } = req.body ?? {};
    const user = await User.findById(req.user._id);
    if (!user) throw new ApiError(401, "token_invalid", "Votre session n'est plus valide. Veuillez vous reconnecter.");

    // Google-only accounts have no password yet and may set one directly.
    if (user.password && !(typeof currentPassword === "string" && await bcrypt.compare(currentPassword, user.password))) {
        throw validationError({ currentPassword: ["Le mot de passe actuel est incorrect."] });
    }
    const problems = passwordProblems(newPassword);
    if (problems.length) throw validationError({ newPassword: problems });

    user.password = await hashPassword(newPassword);
    user.passwordChangedAt = new Date();
    await user.save();

    // Other devices are signed out; this one gets a fresh session because its
    // access token predates passwordChangedAt.
    await revokeAllSessions(user._id.toString());
    const session = await issueSession(user._id.toString(), req);
    res.json({ message: "Mot de passe modifié.", ...session });
});

// POST /api/v1/auth/password-reset   { email }
export const requestPasswordReset = handle(async (req: Request, res: Response) => {
    const email = normaliseEmail(req.body?.email);
    if (!EMAIL_PATTERN.test(email)) throw validationError({ email: ["Adresse e-mail invalide."] });

    const user = await User.findOne({ email, status: "active" });
    if (user) {
        const token = await createEmailToken(user._id, "password_reset", RESET_TTL_MS);
        await sendPasswordResetEmail(user.email, user.name, frontendLink(`/reset-password/${token}`));
    }
    // Same answer whether or not the address exists, so this endpoint cannot be
    // used to find out who has an account.
    res.json({ message: "Si un compte existe avec cette adresse, un e-mail de réinitialisation vient d'être envoyé." });
});

// POST /api/v1/auth/password-reset/confirm   { token, password }
export const confirmPasswordReset = handle(async (req: Request, res: Response) => {
    const { token, password } = req.body ?? {};
    const problems = passwordProblems(password);
    if (problems.length) throw validationError({ password: problems });

    const userId = await consumeEmailToken(token, "password_reset");
    const user = await User.findById(userId);
    if (!user) throw new ApiError(400, "invalid_token", "Ce lien est invalide ou a expiré.");

    user.password = await hashPassword(password);
    user.passwordChangedAt = new Date();
    // Following the e-mailed link proves ownership of the address.
    user.emailVerified = true;
    await user.save();
    await revokeAllSessions(user._id.toString());

    res.json({ message: "Votre mot de passe a été réinitialisé. Vous pouvez vous connecter." });
});

// POST /api/v1/auth/verify-email   { token }
export const verifyEmail = handle(async (req: Request, res: Response) => {
    const userId = await consumeEmailToken(req.body?.token, "verify_email");
    await User.updateOne({ _id: userId }, { $set: { emailVerified: true } });
    res.json({ message: "Votre adresse e-mail est confirmée." });
});

// POST /api/v1/auth/verify-email/resend
export const resendVerification = handle(async (req: AuthRequest, res: Response) => {
    const user = await User.findById(req.user._id);
    if (user?.emailVerified) {
        res.json({ message: "Votre adresse e-mail est déjà confirmée." });
        return;
    }
    await sendVerification(user);
    res.json({ message: "Un nouvel e-mail de confirmation vient d'être envoyé." });
});

// GET /api/v1/auth/providers — which sign-in buttons the client should show.
export const getProviders = (_req: Request, res: Response) => {
    res.json({ password: true, google: isGoogleLoginEnabled() });
};
