# Sweety — Architecture Plan

This document outlines the technical architecture for **Sweety**, a full-stack blood glucose tracking web application built for the Kenpath Junior Full Stack Developer assessment.

## 1. High-Level Architecture

Sweety uses a clean two-package monorepo structure:

- **`frontend/`**: React 18 + Vite SPA with Tailwind CSS, bundled **Manrope** variable font, Framer Motion, Recharts, and Lucide React.
- **`backend/`**: Node.js + Express REST API (ES Modules) with Helmet, CORS allowlisting, structured error handling, PostgreSQL (`pg`), JWT, and `bcrypt`.

During local development, Vite proxies `/api/*` requests from `http://localhost:5173` to `http://localhost:5001` (avoiding macOS AirPlay Receiver on port `5000`) to keep client calls same-origin and avoid CORS friction.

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

### Authentication & User Preferences (Implemented — Phase 2B)
- `POST /api/auth/register` — Creates user account (normalized email, bcrypt hash, 72-byte UTF-8 check, race-safe `409` duplicate email), sets HttpOnly JWT cookie + readable CSRF cookie, returns safe user profile.
- `POST /api/auth/login` — Rate-limited credential check with timing-equalized bcrypt verification and generic `401` invalid credentials message; sets HttpOnly JWT cookie + CSRF cookie.
- `GET /api/auth/me` — Protected session restore endpoint; derives `req.user.id` strictly from verified HS256 JWT cookie and ensures CSRF cookie is present.
- `POST /api/auth/logout` — CSRF-verified logout clearing both auth and CSRF cookies.
- `PATCH /api/users/targets` — Protected & CSRF-verified update for the authenticated user's fasting (`40–200` / `60–400`, `min < max`) and post-meal (`40–200` / `60–400`, `min < max`) tracking targets, strictly scoped to `req.user.id`.

### Glucose Readings CRUD API (Implemented — Phase 3A)
All endpoints require `requireAuth` (HttpOnly JWT cookie); `POST`, `PUT`, and `DELETE` also require `requireCsrf` (`X-CSRF-Token` matching `sweety_csrf`). Every query is scoped strictly by `WHERE user_id = $1` using `req.user.id` derived from the verified JWT. Nonexistent or other users' reading IDs return `404`.

| Method | Endpoint | Body / Query | Success Response | Error Codes |
|---|---|---|---|---|
| `GET` | `/api/readings?date=YYYY-MM-DD` | Valid calendar date | `200 { success, readings[], count }` (ordered by slot) | `400 INVALID_QUERY`, `401` |
| `GET` | `/api/readings?from=YYYY-MM-DD&to=YYYY-MM-DD` | Both valid, `from <= to`; optional `slot`, `page`, `limit` (`1–100`) | `200 { success, readings[], count, pagination? }` (`date DESC`, slot order; totals computed after `slot` filter) | `400 INVALID_QUERY`, `401` |
| `GET` | `/api/readings/:id` | UUID path param | `200 { success, reading }` | `400 INVALID_READING_ID`, `401`, `404` |
| `POST` | `/api/readings` | `{ readingDate, slot, valueMgDl, notes? }` | `201 { success, reading }` | `400 VALIDATION_ERROR`, `401`, `403`, `409 SLOT_ALREADY_EXISTS` |
| `PUT` | `/api/readings/:id` | `{ readingDate, slot, valueMgDl, notes? }` | `200 { success, reading }` | `400`, `401`, `403`, `404`, `409 SLOT_ALREADY_EXISTS` |
| `DELETE` | `/api/readings/:id` | UUID path param | `200 { success, deletedId }` | `400 INVALID_READING_ID`, `401`, `403`, `404` |

**Reading object shape:**
```json
{
  "id": "uuid",
  "readingDate": "2026-12-27",
  "slot": "morning_fasting",
  "valueMgDl": 105,
  "notes": "Before breakfast",
  "createdAt": "2026-12-27T02:30:00.000Z",
  "updatedAt": "2026-12-27T02:30:00.000Z"
}
```

