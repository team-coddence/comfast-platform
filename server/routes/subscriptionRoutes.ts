import express from "express";
import { protect } from "../middlewares/authMiddlewware.js";
import { resolveWorkspace, requireRole } from "../middlewares/workspaceMiddleware.js";
import { cancelRequest, getSubscription, listPlans, requestSubscription, subscriptionHistory } from "../controllers/subscriptionController.js";

export const planRouter = express.Router();
// Public: the landing page shows the offers before anyone signs in.
planRouter.get('/', listPlans);

const subscriptionRouter = express.Router();

subscriptionRouter.get('/', protect, resolveWorkspace, requireRole("viewer"), getSubscription);
subscriptionRouter.get('/history', protect, resolveWorkspace, requireRole("viewer"), subscriptionHistory);
// Committing the workspace to a paid plan is an admin decision.
subscriptionRouter.post('/request', protect, resolveWorkspace, requireRole("admin"), requestSubscription);
subscriptionRouter.delete('/request', protect, resolveWorkspace, requireRole("admin"), cancelRequest);

export default subscriptionRouter;
