# Sweety — Blood Glucose Tracker

Sweety is a full-stack blood glucose tracking web application built for the Kenpath Junior Full Stack Developer assessment. It enables users to create a private account, record up to four daily glucose readings across fasting and post-meal slots, manage customizable target ranges, browse reading history, and review daily, month-to-date, and previous calendar month reports with interactive charts.

## Live Demo

https://sweety-glucose-tracker-9kxw.onrender.com

Hosted on Render's free Web Service plan backed by Neon Serverless PostgreSQL. After roughly 15 minutes of inactivity, the first request may take 30–60 seconds while the service wakes up.

## Key Features

- Secure registration, login, and logout with persistent sessions.
- Strict user-specific data isolation across all readings, reports, and settings.
- Four daily glucose reading slots: morning fasting, after breakfast, after lunch, and after dinner.
- Complete reading CRUD (add, view, edit, and delete with confirmation).
- Input validation (whole numbers 40–600 mg/dL, non-future dates in `APP_TIMEZONE`) and duplicate-slot prevention.
- Daily, month-to-date, and previous calendar month reports.
- Highest, lowest, average (rounded to one decimal place), and reading count statistics.
- Interactive trend line and daily average bar charts.
- Server-side pagination (12 readings per page) and slot filtering.
- Customizable personal fasting and post-meal target ranges.
- Redesigned Settings page with synchronized dual-handle range sliders and numeric inputs.
- Responsive layouts across desktop, tablet, and mobile viewports.

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS, Recharts, Framer Motion |
| Backend | Node.js, Express |
| Database | PostgreSQL, Neon |
| Authentication | JWT, bcrypt, HttpOnly cookies, CSRF protection |
| Testing | Vitest, Supertest, React Testing Library, Playwright |
| Hosting | Render, Neon |

## Installation

Prerequisites:

- Node.js 20+
- npm 10+
- PostgreSQL

```bash
git clone https://github.com/mukeshbala1/sweety-glucose-tracker.git
cd sweety-glucose-tracker
npm --prefix backend ci
npm --prefix frontend ci
```

## Environment Configuration

Copy the public example templates to create local environment files:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Before running the app, update `backend/.env` with your local PostgreSQL connection URL, isolated test database URL (must end in `_test`), a strong random `JWT_SECRET`, and a local `DEMO_SEED_PASSWORD`.

- Backend template: [backend/.env.example](backend/.env.example)
- Frontend template: [frontend/.env.example](frontend/.env.example)

## Database Setup

Create two local PostgreSQL databases: `sweety` (development) and `sweety_test` (isolated automated tests).

**Native PostgreSQL:**

```bash
createdb -h localhost -p 5432 -U postgres sweety
createdb -h localhost -p 5432 -U postgres sweety_test
```

**Optional Docker Compose alternative:**

Set `POSTGRES_DB=sweety`, `POSTGRES_USER`, and `POSTGRES_PASSWORD` in `backend/.env`, start the container, and create the separate `sweety_test` database manually (it is not created automatically by `docker-compose.yml`):

```bash
docker compose --env-file backend/.env up -d
docker exec -it sweety-postgres createdb -U <POSTGRES_USER> sweety_test
```

Apply schema migrations and seed synthetic demo data:

```bash
npm run db:migrate
npm run db:seed
```

The seed script is idempotent and creates a fictional demo account (`demo@sweety.local` using `DEMO_SEED_PASSWORD`) with sample glucose readings across the previous and current calendar months.

## Running the Application

Start the backend API and frontend client in separate terminals:

```bash
npm run dev:backend
npm run dev:frontend
```

- Frontend: http://localhost:5173
- Backend: http://localhost:5001

## Testing

```bash
npm test
npm run build
```

You can also run each suite individually with `npm run test:backend` and `npm run test:frontend`. Backend integration tests require an isolated PostgreSQL database name ending in `_test` so development and production data are never truncated.

Latest verified results:

- Backend (`npm run test:backend`): 5 test files, 29/29 passed
- Frontend (`npm run test:frontend`): 5 test files, 18/18 passed
- Production build (`npm run build`): passed

## Security and Data Privacy

- Passwords are hashed with `bcrypt` and never stored or exposed in plaintext.
- Authentication uses signed JWTs stored in `HttpOnly` cookies (`SameSite=Lax`, `Secure` in production).
- State-changing requests require double-submit CSRF validation and Origin checking.
- All database access uses parameterized SQL queries via `pg`.
- Every reading, report, and preference query is strictly scoped to the authenticated user.
- Authentication endpoints enforce IP rate limiting.
- Real environment files and credentials are excluded via `.gitignore` and never committed.

## Notes

### Assumptions

- Maximum four readings per user per calendar day (one per slot).
- Reading dates follow the configured application timezone (`APP_TIMEZONE`).
- Morning fasting uses its own configurable target range (default 80–130 mg/dL).
- After breakfast, after lunch, and after dinner share a single post-meal target range (default 80–180 mg/dL).
- Personal target ranges are user tracking preferences, not medical recommendations.

### Future Improvements

- CSV and PDF report exports.
- Email verification and password recovery flows.
- Automated CI/CD test and browser verification pipelines.
- Optional tracking reminders.

## Deployment

In production, Render runs a single Node.js Web Service where Express serves both the compiled React frontend and the `/api` REST API from the same origin. Application data is stored in Neon PostgreSQL over verified TLS, and idempotent schema migrations run automatically on startup.

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for deployment details.

## Developer Documentation

- [Local Setup Guide](docs/SETUP.md)
- [Architecture and API Reference](docs/ARCHITECTURE.md)
- [Production Deployment Guide](docs/DEPLOYMENT.md)

## Developer

Mukesh Bala

GitHub: https://github.com/mukeshbala1
