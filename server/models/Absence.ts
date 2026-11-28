import mongoose from "mongoose";

// A member marking themselves unavailable in the calendar (the "Absence" tab
// of the planner). Pure scheduling information — nothing is published.

const absenceSchema = new mongoose.Schema({
    workspace: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace", required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    reason: { type: String, trim: true, maxlength: 1000 },
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    allDay: { type: Boolean, default: false },
}, { timestamps: true })

absenceSchema.index({ workspace: 1, startsAt: 1 })

export const Absence = mongoose.model("Absence", absenceSchema)
