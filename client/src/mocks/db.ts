import type { Plan, PostStatus, Role, ServerPlatform, SubscriptionStatus } from "@/types/api";

// Données de l'API simulée : les mêmes collections que MongoDB côté serveur,
// gardées dans le localStorage du navigateur pour survivre au rechargement.
// Le jeu de départ reproduit `npm run seed` (server/scripts/seed.ts).

export interface MockUser {
  _id: string;
  name: string;
  email: string;
  password: string | null;
  avatarUrl: string | null;
  provider: "local" | "google";
  emailVerified: boolean;
  role: "user" | "superadmin";
  status: "active" | "suspended";
  timezone: string;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface MockWorkspace {
  _id: string;
  name: string;
  color: string;
  isPersonal: boolean;
  owner: string;
  createdAt: string;
}

export interface MockMember {
  _id: string;
  workspace: string;
  user: string;
  role: Role;
  joinedAt: string;
  invitedBy?: string;
}

export interface MockInvitation {
  _id: string;
  workspace: string;
  email: string;
  role: Exclude<Role, "owner">;
  status: "pending" | "accepted" | "revoked" | "expired";
  token: string;
  invitedBy: string;
  expiresAt: string;
  createdAt: string;
}

export interface MockAccount {
  _id: string;
  workspace: string;
  user: string;
  platform: ServerPlatform;
  handle: string;
  status: "connected" | "disconnected";
  avatarUrl?: string | null;
  createdAt: string;
}

export interface MockPost {
  _id: string;
  workspace: string;
  user: string;
  title?: string;
  content: string;
  platforms: ServerPlatform[];
  mediaUrl?: string;
  mediaType?: "image" | "video";
  scheduledFor: string;
  status: PostStatus;
  createdAt: string;
  updatedAt: string;
}

export interface MockAbsence {
  _id: string;
  workspace: string;
  user: string;
  title: string;
  reason?: string;
  startsAt: string;
  endsAt: string;
  allDay: boolean;
  createdAt: string;
}

export interface MockGeneration {
  _id: string;
  workspace: string;
  user: string;
  prompt: string;
  content: string;
  tone?: string;
  mediaUrl?: string;
  mediaType?: "image";
  createdAt: string;
}

export interface MockSubscription {
  _id: string;
  workspace: string;
  plan: string;
  status: SubscriptionStatus;
  billingCycle: "monthly" | "yearly";
  amount: number;
  currency: string;
  currentPeriodStart?: string;
  currentPeriodEnd?: string;
  requestedBy?: string;
  activatedBy?: string;
  activatedAt?: string;
  canceledAt?: string;
  paymentReference?: string;
  note?: string;
  createdAt: string;
}

export interface MockNotification {
  _id: string;
  user: string;
  workspace?: string;
  type: string;
  title: string;
  body?: string;
  link?: string;
  readAt: string | null;
  createdAt: string;
}

export interface MockSession {
  access: string;
  refresh: string;
  user: string;
}

export interface MockEmailToken {
  token: string;
  user: string;
  type: "verify_email" | "password_reset";
  expiresAt: string;
  usedAt: string | null;
}

/** Une connexion OAuth commencée : `GET /oauth/sync` la transforme en compte. */
export interface MockPendingConnect {
  workspace: string;
  user: string;
  platform: ServerPlatform;
}

export interface MockDb {
  version: number;
  users: MockUser[];
  workspaces: MockWorkspace[];
  members: MockMember[];
  invitations: MockInvitation[];
  accounts: MockAccount[];
  posts: MockPost[];
  absences: MockAbsence[];
  generations: MockGeneration[];
  plans: Plan[];
  subscriptions: MockSubscription[];
  notifications: MockNotification[];
  sessions: MockSession[];
  emailTokens: MockEmailToken[];
  pendingConnects: MockPendingConnect[];
}

// À incrémenter quand la forme des données change : l'ancienne base est
// alors remplacée par un nouveau jeu de départ.
const VERSION = 2;
const STORAGE_KEY = "comfast:mock-db";

export const DEMO_PASSWORD = "Comfast2026";
export const ADMIN_EMAIL = "admin@comfast.app";

export const DEMO_USERS = [
  { name: "Aïcha Houngbédji", email: "aicha.houngbedji@demo.comfast.app", hint: "propriétaire de l'agence, offre Professional" },
  { name: "Koffi Adjovi", email: "koffi.adjovi@demo.comfast.app", hint: "éditeur de l'agence" },
  { name: "Rachidatou Bio", email: "rachidatou.bio@demo.comfast.app", hint: "lecteur de l'agence" },
  { name: "Sèna Dossou", email: "sena.dossou@demo.comfast.app", hint: "demande d'offre Organization en attente" },
];

// --- Identifiants et dates ----------------------------------------------------

/** 24 caractères hexadécimaux, comme un ObjectId MongoDB. */
export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");

export const newToken = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(36)).join("").slice(0, 43);

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export const iso = (ms: number) => new Date(ms).toISOString();

