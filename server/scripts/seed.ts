// npm run seed            → plans + super-admin (+ demo data outside production)
// npm run seed -- --demo  → also forces demo data in production
//
// Idempotent: re-running updates the super-admin's password only when
// SEED_ADMIN_PASSWORD is set, and skips demo data that already exists.

import crypto from "node:crypto";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { Workspace } from "../models/Workspace.js";
import { WorkspaceMember } from "../models/WorkspaceMember.js";
import { Account } from "../models/Account.js";
import { Post } from "../models/Post.js";
import { Plan } from "../models/Plan.js";
import { Subscription } from "../models/Subscription.js";
import { Notification } from "../models/Notification.js";
import { Absence } from "../models/Absence.js";
import { Generation } from "../models/Generation.js";
import { createDefaultWorkspace, createWorkspace } from "../services/workspaceService.js";
import { ensureDefaultPlans } from "../services/subscriptionService.js";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const hash = async (password: string) => bcrypt.hash(password, await bcrypt.genSalt(10));

const seedAdmin = async () => {
    const email = (process.env.SEED_ADMIN_EMAIL || "admin@comfast.app").toLowerCase();
    const provided = process.env.SEED_ADMIN_PASSWORD;
    const existing = await User.findOne({ email });

    if (existing) {
        existing.role = "superadmin";
        existing.status = "active";
        if (provided) existing.password = await hash(provided);
        await existing.save();
        console.log(`[seed] super-admin existant mis à jour : ${email}${provided ? " (mot de passe remplacé)" : ""}`);
        return existing;
    }

    // No password given: generate one and print it once.
    const password = provided || `${crypto.randomBytes(9).toString("base64url")}9a`;
    const admin = await User.create({
        name: "Administrateur Comfast", email, password: await hash(password),
        role: "superadmin", emailVerified: true,
    });
    await createDefaultWorkspace(admin);
    console.log(`[seed] super-admin créé : ${email} / ${password}`);
    if (!provided) console.log("[seed] notez ce mot de passe, il ne sera plus affiché.");
    return admin;
}

const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || "Comfast2026";

const DEMO_USERS = [
    { name: "Aïcha Houngbédji", email: "aicha.houngbedji@demo.comfast.app" },
    { name: "Koffi Adjovi", email: "koffi.adjovi@demo.comfast.app" },
    { name: "Rachidatou Bio", email: "rachidatou.bio@demo.comfast.app" },
    { name: "Sèna Dossou", email: "sena.dossou@demo.comfast.app" },
];

const upsertDemoUser = async ({ name, email }: { name: string; email: string }) => {
    let user = await User.findOne({ email });
    if (!user) {
        user = await User.create({ name, email, password: await hash(DEMO_PASSWORD), emailVerified: true });
        await createDefaultWorkspace(user);
    }
    return user;
}

