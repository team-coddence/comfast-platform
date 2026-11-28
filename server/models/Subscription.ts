import mongoose from "mongoose";

// A workspace's subscription to a plan. Billing is per workspace, matching the
// tenancy model: quotas count the workspace's accounts, posts and generations.
//
// Lifecycle: a member requests an upgrade (`pending`) → a superadmin confirms
// payment and activates it (`active`, period set) → it ends as `canceled` or
// `expired`. A workspace with no active subscription is on the default plan.

export const SUBSCRIPTION_STATUSES = ["pending", "active", "canceled", "expired"] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

const subscriptionSchema = new mongoose.Schema({
    workspace: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace", required: true, index: true },
    plan: { type: mongoose.Schema.Types.ObjectId, ref: "Plan", required: true },
    status: { type: String, enum: SUBSCRIPTION_STATUSES, default: "pending", index: true },
    billingCycle: { type: String, enum: ["monthly", "yearly"], default: "monthly" },
    // Snapshot of the price at request time, whole FCFA.
    amount: { type: Number, required: true, min: 0, validate: Number.isInteger },
    currency: { type: String, default: "XOF" },
    currentPeriodStart: { type: Date },
    currentPeriodEnd: { type: Date },
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    activatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    activatedAt: { type: Date },
    canceledAt: { type: Date },
    // Mobile money / bank transfer reference entered by the superadmin.
    paymentReference: { type: String, trim: true },
    note: { type: String, trim: true, maxlength: 1000 },
}, { timestamps: true })

subscriptionSchema.index({ workspace: 1, status: 1 })

export const Subscription = mongoose.model("Subscription", subscriptionSchema)
