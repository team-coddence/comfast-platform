import type { Plan, QuotaKind, Role, ServerPlatform } from "@/types/api";
import {
  createPersonalWorkspace, createUser, createWorkspace, getDb, iso, newId, newToken,
  type MockAccount, type MockDb, type MockPost, type MockSubscription, type MockUser,
} from "@/mocks/db";

// Les routes de l'API (/api/v1) rejouées sur la base simulée : mêmes formes de
// réponse, mêmes codes d'erreur, mêmes contrôles de rôle et de quota que
// server/controllers. Les intégrations externes (Zernio, Gemini, Cloudinary,
// SMTP) sont remplacées par des équivalents locaux.

export class MockError extends Error {
  status: number;
  code: string;
  details?: Record<string, unknown>;

  constructor(status: number, code: string, message: string, details?: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface MockRequest {
  method: string;
  path: string;
  params: Record<string, string>;
  query: Record<string, string>;
  body: Record<string, unknown>;
  files: Record<string, File>;
  authorization?: string;
  workspaceId?: string;
}

/** Réponse avec un statut autre que 200 ; un handler peut aussi renvoyer directement le corps. */
export class Reply {
  status: number;
  data: unknown;

  constructor(status: number, data: unknown) {
    this.status = status;
    this.data = data;
  }
}

const created = (data: unknown) => new Reply(201, data);
const noContent = () => new Reply(204, "");

type Handler = (req: MockRequest, db: MockDb) => unknown | Promise<unknown>;

const routes: { method: string; pattern: RegExp; keys: string[]; handler: Handler }[] = [];

const route = (method: string, path: string, handler: Handler) => {
  const keys: string[] = [];
  const source = path.replace(/:(\w+)/g, (_, key: string) => {
    keys.push(key);
    return "([^/]+)";
  });
  routes.push({ method, pattern: new RegExp(`^${source}/?$`), keys, handler });
};

export const dispatch = async (req: Omit<MockRequest, "params">): Promise<Reply> => {
  const db = getDb();
  publishDuePosts(db);
  for (const { method, pattern, keys, handler } of routes) {
    if (method !== req.method) continue;
    const match = pattern.exec(req.path);
    if (!match) continue;
    const params = Object.fromEntries(keys.map((key, index) => [key, decodeURIComponent(match[index + 1])]));
    const result = await handler({ ...req, params }, db);
    return result instanceof Reply ? result : new Reply(200, result);
  }
  throw new MockError(404, "not_found", "Ressource introuvable.");
};

// --- Aides communes ----------------------------------------------------------

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const RANK: Record<Role, number> = { viewer: 1, editor: 2, admin: 3, owner: 4 };
const ROLE_LABEL: Record<Role, string> = { owner: "propriétaire", admin: "administrateur", editor: "éditeur", viewer: "lecteur" };
const ALL_PLATFORMS: ServerPlatform[] = ["twitter", "linkedin", "facebook", "instagram", "tiktok"];
const POST_PLATFORMS: ServerPlatform[] = [...ALL_PLATFORMS, "facebook_page", "linkedin_page", "instagram_business"];

const str = (value: unknown) => (value === undefined || value === null ? "" : String(value));
const normaliseEmail = (value: unknown) => str(value).trim().toLowerCase();
const now = () => iso(Date.now());

const validationError = (details: Record<string, string[]>, message = "Certaines données sont invalides.") =>
  new MockError(400, "validation_error", message, details);

const passwordProblems = (password: unknown): string[] => {
  if (typeof password !== "string" || password.length < 8) return ["Le mot de passe doit contenir au moins 8 caractères."];
  const problems: string[] = [];
  if (!/[A-Za-z]/.test(password)) problems.push("Le mot de passe doit contenir au moins une lettre.");
  if (!/\d/.test(password)) problems.push("Le mot de passe doit contenir au moins un chiffre.");
  if (password.length > 128) problems.push("Le mot de passe ne doit pas dépasser 128 caractères.");
  return problems;
};

const isValidTimezone = (tz: string) => {
  try {
    new Intl.DateTimeFormat("fr-FR", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

const startOfMonth = (date = new Date()) => new Date(date.getFullYear(), date.getMonth(), 1).getTime();
const startOfNextMonth = (date = new Date()) => new Date(date.getFullYear(), date.getMonth() + 1, 1).getTime();

const paginate = <T>(req: MockRequest, items: T[], defaultSize = 20) => {
  const page = Math.max(1, Number.parseInt(req.query.page ?? "1", 10) || 1);
  const requested = Number.parseInt(req.query.page_size ?? String(defaultSize), 10) || defaultSize;
  const pageSize = Math.min(Math.max(1, requested), 500);
  const link = (target: number) => {
    const query = new URLSearchParams({ ...req.query, page: String(target) });
    return `/api/v1${req.path}?${query}`;
  };
  return {
    count: items.length,
    next: page * pageSize < items.length ? link(page + 1) : null,
    previous: page > 1 ? link(page - 1) : null,
    results: items.slice((page - 1) * pageSize, page * pageSize),
  };
};

const wantsPage = (req: MockRequest) => req.query.page !== undefined || req.query.page_size !== undefined;

const matches = (search: string | undefined, ...values: (string | undefined)[]) => {
  const needle = search?.trim().toLowerCase();
  return !needle || values.some((value) => value?.toLowerCase().includes(needle));
};

/** Les e-mails partent dans la console, comme l'API en développement sans SMTP. */
const sendEmail = (to: string, subject: string, link?: string) => {
  console.info(`%c[API simulée] E-mail à ${to} — ${subject}${link ? `\n${window.location.origin}${link}` : ""}`, "color:#01af3e;font-weight:600");
};

// --- Sérialisation (équivalents des populate du serveur) ---------------------

const serializeUser = (user: MockUser) => ({
  _id: user._id, name: user.name, email: user.email, avatarUrl: user.avatarUrl, provider: user.provider,
  emailVerified: user.emailVerified, role: user.role, status: user.status, timezone: user.timezone,
  hasPassword: Boolean(user.password), createdAt: user.createdAt,
});

const userRef = (db: MockDb, id: string | undefined, withEmail = false) => {
  const user = id ? db.users.find((u) => u._id === id) : undefined;
  if (!user) return null;
  return withEmail ? { _id: user._id, name: user.name, email: user.email, avatarUrl: user.avatarUrl } : { _id: user._id, name: user.name, avatarUrl: user.avatarUrl };
};

const serializePost = (db: MockDb, post: MockPost) => ({ ...post, user: userRef(db, post.user) });

const serializeAccount = (db: MockDb, account: MockAccount) => ({ ...account, user: userRef(db, account.user) });

const planRef = (db: MockDb, id: string) => {
  const plan = db.plans.find((p) => p._id === id);
  return plan ? { _id: plan._id, code: plan.code, name: plan.name } : null;
};

const fullPlan = (db: MockDb, id: string) => db.plans.find((p) => p._id === id) ?? null;

const workspaceRef = (db: MockDb, id: string) => {
  const workspace = db.workspaces.find((w) => w._id === id);
  return workspace ? { _id: workspace._id, name: workspace.name } : null;
};

const serializeSubscription = (db: MockDb, sub: MockSubscription, populate: "full" | "ref" | "admin") => ({
  ...sub,
  plan: populate === "full" ? fullPlan(db, sub.plan) : planRef(db, sub.plan),
  ...(populate === "admin"
    ? { workspace: workspaceRef(db, sub.workspace), requestedBy: userRef(db, sub.requestedBy, true), activatedBy: userRef(db, sub.activatedBy) }
    : {}),
});

const postLabel = (post: Pick<MockPost, "title" | "content">) => post.title?.trim() || post.content.split("\n")[0].slice(0, 120);

// --- Session, espace de travail et rôles --------------------------------------

const issueSession = (db: MockDb, user: MockUser) => {
  const session = { access: `mock-access.${newToken()}`, refresh: `mock-refresh.${newToken()}`, user: user._id };
  db.sessions.push(session);
  return { access: session.access, refresh: session.refresh };
};

const revokeAllSessions = (db: MockDb, userId: string) => {
  db.sessions = db.sessions.filter((s) => s.user !== userId);
};

const currentUser = (req: MockRequest, db: MockDb) => {
  const token = req.authorization?.replace(/^Bearer\s+/i, "");
  if (!token) throw new MockError(401, "not_authenticated", "Vous devez être connecté pour accéder à cette ressource.");
  const session = db.sessions.find((s) => s.access === token);
  const user = session && db.users.find((u) => u._id === session.user);
  if (!user) throw new MockError(401, "token_invalid", "Votre session n'est plus valide. Veuillez vous reconnecter.");
  if (user.status === "suspended") throw new MockError(403, "account_suspended", "Votre compte est suspendu. Contactez le support.");
  return user;
};

/** Les espaces du membre, le plus récemment rejoint d'abord (comme listWorkspacesForUser). */
const membershipsOf = (db: MockDb, userId: string) =>
  db.members
    .filter((m) => m.user === userId && db.workspaces.some((w) => w._id === m.workspace))
    .sort((a, b) => b.joinedAt.localeCompare(a.joinedAt));

const inWorkspace = (req: MockRequest, db: MockDb, min: Role) => {
  const user = currentUser(req, db);
  const id = req.params.workspaceId ?? req.workspaceId;
  const membership = id ? db.members.find((m) => m.workspace === id && m.user === user._id) : membershipsOf(db, user._id)[0];
  const workspace = membership && db.workspaces.find((w) => w._id === membership.workspace);
  if (id && !db.workspaces.some((w) => w._id === id)) throw new MockError(404, "workspace_not_found", "Espace de travail introuvable.");
  if (!membership || !workspace) throw new MockError(403, "workspace_forbidden", "Vous n'avez pas accès à cet espace de travail.");
  if (RANK[membership.role] < RANK[min]) {
    throw new MockError(403, "insufficient_role", `Cette action nécessite le rôle ${ROLE_LABEL[min]} ou supérieur.`, { required: min, actual: membership.role });
  }
  return { user, workspace, role: membership.role };
};

const superadmin = (req: MockRequest, db: MockDb) => {
  const user = currentUser(req, db);
  if (user.role !== "superadmin") throw new MockError(403, "forbidden", "Cette section est réservée aux super-administrateurs.");
  return user;
};

const notify = (db: MockDb, userId: string | undefined, input: { type: string; title: string; body?: string; link?: string; workspace?: string }) => {
  if (!userId) return;
  db.notifications.push({ _id: newId(), user: userId, readAt: null, createdAt: now(), ...input });
};

// --- Offres, abonnements et quotas --------------------------------------------

const defaultPlan = (db: MockDb) => db.plans.find((p) => p.isDefault) ?? [...db.plans].sort((a, b) => a.priceMonthly - b.priceMonthly)[0];

const activeSubscription = (db: MockDb, workspaceId: string) => {
  const subscription = db.subscriptions
    .filter((s) => s.workspace === workspaceId && s.status === "active")
    .sort((a, b) => str(b.activatedAt).localeCompare(str(a.activatedAt)))[0];
  if (!subscription) return null;
  if (subscription.currentPeriodEnd && Date.parse(subscription.currentPeriodEnd) < Date.now()) {
    subscription.status = "expired";
    return null;
  }
  return subscription;
};

const effectivePlan = (db: MockDb, workspaceId: string) => {
  const subscription = activeSubscription(db, workspaceId);
  const plan = (subscription && fullPlan(db, subscription.plan)) ?? defaultPlan(db);
  return { plan, subscription };
};

const usage = (db: MockDb, workspaceId: string): Record<QuotaKind, number> => {
  const monthStart = startOfMonth();
  const pendingInvites = db.invitations.filter((i) => i.workspace === workspaceId && i.status === "pending" && Date.parse(i.expiresAt) > Date.now()).length;
  return {
    socialAccounts: db.accounts.filter((a) => a.workspace === workspaceId && a.status === "connected").length,
    postsPerMonth: db.posts.filter((p) => p.workspace === workspaceId && Date.parse(p.createdAt) >= monthStart).length,
    aiGenerationsPerMonth: db.generations.filter((g) => g.workspace === workspaceId && Date.parse(g.createdAt) >= monthStart).length,
    members: db.members.filter((m) => m.workspace === workspaceId).length + pendingInvites,
  };
};

const QUOTA_MESSAGES: Record<QuotaKind, (limit: number) => string> = {
  socialAccounts: (l) => `Votre offre permet de connecter ${l} compte(s) social(aux). Passez à une offre supérieure pour en ajouter.`,
  postsPerMonth: (l) => `Votre offre permet ${l} publication(s) par mois. Passez à une offre supérieure pour continuer.`,
  aiGenerationsPerMonth: (l) => `Votre offre permet ${l} génération(s) IA par mois. Passez à une offre supérieure pour continuer.`,
  members: (l) => `Votre offre permet ${l} membre(s) dans l'espace de travail. Passez à une offre supérieure pour inviter plus de monde.`,
};

const assertQuota = (db: MockDb, workspaceId: string, kind: QuotaKind) => {
  const { plan } = effectivePlan(db, workspaceId);
  const limit = plan.limits[kind];
  if (limit === null || limit === undefined) return;
  const used = usage(db, workspaceId)[kind];
  if (used >= limit) throw new MockError(402, "quota_exceeded", QUOTA_MESSAGES[kind](limit), { quota: kind, limit, used, plan: plan.code });
};

const addPeriod = (from: number, cycle: "monthly" | "yearly") => {
  const date = new Date(from);
  if (cycle === "yearly") date.setFullYear(date.getFullYear() + 1);
  else date.setMonth(date.getMonth() + 1);
  return iso(date.getTime());
};

const activate = (db: MockDb, subscription: MockSubscription, admin: MockUser, options: { paymentReference?: unknown; note?: unknown }) => {
  if (subscription.status !== "pending") throw new MockError(409, "subscription_not_pending", "Seule une demande en attente peut être activée.");
  const at = Date.now();
  db.subscriptions
    .filter((s) => s.workspace === subscription.workspace && s.status === "active" && s._id !== subscription._id)
    .forEach((s) => {
      s.status = "canceled";
      s.canceledAt = iso(at);
    });
  Object.assign(subscription, {
    status: "active", currentPeriodStart: iso(at), currentPeriodEnd: addPeriod(at, subscription.billingCycle), activatedAt: iso(at), activatedBy: admin._id,
    ...(options.paymentReference !== undefined ? { paymentReference: str(options.paymentReference).slice(0, 200) } : {}),
    ...(options.note !== undefined ? { note: str(options.note).slice(0, 1000) } : {}),
  });
  const plan = fullPlan(db, subscription.plan);
  const workspace = db.workspaces.find((w) => w._id === subscription.workspace);
  for (const recipient of new Set([subscription.requestedBy, workspace?.owner].filter(Boolean) as string[])) {
    notify(db, recipient, {
      type: "subscription_activated", title: `Offre ${plan?.name} activée`, link: "/settings/billing", workspace: subscription.workspace,
      body: `L'offre ${plan?.name} est active pour « ${workspace?.name ?? "votre espace"} ».`,
    });
  }
  return subscription;
};

const cancel = (db: MockDb, subscription: MockSubscription) => {
  if (!["pending", "active"].includes(subscription.status)) throw new MockError(409, "subscription_already_ended", "Cet abonnement est déjà terminé.");
  subscription.status = "canceled";
  subscription.canceledAt = now();
  notify(db, subscription.requestedBy, {
    type: "subscription_canceled", title: `Offre ${fullPlan(db, subscription.plan)?.name ?? ""} annulée`,
    body: "Votre espace est revenu à l'offre gratuite.", link: "/settings/billing", workspace: subscription.workspace,
  });
  return subscription;
};

// --- Publication automatique ---------------------------------------------------

/**
 * Le cron du serveur, rejoué à chaque requête : une publication planifiée dont
 * l'heure est passée part sur les comptes connectés de ses réseaux. Sans compte
 * connecté, elle reste planifiée, comme côté serveur.
 */
const publishDuePosts = (db: MockDb) => {
  const at = Date.now();
  for (const post of db.posts) {
    if (post.status !== "scheduled" || Date.parse(post.scheduledFor) > at) continue;
    const accounts = db.accounts.filter((a) => a.workspace === post.workspace && a.status === "connected" && post.platforms.includes(a.platform));
    if (accounts.length === 0) continue;
    post.status = "published";
    post.updatedAt = iso(at);
    notify(db, post.user, {
      type: "post_published", title: "Publication en ligne", link: "/dashboard", workspace: post.workspace,
      body: `« ${postLabel(post)} » a été publiée sur ${accounts.map((a) => a.platform).join(", ")}.`,
    });
  }
};

// --- Médias --------------------------------------------------------------------

const readAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

/** Petits fichiers en data URL (gardés après rechargement), les autres en URL de session. */
const storeMedia = async (file: File) => ({
  mediaUrl: file.size <= 700_000 ? await readAsDataUrl(file) : URL.createObjectURL(file),
  mediaType: file.type.startsWith("video/") ? ("video" as const) : ("image" as const),
});

const parsePlatforms = (value: unknown): ServerPlatform[] => {
  if (Array.isArray(value)) return value as ServerPlatform[];
  const raw = str(value);
  try {
    return JSON.parse(raw);
  } catch {
    return raw.split(",").map((p) => p.trim()).filter(Boolean) as ServerPlatform[];
  }
};

// --- Auth ----------------------------------------------------------------------

const createEmailToken = (db: MockDb, user: MockUser, type: "verify_email" | "password_reset", ttl: number) => {
  db.emailTokens.filter((t) => t.user === user._id && t.type === type && !t.usedAt).forEach((t) => (t.usedAt = now()));
  const token = newToken();
  db.emailTokens.push({ token, user: user._id, type, expiresAt: iso(Date.now() + ttl), usedAt: null });
  return token;
};

const consumeEmailToken = (db: MockDb, token: unknown, type: "verify_email" | "password_reset") => {
  const record = db.emailTokens.find((t) => t.token === token && t.type === type && !t.usedAt && Date.parse(t.expiresAt) > Date.now());
  const user = record && db.users.find((u) => u._id === record.user);
  if (!record || !user) throw new MockError(400, "invalid_token", "Ce lien est invalide ou a expiré.");
  record.usedAt = now();
  return user;
};

const sendVerification = (db: MockDb, user: MockUser) => {
  const token = createEmailToken(db, user, "verify_email", DAY);
  sendEmail(user.email, "Confirmez votre adresse e-mail", `/verify-email/${token}`);
};

route("GET", "/auth/providers", () => ({ password: true, google: false }));

route("POST", "/auth/register", (req, db) => {
  const name = str(req.body.name).trim();
  const email = normaliseEmail(req.body.email);
  const details: Record<string, string[]> = {};
  if (!name) details.name = ["Le nom est obligatoire."];
  else if (name.length > 80) details.name = ["Le nom ne doit pas dépasser 80 caractères."];
  if (!EMAIL_PATTERN.test(email)) details.email = ["Adresse e-mail invalide."];
  const problems = passwordProblems(req.body.password);
  if (problems.length) details.password = problems;
  if (Object.keys(details).length) throw validationError(details);
  if (db.users.some((u) => u.email === email)) {
    throw new MockError(409, "email_taken", "Un compte existe déjà avec cette adresse e-mail.", { email: ["Cette adresse est déjà utilisée."] });
  }

  const user = createUser(db, { name, email, password: str(req.body.password) });
  const workspace = createPersonalWorkspace(db, user);
  sendVerification(db, user);
  const session = issueSession(db, user);
  return created({ ...session, token: session.access, user: serializeUser(user), defaultWorkspaceId: workspace._id });
});

route("POST", "/auth/login", (req, db) => {
  const email = normaliseEmail(req.body.email);
  const password = req.body.password;
  if (!email || typeof password !== "string" || !password) {
    throw validationError({
      ...(!email ? { email: ["L'adresse e-mail est obligatoire."] } : {}),
      ...(!password ? { password: ["Le mot de passe est obligatoire."] } : {}),
    });
  }
  const user = db.users.find((u) => u.email === email);
  if (!user?.password || user.password !== password) throw new MockError(401, "invalid_credentials", "Adresse e-mail ou mot de passe incorrect.");
  if (user.status === "suspended") throw new MockError(403, "account_suspended", "Votre compte est suspendu. Contactez le support.");

  user.lastLoginAt = now();
  const defaultWorkspaceId = membershipsOf(db, user._id)[0]?.workspace ?? createPersonalWorkspace(db, user)._id;
  const session = issueSession(db, user);
  return { ...session, token: session.access, user: serializeUser(user), defaultWorkspaceId };
});

route("POST", "/auth/token/refresh", (req, db) => {
  const session = db.sessions.find((s) => s.refresh === req.body.refresh);
  const user = session && db.users.find((u) => u._id === session.user);
  if (!session || !user || user.status === "suspended") {
    throw new MockError(401, "invalid_refresh_token", "Votre session a expiré. Veuillez vous reconnecter.");
  }
  session.access = `mock-access.${newToken()}`;
  session.refresh = `mock-refresh.${newToken()}`;
  return { access: session.access, refresh: session.refresh };
});

route("POST", "/auth/logout", (req, db) => {
  db.sessions = db.sessions.filter((s) => s.refresh !== req.body.refresh);
  return { message: "Vous êtes déconnecté." };
});

route("GET", "/auth/me", (req, db) => serializeUser(currentUser(req, db)));

route("PATCH", "/auth/me", (req, db) => {
  const user = currentUser(req, db);
  const { name, timezone, avatarUrl } = req.body;
  const details: Record<string, string[]> = {};
  const update: Partial<MockUser> = {};
  if (name !== undefined) {
    const trimmed = str(name).trim();
    if (!trimmed) details.name = ["Le nom est obligatoire."];
    else if (trimmed.length > 80) details.name = ["Le nom ne doit pas dépasser 80 caractères."];
    else update.name = trimmed;
  }
  if (timezone !== undefined) {
    if (typeof timezone !== "string" || !isValidTimezone(timezone)) details.timezone = ["Fuseau horaire inconnu."];
    else update.timezone = timezone;
  }
  if (avatarUrl !== undefined) {
    if (avatarUrl !== null && (typeof avatarUrl !== "string" || !/^https:\/\/\S+$/.test(avatarUrl))) details.avatarUrl = ["L'URL de l'avatar doit commencer par https://."];
    else update.avatarUrl = (avatarUrl as string | null) ?? null;
  }
  if (Object.keys(details).length) throw validationError(details);
  Object.assign(user, update);
  return serializeUser(user);
});

route("POST", "/auth/change-password", (req, db) => {
  const user = currentUser(req, db);
  if (user.password && req.body.currentPassword !== user.password) throw validationError({ currentPassword: ["Le mot de passe actuel est incorrect."] });
  const problems = passwordProblems(req.body.newPassword);
  if (problems.length) throw validationError({ newPassword: problems });
  user.password = str(req.body.newPassword);
  revokeAllSessions(db, user._id);
  return { message: "Mot de passe modifié.", ...issueSession(db, user) };
});

route("POST", "/auth/password-reset", (req, db) => {
  const email = normaliseEmail(req.body.email);
  if (!EMAIL_PATTERN.test(email)) throw validationError({ email: ["Adresse e-mail invalide."] });
  const user = db.users.find((u) => u.email === email && u.status === "active");
  if (user) sendEmail(user.email, "Réinitialisez votre mot de passe", `/reset-password/${createEmailToken(db, user, "password_reset", 30 * 60 * 1000)}`);
  return { message: "Si un compte existe avec cette adresse, un e-mail de réinitialisation vient d'être envoyé." };
});

route("POST", "/auth/password-reset/confirm", (req, db) => {
  const problems = passwordProblems(req.body.password);
  if (problems.length) throw validationError({ password: problems });
  const user = consumeEmailToken(db, req.body.token, "password_reset");
  user.password = str(req.body.password);
  user.emailVerified = true;
  revokeAllSessions(db, user._id);
  return { message: "Votre mot de passe a été réinitialisé. Vous pouvez vous connecter." };
});

route("POST", "/auth/verify-email", (req, db) => {
  consumeEmailToken(db, req.body.token, "verify_email").emailVerified = true;
  return { message: "Votre adresse e-mail est confirmée." };
});

route("POST", "/auth/verify-email/resend", (req, db) => {
  const user = currentUser(req, db);
  if (user.emailVerified) return { message: "Votre adresse e-mail est déjà confirmée." };
  sendVerification(db, user);
  return { message: "Un nouvel e-mail de confirmation vient d'être envoyé." };
});

// --- Espaces de travail, membres, invitations -----------------------------------

route("GET", "/workspaces", (req, db) => {
  const user = currentUser(req, db);
  return membershipsOf(db, user._id).map((membership) => {
    const workspace = db.workspaces.find((w) => w._id === membership.workspace)!;
    return {
      _id: workspace._id, name: workspace.name, color: workspace.color, isPersonal: workspace.isPersonal, owner: workspace.owner,
      role: membership.role, joinedAt: membership.joinedAt, memberCount: db.members.filter((m) => m.workspace === workspace._id).length,
    };
  });
});

route("POST", "/workspaces", (req, db) => {
  const user = currentUser(req, db);
  const name = str(req.body.name).trim();
  if (!name) throw validationError({ name: ["Le nom de l'espace de travail est obligatoire."] });
  if (name.length > 60) throw validationError({ name: ["Le nom de l'espace de travail ne doit pas dépasser 60 caractères."] });
  const workspace = createWorkspace(db, user, { name, color: req.body.color ? str(req.body.color) : undefined });
  return created({ _id: workspace._id, name: workspace.name, color: workspace.color, isPersonal: false, role: "owner", memberCount: 1 });
});

route("GET", "/workspaces/:workspaceId/members", (req, db) => {
  const { workspace } = inWorkspace(req, db, "viewer");
  return db.members
    .filter((m) => m.workspace === workspace._id)
    .sort((a, b) => RANK[b.role] - RANK[a.role] || a.joinedAt.localeCompare(b.joinedAt))
    .map((m) => ({ _id: m._id, role: m.role, joinedAt: m.joinedAt, user: userRef(db, m.user, true) }));
});

route("PATCH", "/workspaces/:workspaceId/members/:userId", (req, db) => {
  const { workspace } = inWorkspace(req, db, "admin");
  const role = str(req.body.role) as Role;
  if (!(role in RANK)) throw new MockError(400, "bad_request", "Le rôle doit être l'un des suivants : propriétaire, administrateur, éditeur, lecteur.");
  if (role === "owner") throw new MockError(400, "use_transfer_ownership", "Utilisez le transfert de propriété pour désigner un nouveau propriétaire.");
  const member = db.members.find((m) => m.workspace === workspace._id && m.user === req.params.userId);
  if (!member) throw new MockError(404, "not_found", "Membre introuvable.");
  if (member.role === "owner") throw new MockError(403, "cannot_modify_owner", "Le rôle du propriétaire de l'espace ne peut pas être modifié.");
  member.role = role;
  return { _id: member._id, role: member.role, joinedAt: member.joinedAt, user: userRef(db, member.user, true) };
});

route("DELETE", "/workspaces/:workspaceId/members/:userId", (req, db) => {
  const { workspace, user } = inWorkspace(req, db, "admin");
  const member = db.members.find((m) => m.workspace === workspace._id && m.user === req.params.userId);
  if (!member) throw new MockError(404, "not_found", "Membre introuvable.");
  if (member.role === "owner") throw new MockError(403, "cannot_modify_owner", "Le propriétaire de l'espace ne peut pas être retiré.");
  db.members = db.members.filter((m) => m !== member);
  return { message: member.user === user._id ? "Vous avez quitté l'espace de travail." : "Membre retiré." };
});

const serializeInvitation = (invitation: (MockDb["invitations"])[number]) => ({
  _id: invitation._id, email: invitation.email, role: invitation.role, status: invitation.status, expiresAt: invitation.expiresAt,
  isExpired: invitation.status === "pending" && Date.parse(invitation.expiresAt) < Date.now(), invitedBy: invitation.invitedBy, createdAt: invitation.createdAt,
});

const maskEmail = (email: string) => {
  const [local, domain] = email.split("@");
  return `${local.slice(0, 2)}${"*".repeat(Math.max(1, local.length - 2))}@${domain}`;
};

route("GET", "/workspaces/:workspaceId/invitations", (req, db) => {
  const { workspace } = inWorkspace(req, db, "admin");
  return db.invitations.filter((i) => i.workspace === workspace._id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(serializeInvitation);
});

route("POST", "/workspaces/:workspaceId/invitations", (req, db) => {
  const { workspace, user } = inWorkspace(req, db, "admin");
  assertQuota(db, workspace._id, "members");
  const email = normaliseEmail(req.body.email);
  const role = str(req.body.role || "editor") as Exclude<Role, "owner">;
  if (!EMAIL_PATTERN.test(email)) throw new MockError(400, "validation_error", "Une adresse e-mail valide est requise.", { email: ["Une adresse e-mail valide est requise."] });
  if (!["admin", "editor", "viewer"].includes(role)) throw new MockError(400, "validation_error", "Le rôle doit être l'un des suivants : administrateur, éditeur, lecteur.", { role: ["Rôle invalide."] });
  const existingUser = db.users.find((u) => u.email === email);
  if (existingUser && db.members.some((m) => m.workspace === workspace._id && m.user === existingUser._id)) {
    throw new MockError(409, "already_member", "Cette personne est déjà membre de cet espace de travail.");
  }
  if (db.invitations.some((i) => i.workspace === workspace._id && i.email === email && i.status === "pending" && Date.parse(i.expiresAt) > Date.now())) {
    throw new MockError(409, "invite_already_pending", "Une invitation est déjà en attente pour cette adresse. Renvoyez-la plutôt.");
  }
  const invitation = {
    _id: newId(), workspace: workspace._id, email, role, status: "pending" as const, token: newToken(), invitedBy: user._id,
    expiresAt: iso(Date.now() + 7 * DAY), createdAt: now(),
  };
  db.invitations.push(invitation);
  const inviteUrl = `${window.location.origin}/invite/${invitation.token}`;
  sendEmail(email, `Invitation à rejoindre « ${workspace.name} »`, `/invite/${invitation.token}`);
  return created({ invitation: serializeInvitation(invitation), inviteUrl, emailSent: false });
});

route("DELETE", "/workspaces/:workspaceId/invitations/:inviteId", (req, db) => {
  const { workspace } = inWorkspace(req, db, "admin");
  const invitation = db.invitations.find((i) => i._id === req.params.inviteId && i.workspace === workspace._id);
  if (!invitation) throw new MockError(404, "not_found", "Invitation introuvable.");
  if (invitation.status !== "pending") throw new MockError(404, "not_found", "Aucune invitation en attente.");
  invitation.status = "revoked";
  return { message: "Invitation révoquée." };
});

const usableInvitation = (db: MockDb, token: string) => {
  const invitation = db.invitations.find((i) => i.token === token);
  const workspace = invitation && db.workspaces.find((w) => w._id === invitation.workspace);
  if (!invitation || !workspace) throw new MockError(404, "invite_invalid", "Ce lien d'invitation n'est plus valide.");
  return { invitation, workspace };
};

route("GET", "/invitations/:token", (req, db) => {
  const { invitation, workspace } = usableInvitation(db, req.params.token);
  if (invitation.status !== "pending" || Date.parse(invitation.expiresAt) < Date.now()) throw new MockError(404, "invite_invalid", "Ce lien d'invitation n'est plus valide.");
  return {
    workspaceName: workspace.name, workspaceColor: workspace.color, inviterName: userRef(db, invitation.invitedBy)?.name ?? "Un membre de l'équipe",
    role: invitation.role, invitedEmail: maskEmail(invitation.email), expiresAt: invitation.expiresAt,
  };
});

route("POST", "/invitations/:token/accept", (req, db) => {
  const user = currentUser(req, db);
  const { invitation, workspace } = usableInvitation(db, req.params.token);
  if (invitation.status === "accepted") throw new MockError(409, "invite_already_used", "Cette invitation a déjà été utilisée.");
  if (invitation.status !== "pending") throw new MockError(404, "invite_invalid", "Ce lien d'invitation n'est plus valide.");
  if (Date.parse(invitation.expiresAt) < Date.now()) {
    invitation.status = "expired";
    throw new MockError(410, "invite_expired", "Cette invitation a expiré. Demandez-en une nouvelle.");
  }
  if (user.email !== invitation.email) throw new MockError(403, "invite_email_mismatch", "Cette invitation a été envoyée à une autre adresse e-mail.");

  invitation.status = "accepted";
  const ref = { _id: workspace._id, name: workspace.name, color: workspace.color };
  const existing = db.members.find((m) => m.workspace === workspace._id && m.user === user._id);
  if (existing) return { workspace: ref, role: existing.role, alreadyMember: true };

  db.members.push({ _id: newId(), workspace: workspace._id, user: user._id, role: invitation.role, joinedAt: now(), invitedBy: invitation.invitedBy });
  notify(db, invitation.invitedBy, {
    type: "invitation_accepted", title: "Invitation acceptée", body: `${user.name} a rejoint « ${workspace.name} ».`, link: "/settings/members", workspace: workspace._id,
  });
  return { workspace: ref, role: invitation.role };
});

// --- Comptes sociaux --------------------------------------------------------------

route("GET", "/accounts/platforms", (req, db) => {
  currentUser(req, db);
  return { platforms: ALL_PLATFORMS };
});

route("GET", "/accounts", (req, db) => {
  const { workspace } = inWorkspace(req, db, "viewer");
  return db.accounts.filter((a) => a.workspace === workspace._id).map((a) => serializeAccount(db, a));
});

route("DELETE", "/accounts/:id", (req, db) => {
  const { workspace } = inWorkspace(req, db, "admin");
  const account = db.accounts.find((a) => a._id === req.params.id && a.workspace === workspace._id);
  if (!account) throw new MockError(404, "not_found", "Compte introuvable.");
  db.accounts = db.accounts.filter((a) => a !== account);
  return { message: "Compte déconnecté." };
});

// L'autorisation OAuth (Zernio) est simulée : l'URL ramène directement sur
// /accounts, dont le retour déclenche la synchronisation qui crée le compte.
route("GET", "/oauth/:platform/url", (req, db) => {
  const { workspace, user } = inWorkspace(req, db, "admin");
  const platform = req.params.platform as ServerPlatform;
  if (!ALL_PLATFORMS.includes(platform)) throw new MockError(403, "forbidden", `Le réseau ${platform} n'est pas activé pour le moment.`);
  assertQuota(db, workspace._id, "socialAccounts");
  db.pendingConnects = db.pendingConnects.filter((p) => !(p.workspace === workspace._id && p.platform === platform));
  db.pendingConnects.push({ workspace: workspace._id, user: user._id, platform });
  return { url: `${window.location.origin}/accounts?connected=${platform}` };
});

const HANDLE_PREFIX: Partial<Record<ServerPlatform, string>> = { twitter: "@", instagram: "@", tiktok: "@" };

route("GET", "/oauth/sync", (req, db) => {
  const { workspace } = inWorkspace(req, db, "admin");
  const slug = workspace.name.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9]+/g, "").toLowerCase().slice(0, 20) || "comfast";
  for (const pending of db.pendingConnects.filter((p) => p.workspace === workspace._id)) {
    const existing = db.accounts.find((a) => a.workspace === workspace._id && a.platform === pending.platform);
    if (existing) existing.status = "connected";
    else {
      const handle = HANDLE_PREFIX[pending.platform] ? `${HANDLE_PREFIX[pending.platform]}${slug}` : workspace.name;
      db.accounts.push({ _id: newId(), workspace: workspace._id, user: pending.user, platform: pending.platform, handle, status: "connected", createdAt: now() });
    }
  }
  db.pendingConnects = db.pendingConnects.filter((p) => p.workspace !== workspace._id);
  return db.accounts.filter((a) => a.workspace === workspace._id && a.status === "connected").map((a) => serializeAccount(db, a));
});

// --- Publications ------------------------------------------------------------------

route("GET", "/posts", (req, db) => {
  const { workspace } = inWorkspace(req, db, "viewer");
  const { from, to, status, search } = req.query;
  const statuses = status?.split(",").map((s) => s.trim()).filter(Boolean);
  const posts = db.posts
    .filter((p) => p.workspace === workspace._id)
    .filter((p) => !from || isNaN(Date.parse(from)) || Date.parse(p.scheduledFor) >= Date.parse(from))
    .filter((p) => !to || isNaN(Date.parse(to)) || Date.parse(p.scheduledFor) < Date.parse(to))
    .filter((p) => !statuses?.length || statuses.includes(p.status))
    .filter((p) => matches(search, p.title, p.content))
    .sort((a, b) => b.scheduledFor.localeCompare(a.scheduledFor))
    .map((p) => serializePost(db, p));
  return wantsPage(req) ? paginate(req, posts) : posts;
});

route("GET", "/posts/generations", (req, db) => {
  const { workspace } = inWorkspace(req, db, "viewer");
  return db.generations.filter((g) => g.workspace === workspace._id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
});

route("POST", "/posts", async (req, db) => {
  const { workspace, user } = inWorkspace(req, db, "editor");
  assertQuota(db, workspace._id, "postsPerMonth");
  const content = str(req.body.content).trim();
  const platforms = parsePlatforms(req.body.platforms ?? []);
  const details: Record<string, string[]> = {};
  if (!content) details.content = ["Le contenu est obligatoire."];
  if (!req.body.scheduledFor || isNaN(Date.parse(str(req.body.scheduledFor)))) details.scheduledFor = ["La date de publication est invalide."];
  if (platforms.some((p) => !POST_PLATFORMS.includes(p))) details.platforms = ["Réseau inconnu."];
  if (Object.keys(details).length) throw validationError(details);

  const media = req.files.media ? await storeMedia(req.files.media) : { mediaUrl: req.body.mediaUrl as string | undefined, mediaType: req.body.mediaType as "image" | "video" | undefined };
  const post: MockPost = {
    _id: newId(), workspace: workspace._id, user: user._id, title: req.body.title ? str(req.body.title) : undefined, content, platforms,
    ...(media.mediaUrl ? media : {}), scheduledFor: iso(Date.parse(str(req.body.scheduledFor))),
    status: req.body.status === "draft" ? "draft" : "scheduled", createdAt: now(), updatedAt: now(),
  };
  db.posts.push(post);
  return created(serializePost(db, post));
});

const TONE_OPENERS: Record<string, string> = {
  professionnel: "📣",
  chaleureux: "🤗 Chers amis,",
  inspirant: "✨ Et si c'était le moment ?",
  humoristique: "😄 Petite pause sourire :",
  informatif: "ℹ️ Bon à savoir :",
};

const TONE_CLOSERS: Record<string, string> = {
  professionnel: "Contactez-nous pour en savoir plus.",
  chaleureux: "On a hâte de vous retrouver !",
  inspirant: "Chaque grand projet commence par un premier pas.",
  humoristique: "Promis, c'est plus fun que de faire la queue au marché Dantokpa !",
  informatif: "Plus de détails en commentaire.",
};

const hashtagsFor = (prompt: string) => {
  const words = prompt.normalize("NFD").replace(/[̀-ͯ]/g, "").match(/[A-Za-z]{5,}/g) ?? [];
  const tags = [...new Set(words.map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()))].slice(0, 3);
  return [...tags, "Benin"].map((tag) => `#${tag}`).join(" ");
};

/** Une image de démonstration en SVG : aucun appel réseau, et elle survit au rechargement. */
const placeholderImage = (prompt: string) => {
  const hue = [...prompt].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 360;
  const label = prompt.slice(0, 48).replace(/[<&>"]/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue},70%,55%)"/><stop offset="1" stop-color="hsl(${(hue + 60) % 360},70%,35%)"/></linearGradient></defs><rect width="1024" height="1024" fill="url(#g)"/><text x="512" y="500" font-family="sans-serif" font-size="44" fill="white" text-anchor="middle">${label}</text><text x="512" y="570" font-family="sans-serif" font-size="28" fill="white" fill-opacity="0.7" text-anchor="middle">Image générée (API simulée)</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

route("POST", "/posts/generate", async (req, db) => {
  const { workspace, user } = inWorkspace(req, db, "editor");
  assertQuota(db, workspace._id, "aiGenerationsPerMonth");
  const prompt = str(req.body.prompt).trim();
  const tone = str(req.body.tone) || "professionnel";
  // La génération prend quelques secondes côté serveur.
  await new Promise((resolve) => setTimeout(resolve, 1200));
  const subject = prompt.charAt(0).toUpperCase() + prompt.slice(1);
  const content = `${TONE_OPENERS[tone] ?? "📣"} ${subject}${/[.!?]$/.test(subject) ? "" : "."}\n\n${TONE_CLOSERS[tone] ?? TONE_CLOSERS.professionnel}\n\n${hashtagsFor(prompt)}`;
  const generation = {
    _id: newId(), workspace: workspace._id, user: user._id, prompt, content, tone, createdAt: now(),
    ...(req.body.generateImage === true ? { mediaUrl: placeholderImage(prompt), mediaType: "image" as const } : {}),
  };
  db.generations.push(generation);
  return generation;
});

const postInWorkspace = (req: MockRequest, db: MockDb, workspaceId: string) => {
  const post = db.posts.find((p) => p._id === req.params.id && p.workspace === workspaceId);
  if (!post) throw new MockError(404, "post_not_found", "Publication introuvable.");
  return post;
};

route("GET", "/posts/:id", (req, db) => {
  const { workspace } = inWorkspace(req, db, "viewer");
  return serializePost(db, postInWorkspace(req, db, workspace._id));
});

route("PATCH", "/posts/:id", async (req, db) => {
  const { workspace } = inWorkspace(req, db, "editor");
  const post = postInWorkspace(req, db, workspace._id);
  if (post.status === "published") throw new MockError(409, "post_already_published", "Cette publication est déjà en ligne et ne peut plus être modifiée.");

  const { title, content, platforms, scheduledFor, status, removeMedia } = req.body;
  const update: Partial<MockPost> = {};
  if (title !== undefined) update.title = str(title);
  if (content !== undefined) update.content = str(content);
  if (platforms !== undefined) update.platforms = parsePlatforms(platforms);
  if (scheduledFor !== undefined) {
    if (isNaN(Date.parse(str(scheduledFor)))) throw new MockError(400, "bad_request", "La date de publication est invalide.");
    update.scheduledFor = iso(Date.parse(str(scheduledFor)));
  }
  if (status !== undefined) {
    if (!["draft", "scheduled"].includes(str(status))) throw new MockError(400, "bad_request", "Le statut doit être « brouillon » ou « planifié ».");
    update.status = status as "draft" | "scheduled";
  }
  if (req.files.media) Object.assign(update, await storeMedia(req.files.media));
  else if (removeMedia === true || removeMedia === "true") Object.assign(update, { mediaUrl: undefined, mediaType: undefined });

  Object.assign(post, update, { updatedAt: now() });
  return serializePost(db, post);
});

route("DELETE", "/posts/:id", (req, db) => {
  const { workspace } = inWorkspace(req, db, "editor");
  const post = postInWorkspace(req, db, workspace._id);
  db.posts = db.posts.filter((p) => p !== post);
  return { message: "Publication supprimée.", _id: post._id };
});

// --- Tableau de bord, absences, notifications -------------------------------------

route("GET", "/dashboard/stats", (req, db) => {
  const { workspace } = inWorkspace(req, db, "viewer");
  const period = (["week", "month", "year", "all"] as const).find((p) => p === req.query.period) ?? "month";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const from =
    period === "all" ? null
    : period === "year" ? new Date(today.getFullYear(), 0, 1)
    : period === "month" ? new Date(today.getFullYear(), today.getMonth(), 1)
    : new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7));
  const posts = db.posts.filter((p) => p.workspace === workspace._id);
  const inPeriod = (p: MockPost) => !from || Date.parse(p.scheduledFor) >= from.getTime();
  const tomorrow = today.getTime() + DAY;
  const { plan } = effectivePlan(db, workspace._id);
  const used = usage(db, workspace._id);
  return {
    period,
    from: from ? iso(from.getTime()) : null,
    scheduled: posts.filter((p) => p.status === "scheduled").length,
    scheduledToday: posts.filter((p) => p.status === "scheduled" && Date.parse(p.scheduledFor) >= today.getTime() && Date.parse(p.scheduledFor) < tomorrow).length,
    published: posts.filter((p) => p.status === "published" && inPeriod(p)).length,
    failed: posts.filter((p) => p.status === "failed" && inPeriod(p)).length,
    drafts: posts.filter((p) => p.status === "draft").length,
    connectedAccounts: used.socialAccounts,
    connectedAccountsLimit: plan.limits.socialAccounts,
    aiGenerationsThisMonth: used.aiGenerationsPerMonth,
    aiGenerationsLimit: plan.limits.aiGenerationsPerMonth,
    plan: { code: plan.code, name: plan.name },
  };
});

route("GET", "/absences", (req, db) => {
  const { workspace } = inWorkspace(req, db, "viewer");
  const { from, to } = req.query;
  return db.absences
    .filter((a) => a.workspace === workspace._id)
    .filter((a) => !to || isNaN(Date.parse(to)) || Date.parse(a.startsAt) < Date.parse(to))
    .filter((a) => !from || isNaN(Date.parse(from)) || Date.parse(a.endsAt) > Date.parse(from))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .map((a) => ({ ...a, user: userRef(db, a.user) }));
});

route("POST", "/absences", (req, db) => {
  const { workspace, user } = inWorkspace(req, db, "editor");
  const { title, reason, startsAt, endsAt, allDay } = req.body;
  const details: Record<string, string[]> = {};
  const name = str(title).trim();
  if (!name) details.title = ["Le titre est obligatoire."];
  if (!startsAt || isNaN(Date.parse(str(startsAt)))) details.startsAt = ["La date de début est invalide."];
  if (endsAt !== undefined && isNaN(Date.parse(str(endsAt)))) details.endsAt = ["La date de fin est invalide."];
  if (Object.keys(details).length) throw validationError(details);
  const isAllDay = allDay === true || allDay === "true";
  const start = Date.parse(str(startsAt));
  const end = endsAt ? Date.parse(str(endsAt)) : start + (isAllDay ? 24 : 1) * HOUR;
  if (end <= start) throw validationError({ endsAt: ["La fin doit être après le début."] });
  const absence = {
    _id: newId(), workspace: workspace._id, user: user._id, title: name, reason: reason ? str(reason).trim() : undefined,
    startsAt: iso(start), endsAt: iso(end), allDay: isAllDay, createdAt: now(),
  };
  db.absences.push(absence);
  return created({ ...absence, user: userRef(db, user._id) });
});

route("DELETE", "/absences/:id", (req, db) => {
  const { workspace, user, role } = inWorkspace(req, db, "viewer");
  const absence = db.absences.find((a) => a._id === req.params.id && a.workspace === workspace._id);
  if (!absence) throw new MockError(404, "absence_not_found", "Absence introuvable.");
  if (absence.user !== user._id && RANK[role] < RANK.admin) throw new MockError(403, "forbidden", "Seul l'auteur ou un administrateur peut supprimer cette absence.");
  db.absences = db.absences.filter((a) => a !== absence);
  return noContent();
});

const notificationsOf = (db: MockDb, userId: string) => db.notifications.filter((n) => n.user === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

route("GET", "/notifications", (req, db) => {
  const user = currentUser(req, db);
  const all = notificationsOf(db, user._id);
  const unread = all.filter((n) => !n.readAt);
  return { ...paginate(req, req.query.unread === "true" ? unread : all), unread: unread.length };
});

route("GET", "/notifications/unread-count", (req, db) => {
  const user = currentUser(req, db);
  return { unread: notificationsOf(db, user._id).filter((n) => !n.readAt).length };
});

route("POST", "/notifications/read-all", (req, db) => {
  const user = currentUser(req, db);
  const unread = notificationsOf(db, user._id).filter((n) => !n.readAt);
  unread.forEach((n) => (n.readAt = now()));
  return { updated: unread.length };
});

route("POST", "/notifications/:id/read", (req, db) => {
  const user = currentUser(req, db);
  const notification = db.notifications.find((n) => n._id === req.params.id && n.user === user._id);
  if (!notification) throw new MockError(404, "notification_not_found", "Notification introuvable.");
  notification.readAt = now();
  return notification;
});

route("DELETE", "/notifications/:id", (req, db) => {
  const user = currentUser(req, db);
  const notification = db.notifications.find((n) => n._id === req.params.id && n.user === user._id);
  if (!notification) throw new MockError(404, "notification_not_found", "Notification introuvable.");
  db.notifications = db.notifications.filter((n) => n !== notification);
  return noContent();
});

// --- Offres et abonnement de l'espace --------------------------------------------

const sortedPlans = (plans: Plan[]) => [...plans].sort((a, b) => a.sortOrder - b.sortOrder || a.priceMonthly - b.priceMonthly);

route("GET", "/plans", (_req, db) => sortedPlans(db.plans.filter((p) => p.isActive)));

route("GET", "/subscription", (req, db) => {
  const { workspace } = inWorkspace(req, db, "viewer");
  const { plan, subscription } = effectivePlan(db, workspace._id);
  const used = usage(db, workspace._id);
  const pending = db.subscriptions.find((s) => s.workspace === workspace._id && s.status === "pending");
  return {
    plan,
    subscription: subscription && serializeSubscription(db, subscription, "full"),
    pendingRequest: pending ? serializeSubscription(db, pending, "full") : null,
    usage: Object.fromEntries((Object.keys(used) as QuotaKind[]).map((kind) => [kind, { used: used[kind], limit: plan.limits[kind] ?? null }])),
    periodResetsAt: iso(startOfNextMonth()),
  };
});

route("POST", "/subscription/request", (req, db) => {
  const { workspace, user } = inWorkspace(req, db, "admin");
  const cycle = req.body.billingCycle === "yearly" ? "yearly" : "monthly";
  const plan = db.plans.find((p) => p.code === str(req.body.plan).toLowerCase() && p.isActive);
  if (!plan) throw new MockError(404, "plan_not_found", "Cette offre n'existe pas ou n'est plus disponible.");
  if (plan.isDefault || plan.priceMonthly === 0) throw new MockError(400, "plan_is_free", "Cette offre est gratuite : aucune souscription n'est nécessaire.");

  const amount = cycle === "yearly" ? plan.priceYearly : plan.priceMonthly;
  let subscription = db.subscriptions.find((s) => s.workspace === workspace._id && s.status === "pending");
  if (subscription) Object.assign(subscription, { plan: plan._id, billingCycle: cycle, amount, requestedBy: user._id });
  else {
    subscription = { _id: newId(), workspace: workspace._id, plan: plan._id, status: "pending", billingCycle: cycle, amount, currency: "XOF", requestedBy: user._id, createdAt: now() };
    db.subscriptions.push(subscription);
  }
  db.users.filter((u) => u.role === "superadmin").forEach((admin) =>
    notify(db, admin._id, {
      type: "subscription_requested", title: "Nouvelle demande d'abonnement", link: "/admin/subscriptions",
      body: `${user.name} demande l'offre ${plan.name} (${cycle === "yearly" ? "annuelle" : "mensuelle"}) pour « ${workspace.name} ».`,
    }),
  );
  return created({
    subscription: serializeSubscription(db, subscription, "full"),
    message: "Votre demande a été envoyée. Un administrateur activera l'offre dès réception du paiement.",
  });
});

route("DELETE", "/subscription/request", (req, db) => {
  const { workspace } = inWorkspace(req, db, "admin");
  const pending = db.subscriptions.find((s) => s.workspace === workspace._id && s.status === "pending");
  if (!pending) throw new MockError(404, "subscription_not_found", "Aucune demande en attente.");
  cancel(db, pending);
  return noContent();
});

route("GET", "/subscription/history", (req, db) => {
  const { workspace } = inWorkspace(req, db, "viewer");
  return db.subscriptions
    .filter((s) => s.workspace === workspace._id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 50)
    .map((s) => serializeSubscription(db, s, "ref"));
});

// --- Back-office super-admin -------------------------------------------------------

const monthlyAmount = (sub: MockSubscription) => (sub.billingCycle === "yearly" ? Math.round(sub.amount / 12) : sub.amount);

route("GET", "/admin/stats", (req, db) => {
  superadmin(req, db);
  const monthStart = startOfMonth();
  const active = db.subscriptions.filter((s) => s.status === "active" && s.currentPeriodEnd && Date.parse(s.currentPeriodEnd) > Date.now());
  const paid = active.length;
  const total = db.workspaces.length;
  return {
    users: {
      total: db.users.length,
      newThisMonth: db.users.filter((u) => Date.parse(u.createdAt) >= monthStart).length,
      suspended: db.users.filter((u) => u.status === "suspended").length,
    },
    workspaces: { total, paid, free: Math.max(0, total - paid) },
    posts: {
      scheduled: db.posts.filter((p) => p.status === "scheduled").length,
      published: db.posts.filter((p) => p.status === "published").length,
      failed: db.posts.filter((p) => p.status === "failed").length,
      publishedThisMonth: db.posts.filter((p) => p.status === "published" && Date.parse(p.scheduledFor) >= monthStart).length,
    },
    subscriptions: {
      active: paid,
      pending: db.subscriptions.filter((s) => s.status === "pending").length,
      byPlan: sortedPlans(db.plans).map((plan) => {
        const count = active.filter((s) => s.plan === plan._id).length;
        return { code: plan.code, name: plan.name, count: plan.isDefault ? Math.max(0, total - paid) + count : count };
      }),
    },
    revenue: { mrr: active.reduce((sum, sub) => sum + monthlyAmount(sub), 0), currency: "XOF" },
    recentUsers: [...db.users].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5).map(serializeUser),
    pendingRequests: db.subscriptions
      .filter((s) => s.status === "pending")
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5)
      .map((s) => serializeSubscription(db, s, "admin")),
  };
});

route("GET", "/admin/users", (req, db) => {
  superadmin(req, db);
  const { search, status, role } = req.query;
  const users = db.users
    .filter((u) => matches(search, u.name, u.email))
    .filter((u) => !["active", "suspended"].includes(status ?? "") || u.status === status)
    .filter((u) => !["user", "superadmin"].includes(role ?? "") || u.role === role)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((u) => ({ ...serializeUser(u), lastLoginAt: u.lastLoginAt, workspaceCount: db.members.filter((m) => m.user === u._id).length }));
  return paginate(req, users);
});

route("PATCH", "/admin/users/:id", (req, db) => {
  const admin = superadmin(req, db);
  const { status, role } = req.body;
  const details: Record<string, string[]> = {};
  if (status !== undefined && !["active", "suspended"].includes(str(status))) details.status = ["Statut invalide."];
  if (role !== undefined && !["user", "superadmin"].includes(str(role))) details.role = ["Rôle invalide."];
  if (Object.keys(details).length) throw validationError(details);
  if (req.params.id === admin._id && (status === "suspended" || role === "user")) {
    throw new MockError(409, "cannot_modify_self", "Vous ne pouvez pas vous suspendre ni retirer vos propres droits.");
  }
  const user = db.users.find((u) => u._id === req.params.id);
  if (!user) throw new MockError(404, "not_found", "Utilisateur introuvable.");
  if (status !== undefined) user.status = status as MockUser["status"];
  if (role !== undefined) user.role = role as MockUser["role"];
  if (status === "suspended") revokeAllSessions(db, user._id);
  return serializeUser(user);
});

route("GET", "/admin/workspaces", (req, db) => {
  superadmin(req, db);
  const fallback = defaultPlan(db);
  const workspaces = db.workspaces
    .filter((w) => matches(req.query.search, w.name))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((w) => {
      const sub = db.subscriptions.find((s) => s.workspace === w._id && s.status === "active" && s.currentPeriodEnd && Date.parse(s.currentPeriodEnd) > Date.now());
      return {
        _id: w._id, name: w.name, color: w.color, isPersonal: w.isPersonal, owner: userRef(db, w.owner, true), createdAt: w.createdAt,
        memberCount: db.members.filter((m) => m.workspace === w._id).length,
        plan: sub ? planRef(db, sub.plan) : fallback && { _id: fallback._id, code: fallback.code, name: fallback.name },
        currentPeriodEnd: sub?.currentPeriodEnd ?? null,
      };
    });
  return paginate(req, workspaces);
});

route("GET", "/admin/subscriptions", (req, db) => {
  superadmin(req, db);
  const { status } = req.query;
  const subscriptions = db.subscriptions
    .filter((s) => !["pending", "active", "canceled", "expired"].includes(status ?? "") || s.status === status)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((s) => serializeSubscription(db, s, "admin"));
  return paginate(req, subscriptions);
});

route("POST", "/admin/subscriptions", (req, db) => {
  const admin = superadmin(req, db);
  const workspace = db.workspaces.find((w) => w._id === req.body.workspace);
  if (!workspace) throw validationError({ workspace: ["Espace de travail invalide."] });
  if (!req.body.plan) throw validationError({ plan: ["L'offre est obligatoire."] });
  const plan = db.plans.find((p) => p.code === str(req.body.plan).toLowerCase());
  if (!plan) throw new MockError(404, "plan_not_found", "Cette offre n'existe pas.");
  const cycle = req.body.billingCycle === "yearly" ? "yearly" : "monthly";
  db.subscriptions
    .filter((s) => s.workspace === workspace._id && s.status === "pending")
    .forEach((s) => Object.assign(s, { status: "canceled", canceledAt: now() }));
  const pending: MockSubscription = {
    _id: newId(), workspace: workspace._id, plan: plan._id, status: "pending", billingCycle: cycle, currency: "XOF",
    amount: cycle === "yearly" ? plan.priceYearly : plan.priceMonthly, requestedBy: admin._id, createdAt: now(),
  };
  db.subscriptions.push(pending);
  return created(activate(db, pending, admin, req.body));
});

const subscriptionById = (db: MockDb, id: string) => {
  const subscription = db.subscriptions.find((s) => s._id === id);
  if (!subscription) throw new MockError(404, "subscription_not_found", "Abonnement introuvable.");
  return subscription;
};

route("POST", "/admin/subscriptions/:id/activate", (req, db) => {
  const admin = superadmin(req, db);
  return activate(db, subscriptionById(db, req.params.id), admin, req.body);
});

route("POST", "/admin/subscriptions/:id/cancel", (req, db) => {
  superadmin(req, db);
  return cancel(db, subscriptionById(db, req.params.id));
});

const LIMIT_KEYS: QuotaKind[] = ["socialAccounts", "postsPerMonth", "aiGenerationsPerMonth", "members"];

const readPlanBody = (body: Record<string, unknown>, partial: boolean) => {
  const details: Record<string, string[]> = {};
  const data: Partial<Plan> = {};
  const limits: Partial<Plan["limits"]> = {};
  const isInt = (v: unknown) => Number.isInteger(v) && (v as number) >= 0;
  if (!partial || body.code !== undefined) {
    const code = str(body.code).trim().toLowerCase();
    if (!/^[a-z0-9-]{2,30}$/.test(code)) details.code = ["Code invalide (2 à 30 caractères : lettres minuscules, chiffres, tirets)."];
    else data.code = code;
  }
  if (!partial || body.name !== undefined) {
    const name = str(body.name).trim();
    if (!name) details.name = ["Le nom est obligatoire."];
    else data.name = name.slice(0, 60);
  }
  if (body.description !== undefined) data.description = str(body.description).slice(0, 300);
  for (const key of ["priceMonthly", "priceYearly"] as const) {
    if (!partial || body[key] !== undefined) {
      if (!isInt(body[key])) details[key] = ["Le prix doit être un nombre entier de FCFA, positif ou nul."];
      else data[key] = body[key] as number;
    }
  }
  if (body.limits !== undefined) {
    const input = body.limits as Record<string, unknown>;
    for (const key of LIMIT_KEYS) {
      const value = input?.[key];
      if (value === undefined) continue;
      if (value !== null && !isInt(value)) details[`limits.${key}`] = ["La limite doit être un entier positif, ou vide pour illimité."];
      else limits[key] = value as number | null;
    }
  }
  if (body.features !== undefined) {
    if (!Array.isArray(body.features)) details.features = ["Les avantages doivent être une liste."];
    else data.features = body.features.map((f) => str(f).trim()).filter(Boolean).slice(0, 12);
  }
  if (body.highlighted !== undefined) data.highlighted = body.highlighted === true;
  if (body.isActive !== undefined) data.isActive = body.isActive === true;
  if (body.sortOrder !== undefined) data.sortOrder = Number(body.sortOrder) || 0;
  if (Object.keys(details).length) throw validationError(details);
  return { data, limits };
};

route("GET", "/admin/plans", (req, db) => {
  superadmin(req, db);
  return sortedPlans(db.plans);
});

route("POST", "/admin/plans", (req, db) => {
  superadmin(req, db);
  const { data, limits } = readPlanBody(req.body, false);
  if (db.plans.some((p) => p.code === data.code)) throw validationError({ code: ["Ce code est déjà utilisé."] });
  const plan: Plan = {
    _id: newId(), code: "", name: "", description: "", priceMonthly: 0, priceYearly: 0, currency: "XOF", features: [],
    highlighted: false, isDefault: false, isActive: true, sortOrder: 0, ...data,
    limits: { socialAccounts: null, postsPerMonth: null, aiGenerationsPerMonth: null, members: null, ...limits },
  };
  db.plans.push(plan);
  return created(plan);
});

route("PATCH", "/admin/plans/:id", (req, db) => {
  superadmin(req, db);
  const plan = db.plans.find((p) => p._id === req.params.id);
  if (!plan) throw new MockError(404, "not_found", "Offre introuvable.");
  const { data, limits } = readPlanBody(req.body, true);
  if (data.code && data.code !== plan.code && db.plans.some((p) => p.code === data.code)) throw validationError({ code: ["Ce code est déjà utilisé."] });
  if (plan.isDefault && data.isActive === false) throw new MockError(409, "default_plan_required", "L'offre par défaut ne peut pas être désactivée.");
  Object.assign(plan, data, { limits: { ...plan.limits, ...limits } });
  return plan;
});

route("GET", "/admin/system", (req, db) => {
  superadmin(req, db);
  return {
    database: "ok",
    email: { configured: false },
    services: [
      { id: "zernio", label: "Zernio (publication)", required: true, configured: false, disables: "Simulé dans le navigateur" },
      { id: "gemini", label: "Gemini (Marketa AI)", required: false, configured: false, disables: "Simulé dans le navigateur" },
      { id: "cloudinary", label: "Cloudinary (médias)", required: false, configured: false, disables: "Simulé dans le navigateur" },
    ],
  };
});

route("POST", "/admin/system/test-email", (req, db) => {
  const admin = superadmin(req, db);
  const to = str(req.body.to || admin.email).trim();
  if (!EMAIL_PATTERN.test(to)) throw validationError({ to: ["Adresse e-mail invalide."] });
  sendEmail(to, "E-mail de test Comfast");
  return { message: `E-mail de test envoyé à ${to} (affiché dans la console du navigateur).` };
});
