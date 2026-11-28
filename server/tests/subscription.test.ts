import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { as, makeSuperAdmin, registerUser, startTestApp, type TestContext, type TestUser } from "./helpers.js";

let ctx: TestContext;
let admin: TestUser;

beforeAll(async () => {
    ctx = await startTestApp();
    admin = await registerUser(ctx.app, "Super Admin");
    await makeSuperAdmin(admin.user._id);
});
afterAll(async () => { await ctx.stop(); });

const tomorrow = () => new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

describe("offres et quotas", () => {
    it("liste les offres publiquement, prix entiers en FCFA", async () => {
        const res = await request(ctx.app).get("/api/v1/plans");
        expect(res.status).toBe(200);
        expect(res.body.map((p: any) => p.code)).toEqual(["starter", "professional", "organization"]);
        for (const plan of res.body) {
            expect(Number.isInteger(plan.priceMonthly)).toBe(true);
            expect(plan.currency).toBe("XOF");
        }
    });

    it("bloque la 11e publication du mois sur l'offre gratuite (402)", async () => {
        const user = await registerUser(ctx.app);
        const api = as(ctx.app, user);
        for (let i = 0; i < 10; i++) {
            expect((await api.post("/api/v1/posts").send({ content: `Post ${i}`, platforms: ["linkedin"], scheduledFor: tomorrow() })).status).toBe(201);
        }
        const res = await api.post("/api/v1/posts").send({ content: "Un de trop", platforms: ["linkedin"], scheduledFor: tomorrow() });
        expect(res.status).toBe(402);
        expect(res.body.error).toMatchObject({ code: "quota_exceeded", details: { quota: "postsPerMonth", limit: 10, used: 10, plan: "starter" } });
    });

    it("demande → activation par le super-admin → quota levé et notification", async () => {
        const user = await registerUser(ctx.app, "Rachidatou Bio");
        const api = as(ctx.app, user);
        for (let i = 0; i < 10; i++) await api.post("/api/v1/posts").send({ content: `Post ${i}`, platforms: ["linkedin"], scheduledFor: tomorrow() });

        const requested = await api.post("/api/v1/subscription/request").send({ plan: "professional", billingCycle: "monthly" });
        expect(requested.status).toBe(201);
        expect(requested.body.subscription).toMatchObject({ status: "pending", amount: 10_000 });

        const overview = await api.get("/api/v1/subscription");
        expect(overview.body.plan.code).toBe("starter");
        expect(overview.body.pendingRequest.plan.code).toBe("professional");
        expect(overview.body.usage.postsPerMonth).toEqual({ used: 10, limit: 10 });

        const pending = await as(ctx.app, admin).get("/api/v1/admin/subscriptions?status=pending");
        const subscriptionId = pending.body.results.find((s: any) => s.workspace._id === user.workspaceId)._id;
        const activated = await as(ctx.app, admin).post(`/api/v1/admin/subscriptions/${subscriptionId}/activate`).send({ paymentReference: "MTN MoMo 0197000000" });
        expect(activated.status).toBe(200);
        expect(activated.body.status).toBe("active");

        expect((await api.get("/api/v1/subscription")).body.plan.code).toBe("professional");
        expect((await api.post("/api/v1/posts").send({ content: "Enfin", platforms: ["linkedin"], scheduledFor: tomorrow() })).status).toBe(201);

        const notifications = await api.get("/api/v1/notifications");
        expect(notifications.body.results[0]).toMatchObject({ type: "subscription_activated", title: "Offre Professional activée" });
    });

    it("refuse de « souscrire » à l'offre gratuite", async () => {
        const user = await registerUser(ctx.app);
        const res = await as(ctx.app, user).post("/api/v1/subscription/request").send({ plan: "starter" });
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe("plan_is_free");
    });
});

