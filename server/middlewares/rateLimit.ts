import { Request, Response, NextFunction } from "express";
import type { AuthRequest } from "./authMiddlewware.js";
import { sendError } from "../utils/apiError.js";

// Endpoints that spend third-party API credits need a ceiling. Without one, a
// single authenticated account can drain the Gemini / Leonardo / Cloudinary
// quota (and the bill that comes with it) in a loop.
//
// Deliberately dependency-free and in-memory: the server runs as a single
// process, and this is a cost guard rail rather than a DDoS defence. If the API
// is ever scaled to multiple instances, swap this for a Redis-backed limiter —
// per-process counters let a caller get N requests per instance.

interface Bucket {
    count: number;
    resetAt: number;
}

interface RateLimitOptions {
    windowMs: number;
    max: number;
    message: string;
    /** Defaults to the user id, falling back to the client IP. */
    keyFor?: (req: AuthRequest) => string;
}

const userOrIp = (req: AuthRequest): string => req.user?._id?.toString() || req.ip || "unknown";

export const rateLimit = ({ windowMs, max, message, keyFor = userOrIp }: RateLimitOptions) => {
    const buckets = new Map<string, Bucket>();

    return (req: AuthRequest, res: Response, next: NextFunction) => {
        // Disabled under test so suites can hammer endpoints freely.
        if (process.env.NODE_ENV === "test") { next(); return; }

        const now = Date.now();
        const key = keyFor(req);
        const bucket = buckets.get(key);

        if (!bucket || now >= bucket.resetAt) {
            buckets.set(key, { count: 1, resetAt: now + windowMs });
            // Opportunistic sweep so abandoned keys do not accumulate.
            if (buckets.size > 10_000) {
                for (const [k, b] of buckets) if (now >= b.resetAt) buckets.delete(k);
            }
            next();
            return;
        }

        if (bucket.count >= max) {
            const retryAfter = Math.ceil((bucket.resetAt - now) / 1000);
            res.setHeader("Retry-After", String(retryAfter));
            sendError(res, 429, "rate_limited", message, { retryAfter });
            return;
        }

        bucket.count += 1;
        next();
    }
}

/** Guard for AI generation, which spends Gemini and Leonardo credits per call. */
export const aiGenerationLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 30,
    message: "Vous avez atteint la limite horaire de générations IA. Réessayez plus tard.",
});

/** Login, registration and password reset: 5 attempts per minute per IP. */
export const authLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 5,
    message: "Trop de tentatives. Patientez une minute avant de réessayer.",
    keyFor: (req) => `auth:${req.ip}`,
});

/** Every request without a bearer token: 30 per minute per IP. */
export const anonLimiter = (req: Request, res: Response, next: NextFunction) => {
    if (req.headers.authorization) { next(); return; }
    anonBucket(req, res, next);
}
const anonBucket = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    message: "Trop de requêtes. Patientez un instant avant de réessayer.",
    keyFor: (req) => `anon:${req.ip}`,
});

/** Authenticated requests: 120 per minute per user. Applied by `protect`. */
export const userLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    message: "Trop de requêtes. Patientez un instant avant de réessayer.",
});
