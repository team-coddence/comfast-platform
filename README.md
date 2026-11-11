# comfast-platform

Plateforme **Comfast** : gestion et planification de publications sur les
réseaux sociaux (LinkedIn, Instagram, X…).

## Contenu du dépôt

| Dossier   | Contenu                                                                  |
| --------- | ------------------------------------------------------------------------ |
| `client/` | Front web React + Vite + Tailwind — voir [`client/README.md`](client/README.md) |
| `server/` | API Node.js / Express + MongoDB en TypeScript                            |
| `docs/`   | Analyse de marché, backlog produit, planning des sprints, gestion des clés API |

## Démarrage rapide

### Client

```bash
cd client
npm install
npm run dev   # http://localhost:3000
```

### API

1. Copier `.env.example` en `.env` à la racine et définir `MONGO_ROOT_PASSWORD`.
2. Copier `server/.env.example` en `server/.env` et renseigner au minimum
   `JWT_SECRET` et `ZERNIO_API_KEY`.
3. Lancer MongoDB et l'API :

```bash
docker compose up -d   # MongoDB sur 127.0.0.1:27097, API sur 127.0.0.1:3000
```

Pour développer l'API hors Docker : `cd server && npm install && npm run server`,
avec `MONGODB_URI` pointant vers la base lancée par Docker.

> Le client et l'API utilisent tous deux le port 3000 par défaut : changez
> `PORT` dans `server/.env` pour lancer les deux en même temps.