**Validation & Timezone Decisions:**
- `reading_date` is queried via `to_char(reading_date, 'YYYY-MM-DD')` so `pg` never converts a calendar `DATE` into a timezone-shifted JavaScript `Date`.
- Future dates are rejected against "today" in `APP_TIMEZONE` (`Asia/Kolkata` locally) computed via `Intl.DateTimeFormat('en-CA', { timeZone })`.
- `valueMgDl` must be a strict whole number (`40–600` inclusive; decimals like `120.5` are rejected).
- `slot` must be one of `morning_fasting`, `after_breakfast`, `after_lunch`, `after_dinner` (max 4 readings per user per day, enforced by `UNIQUE (user_id, reading_date, slot)`).
- Concurrent duplicate inserts/updates catch PostgreSQL `23505` and return a friendly `409 SLOT_ALREADY_EXISTS`.
- Optional `notes` are trimmed, empty strings stored as `null`, and capped at `280` characters.

### Reports API (Implemented — Phase 3B)
- `GET /api/reports/summary?period=daily|mtd|previous_month&date=YYYY-MM-DD`
  - Protected (`requireAuth`), strictly scoped by `req.user.id`, parameterized SQL, `APP_TIMEZONE` future-date check.
  - Leap-year and year-rollover safe boundaries (`2024-02-01..2024-02-29`, `2025-02-01..2025-02-28`, `2026-01` → `2025-12`).
  - Returns `stats` (`highest`, `lowest`, `average` rounded to 1 decimal, `count`), `inTargetCount`, `targetRanges`, `bySlot`, `dailyAverages`, and `readings` (for `daily`). Empty periods return `null` statistics and `0` count.

## 4. Security & Validation Strategy

- **Password hashing:** `bcrypt` `6.x` (`BCRYPT_SALT_ROUNDS`, default `12`); passwords > `72` UTF-8 bytes are explicitly rejected before hashing.
- **JWT in HttpOnly cookies (no `localStorage`/`sessionStorage`):**
  - Signed with `HS256`, `issuer: 'sweety-api'`, `audience: 'sweety-web'`, `subject: user.id`, and configured `JWT_EXPIRES_IN`.
  - Stored in `sweety_auth` with `HttpOnly`, `SameSite=Lax`, `Path=/`, and `Secure` automatically enabled in production.
  - Verified strictly with `algorithms: ['HS256']`, issuer/audience validation, and DB existence check; expired and tampered tokens return `401`.
- **CSRF protection (double-submit cookie + Origin check):**
  - `sweety_csrf` cookie is issued alongside `sweety_auth`.
  - State-changing authenticated routes (`PATCH /api/users/targets`, `POST /api/auth/logout`) require a matching `X-CSRF-Token` header verified via `crypto.timingSafeEqual` plus Origin allowlist validation when `Origin` is present.
- **Authentication rate limiting:** `express-rate-limit` guards `/api/auth/login` and `/api/auth/register` (`AUTH_RATE_LIMIT_MAX` / `AUTH_RATE_LIMIT_WINDOW_MS`, returning `429`).
- **Strict user isolation:** Every user-scoped query derives `userId` exclusively from `req.user.id` (verified JWT `sub`), ignoring any client-supplied `userId`.
- **Planned reading validation (Phase 3):** Both frontend and backend enforce integer `value_mg_dl` between `40` and `600`, valid non-future `reading_date` (`APP_TIMEZONE`), and unique `(user_id, reading_date, slot)`.
- **Hardening:** Parameterized SQL via `pg`, `helmet`, credentialed CORS allowlist (`X-CSRF-Token` allowed), `100kb` JSON body limit, and masked production errors.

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
- **Dashboard Composition (Implemented — Phase 3C, Food-Inspired Identity):**
  - Public `/` landing page with photorealistic croissant & berries plate showcase, glass orbit ring, Features, How it works, and disclaimer footer.
  - Authenticated workspace navbar: Sweety geometric mark, `Overview`, `Readings`, `Reports`, `Settings`, shared date selector (capped at today), user initials chip, and Logout.
  - **Overview (`/dashboard`)**: Heading `Glucose overview`, `Add reading` CTA, Left panel (`Daily tracking`) with floating photorealistic food plate + transparent glass orbit ring + 4-segment circular progress indicator, Right panel (`Daily summary`) with 2×2 animated stats (`Average`, `Highest`, `Lowest`, `Count`) + Recharts sparkline + `View reports` link, and 4 daily reading cards below.
  - **Readings (`/readings`)**: Date range + slot filters, Add/Edit/Delete modal & confirmation dialog, responsive desktop table + mobile cards, pagination, and empty/loading/error states.
  - **Reports (`/reports`)**: `Daily`, `Month-to-date`, and `Previous month` tabs, summary KPIs, `In target` count, Recharts line chart & daily average bar chart, slot averages, daily individual reading list, and friendly empty states.
  - **Settings (`/settings`)**: User name & email, editable fasting & post-meal tracking ranges, Save settings, Restore defaults, Logout, and non-medical disclaimer.
