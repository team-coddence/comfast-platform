// The spec actually served at /api/docs: the original document (openapi.ts)
// plus everything added with /api/v1 — auth sessions, dashboard, notifications,
// absences, plans and subscriptions, the superadmin back office and health.
//
// Kept in its own file so the original stays readable; the two are merged here.

import { openApiSpec } from "./openapi.js";

const objectId = { type: "string", pattern: "^[a-f\\d]{24}$", example: "665f1a2b3c4d5e6f7a8b9c0d" };

const err = (description: string, code: string) => ({
    description,
    content: { "application/json": { schema: { $ref: "#/components/schemas/Error" }, example: { error: { code, message: description } } } },
});

const UNAUTHORIZED = err("Jeton absent, invalide ou expiré", "token_expired");
const FORBIDDEN = err("Droits insuffisants", "forbidden");
const VALIDATION = err("Données invalides (détail par champ dans `details`)", "validation_error");
const NOT_FOUND = err("Ressource introuvable", "not_found");

const json = (schema: object) => ({ content: { "application/json": { schema } } });
const ok = (description: string, schema: object) => ({ description, ...json(schema) });
const body = (properties: Record<string, object>, required: string[] = []) => ({
    required: true,
    ...json({ type: "object", properties, ...(required.length ? { required } : {}) }),
});
const page = (item: object) => ({
    type: "object",
    properties: {
        count: { type: "integer" },
        next: { type: "string", nullable: true },
        previous: { type: "string", nullable: true },
        results: { type: "array", items: item },
    },
});
const pageParams = [
    { name: "page", in: "query", schema: { type: "integer", minimum: 1 } },
    { name: "page_size", in: "query", schema: { type: "integer", minimum: 1, maximum: 500 } },
];
const idParam = { name: "id", in: "path", required: true, schema: objectId };
const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const PUBLIC: never[] = [];
const BEARER_ONLY = [{ bearerAuth: [] }];

const schemas = {
    Error: {
        type: "object",
        description: "Format unique de toutes les erreurs.",
        properties: {
            error: {
                type: "object",
                properties: {
                    code: { type: "string", example: "validation_error" },
                    message: { type: "string", example: "Certaines données sont invalides." },
                    details: { type: "object", additionalProperties: true, example: { email: ["Adresse e-mail invalide."] } },
                },
                required: ["code", "message"],
            },
        },
    },
    SessionUser: {
        type: "object",
        properties: {
            _id: objectId,
            name: { type: "string", example: "Aïcha Houngbédji" },
            email: { type: "string", format: "email" },
            avatarUrl: { type: "string", nullable: true },
            provider: { type: "string", enum: ["local", "google", "twitter", "linkedin"] },
            emailVerified: { type: "boolean" },
            role: { type: "string", enum: ["user", "superadmin"] },
            status: { type: "string", enum: ["active", "suspended"] },
            timezone: { type: "string", example: "Africa/Porto-Novo" },
            hasPassword: { type: "boolean" },
        },
    },
    Session: {
        type: "object",
        properties: {
            access: { type: "string", description: "JWT d'accès, valable 15 minutes" },
            refresh: { type: "string", description: "Jeton de rafraîchissement opaque, valable 7 jours, à usage unique (rotation)" },
            token: { type: "string", description: "Alias de `access`, pour compatibilité" },
            user: ref("SessionUser"),
            defaultWorkspaceId: objectId,
        },
    },
    Plan: {
        type: "object",
        properties: {
            _id: objectId,
            code: { type: "string", example: "professional" },
            name: { type: "string", example: "Professional" },
            description: { type: "string" },
            priceMonthly: { type: "integer", description: "FCFA, entier", example: 10000 },
            priceYearly: { type: "integer", description: "FCFA, entier", example: 100000 },
            currency: { type: "string", example: "XOF" },
            limits: {
                type: "object",
                description: "`null` = illimité",
                properties: {
                    socialAccounts: { type: "integer", nullable: true },
                    postsPerMonth: { type: "integer", nullable: true },
                    aiGenerationsPerMonth: { type: "integer", nullable: true },
                    members: { type: "integer", nullable: true },
                },
            },
            features: { type: "array", items: { type: "string" } },
            highlighted: { type: "boolean" },
            isDefault: { type: "boolean" },
            isActive: { type: "boolean" },
        },
    },
    Subscription: {
        type: "object",
        properties: {
            _id: objectId,
            workspace: objectId,
            plan: ref("Plan"),
            status: { type: "string", enum: ["pending", "active", "canceled", "expired"] },
            billingCycle: { type: "string", enum: ["monthly", "yearly"] },
            amount: { type: "integer", description: "FCFA, entier" },
            currentPeriodStart: { type: "string", format: "date-time", nullable: true },
            currentPeriodEnd: { type: "string", format: "date-time", nullable: true },
            paymentReference: { type: "string", nullable: true },
        },
    },
    Notification: {
        type: "object",
        properties: {
            _id: objectId,
            type: { type: "string", example: "post_published" },
            title: { type: "string" },
            body: { type: "string" },
            link: { type: "string", example: "/dashboard" },
            readAt: { type: "string", format: "date-time", nullable: true },
            createdAt: { type: "string", format: "date-time" },
        },
    },
    Absence: {
        type: "object",
        properties: {
            _id: objectId,
            title: { type: "string" },
            reason: { type: "string" },
            startsAt: { type: "string", format: "date-time" },
            endsAt: { type: "string", format: "date-time" },
            allDay: { type: "boolean" },
            user: { $ref: "#/components/schemas/User" },
        },
    },
    DashboardStats: {
        type: "object",
        properties: {
            period: { type: "string", enum: ["week", "month", "year", "all"] },
            scheduled: { type: "integer" },
            scheduledToday: { type: "integer" },
            published: { type: "integer" },
            failed: { type: "integer" },
            drafts: { type: "integer" },
            connectedAccounts: { type: "integer" },
            connectedAccountsLimit: { type: "integer", nullable: true },
            aiGenerationsThisMonth: { type: "integer" },
            aiGenerationsLimit: { type: "integer", nullable: true },
            plan: { type: "object", properties: { code: { type: "string" }, name: { type: "string" } } },
        },
    },
};

