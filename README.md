# Sweety — Blood Glucose Tracker

**Live Demo:** https://sweety-glucose-tracker-9kxw.onrender.com

Sweety is a full-stack blood glucose tracking web application built for the Kenpath Junior Full Stack Developer assessment. It enables users to register securely, log up to four daily glucose readings across fasting and post-meal slots, manage personal tracking ranges, review reading history, and explore daily, month-to-date, and previous calendar month reports with interactive charts.

## Screenshots

| Public Homepage | Overview Dashboard |
| --- | --- |
| ![Sweety homepage](docs/screenshots/homepage.png) | ![Sweety overview dashboard](docs/screenshots/dashboard.png) |

| Add Reading Modal | Reading History |
| --- | --- |
| ![Add reading modal](docs/screenshots/add-reading-modal.png) | ![Reading history table](docs/screenshots/readings-history.png) |

| Month-to-Date Report | Previous Month Report |
| --- | --- |
| ![Month-to-date glucose report](docs/screenshots/reports-mtd.png) | ![Previous month glucose report](docs/screenshots/reports-previous-month.png) |

| Daily Report | Settings |
| --- | --- |
| ![Daily glucose report](docs/screenshots/reports-daily.png) | ![Account and target settings](docs/screenshots/settings.png) |

| Login (Desktop) | Register (Desktop) |
| --- | --- |
| ![Login page](docs/screenshots/login.png) | ![Register page](docs/screenshots/register.png) |

| Tablet Login (768px) | Tablet Register (768px) |
| --- | --- |
| ![Tablet login page](docs/screenshots/tablet-login.png) | ![Tablet register page](docs/screenshots/tablet-register.png) |

| Mobile Login (390px) | Mobile Register (390px) |
| --- | --- |
| ![Mobile login page](docs/screenshots/mobile-login.png) | ![Mobile register page](docs/screenshots/mobile-register.png) |

| Mobile Dashboard (390px) | Mobile Reports (390px) |
| --- | --- |
| ![Mobile overview dashboard](docs/screenshots/mobile-dashboard.png) | ![Mobile reports view](docs/screenshots/mobile-reports.png) |

> All screenshots were captured using a synthetic demo account (`Sweety Demo` / `demo@sweety.local`).

## Key Features

- **User accounts and session security:** Registration, login, logout, persistent sessions via `HttpOnly` JWT cookies, double-submit CSRF protection, and authentication rate limiting.
- **Per-user data isolation:** Every reading, report, and preference query is strictly scoped to the authenticated user derived from the verified JWT.
- **Four daily reading slots:** Track `morning_fasting`, `after_breakfast`, `after_lunch`, and `after_dinner` with a 4-segment circular progress indicator.
- **Complete reading CRUD:** Add, view, edit, and delete readings with confirmation dialogs, inline validation, duplicate-slot protection, and failed-request input preservation.
- **Reading history management:** Server-side pagination (`12` readings/page), server-side `slot` filtering, date range filtering, accurate filtered totals, automatic page reset and deletion fallback, status badges, and responsive desktop table / mobile card layouts.
- **Timezone synchronization & resilience:** Frontend and backend share `APP_TIMEZONE` (`today` & `timezone` returned from `/api/auth/me` and `/api/health`), open dashboards handle midnight rollover without overriding manually selected historical dates, and stale-data request guards show skeletons and `Retry` actions on failure.
- **Reports and visualizations:** Daily (with individual reading list), month-to-date, and previous calendar month summaries with highest, lowest, average (rounded to 1 decimal place), count, in-target count, slot averages, interactive line chart, and daily average bar chart.
- **Customizable tracking ranges:** Editable fasting and post-meal ranges per user (defaults `80-130` and `80-180` mg/dL) with restore-defaults support.
- **Responsive and accessible UI:** Mobile-first layout verified from `320x700` through `2560x1440`, minimum `44x44px` touch targets, keyboard navigation, focus indicators, and `prefers-reduced-motion` support.

## Technology Stack

- **Frontend:** React 18, Vite 6, React Router 7, Tailwind CSS 3, Recharts 2, Framer Motion 11, Lucide React, bundled Manrope Variable font
- **Backend:** Node.js 20+ (ES Modules), Express 4, PostgreSQL (`pg`), `bcrypt` 6, `jsonwebtoken` 9, `cookie-parser`, `express-rate-limit`, Helmet, CORS, Morgan
- **Testing:** Vitest, Supertest, React Testing Library, jsdom, Playwright (isolated E2E verification)

## System Architecture

