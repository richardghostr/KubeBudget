# KubeBudget

Architecture microservices Node.js — gestion de budget personnelle.

## Stack

| Couche | Technologie |
|---|---|
| Runtime | Node.js 20 + Express |
| Base de données | PostgreSQL 16 (une DB par service) |
| Message broker | RabbitMQ 3 |
| Gateway | Nginx |
| Conteneurisation | Docker + docker-compose |
| Orchestration | Kubernetes |
| Monitoring | Prometheus + Grafana |

## Services

| Service | Port | Rôle |
|---|---|---|
| auth-service | 3001 | JWT login/register/refresh |
| user-service | 3002 | Profils utilisateur |
| transaction-service | 3003 | CRUD transactions, publie events |
| budget-service | 3004 | Règles budget, consomme events |
| notification-service | 3005 | Consumer RabbitMQ, envoi emails |

## Démarrage local

```bash
# 1. Copier les variables d'environnement
cp .env.example .env

# 2. Lancer toute la stack (services + DBs + Rabbit + Prometheus + Grafana)
make up

# 3. Vérifier que tout tourne
make ps
```

Accès :
- API Gateway → http://localhost:80
- Grafana → http://localhost:3000 (admin / admin)
- Prometheus → http://localhost:9090
- RabbitMQ UI → http://localhost:15672 (guest / guest)

## Endpoints principaux

```
POST /api/v1/auth/register
POST /api/v1/auth/login
POST /api/v1/auth/refresh

GET    /api/v1/users/
PATCH  /api/v1/users/
DELETE /api/v1/users/

GET    /api/v1/transactions/account/:accountId
POST   /api/v1/transactions/
GET    /api/v1/transactions/:id
DELETE /api/v1/transactions/:id

GET    /api/v1/budgets/
POST   /api/v1/budgets/
GET    /api/v1/budgets/:id
PATCH  /api/v1/budgets/:id
DELETE /api/v1/budgets/:id
```

Chaque service expose aussi :
- `GET /health/live` — liveness probe
- `GET /health/ready` — readiness probe
- `GET /metrics` — métriques Prometheus

## Déploiement Kubernetes

```bash
# Prérequis : kubectl configuré, namespace créé
make k8s-apply

# Vérifier les pods
make k8s-ps

# Rolling restart d'un service
make rollout svc=auth-service
```

## Flow événementiel

```
transaction-service  ──publish──▶  [transaction.created]  ──consume──▶  budget-service
budget-service       ──publish──▶  [budget.exceeded]       ──consume──▶  notification-service
notification-service ──────────────────────────────────────────────────▶  email utilisateur
```

## Structure par service

```
<service>/
├── Dockerfile
├── package.json
└── src/
    ├── app.js              ← Express, routes, démarrage
    ├── config/
    │   ├── db.js           ← Pool PostgreSQL
    │   ├── logger.js       ← Winston JSON
    │   ├── metrics.js      ← prom-client
    │   └── rabbitmq.js     ← (si event-driven)
    ├── routes/             ← Déclaration routes + validation Zod
    ├── controllers/        ← Traduction HTTP ↔ service
    └── services/           ← Logique métier pure
```

## Variables d'environnement clés

| Variable | Description |
|---|---|
| `JWT_SECRET` | Clé de signature access token |
| `JWT_REFRESH_SECRET` | Clé de signature refresh token |
| `DATABASE_URL` | URL PostgreSQL du service |
| `RABBITMQ_URL` | URL AMQP du broker |
| `LOG_LEVEL` | `debug` / `info` / `warn` / `error` |