describe("back-office super-admin", () => {
    it("renvoie les indicateurs de la plateforme", async () => {
        const res = await as(ctx.app, admin).get("/api/v1/admin/stats");
        expect(res.status).toBe(200);
        expect(res.body.users.total).toBeGreaterThan(0);
        expect(res.body.revenue).toMatchObject({ currency: "XOF" });
        expect(Number.isInteger(res.body.revenue.mrr)).toBe(true);
    });

    it("liste et suspend un utilisateur, qui ne peut plus se connecter", async () => {
        const target = await registerUser(ctx.app, "Koffi Adjovi");
        const list = await as(ctx.app, admin).get("/api/v1/admin/users?search=Koffi&page_size=5");
        expect(list.body.count).toBeGreaterThanOrEqual(1);

        const suspended = await as(ctx.app, admin).patch(`/api/v1/admin/users/${target.user._id}`).send({ status: "suspended" });
        expect(suspended.body.status).toBe("suspended");

        const login = await request(ctx.app).post("/api/v1/auth/login").send({ email: target.user.email, password: target.password });
        expect(login.status).toBe(403);
        expect(login.body.error.code).toBe("account_suspended");
        expect((await request(ctx.app).post("/api/v1/auth/token/refresh").send({ refresh: target.refresh })).status).toBe(401);
    });

    it("ne peut pas se suspendre lui-même", async () => {
        const res = await as(ctx.app, admin).patch(`/api/v1/admin/users/${admin.user._id}`).send({ status: "suspended" });
        expect(res.status).toBe(409);
    });

    it("modifie le prix d'une offre en FCFA entiers uniquement", async () => {
        const plans = await as(ctx.app, admin).get("/api/v1/admin/plans");
        const pro = plans.body.find((p: any) => p.code === "professional");

        const bad = await as(ctx.app, admin).patch(`/api/v1/admin/plans/${pro._id}`).send({ priceMonthly: 9999.5 });
        expect(bad.status).toBe(400);
        expect(bad.body.error.details.priceMonthly).toBeTruthy();

        const good = await as(ctx.app, admin).patch(`/api/v1/admin/plans/${pro._id}`).send({ priceMonthly: 12_000, limits: { members: 5 } });
        expect(good.status).toBe(200);
        expect(good.body.priceMonthly).toBe(12_000);
        expect(good.body.limits.members).toBe(5);
    });

    it("attribue directement une offre à un espace", async () => {
        const user = await registerUser(ctx.app);
        const res = await as(ctx.app, admin).post("/api/v1/admin/subscriptions").send({ workspace: user.workspaceId, plan: "organization", billingCycle: "yearly" });
        expect(res.status).toBe(201);
        expect((await as(ctx.app, user).get("/api/v1/subscription")).body.plan.code).toBe("organization");
    });

    it("signale que le SMTP n'est pas configuré", async () => {
        const status = await as(ctx.app, admin).get("/api/v1/admin/system");
        expect(status.body.email.configured).toBe(false);
        const res = await as(ctx.app, admin).post("/api/v1/admin/system/test-email").send({ to: "test@test.comfast.app" });
        expect(res.status).toBe(503);
        expect(res.body.error.code).toBe("smtp_not_configured");
    });
});

describe("super-admin au démarrage", () => {
    it("crée le compte depuis SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD, sans toucher un compte existant", async () => {
        const { ensureSuperAdminFromEnv } = await import("../services/bootstrapService.js");
        process.env.SEED_ADMIN_EMAIL = "Boot@Test.Comfast.app";
        process.env.SEED_ADMIN_PASSWORD = "Bootstrap2026";
        await ensureSuperAdminFromEnv();

        const login = await request(ctx.app).post("/api/v1/auth/login").send({ email: "boot@test.comfast.app", password: "Bootstrap2026" });
        expect(login.status).toBe(200);
        expect(login.body.user.role).toBe("superadmin");

        // A second boot with another password does not reset the existing one.
        process.env.SEED_ADMIN_PASSWORD = "Autre2026xx";
        await ensureSuperAdminFromEnv();
        expect((await request(ctx.app).post("/api/v1/auth/login").send({ email: "boot@test.comfast.app", password: "Bootstrap2026" })).status).toBe(200);

        delete process.env.SEED_ADMIN_EMAIL;
        delete process.env.SEED_ADMIN_PASSWORD;
    });
});
