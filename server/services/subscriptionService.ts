import { Plan } from "../models/Plan.js";
import { Subscription } from "../models/Subscription.js";
import { Account } from "../models/Account.js";
import { Post } from "../models/Post.js";
import { Generation } from "../models/Generation.js";
import { WorkspaceMember } from "../models/WorkspaceMember.js";
import { Invitation } from "../models/Invitation.js";
import { Workspace } from "../models/Workspace.js";
import { User } from "../models/User.js";
import { ApiError } from "../utils/apiError.js";
import { notify, notifySuperAdmins } from "./notificationService.js";
import { sendSubscriptionActivatedEmail } from "./emailService.js";

// Plans, the workspace's effective plan, usage counters and quota checks.
//
// A workspace with no active subscription is on the default (free) plan, so a
// missing Subscription document is the normal state, not an error.

export const TIMEZONE = "Africa/Porto-Novo";

// Seeded once when the collection is empty; a superadmin edits them afterwards.
// Prices are whole FCFA.
export const DEFAULT_PLANS = [
    {
        code: "starter", name: "Starter", sortOrder: 1, isDefault: true,
        description: "Pour démarrer avec la planification de vos publications.",
        priceMonthly: 0, priceYearly: 0,
        limits: { socialAccounts: 2, postsPerMonth: 10, aiGenerationsPerMonth: 5, members: 1 },
        features: ["2 comptes sociaux", "10 publications par mois", "5 générations IA par mois", "Tableau de bord"],
    },
    {
        code: "professional", name: "Professional", sortOrder: 2, highlighted: true,
        description: "Tout ce qu'il faut pour développer et automatiser votre présence.",
        priceMonthly: 10_000, priceYearly: 100_000,
        limits: { socialAccounts: null, postsPerMonth: null, aiGenerationsPerMonth: 200, members: 3 },
        features: ["Comptes sociaux illimités", "Publications illimitées", "200 générations IA par mois", "3 membres", "Support prioritaire"],
    },
    {
        code: "organization", name: "Organization", sortOrder: 3,
        description: "Pour les équipes et agences qui gèrent plusieurs marques.",
        priceMonthly: 35_000, priceYearly: 350_000,
        limits: { socialAccounts: null, postsPerMonth: null, aiGenerationsPerMonth: null, members: 10 },
        features: ["Tout Professional", "10 membres", "Générations IA illimitées", "Support dédié"],
    },
];

/** Idempotent: inserts the default plans only when none exist yet. */
export const ensureDefaultPlans = async () => {
    if (await Plan.estimatedDocumentCount() > 0) return;
    await Plan.insertMany(DEFAULT_PLANS);
}

export const getDefaultPlan = async () => {
    const plan = await Plan.findOne({ isDefault: true }) ?? await Plan.findOne().sort({ priceMonthly: 1 });
    if (plan) return plan;
    await ensureDefaultPlans();
    return (await Plan.findOne({ isDefault: true }))!;
}

/** The calendar date of `now` in the platform timezone. */
export const zonedDate = (now = new Date()) => {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
    const get = (type: string) => Number(parts.find((p) => p.type === type)!.value);
    return { year: get("year"), monthIndex: get("month") - 1, day: get("day") };
}

/** First instant of the current month in the platform timezone. */
export const startOfMonth = (now = new Date()) => {
    const { year, monthIndex } = zonedDate(now);
    return zonedMidnight(year, monthIndex, 1);
}

export const startOfNextMonth = (now = new Date()) => {
    const { year, monthIndex } = zonedDate(now);
    return zonedMidnight(year, monthIndex + 1, 1);
}

/** Offset of TIMEZONE from UTC at `date`, in ms. */
const tzOffsetMs = (date: Date) => {
    const asLocal = new Date(date.toLocaleString("en-US", { timeZone: TIMEZONE }));
    const asUtc = new Date(date.toLocaleString("en-US", { timeZone: "UTC" }));
    return asLocal.getTime() - asUtc.getTime();
}

/** Midnight of the given calendar day in TIMEZONE. Overflowing months/days roll over, as with Date.UTC. */
export const zonedMidnight = (year: number, monthIndex: number, day: number) => {
    const utcGuess = new Date(Date.UTC(year, monthIndex, day));
    return new Date(utcGuess.getTime() - tzOffsetMs(utcGuess));
}

const addPeriod = (from: Date, cycle: string) => {
    const end = new Date(from);
    if (cycle === "yearly") end.setFullYear(end.getFullYear() + 1);
    else end.setMonth(end.getMonth() + 1);
    return end;
}

