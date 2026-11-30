# Comfast — client web

Interface web de **Comfast**, plateforme de gestion et de planification de
publications sur les réseaux sociaux (LinkedIn, Instagram, X…).

## Stack

React 19 · TypeScript · Vite 8 · Tailwind CSS 4 · React Router 7 · TanStack Query 5 · Axios · lucide-react

## Démarrage

Prérequis : Node.js 22 (Vite 8 demande au minimum Node 20.19).

```bash
cd client
npm install
npm run dev
```

L'application tourne sur <http://localhost:3000>. Le serveur de dev écoute sur
`0.0.0.0`, donc elle est aussi joignable depuis le réseau local.

L'API (`server/`) tourne sur le port 4000 : en développement, Vite relaie
`/api` vers `VITE_API_PROXY_TARGET` (par défaut `http://localhost:4000`), donc
aucune configuration CORS n'est nécessaire.

## Scripts

| Commande          | Rôle                                                  |
| ----------------- | ----------------------------------------------------- |
| `npm run dev`     | Serveur de développement avec rechargement à chaud    |
| `npm run dev:mock` | Le même, sur l'API simulée : sans serveur ni base (voir plus bas) |
| `npm run build`   | Vérification TypeScript puis build de production (`dist/`) |
| `npm run preview` | Sert le build de production en local                 |
| `npm run lint`    | Analyse ESLint                                        |

## Variables d'environnement

| Variable                | Défaut                  | Rôle |
| ----------------------- | ----------------------- | ---- |
| `VITE_API_URL`          | `/api/v1`               | URL de base de l'API |
| `VITE_API_ORIGIN`       | *(même origine)*        | Origine de l'API pour la connexion Google, si elle est sur un autre domaine |
| `VITE_API_PROXY_TARGET` | `http://localhost:4000` | Développement : cible du proxy `/api` |

Valeurs par défaut dans `.env.development` / `.env.production` ; surcharges
locales dans `client/.env.local` (non versionné).

## Pages

| Route | Accès | Contenu |
| ----- | ----- | ------- |
| `/` | public | Landing : présentation, offres en FCFA, bouton « Se connecter » |
| `/login`, `/register` | invité | Connexion, inscription (e-mail ou Google) |
| `/forgot-password`, `/reset-password/:token` | invité | Mot de passe oublié |
| `/verify-email/:token`, `/auth/callback`, `/invite/:token` | public | Confirmation d'adresse, retour Google, acceptation d'invitation |
| `/dashboard` | connecté | Indicateurs, publications planifiées et publiées (création, modification, suppression) |
| `/planificateur` | connecté | Calendrier hebdomadaire : publications, médias, absences |
| `/marketa-ai` | connecté | Génération de publications par IA, puis planification |
| `/accounts` | connecté | Comptes sociaux connectés (connexion OAuth via Zernio) |
| `/notifications` | connecté | Notifications (lues / non lues) |
| `/settings/:tab` | connecté | Profil, sécurité, membres et invitations, abonnement |
| `/analytics` | connecté | Bientôt disponible |
| `/admin/*` | super-admin | Vue d'ensemble, utilisateurs, abonnements, offres, configuration (SMTP) |
| `*` | — | Pages 404 / 403 / 500 / maintenance |

## Structure

```
src/
├── app/            # Composant racine et déclaration des routes (App.tsx)
├── features/       # Un dossier par fonctionnalité : pages, composants, api, types
│   ├── dashboard/
│   ├── planificateur/
│   ├── analytics/
│   ├── marketa-ai/
│   └── notifications/
├── layouts/        # DashboardLayout, Sidebar, Header, menus et popups globaux
├── components/ui/      # Atomes (Button, Field, Badge, Modal, ConfirmDialog, Toast, Skeleton…)
├── components/shared/  # Gabarits (PageHeader, DataTable, EmptyState, ErrorState, Pagination, AuthLayout)
├── hooks/          # Hooks partagés entre plusieurs features
├── lib/            # Client HTTP (jetons, rafraîchissement), React Query, formats FCFA / dates
├── utils/          # Fonctions utilitaires pures
├── types/          # Types partagés
└── assets/         # Polices, icônes, logos, images
```

Ce qui ne sert qu'à une fonctionnalité reste dans son dossier `features/<nom>/` ;
ce qui est partagé va dans `components/ui/`, `hooks/` ou `utils/`.
L'alias `@/` pointe vers `src/`.

## Données et authentification

Toutes les pages lisent l'API `/api/v1` via le client unique `src/lib/axios.ts` :
il ajoute le jeton d'accès et l'en-tête `X-Workspace-Id` de l'espace actif,
rafraîchit la session une fois sur une réponse 401, puis déconnecte si le
rafraîchissement échoue. Les erreurs sont normalisées en `ApiError`
(`code`, `message` en français, `details` par champ).

Les données passent par TanStack Query (`queryKey` par ressource) ; chaque
page gère les états chargement (squelette), vide, erreur (« Réessayer ») et
confirme les créations / modifications / suppressions par un toast.

## API simulée (front seul)

`npm run dev:mock` lance le front sans API : `src/mocks` remplace le transport
du client HTTP (adaptateur axios) et rejoue les routes `/api/v1` sur une base
fictive, avec les mêmes réponses, codes d'erreur, rôles et quotas que le
serveur. Tout est dynamique : créations, modifications et suppressions sont
gardées dans le `localStorage` du navigateur, les publications planifiées
passent « en ligne » à leur heure (avec notification), les invitations, les
demandes d'abonnement et leur activation par le super-admin fonctionnent.

Le jeu de départ reproduit `npm run seed` du serveur ; mot de passe de tous les
comptes : `Comfast2026`.

| Compte | Rôle |
| ------ | ---- |
| `aicha.houngbedji@demo.comfast.app` | propriétaire de l'Agence Wémè Digital (offre Professional) |
| `koffi.adjovi@demo.comfast.app` | éditeur de l'agence |
| `rachidatou.bio@demo.comfast.app` | lecteur de l'agence |
| `sena.dossou@demo.comfast.app` | demande d'offre Organization en attente |
| `admin@comfast.app` | super-admin (`/admin`) |

La pastille « API simulée » en bas de l'écran rappelle ces comptes et remet la
base à zéro. Les e-mails (confirmation, mot de passe oublié, invitation)
s'affichent dans la console du navigateur ; la connexion d'un réseau social et
Marketa AI sont simulées. Latence par requête : `VITE_MOCK_DELAY` dans
`.env.mock`.

Le code de `src/mocks` n'est chargé que si `VITE_MOCK_API=true` : il n'entre pas
dans le build de production.

## Déploiement (Vercel)

| Réglage          | Valeur          |
| ---------------- | --------------- |
| Root Directory   | `client`        |
| Framework Preset | Vite            |
| Build Command    | `npm run build` |
| Output Directory | `dist`          |

`vercel.json` redirige toutes les URL vers `index.html`, pour qu'un rechargement
sur `/dashboard` ou `/planificateur` soit géré par React Router au lieu de
renvoyer une 404.

Une fois l'API déployée, ajoutez `VITE_API_URL` dans les variables
d'environnement du projet Vercel.

Les déploiements de **preview** (toute branche autre que `main`) tournent sur
l'API simulée : `vite.config.ts` l'active quand `VERCEL_ENV=preview`, car le
CORS de l'API n'autorise que l'origine de production. La production reste
branchée sur la vraie API.
