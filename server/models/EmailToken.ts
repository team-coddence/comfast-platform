import mongoose from "mongoose";

// Single-use tokens sent by e-mail: address verification and password reset.
// Only the SHA-256 is stored, as for invitations and refresh tokens.

export const EMAIL_TOKEN_TYPES = ["verify_email", "password_reset"] as const;
export type EmailTokenType = (typeof EMAIL_TOKEN_TYPES)[number];

const emailTokenSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: { type: String, enum: EMAIL_TOKEN_TYPES, required: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
    usedAt: { type: Date },
}, { timestamps: true })

emailTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 24 * 60 * 60 })

export const EmailToken = mongoose.model("EmailToken", emailTokenSchema)
