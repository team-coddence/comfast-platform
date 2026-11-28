// Imported first on purpose: this module loads .env, so it must be evaluated
// before any other module reads configuration at import time.
import { assertEnvironment, env } from "./config/env.js";
import connectDB from "./config/db.js";
import { createApp } from "./app.js";
import { initScheduler } from "./services/schedulerService.js";
import { ensureDefaultPlans } from "./services/subscriptionService.js";
import { ensureSuperAdminFromEnv } from "./services/bootstrapService.js";
import { logError } from "./utils/redact.js";

// First statement to run after the imports resolve: exits the process on a
// missing or malformed credential, before anything connects or listens.
assertEnvironment();

// Database connection
await connectDB()

// The plans must exist before the first quota check; idempotent.
try {
    await ensureDefaultPlans();
} catch (error) {
    logError("Seeding default plans failed", error);
}
await ensureSuperAdminFromEnv();

const app = createApp();

// Initialize Scheduler
initScheduler()

app.listen(env.port, () => {
    console.log(`Server is running at http://localhost:${env.port}`);
});
