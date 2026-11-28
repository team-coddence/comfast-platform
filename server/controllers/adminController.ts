import { Response } from "express";
import mongoose from "mongoose";
import { AuthRequest } from "../middlewares/authMiddlewware.js";
import { User } from "../models/User.js";
import { Workspace } from "../models/Workspace.js";
import { WorkspaceMember } from "../models/WorkspaceMember.js";
import { Post } from "../models/Post.js";
import { Plan } from "../models/Plan.js";
import { Subscription, SUBSCRIPTION_STATUSES } from "../models/Subscription.js";
import { ApiError, handle, validationError } from "../utils/apiError.js";
import { escapeRegex, paginated, parsePage } from "../utils/pagination.js";
import { activateSubscription, assignPlan, cancelSubscription, startOfMonth } from "../services/subscriptionService.js";
import { revokeAllSessions } from "../services/tokenService.js";
import { isEmailConfigured, sendTestEmail } from "../services/emailService.js";
import { getServiceStatuses } from "../config/env.js";
import { serializeUser } from "./authController.js";
import { redact } from "../utils/redact.js";

// Platform back office. Every route here sits behind protect + requireSuperAdmin.

const invalidId = (label: string) => new ApiError(404, "not_found", `${label} introuvable.`);

/** Monthly-equivalent revenue of a subscription, whole FCFA. */
const monthlyAmount = (sub: { amount: number; billingCycle: string }) =>
    sub.billingCycle === "yearly" ? Math.round(sub.amount / 12) : sub.amount;

// GET /api/v1/admin/stats
export const getAdminStats = handle(async (_req: AuthRequest, res: Response) => {
    const monthStart = startOfMonth();
    const [
        usersTotal, usersNew, usersSuspended, workspacesTotal,
        scheduled, published, failed, publishedThisMonth,
        activeSubs, pendingSubs, plans, recentUsers, pendingRequests,
    ] = await Promise.all([
        User.countDocuments(),
        User.countDocuments({ createdAt: { $gte: monthStart } }),
        User.countDocuments({ status: "suspended" }),
        Workspace.countDocuments(),
        Post.countDocuments({ status: "scheduled" }),
        Post.countDocuments({ status: "published" }),
        Post.countDocuments({ status: "failed" }),
        Post.countDocuments({ status: "published", scheduledFor: { $gte: monthStart } }),
        Subscription.find({ status: "active", currentPeriodEnd: { $gt: new Date() } }).select("plan amount billingCycle"),
        Subscription.countDocuments({ status: "pending" }),
        Plan.find().sort({ sortOrder: 1 }).select("code name isDefault"),
        User.find().sort({ createdAt: -1 }).limit(5),
        Subscription.find({ status: "pending" }).sort({ createdAt: -1 }).limit(5)
            .populate("plan", "code name").populate("workspace", "name").populate("requestedBy", "name email"),
    ]);

    const countsByPlan = new Map<string, number>();
    for (const sub of activeSubs) countsByPlan.set(String(sub.plan), (countsByPlan.get(String(sub.plan)) ?? 0) + 1);
    const paidWorkspaces = activeSubs.length;

    res.json({
        users: { total: usersTotal, newThisMonth: usersNew, suspended: usersSuspended },
        workspaces: { total: workspacesTotal, paid: paidWorkspaces, free: Math.max(0, workspacesTotal - paidWorkspaces) },
        posts: { scheduled, published, failed, publishedThisMonth },
        subscriptions: {
            active: paidWorkspaces,
            pending: pendingSubs,
            byPlan: plans.map((plan) => ({
                code: plan.code,
                name: plan.name,
                // Workspaces with no subscription are on the default plan.
                count: plan.isDefault ? Math.max(0, workspacesTotal - paidWorkspaces) + (countsByPlan.get(String(plan._id)) ?? 0) : countsByPlan.get(String(plan._id)) ?? 0,
            })),
        },
        revenue: { mrr: activeSubs.reduce((sum, sub) => sum + monthlyAmount(sub), 0), currency: "XOF" },
        recentUsers: recentUsers.map(serializeUser),
        pendingRequests,
    });
});