/** The workspace's active subscription, expiring it lazily once its period has ended. */
export const getActiveSubscription = async (workspaceId: any) => {
    const subscription = await Subscription.findOne({ workspace: workspaceId, status: "active" })
        .sort({ activatedAt: -1 })
        .populate("plan");
    if (!subscription) return null;
    if (subscription.currentPeriodEnd && subscription.currentPeriodEnd.getTime() < Date.now()) {
        subscription.status = "expired";
        await subscription.save();
        return null;
    }
    return subscription;
}

export const getEffectivePlan = async (workspaceId: any) => {
    const subscription = await getActiveSubscription(workspaceId);
    const plan = (subscription?.plan as any) ?? await getDefaultPlan();
    return { plan, subscription };
}

export type QuotaKind = "socialAccounts" | "postsPerMonth" | "aiGenerationsPerMonth" | "members";

export const getUsage = async (workspaceId: any) => {
    const monthStart = startOfMonth();
    const [socialAccounts, postsPerMonth, aiGenerationsPerMonth, members, pendingInvites] = await Promise.all([
        Account.countDocuments({ workspace: workspaceId, status: "connected" }),
        Post.countDocuments({ workspace: workspaceId, createdAt: { $gte: monthStart } }),
        Generation.countDocuments({ workspace: workspaceId, createdAt: { $gte: monthStart } }),
        WorkspaceMember.countDocuments({ workspace: workspaceId }),
        Invitation.countDocuments({ workspace: workspaceId, status: "pending", expiresAt: { $gt: new Date() } }),
    ]);
    // Pending invitations hold a seat: otherwise a workspace at its limit could
    // send unlimited invites and exceed it once they are accepted.
    return { socialAccounts, postsPerMonth, aiGenerationsPerMonth, members: members + pendingInvites };
}

const QUOTA_MESSAGES: Record<QuotaKind, (limit: number) => string> = {
    socialAccounts: (l) => `Votre offre permet de connecter ${l} compte(s) social(aux). Passez à une offre supérieure pour en ajouter.`,
    postsPerMonth: (l) => `Votre offre permet ${l} publication(s) par mois. Passez à une offre supérieure pour continuer.`,
    aiGenerationsPerMonth: (l) => `Votre offre permet ${l} génération(s) IA par mois. Passez à une offre supérieure pour continuer.`,
    members: (l) => `Votre offre permet ${l} membre(s) dans l'espace de travail. Passez à une offre supérieure pour inviter plus de monde.`,
};

/** Throws 402 `quota_exceeded` when the workspace is at its plan's limit for `kind`. */
export const assertQuota = async (workspaceId: any, kind: QuotaKind) => {
    const { plan } = await getEffectivePlan(workspaceId);
    const limit = plan.limits?.[kind];
    if (limit === null || limit === undefined) return;
    const used = (await getUsage(workspaceId))[kind];
    if (used >= limit) {
        throw new ApiError(402, "quota_exceeded", QUOTA_MESSAGES[kind](limit), { quota: kind, limit, used, plan: plan.code });
    }
}

/** What GET /subscription returns: plan, subscription, pending request and usage against limits. */
export const getSubscriptionOverview = async (workspaceId: any) => {
    const [{ plan, subscription }, usage, pending] = await Promise.all([
        getEffectivePlan(workspaceId),
        getUsage(workspaceId),
        Subscription.findOne({ workspace: workspaceId, status: "pending" }).populate("plan"),
    ]);
    const quotas = (Object.keys(usage) as QuotaKind[]).reduce((acc, kind) => {
        acc[kind] = { used: usage[kind], limit: plan.limits?.[kind] ?? null };
        return acc;
    }, {} as Record<QuotaKind, { used: number; limit: number | null }>);
    return { plan, subscription, pendingRequest: pending, usage: quotas, periodResetsAt: startOfNextMonth() };
}

/** A member asks for a paid plan; a superadmin confirms payment and activates it. */
export const requestUpgrade = async (workspace: any, user: any, planCode: unknown, billingCycle: unknown) => {
    const cycle = billingCycle === "yearly" ? "yearly" : "monthly";
    const plan = await Plan.findOne({ code: String(planCode ?? "").toLowerCase(), isActive: true });
    if (!plan) throw new ApiError(404, "plan_not_found", "Cette offre n'existe pas ou n'est plus disponible.");
    if (plan.isDefault || plan.priceMonthly === 0) {
        throw new ApiError(400, "plan_is_free", "Cette offre est gratuite : aucune souscription n'est nécessaire.");
    }

    const amount = cycle === "yearly" ? plan.priceYearly : plan.priceMonthly;
    // One outstanding request per workspace: a second one replaces the first.
    const subscription = await Subscription.findOneAndUpdate(
        { workspace: workspace._id, status: "pending" },
        { $set: { plan: plan._id, billingCycle: cycle, amount, requestedBy: user._id } },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    ).populate("plan");

    await notifySuperAdmins({
        type: "subscription_requested",
        title: "Nouvelle demande d'abonnement",
        body: `${user.name} demande l'offre ${plan.name} (${cycle === "yearly" ? "annuelle" : "mensuelle"}) pour « ${workspace.name} ».`,
        link: "/admin/subscriptions",
    });
    return subscription;
}

