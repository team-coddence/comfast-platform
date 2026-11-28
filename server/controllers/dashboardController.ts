import { Response } from "express";
import { WorkspaceRequest } from "../middlewares/workspaceMiddleware.js";
import { Post } from "../models/Post.js";
import { Account } from "../models/Account.js";
import { Generation } from "../models/Generation.js";
import { handle } from "../utils/apiError.js";
import { getEffectivePlan, startOfMonth, zonedDate, zonedMidnight } from "../services/subscriptionService.js";

// Figures behind the dashboard's metric cards, for the active workspace.

const PERIODS = ["week", "month", "year", "all"] as const;
type Period = (typeof PERIODS)[number];

const DAY_MS = 24 * 60 * 60 * 1000;

const periodStart = (period: Period, now = new Date()): Date | null => {
    const { year, monthIndex, day } = zonedDate(now);
    switch (period) {
        case "all": return null;
        case "year": return zonedMidnight(year, 0, 1);
        case "month": return zonedMidnight(year, monthIndex, 1);
        case "week": {
            // Weeks start on Monday, as in fr-FR calendars.
            const weekday = (new Date(Date.UTC(year, monthIndex, day)).getUTCDay() + 6) % 7;
            return zonedMidnight(year, monthIndex, day - weekday);
        }
    }
}

// GET /api/v1/dashboard/stats?period=week|month|year|all
export const getDashboardStats = handle(async (req: WorkspaceRequest, res: Response) => {
    const period: Period = (PERIODS as readonly string[]).includes(String(req.query.period)) ? req.query.period as Period : "month";
    const workspace = req.workspace._id;
    const from = periodStart(period);
    const inPeriod = from ? { scheduledFor: { $gte: from } } : {};

    const { year, monthIndex, day } = zonedDate();
    const today = zonedMidnight(year, monthIndex, day);
    const tomorrow = new Date(today.getTime() + DAY_MS);

    const [scheduled, scheduledToday, published, failed, drafts, connectedAccounts, aiGenerations, { plan }] = await Promise.all([
        Post.countDocuments({ workspace, status: "scheduled" }),
        Post.countDocuments({ workspace, status: "scheduled", scheduledFor: { $gte: today, $lt: tomorrow } }),
        Post.countDocuments({ workspace, status: "published", ...inPeriod }),
        Post.countDocuments({ workspace, status: "failed", ...inPeriod }),
        Post.countDocuments({ workspace, status: "draft" }),
        Account.countDocuments({ workspace, status: "connected" }),
        Generation.countDocuments({ workspace, createdAt: { $gte: startOfMonth() } }),
        getEffectivePlan(workspace),
    ]);

    res.json({
        period,
        from,
        scheduled,
        scheduledToday,
        published,
        failed,
        drafts,
        connectedAccounts,
        connectedAccountsLimit: plan.limits?.socialAccounts ?? null,
        aiGenerationsThisMonth: aiGenerations,
        aiGenerationsLimit: plan.limits?.aiGenerationsPerMonth ?? null,
        plan: { code: plan.code, name: plan.name },
    });
});
