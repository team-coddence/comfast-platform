import { NextFunction, Request, Response } from "express";
import { logError } from "../utils/redact.js";

// Brings every response to the API's single error format, in French:
//   { "error": { "code": "…", "message": "…", "details": { … } } }
//
// Code written since the format was adopted calls `sendError` directly and is
// passed through untouched. The older controllers answer `{ message, code? }`
// in English; rather than rewrite each of them, their bodies are converted here
// on the way out, and their messages translated through the table below. A
// message missing from the table falls back to a generic French one for its
// status, so nothing English ever reaches the user.

const TRANSLATIONS: Array<[RegExp | string, string | ((m: RegExpMatchArray) => string)]> = [
    ["Post not found", "Publication introuvable."],
    ["Member not found", "Membre introuvable."],
    ["This invitation link is no longer valid", "Ce lien d'invitation n'est plus valide."],
    ["Invitation not found", "Invitation introuvable."],
    ["You are the only owner. Transfer ownership or delete the workspace first.", "Vous êtes le seul propriétaire. Transférez la propriété ou supprimez l'espace de travail d'abord."],
    ["Workspace not found", "Espace de travail introuvable."],
    ["This invitation has already been used", "Cette invitation a déjà été utilisée."],
    ["Media upload is not available on this server.", "L'envoi de médias n'est pas disponible sur ce serveur."],
    [/^(\w+) is not currently enabled$/, (m) => `Le réseau ${m[1]} n'est pas activé pour le moment.`],
    ["You have left the workspace", "Vous avez quitté l'espace de travail."],
    ["You do not have access to this workspace", "Vous n'avez pas accès à cet espace de travail."],
    ["You are not a member of this workspace", "Vous n'êtes pas membre de cet espace de travail."],
    ["You are already the owner", "Vous êtes déjà le propriétaire."],
    ["Workspace deleted", "Espace de travail supprimé."],
    ["Use transfer ownership to make someone the owner", "Utilisez le transfert de propriété pour désigner un nouveau propriétaire."],
    ["User already exists", "Un compte existe déjà avec cette adresse e-mail."],
    ["Type the workspace name exactly to confirm deletion", "Saisissez exactement le nom de l'espace de travail pour confirmer la suppression."],
    [/^This workspace has reached the limit of (\d+) pending invitations\.$/, (m) => `Cet espace de travail a atteint la limite de ${m[1]} invitations en attente.`],
    ["This post has already been published and can no longer be edited.", "Cette publication est déjà en ligne et ne peut plus être modifiée."],
    ["This platform requires a payment method on your Zernio account before you can connect it. Add one in your Zernio dashboard, then try again.", "Ce réseau exige un moyen de paiement sur le compte Zernio avant de pouvoir être connecté. Ajoutez-en un dans le tableau de bord Zernio, puis réessayez."],
    ["This is your only workspace. Create another one before deleting it.", "C'est votre seul espace de travail. Créez-en un autre avant de le supprimer."],
    ["This invitation was sent to a different email address.", "Cette invitation a été envoyée à une autre adresse e-mail."],
    ["This invitation has expired. Ask for a new one.", "Cette invitation a expiré. Demandez-en une nouvelle."],
    [/^This action requires the (\w+) role or higher$/, (m) => `Cette action nécessite le rôle ${ROLE_LABELS[m[1]] ?? m[1]} ou supérieur.`],
    ["The workspace owner's role cannot be changed", "Le rôle du propriétaire de l'espace ne peut pas être modifié."],
    ["The workspace owner cannot be removed", "Le propriétaire de l'espace ne peut pas être retiré."],
    ["That person is not a member of this workspace", "Cette personne n'est pas membre de cet espace de travail."],
    ["That person is already a member of this workspace", "Cette personne est déjà membre de cet espace de travail."],
    ["That invitation has already been accepted", "Cette invitation a déjà été acceptée."],
    ["status must be draft or scheduled", "Le statut doit être « brouillon » ou « planifié »."],
    ["scheduledFor must be a valid date", "La date de publication est invalide."],
    [/^Role must be one of: (.+)$/, (m) => `Le rôle doit être l'un des suivants : ${m[1].split(", ").map((r) => ROLE_LABELS[r] ?? r).join(", ")}.`],
    ["Post deleted", "Publication supprimée."],
    ["Ownership transferred. You are now an admin of this workspace.", "Propriété transférée. Vous êtes maintenant administrateur de cet espace."],
    ["Nothing to update", "Aucune modification à enregistrer."],
    ["Not authorized", "Vous devez être connecté pour accéder à cette ressource."],
    ["No pending invitation found", "Aucune invitation en attente."],
    ["Invitation revoked", "Invitation révoquée."],
    ["Invalid user data", "Données utilisateur invalides."],
    ["Invalid email or password", "Adresse e-mail ou mot de passe incorrect."],
    ["Google sign-in is not configured on this server", "La connexion avec Google n'est pas configurée sur ce serveur."],
    ["Could not reach the publishing service. Please try again.", "Le service de publication est injoignable. Veuillez réessayer."],
    ["Could not disconnect the account from the publishing service. Please try again.", "Impossible de déconnecter le compte du service de publication. Veuillez réessayer."],
    ["A valid userId is required", "Un identifiant d'utilisateur valide est requis."],
    ["A valid email address is required", "Une adresse e-mail valide est requise."],
    ["An invitation is already pending for that address. Resend it instead.", "Une invitation est déjà en attente pour cette adresse. Renvoyez-la plutôt."],
    ["AI post generation is not available on this server.", "La génération de publications par IA n'est pas disponible sur ce serveur."],
    ["Account not found", "Compte introuvable."],
    ["Account disconnected successfully", "Compte déconnecté."],
    ["Workspace name is required", "Le nom de l'espace de travail est obligatoire."],
    [/^Workspace name must be (\d+) characters or fewer$/, (m) => `Le nom de l'espace de travail ne doit pas dépasser ${m[1]} caractères.`],
];

