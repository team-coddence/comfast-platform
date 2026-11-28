// The Express application, without listening or connecting to the database —
// server.ts does that. Kept separate so tests can mount the app in-process.
import express, { NextFunction, Request, Response } from 'express';
import cors from "cors";
import mongoose from "mongoose";
import swaggerUi from "swagger-ui-express";
import { env } from "./config/env.js";
import passport from "./config/passport.js";
import authRouter from "./routes/authRoutes.js";
import socialAuthRouter from "./routes/socialAuthRoutes.js";
import accountRouter from "./routes/accountRoutes.js";
import postRouter from "./routes/postRoutes.js";
import activityRouter from "./routes/activityRoutes.js";
import socialLoginRouter from "./routes/socialLoginRoutes.js";
import workspaceRouter from "./routes/workspaceRoutes.js";
import invitationRouter from "./routes/invitationRoutes.js";
import dashboardRouter from "./routes/dashboardRoutes.js";
import notificationRouter from "./routes/notificationRoutes.js";
import absenceRouter from "./routes/absenceRoutes.js";
import subscriptionRouter, { planRouter } from "./routes/subscriptionRoutes.js";
import adminRouter from "./routes/adminRoutes.js";
import { errorFormat } from "./middlewares/errorFormat.js";
import { anonLimiter } from "./middlewares/rateLimit.js";
import { apiSpec } from "./docs/spec.js";
import { logError } from "./utils/redact.js";
import { sendError } from "./utils/apiError.js";

export const createApp = () => {
    const app = express();

    // Behind the host Nginx, req.ip would otherwise be the proxy's address and
    // every client would share one rate-limit bucket.
    if (env.trustProxy) app.set("trust proxy", env.trustProxy);

    // Restricted to the configured frontend origins. A wildcard CORS policy lets
    // any site on the internet call this API with a victim's credentials.
    // The backend's own origin is also allowed in non-production so the
    // Swagger "Try it out" console (served from that origin) can call the API.
    const allowedOrigins = env.isProduction
        ? env.frontendUrls
        : [...env.frontendUrls, env.backendUrl];
    app.use(cors({
        origin: (origin, callback) => {
            // Same-origin and non-browser callers (curl, server-to-server) send no
            // Origin header and are not subject to CORS.
            if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
            callback(Object.assign(new Error(`Origin ${origin} is not allowed by CORS`), { status: 403 }));
        },
        credentials: true,
    }))
    // Cap the JSON body size so a single request cannot exhaust memory.
    app.use(express.json({ limit: "1mb" }));
    app.use(passport.initialize());
    app.use(errorFormat);

    // Do not advertise the server stack to scanners.
    app.disable("x-powered-by");

    app.get('/', (_req: Request, res: Response) => {
        res.send('Server is Live!');
    });

    // Liveness + database check, for Docker healthchecks and uptime monitors.
    app.get(['/api/health', '/api/health/'], async (_req: Request, res: Response) => {
        let db = "error";
        try {
            if (mongoose.connection.readyState === 1) {
                await mongoose.connection.db!.admin().ping();
                db = "ok";
            }
        } catch {
            db = "error";
        }
        res.status(db === "ok" ? 200 : 503).json({ status: db === "ok" ? "ok" : "degraded", db });
    });

    // Interactive API docs. Disabled in production: the spec is a complete map of
    // the attack surface, and the "Try it out" console is a request forger pointed
    // at the live API.
    if (!env.isProduction) {
        const serveSpec = (_req: Request, res: Response) => { res.json(apiSpec) };
        app.get(['/api/docs.json', '/api/schema', '/api/schema/'], serveSpec);
        app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(apiSpec as any, {
            customSiteTitle: "Comfast API",
            swaggerOptions: {
                // Keeps the bearer token and X-Workspace-Id across reloads, so a
                // testing session survives a refresh.
                persistAuthorization: true,
                docExpansion: "none",
                tagsSorter: "alpha",
            },
        }));
    }

    // Google OAuth stays on the unversioned path: its callback URL is
    // registered in the Google console.
    app.use("/api/auth/oauth", socialLoginRouter)

    // Every router is served under /api/v1 (the documented prefix) and under
    // /api, which existing callers already use.
    const api = express.Router();
    api.use(anonLimiter);
    api.use("/auth", authRouter)
    api.use("/oauth", socialAuthRouter)
    api.use("/accounts", accountRouter)
    api.use("/posts", postRouter)
    api.use("/activity", activityRouter)
    api.use("/workspaces", workspaceRouter)
    api.use("/invitations", invitationRouter)
    api.use("/dashboard", dashboardRouter)
    api.use("/notifications", notificationRouter)
    api.use("/absences", absenceRouter)
    api.use("/plans", planRouter)
    api.use("/subscription", subscriptionRouter)
    api.use("/admin", adminRouter)
    app.use("/api/v1", api)
    app.use("/api", api)

    app.use("/api", (_req: Request, res: Response) => {
        sendError(res, 404, "not_found", "Cette adresse d'API n'existe pas.");
    });

    // Global Error Handler
    app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
        // Malformed JSON body: the client's fault, and safe to say so.
        if (err?.type === "entity.parse.failed") {
            sendError(res, 400, "invalid_json", "Le corps de la requête n'est pas un JSON valide.");
            return;
        }
        if (err?.type === "entity.too.large" || err?.code === "LIMIT_FILE_SIZE") {
            sendError(res, 413, "payload_too_large", "Le fichier ou la requête est trop volumineux.");
            return;
        }
        if (err?.status === 403 && /CORS/.test(String(err?.message))) {
            sendError(res, 403, "cors_forbidden", "Cette origine n'est pas autorisée à appeler l'API.");
            return;
        }
        // The full error goes to the logs (redacted); the client gets a generic
        // message. Upstream SDK errors routinely embed request headers and API
        // keys, which must never be echoed into an HTTP response.
        logError("Unhandled error", err);
        sendError(res, 500, "server_error", "Une erreur interne est survenue. Veuillez réessayer.");
    })

    return app;
}