// GET /api/v1/admin/users?search=&status=&role=&ordering=&page=&page_size=
export const listUsers = handle(async (req: AuthRequest, res: Response) => {
    const { search, status, role, ordering } = req.query as Record<string, string | undefined>;
    const filter: Record<string, unknown> = {};
    if (search?.trim()) {
        const pattern = new RegExp(escapeRegex(search.trim()), "i");
        filter.$or = [{ name: pattern }, { email: pattern }];
    }
    if (status === "active" || status === "suspended") filter.status = status;
    if (role === "user" || role === "superadmin") filter.role = role;

    const sortField = ordering?.replace(/^-/, "");
    const sort: Record<string, 1 | -1> = ["name", "email", "createdAt", "lastLoginAt"].includes(sortField ?? "")
        ? { [sortField!]: ordering!.startsWith("-") ? -1 : 1 }
        : { createdAt: -1 };

    const page = parsePage(req);
    const [count, users] = await Promise.all([
        User.countDocuments(filter),
        User.find(filter).sort(sort).skip(page.skip).limit(page.pageSize),
    ]);

    const memberships = await WorkspaceMember.aggregate([
        { $match: { user: { $in: users.map((u) => u._id) } } },
        { $group: { _id: "$user", count: { $sum: 1 } } },
    ]);
    const workspaceCount = new Map(memberships.map((m) => [String(m._id), m.count]));

    res.json(paginated(req, page, count, users.map((user) => ({
        ...serializeUser(user),
        lastLoginAt: user.lastLoginAt ?? null,
        workspaceCount: workspaceCount.get(String(user._id)) ?? 0,
    }))));
});

// PATCH /api/v1/admin/users/:id   { status?, role? }
export const updateUser = handle(async (req: AuthRequest, res: Response) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw invalidId("Utilisateur");
    const { status, role } = req.body ?? {};
    const details: Record<string, string[]> = {};
    if (status !== undefined && !["active", "suspended"].includes(status)) details.status = ["Statut invalide."];
    if (role !== undefined && !["user", "superadmin"].includes(role)) details.role = ["Rôle invalide."];
    if (Object.keys(details).length) throw validationError(details);

    if (String(req.params.id) === String(req.user._id) && (status === "suspended" || role === "user")) {
        throw new ApiError(409, "cannot_modify_self", "Vous ne pouvez pas vous suspendre ni retirer vos propres droits.");
    }

    const update: Record<string, unknown> = {};
    if (status !== undefined) update.status = status;
    if (role !== undefined) update.role = role;
    const user = await User.findByIdAndUpdate(req.params.id, { $set: update }, { returnDocument: 'after' });
    if (!user) throw invalidId("Utilisateur");

    // A suspension takes effect now, not when the refresh token expires.
    if (status === "suspended") await revokeAllSessions(user._id.toString());
    res.json(serializeUser(user));
});

