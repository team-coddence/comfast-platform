import express from "express";
import { generateAuthUrl, syncAccounts } from "../controllers/socialAuthController.js";
import { protect } from "../middlewares/authMiddlewware.js";
import { resolveWorkspace, requireRole } from "../middlewares/workspaceMiddleware.js";
import { enforceQuota } from "../middlewares/quota.js";

const socialAuthRouter = express.Router();

// Both provision the workspace's Zernio profile and write Account documents,
// so both are admin-only.
socialAuthRouter.get('/sync', protect, resolveWorkspace, requireRole("admin"), syncAccounts)
// Connecting starts here, so this is where the plan's account limit applies.
socialAuthRouter.get('/:platform/url', protect, resolveWorkspace, requireRole("admin"), enforceQuota("socialAccounts"), generateAuthUrl)

export default socialAuthRouter;
