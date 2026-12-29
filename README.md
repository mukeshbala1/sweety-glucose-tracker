# Sweety: Blood Glucose Tracker

## Project Overview

Sweety is a full-stack blood glucose tracking web application built for everyday clarity and calm daily logging. Users can create a private account, record up to four daily readings across fasting and post-meal slots, customize personal target ranges, browse reading history, and review daily, month-to-date, and previous calendar month reports with interactive charts.

## Live Demo

https://sweety-glucose-tracker-9kxw.onrender.com

The application runs on free-tier hosting (Render Web Service and Neon PostgreSQL). After roughly 15 minutes of inactivity, the first request may take 30–60 seconds while the server wakes up.

## Key Features

- Secure user registration, sign-in, logout, and persistent sessions.
- Complete reading management across four daily slots: morning fasting, after breakfast, after lunch, and after dinner.
- Strict input validation for whole-number glucose values (40–600 mg/dL), non-future dates in the configured timezone, and one reading per slot per day.
- Daily, month-to-date, and previous calendar month summaries with highest, lowest, average (rounded to one decimal place), reading count, in-target count, slot averages, and interactive charts.
- Searchable reading history with date-range filtering, server-side slot filtering, and server-side pagination (12 readings per page).
- Customizable personal target ranges for fasting and post-meal tracking using synchronized dual-handle sliders and numeric inputs.
- Responsive, mobile-first interface tested from 320px phones to 2560px desktops with keyboard navigation and reduced-motion support.

## Technology Stack

- **Frontend:** React 18, Vite 6, React Router 7, Tailwind CSS 3, Recharts, Framer Motion, Lucide React
- **Backend:** Node.js, Express 4, PostgreSQL (`pg`), `bcrypt`, `jsonwebtoken`
- **Database:** PostgreSQL 16+ locally and Neon Serverless PostgreSQL in production
- **Testing:** Vitest, Supertest, React Testing Library, Playwright

## Security and Data Privacy

- Passwords are hashed with `bcrypt` and never stored or returned in plaintext.
- Sessions use signed `HttpOnly` JWT cookies (`SameSite=Lax`, `Secure` in production) with double-submit CSRF protection and Origin validation.
- Authentication endpoints apply IP rate limiting, and all SQL queries are parameterized and scoped strictly to the authenticated user.
- Production responses mask internal error details, and personal target ranges are clearly labeled as tracking preferences rather than medical advice.

## Deployment

Sweety is deployed as a single Render Web Service where Express serves both the compiled React frontend and the `/api` REST API from the same origin, backed by Neon PostgreSQL with TLS verification. Schema migrations run automatically on startup and are idempotent.

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the complete Render and Neon configuration guide.

## Developer Documentation

- [Local Setup Guide](docs/SETUP.md) — installation, environment variables, PostgreSQL setup, migrations, seeding, and tests
- [Architecture & API Reference](docs/ARCHITECTURE.md) — system design, database schema, REST endpoints, and validation rules
- [Production Deployment Guide](docs/DEPLOYMENT.md) — Render Web Service, Neon PostgreSQL, and free-tier notes

## Future Improvements

- CSV and PDF report exports for monthly summaries
- Automated CI workflow running unit, integration, and browser tests on pull requests
- Email verification and password reset flows
- Optional tracking reminders and WebP/AVIF asset conversion

## Developer

**Mukesh Bala**  
GitHub: https://github.com/mukeshbala1/sweety-glucose-tracker