```mermaid
flowchart LR
  subgraph Client["React + Vite Frontend (port 5173)"]
    UI["Landing, Auth, Overview, Readings, Reports, Settings"]
    API["Fetch Client (credentials: include + X-CSRF-Token)"]
  end

  subgraph Server["Express REST API (port 5001)"]
    MW["Helmet, CORS, Rate Limiter, Auth + CSRF Middleware"]
    Routes["/health, /auth, /users, /readings, /reports"]
    Pool["pg.Pool (Parameterized SQL)"]
  end

  DB[("PostgreSQL 16 (sweety / sweety_test)")]

  UI --> API
  API -->|"Vite /api proxy in dev"| MW
  MW --> Routes
  Routes --> Pool
  Pool --> DB
```

## Database Schema

```mermaid
erDiagram
  users ||--o{ glucose_readings : owns

  users {
    uuid id PK
    varchar name
    varchar email UK
    text password_hash
    integer target_fasting_min
    integer target_fasting_max
    integer target_postmeal_min
    integer target_postmeal_max
    timestamptz created_at
    timestamptz updated_at
  }

  glucose_readings {
    uuid id PK
    uuid user_id FK
    date reading_date
    varchar slot
    integer value_mg_dl
    varchar notes
    timestamptz created_at
    timestamptz updated_at
  }
```

Constraints and indexes defined in [001_initial_schema.sql](backend/src/db/migrations/001_initial_schema.sql):

- `users.email` is unique and enforced lowercase/trimmed via `CHECK`.
- Target range defaults are `80-130` (fasting) and `80-180` (post-meal) with bounds checks and `min < max` constraints.
- `glucose_readings.user_id` references `users.id` with `ON DELETE CASCADE`.
- `glucose_readings.slot` is restricted to `morning_fasting`, `after_breakfast`, `after_lunch`, `after_dinner`.
- `glucose_readings.value_mg_dl` is an `INTEGER` constrained to `40-600`.
- `UNIQUE (user_id, reading_date, slot)` prevents duplicate slots per user per day (maximum 4 readings/day).
- Composite indexes on `(user_id, reading_date DESC)` and `(user_id, slot, reading_date DESC)` support range and slot-average queries.
- `schema_migrations` tracks applied SQL migration files and SHA-256 checksums.
- Automatic triggers keep `updated_at` current on row updates.

## Project Folder Structure

```text
Sweety/
├── backend/
│   ├── src/
│   │   ├── config/env.js
│   │   ├── db/
│   │   │   ├── health.js
│   │   │   ├── migrate.js
│   │   │   ├── pool.js
│   │   │   ├── seed.js
│   │   │   └── migrations/001_initial_schema.sql
│   │   ├── middleware/
│   │   │   ├── auth.js
│   │   │   ├── errorHandler.js
│   │   │   ├── notFound.js
│   │   │   └── rateLimit.js
│   │   ├── routes/
│   │   │   ├── auth.routes.js
│   │   │   ├── health.routes.js
│   │   │   ├── index.js
│   │   │   ├── readings.routes.js
│   │   │   ├── reports.routes.js
│   │   │   └── users.routes.js
│   │   ├── test/
│   │   │   ├── auth.integration.test.js
│   │   │   ├── db.integration.test.js
│   │   │   ├── health.test.js
│   │   │   ├── readings.integration.test.js
│   │   │   └── reports.integration.test.js
│   │   ├── utils/
│   │   │   ├── authCookies.js
│   │   │   ├── jwt.js
│   │   │   ├── readingsValidation.js
│   │   │   └── validation.js
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   ├── package.json
│   └── vitest.config.js
├── frontend/
│   ├── public/
│   │   ├── favicon.svg
│   │   ├── images/auth-breakfast.jpg
│   │   ├── images/auth-register.jpg
│   │   └── images/food-plate.jpg
│   ├── src/
│   │   ├── components/
│   │   │   ├── auth/
│   │   │   ├── common/
│   │   │   ├── dashboard/
│   │   │   ├── home/
│   │   │   ├── layout/
│   │   │   └── settings/
│   │   ├── context/
│   │   ├── lib/
│   │   ├── pages/
│   │   ├── styles/
│   │   ├── test/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── docs/
│   ├── ARCHITECTURE.md
│   └── screenshots/
├── docker-compose.yml
├── .editorconfig
├── .gitignore
├── package.json
└── README.md
```

## Prerequisites

- Node.js `>= 20.0.0`
- npm `>= 10.0.0`
- PostgreSQL `>= 15` (native install or Docker Compose)

## Local Installation

```bash
git clone https://github.com/mukeshbala1/sweety-glucose-tracker.git
cd sweety-glucose-tracker
npm --prefix backend ci
npm --prefix frontend ci
```

## Environment Variables

