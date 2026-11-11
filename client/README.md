# Comfast — client web

Interface web de **Comfast**, plateforme de gestion et de planification de
publications sur les réseaux sociaux (LinkedIn, Instagram, X…).

## Stack

React 19 · TypeScript · Vite 8 · Tailwind CSS 4 · React Router 7 · Axios · lucide-react

## Démarrage

Prérequis : Node.js 22 (Vite 8 demande au minimum Node 20.19).

```bash
cd client
npm install
npm run dev
```

L'application tourne sur <http://localhost:3000>. Le serveur de dev écoute sur
`0.0.0.0`, donc elle est aussi joignable depuis le réseau local.

> Le backend (`server/`) utilise lui aussi le port 3000 par défaut. Pour lancer
> les deux en même temps, changez `PORT` dans `server/.env`.

## Scripts

| Commande          | Rôle                                                  |
| ----------------- | ----------------------------------------------------- |
| `npm run dev`     | Serveur de développement avec rechargement à chaud    |
| `npm run build`   | Vérification TypeScript puis build de production (`dist/`) |
| `npm run preview` | Sert le build de production en local                 |
| `npm run lint`    | Analyse ESLint                                        |

## Variables d'environnement

| Variable       | Défaut | Rôle                          |
| -------------- | ------ | ----------------------------- |
| `VITE_API_URL` | `/api` | URL de base de l'API backend  |

À définir dans un fichier `client/.env.local` (non versionné), par exemple :

```bash
VITE_API_URL=http://localhost:4000
```

## Pages

| Route            | Contenu                                                              |
| ---------------- | -------------------------------------------------------------------- |
| `/`              | Redirige vers `/dashboard`                                           |
| `/dashboard`     | Tableau de bord : indicateurs, tableau des contenus, ajout de tâche  |
| `/planificateur` | Calendrier de publication par grille horaire, création d'événements  |
| `/analytics`     | À venir                                                              |
| `/marketa-ai`    | À venir (assistant IA)                                               |
| `/notifications` | À venir                                                              |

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
├── components/ui/  # Composants réutilisables (Button, Modal, Avatar, Skeleton…)
├── hooks/          # Hooks partagés entre plusieurs features
├── lib/            # Configuration des librairies (instance Axios)
├── utils/          # Fonctions utilitaires pures
├── types/          # Types partagés
└── assets/         # Polices, icônes, logos, images
```

Ce qui ne sert qu'à une fonctionnalité reste dans son dossier `features/<nom>/` ;
ce qui est partagé va dans `components/ui/`, `hooks/` ou `utils/`.
L'alias `@/` pointe vers `src/`.

## État des données

Le front n'est pas encore branché au backend. Les fichiers `features/*/api/*.api.ts`
renvoient des données en mémoire, et le hook `useSimulatedLoading` simule un temps
de chargement pour afficher les squelettes.

Pour brancher une fonctionnalité, remplacez les fonctions de son fichier
`*.api.ts` par de vrais appels via l'instance `api` de `src/lib/axios.ts`. Les
composants ne dépendent que des signatures de ces fonctions.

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
