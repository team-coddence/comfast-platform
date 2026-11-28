import express from "express";
import { protect } from "../middlewares/authMiddlewware.js";
import { deleteNotification, listNotifications, markAllRead, markRead, unreadCount } from "../controllers/notificationController.js";

// Addressed to the user, not the workspace: no workspace context needed.
const notificationRouter = express.Router();

notificationRouter.use(protect);
notificationRouter.get('/', listNotifications);
notificationRouter.get('/unread-count', unreadCount);
notificationRouter.post('/read-all', markAllRead);
notificationRouter.post('/:id/read', markRead);
notificationRouter.delete('/:id', deleteNotification);

export default notificationRouter;
