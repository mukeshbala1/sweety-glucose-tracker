# Sweety — Blood Glucose Tracker

Sweety is an airy, soft-glass, accessible full-stack blood glucose tracking web application built for the **Kenpath Junior Full Stack Developer** assessment.

> **Current Status:** **Phase 3C — Final Food-Inspired Sweety Dashboard** is complete. Public homepage (`/`), Login/Register, Overview, Reading History, Reports, Settings, Reports API, Readings CRUD API, HttpOnly cookie auth, and PostgreSQL schema/seed are all implemented and verified (see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)).

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, Framer Motion, Recharts, Lucide React, bundled Manrope variable font
- **Backend:** Node.js, Express.js (ES Modules), PostgreSQL (`pg`), JWT, `bcrypt`, Helmet, CORS, Morgan
- **Testing:** Vitest, Supertest, React Testing Library

## Folder Structure

```text
Sweety/
├── frontend/                  # React + Vite client
│   ├── public/                # Static assets (favicon.svg)
│   ├── src/
│   │   ├── components/layout/ # AppShell, Container, DashboardGrid, SurfaceCard
│   │   ├── lib/               # API fetch helper
│   │   ├── styles/            # CSS custom properties & design tokens
│   │   ├── test/              # Vitest setup & component tests
│   │   ├── App.jsx            # Phase 1 foundation shell
│   │   ├── index.css          # Tailwind layers, glass/ruby utilities, focus & motion rules
│   │   └── main.jsx           # Root mount + Manrope font + MotionConfig
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js         # Includes /api proxy to backend
├── backend/                   # Express REST API
│   ├── src/
│   │   ├── config/            # Environment & timezone parsing
│   │   ├── db/
│   │   │   ├── migrations/    # Versioned SQL migrations (001_initial_schema.sql)
│   │   │   ├── health.js      # PostgreSQL connectivity check
│   │   │   ├── migrate.js     # Repeatable checksum-verified migration runner
│   │   │   ├── pool.js        # Environment-based pg.Pool factory
│   │   │   └── seed.js        # Idempotent synthetic demo seed script
│   │   ├── middleware/        # 404 & global error handler
│   │   ├── routes/            # /api router, /api/health & /api/health/ready
│   │   ├── test/              # Supertest & isolated PostgreSQL integration tests
│   │   ├── app.js             # Express app factory (testable)
│   │   └── server.js          # HTTP listener & graceful shutdown
│   ├── .env.example
│   ├── package.json
│   └── vitest.config.js
├── docs/
│   └── ARCHITECTURE.md        # Schema, API contract, timezone, security & UI plan
├── docker-compose.yml         # Optional reproducible PostgreSQL 16 service
├── .editorconfig
├── .gitignore
├── package.json               # Root convenience scripts
└── README.md
```

## Getting Started

### Prerequisites
- Node.js `>= 20`
- npm `>= 10`
- PostgreSQL `>= 15` (required starting in Phase 2)

### 1. Install Dependencies

```bash
npm run install:all
```

### 2. Configure Environment Variables

Copy the example environment files (never commit `.env` files):

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Update `backend/.env` with your local `DATABASE_URL`, `TEST_DATABASE_URL`, `APP_TIMEZONE` (e.g. `Asia/Kolkata`), and `DEMO_SEED_PASSWORD`.

### 3. Set Up PostgreSQL

**Option A — Local Native PostgreSQL 16 (verified on this machine)**

Create separate development and isolated test databases:

```bash
createdb -h localhost -p 5432 -U postgres sweety
createdb -h localhost -p 5432 -U postgres sweety_test
```

**Option B — Docker Compose (requires Docker Desktop / daemon running)**

```bash
# Ensure POSTGRES_DB, POSTGRES_USER, and POSTGRES_PASSWORD are set in your shell or .env
docker compose --env-file backend/.env up -d
```

### 4. Run Migrations & Seed Demo Data

```bash
# Apply pending SQL migrations (safe to re-run)
npm run db:migrate

# Inspect migration status
npm run db:status

# Seed synthetic demo user & readings across previous + current calendar month
# Requires DEMO_SEED_PASSWORD in backend/.env (idempotent)
npm run db:seed

# Development-only: reset ONLY the demo user's password hash (preserves all readings)
npm --prefix backend run db:reset-demo-password
```

### 4b. Cookie-Based Authentication & Demo Sign-In

- Sweety stores signed HS256 JWTs in **HttpOnly cookies** (`sweety_auth`, `SameSite=Lax`, `Secure` in production) — never in `localStorage` or `sessionStorage`.
- State-changing authenticated endpoints (`PATCH /api/users/targets`, `POST /api/auth/logout`) enforce double-submit **CSRF protection** via the `sweety_csrf` cookie paired with the `X-CSRF-Token` request header (attached automatically by `frontend/src/lib/api.js`).
- Auth endpoints (`POST /api/auth/login`, `POST /api/auth/register`) are rate-limited (`AUTH_RATE_LIMIT_MAX` / `AUTH_RATE_LIMIT_WINDOW_MS`).
- After running `db:seed` (or `db:reset-demo-password`), sign in locally using the `DEMO_SEED_EMAIL` and `DEMO_SEED_PASSWORD` configured in your own untracked `backend/.env` (never commit real passwords).

