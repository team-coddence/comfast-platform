import { Notification, NOTIFICATION_TYPES } from "../models/Notification.js";
import { User } from "../models/User.js";
import { logError } from "../utils/redact.js";

interface NotificationInput {
    type: (typeof NOTIFICATION_TYPES)[number];
    title: string;
    body?: string;
    link?: string;
    workspace?: any;
}

/** Never throws: a notification is a side effect, not part of the operation. */
export const notify = async (userId: any, input: NotificationInput) => {
    try {
        await Notification.create({ user: userId, ...input });
    } catch (error) {
        logError("Creating notification failed", error);
    }
}

export const notifySuperAdmins = async (input: NotificationInput) => {
    try {
        const admins = await User.find({ role: "superadmin", status: "active" }).select("_id");
        await Promise.all(admins.map((admin) => notify(admin._id, input)));
    } catch (error) {
        logError("Notifying superadmins failed", error);
    }
}
