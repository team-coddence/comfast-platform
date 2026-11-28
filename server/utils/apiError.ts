import { Response } from "express";

// Every error the API returns has the same shape:
//   { "error": { "code": "validation_error", "message": "…", "details": { "champ": ["…"] } } }
// `code` is stable and machine-readable (snake_case); `message` is French and
// meant for the end user; `details` maps field names to their problems.

export type ErrorDetails = Record<string, unknown>;

export class ApiError extends Error {
    constructor(
        public status: number,
        public code: string,
        message: string,
        public details?: ErrorDetails,
    ) {
        super(message);
    }
}

export const sendError = (res: Response, status: number, code: string, message: string, details?: ErrorDetails) => {
    res.status(status).json({ error: { code, message, ...(details ? { details } : {}) } });
}

/** 400 with per-field messages, e.g. validationError({ email: ["Adresse invalide."] }). */
export const validationError = (details: Record<string, string[]>, message = "Certaines données sont invalides.") =>
    new ApiError(400, "validation_error", message, details);

/**
 * Wraps an async handler so a thrown ApiError becomes a formatted response and
 * anything else reaches the global error handler.
 */
export const handle = <Req, Res extends Response>(fn: (req: Req, res: Res) => Promise<unknown>) =>
    async (req: Req, res: Res, next: (err?: unknown) => void) => {
        try {
            await fn(req, res);
        } catch (error) {
            if (error instanceof ApiError) {
                sendError(res, error.status, error.code, error.message, error.details);
                return;
            }
            next(error);
        }
    }
