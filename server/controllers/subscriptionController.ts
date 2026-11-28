import { Request, Response } from "express";
import { WorkspaceRequest } from "../middlewares/workspaceMiddleware.js";
import { Plan } from "../models/Plan.js";
import { Subscription } from "../models/Subscription.js";
import { ApiError, handle } from "../utils/apiError.js";
import { cancelSubscription, getSubscriptionOverview, requestUpgrade } from "../services/subscriptionService.js";

// GET /api/v1/plans — public: the landing and the upgrade modal both list them.
export const listPlans = handle(async (_req: Request, res: Response) => {
    res.json(await Plan.find({ isActive: true }).sort({ sortOrder: 1, priceMonthly: 1 }));
});

// GET /api/v1/subscription — the active workspace's plan, usage and pending request.
export const getSubscription = handle(async (req: WorkspaceRequest, res: Response) => {
    res.json(await getSubscriptionOverview(req.workspace._id));
});

// POST /api/v1/subscription/request   { plan, billingCycle }
export const requestSubscription = handle(async (req: WorkspaceRequest, res: Response) => {
    const subscription = await requestUpgrade(req.workspace, req.user, req.body?.plan, req.body?.billingCycle);
    res.status(201).json({
        subscription,
        message: "Votre demande a été envoyée. Un administrateur activera l'offre dès réception du paiement.",
    });
});

// DELETE /api/v1/subscription/request — withdraw the pending request.
export const cancelRequest = handle(async (req: WorkspaceRequest, res: Response) => {
    const pending = await Subscription.findOne({ workspace: req.workspace._id, status: "pending" });
    if (!pending) throw new ApiError(404, "subscription_not_found", "Aucune demande en attente.");
    await cancelSubscription(pending._id);
    res.status(204).end();
});

// GET /api/v1/subscription/history
export const subscriptionHistory = handle(async (req: WorkspaceRequest, res: Response) => {
    res.json(await Subscription.find({ workspace: req.workspace._id }).sort({ createdAt: -1 }).limit(50).populate("plan", "code name"));
});
