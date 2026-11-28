# Héberger Comfast gratuitement

| Brique | Hébergeur (offre gratuite) | Limites à connaître |
|---|---|---|
| Front | **Vercel** (déjà en place) — `https://comfast-platform-clientapp.vercel.app` | Offre Hobby réservée à un usage non commercial |
| API | **Render** — instance *Free*, image Docker de `server/` | S'endort après 15 min sans requête (réveil ≈ 1 min) ; 512 Mo de RAM ; 750 h / mois par compte |
| Base | **MongoDB Atlas** — cluster *Free* (M0) | 512 Mo ; ≈ 100 opérations / s ; un cluster gratuit par projet |
| Réveil | **UptimeRobot** — moniteur gratuit toutes les 5 min | Garde l'API éveillée pour que le planificateur publie à l'heure |

Durée : environ 30 minutes. Aucune carte bancaire n'est demandée pour ces offres
au moment de la rédaction (nov. 2026) — vérifiez sur chaque site.

---

## 1. Base de données — MongoDB Atlas

1. Créez un compte sur <https://www.mongodb.com/cloud/atlas/register>.
2. **Create cluster** → **Free** → fournisseur **AWS**, région **Frankfurt (eu-central-1)**
   (la même que l'API sur Render) → *Create*.
3. **Database Access** → *Add new database user* :
   - identifiant : `comfast`
   - mot de passe : générez-le avec *Autogenerate* (lettres et chiffres uniquement, il ira dans une URL) et notez-le.
   - rôle : *Read and write to any database*.
4. **Network Access** → *Add IP Address* → **Allow access from anywhere** (`0.0.0.0/0`).
   Render gratuit n'a pas d'adresse IP fixe ; la protection repose sur le mot de passe.
5. **Connect** → *Drivers* → copiez l'URI et ajoutez le nom de la base `comfast` avant le `?` :

   ```
   mongodb+srv://comfast:MOT_DE_PASSE@cluster0.xxxxx.mongodb.net/comfast?retryWrites=true&w=majority
   ```

## 2. Initialiser la base (depuis votre ordinateur)

Crée les offres et le compte super-admin (sans données de démonstration) :

```bash
cd server
NODE_ENV=production \
MONGODB_URI="mongodb+srv://comfast:MOT_DE_PASSE@cluster0.xxxxx.mongodb.net/comfast?retryWrites=true&w=majority" \
SEED_ADMIN_EMAIL="vous@votre-domaine.com" \
SEED_ADMIN_PASSWORD="UnMotDePasseSolide2026" \
npm run seed
```

## 3. API — Render

1. Créez un compte sur <https://render.com> avec **GitHub**, et autorisez l'accès
   au dépôt `asidev7/comfast-platform`.
2. **New → Blueprint** → choisissez le dépôt, branche `main`. Render lit
   [`render.yaml`](../render.yaml) et propose le service `comfast-api`.
3. Renseignez les variables demandées :

   | Variable | Valeur |
   |---|---|
   | `MONGODB_URI` | l'URI Atlas de l'étape 1 |
   | `ZERNIO_API_KEY` | la clé Zernio (la même que dans `server/.env`) |
   | `ENABLED_PLATFORMS` | vide (tous les réseaux) ou ex. `linkedin,instagram,facebook` |
   | `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD` | votre SMTP (facultatif) |
   | `GEMINI_API_KEY`, `LEONARDO_API_KEY`, `CLOUDINARY_*`, `GOOGLE_*` | facultatifs |

   `JWT_SECRET` est généré automatiquement ; `FRONTEND_URL`, `NODE_ENV`,
   `TRUST_PROXY` sont déjà remplis. L'URL publique de l'API (`BACKEND_URL`) est
   fournie par Render (`RENDER_EXTERNAL_URL`).
4. **Apply**. Le premier build prend environ 5 minutes. Notez l'adresse du
   service, par ex. `https://comfast-api-xxxx.onrender.com`, puis vérifiez :
   `https://comfast-api-xxxx.onrender.com/api/health/` doit répondre
   `{"status":"ok","db":"ok"}`.

Chaque push sur `main` qui touche `server/` redéploie l'API automatiquement.

## 4. Garder l'API éveillée — UptimeRobot

1. Compte gratuit sur <https://uptimerobot.com>.
2. **New monitor** → *HTTP(s)* → URL `https://comfast-api-xxxx.onrender.com/api/health/`
   → intervalle **5 minutes** → *Create*.

Bonus : vous recevez un e-mail si l'API tombe. Sans ce moniteur, l'API dort
après 15 minutes et les publications planifiées partent seulement au réveil.

## 5. Brancher le front Vercel sur l'API

Dans `client/.env.production` :

```bash
VITE_API_URL=https://comfast-api-xxxx.onrender.com/api/v1
```

Commit + push sur `main` : Vercel reconstruit le front. (Ou, sans toucher au
code : Vercel → projet → *Settings* → *Environment Variables* → `VITE_API_URL`,
puis *Redeploy*.)

## 6. Facultatif

- **Connexion Google** : dans la console Google Cloud, ajoutez l'URI de
  redirection `https://comfast-api-xxxx.onrender.com/api/auth/oauth/google/callback`
  et l'origine `https://comfast-platform-clientapp.vercel.app`.
- **E-mails** : testez le SMTP depuis *Super-admin → Configuration*.
- **Swagger** est désactivé en production (choix de sécurité) ; utilisez-le en local
  sur `http://localhost:4000/api/docs`.

## Quand passer à une offre payante

- l'API doit répondre instantanément même sans moniteur, ou dépasser 512 Mo → instance Render payante ;
- la base approche 512 Mo → cluster Atlas payant ;
- usage commercial du front → Vercel Pro, ou le VPS (Docker + Nginx).