const seedDemo = async (admin: any) => {
    const [aicha, koffi, rachidatou, sena] = await Promise.all(DEMO_USERS.map(upsertDemoUser));

    const AGENCY = "Agence Wémè Digital";
    if (await Workspace.exists({ name: AGENCY, owner: aicha._id })) {
        console.log("[seed] données de démo déjà présentes — ignorées.");
        return;
    }

    const { workspace } = await createWorkspace(aicha, { name: AGENCY, color: "#01af3e" });
    await WorkspaceMember.create([
        { workspace: workspace._id, user: koffi._id, role: "editor", invitedBy: aicha._id },
        { workspace: workspace._id, user: rachidatou._id, role: "viewer", invitedBy: aicha._id },
    ]);

    await Account.create([
        { workspace: workspace._id, user: aicha._id, platform: "linkedin", handle: "Agence Wémè Digital", status: "connected" },
        { workspace: workspace._id, user: aicha._id, platform: "instagram", handle: "@wemedigital", status: "connected" },
        { workspace: workspace._id, user: koffi._id, platform: "facebook", handle: "Wémè Digital Cotonou", status: "connected" },
    ]);

    const now = Date.now();
    const at = (offsetDays: number, hour: number) => {
        const d = new Date(now + offsetDays * DAY);
        d.setUTCHours(hour - 1, 0, 0, 0); // heure de Porto-Novo (UTC+1)
        return d;
    };

    await Post.create([
        { title: "Lancement de la boutique en ligne de Tissus d'Abomey", content: "Les pagnes tissés d'Abomey arrivent en ligne ! Livraison à Cotonou, Porto-Novo et Parakou. #MadeInBenin #Artisanat", platforms: ["linkedin", "instagram"], scheduledFor: at(1, 9), status: "scheduled", user: aicha._id },
        { title: "Atelier marketing digital à Porto-Novo", content: "Samedi, atelier gratuit sur la communication digitale pour les PME de l'Ouémé. Inscriptions ouvertes. #PortoNovo #PME", platforms: ["facebook", "linkedin"], scheduledFor: at(2, 15), status: "scheduled", user: koffi._id },
        { title: "Offre spéciale fête de l'indépendance", content: "Pour le 1er août, -20 % sur tous nos forfaits de gestion de réseaux sociaux. #Bénin #FêteNationale", platforms: ["instagram"], scheduledFor: at(4, 10), status: "scheduled", user: aicha._id },
        { title: "Témoignage client : Café Ganvié", content: "« Grâce à Wémè Digital, nos réservations ont doublé en trois mois. » — Café Ganvié, Cotonou.", platforms: ["linkedin"], scheduledFor: at(0, 18), status: "scheduled", user: koffi._id },
        { title: "Bilan du salon de l'entrepreneuriat de Cotonou", content: "Merci à tous ceux qui sont passés sur notre stand au salon de l'entrepreneuriat ! #Cotonou #Entrepreneuriat", platforms: ["linkedin", "facebook"], scheduledFor: at(-3, 11), status: "published", user: aicha._id },
        { title: "Nouveau site pour la Pharmacie Les Cocotiers", content: "Le nouveau site de la Pharmacie Les Cocotiers est en ligne, avec la carte des gardes à Cotonou.", platforms: ["facebook"], scheduledFor: at(-6, 9), status: "published", user: koffi._id },
        { title: "Vidéo coulisses du tournage à Ouidah", content: "Les coulisses de notre tournage sur la Route des Esclaves à Ouidah. #Ouidah #Patrimoine", platforms: ["instagram"], scheduledFor: at(-1, 14), status: "failed", user: aicha._id },
        { title: "Idées de contenus pour la rentrée", content: "Brouillon : série de posts sur la rentrée scolaire à Parakou et Natitingou.", platforms: ["linkedin"], scheduledFor: at(7, 8), status: "draft", user: rachidatou._id },
    ].map((post) => ({ ...post, workspace: workspace._id })) as any[]);

    await Generation.create({
        workspace: workspace._id, user: aicha._id, tone: "professionnel",
        prompt: "Annonce d'un atelier gratuit pour les PME de Porto-Novo",
        content: "📣 Atelier gratuit samedi à Porto-Novo : boostez la visibilité de votre PME sur les réseaux sociaux ! #PME #Bénin",
    });

    await Absence.create({
        workspace: workspace._id, user: koffi._id, title: "Congés à Grand-Popo",
        reason: "Retour lundi", startsAt: at(3, 0), endsAt: at(4, 0), allDay: true,
    });

    const professional = await Plan.findOne({ code: "professional" });
    const organization = await Plan.findOne({ code: "organization" });
    if (professional) {
        await Subscription.create({
            workspace: workspace._id, plan: professional._id, status: "active", billingCycle: "monthly",
            amount: professional.priceMonthly, currentPeriodStart: new Date(now - 10 * DAY), currentPeriodEnd: new Date(now + 20 * DAY),
            requestedBy: aicha._id, activatedBy: admin._id, activatedAt: new Date(now - 10 * DAY), paymentReference: "MTN MoMo 0197000000",
        });
    }
    const senaWorkspace = await Workspace.findOne({ owner: sena._id, isPersonal: true });
    if (organization && senaWorkspace) {
        await Subscription.create({
            workspace: senaWorkspace._id, plan: organization._id, status: "pending", billingCycle: "yearly",
            amount: organization.priceYearly, requestedBy: sena._id,
        });
        await Notification.create({ user: admin._id, type: "subscription_requested", title: "Nouvelle demande d'abonnement", body: `Sèna Dossou demande l'offre Organization (annuelle) pour « ${senaWorkspace.name} ».`, link: "/admin/subscriptions" });
    }

    await Notification.create([
        { user: aicha._id, workspace: workspace._id, type: "post_published", title: "Publication en ligne", body: "« Bilan du salon de l'entrepreneuriat de Cotonou » a été publiée sur linkedin, facebook.", link: "/dashboard" },
        { user: aicha._id, workspace: workspace._id, type: "post_failed", title: "Échec de publication", body: "« Vidéo coulisses du tournage à Ouidah » n'a pas pu être publiée. Vérifiez vos comptes connectés puis replanifiez-la.", link: "/dashboard" },
        { user: aicha._id, workspace: workspace._id, type: "subscription_activated", title: "Offre Professional activée", body: `L'offre Professional est active pour « ${AGENCY} ».`, link: "/settings/billing", readAt: new Date(now - 9 * DAY) },
    ]);

    console.log(`[seed] données de démo créées (mot de passe des comptes de démo : ${DEMO_PASSWORD})`);
    for (const user of DEMO_USERS) console.log(`        - ${user.name} <${user.email}>`);
}

const main = async () => {
    await mongoose.connect(env.mongoUri);
    await ensureDefaultPlans();
    console.log("[seed] offres prêtes");
    const admin = await seedAdmin();
    if (!env.isProduction || process.argv.includes("--demo")) await seedDemo(admin);
    await mongoose.disconnect();
}

main().catch(async (error) => {
    console.error("[seed] échec :", error?.message ?? error);
    await mongoose.disconnect().catch(() => undefined);
    process.exit(1);
});
