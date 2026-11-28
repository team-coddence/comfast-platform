import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { registerUser, startTestApp, type TestContext } from "./helpers.js";

let ctx: TestContext;

beforeAll(async () => { ctx = await startTestApp(); });
afterAll(async () => { await ctx.stop(); });

/** Runs `fn` while capturing the link the e-mail service prints when SMTP is off. */
const captureEmailLink = async (fn: () => Promise<unknown>): Promise<string> => {
    const spy = vi.spyOn(console, "log").mockImplementation(() => undefined);
    try {
        await fn();
        const line = spy.mock.calls.map((args) => String(args[0])).find((text) => text.includes("Lien :"));
        if (!line) throw new Error("no e-mail link was logged");
        return line.match(/Lien : (\S+)/)![1];
    } finally {
        spy.mockRestore();
    }
}

describe("santé et format d'erreur", () => {
    it("GET /api/health/ répond ok", async () => {
        const res = await request(ctx.app).get("/api/health/");
        expect(res.status).toBe(200);
        expect(res.body).toEqual({ status: "ok", db: "ok" });
    });

    it("une route inconnue renvoie le format d'erreur unique, en français", async () => {
        const res = await request(ctx.app).get("/api/v1/nexiste-pas");
        expect(res.status).toBe(404);
        expect(res.body).toEqual({ error: { code: "not_found", message: "Cette adresse d'API n'existe pas." } });
    });

    it("un JSON mal formé est une erreur 400, pas 500", async () => {
        const res = await request(ctx.app).post("/api/v1/auth/login").set("Content-Type", "application/json").send("{oups");
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe("invalid_json");
    });
});

describe("inscription et connexion", () => {
    it("inscrit, renvoie access + refresh + user et crée l'espace personnel", async () => {
        const user = await registerUser(ctx.app, "Aïcha Houngbédji");
        expect(user.access).toBeTruthy();
        expect(user.refresh).toBeTruthy();
        expect(user.workspaceId).toMatch(/^[a-f\d]{24}$/);
        expect(user.user).toMatchObject({ name: "Aïcha Houngbédji", role: "user", emailVerified: false });
        expect(user.user).not.toHaveProperty("password");
    });

    it("refuse un mot de passe faible avec le détail par champ", async () => {
        const res = await request(ctx.app).post("/api/v1/auth/register").send({ name: "Koffi", email: "koffi@test.comfast.app", password: "court" });
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe("validation_error");
        expect(res.body.error.details.password[0]).toMatch(/8 caractères/);
    });

    it("refuse une adresse déjà utilisée (409)", async () => {
        const user = await registerUser(ctx.app);
        const res = await request(ctx.app).post("/api/v1/auth/register").send({ name: "Doublon", email: user.user.email, password: "Motdepasse1" });
        expect(res.status).toBe(409);
        expect(res.body.error.code).toBe("email_taken");
    });

    it("connecte avec les bons identifiants et refuse les mauvais", async () => {
        const user = await registerUser(ctx.app);
        const bad = await request(ctx.app).post("/api/v1/auth/login").send({ email: user.user.email, password: "Mauvais123" });
        expect(bad.status).toBe(401);
        expect(bad.body.error.message).toBe("Adresse e-mail ou mot de passe incorrect.");

        const good = await request(ctx.app).post("/api/v1/auth/login").send({ email: user.user.email.toUpperCase(), password: user.password });
        expect(good.status).toBe(200);
        expect(good.body.user.email).toBe(user.user.email);
    });

    it("protège /me et le met à jour", async () => {
        const user = await registerUser(ctx.app);
        expect((await request(ctx.app).get("/api/v1/auth/me")).status).toBe(401);

        const res = await request(ctx.app).patch("/api/v1/auth/me").set("Authorization", `Bearer ${user.access}`).send({ name: "Sèna Dossou", timezone: "Africa/Lagos" });
        expect(res.status).toBe(200);
        expect(res.body).toMatchObject({ name: "Sèna Dossou", timezone: "Africa/Lagos" });

        const invalid = await request(ctx.app).patch("/api/v1/auth/me").set("Authorization", `Bearer ${user.access}`).send({ timezone: "Mars/Olympus" });
        expect(invalid.status).toBe(400);
        expect(invalid.body.error.details.timezone).toBeTruthy();
    });

    it("le préfixe historique /api fonctionne toujours", async () => {
        const user = await registerUser(ctx.app);
        const res = await request(ctx.app).get("/api/auth/me").set("Authorization", `Bearer ${user.access}`);
        expect(res.status).toBe(200);
    });
});

