import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { as, registerUser, startTestApp, type TestContext } from "./helpers.js";

// A deployment without ZERNIO_API_KEY (e.g. a first free-tier deploy) must
// boot and serve everything except social publishing.

let ctx: TestContext;

beforeAll(async () => { ctx = await startTestApp({ zernio: false }); });
afterAll(async () => { await ctx.stop(); });

describe("sans clé Zernio", () => {
    it("l'API démarre et répond", async () => {
        expect((await request(ctx.app).get("/api/health/")).body).toEqual({ status: "ok", db: "ok" });
        const user = await registerUser(ctx.app);
        expect((await as(ctx.app, user).get("/api/v1/dashboard/stats")).status).toBe(200);
    });

    it("la connexion d'un compte social renvoie 503 avec un message clair", async () => {
        const user = await registerUser(ctx.app);
        const res = await as(ctx.app, user).get("/api/v1/oauth/linkedin/url");
        expect(res.status).toBe(503);
        expect(res.body.error.code).toBe("publishing_not_configured");
    });
});
