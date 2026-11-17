# REST API — gestion d'utilisateurs

API REST CRUD de gestion d'utilisateurs avec Express et Mongoose.
Checkpoint réalisé dans le cadre de la formation développeur Full Stack GoMyCode.

> **API de démonstration sans authentification** : toutes les routes sont publiques. Ne pas la déployer avec des données réelles.

## Fonctionnalités

- Lister, créer, modifier et supprimer des utilisateurs (`name`, `age`, `email`)
- Validation par le schéma Mongoose (`name` et `email` obligatoires, email unique)
- Codes HTTP explicites : `400` (données ou identifiant invalides, JSON mal formé), `404` (utilisateur introuvable), `409` (email déjà utilisé), `500` sans détail interne
- Tests automatisés sans base de données et intégration continue GitHub Actions

## Stack

- Node.js, Express 5
- MongoDB, Mongoose 8
- dotenv
- Jest et supertest (tests)

## Installation et lancement

Prérequis : Node.js 20 ou plus récent et une base MongoDB (locale ou MongoDB Atlas).

```bash
npm install
cp config/.env.example config/.env   # puis renseigner MONGO_URI
npm start
```

Le serveur écoute par défaut sur `http://localhost:5000`.

## Variables d'environnement

Elles sont lues depuis `config/.env`.

| Variable    | Obligatoire | Description                                     | Défaut      |
|-------------|-------------|-------------------------------------------------|-------------|
| `MONGO_URI` | oui         | Chaîne de connexion MongoDB                     | —           |
| `PORT`      | non         | Port d'écoute                                   | `5000`      |
| `HOSTNAME`  | non         | Nom d'hôte affiché dans le message de démarrage | `localhost` |

Le serveur s'arrête avec un message explicite si `MONGO_URI` est absente.

## Endpoints

| Méthode | Route            | Description                         | Succès |
|---------|------------------|-------------------------------------|--------|
| GET     | `/api/users`     | Lister tous les utilisateurs        | `200`  |
| POST    | `/api/users`     | Créer un utilisateur                | `201`  |
| PUT     | `/api/users/:id` | Modifier un utilisateur par son ID  | `200`  |
| DELETE  | `/api/users/:id` | Supprimer un utilisateur par son ID | `200`  |

Exemple :

```bash
curl -X POST http://localhost:5000/api/users \
  -H "Content-Type: application/json" \
  -d '{"name": "Awa", "age": 25, "email": "awa@example.com"}'
```

## Tests

```bash
npm test
```

Les tests (Jest + supertest) appellent les routes en simulant le modèle Mongoose : aucune base MongoDB n'est nécessaire. Ils sont exécutés à chaque push par GitHub Actions (`.github/workflows/ci.yml`).

## Structure

```
server.js           # application Express, routes CRUD et démarrage
models/User.js      # schéma Mongoose
config/.env.example # modèle de configuration
tests/              # tests d'API
```
