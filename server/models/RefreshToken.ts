import mongoose from "mongoose";

// Refresh tokens are opaque random strings; only their SHA-256 is stored, so a
// database dump yields nothing that can mint a session.
//
// Rotation: every refresh consumes the presented token and issues a new one in
// the same `family`. Presenting an already-consumed token means it was copied
// somewhere — the whole family is revoked, which signs out the thief and the
// victim alike and forces a fresh login.

const refreshTokenSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    family: { type: String, required: true, index: true },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date },
    replacedBy: { type: String },
    userAgent: { type: String },
    ip: { type: String },
}, { timestamps: true })

// Expired tokens are useless; let Mongo delete them a day after expiry.
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 24 * 60 * 60 })

export const RefreshToken = mongoose.model("RefreshToken", refreshTokenSchema)