interface ActivationOptions {
    paymentReference?: string;
    note?: string;
}

/** Activates `subscription`, ending any other active subscription of the same workspace. */
export const activateSubscription = async (subscriptionId: any, admin: any, options: ActivationOptions = {}) => {
    const subscription = await Subscription.findById(subscriptionId).populate("plan");
    if (!subscription) throw new ApiError(404, "subscription_not_found", "Abonnement introuvable.");
    if (subscription.status !== "pending") {
        throw new ApiError(409, "subscription_not_pending", "Seule une demande en attente peut être activée.");
    }

    const now = new Date();
    await Subscription.updateMany(
        { workspace: subscription.workspace, status: "active", _id: { $ne: subscription._id } },
        { $set: { status: "canceled", canceledAt: now } },
    );

    subscription.status = "active";
    subscription.currentPeriodStart = now;
    subscription.currentPeriodEnd = addPeriod(now, subscription.billingCycle);
    subscription.activatedAt = now;
    subscription.activatedBy = admin._id;
    if (options.paymentReference !== undefined) subscription.paymentReference = String(options.paymentReference).slice(0, 200);
    if (options.note !== undefined) subscription.note = String(options.note).slice(0, 1000);
    await subscription.save();

    const plan = subscription.plan as any;
    const workspace = await Workspace.findById(subscription.workspace).select("name owner");
    const recipientIds = [...new Set([subscription.requestedBy, workspace?.owner].filter(Boolean).map(String))];
    const recipients = await User.find({ _id: { $in: recipientIds } }).select("name email");
    for (const recipient of recipients) {
        await notify(recipient._id, {
            type: "subscription_activated",
            title: `Offre ${plan.name} activée`,
            body: `L'offre ${plan.name} est active pour « ${workspace?.name ?? "votre espace"} ».`,
            link: "/settings/billing",
            workspace: subscription.workspace,
        });
        await sendSubscriptionActivatedEmail(recipient.email, recipient.name, plan.name, workspace?.name ?? "", subscription.currentPeriodEnd!);
    }
    return subscription;
}

export const cancelSubscription = async (subscriptionId: any) => {
    const subscription = await Subscription.findById(subscriptionId).populate("plan");
    if (!subscription) throw new ApiError(404, "subscription_not_found", "Abonnement introuvable.");
    if (!["pending", "active"].includes(subscription.status)) {
        throw new ApiError(409, "subscription_already_ended", "Cet abonnement est déjà terminé.");
    }
    subscription.status = "canceled";
    subscription.canceledAt = new Date();
    await subscription.save();

    const plan = subscription.plan as any;
    if (subscription.requestedBy) {
        await notify(subscription.requestedBy, {
            type: "subscription_canceled",
            title: `Offre ${plan?.name ?? ""} annulée`,
            body: "Votre espace est revenu à l'offre gratuite.",
            link: "/settings/billing",
            workspace: subscription.workspace,
        });
    }
    return subscription;
}

/** Superadmin shortcut: puts a workspace on a plan immediately (e.g. after an offline payment). */
export const assignPlan = async (workspaceId: any, planCode: unknown, billingCycle: unknown, admin: any, options: ActivationOptions = {}) => {
    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) throw new ApiError(404, "workspace_not_found", "Espace de travail introuvable.");
    const plan = await Plan.findOne({ code: String(planCode ?? "").toLowerCase() });
    if (!plan) throw new ApiError(404, "plan_not_found", "Cette offre n'existe pas.");
    const cycle = billingCycle === "yearly" ? "yearly" : "monthly";

    // Any outstanding request is superseded by this assignment.
    await Subscription.updateMany({ workspace: workspace._id, status: "pending" }, { $set: { status: "canceled", canceledAt: new Date() } });
    const pending = await Subscription.create({
        workspace: workspace._id, plan: plan._id, status: "pending", billingCycle: cycle,
        amount: cycle === "yearly" ? plan.priceYearly : plan.priceMonthly, requestedBy: admin._id,
    });
    return activateSubscription(pending._id, admin, options);
}
