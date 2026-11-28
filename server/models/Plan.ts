import mongoose from "mongoose";

// A subscription offer. Prices are whole FCFA (XOF has no minor unit), never
// floats. A `null` limit means unlimited.

const planSchema = new mongoose.Schema({
    code: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    priceMonthly: { type: Number, required: true, min: 0, validate: Number.isInteger },
    priceYearly: { type: Number, required: true, min: 0, validate: Number.isInteger },
    currency: { type: String, default: "XOF" },
    limits: {
        socialAccounts: { type: Number, default: null },
        postsPerMonth: { type: Number, default: null },
        aiGenerationsPerMonth: { type: Number, default: null },
        members: { type: Number, default: null },
    },
    features: [{ type: String }],
    highlighted: { type: Boolean, default: false },
    isDefault: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
}, { timestamps: true })

export const Plan = mongoose.model("Plan", planSchema)
