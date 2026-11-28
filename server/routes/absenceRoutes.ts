import express from "express";
import { protect } from "../middlewares/authMiddlewware.js";
import { resolveWorkspace, requireRole } from "../middlewares/workspaceMiddleware.js";
import { createAbsence, deleteAbsence, listAbsences } from "../controllers/absenceController.js";

const absenceRouter = express.Router();

absenceRouter.get('/', protect, resolveWorkspace, requireRole("viewer"), listAbsences);
absenceRouter.post('/', protect, resolveWorkspace, requireRole("editor"), createAbsence);
// "viewer" here: the controller lets authors delete their own, admins any.
absenceRouter.delete('/:id', protect, resolveWorkspace, requireRole("viewer"), deleteAbsence);

export default absenceRouter;
