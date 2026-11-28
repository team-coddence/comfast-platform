import express from "express";
import { protect, requireSuperAdmin } from "../middlewares/authMiddlewware.js";
import {
    activate, cancel, createPlan, createSubscription, getAdminStats, getSystemStatus, listAllPlans,
    listSubscriptions, listUsers, listWorkspaces, testEmail, updatePlan, updateUser,
} from "../controllers/adminController.js";

// Platform back office: superadmins only, no workspace context.
const adminRouter = express.Router();

adminRouter.use(protect, requireSuperAdmin);

adminRouter.get('/stats', getAdminStats);

adminRouter.get('/users', listUsers);
adminRouter.patch('/users/:id', updateUser);

adminRouter.get('/workspaces', listWorkspaces);

adminRouter.get('/subscriptions', listSubscriptions);
adminRouter.post('/subscriptions', createSubscription);
adminRouter.post('/subscriptions/:id/activate', activate);
adminRouter.post('/subscriptions/:id/cancel', cancel);

adminRouter.get('/plans', listAllPlans);
adminRouter.post('/plans', createPlan);
adminRouter.patch('/plans/:id', updatePlan);

adminRouter.get('/system', getSystemStatus);
adminRouter.post('/system/test-email', testEmail);

export default adminRouter;