const ROLE_LABELS: Record<string, string> = {
    owner: "propriétaire", admin: "administrateur", editor: "éditeur", viewer: "lecteur",
};

const GENERIC_BY_STATUS: Record<number, [string, string]> = {
    400: ["bad_request", "La requête est invalide."],
    401: ["not_authenticated", "Vous devez être connecté pour accéder à cette ressource."],
    402: ["payment_required", "Cette action nécessite une offre payante."],
    403: ["forbidden", "Vous n'avez pas les droits nécessaires pour cette action."],
    404: ["not_found", "Ressource introuvable."],
    409: ["conflict", "Cette action entre en conflit avec l'état actuel de la ressource."],
    410: ["gone", "Cette ressource n'est plus disponible."],
    413: ["payload_too_large", "Le fichier ou la requête est trop volumineux."],
    429: ["rate_limited", "Trop de requêtes. Patientez un instant avant de réessayer."],
    502: ["bad_gateway", "Un service externe est injoignable. Veuillez réessayer."],
    503: ["service_unavailable", "Ce service n'est pas disponible pour le moment."],
};

const SERVER_ERROR: [string, string] = ["server_error", "Une erreur interne est survenue. Veuillez réessayer."];

export const translate = (message: unknown): string | null => {
    if (typeof message !== "string") return null;
    for (const [pattern, replacement] of TRANSLATIONS) {
        if (typeof pattern === "string") {
            if (pattern === message) return replacement as string;
            continue;
        }
        const match = message.match(pattern);
        if (match) return typeof replacement === "function" ? replacement(match) : replacement;
    }
    return null;
}

/** Turns a Mongoose "X validation failed: a: msg, b: msg" message into field details. */
const parseValidation = (message: string): Record<string, string[]> => {
    const details: Record<string, string[]> = {};
    const body = message.split(/validation failed:\s*/i)[1] ?? "";
    for (const part of body.split(/,\s*(?=[\w.]+:)/)) {
        const [field, ...rest] = part.split(":");
        if (field && rest.length) details[field.trim()] = ["Valeur invalide."];
    }
    return details;
}

const convert = (status: number, body: Record<string, any>): { status: number; payload: unknown } => {
    const { message, code, ...rest } = body;
    const extra = Object.keys(rest).length ? rest : undefined;

    if (status >= 500 && status !== 502 && status !== 503) {
        // Raw messages here are often Mongoose or SDK internals — log, never echo.
        if (typeof message === "string" && /validation failed/i.test(message)) {
            return { status: 400, payload: { error: { code: "validation_error", message: "Certaines données sont invalides.", details: parseValidation(message) } } };
        }
        if (typeof message === "string" && /Cast to ObjectId failed/i.test(message)) {
            return { status: 404, payload: { error: { code: "not_found", message: "Ressource introuvable." } } };
        }
        if (typeof message === "string" && /E11000/.test(message)) {
            return { status: 409, payload: { error: { code: "conflict", message: "Cet élément existe déjà." } } };
        }
        if (message && message !== "Server error" && message !== "Something went wrong. Please try again.") {
            logError(`Server error response (${status})`, message);
        }
        return { status, payload: { error: { code: SERVER_ERROR[0], message: SERVER_ERROR[1] } } };
    }

    const [genericCode, genericMessage] = GENERIC_BY_STATUS[status] ?? (status >= 500 ? SERVER_ERROR : ["error", "Une erreur est survenue."]);
    return {
        status,
        payload: {
            error: {
                code: typeof code === "string" ? code.toLowerCase() : genericCode,
                message: translate(message) ?? genericMessage,
                ...(extra ? { details: extra } : {}),
            },
        },
    };
}

export const errorFormat = (_req: Request, res: Response, next: NextFunction) => {
    const json = res.json.bind(res);
    res.json = (body?: any) => {
        const isPlainObject = body && typeof body === "object" && !Array.isArray(body);
        if (res.statusCode >= 400 && isPlainObject && !("error" in body)) {
            const { status, payload } = convert(res.statusCode, body);
            res.status(status);
            return json(payload);
        }
        // Success bodies of the older controllers ({ message: "Post deleted" }).
        if (res.statusCode < 400 && isPlainObject && typeof body.message === "string") {
            const translated = translate(body.message);
            if (translated) return json({ ...body, message: translated });
        }
        return json(body);
    };
    next();
}