// GET /api/v1/admin/workspaces?search=&page=&page_size=
export const listWorkspaces = handle(async (req: AuthRequest, res: Response) => {
    const { search } = req.query as Record<string, string | undefined>;
    const filter: Record<string, unknown> = {};
    if (search?.trim()) filter.name = new RegExp(escapeRegex(search.trim()), "i");

    const page = parsePage(req);
    const [count, workspaces] = await Promise.all([
        Workspace.countDocuments(filter),
        Workspace.find(filter).sort({ createdAt: -1 }).skip(page.skip).limit(page.pageSize).populate("owner", "name email"),
    ]);
    const ids = workspaces.map((w) => w._id);
    const [members, subs, defaultPlan] = await Promise.all([
        WorkspaceMember.aggregate([{ $match: { workspace: { $in: ids } } }, { $group: { _id: "$workspace", count: { $sum: 1 } } }]),
        Subscription.find({ workspace: { $in: ids }, status: "active", currentPeriodEnd: { $gt: new Date() } }).populate("plan", "code name"),
        Plan.findOne({ isDefault: true }).select("code name"),
    ]);
    const memberCount = new Map(members.map((m) => [String(m._id), m.count]));
    const planByWorkspace = new Map(subs.map((s) => [String(s.workspace), s]));

    res.json(paginated(req, page, count, workspaces.map((w) => {
        const sub = planByWorkspace.get(String(w._id));
        return {
            _id: w._id, name: w.name, color: w.color, isPersonal: w.isPersonal, owner: w.owner, createdAt: w.createdAt,
            memberCount: memberCount.get(String(w._id)) ?? 0,
            plan: sub ? sub.plan : defaultPlan,
            currentPeriodEnd: sub?.currentPeriodEnd ?? null,
        };
    })));
});

// GET /api/v1/admin/subscriptions?status=&page=&page_size=
export const listSubscriptions = handle(async (req: AuthRequest, res: Response) => {
    const { status } = req.query as Record<string, string | undefined>;
    const filter: Record<string, unknown> = {};
    if (status && (SUBSCRIPTION_STATUSES as readonly string[]).includes(status)) filter.status = status;

    const page = parsePage(req);
    const [count, results] = await Promise.all([
        Subscription.countDocuments(filter),
        Subscription.find(filter).sort({ createdAt: -1 }).skip(page.skip).limit(page.pageSize)
            .populate("plan", "code name").populate("workspace", "name")
            .populate("requestedBy", "name email").populate("activatedBy", "name"),
    ]);
    res.json(paginated(req, page, count, results));
});

// POST /api/v1/admin/subscriptions   { workspace, plan, billingCycle?, paymentReference?, note? }
export const createSubscription = handle(async (req: AuthRequest, res: Response) => {
    const { workspace, plan, billingCycle, paymentReference, note } = req.body ?? {};
    if (!mongoose.isValidObjectId(workspace)) throw validationError({ workspace: ["Espace de travail invalide."] });
    if (!plan) throw validationError({ plan: ["L'offre est obligatoire."] });
    const subscription = await assignPlan(workspace, plan, billingCycle, req.user, { paymentReference, note });
    res.status(201).json(subscription);
});

// POST /api/v1/admin/subscriptions/:id/activate   { paymentReference?, note? }
export const activate = handle(async (req: AuthRequest, res: Response) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw invalidId("Abonnement");
    res.json(await activateSubscription(req.params.id, req.user, req.body ?? {}));
});

// POST /api/v1/admin/subscriptions/:id/cancel
export const cancel = handle(async (req: AuthRequest, res: Response) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw invalidId("Abonnement");
    res.json(await cancelSubscription(req.params.id));
});

// --- Plans -------------------------------------------------------------------

const LIMIT_KEYS = ["socialAccounts", "postsPerMonth", "aiGenerationsPerMonth", "members"] as const;

