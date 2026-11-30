import { ADMIN_EMAIL, DEMO_PASSWORD, DEMO_USERS, resetDb } from "@/mocks/db";

// Pastille « API simulée » en bas au centre : rappelle que les données sont
// fictives, liste les comptes de démo et remet la base à zéro. En DOM natif
// pour ne rien ajouter à l'arbre React de l'application.

const ID = "comfast-mock-badge";

const STYLE = `
#${ID} { position: fixed; left: 50%; bottom: 12px; transform: translateX(-50%); z-index: 70; font-size: 12px; line-height: 1.45; color: #111827; }
#${ID} button { font: inherit; cursor: pointer; }
#${ID} .pill { display: flex; align-items: center; gap: 6px; padding: 5px 10px; border-radius: 999px; border: 1px solid #bbf7d0; background: #f0fdf4; color: #166534; font-weight: 600; box-shadow: 0 2px 8px rgba(15,23,42,.08); }
#${ID} .dot { width: 7px; height: 7px; border-radius: 999px; background: #01af3e; }
#${ID} .panel { position: absolute; left: 50%; transform: translateX(-50%); bottom: calc(100% + 8px); width: min(340px, calc(100vw - 24px)); padding: 14px; border-radius: 12px; border: 1px solid #e5e7eb; background: #fff; box-shadow: 0 12px 24px rgba(15,23,42,.12); }
#${ID} .panel[hidden] { display: none; }
#${ID} h2 { margin: 0 0 4px; font-size: 13px; font-weight: 700; }
#${ID} p { margin: 0 0 10px; color: #6b7280; }
#${ID} ul { margin: 0 0 12px; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 6px; }
#${ID} li { display: flex; flex-direction: column; }
#${ID} .email { user-select: all; font-family: ui-monospace, monospace; font-size: 11.5px; word-break: break-all; }
#${ID} .hint { color: #9ca3af; font-size: 11px; }
#${ID} .reset { width: 100%; padding: 7px; border-radius: 8px; border: 1px solid #fecaca; background: #fef2f2; color: #b91c1c; font-weight: 600; }
`;

const SESSION_KEYS = ["comfast:access", "comfast:refresh", "comfast:workspace"];

export const mountMockBadge = () => {
  if (typeof document === "undefined" || document.getElementById(ID)) return;

  const style = document.createElement("style");
  style.textContent = STYLE;
  document.head.append(style);

  const accounts = [
    { email: ADMIN_EMAIL, hint: "super-admin (back-office /admin)" },
    ...DEMO_USERS.map(({ email, hint }) => ({ email, hint })),
  ];

  const root = document.createElement("div");
  root.id = ID;
  root.innerHTML = `
    <div class="panel" hidden role="dialog" aria-label="API simulée">
      <h2>API simulée</h2>
      <p>Aucun appel au serveur : les données sont fictives et restent dans ce navigateur. Mot de passe de tous les comptes : <strong class="email">${DEMO_PASSWORD}</strong></p>
      <ul>${accounts.map(({ email, hint }) => `<li><span class="email">${email}</span><span class="hint">${hint}</span></li>`).join("")}</ul>
      <button type="button" class="reset">Réinitialiser les données</button>
    </div>
    <button type="button" class="pill" aria-expanded="false"><span class="dot"></span>API simulée</button>
  `;

  const panel = root.querySelector<HTMLElement>(".panel")!;
  const pill = root.querySelector<HTMLButtonElement>(".pill")!;
  pill.addEventListener("click", () => {
    panel.hidden = !panel.hidden;
    pill.setAttribute("aria-expanded", String(!panel.hidden));
  });
  root.querySelector(".reset")!.addEventListener("click", () => {
    resetDb();
    try {
      SESSION_KEYS.forEach((key) => localStorage.removeItem(key));
    } catch {
      // Stockage bloqué : la session disparaîtra au rechargement de toute façon.
    }
    window.location.assign("/login");
  });

  const mount = () => document.body.append(root);
  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount, { once: true });
};
