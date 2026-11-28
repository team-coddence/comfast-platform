import { NextFunction, Response } from "express";
import { WorkspaceRequest } from "./workspaceMiddleware.js";
import { assertQuota, type QuotaKind } from "../services/subscriptionService.js";
import { ApiError, sendError } from "../utils/apiError.js";

/**
 * Rejects the request with 402 `quota_exceeded` when the active workspace has
 * used up its plan's allowance. Must be chained after `resolveWorkspace`.
 */
export const enforceQuota = (kind: QuotaKind) =>
    async (req: WorkspaceRequest, res: Response, next: NextFunction) => {
        try {
            await assertQuota(req.workspace._id, kind);
            next();
        } catch (error) {
            if (error instanceof ApiError) {
                sendError(res, error.status, error.code, error.message, error.details);
                return;
            }
            next(error);
        }
    }
