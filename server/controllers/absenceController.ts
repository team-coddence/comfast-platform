import { Response } from "express";
import mongoose from "mongoose";
import { WorkspaceRequest } from "../middlewares/workspaceMiddleware.js";
import { Absence } from "../models/Absence.js";
import { hasRole } from "../models/WorkspaceMember.js";
import { ApiError, handle, validationError } from "../utils/apiError.js";

// GET /api/v1/absences?from=&to=
export const listAbsences = handle(async (req: WorkspaceRequest, res: Response) => {
    const { from, to } = req.query as Record<string, string | undefined>;
    const filter: Record<string, unknown> = { workspace: req.workspace._id };
    // Overlap with the requested window, so a multi-day absence that started
    // before the visible week still shows.
    if (to && !isNaN(Date.parse(to))) filter.startsAt = { $lt: new Date(to) };
    if (from && !isNaN(Date.parse(from))) filter.endsAt = { $gt: new Date(from) };

    const absences = await Absence.find(filter).sort({ startsAt: 1 }).populate("user", "name avatarUrl");
    res.json(absences);
});

// POST /api/v1/absences   { title, reason?, startsAt, endsAt?, allDay? }
export const createAbsence = handle(async (req: WorkspaceRequest, res: Response) => {
    const { title, reason, startsAt, endsAt, allDay } = req.body ?? {};
    const details: Record<string, string[]> = {};
    const name = String(title ?? "").trim();
    if (!name) details.title = ["Le titre est obligatoire."];
    if (!startsAt || isNaN(Date.parse(startsAt))) details.startsAt = ["La date de début est invalide."];
    if (endsAt !== undefined && isNaN(Date.parse(endsAt))) details.endsAt = ["La date de fin est invalide."];
    if (Object.keys(details).length) throw validationError(details);

    const start = new Date(startsAt);
    // Without an end: one hour, or the whole day when flagged.
    const end = endsAt ? new Date(endsAt) : new Date(start.getTime() + (allDay ? 24 : 1) * 60 * 60 * 1000);
    if (end <= start) throw validationError({ endsAt: ["La fin doit être après le début."] });

    const absence = await Absence.create({
        workspace: req.workspace._id, user: req.user._id,
        title: name, reason: reason ? String(reason).trim() : undefined,
        startsAt: start, endsAt: end, allDay: allDay === true || allDay === "true",
    });
    await absence.populate("user", "name avatarUrl");
    res.status(201).json(absence);
});

// DELETE /api/v1/absences/:id — the author, or an admin of the workspace.
export const deleteAbsence = handle(async (req: WorkspaceRequest, res: Response) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(404, "absence_not_found", "Absence introuvable.");
    const absence = await Absence.findOne({ _id: req.params.id, workspace: req.workspace._id });
    if (!absence) throw new ApiError(404, "absence_not_found", "Absence introuvable.");
    if (!absence.user.equals(req.user._id) && !hasRole(req.role, "admin")) {
        throw new ApiError(403, "forbidden", "Seul l'auteur ou un administrateur peut supprimer cette absence.");
    }
    await absence.deleteOne();
    res.status(204).end();
});
