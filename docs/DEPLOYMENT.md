# Sweety — Production Deployment Guide (Render + Neon PostgreSQL)

Sweety deploys cleanly on **free tiers only** as a **single Render Web Service** backed by a **Neon Serverless PostgreSQL** database:

- **Express** serves the compiled React SPA (`frontend/dist`) and all `/api/*` REST endpoints from one origin.
- Same-origin cookies (`HttpOnly`, `Secure`, `SameSite=Lax`) and double-submit CSRF tokens work seamlessly over HTTPS with zero cross-origin cookie headaches.
- **Startup migrations** run automatically and idempotently before the server binds (`npm run start:prod`).

> **Important:** No paid plans, paid pre-deploy commands, or separate static-site services are required.

---

## 1. Create a Free Neon PostgreSQL Database

1. Sign in at [neon.tech](https://neon.tech) and create a new project:
   - **Project name:** `sweety-glucose-tracker`
   - **Postgres version:** `16`
   - **Region:** Closest to your Render region (e.g., `Singapore` / `Oregon` / `Frankfurt`).
2. Copy **two** connection strings from the Neon **Connection Details** panel (ensure SSL is required):
   - **Pooled connection string** (hostname contains `-pooler`) → use for `DATABASE_URL`.
   - **Direct connection string** (non-pooler hostname) → use for `DIRECT_DATABASE_URL` (recommended for schema migrations).
3. Keep these credentials strictly in the Render dashboard — **never commit them to GitHub**.

---

## 2. Create the Free Render Web Service

1. Sign in at [render.com](https://render.com) and connect your GitHub account.
2. Choose **New → Web Service** (or **New → Blueprint** using [`render.yaml`](../render.yaml)).
3. Select repository: `mukeshbala1/sweety-glucose-tracker`.
4. Configure these exact settings:

| Setting | Value |
| --- | --- |
| **Name** | `sweety-glucose-tracker` |
| **Branch** | `main` |
| **Runtime** | `Node` |
| **Root Directory** | *(leave blank — repository root)* |
| **Instance Type** | `Free` |
| **Build Command** | `npm run build:render` *(runs `npm --prefix backend ci --omit=dev && npm --prefix frontend ci --include=dev && npm run build`)* |
| **Start Command** | `npm run start:prod` *(runs `npm --prefix backend run db:migrate && npm --prefix backend run start`)* |
| **Health Check Path** | `/api/health/ready` |
| **Auto-Deploy** | `Yes` |

---

## 3. Configure Environment Variables on Render

In **Render → Environment**, set the following variables:

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `APP_NAME` | `Sweety API` |
| `APP_TIMEZONE` | `Asia/Kolkata` |
| `DATABASE_URL` | `<Neon pooled connection string>` |
| `DIRECT_DATABASE_URL` | `<Neon direct connection string>` |
| `DB_SSL` | `true` |
| `DB_POOL_MAX` | `5` |
| `JWT_SECRET` | `<Generate 48+ random bytes — or use Render Generate>` |
| `JWT_EXPIRES_IN` | `7d` |
| `BCRYPT_SALT_ROUNDS` | `12` |
| `CORS_ORIGIN` | `https://<your-service>.onrender.com` *(exact deployed HTTPS origin, no trailing slash)* |

Generate a strong `JWT_SECRET` locally if needed:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

> Do **not** set `PORT` manually — Render injects `PORT` automatically and Express binds to `0.0.0.0:${PORT}`. Keep the frontend API base URL at its default `/api`.

After the first deploy completes and Render assigns your live URL (`https://sweety-glucose-tracker.onrender.com` or similar), verify `CORS_ORIGIN` matches it **exactly** (including `https://`, no trailing slash).

---

## 4. Database Migrations & Optional Synthetic Demo Seed

- **Automatic migrations:** Every Render startup runs `npm --prefix backend run db:migrate` against `DIRECT_DATABASE_URL` (falling back to `DATABASE_URL` if unset). Migrations are checksum-tracked in `schema_migrations`, transactional, and idempotent.
- **Optional demo account seed (synthetic data only):** Never transfer local/personal databases. To populate the fictional demo account (`demo@sweety.local`), run once from a secure local shell pointing temporarily at your Neon **direct** URL (without saving it to `.env`):

```bash
DATABASE_URL="<NEON_DIRECT_URL>" \
DB_SSL=true \
DEMO_SEED_EMAIL="demo@sweety.local" \
DEMO_SEED_NAME="Sweety Demo" \
DEMO_SEED_PASSWORD="<CHOOSE_STRONG_DEMO_PASSWORD>" \
node backend/src/db/seed.js
```

---

## 5. Production Security Checklist

All existing controls remain enabled in production:

- `app.set('trust proxy', 1)` — ensures accurate client IP rate limiting and HTTPS detection behind Render's proxy.
- **Helmet CSP** — explicitly configured for Vite assets, bundled Manrope `.woff2` fonts, local food photography, Recharts SVGs, and Framer Motion inline styles.
- **HttpOnly JWT cookies** (`sweety_auth`) with `Secure` (over HTTPS) and `SameSite=Lax`.
- **CSRF double-submit protection** (`sweety_csrf` + `X-CSRF-Token` verified with `crypto.timingSafeEqual`) + strict `Origin` allowlist matching `CORS_ORIGIN`.
- **Authentication rate limiting** (`429` on brute-force login/register attempts).
- **JSON `404` preservation** on unknown `/api/*` routes; SPA fallback serves `frontend/dist/index.html` only for non-API `GET` routes.
- **Masked production errors** (`NODE_ENV=production` never returns stack traces or database credentials).

---

## 6. Post-Deployment Verification Checklist

Run these checks against your live HTTPS URL (`https://<your-service>.onrender.com`):

1. **API liveness & readiness:**
   - `GET /api/health` → `200`, `status: "ok"`, `timezone: "Asia/Kolkata"`
   - `GET /api/health/ready` → `200`, database connected
   - `GET /api/does-not-exist` → `404` **JSON** (not HTML)
2. **SPA routes & hard reloads:** Open `/`, `/login`, `/register`, `/dashboard` directly and refresh — each loads cleanly without `404`.
3. **Full synthetic user flow:** Register → reload (session persists) → add/edit/delete readings → trigger duplicate slot (`409`) → check Daily / Month-to-date / Previous month reports → check Readings server-side pagination (`limit=12`) & slot filtering → update personal targets → logout.
4. **User isolation:** Register a second synthetic account and verify it sees zero readings from the first account.
5. **Cookie flags (DevTools → Application → Cookies):** Confirm `sweety_auth` has `HttpOnly`, `Secure`, and `SameSite=Lax`.
6. **Mobile check:** Verify `/` and `/dashboard` at `390px` width over HTTPS.

---

## 7. Common Deployment Issues & Fixes

| Issue | Likely Cause | Fix |
| --- | --- | --- |
| Build fails with `vite: not found` | `NODE_ENV=production` skipped frontend `devDependencies` | Use `npm run build:render` (passes `--include=dev` to `frontend`). |
| `403 CORS_ORIGIN_DENIED` or `CSRF_ORIGIN_DENIED` on login | `CORS_ORIGIN` missing or has trailing slash | Set `CORS_ORIGIN` to the exact `https://<service>.onrender.com` URL (no trailing `/`). |
| `503` on `/api/health/ready` or TLS error | `DB_SSL` is `false` or wrong `DATABASE_URL` | Set `DB_SSL=true` and confirm Neon URL includes `?sslmode=require`. |
| Migrations hang on Neon pooler | PgBouncer transaction pooler lacks session-level DDL | Provide Neon's non-pooled URL as `DIRECT_DATABASE_URL`. |
| Rate limiter logs `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR` | Missing proxy trust | Already handled via `app.set('trust proxy', 1)` in `backend/src/app.js`. |
| Login cookie not saved | App opened on `http://` or wrong proxy proto | Always use Render's `https://` URL when `NODE_ENV=production`. |

---

## 8. Free Hosting Limitations

- **Render Free Web Service:** Spins down after ~15 minutes of inactivity; the first request after sleep takes ~30–60 seconds to cold-start.
- **Neon Free Tier:** Serverless compute scales to zero when idle and wakes on the first query (typically 1–3 seconds), with generous storage limits for personal tracking and demo data.
- **Ephemeral filesystem:** Never store uploads or logs on disk — all persistent data lives in Neon PostgreSQL.
