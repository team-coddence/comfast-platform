import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import type { Express } from "express";

// Boots the real app against an in-memory MongoDB. Configuration is read when
// config/env.ts is first imported, so the variables are set before the app is
// imported dynamically.

export interface TestContext {
    app: Express;
    stop: () => Promise<void>;
}

export const startTestApp = async ({ zernio = true }: { zernio?: boolean } = {}): Promise<TestContext> => {
    const mongo = await MongoMemoryServer.create();
    process.env.NODE_ENV = "test";
    process.env.MONGODB_URI = mongo.getUri("comfast-test");
    process.env.JWT_SECRET = "test-jwt-secret-0123456789-abcdefghijklmnopqrstuvwxyz";
    process.env.ZERNIO_API_KEY = zernio ? "test-zernio-key" : "";
    process.env.FRONTEND_URL = "http://localhost:3000";
    // Never send real e-mail from tests, whatever server/.env says.
    process.env.SMTP_HOST = "";
    process.env.EMAIL_FROM = "";

    const mongoose = (await import("mongoose")).default;
    await mongoose.connect(process.env.MONGODB_URI);
    const { ensureDefaultPlans } = await import("../services/subscriptionService.js");
    await ensureDefaultPlans();
    const { createApp } = await import("../app.js");

    return {
        app: createApp(),
        stop: async () => {
            await mongoose.disconnect();
            await mongo.stop();
        },
    };
}

let counter = 0;

export interface TestUser {
    access: string;
    refresh: string;
    user: { _id: string; email: string; name: string };
    workspaceId: string;
    password: string;
}

export const registerUser = async (app: Express, name = "Utilisateur Test"): Promise<TestUser> => {
    counter += 1;
    const password = "Motdepasse1";
    const res = await request(app)
        .post("/api/v1/auth/register")
        .send({ name, email: `user${counter}-${Date.now()}@test.comfast.app`, password });
    if (res.status !== 201) throw new Error(`register failed: ${res.status} ${JSON.stringify(res.body)}`);
    return { access: res.body.access, refresh: res.body.refresh, user: res.body.user, workspaceId: res.body.defaultWorkspaceId, password };
}

export const makeSuperAdmin = async (userId: string) => {
    const { User } = await import("../models/User.js");
    await User.updateOne({ _id: userId }, { $set: { role: "superadmin" } });
}

/** supertest with the bearer token and workspace header preset. */
export const as = (app: Express, user: TestUser, workspaceId = user.workspaceId) => {
    const withAuth = (req: request.Test) => req.set("Authorization", `Bearer ${user.access}`).set("X-Workspace-Id", workspaceId);
    return {
        get: (url: string) => withAuth(request(app).get(url)),
        post: (url: string) => withAuth(request(app).post(url)),
        patch: (url: string) => withAuth(request(app).patch(url)),
        delete: (url: string) => withAuth(request(app).delete(url)),
    };
}