/** Validates a plan body; `partial` for PATCH. Returns the fields to write. */
const readPlanBody = (body: any, partial: boolean) => {
    const details: Record<string, string[]> = {};
    const data: Record<string, unknown> = {};
    const isInt = (v: unknown) => Number.isInteger(v) && (v as number) >= 0;

    if (!partial || body.code !== undefined) {
        const code = String(body.code ?? "").trim().toLowerCase();
        if (!/^[a-z0-9-]{2,30}$/.test(code)) details.code = ["Code invalide (2 à 30 caractères : lettres minuscules, chiffres, tirets)."];
        else data.code = code;
    }
    if (!partial || body.name !== undefined) {
        const name = String(body.name ?? "").trim();
        if (!name) details.name = ["Le nom est obligatoire."];
        else data.name = name.slice(0, 60);
    }
    if (body.description !== undefined) data.description = String(body.description).slice(0, 300);
    for (const key of ["priceMonthly", "priceYearly"] as const) {
        if (!partial || body[key] !== undefined) {
            if (!isInt(body[key])) details[key] = ["Le prix doit être un nombre entier de FCFA, positif ou nul."];
            else data[key] = body[key];
        }
    }
    if (body.limits !== undefined) {
        for (const key of LIMIT_KEYS) {
            const value = body.limits?.[key];
            if (value === undefined) continue;
            if (value !== null && !isInt(value)) details[`limits.${key}`] = ["La limite doit être un entier positif, ou vide pour illimité."];
            else data[`limits.${key}`] = value;
        }
    }
    if (body.features !== undefined) {
        if (!Array.isArray(body.features)) details.features = ["Les avantages doivent être une liste."];
        else data.features = body.features.map((f: unknown) => String(f).trim()).filter(Boolean).slice(0, 12);
    }
    for (const key of ["highlighted", "isActive"] as const) {
        if (body[key] !== undefined) data[key] = body[key] === true;
    }
    if (body.sortOrder !== undefined) data.sortOrder = Number(body.sortOrder) || 0;
    if (Object.keys(details).length) throw validationError(details);
    return data;
}

// GET /api/v1/admin/plans — including inactive ones.
export const listAllPlans = handle(async (_req: AuthRequest, res: Response) => {
    res.json(await Plan.find().sort({ sortOrder: 1, priceMonthly: 1 }));
});

// POST /api/v1/admin/plans
export const createPlan = handle(async (req: AuthRequest, res: Response) => {
    const data = readPlanBody(req.body ?? {}, false);
    if (await Plan.exists({ code: data.code as string })) throw validationError({ code: ["Ce code est déjà utilisé."] });
    const plan = new Plan();
    plan.set(data);
    await plan.save();
    res.status(201).json(plan);
});

// PATCH /api/v1/admin/plans/:id
export const updatePlan = handle(async (req: AuthRequest, res: Response) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw invalidId("Offre");
    const data = readPlanBody(req.body ?? {}, true);
    const plan = await Plan.findById(req.params.id);
    if (!plan) throw invalidId("Offre");
    if (data.code && data.code !== plan.code && await Plan.exists({ code: data.code as string })) {
        throw validationError({ code: ["Ce code est déjà utilisé."] });
    }
    // The free plan is what every workspace without a subscription falls back to.
    if (plan.isDefault && data.isActive === false) {
        throw new ApiError(409, "default_plan_required", "L'offre par défaut ne peut pas être désactivée.");
    }
    plan.set(data);
    await plan.save();
    res.json(plan);
});

// --- System ------------------------------------------------------------------

// GET /api/v1/admin/system — which integrations are configured (values masked).
export const getSystemStatus = handle(async (_req: AuthRequest, res: Response) => {
    res.json({
        database: mongoose.connection.readyState === 1 ? "ok" : "error",
        email: { configured: isEmailConfigured() },
        services: getServiceStatuses().map(({ id, label, required, configured, disables }) => ({ id, label, required, configured, disables: disables ?? null })),
    });
});

// POST /api/v1/admin/system/test-email   { to }
export const testEmail = handle(async (req: AuthRequest, res: Response) => {
    const to = String(req.body?.to ?? req.user.email).trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) throw validationError({ to: ["Adresse e-mail invalide."] });
    if (!isEmailConfigured()) {
        throw new ApiError(503, "smtp_not_configured", "Le SMTP n'est pas configuré : renseignez SMTP_HOST et EMAIL_FROM dans server/.env.");
    }
    try {
        await sendTestEmail(to);
    } catch (error: any) {
        throw new ApiError(502, "smtp_error", `Le serveur SMTP a refusé l'envoi : ${redact(String(error?.message ?? "erreur inconnue")).slice(0, 200)}`);
    }
    res.json({ message: `E-mail de test envoyé à ${to}.` });
});
