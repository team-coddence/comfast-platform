import { Response } from "express";
import mongoose from "mongoose";
import { AuthRequest } from "../middlewares/authMiddlewware.js";
import { Notification } from "../models/Notification.js";
import { ApiError, handle } from "../utils/apiError.js";
import { paginated, parsePage } from "../utils/pagination.js";

// The caller's own notifications. Not workspace-scoped: the bell shows
// everything addressed to the user, whichever workspace it concerns.

// GET /api/v1/notifications?unread=true&page=&page_size=
export const listNotifications = handle(async (req: AuthRequest, res: Response) => {
    const filter: Record<string, unknown> = { user: req.user._id };
    if (req.query.unread === "true") filter.readAt = null;

    const page = parsePage(req);
    const [count, results, unread] = await Promise.all([
        Notification.countDocuments(filter),
        Notification.find(filter).sort({ createdAt: -1 }).skip(page.skip).limit(page.pageSize),
        Notification.countDocuments({ user: req.user._id, readAt: null }),
    ]);
    res.json({ ...paginated(req, page, count, results), unread });
});

// GET /api/v1/notifications/unread-count
export const unreadCount = handle(async (req: AuthRequest, res: Response) => {
    res.json({ unread: await Notification.countDocuments({ user: req.user._id, readAt: null }) });
});

// POST /api/v1/notifications/:id/read
export const markRead = handle(async (req: AuthRequest, res: Response) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(404, "notification_not_found", "Notification introuvable.");
    const notification = await Notification.findOneAndUpdate(
        { _id: req.params.id, user: req.user._id },
        { $set: { readAt: new Date() } },
        { returnDocument: 'after' },
    );
    if (!notification) throw new ApiError(404, "notification_not_found", "Notification introuvable.");
    res.json(notification);
});

// POST /api/v1/notifications/read-all
export const markAllRead = handle(async (req: AuthRequest, res: Response) => {
    const result = await Notification.updateMany({ user: req.user._id, readAt: null }, { $set: { readAt: new Date() } });
    res.json({ updated: result.modifiedCount });
});

// DELETE /api/v1/notifications/:id
export const deleteNotification = handle(async (req: AuthRequest, res: Response) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(404, "notification_not_found", "Notification introuvable.");
    const deleted = await Notification.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!deleted) throw new ApiError(404, "notification_not_found", "Notification introuvable.");
    res.status(204).end();
});