describe("jetons de rafraîchissement", () => {
    it("fait tourner le jeton et détecte la réutilisation", async () => {
        const user = await registerUser(ctx.app);

        const first = await request(ctx.app).post("/api/v1/auth/token/refresh").send({ refresh: user.refresh });
        expect(first.status).toBe(200);
        expect(first.body.refresh).not.toBe(user.refresh);

        // Reusing the consumed token revokes the whole family, the new one included.
        const reuse = await request(ctx.app).post("/api/v1/auth/token/refresh").send({ refresh: user.refresh });
        expect(reuse.status).toBe(401);
        expect(reuse.body.error.code).toBe("invalid_refresh_token");

        const afterTheft = await request(ctx.app).post("/api/v1/auth/token/refresh").send({ refresh: first.body.refresh });
        expect(afterTheft.status).toBe(401);
    });

    it("la déconnexion révoque le jeton", async () => {
        const user = await registerUser(ctx.app);
        expect((await request(ctx.app).post("/api/v1/auth/logout").send({ refresh: user.refresh })).status).toBe(200);
        expect((await request(ctx.app).post("/api/v1/auth/token/refresh").send({ refresh: user.refresh })).status).toBe(401);
    });

    it("refuse un jeton d'accès sans type (ancien format)", async () => {
        const jwt = (await import("jsonwebtoken")).default;
        const user = await registerUser(ctx.app);
        const legacy = jwt.sign({ id: user.user._id }, process.env.JWT_SECRET!, { expiresIn: "30d" });
        const res = await request(ctx.app).get("/api/v1/auth/me").set("Authorization", `Bearer ${legacy}`);
        expect(res.status).toBe(401);
    });
});

describe("mot de passe et e-mail", () => {
    it("réinitialise le mot de passe avec le lien reçu, une seule fois", async () => {
        const user = await registerUser(ctx.app);
        const link = await captureEmailLink(() => request(ctx.app).post("/api/v1/auth/password-reset").send({ email: user.user.email }));
        expect(link).toContain("/reset-password/");
        const token = link.split("/reset-password/")[1];

        const confirm = await request(ctx.app).post("/api/v1/auth/password-reset/confirm").send({ token, password: "Nouveau2026" });
        expect(confirm.status).toBe(200);

        // Single use, and every previous session is revoked.
        expect((await request(ctx.app).post("/api/v1/auth/password-reset/confirm").send({ token, password: "Encore2026" })).status).toBe(400);
        expect((await request(ctx.app).post("/api/v1/auth/token/refresh").send({ refresh: user.refresh })).status).toBe(401);

        const login = await request(ctx.app).post("/api/v1/auth/login").send({ email: user.user.email, password: "Nouveau2026" });
        expect(login.status).toBe(200);
    });

    it("répond pareil pour une adresse inconnue", async () => {
        const res = await request(ctx.app).post("/api/v1/auth/password-reset").send({ email: "personne@test.comfast.app" });
        expect(res.status).toBe(200);
    });

    it("confirme l'adresse e-mail", async () => {
        const link = await captureEmailLink(() => registerUser(ctx.app));
        const token = link.split("/verify-email/")[1];
        const res = await request(ctx.app).post("/api/v1/auth/verify-email").send({ token });
        expect(res.status).toBe(200);
    });

    it("change le mot de passe et déconnecte les autres appareils", async () => {
        const user = await registerUser(ctx.app);
        const wrong = await request(ctx.app).post("/api/v1/auth/change-password").set("Authorization", `Bearer ${user.access}`).send({ currentPassword: "Faux12345", newPassword: "Nouveau2026" });
        expect(wrong.status).toBe(400);

        const res = await request(ctx.app).post("/api/v1/auth/change-password").set("Authorization", `Bearer ${user.access}`).send({ currentPassword: user.password, newPassword: "Nouveau2026" });
        expect(res.status).toBe(200);
        expect(res.body.access).toBeTruthy();
        expect((await request(ctx.app).post("/api/v1/auth/token/refresh").send({ refresh: user.refresh })).status).toBe(401);
        expect((await request(ctx.app).get("/api/v1/auth/me").set("Authorization", `Bearer ${res.body.access}`)).status).toBe(200);
    });
});
