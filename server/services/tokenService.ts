import crypto from "node:crypto";
import { Request } from "express";
import { RefreshToken } from "../models/RefreshToken.js";
import { generateToken } from "../utils/token.js";
import { env } from "../config/env.js";
import { ApiError } from "../utils/apiError.js";

const DAY_MS = 24 * 60 * 60 * 1000;

const randomToken = () => crypto.randomBytes(48).toString("base64url");
export const hashToken = (token: string) => crypto.createHash("sha256").update(token).digest("hex");

export interface Session {
    access: string;
    refresh: string;
}

const clientMeta = (req?: Request) => ({
    userAgent: req?.headers["user-agent"]?.slice(0, 300),
    ip: req?.ip,
})

const storeRefresh = async (userId: string, family: string, req?: Request) => {
    const refresh = randomToken();
    await RefreshToken.create({
        user: userId,
        tokenHash: hashToken(refresh),
        family,
        expiresAt: new Date(Date.now() + env.refreshTokenTtlDays * DAY_MS),
        ...clientMeta(req),
    });
    return refresh;
}

/** A brand-new session (login, register, OAuth callback). */
export const issueSession = async (userId: string, req?: Request): Promise<Session> => {
    const refresh = await storeRefresh(userId, crypto.randomUUID(), req);
    return { access: generateToken(userId), refresh };
}

const invalid = () => new ApiError(401, "invalid_refresh_token", "Votre session a expiré. Veuillez vous reconnecter.");

/**
 * Consumes `presented` and returns a fresh pair in the same family. The
 * single-use guard is the conditional update: of two concurrent refreshes with
 * the same token, exactly one wins.
 */
export const rotateSession = async (presented: unknown, req?: Request): Promise<Session & { userId: string }> => {
    if (!presented || typeof presented !== "string") throw invalid();

    const existing = await RefreshToken.findOne({ tokenHash: hashToken(presented) });
    if (!existing) throw invalid();

    if (existing.revokedAt) {
        // Reuse of a consumed token: assume theft and kill the whole family.
        await RefreshToken.updateMany({ family: existing.family, revokedAt: null }, { $set: { revokedAt: new Date() } });
        throw invalid();
    }
    if (existing.expiresAt.getTime() < Date.now()) throw invalid();

    const refresh = randomToken();
    const claimed = await RefreshToken.findOneAndUpdate(
        { _id: existing._id, revokedAt: null },
        { $set: { revokedAt: new Date(), replacedBy: hashToken(refresh) } },
    );
    if (!claimed) throw invalid();

    const userId = existing.user.toString();
    await RefreshToken.create({
        user: userId,
        tokenHash: hashToken(refresh),
        family: existing.family,
        expiresAt: new Date(Date.now() + env.refreshTokenTtlDays * DAY_MS),
        ...clientMeta(req),
    });

    return { userId, access: generateToken(userId), refresh };
}

/** Logout: revokes the presented token's whole family (this device only). */
export const revokeSession = async (presented: unknown) => {
    if (!presented || typeof presented !== "string") return;
    const existing = await RefreshToken.findOne({ tokenHash: hashToken(presented) });
    if (!existing) return;
    await RefreshToken.updateMany({ family: existing.family, revokedAt: null }, { $set: { revokedAt: new Date() } });
}

/** Signs the user out everywhere, optionally keeping the device that holds `keep`. */
export const revokeAllSessions = async (userId: string, keep?: unknown) => {
    const filter: Record<string, unknown> = { user: userId, revokedAt: null };
    if (keep && typeof keep === "string") {
        const current = await RefreshToken.findOne({ tokenHash: hashToken(keep) });
        if (current) filter.family = { $ne: current.family };
    }
    await RefreshToken.updateMany(filter, { $set: { revokedAt: new Date() } });
}