> **Note:** Seeded data is 100% synthetic (never real patient data). User-configured glucose target ranges (default `80–130` mg/dL fasting, `80–180` mg/dL post-meal) are **tracking preferences only, not personalized medical recommendations**.

### 5. Run in Development

Start the backend and frontend in separate terminals:

```bash
# Terminal 1 — Express API (http://localhost:5001 — avoids macOS AirPlay on :5000)
npm run dev:backend

# Terminal 2 — Vite React App (http://localhost:5173, proxies /api → :5001)
npm run dev:frontend
```

Verify liveness and database readiness:

```bash
curl http://localhost:5001/api/health
curl http://localhost:5001/api/health/ready
```

### 6. Build & Test

```bash
# Production frontend build
npm run build

# Run backend tests (includes DB integration tests when TEST_DATABASE_URL ends with _test)
npm test
```

### API Endpoints

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `GET` | `/api/health` | Public | API liveness check |
| `GET` | `/api/health/ready` | Public | PostgreSQL readiness check |
| `POST` | `/api/auth/register` | Public (rate-limited) | Create account & start session |
| `POST` | `/api/auth/login` | Public (rate-limited) | Verify credentials & start session |
| `GET` | `/api/auth/me` | Cookie session | Restore current user profile |
| `POST` | `/api/auth/logout` | CSRF | Clear session cookies |
| `PATCH` | `/api/users/targets` | Cookie + CSRF | Update personal fasting/after-meal targets |
| `GET` | `/api/readings?date=YYYY-MM-DD` | Cookie session | List readings for one day (slot order) |
| `GET` | `/api/readings?from=YYYY-MM-DD&to=YYYY-MM-DD` | Cookie session | List readings in date range (`date DESC`) |
| `GET` | `/api/readings/:id` | Cookie session | Fetch a single reading owned by user |
| `POST` | `/api/readings` | Cookie + CSRF | Add reading (`40–600` integer, non-future date, 4 slots/day) |
| `PUT` | `/api/readings/:id` | Cookie + CSRF | Update reading owned by user (`409` on slot conflict) |
| `DELETE` | `/api/readings/:id` | Cookie + CSRF | Delete reading owned by user |
| `GET` | `/api/reports/summary?period=daily\|mtd\|previous_month&date=YYYY-MM-DD` | Cookie session | Summary stats (`highest`, `lowest`, `average`, `count`), `inTargetCount`, slot averages, daily averages, and daily readings |

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for full request/response shapes, error codes, and database constraints.

## Notes & Future Improvements

- **Port `5001` default:** Local backend development uses `PORT=5001` (with Vite proxying `/api` → `http://localhost:5001`) to avoid conflicting with macOS AirPlay Receiver on port `5000`.
- **Timezone & dates:** Readings store calendar `DATE` values (`YYYY-MM-DD`, returned via `to_char` to prevent timezone drift). Future-date rejection uses `APP_TIMEZONE` (e.g. `Asia/Kolkata`).
- **Demo data:** Seeded readings are 100% synthetic (never real patient data). Re-running `npm run db:seed` is idempotent and fills missing days relative to the current date without duplicating or deleting existing rows.
- **Target ranges disclaimer:** Default fasting (`80–130` mg/dL) and post-meal (`80–180` mg/dL) ranges are **user-configured tracking preferences only, not personalized medical recommendations**.
- **Security:** JWT tokens live exclusively in `HttpOnly` cookies (never `localStorage`/`sessionStorage`), paired with double-submit CSRF tokens on state-changing requests. Never commit `.env` files.
- **Future improvements:**
  - Export monthly reports to CSV / PDF
  - Optional WebP/AVIF asset encoding in CI build pipeline
  - Automated Playwright E2E workflow in GitHub Actions
  - Email-based password reset flow and optional reminders
  - Upgrade dev-only test tooling (`vitest`/`vite`) to latest major versions when compatible

## Design System & Accessibility

- **Background:** `#FFF7F7 → #FADDE2` airy rose-white gradient
- **Accents:** Primary ruby `#C8102E`, deep crimson `#8C0F2A`, bright red `#D61F3C`
- **Cards:** Translucent frosted white glass with large rounded corners (`24px–28px`) and soft red-tinted shadows
- **Text:** `#33101A` primary, `#7D4A56` secondary
- **Typography:** Manrope with large light-weight tabular numbers
- **Responsiveness:** Mobile-first fluid layout (`320px` to `2560px+`, `1366 × 920` landscape tablet reference)
- **Accessibility:** `44px` minimum touch targets, skip link, `:focus-visible` outlines, and `prefers-reduced-motion` support
