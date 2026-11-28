# Analyse du projet Comfast

> Étape 1 du chantier « API réelle + pages manquantes + déploiement ».
> Rédigée le 28 nov. 2026 à partir de l'état du dépôt sur la branche `dev/clientRedesign`
> (y compris les modifications non commitées en cours sur `client/` et `server/`).

---

## 0. Constat principal : un back-end existe déjà

Le cahier des charges demande de **créer** une API Django/DRF/PostgreSQL dans `server/`.
Or `server/` contient déjà une **API Node.js / Express 5 / MongoDB (Mongoose) en TypeScript**
qui fonctionne et qui est assez avancée :

- ~35 endpoints (auth, espaces de travail, membres, invitations, comptes sociaux, posts,
  génération IA, activité), documentés en OpenAPI/Swagger (`server/docs/openapi.ts`) ;
- multi-tenant par **espace de travail** avec 4 rôles hiérarchisés (`owner > admin > editor > viewer`) ;
- publication réelle sur les réseaux via **Zernio** (SDK `@zernio/node`) et planificateur `node-cron` ;
- génération de texte IA (**Gemini**) et d'images (**Leonardo.ai**), stockage média **Cloudinary** ;
- connexion **Google OAuth** (Passport) ;
- validation stricte des secrets au démarrage, masquage des secrets dans les logs, rate limiting IA ;
- Dockerfile multi-stage non-root + `docker-compose.yml` (Mongo 8 + API) ;
- du travail **en cours non commité** sur les posts (`GET/PATCH/DELETE /api/posts/:id`, filtres `from/to/status`).

Une base Mongo existe déjà (le `.env.example` racine parle d'une base `test` contenant des données
« créées avant ce fichier »).

**Réécrire ce serveur en Django contredit la règle d'or n°1 (« Ne casse rien »)** : il faudrait
réimplémenter Zernio (pas de SDK Python, appels REST bruts), Gemini, Leonardo, Cloudinary, le
planificateur (Celery + Redis deviendraient obligatoires), migrer les données Mongo → PostgreSQL,
et jeter le travail en cours. → Voir la **section 9 (décision à prendre)** avant d'aller plus loin.

---

## 1. La solution

**Comfast** est un SaaS de **gestion et de planification de publications sur les réseaux sociaux**
(LinkedIn, Instagram, X/Twitter, Facebook, TikTok), avec une couche IA (« **Marketa AI** ») qui
génère des posts et des visuels. Les documents produit (`docs/market-analysis.md`,
`docs/product-backlog.md`) parlent de la même solution sous le nom de travail « UniNet ».