Copy both example templates and fill in local values. Never commit actual `.env` files.

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Generate a random `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### `backend/.env`

| Variable | Example / Placeholder | Purpose |
| --- | --- | --- |
| `NODE_ENV` | `development` | Runtime mode (`production` enables `Secure` cookies and masked 500 errors) |
| `PORT` | `5001` | Backend port (`5001` avoids macOS AirPlay Receiver on `5000`) |
| `APP_NAME` | `Sweety API` | Service label in health responses |
| `APP_TIMEZONE` | `Asia/Kolkata` | IANA timezone used for non-future reading date validation |
| `CORS_ORIGIN` | `http://localhost:5173` | Comma-separated allowed frontend origins |
| `DATABASE_URL` | `postgresql://USER:PASS@localhost:5432/sweety` | Development PostgreSQL connection string |
| `TEST_DATABASE_URL` | `postgresql://USER:PASS@localhost:5432/sweety_test` | Isolated test database (must end in `_test`) |
| `DB_SSL` | `false` | Enable TLS for managed PostgreSQL |
| `BCRYPT_SALT_ROUNDS` | `12` | Cost factor for `bcrypt` hashing |
| `DEMO_SEED_EMAIL` | `demo@sweety.local` | Fictional demo account email |
| `DEMO_SEED_NAME` | `Sweety Demo` | Fictional demo account display name |
| `DEMO_SEED_PASSWORD` | `replace_with_a_local_demo_password` | Local-only password used by seed script |
| `JWT_SECRET` | `replace_with_a_strong_random_secret` | HS256 signing secret (minimum 32 characters) |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `AUTH_COOKIE_NAME` | `sweety_auth` | `HttpOnly` auth cookie name |
| `CSRF_COOKIE_NAME` | `sweety_csrf` | Double-submit CSRF cookie name |
| `AUTH_RATE_LIMIT_MAX` | `20` | Max login/register requests per window |
| `AUTH_RATE_LIMIT_WINDOW_MS` | `900000` | Rate limit window in ms (15 min) |

### `frontend/.env`

| Variable | Example | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `/api` | Base URL for API requests |
| `VITE_API_PROXY_TARGET` | `http://localhost:5001` | Vite dev server proxy target |

## PostgreSQL Setup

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

## Database Migrations and Seeding

```bash
# Apply pending SQL migrations (safe to re-run)
npm run db:migrate

# Inspect applied migration status
npm run db:status

# Seed synthetic demo user and readings across previous and current calendar months
# Requires DEMO_SEED_PASSWORD in backend/.env (idempotent)
npm run db:seed

# Development-only: reset only the demo user's password hash (preserves readings)
npm --prefix backend run db:reset-demo-password
```

## Running Frontend and Backend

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

## API Endpoints

| Method | Endpoint | Auth / CSRF | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | API liveness probe including configured `timezone` and `today` |
| `GET` | `/api/health/ready` | Public | PostgreSQL readiness probe (`200` / `503`) |
| `POST` | `/api/auth/register` | Public, rate-limited | Create user account, hash password, set auth & CSRF cookies |
| `POST` | `/api/auth/login` | Public, rate-limited | Verify credentials with generic `401` errors, set cookies |
| `GET` | `/api/auth/me` | `requireAuth` | Return safe authenticated user profile (including `timezone` / `today`) and ensure CSRF cookie |
| `POST` | `/api/auth/logout` | `requireCsrf` | Clear auth and CSRF cookies |
| `PATCH` | `/api/users/targets` | `requireAuth` + `requireCsrf` | Update personal fasting and post-meal tracking ranges |
| `GET` | `/api/readings?date=YYYY-MM-DD` | `requireAuth` | List readings for one calendar date ordered by slot |
| `GET` | `/api/readings?from=YYYY-MM-DD&to=YYYY-MM-DD` | `requireAuth` | List readings in date range; supports optional `&slot=<slot>&page=1&limit=12` (`limit` 1–100) with filtered totals |
| `GET` | `/api/readings/:id` | `requireAuth` | Fetch one reading owned by the authenticated user |
| `POST` | `/api/readings` | `requireAuth` + `requireCsrf` | Create reading (`409` on duplicate slot) |
| `PUT` | `/api/readings/:id` | `requireAuth` + `requireCsrf` | Update reading owned by user (`409` on slot conflict) |
| `DELETE` | `/api/readings/:id` | `requireAuth` + `requireCsrf` | Delete reading owned by user |
| `GET` | `/api/reports/summary?period=daily\|mtd\|previous_month&date=YYYY-MM-DD` | `requireAuth` | Summary statistics, `inTargetCount`, slot averages, daily averages, and daily readings |

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for request/response payloads and error codes.

## Authentication and Security

