# Sweety — Blood Glucose Tracker

Sweety is an airy, soft-glass, accessible full-stack blood glucose tracking web application built for the **Kenpath Junior Full Stack Developer** assessment.

> **Current Status:** **Phase 2B — Authentication & User Preferences** is complete. Glucose readings CRUD APIs, reports APIs, the full dashboard, and the blood droplet particle animation are planned for Phase 3 (see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)).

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

## Design System & Accessibility

- **Background:** `#FFF7F7 → #FADDE2` airy rose-white gradient
- **Accents:** Primary ruby `#C8102E`, deep crimson `#8C0F2A`, bright red `#D61F3C`
- **Cards:** Translucent frosted white glass with large rounded corners (`24px–28px`) and soft red-tinted shadows
- **Text:** `#33101A` primary, `#7D4A56` secondary
- **Typography:** Manrope with large light-weight tabular numbers
- **Responsiveness:** Mobile-first fluid layout (`320px` to `2560px+`, `1366 × 920` landscape tablet reference)
- **Accessibility:** `44px` minimum touch targets, skip link, `:focus-visible` outlines, and `prefers-reduced-motion` support
