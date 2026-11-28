import mongoose from "mongoose";

// In-app notifications behind the header bell. Addressed to one user; the
// workspace is kept so the client can switch to it when the link is opened.

export const NOTIFICATION_TYPES = [
    "post_published", "post_failed", "invitation_accepted",
    "subscription_activated", "subscription_requested", "subscription_canceled", "system",
] as const;

const notificationSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    workspace: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace" },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    title: { type: String, required: true },
    body: { type: String },
    // Client route to open, e.g. "/planificateur".
    link: { type: String },
    readAt: { type: Date },
}, { timestamps: true })

notificationSchema.index({ user: 1, createdAt: -1 })
notificationSchema.index({ user: 1, readAt: 1 })

export const Notification = mongoose.model("Notification", notificationSchema)