- Passwords are hashed with `bcrypt` (`6.x`); passwords exceeding bcrypt's 72-byte UTF-8 limit are rejected.
- Signed `HS256` JWTs (`issuer`, `audience`, `sub`, expiry) are stored strictly in `HttpOnly` cookies (`SameSite=Lax`, `Secure` in production) and never in `localStorage` or `sessionStorage`.
- State-changing requests verify a double-submit `sweety_csrf` cookie against the `X-CSRF-Token` header using `crypto.timingSafeEqual`, plus CORS `Origin` validation.
- Login and registration endpoints enforce IP rate limiting (`429`).
- All SQL queries are parameterized; nonexistent or foreign reading IDs return `404`.
- Internal error details are masked in production (`NODE_ENV=production`).

## Validation Rules

- **Glucose value:** Required whole integer between `40` and `600` mg/dL (decimals rejected).
- **Reading date:** Valid calendar date (`YYYY-MM-DD`); future dates relative to `APP_TIMEZONE` are rejected.
- **Time slot:** One of `morning_fasting`, `after_breakfast`, `after_lunch`, `after_dinner`.
- **Uniqueness:** One reading per slot per user per day (maximum 4 readings/day), enforced at both API and PostgreSQL constraint levels (`409 SLOT_ALREADY_EXISTS`).
- **Notes:** Optional text, trimmed, maximum `280` characters.
- **Target ranges:** Whole numbers within bounds with `min < max` for both fasting and post-meal ranges.

## Production Deployment

Sweety is deployed live at **https://sweety-glucose-tracker-9kxw.onrender.com** on **free tiers** as a single **Render Web Service** (Express serving `frontend/dist` + `/api/*`) backed by **Neon PostgreSQL**. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) and [`render.yaml`](render.yaml) for the complete setup guide, environment variables, startup migrations, security checklist, and troubleshooting steps.

> **Free-tier cold start:** Because Render's Free Web Service spins down after ~15 minutes of inactivity (and Neon scales compute to zero when idle), the first request after sleep may take roughly **30–60 seconds** to wake up. Subsequent requests respond normally.

## Testing

```bash
# Run backend (unit + isolated PostgreSQL integration) and frontend tests
npm test

# Run individually
npm run test:backend
npm run test:frontend

# Production frontend build
npm run build
```

Backend integration tests enforce a safety check requiring `TEST_DATABASE_URL` to target a database ending in `_test` so development or personal databases are never truncated.

## Design Decisions and Assumptions

- **Calendar `DATE` storage:** Readings are stored as PostgreSQL `DATE` values and selected with `to_char(reading_date, 'YYYY-MM-DD')` to prevent timezone shift bugs.
- **Default tracking targets disclaimer:** Default fasting (`80-130` mg/dL) and post-meal (`80-180` mg/dL) ranges are user-configured tracking preferences, not personalized medical recommendations.
- **Port `5001` default:** Chosen so local development avoids macOS AirPlay Receiver on port `5000`.
- **Food-inspired visual identity:** Unified split glass authentication cards with distinct editorial food photographs (`auth-breakfast.jpg` on Sign in, `auth-register.jpg` on Create account), animated `Sign in` / `Create account` switcher, live password strength indicator, and a clean circular balance ring (`food-plate.jpg`) on the Overview dashboard.
- **Performance:** Route-level `React.lazy` + `Suspense` splitting and Vite `manualChunks` keep the entry bundle at `38.12 kB` (`11.49 kB` gzip) and defer Recharts (`418.24 kB`) until dashboard/report routes are opened.

## Known Limitations

- **Free-tier hosting cold starts:** The live deployment runs on Render's Free Web Service plan, which spins down after ~15 minutes of inactivity (first request after idle can take ~30–60s to wake). Neon serverless Postgres also scales to zero when idle (typically 1–3s wake time).
- `docker-compose.yml` syntax is validated with `docker compose config`, though live container startup was not tested in this environment because the Docker daemon was stopped.
- Development dependency trees (`vitest`, `vite`, `esbuild`, `jsdom`) carry upstream audit advisories; production dependencies report **0 vulnerabilities** in both `backend/` and `frontend/`.
- Food plate image is optimized as JPEG (`75 KB`, `768x768`) rather than WebP/AVIF because WebP CLI encoders were unavailable locally.
- Automated Playwright E2E scripts were executed against an isolated test environment during QA and are not wired into CI yet.

## Future Improvements

- CSV and PDF export for monthly glucose reports
- GitHub Actions CI pipeline for lint, tests, build, and Playwright E2E verification
- Optional WebP/AVIF image conversion in the asset pipeline
- Email verification and password reset flows
- Scheduled tracking reminders
- Upgrade dev-only test tooling (`vitest` / `vite`) to resolve remaining dev advisories