- **Accessibility**:
  - Minimum `44px × 44px` touch targets across interactive controls
  - Skip link, semantic landmarks, clear `:focus-visible` indicators
  - Full `prefers-reduced-motion` support at both CSS and `<MotionConfig reducedMotion="user">` layers

## 6. Phased Delivery Plan

1. **Phase 1 (Complete):** Project foundation, folder structure, dependencies, rose-white glass design tokens, Manrope font, responsive layout shell, Express `/api/health`, Vite proxy, `.gitignore`, tests, docs, initial Git commit (`ff01ee6`).
2. **Phase 2A (Complete):** PostgreSQL connection pool (`pg`), optional Docker Compose configuration, readiness endpoint (`/api/health/ready`), versioned SQL migrations + checksum-verified runner, idempotent synthetic demo seed script, isolated `_test` database integration tests (`df78d9f`).
3. **Phase 2B (Complete):** `bcrypt` `6.x` + HttpOnly JWT cookie authentication, CSRF double-submit protection, rate limiting, `PATCH /api/users/targets`, responsive split-screen Login/Register pages, AuthContext + route guards, personal target settings placeholder dashboard, comprehensive backend/frontend tests (`c3020fa`).
4. **Phase 3A (Complete):** Protected Glucose Readings CRUD API (`/api/readings`) with strict integer/calendar/timezone validation, CSRF, concurrency-safe `409` handling, two-user isolation, and `sweety_test` integration suite (`d9d9f3e`).
5. **Phase 3B (Complete):** Protected Reports API (`GET /api/reports/summary`) with `daily`/`mtd`/`previous_month`, leap-year/year-rollover safety, rounding to 1 decimal, custom target `inTargetCount`, and empty-state `null` stats (`7f42da9`).
6. **Phase 3C (Complete):** Food-inspired public homepage (`/`), photorealistic croissant & berries food plate artwork, brand mark replacing all blood droplet visuals, full Overview dashboard, Readings history page, Reports page with Recharts line/bar charts, Settings page, accessible modal/delete dialogs, and RTL/Vitest tests.
7. **Phase 7 (Complete):** Server-side pagination (`12`/page) and validated `slot` filtering on `GET /api/readings` & `ReadingsPage`, `APP_TIMEZONE` synchronization (`today` / `timezone` from API) with midnight rollover and historical date preservation, stale-data request guards with skeleton loaders & `Retry` recovery, and `1366x920` above-the-fold Overview polish.
8. **Phase 8 (Complete):** Unified rounded split-glass `AuthLayout` redesign for Login and Register with separate locally bundled editorial food photographs (`auth-breakfast.jpg` for Sign in, `auth-register.jpg` for Create account), animated `Sign in` / `Create account` pill switcher, frosted high-contrast captions, live password strength meter & confirmation ticks, Caps Lock detection, subtle pointer parallax respecting `prefers-reduced-motion`, 10-width responsive verification, and updated documentation.