const paths = {
    // --------------------------------------------------------------- Health
    "/api/health/": {
        get: {
            tags: ["Système"], summary: "État de l'API et de la base", security: PUBLIC,
            responses: {
                200: ok("Opérationnel", { type: "object", properties: { status: { type: "string", example: "ok" }, db: { type: "string", example: "ok" } } }),
                503: { description: "Base de données injoignable" },
            },
        },
    },

    // ----------------------------------------------------------------- Auth
    "/api/v1/auth/providers": {
        get: {
            tags: ["Auth"], summary: "Méthodes de connexion disponibles", security: PUBLIC,
            responses: { 200: ok("Méthodes", { type: "object", properties: { password: { type: "boolean" }, google: { type: "boolean" } } }) },
        },
    },
    "/api/v1/auth/register": {
        post: {
            tags: ["Auth"], summary: "Créer un compte", security: PUBLIC,
            description: "Crée l'espace personnel, envoie l'e-mail de confirmation et ouvre une session. Mot de passe : 8 caractères minimum, au moins une lettre et un chiffre. Limité à 5 tentatives par minute.",
            requestBody: body({ name: { type: "string" }, email: { type: "string", format: "email" }, password: { type: "string", format: "password" } }, ["name", "email", "password"]),
            responses: { 201: ok("Compte créé", ref("Session")), 400: VALIDATION, 409: err("Adresse déjà utilisée", "email_taken"), 429: err("Trop de tentatives", "rate_limited") },
        },
    },
    "/api/v1/auth/login": {
        post: {
            tags: ["Auth"], summary: "Se connecter", security: PUBLIC,
            requestBody: body({ email: { type: "string", format: "email" }, password: { type: "string", format: "password" } }, ["email", "password"]),
            responses: { 200: ok("Session", ref("Session")), 401: err("Identifiants incorrects", "invalid_credentials"), 403: err("Compte suspendu", "account_suspended"), 429: err("Trop de tentatives", "rate_limited") },
        },
    },
    "/api/v1/auth/token/refresh": {
        post: {
            tags: ["Auth"], summary: "Renouveler la session", security: PUBLIC,
            description: "Consomme le jeton de rafraîchissement et en renvoie un nouveau. Réutiliser un jeton déjà consommé révoque toute la session.",
            requestBody: body({ refresh: { type: "string" } }, ["refresh"]),
            responses: { 200: ok("Nouvelle paire", { type: "object", properties: { access: { type: "string" }, refresh: { type: "string" } } }), 401: err("Session expirée", "invalid_refresh_token") },
        },
    },
    "/api/v1/auth/logout": {
        post: {
            tags: ["Auth"], summary: "Se déconnecter (révoque le jeton de rafraîchissement)", security: PUBLIC,
            requestBody: body({ refresh: { type: "string" } }),
            responses: { 200: { description: "Déconnecté" } },
        },
    },
    "/api/v1/auth/me": {
        get: { tags: ["Auth"], summary: "Utilisateur connecté", security: BEARER_ONLY, responses: { 200: ok("Utilisateur", ref("SessionUser")), 401: UNAUTHORIZED } },
        patch: {
            tags: ["Auth"], summary: "Modifier son profil", security: BEARER_ONLY,
            requestBody: body({ name: { type: "string" }, timezone: { type: "string", example: "Africa/Porto-Novo" }, avatarUrl: { type: "string", nullable: true } }),
            responses: { 200: ok("Utilisateur", ref("SessionUser")), 400: VALIDATION, 401: UNAUTHORIZED },
        },
    },
    "/api/v1/auth/change-password": {
        post: {
            tags: ["Auth"], summary: "Changer de mot de passe", security: BEARER_ONLY,
            description: "Déconnecte les autres appareils et renvoie une nouvelle session pour celui-ci.",
            requestBody: body({ currentPassword: { type: "string" }, newPassword: { type: "string" } }, ["newPassword"]),
            responses: { 200: ok("Nouvelle session", ref("Session")), 400: VALIDATION, 401: UNAUTHORIZED },
        },
    },
    "/api/v1/auth/password-reset": {
        post: {
            tags: ["Auth"], summary: "Demander un lien de réinitialisation", security: PUBLIC,
            description: "Réponse identique que l'adresse existe ou non. Lien valable 30 minutes.",
            requestBody: body({ email: { type: "string", format: "email" } }, ["email"]),
            responses: { 200: { description: "Demande prise en compte" }, 400: VALIDATION },
        },
    },
    "/api/v1/auth/password-reset/confirm": {
        post: {
            tags: ["Auth"], summary: "Définir un nouveau mot de passe", security: PUBLIC,
            requestBody: body({ token: { type: "string" }, password: { type: "string" } }, ["token", "password"]),
            responses: { 200: { description: "Mot de passe réinitialisé" }, 400: err("Lien invalide ou expiré", "invalid_token") },
        },
    },
    "/api/v1/auth/verify-email": {
        post: {
            tags: ["Auth"], summary: "Confirmer son adresse e-mail", security: PUBLIC,
            requestBody: body({ token: { type: "string" } }, ["token"]),
            responses: { 200: { description: "Adresse confirmée" }, 400: err("Lien invalide ou expiré", "invalid_token") },
        },
    },
    "/api/v1/auth/verify-email/resend": {
        post: { tags: ["Auth"], summary: "Renvoyer l'e-mail de confirmation", security: BEARER_ONLY, responses: { 200: { description: "Envoyé" }, 401: UNAUTHORIZED } },
    },

    // ------------------------------------------------------------ Dashboard
    "/api/v1/dashboard/stats": {
        get: {
            tags: ["Tableau de bord"], summary: "Chiffres des cartes du tableau de bord", description: "**Rôle minimum :** viewer.",
            parameters: [{ name: "period", in: "query", schema: { type: "string", enum: ["week", "month", "year", "all"], default: "month" } }],
            responses: { 200: ok("Statistiques", ref("DashboardStats")), 401: UNAUTHORIZED, 403: FORBIDDEN },
        },
    },

    // -------------------------------------------------------- Notifications
    "/api/v1/notifications": {
        get: {
            tags: ["Notifications"], summary: "Mes notifications", security: BEARER_ONLY,
            parameters: [{ name: "unread", in: "query", schema: { type: "boolean" } }, ...pageParams],
            responses: { 200: ok("Page de notifications (+ `unread`)", page(ref("Notification"))), 401: UNAUTHORIZED },
        },
    },
    "/api/v1/notifications/unread-count": {
        get: { tags: ["Notifications"], summary: "Nombre de notifications non lues", security: BEARER_ONLY, responses: { 200: ok("Compteur", { type: "object", properties: { unread: { type: "integer" } } }) } },
    },
    "/api/v1/notifications/read-all": {
        post: { tags: ["Notifications"], summary: "Tout marquer comme lu", security: BEARER_ONLY, responses: { 200: ok("Nombre mis à jour", { type: "object", properties: { updated: { type: "integer" } } }) } },
    },
    "/api/v1/notifications/{id}/read": {
        post: { tags: ["Notifications"], summary: "Marquer comme lue", security: BEARER_ONLY, parameters: [idParam], responses: { 200: ok("Notification", ref("Notification")), 404: NOT_FOUND } },
    },
    "/api/v1/notifications/{id}": {
        delete: { tags: ["Notifications"], summary: "Supprimer", security: BEARER_ONLY, parameters: [idParam], responses: { 204: { description: "Supprimée" }, 404: NOT_FOUND } },
    },

    // ------------------------------------------------------------- Absences
    "/api/v1/absences": {
        get: {
            tags: ["Absences"], summary: "Absences de l'espace", description: "**Rôle minimum :** viewer.",
            parameters: [{ name: "from", in: "query", schema: { type: "string", format: "date-time" } }, { name: "to", in: "query", schema: { type: "string", format: "date-time" } }],
            responses: { 200: ok("Absences", { type: "array", items: ref("Absence") }) },
        },
        post: {
            tags: ["Absences"], summary: "Déclarer une absence", description: "**Rôle minimum :** editor.",
            requestBody: body({ title: { type: "string" }, reason: { type: "string" }, startsAt: { type: "string", format: "date-time" }, endsAt: { type: "string", format: "date-time" }, allDay: { type: "boolean" } }, ["title", "startsAt"]),
            responses: { 201: ok("Créée", ref("Absence")), 400: VALIDATION },
        },
    },
    "/api/v1/absences/{id}": {
        delete: { tags: ["Absences"], summary: "Supprimer (auteur ou admin)", parameters: [idParam], responses: { 204: { description: "Supprimée" }, 403: FORBIDDEN, 404: NOT_FOUND } },
    },

    // ------------------------------------------------------ Plans & billing
    "/api/v1/plans": {
        get: { tags: ["Abonnements"], summary: "Offres disponibles (public)", security: PUBLIC, responses: { 200: ok("Offres", { type: "array", items: ref("Plan") }) } },
    },
    "/api/v1/subscription": {
        get: {
            tags: ["Abonnements"], summary: "Offre, consommation et demande en cours de l'espace actif", description: "**Rôle minimum :** viewer.",
            responses: {
                200: ok("Vue d'ensemble", {
                    type: "object",
                    properties: {
                        plan: ref("Plan"),
                        subscription: { allOf: [ref("Subscription")], nullable: true },
                        pendingRequest: { allOf: [ref("Subscription")], nullable: true },
                        usage: { type: "object", additionalProperties: { type: "object", properties: { used: { type: "integer" }, limit: { type: "integer", nullable: true } } } },
                        periodResetsAt: { type: "string", format: "date-time" },
                    },
                }),
            },
        },
    },
    "/api/v1/subscription/request": {
        post: {
            tags: ["Abonnements"], summary: "Demander une offre payante", description: "**Rôle minimum :** admin. Un super-administrateur l'active à réception du paiement.",
            requestBody: body({ plan: { type: "string", example: "professional" }, billingCycle: { type: "string", enum: ["monthly", "yearly"] } }, ["plan"]),
            responses: { 201: ok("Demande créée", { type: "object", properties: { subscription: ref("Subscription"), message: { type: "string" } } }), 400: err("Offre gratuite", "plan_is_free"), 404: err("Offre inconnue", "plan_not_found") },
        },
        delete: { tags: ["Abonnements"], summary: "Retirer la demande en attente", description: "**Rôle minimum :** admin.", responses: { 204: { description: "Retirée" }, 404: NOT_FOUND } },
    },
    "/api/v1/subscription/history": {
        get: { tags: ["Abonnements"], summary: "Historique des abonnements de l'espace", responses: { 200: ok("Historique", { type: "array", items: ref("Subscription") }) } },
    },

    // ---------------------------------------------------------- Superadmin
    "/api/v1/admin/stats": {
        get: { tags: ["Super-admin"], summary: "Indicateurs de la plateforme", security: BEARER_ONLY, responses: { 200: { description: "Utilisateurs, espaces, publications, abonnements, revenu mensuel (FCFA)" }, 403: FORBIDDEN } },
    },
    "/api/v1/admin/users": {
        get: {
            tags: ["Super-admin"], summary: "Utilisateurs", security: BEARER_ONLY,
            parameters: [
                { name: "search", in: "query", schema: { type: "string" } },
                { name: "status", in: "query", schema: { type: "string", enum: ["active", "suspended"] } },
                { name: "role", in: "query", schema: { type: "string", enum: ["user", "superadmin"] } },
                { name: "ordering", in: "query", schema: { type: "string", example: "-createdAt" } },
                ...pageParams,
            ],
            responses: { 200: ok("Page d'utilisateurs", page(ref("SessionUser"))), 403: FORBIDDEN },
        },
    },
    "/api/v1/admin/users/{id}": {
        patch: {
            tags: ["Super-admin"], summary: "Suspendre / réactiver, changer le rôle plateforme", security: BEARER_ONLY, parameters: [idParam],
            requestBody: body({ status: { type: "string", enum: ["active", "suspended"] }, role: { type: "string", enum: ["user", "superadmin"] } }),
            responses: { 200: ok("Utilisateur", ref("SessionUser")), 409: err("Impossible de se modifier soi-même", "cannot_modify_self") },
        },
    },
    "/api/v1/admin/workspaces": {
        get: { tags: ["Super-admin"], summary: "Espaces de travail et leur offre", security: BEARER_ONLY, parameters: [{ name: "search", in: "query", schema: { type: "string" } }, ...pageParams], responses: { 200: { description: "Page d'espaces" } } },
    },
    "/api/v1/admin/subscriptions": {
        get: {
            tags: ["Super-admin"], summary: "Abonnements et demandes", security: BEARER_ONLY,
            parameters: [{ name: "status", in: "query", schema: { type: "string", enum: ["pending", "active", "canceled", "expired"] } }, ...pageParams],
            responses: { 200: ok("Page d'abonnements", page(ref("Subscription"))) },
        },
        post: {
            tags: ["Super-admin"], summary: "Attribuer directement une offre à un espace", security: BEARER_ONLY,
            requestBody: body({ workspace: objectId, plan: { type: "string" }, billingCycle: { type: "string", enum: ["monthly", "yearly"] }, paymentReference: { type: "string" }, note: { type: "string" } }, ["workspace", "plan"]),
            responses: { 201: ok("Abonnement actif", ref("Subscription")), 400: VALIDATION },
        },
    },
    "/api/v1/admin/subscriptions/{id}/activate": {
        post: {
            tags: ["Super-admin"], summary: "Activer une demande (après paiement)", security: BEARER_ONLY, parameters: [idParam],
            requestBody: body({ paymentReference: { type: "string", example: "MTN MoMo 1234567" }, note: { type: "string" } }),
            responses: { 200: ok("Activé", ref("Subscription")), 409: err("La demande n'est pas en attente", "subscription_not_pending") },
        },
    },
    "/api/v1/admin/subscriptions/{id}/cancel": {
        post: { tags: ["Super-admin"], summary: "Annuler un abonnement ou une demande", security: BEARER_ONLY, parameters: [idParam], responses: { 200: ok("Annulé", ref("Subscription")) } },
    },
    "/api/v1/admin/plans": {
        get: { tags: ["Super-admin"], summary: "Toutes les offres (y compris inactives)", security: BEARER_ONLY, responses: { 200: ok("Offres", { type: "array", items: ref("Plan") }) } },
        post: { tags: ["Super-admin"], summary: "Créer une offre", security: BEARER_ONLY, requestBody: json(ref("Plan")), responses: { 201: ok("Créée", ref("Plan")), 400: VALIDATION } },
    },
    "/api/v1/admin/plans/{id}": {
        patch: { tags: ["Super-admin"], summary: "Modifier une offre (prix en FCFA entiers, limites)", security: BEARER_ONLY, parameters: [idParam], requestBody: json(ref("Plan")), responses: { 200: ok("Offre", ref("Plan")), 400: VALIDATION } },
    },
    "/api/v1/admin/system": {
        get: { tags: ["Super-admin"], summary: "Services configurés (SMTP, Zernio, IA…)", security: BEARER_ONLY, responses: { 200: { description: "État de la configuration" } } },
    },
    "/api/v1/admin/system/test-email": {
        post: {
            tags: ["Super-admin"], summary: "Envoyer un e-mail de test", security: BEARER_ONLY,
            requestBody: body({ to: { type: "string", format: "email" } }),
            responses: { 200: { description: "Envoyé" }, 502: err("Le serveur SMTP a refusé l'envoi", "smtp_error"), 503: err("SMTP non configuré", "smtp_not_configured") },
        },
    },
};


