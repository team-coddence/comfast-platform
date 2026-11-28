# comfast-platform

Plateforme **Comfast** : gestion et planification de publications sur les
réseaux sociaux (LinkedIn, Instagram, Facebook, X, TikTok), avec génération de
contenu par IA (Marketa AI), espaces de travail en équipe et abonnements en FCFA.

## Contenu du dépôt

| Dossier   | Contenu                                                                  |
| --------- | ------------------------------------------------------------------------ |
| `client/` | Front web React + Vite + Tailwind + TanStack Query — voir [`client/README.md`](client/README.md) |
| `server/` | API Node.js / Express + MongoDB en TypeScript (`/api/v1`, Swagger sur `/api/docs`) |
| `docs/`   | Analyse du projet (`ANALYSE.md`), analyse de marché, backlog, sprints, gestion des clés API |

## Lancer en local

Prérequis : Node.js 22, une base MongoDB (celle de `docker-compose.yml` ou une URI Atlas).

```bash
# 1. API (port 4000)
cd server && cp .env.example .env   # renseigner MONGODB_URI, JWT_SECRET, ZERNIO_API_KEY
npm install && npm run seed && npm run server

# 2. Front (port 3000, /api est relayé vers l'API par Vite)
cd client && npm install && npm run dev
```

`npm run seed` crée les offres (Starter, Professional, Organization), un
super-admin (`SEED_ADMIN_EMAIL`, mot de passe affiché une fois s'il n'est pas
fourni) et, hors production, des comptes et données de démonstration
(mot de passe `SEED_DEMO_PASSWORD`, par défaut `Comfast2026`).

Pour MongoDB avec Docker : copier `.env.example` en `.env` à la racine, définir
`MONGO_ROOT_PASSWORD`, puis `docker compose up -d comfast-db` (port `127.0.0.1:27097`).

## Rôles

| Niveau | Rôles |
| ------ | ----- |
| Plateforme | `user`, `superadmin` (back-office `/admin` : utilisateurs, abonnements, offres, configuration) |
| Espace de travail | `owner` > `admin` > `editor` > `viewer` |

## Abonnements

Les offres sont facturées par espace de travail, en FCFA (entiers). Un
administrateur d'espace demande une offre payante depuis **Paramètres →
Abonnement** ; un super-admin l'active depuis **Super-admin → Abonnements**
après réception du paiement (Mobile Money, virement). Les quotas (comptes
sociaux, publications et générations IA par mois, membres) sont appliqués par
l'API (réponse `402 quota_exceeded`).

## E-mails (SMTP)

Renseigner `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` et
`EMAIL_FROM` dans `server/.env`. Sans SMTP, les e-mails (confirmation
d'adresse, mot de passe oublié, invitations) sont affichés dans la console de
l'API en développement. Tester depuis **Super-admin → Configuration**.

## Tests

```bash
cd server && npm test        # Vitest + Supertest sur une MongoDB en mémoire
cd client && npm run lint && npm run build
```
