import bcrypt from "bcrypt";
import { User } from "../models/User.js";
import { createDefaultWorkspace } from "./workspaceService.js";
import { logError } from "../utils/redact.js";

/**
 * Creates the platform superadmin from SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD
 * at boot, so a host without a shell (Render's free tier) needs no seed run.
 *
 * Only ever creates or promotes: an existing account keeps its password, so
 * the variables can stay set without resetting anything on each restart.
 */
export const ensureSuperAdminFromEnv = async () => {
    const email = (process.env.SEED_ADMIN_EMAIL ?? "").trim().toLowerCase();
    const password = process.env.SEED_ADMIN_PASSWORD ?? "";
    if (!email || !password) return;

    try {
        const existing = await User.findOne({ email });
        if (existing) {
            if (existing.role !== "superadmin" || existing.status !== "active") {
                existing.role = "superadmin";
                existing.status = "active";
                await existing.save();
                console.log(`[bootstrap] ${email} promu super-admin.`);
            }
            return;
        }

        if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
            console.warn("[bootstrap] SEED_ADMIN_PASSWORD trop faible (8 caractères, une lettre et un chiffre minimum) — super-admin non créé.");
            return;
        }

        const admin = await User.create({
            name: "Administrateur Comfast",
            email,
            password: await bcrypt.hash(password, await bcrypt.genSalt(10)),
            role: "superadmin",
            emailVerified: true,
        });
        await createDefaultWorkspace(admin);
        console.log(`[bootstrap] super-admin créé : ${email}`);
    } catch (error) {
        logError("Superadmin bootstrap failed", error);
    }
}