**Utilisateurs cibles** (d'après `docs/market-analysis.md`) : créateurs solo, fondateurs,
consultants, petites équipes marketing (1–5 personnes), agences gérant plusieurs marques.

**Rôles** :

| Niveau | Rôle | Droits (serveur actuel) |
|---|---|---|
| Plateforme | utilisateur | s'inscrit, possède un espace personnel créé automatiquement |
| Espace de travail | `viewer` | lecture des posts, comptes, activité, membres |
| | `editor` | + créer / modifier / supprimer des posts, générer avec l'IA |
| | `admin` | + connecter / déconnecter des comptes sociaux, gérer membres et invitations, renommer l'espace |
| | `owner` | + supprimer l'espace, transférer la propriété |

Il n'existe **pas de rôle « super-admin » plateforme** (back-office) dans le code actuel.

**Modèle économique** : freemium par abonnement.
- Front (`layouts/popups/UpgradePlanModal.tsx`) : Starter (gratuit), Professional (16 $/mois),
  Organization (55 $/mois) — prix **en dollars, codés en dur**.
- Docs (`docs/growth-opportunities.md`) : Free / Pro 14 $ / Team 39 $ / Agency 99 $, Stripe prévu.
- **Aucune facturation n'est implémentée** côté serveur. Les seuls montants de l'application
  sont ces prix d'abonnement ; la règle « montants en FCFA » ne s'appliquera qu'à eux.

---

## 2. Stack front (`client/`)

| Élément | Choix actuel |
|---|---|
| Framework | **React 19** + **TypeScript ~6.0** |
| Build / dev | **Vite 8**, port **3000**, `host: 0.0.0.0` |
| Routeur | **React Router 7** (`BrowserRouter` + `<Routes>` déclaratives dans `src/app/App.tsx`) |
| État | `useState` local uniquement — **aucune** librairie (pas de Redux/Zustand/Context métier) |
| Données | **aucune** librairie de fetch (pas de React Query/SWR) ; fonctions `features/*/api/*.api.ts` simulées |
| Client HTTP | **Axios** — instance unique `src/lib/axios.ts`, `baseURL = VITE_API_URL ?? "/api"`, sans intercepteur |
| CSS | **Tailwind CSS 4** en mode CSS-first (`@theme` dans `src/index.css`, **pas** de `tailwind.config`) |
| Icônes | **lucide-react** (+ SVG de marque dans `assets/icons/`) |
| Formulaires | état local, **pas** de Zod/Yup/React Hook Form |
| Notifications UI | **pas** de système de toast |
| Node | 22 recommandé (`client/README.md`), Vite 8 exige ≥ 20.19 |
| Déploiement actuel | **Vercel** (`client/vercel.json`, réécriture SPA vers `index.html`) |
| Alias | `@/` → `src/` |

Organisation : `app/` (routes), `features/<nom>/{pages,components,api,types}`, `layouts/`,
`components/ui/`, `hooks/`, `lib/`, `utils/`, `types/`, `assets/`.

---

## 3. Design system existant

Le projet a **sa propre identité visuelle Comfast** : l'identité de repli ASITECH du cahier des
charges (bleu `#0048AB`, Sora/Inter, Heroicons) **ne s'applique pas** — on garde celle de Comfast.

### 3.1 Tokens

Il n'y a presque pas de tokens déclarés : seules les polices sont dans `@theme`. Les couleurs sont
**écrites en dur** dans les classes Tailwind (valeurs arbitraires).

| Catégorie | Valeurs observées |
|---|---|
| Polices | `--font-sans: "Gilroy"` (texte), `--font-heading: "PolySans Bulky"` (titres, classe `font-heading`) — fichiers dans `src/assets/fonts/` |
| Vert principal (action, nav active) | `#01af3e` (hover `#019636`) ; bouton « Invite » `#22c55e` (hover `#1ea952`) |
| Bleu secondaire (nouveautés, CTA Pro, « Planifié ») | `#1070ff` (hover `#0d5fdb`), sélection plateforme `#0084ff` |
| Noir / sombre | `bg-black`, `bg-gray-900` (boutons primaires des modales, carte métrique sombre) |
| Fonds | `body #f5f7fa`, `main #f9f9f9`, cartes `bg-white`, champs `bg-gray-100` |
| Texte | `gray-900` (titres), `gray-500` (secondaire), `gray-400` (placeholder), `#474a4e`, `#0f172a`, `#475569` |
| Bordures | `gray-200`, `#e2e8f0` |
| Badges statut | publié `#e6f4ea` / `#059669` · planifié `#e0edfa` / `#1070ff` |
| Rayons | `rounded-[4px]`, `rounded-[5px]`, `rounded-md` (6 px, le plus courant), `rounded-lg`, `rounded-xl` (modales), `rounded-full` (badges, avatars) |
| Ombres | légères : modales `shadow-[0px_12px_24px_0px_rgba(15,23,42,0.07)]`, menus `shadow-lg`, menu profil `shadow-[0px_20px_20px_rgba(15,23,42,0.08)]` — **aucun dégradé** |
| Typo | UI dense : 11–15 px (`text-[11px]`…`text-[15px]`), titres de page `text-xl sm:text-2xl font-bold` |
| Espacements | gouttières de page `px-4 md:px-8`, `pt-4 md:pt-6` |
| Responsive | sidebar en tiroir sous `lg`, tableau → cartes sous `md` |

### 3.2 Composants de base

| Composant | Chemin | Remarque |
|---|---|---|
| `Modal` | `src/components/ui/Modal.tsx` | overlay + carte, Échap / clic extérieur ; **pas** de piège de focus |
| `Skeleton` | `src/components/ui/Skeleton.tsx` | utilisé par les squelettes dashboard / planificateur |
| `IconButton` | `src/components/ui/IconButton.tsx` | utilisé dans le header |
| `EmptyPage` | `src/components/ui/EmptyPage.tsx` | simple titre, sert de page « à venir » |
| `Button`, `SearchInput`, `Avatar` | `src/components/ui/` | **hérités du scaffold** (couleur `indigo-600`), **utilisés nulle part** et hors charte |
| `DashboardLayout` | `src/layouts/DashboardLayout.tsx` | sidebar + header fixes, seul `<main>` défile |
| `Sidebar` | `src/layouts/Sidebar.tsx` | logo, sélecteur d'espace, navigation, carte « Usage » |
| `Header` | `src/layouts/Header.tsx` | fil d'Ariane, recherche, aide, calendrier, cloche, Invite, menu profil |
| `ProfileMenu` | `src/layouts/ProfileMenu.tsx` | membres d'équipe, document, abonnement, paramètres, déconnexion |
| `MetricCard` / `MetricsRow` | `src/features/dashboard/components/` | cartes KPI (variante sombre) |
| `ContentTable` / `ContentTableRow` / `ContentCard` | idem | tableau (desktop) + cartes (mobile) |
| `GroupHeaderRow`, `StatusBadge`, `PlatformIcons`, `platformIconMap` | idem | groupes repliables, badge statut, icônes réseaux |
| `CalendarWindow` + `CalendarToolbar` / `DayHeader` / `HourGrid` / `EventPopup` / `PlatformPicker` / `FloatingSearchBar` | `src/features/planificateur/components/` | calendrier hebdomadaire |
| Popups globales | `src/layouts/popups/` | `AddOrganizationModal`, `InviteModal`, `UpgradePlanModal`, `TimezoneModal`, `CreateDocumentModal`, `DiscoverMarketaAIPopover` |

**Manquants** pour le chantier : `PageHeader`, `DataTable` générique, `Badge` générique, `Input` /
`Select` / `Textarea` / `Field` avec erreur, `ConfirmDialog`, `EmptyState`, `ErrorState`, `Toast`,
`Tabs`, `AuthLayout`, `SettingsLayout`. Ils seront créés **dans le style ci-dessus** (pas indigo).

### 3.3 Incohérences relevées (à corriger au passage)

- Restes du design source copié depuis Dub : « Where did you hear about Dub? », « Get Dub Pro » (`Sidebar.tsx`).
- Interface mi-français mi-anglais : « Good morning! 👋 », « Scheduled Posts », « Add Tâche »,
  « Sign out », « Copy link », « Update timezone », dates du calendrier en `en-US`…
- `StatusBadge` : « Échoué » a les **mêmes couleurs vertes** que « Publié ».
- Clé de plateforme `gallery` dans `PlatformKey` : ce n'est pas un réseau social.

---

## 4. Inventaire des pages

### 4.1 Routes déclarées (`src/app/App.tsx`)

| Route | Fichier | Statut | Données |
|---|---|---|---|
| `/` | `app/App.tsx` | redirection → `/dashboard` | — |
| `/dashboard` | `features/dashboard/pages/DashboardPage.tsx` | **complète** (UI) | **mock en dur** + chargement simulé |
| `/planificateur` | `features/planificateur/pages/PlanificateurPage.tsx` | **complète** (UI) | **mock en mémoire** (tableau vide) + chargement simulé |
| `/analytics` | `features/analytics/pages/AnalyticsPage.tsx` | **vide** (`EmptyPage`) | aucune |
| `/marketa-ai` | `features/marketa-ai/pages/MarketaAiPage.tsx` | **vide** (`EmptyPage`) | aucune |
| `/notifications` | `features/notifications/pages/NotificationsPage.tsx` | **vide** (`EmptyPage`) | aucune |

Toutes ces routes sont **publiques** : pas d'authentification côté front.

### 4.2 Pages manquantes (liens morts, boutons sans destination, routes attendues par le serveur)

| Besoin | Origine | Route proposée |
|---|---|---|
| Connexion | le serveur redirige vers `/login?error=oauth_failed` | `/login` |
| Inscription | `POST /api/auth/register` existe | `/register` |
| Retour OAuth Google | le serveur redirige vers `/auth/callback?token=…` | `/auth/callback` |
| Mot de passe oublié / réinitialisation | backlog A3 (absent du serveur) | `/forgot-password`, `/reset-password/:token` |
| Vérification e-mail | backlog A3 (champ `emailVerified` existe) | `/verify-email/:token` |
| Acceptation d'invitation | le serveur génère `${FRONTEND_URL}/invite/:token` | `/invite/:token` |
| Comptes sociaux connectés | retour Zernio vers `${origin}/accounts` ; bouton « Compte 2/5 » de la sidebar | `/accounts` |
| Paramètres (compte, espace, notifications, fuseau) | bouton « Settings » du menu profil (inactif), lien « paramètres » de `TimezoneModal` | `/settings/*` |
| Profil + mot de passe | — | `/settings/profile`, `/settings/security` |
| Membres et invitations | membres en dur dans `ProfileMenu`, bouton « Invite » (lien factice) | `/settings/members` |
| Abonnement | bouton « Subscription » (inactif), `UpgradePlanModal` | `/settings/billing` |
| Détail / édition d'un post | aucune vue détail aujourd'hui | `/posts/:id` (ou panneau latéral) |
| Notifications | cloche du header → page vide | `/notifications` (à remplir) |
| Analytics | entrée de menu → page vide | `/analytics` (à remplir) |
| Marketa AI | entrée de menu → page vide | `/marketa-ai` (à remplir : génération IA) |
| Pages système | aucune route `*` | 404, 403, 500/erreur, maintenance |
| Aide | `IconButton` « Aide » sans action | lien externe ou page `/aide` (à décider) |

Pas de landing ni de footer public dans le projet : pas de pages « à propos / contact / CGU » à créer
sauf demande.

---

## 5. Données factices

| Fichier | Donnée en dur | Entité / champs déduits |
|---|---|---|
| `features/dashboard/components/MetricsRow.tsx` | `METRICS` : posts planifiés (3, « +2 aujourd'hui »), publiés (0), comptes connectés (1) | **Stats** : `scheduled`, `scheduledToday`, `published`, `connectedAccounts` |
| `features/dashboard/components/ContentTable.tsx` | `PLANNING_ITEMS` | **Post** : contenu, date/heure, plateformes, statut `publie / planifie / echoue`, auteur (avatar) |
| `features/dashboard/pages/DashboardPage.tsx` | groupe « VALIDÉ » (`count={5}`) | statut **validé / approuvé** (absent du serveur) |
| `features/planificateur/api/planificateur.api.ts` | `mockEvents` (vide, en mémoire) | **CalendarEvent** : `date`, `hourIndex`, `title`, `content`, `platforms`, `kind: event / media / absence` |
| `features/planificateur/components/EventPopup.tsx` | onglet « Absence », champ « Toute la journée », fichiers média | **Absence** (nouvelle entité) ; média du post |
| `layouts/Sidebar.tsx` | `INITIAL_WORKSPACES`, `USAGE_METRICS` (Events 5/1000, Links 0/25), « Compte 2/5 », date de reset | **Workspace** ; **quotas du plan** (posts, comptes) |
| `layouts/ProfileMenu.tsx` | `TEAM_MEMBERS`, nom « Sandé Augustin » | **WorkspaceMember**, **User** courant |
| `layouts/Header.tsx` | avatar et nom en dur | **User** courant |
| `layouts/popups/InviteModal.tsx` | `INVITE_LINK`, `PENDING_SEATS` | **Invitation** |
| `layouts/popups/UpgradePlanModal.tsx` | `PLANS` (prix en $) | **Plan / Subscription** |
| `layouts/popups/TimezoneModal.tsx` | fuseau stocké en `localStorage` seulement | **User.timezone** |
| `layouts/popups/AddOrganizationModal.tsx` | option « Members with link / Invitation uniquement » | **Workspace** (mode d'accès — absent du serveur) |
| `layouts/popups/CreateDocumentModal.tsx` | titre + « Privé » | **Document** (aucun modèle, aucune page éditeur) |
| `hooks/useSimulatedLoading.ts` | faux délai de 600 ms | à supprimer au profit des vrais états de chargement |

---

## 6. Fonctionnalités citées

Sources : menu, popups, `docs/product-backlog.md`, `docs/sprints-planning.md`, README.

| Fonctionnalité | Front | Serveur actuel | À faire côté serveur |
|---|---|---|---|
| Inscription / connexion e-mail | ❌ | ✅ (JWT 30 j, **sans refresh**) | access court + refresh avec rotation/révocation, logout |
| Connexion Google | ❌ | ✅ | — |
| Vérification e-mail, mot de passe oublié | ❌ | ❌ | tokens + envoi d'e-mails (SMTP) |
| Profil (`me` en lecture/écriture), changement de mot de passe | ❌ | 🟡 (`GET /me` seul) | `PATCH /me`, `change-password` |
| Espaces de travail, membres, rôles, invitations | 🟡 (factice) | ✅ | e-mail d'invitation (aujourd'hui le lien est seulement renvoyé) |
| Connexion des comptes sociaux (OAuth via Zernio) | 🟡 (modale sans action) | ✅ | — |
| Planification de posts multi-réseaux + média | 🟡 (factice) | ✅ (+ édition/suppression en cours) | pagination, recherche, statut « validé » si retenu |
| Publication automatique | — | ✅ (cron chaque minute) | relances, notification en cas d'échec |
| Calendrier (semaine) | ✅ UI | ✅ (`?from=&to=`) | absences |
| Génération IA (texte + image) | ❌ (page vide) | ✅ | — |
| Historique d'activité | ❌ | ✅ (10 dernières) | pagination |
| Tableau de bord (KPI) | 🟡 (factice) | ❌ | `GET /dashboard/stats` |
| Notifications (cloche) | ❌ | ❌ | modèle + liste / lu / tout lu |
| Fuseau horaire utilisateur | 🟡 (localStorage) | ❌ | `User.timezone` |
| Analytics (métriques par post) | ❌ | ❌ | dépend de Zernio / API natives — hors périmètre immédiat |
| Abonnements, quotas, facturation | 🟡 (factice) | ❌ | à cadrer (Stripe ? paiement mobile ? FCFA) |
| Documents | 🟡 (modale) | ❌ | à confirmer — aucune spécification |
| Santé (`/health`) | — | 🟡 (`GET /` renvoie « Server is Live! ») | `GET /api/health/` avec état de la base |

---

## 7. API existante (`server/`, Express + Mongo)

Préfixe actuel : `/api` (pas de version). Espace actif : en-tête `X-Workspace-Id` (sinon espace par défaut).

| Méthode | Route | Rôle min. |
|---|---|---|
| POST | `/api/auth/register` · `/api/auth/login` | public |
| GET | `/api/auth/me` | connecté |
| GET | `/api/auth/oauth/google` (+ `/callback`, `/failure`) | public |
| GET / POST | `/api/workspaces` | connecté |
| GET / PATCH / DELETE | `/api/workspaces/:workspaceId` | viewer / admin / owner |
| GET | `/api/workspaces/:id/members` | viewer |
| PATCH / DELETE | `/api/workspaces/:id/members/:userId` | admin |
| POST | `/api/workspaces/:id/leave` · `/transfer-ownership` | viewer · owner |
| GET / POST | `/api/workspaces/:id/invitations` | admin |
| POST / DELETE | `/api/workspaces/:id/invitations/:inviteId(/resend)` | admin |
| GET · POST | `/api/invitations/:token` · `/api/invitations/:token/accept` | public · connecté |
| GET | `/api/accounts/platforms` | connecté |
| GET · POST · DELETE | `/api/accounts(/:id)` | viewer · admin · admin |
| GET | `/api/oauth/:platform/url` · `/api/oauth/sync` | admin |
| GET · POST | `/api/posts` (`?from&to&status`) | viewer · editor |
| GET · PATCH · DELETE | `/api/posts/:id` *(non commité)* | viewer · editor · editor |
| POST · GET | `/api/posts/generate` · `/api/posts/generations` | editor · viewer |
| GET | `/api/activity` | viewer |
| — | `/api/docs` (Swagger, hors production) | — |

Écarts avec les conventions demandées : pas de `/v1`, pas de pagination, format d'erreur
`{ message, code? }` (pas `{ error: { code, message, details } }`), messages en **anglais**,
pas de refresh token, pas de tests, rate limiting limité à l'IA.

---

## 8. Modèle de données déduit

Entités **existantes** (Mongo) conservées telles quelles, et ajouts nécessaires (en **gras**).

```
User ─────────────┐ 1..n WorkspaceMember n..1 ┌──────────── Workspace
  email (unique)  │   role: owner|admin|      │  name, color, isPersonal
  password (hash) │         editor|viewer     │  owner → User
  name, avatarUrl │   invitedBy → User        │  zernioProfileId
  provider, sub   │   joinedAt                │  ** accessMode: link|invite **
  emailVerified   │                           │  ** plan, planRenewsAt ** (si facturation)
  ** timezone **  │                           │
  ** locale **    │                           ├── Invitation   email, role, tokenHash, status, expiresAt
                  │                           ├── Account      platform, handle, avatarUrl, status, zernioAccountId
                  │                           ├── Post         content, platforms[], mediaUrl/Type,
                  │                           │                scheduledFor, status: draft|scheduled|published|failed
                  │                           │                ** (+ validated si le groupe « VALIDÉ » est conservé) **
                  │                           │                ** publishError, attempts **
                  │                           ├── Generation   prompt, tone, content, mediaUrl
                  │                           ├── ActivityLog  actionType, description, relatedPost, platform
                  │                           └── ** Absence   user, startsAt, endsAt, allDay, reason **
                  │
                  ├── ** RefreshToken        tokenHash, expiresAt, revokedAt, replacedBy (rotation + liste noire) **
                  ├── ** EmailToken          type: verify|reset, tokenHash, expiresAt, usedAt **
                  └── ** Notification        workspace?, type, title, body, link, readAt **
```

Correspondances front ↔ serveur à respecter :

| Front | Serveur |
|---|---|
| `ContentStatus` `publie / planifie / echoue` | `Post.status` `published / scheduled / failed` (+ `draft`) |
| `PlatformKey` `x` | `twitter` |
| `PlatformKey` `gallery` | aucun équivalent → retirer ou traiter comme « média » |
| `CalendarEvent` `kind: event / media` | `Post` (avec ou sans média) |
| `CalendarEvent` `kind: absence` | nouvelle entité `Absence` |
| `CalendarEvent.date + hourIndex` | `Post.scheduledFor` (ISO 8601) |
| Cartes KPI | `GET /dashboard/stats` → `{ scheduled, scheduledToday, published, failed, connectedAccounts, accountsLimit }` |

---

## 9. Décisions à prendre avant de continuer

### 9.1 Back-end : réécrire en Django ou compléter l'existant ? (bloquant)

| Option | Ce que ça implique |
|---|---|
| **A. Compléter l'API Express/Mongo existante** (recommandé) | Aucune régression. On ajoute : préfixe `/api/v1` (avec `/api` conservé en alias), refresh token avec rotation/révocation, logout, `PATCH /me`, changement / réinitialisation de mot de passe, vérification e-mail, `GET /dashboard/stats`, notifications, absences, `GET /api/health/`, format d'erreur unifié **en français**, pagination `{count,next,previous,results}`, rate limiting auth/global, tests (Vitest + Supertest), seed. Déploiement avec **Mongo** au lieu de PostgreSQL. |
| **B. Réécriture Django/DRF/PostgreSQL** (cahier des charges à la lettre) | Tout le serveur actuel est remplacé : réimplémentation de Zernio en REST brut, Gemini, Leonardo, Cloudinary, OAuth Google, rôles, invitations ; **Celery + Redis obligatoires** pour le planificateur ; script de migration Mongo → PostgreSQL pour les données existantes ; le travail non commité sur les posts est à réécrire. Beaucoup plus long, risque élevé de régressions. |
| C. Django à côté (`api/`) | Deux back-ends à maintenir — déconseillé. |

### 9.2 Autres points

1. **Identité visuelle** : on garde celle de Comfast (vert `#01af3e`, Gilroy / PolySans, lucide-react),
   pas le repli ASITECH. Les nouveaux tokens seront déclarés dans `@theme` sans changer le rendu actuel.
2. **Port de l'API en dev** : passer l'API sur **8000** (le client garde 3000) pour supprimer le conflit
   actuel et activer le proxy Vite `/api → :8000`.
3. **Groupe « VALIDÉ » du dashboard** : ajouter un circuit de validation (statut `validated`, action
   `validate` réservée aux admins) ou retirer ce groupe ?
4. **Documents** (`CreateDocumentModal`) : fonctionnalité à construire (éditeur + API) ou à masquer ?
5. **Abonnements** : la facturation n'existe pas. Proposition : afficher les plans en FCFA (lecture seule,
   « Contactez-nous ») sans paiement pour l'instant ; le choix du prestataire (Stripe, FedaPay, KkiaPay…)
   reste à faire.
6. **Hébergement du front** : il est aujourd'hui sur Vercel ; le cahier des charges vise le VPS Docker.
   Les deux seront documentés, le VPS devient la cible par défaut.
7. **E-mails** : un SMTP sera nécessaire (vérification, réinitialisation, invitations) — fournisseur à préciser.

---

## 10. Décisions prises (28 nov. 2026)

| Sujet | Décision |
|---|---|
| Back-end | **Option A** : l'API Express/MongoDB existante est complétée, pas de réécriture Django. |
| Préfixe | Toutes les routes sous `/api/v1` ; `/api` reste servi pour la compatibilité. |
| Erreurs | Format unique `{ error: { code, message, details } }`, messages en français (les anciens contrôleurs sont convertis par `middlewares/errorFormat.ts`). |
| Sessions | Jeton d'accès 15 min + jeton de rafraîchissement 7 jours, rotation et détection de réutilisation, déconnexion, changement / réinitialisation de mot de passe, vérification d'e-mail. |
| E-mails | SMTP via `nodemailer` (`SMTP_*`, `EMAIL_FROM`), modèles en français ; sans SMTP, liens affichés dans la console en développement. |
| Abonnements | Offres en FCFA entiers (Starter 0, Professional 10 000/mois, Organization 35 000/mois), par espace de travail, quotas appliqués par l'API (402). Pas de passerelle de paiement : demande → activation par un super-admin après paiement. |
| Super-admin | Rôle plateforme `superadmin` (`User.role`) et back-office `/admin` (statistiques, utilisateurs, abonnements, offres, configuration SMTP). |
| Groupe « VALIDÉ » | Remplacé par le groupe « Publié » (publications en ligne), en l'absence de circuit de validation. |
| Documents | Modale « Créer un document » laissée en l'état (pas d'API) — à cadrer. |
| Ports locaux | Client 3000, API 4000 (8000 déjà utilisé sur la machine de développement). |
