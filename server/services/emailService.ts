import nodemailer, { Transporter } from "nodemailer";
import { env, isServiceConfigured, primaryFrontendUrl } from "../config/env.js";
import { logError } from "../utils/redact.js";

// Transactional e-mail over SMTP. Every message is in French and shares one
// minimal HTML layout in Comfast's colours.
//
// Without SMTP configured nothing is sent: in development the message and its
// link are printed to the console so every flow stays testable locally; in
// production only a warning is logged, because the links carry live tokens.

let transporter: Transporter | null = null;

export const isEmailConfigured = () => isServiceConfigured("smtp");

const getTransporter = (): Transporter => {
    if (!transporter) {
        transporter = nodemailer.createTransport({
            host: env.smtp.host,
            port: env.smtp.port,
            secure: env.smtp.secure,
            auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.password } : undefined,
        });
    }
    return transporter;
}

const escapeHtml = (value: string) =>
    value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

interface MessageContent {
    title: string;
    paragraphs: string[];
    cta?: { label: string; url: string };
    footnote?: string;
}

const toHtml = ({ title, paragraphs, cta, footnote }: MessageContent) => {
    const body = paragraphs
        .map((p) => `<p style="margin:0 0 14px;font-size:14px;line-height:22px;color:#374151">${escapeHtml(p)}</p>`)
        .join("");
    const button = cta
        ? `<p style="margin:24px 0"><a href="${escapeHtml(cta.url)}" style="display:inline-block;background:#01af3e;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:11px 20px;border-radius:6px">${escapeHtml(cta.label)}</a></p>
<p style="margin:0 0 14px;font-size:12px;line-height:18px;color:#6b7280">Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur :<br><span style="color:#111827;word-break:break-all">${escapeHtml(cta.url)}</span></p>`
        : "";
    const note = footnote ? `<p style="margin:16px 0 0;font-size:12px;color:#9ca3af">${escapeHtml(footnote)}</p>` : "";
    return `<!doctype html><html lang="fr"><body style="margin:0;background:#f5f7fa;font-family:Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #e5e7eb;border-radius:12px;padding:32px">
<tr><td>
<p style="margin:0 0 24px;font-size:18px;font-weight:700;color:#111827">Comfast</p>
<h1 style="margin:0 0 16px;font-size:20px;color:#111827">${escapeHtml(title)}</h1>
${body}${button}${note}
</td></tr></table>
<p style="margin:16px 0 0;font-size:11px;color:#9ca3af">Comfast · Planification de publications sur les réseaux sociaux</p>
</td></tr></table></body></html>`;
}

const toText = ({ title, paragraphs, cta, footnote }: MessageContent) =>
    [title, "", ...paragraphs, ...(cta ? ["", `${cta.label} : ${cta.url}`] : []), ...(footnote ? ["", footnote] : [])].join("\n");

export interface SendResult {
    sent: boolean;
}

const send = async (to: string, subject: string, content: MessageContent): Promise<SendResult> => {
    if (!isEmailConfigured()) {
        if (env.isProduction) {
            console.warn(`[email] SMTP non configuré — e-mail « ${subject} » non envoyé.`);
        } else {
            console.log(`[email] SMTP non configuré — e-mail affiché ici à la place :\n  À : ${to}\n  Sujet : ${subject}${content.cta ? `\n  Lien : ${content.cta.url}` : ""}`);
        }
        return { sent: false };
    }
    await getTransporter().sendMail({ from: env.smtp.from, to, subject, html: toHtml(content), text: toText(content) });
    return { sent: true };
}

/** Never throws: a failed e-mail must not fail the request that triggered it. */
const sendSafely = async (to: string, subject: string, content: MessageContent): Promise<SendResult> => {
    try {
        return await send(to, subject, content);
    } catch (error) {
        logError(`Sending e-mail "${subject}" failed`, error);
        return { sent: false };
    }
}

export const frontendLink = (path: string) => `${primaryFrontendUrl}${path}`;

export const sendVerificationEmail = (to: string, name: string, url: string) =>
    sendSafely(to, "Confirmez votre adresse e-mail", {
        title: `Bienvenue sur Comfast, ${name}`,
        paragraphs: ["Pour finaliser votre inscription, confirmez votre adresse e-mail."],
        cta: { label: "Confirmer mon adresse", url },
        footnote: "Ce lien est valable 24 heures. Si vous n'êtes pas à l'origine de cette inscription, ignorez cet e-mail.",
    });

export const sendPasswordResetEmail = (to: string, name: string, url: string) =>
    sendSafely(to, "Réinitialisation de votre mot de passe", {
        title: "Réinitialiser votre mot de passe",
        paragraphs: [`Bonjour ${name},`, "Nous avons reçu une demande de réinitialisation du mot de passe de votre compte Comfast."],
        cta: { label: "Choisir un nouveau mot de passe", url },
        footnote: "Ce lien est valable 30 minutes et ne sert qu'une fois. Si vous n'avez rien demandé, ignorez cet e-mail : votre mot de passe reste inchangé.",
    });

const ROLE_LABELS: Record<string, string> = { admin: "administrateur", editor: "éditeur", viewer: "lecteur" };

export const sendInvitationEmail = (to: string, inviterName: string, workspaceName: string, role: string, url: string) =>
    sendSafely(to, `${inviterName} vous invite sur Comfast`, {
        title: `Rejoignez « ${workspaceName} »`,
        paragraphs: [`${inviterName} vous invite à rejoindre l'espace de travail « ${workspaceName} » sur Comfast en tant que ${ROLE_LABELS[role] ?? role}.`],
        cta: { label: "Accepter l'invitation", url },
        footnote: "Cette invitation expire dans 7 jours.",
    });

export const sendSubscriptionActivatedEmail = (to: string, name: string, planName: string, workspaceName: string, periodEnd: Date) =>
    sendSafely(to, `Votre offre ${planName} est active`, {
        title: `Offre ${planName} activée`,
        paragraphs: [
            `Bonjour ${name},`,
            `L'offre ${planName} est maintenant active pour l'espace « ${workspaceName} », jusqu'au ${periodEnd.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Porto-Novo" })}.`,
        ],
        cta: { label: "Ouvrir Comfast", url: frontendLink("/dashboard") },
    });

/** Used by the superadmin "send a test e-mail" button. Throws, so the caller can show the SMTP error. */
export const sendTestEmail = (to: string) =>
    send(to, "E-mail de test Comfast", {
        title: "La configuration SMTP fonctionne",
        paragraphs: ["Cet e-mail confirme que Comfast peut envoyer des messages avec la configuration SMTP actuelle."],
    });
