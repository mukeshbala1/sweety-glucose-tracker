# Sweety — Local Setup & Developer Guide

Complete instructions for running Sweety locally, configuring PostgreSQL, executing migrations and synthetic seeding, and running the test suites.

---

## Prerequisites

- Node.js `>= 20.0.0`
- npm `>= 10.0.0`
- PostgreSQL `>= 15` (native installation or Docker Compose)

---

## 1. Install Dependencies

```bash
git clone https://github.com/mukeshbala1/sweety-glucose-tracker.git
cd sweety-glucose-tracker
npm --prefix backend ci
npm --prefix frontend ci
```

---

## 2. Environment Variables

Copy both public example templates and provide local values. Never commit real `.env` files.

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Generate a cryptographically random `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### `backend/.env`

| Variable | Example / Placeholder | Purpose |
| --- | --- | --- |
| `NODE_ENV` | `development` | Runtime mode (`production` enables `Secure` cookies and masked 500 errors) |
| `PORT` | `5001` | Backend port (`5001` avoids macOS AirPlay Receiver on `5000`) |
| `APP_NAME` | `Sweety API` | Service label returned in health responses |
| `APP_TIMEZONE` | `Asia/Kolkata` | IANA timezone used for non-future reading date validation |
| `CORS_ORIGIN` | `http://localhost:5173` | Comma-separated allowed frontend origins |
| `DATABASE_URL` | `postgresql://USER:PASS@localhost:5432/sweety` | Development PostgreSQL connection string |
| `DIRECT_DATABASE_URL` | *(optional)* | Direct non-pooled URL for Neon PostgreSQL migrations (`DATABASE_URL_UNPOOLED` also accepted) |
| `TEST_DATABASE_URL` | `postgresql://USER:PASS@localhost:5432/sweety_test` | Isolated test database (must end in `_test`) |
| `DB_SSL` | `false` | Set `true` for managed TLS PostgreSQL (e.g., Neon) |
| `DB_POOL_MAX` | `10` | Maximum pool connections |
| `BCRYPT_SALT_ROUNDS` | `12` | Cost factor for `bcrypt` password hashing |
| `DEMO_SEED_EMAIL` | `demo@sweety.local` | Fictional demo account email |
| `DEMO_SEED_NAME` | `Sweety Demo` | Fictional demo account display name |
| `DEMO_SEED_PASSWORD` | `replace_with_a_local_demo_password` | Local-only password used by the seed script |
| `JWT_SECRET` | `replace_with_a_strong_random_secret` | HS256 signing secret (minimum 32 characters) |
| `JWT_EXPIRES_IN` | `7d` | JWT lifetime |
| `AUTH_COOKIE_NAME` | `sweety_auth` | `HttpOnly` auth cookie name |
| `CSRF_COOKIE_NAME` | `sweety_csrf` | Double-submit CSRF cookie name |
| `AUTH_RATE_LIMIT_MAX` | `20` | Max login/register requests per window |
| `AUTH_RATE_LIMIT_WINDOW_MS` | `900000` | Rate limit window in milliseconds (15 min) |

### `frontend/.env`

| Variable | Example | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `/api` | Base URL for API requests |
| `VITE_API_PROXY_TARGET` | `http://localhost:5001` | Vite dev server proxy target |

---

## 3. PostgreSQL Setup

### Option A — Native PostgreSQL

```bash
createdb -h localhost -p 5432 -U postgres sweety
createdb -h localhost -p 5432 -U postgres sweety_test
```

### Option B — Docker Compose

Set `POSTGRES_DB`, `POSTGRES_USER`, and `POSTGRES_PASSWORD` in `backend/.env` and start PostgreSQL 16:

```bash
docker compose --env-file backend/.env up -d
```

---

## 4. Migrations & Synthetic Demo Seeding

```bash
# Apply pending SQL migrations (checksum-tracked and idempotent)
npm run db:migrate

# Inspect applied migration status
npm run db:status

# Seed synthetic demo user and readings across previous and current calendar months
npm run db:seed

# Development-only: reset only the demo account password hash (preserves readings)
npm --prefix backend run db:reset-demo-password
```

---

## 5. Run Locally

Start each process in its own terminal:

```bash
# Backend API (http://localhost:5001)
npm run dev:backend

# Frontend client (http://localhost:5173, proxies /api to :5001)
npm run dev:frontend
```

Health checks:

```bash
curl http://localhost:5001/api/health
curl http://localhost:5001/api/health/ready
```

---

## 6. Testing & Production Build

```bash
# Run both backend and frontend test suites
npm test

# Run individually
npm run test:backend
npm run test:frontend

# Production frontend build
npm run build
```

Backend integration tests enforce a safety guard requiring `TEST_DATABASE_URL` to end in `_test` so development and production databases are never truncated.

---

## 7. Project Structure

```text
Sweety/
├── backend/
│   ├── src/
│   │   ├── config/env.js
│   │   ├── db/            (pool, migrate, seed, health, SQL migrations)
│   │   ├── middleware/    (auth, CSRF, rateLimit, notFound, errorHandler)
│   │   ├── routes/        (health, auth, users, readings, reports)
│   │   ├── test/          (unit & isolated PostgreSQL integration tests)
│   │   ├── utils/         (jwt, cookies, validation)
│   │   ├── app.js
│   │   └── server.js
│   └── .env.example
├── frontend/
│   ├── public/images/
│   ├── src/
│   │   ├── components/    (auth, common, dashboard, home, layout, settings)
│   │   ├── context/       (AuthContext, SelectedDateContext)
│   │   ├── lib/           (api, glucose helpers)
│   │   ├── pages/         (Landing, Login, Register, Overview, Readings, Reports, Settings)
│   │   └── test/
│   └── .env.example
├── docs/
│   ├── ARCHITECTURE.md
│   ├── DEPLOYMENT.md
│   ├── SETUP.md
│   └── screenshots/
├── docker-compose.yml
├── render.yaml
└── package.json
```