// --- Jeu de départ -------------------------------------------------------------

const DEFAULT_PLANS: Omit<Plan, "_id">[] = [
  {
    code: "starter", name: "Starter", sortOrder: 1, isDefault: true, highlighted: false, isActive: true, currency: "XOF",
    description: "Pour démarrer avec la planification de vos publications.",
    priceMonthly: 0, priceYearly: 0,
    limits: { socialAccounts: 2, postsPerMonth: 10, aiGenerationsPerMonth: 5, members: 1 },
    features: ["2 comptes sociaux", "10 publications par mois", "5 générations IA par mois", "Tableau de bord"],
  },
  {
    code: "professional", name: "Professional", sortOrder: 2, isDefault: false, highlighted: true, isActive: true, currency: "XOF",
    description: "Tout ce qu'il faut pour développer et automatiser votre présence.",
    priceMonthly: 10_000, priceYearly: 100_000,
    limits: { socialAccounts: null, postsPerMonth: null, aiGenerationsPerMonth: 200, members: 3 },
    features: ["Comptes sociaux illimités", "Publications illimitées", "200 générations IA par mois", "3 membres", "Support prioritaire"],
  },
  {
    code: "organization", name: "Organization", sortOrder: 3, isDefault: false, highlighted: false, isActive: true, currency: "XOF",
    description: "Pour les équipes et agences qui gèrent plusieurs marques.",
    priceMonthly: 35_000, priceYearly: 350_000,
    limits: { socialAccounts: null, postsPerMonth: null, aiGenerationsPerMonth: null, members: 10 },
    features: ["Tout Professional", "10 membres", "Générations IA illimitées", "Support dédié"],
  },
];

export const createUser = (db: MockDb, input: Pick<MockUser, "name" | "email"> & Partial<MockUser>): MockUser => {
  const user: MockUser = {
    _id: newId(), password: null, avatarUrl: null, provider: "local", emailVerified: false, role: "user",
    status: "active", timezone: "Africa/Porto-Novo", lastLoginAt: null, createdAt: iso(Date.now()), ...input,
  };
  db.users.push(user);
  return user;
};

export const createWorkspace = (db: MockDb, owner: MockUser, input: { name: string; color?: string; isPersonal?: boolean; at?: string }) => {
  const now = input.at ?? iso(Date.now());
  const workspace: MockWorkspace = {
    _id: newId(), name: input.name, color: input.color ?? "#ef4444", isPersonal: input.isPersonal ?? false, owner: owner._id, createdAt: now,
  };
  db.workspaces.push(workspace);
  db.members.push({ _id: newId(), workspace: workspace._id, user: owner._id, role: "owner", joinedAt: now });
  return workspace;
};

/**
 * Comme le serveur : chaque compte a un espace personnel « <nom>'s Workspace »,
 * daté de la création du compte. Les espaces rejoints ensuite passent donc
 * devant, et la connexion ouvre directement l'agence pour les comptes de démo.
 */
export const createPersonalWorkspace = (db: MockDb, user: MockUser) =>
  createWorkspace(db, user, { name: `${user.name || user.email}'s Workspace`, isPersonal: true, at: user.createdAt });

const empty = (): MockDb => ({
  version: VERSION, users: [], workspaces: [], members: [], invitations: [], accounts: [], posts: [], absences: [],
  generations: [], plans: [], subscriptions: [], notifications: [], sessions: [], emailTokens: [], pendingConnects: [],
});

