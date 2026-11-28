import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { as, registerUser, startTestApp, type TestContext } from "./helpers.js";

let ctx: TestContext;

beforeAll(async () => { ctx = await startTestApp(); });
afterAll(async () => { await ctx.stop(); });

const tomorrow = () => new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

describe("publications", () => {
    it("CRUD complet sur une publication", async () => {
        const user = await registerUser(ctx.app);
        const api = as(ctx.app, user);

        const created = await api.post("/api/v1/posts").send({ title: "Lancement", content: "Bonjour Cotonou", platforms: ["linkedin"], scheduledFor: tomorrow() });
        expect(created.status).toBe(201);
        expect(created.body).toMatchObject({ title: "Lancement", status: "scheduled" });
        expect(created.body.user.name).toBe(user.user.name);
        const id = created.body._id;

        expect((await api.get(`/api/v1/posts/${id}`)).body.content).toBe("Bonjour Cotonou");

        const updated = await api.patch(`/api/v1/posts/${id}`).send({ title: "Lancement officiel", status: "draft" });
        expect(updated.status).toBe(200);
        expect(updated.body).toMatchObject({ title: "Lancement officiel", status: "draft" });

        const listed = await api.get("/api/v1/posts?page=1&page_size=10&search=officiel");
        expect(listed.body).toMatchObject({ count: 1, next: null, previous: null });

        const deleted = await api.delete(`/api/v1/posts/${id}`);
        expect(deleted.status).toBe(200);
        expect(deleted.body.message).toBe("Publication supprimée.");
        expect((await api.get(`/api/v1/posts/${id}`)).body.error.code).toBe("post_not_found");
    });

    it("un client ne peut pas créer une publication déjà « publiée »", async () => {
        const user = await registerUser(ctx.app);
        const res = await as(ctx.app, user).post("/api/v1/posts").send({ content: "Triche", platforms: ["linkedin"], scheduledFor: tomorrow(), status: "published" });
        expect(res.body.status).toBe("scheduled");
    });

    it("une donnée invalide renvoie 400 et non 500", async () => {
        const user = await registerUser(ctx.app);
        const res = await as(ctx.app, user).post("/api/v1/posts").send({ platforms: ["linkedin"], scheduledFor: tomorrow() });
        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe("validation_error");
    });
});

describe("permissions", () => {
    it("refuse l'accès à l'espace d'un autre utilisateur", async () => {
        const alice = await registerUser(ctx.app);
        const bob = await registerUser(ctx.app);
        const post = await as(ctx.app, alice).post("/api/v1/posts").send({ content: "Privé", platforms: ["linkedin"], scheduledFor: tomorrow() });

        const res = await as(ctx.app, bob, alice.workspaceId).get(`/api/v1/posts/${post.body._id}`);
        expect(res.status).toBe(403);
        expect(res.body.error).toEqual({ code: "workspace_forbidden", message: "Vous n'avez pas accès à cet espace de travail." });

        // Through his own workspace, Bob cannot see it either.
        expect((await as(ctx.app, bob).get(`/api/v1/posts/${post.body._id}`)).status).toBe(404);
    });

    it("un lecteur ne peut pas publier", async () => {
        const owner = await registerUser(ctx.app);
        const viewer = await registerUser(ctx.app);
        const { WorkspaceMember } = await import("../models/WorkspaceMember.js");
        await WorkspaceMember.create({ workspace: owner.workspaceId, user: viewer.user._id, role: "viewer" });

        const res = await as(ctx.app, viewer, owner.workspaceId).post("/api/v1/posts").send({ content: "Non", platforms: ["linkedin"], scheduledFor: tomorrow() });
        expect(res.status).toBe(403);
        expect(res.body.error.code).toBe("insufficient_role");
        expect(res.body.error.message).toBe("Cette action nécessite le rôle éditeur ou supérieur.");
    });

    it("le back-office est réservé aux super-administrateurs", async () => {
        const user = await registerUser(ctx.app);
        const res = await as(ctx.app, user).get("/api/v1/admin/stats");
        expect(res.status).toBe(403);
        expect(res.body.error.code).toBe("forbidden");
    });
});

describe("tableau de bord, absences et notifications", () => {
    it("renvoie les statistiques attendues par les cartes", async () => {
        const user = await registerUser(ctx.app);
        const api = as(ctx.app, user);
        await api.post("/api/v1/posts").send({ content: "A", platforms: ["linkedin"], scheduledFor: tomorrow() });
        await api.post("/api/v1/posts").send({ content: "B", platforms: ["linkedin"], scheduledFor: tomorrow(), status: "draft" });

        const res = await api.get("/api/v1/dashboard/stats?period=week");
        expect(res.status).toBe(200);
        expect(res.body).toMatchObject({
            period: "week", scheduled: 1, drafts: 1, published: 0, failed: 0, connectedAccounts: 0,
            connectedAccountsLimit: 2, aiGenerationsLimit: 5, plan: { code: "starter" },
        });
    });

    it("crée, liste et supprime une absence", async () => {
        const user = await registerUser(ctx.app);
        const api = as(ctx.app, user);
        const start = new Date();
        const created = await api.post("/api/v1/absences").send({ title: "Congés à Grand-Popo", startsAt: start.toISOString(), allDay: true });
        expect(created.status).toBe(201);

        const from = new Date(start.getTime() - 60_000).toISOString();
        const to = new Date(start.getTime() + 2 * 86_400_000).toISOString();
        expect((await api.get(`/api/v1/absences?from=${from}&to=${to}`)).body).toHaveLength(1);
        expect((await api.delete(`/api/v1/absences/${created.body._id}`)).status).toBe(204);
    });

    it("liste les notifications et les marque comme lues", async () => {
        const user = await registerUser(ctx.app);
        const { notify } = await import("../services/notificationService.js");
        await notify(user.user._id, { type: "system", title: "Bienvenue" });
        await notify(user.user._id, { type: "system", title: "Deuxième" });

        const api = as(ctx.app, user);
        const list = await api.get("/api/v1/notifications");
        expect(list.body).toMatchObject({ count: 2, unread: 2 });

        await api.post(`/api/v1/notifications/${list.body.results[0]._id}/read`);
        expect((await api.get("/api/v1/notifications/unread-count")).body.unread).toBe(1);
        await api.post("/api/v1/notifications/read-all");
        expect((await api.get("/api/v1/notifications/unread-count")).body.unread).toBe(0);
    });
});