/**
 * The original document's error examples use the pre-v1 `{ code, message }`
 * shape; rewrite them to the envelope the API actually returns now.
 */
const wrapLegacyErrorExamples = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(wrapLegacyErrorExamples);
    if (!node || typeof node !== "object") return node;
    const entries = Object.entries(node as Record<string, unknown>).map(([key, value]) => {
        if (key === "example" && value && typeof value === "object" && "message" in value && !("error" in value)) {
            const { code, message } = value as { code?: string; message: string };
            return [key, { error: { code: (code ?? "error").toLowerCase(), message } }];
        }
        return [key, wrapLegacyErrorExamples(value)];
    });
    return Object.fromEntries(entries);
}

export const apiSpec = {
    ...openApiSpec,
    info: {
        ...openApiSpec.info,
        title: "Comfast API",
        version: "1.1.0",
        description: [
            openApiSpec.info.description,
            "",
            "### Versions",
            "Toutes les routes sont servies sous `/api/v1/…` (préfixe recommandé) et sous `/api/…` (historique). Les chemins historiques ci-dessous fonctionnent donc aussi avec `/api/v1`.",
            "",
            "### Sessions",
            "`POST /api/v1/auth/login` renvoie `access` (15 min) et `refresh` (7 jours, à usage unique). Renouvelez avec `POST /api/v1/auth/token/refresh`.",
            "",
            "### Erreurs",
            "Toujours `{ \"error\": { \"code\", \"message\", \"details\" } }`, messages en français. Les limites d'offre renvoient **402** `quota_exceeded`.",
        ].join("\n"),
    },
    servers: [
        { url: "/", description: "Ce serveur" },
        ...openApiSpec.servers,
    ],
    tags: [
        ...openApiSpec.tags,
        { name: "Tableau de bord", description: "Statistiques de l'espace actif" },
        { name: "Notifications", description: "Cloche du header" },
        { name: "Absences", description: "Indisponibilités dans le calendrier" },
        { name: "Abonnements", description: "Offres en FCFA, consommation et demandes" },
        { name: "Super-admin", description: "Back-office de la plateforme" },
        { name: "Système", description: "Santé de l'API" },
    ],
    components: {
        ...openApiSpec.components,
        schemas: { ...openApiSpec.components.schemas, ...schemas },
    },
    paths: { ...(wrapLegacyErrorExamples(openApiSpec.paths) as typeof openApiSpec.paths), ...paths },
};