export const seed = (): MockDb => {
  const db = empty();
  const now = Date.now();
  // Créés « il y a quelques jours » pour que l'ordre d'arrivée soit lisible.
  const past = (days: number) => iso(now - days * DAY);

  db.plans = DEFAULT_PLANS.map((plan) => ({ ...plan, _id: newId() }));
  const [, professional, organization] = db.plans;

  const admin = createUser(db, { name: "Administrateur Comfast", email: ADMIN_EMAIL, password: DEMO_PASSWORD, role: "superadmin", emailVerified: true, createdAt: past(30) });
  createPersonalWorkspace(db, admin);

  const [aicha, koffi, rachidatou, sena] = DEMO_USERS.map(({ name, email }, index) => {
    const user = createUser(db, { name, email, password: DEMO_PASSWORD, emailVerified: true, createdAt: past(20 - index * 3) });
    createPersonalWorkspace(db, user);
    return user;
  });

  const agency = createWorkspace(db, aicha, { name: "Agence Wémè Digital", color: "#01af3e", at: past(14) });
  db.members.push(
    { _id: newId(), workspace: agency._id, user: koffi._id, role: "editor", joinedAt: past(10), invitedBy: aicha._id },
    { _id: newId(), workspace: agency._id, user: rachidatou._id, role: "viewer", joinedAt: past(8), invitedBy: aicha._id },
  );

  db.accounts.push(
    { _id: newId(), workspace: agency._id, user: aicha._id, platform: "linkedin", handle: "Agence Wémè Digital", status: "connected", createdAt: past(12) },
    { _id: newId(), workspace: agency._id, user: aicha._id, platform: "instagram", handle: "@wemedigital", status: "connected", createdAt: past(12) },
    { _id: newId(), workspace: agency._id, user: koffi._id, platform: "facebook", handle: "Wémè Digital Cotonou", status: "connected", createdAt: past(9) },
  );

  // Heure locale du navigateur, décalée de quelques jours autour d'aujourd'hui.
  const at = (offsetDays: number, hour: number) => {
    const date = new Date(now + offsetDays * DAY);
    date.setHours(hour, 0, 0, 0);
    return iso(date.getTime());
  };

  const posts: Array<Omit<MockPost, "_id" | "workspace" | "createdAt" | "updatedAt">> = [
    { title: "Lancement de la boutique en ligne de Tissus d'Abomey", content: "Les pagnes tissés d'Abomey arrivent en ligne ! Livraison à Cotonou, Porto-Novo et Parakou. #MadeInBenin #Artisanat", platforms: ["linkedin", "instagram"], scheduledFor: at(1, 9), status: "scheduled", user: aicha._id },
    { title: "Atelier marketing digital à Porto-Novo", content: "Samedi, atelier gratuit sur la communication digitale pour les PME de l'Ouémé. Inscriptions ouvertes. #PortoNovo #PME", platforms: ["facebook", "linkedin"], scheduledFor: at(2, 15), status: "scheduled", user: koffi._id },
    { title: "Offre spéciale fête de l'indépendance", content: "Pour le 1er août, -20 % sur tous nos forfaits de gestion de réseaux sociaux. #Bénin #FêteNationale", platforms: ["instagram"], scheduledFor: at(4, 10), status: "scheduled", user: aicha._id },
    { title: "Témoignage client : Café Ganvié", content: "« Grâce à Wémè Digital, nos réservations ont doublé en trois mois. » — Café Ganvié, Cotonou.", platforms: ["linkedin"], scheduledFor: at(0, 23), status: "scheduled", user: koffi._id },
    { title: "Bilan du salon de l'entrepreneuriat de Cotonou", content: "Merci à tous ceux qui sont passés sur notre stand au salon de l'entrepreneuriat ! #Cotonou #Entrepreneuriat", platforms: ["linkedin", "facebook"], scheduledFor: at(-3, 11), status: "published", user: aicha._id },
    { title: "Nouveau site pour la Pharmacie Les Cocotiers", content: "Le nouveau site de la Pharmacie Les Cocotiers est en ligne, avec la carte des gardes à Cotonou.", platforms: ["facebook"], scheduledFor: at(-6, 9), status: "published", user: koffi._id },
    { title: "Vidéo coulisses du tournage à Ouidah", content: "Les coulisses de notre tournage sur la Route des Esclaves à Ouidah. #Ouidah #Patrimoine", platforms: ["instagram"], scheduledFor: at(-1, 14), status: "failed", user: aicha._id },
    { title: "Idées de contenus pour la rentrée", content: "Brouillon : série de posts sur la rentrée scolaire à Parakou et Natitingou.", platforms: ["linkedin"], scheduledFor: at(7, 8), status: "draft", user: rachidatou._id },
  ];
  db.posts = posts.map((post) => ({ ...post, _id: newId(), workspace: agency._id, createdAt: past(2), updatedAt: past(2) }));

  db.generations.push({
    _id: newId(), workspace: agency._id, user: aicha._id, tone: "professionnel", createdAt: past(1),
    prompt: "Annonce d'un atelier gratuit pour les PME de Porto-Novo",
    content: "📣 Atelier gratuit samedi à Porto-Novo : boostez la visibilité de votre PME sur les réseaux sociaux ! #PME #Bénin",
  });

  db.absences.push({
    _id: newId(), workspace: agency._id, user: koffi._id, title: "Congés à Grand-Popo", reason: "Retour lundi",
    startsAt: at(3, 0), endsAt: at(4, 0), allDay: true, createdAt: past(1),
  });

  db.subscriptions.push({
    _id: newId(), workspace: agency._id, plan: professional._id, status: "active", billingCycle: "monthly", currency: "XOF",
    amount: professional.priceMonthly, currentPeriodStart: past(10), currentPeriodEnd: iso(now + 20 * DAY),
    requestedBy: aicha._id, activatedBy: admin._id, activatedAt: past(10), paymentReference: "MTN MoMo 0197000000", createdAt: past(11),
  });

  const senaWorkspace = db.workspaces.find((w) => w.owner === sena._id && w.isPersonal)!;
  db.subscriptions.push({
    _id: newId(), workspace: senaWorkspace._id, plan: organization._id, status: "pending", billingCycle: "yearly", currency: "XOF",
    amount: organization.priceYearly, requestedBy: sena._id, createdAt: past(1),
  });

  const notification = (input: Omit<MockNotification, "_id" | "readAt" | "createdAt"> & { readAt?: string | null; createdAt?: string }) =>
    db.notifications.push({ _id: newId(), readAt: null, createdAt: past(0), ...input });

  notification({ user: admin._id, type: "subscription_requested", title: "Nouvelle demande d'abonnement", body: `Sèna Dossou demande l'offre Organization (annuelle) pour « ${senaWorkspace.name} ».`, link: "/admin/subscriptions", createdAt: past(1) });
  notification({ user: aicha._id, workspace: agency._id, type: "post_published", title: "Publication en ligne", body: "« Bilan du salon de l'entrepreneuriat de Cotonou » a été publiée sur linkedin, facebook.", link: "/dashboard", createdAt: past(3) });
  notification({ user: aicha._id, workspace: agency._id, type: "post_failed", title: "Échec de publication", body: "« Vidéo coulisses du tournage à Ouidah » n'a pas pu être publiée. Vérifiez vos comptes connectés puis replanifiez-la.", link: "/dashboard", createdAt: past(1) });
  notification({ user: aicha._id, workspace: agency._id, type: "subscription_activated", title: "Offre Professional activée", body: "L'offre Professional est active pour « Agence Wémè Digital ».", link: "/settings/billing", readAt: past(9), createdAt: past(10) });

  return db;
};

// --- Persistance -------------------------------------------------------------

const read = (): MockDb | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MockDb;
    return parsed.version === VERSION ? parsed : null;
  } catch {
    return null;
  }
};

let db: MockDb = read() ?? seed();

export const getDb = () => db;

/** Best effort : un stockage plein ou bloqué garde simplement les données en mémoire. */
export const saveDb = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Quota dépassé (médias volumineux) ou stockage bloqué.
  }
};

/** Repart du jeu de départ. Les sessions sont perdues : il faut se reconnecter. */
export const resetDb = () => {
  db = seed();
  saveDb();
};
