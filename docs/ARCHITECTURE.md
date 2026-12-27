# Sweety — Architecture Plan

This document outlines the technical architecture for **Sweety**, a full-stack blood glucose tracking web application built for the Kenpath Junior Full Stack Developer assessment.

## 1. High-Level Architecture

Sweety uses a clean two-package monorepo structure:

- **`frontend/`**: React 18 + Vite SPA with Tailwind CSS, bundled **Manrope** variable font, Framer Motion, Recharts, and Lucide React.
- **`backend/`**: Node.js + Express REST API (ES Modules) with Helmet, CORS allowlisting, structured error handling, PostgreSQL (`pg`), JWT, and `bcrypt`.

During local development, Vite proxies `/api/*` requests from `http://localhost:5173` to `http://localhost:5000` to keep client calls same-origin and avoid CORS friction.

## 2. Database Schema (Implemented — Phase 2A)

Implemented in [001_initial_schema.sql](file:///Users/mbala/Desktop/Sweety/backend/src/db/migrations/001_initial_schema.sql) and applied via the repeatable checksum-verified runner [migrate.js](file:///Users/mbala/Desktop/Sweety/backend/src/db/migrate.js).

> **Important Disclaimer:** Personal glucose target ranges stored in `users` (`80–130` mg/dL fasting and `80–180` mg/dL post-meal by default) are **user-configured tracking preferences only, not personalized medical recommendations**. Users should follow guidance from a qualified healthcare professional.

### `users`
| Column | Type | Constraints |
|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `name` | `VARCHAR(100)` | `NOT NULL`, non-blank check (`char_length(btrim(name)) > 0`) |
| `email` | `VARCHAR(255)` | `UNIQUE NOT NULL`, normalized check (`email = lower(btrim(email))`) |
| `password_hash` | `TEXT` | `NOT NULL`, non-blank check (`bcrypt` hash) |
| `target_fasting_min` | `INTEGER` | `NOT NULL DEFAULT 80 CHECK (target_fasting_min BETWEEN 40 AND 200)` |
| `target_fasting_max` | `INTEGER` | `NOT NULL DEFAULT 130 CHECK (target_fasting_max BETWEEN 60 AND 400)` |
| `target_postmeal_min` | `INTEGER` | `NOT NULL DEFAULT 80 CHECK (target_postmeal_min BETWEEN 40 AND 200)` |
| `target_postmeal_max` | `INTEGER` | `NOT NULL DEFAULT 180 CHECK (target_postmeal_max BETWEEN 60 AND 400)` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` (auto-maintained by trigger) |

Additional table checks enforce `target_fasting_min < target_fasting_max` and `target_postmeal_min < target_postmeal_max`.

### `glucose_readings`
| Column | Type | Constraints |
|---|---|---|
| `id` | `UUID` | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| `user_id` | `UUID` | `NOT NULL REFERENCES users(id) ON DELETE CASCADE` |
| `reading_date` | `DATE` | `NOT NULL` |
| `slot` | `VARCHAR(20)` | `NOT NULL CHECK (slot IN ('morning_fasting', 'after_breakfast', 'after_lunch', 'after_dinner'))` |
| `value_mg_dl` | `INTEGER` | `NOT NULL CHECK (value_mg_dl BETWEEN 40 AND 600)` |
| `notes` | `VARCHAR(280)` | `NULL` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT NOW()` (auto-maintained by trigger) |

**Integrity, Tracking & Indexing**
- `schema_migrations (filename PK, checksum, applied_at)` tracks applied SQL migrations transactionally and detects accidental edits to already-applied files.
- `UNIQUE (user_id, reading_date, slot)` prevents duplicate slots per user per day at the database level.
- `idx_readings_user_date ON glucose_readings (user_id, reading_date DESC)` optimizes daily, month-to-date, and previous calendar month queries.
- `idx_readings_user_slot_date ON glucose_readings (user_id, slot, reading_date DESC)` optimizes average-by-time-of-day report queries.

### Timezone & Future-Date Validation Strategy (for Phase 3 API)
- `reading_date` is stored as a calendar `DATE` (never a timestamp) so readings never shift across days when viewed in different timezones.
- The backend validates `APP_TIMEZONE` as a valid IANA timezone identifier (e.g. `Asia/Kolkata`, defaulting to `UTC` if omitted).
- When validating incoming readings in Phase 3, the API will compute "today" in the configured timezone using `Intl.DateTimeFormat('en-CA', { timeZone })` (`YYYY-MM-DD`) and reject any `reading_date > today` with `400 Bad Request`.
- Future-date checks live in the API layer rather than a static DB `CHECK (reading_date <= CURRENT_DATE)` so server UTC vs. user local calendar dates never falsely reject a valid evening reading (and existing rows remain valid across restore/replay).

## 3. REST API Contract (Planned — Phases 2–3)

### Implemented (Phases 1–2A)
- `GET /api/health` — Liveness probe returning service status, environment, timestamp, and uptime.
- `GET /api/health/ready` — Readiness probe verifying PostgreSQL connectivity (`200` ready / `503` degraded, no credentials leaked).

### Authentication & User Preferences (Phase 2)
- `POST /api/auth/register` — Creates user account, hashes password with `bcrypt`, returns JWT + safe user profile (including default target ranges).
- `POST /api/auth/login` — Verifies credentials, returns JWT + safe user profile.
- `GET /api/auth/me` — Returns the authenticated user's profile and target ranges (protected).
- `PATCH /api/users/targets` — Updates the authenticated user's fasting & post-meal target ranges (protected).

### Glucose Readings (Phase 3 — Protected, strictly scoped by `req.user.id`)
- `GET /api/readings?date=YYYY-MM-DD` or `?from=YYYY-MM-DD&to=YYYY-MM-DD`
- `POST /api/readings` — Creates a reading (`40–600` integer, no future dates, unique slot).
- `PUT /api/readings/:id` — Updates a reading owned by the authenticated user.
- `DELETE /api/readings/:id` — Deletes a reading owned by the authenticated user.

### Reports (Phase 3 — Protected)
- `GET /api/reports/summary?period=daily|mtd|previous_month&date=YYYY-MM-DD`
  - Returns `{ highest, lowest, average, count, inTargetCount, byTimeOfDay, dailyAverages, periodStart, periodEnd }`.

## 4. Security & Validation Strategy

- Passwords hashed with `bcrypt` (`BCRYPT_SALT_ROUNDS`, default `12`).
- JWT signed with `JWT_SECRET` (never hardcoded; required in env).
- Every reading/report query includes `WHERE user_id = $1` derived from the verified JWT payload, never from request body/params.
- Both frontend and backend validate:
  - `value_mg_dl` is an integer between `40` and `600`.
  - `reading_date` is valid `YYYY-MM-DD` and not in the future.
  - `slot` is one of the 4 allowed slots and not duplicated for that user + date.
  - User target range bounds remain strictly ordered (`min < max`) within safe limits.
- Parameterized SQL queries via `pg` prevent SQL injection.
- `helmet`, `cors` allowlist, and JSON payload size limits (`100kb`) enabled by default.
- Error handler masks internal details in production.

## 5. Responsive UI & Design System Architecture

- **Reference Landscape Tablet Canvas**: `1366 × 920` (fluid mobile-first across `320px` to `2560px+`).
- **Breakpoints**:
  - `xs`: `320px` (compact phones — single stacked column)
  - `sm`: `480px` (large phones / small landscape)
  - `md`: `768px` (tablet portrait — 2-column grid, report panel spans below)
  - `lg`: `1024px` (tablet landscape — 3-column Sweety dashboard layout)
  - `xl`: `1280px` (desktop — spacious 3-column layout matching `1366 × 920`)
  - `2xl`: `1536px`, `3xl`: `1920px`, `4xl`: `2560px` (capped at `1680px` shell with fluid gutters)
- **Visual System**:
  - Background: airy rose-white gradient `#FFF7F7 → #FADDE2`
  - Primary ruby `#C8102E`, deep crimson `#8C0F2A`, bright red `#D61F3C`
  - Text `#33101A`, secondary text `#7D4A56`
  - Cards: translucent frosted white (`backdrop-filter: blur(18px)`), large rounded corners (`24px–28px`), soft red-tinted shadows
  - Typography: `Manrope Variable` with large light-weight (`300`) tabular numbers
- **Dashboard Composition (Phase 3)**:
  - **Top bar**: Sweety logo, live summary KPIs (Average, Highest, Lowest, Next reading), and date pill.
  - **Left column**: Solid ruby gradient "Latest reading" card with 60–200 tick scale and white quick-add CTA; "Today" list with Edit / Delete / Add actions.
  - **Center column**: In-target status headline (respecting per-user fasting/post-meal targets), glossy circle with 4-segment rounded progress ring, 4 round corner glass bubbles (Fasting, Breakfast, Lunch, Dinner), large 3D glass liquid blood drop (moving waves, rising bubbles, gentle float, no "3/4" counter), and floating pill navigation (`Overview`, `Readings`, `Reports`).
  - **Particle effect**: On tap/hover, the blood drop disintegrates into ~140 varied red particles via Canvas 2D / GPU-friendly physics, scatters outward, then smoothly gathers and re-forms after `1.5s` (disabled cleanly under `prefers-reduced-motion: reduce`).
  - **Right column**: Crimson gradient "Report" panel with tabs (`Daily`, `Month-to-date`, `Previous month`), average & reading count, "In target" count, average by time of day, and Recharts bar chart of daily averages.
- **Accessibility**:
  - Minimum `44px × 44px` touch targets across interactive controls
  - Skip link, semantic landmarks, clear `:focus-visible` indicators
  - Full `prefers-reduced-motion` support at both CSS and `<MotionConfig reducedMotion="user">` layers

## 6. Phased Delivery Plan

1. **Phase 1 (Complete):** Project foundation, folder structure, dependencies, rose-white glass design tokens, Manrope font, responsive layout shell, Express `/api/health`, Vite proxy, `.gitignore`, tests, docs, initial Git commit.
2. **Phase 2A (Complete):** PostgreSQL connection pool (`pg`), optional Docker Compose configuration, readiness endpoint (`/api/health/ready`), versioned SQL migrations + checksum-verified runner, idempotent synthetic demo seed script, isolated `_test` database integration tests.
3. **Phase 2B (Next):** `bcrypt` + JWT authentication endpoints, auth middleware, per-user target-settings endpoint, responsive Login/Register views.
4. **Phase 3:** Readings CRUD API + validation, Reports aggregation API, full Sweety Overview dashboard (top bar KPIs, ruby latest-reading card + scale, Today list, 4-segment glossy ring + corner bubbles, 3D glass drop with ~140-particle disintegration/re-form effect, floating pill nav, crimson Report panel with Recharts daily-average bar chart), Readings & Reports views.
5. **Phase 4:** Comprehensive Vitest/Supertest/RTL test suite, responsive QA pass (320px–2560px, portrait/landscape), accessibility polish, final documentation.
