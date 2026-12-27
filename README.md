# Sweety — Blood Glucose Tracker

Sweety is an airy, soft-glass, accessible full-stack blood glucose tracking web application built for the **Kenpath Junior Full Stack Developer** assessment.

> **Current Status:** **Phase 1 — Project Foundation** is complete. Full dashboard UI, authentication, PostgreSQL schema, per-user target settings, particle droplet interaction, and CRUD/reporting endpoints are planned for subsequent phases (see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)).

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
│   │   ├── config/            # Environment parsing
│   │   ├── middleware/        # 404 & global error handler
│   │   ├── routes/            # /api router & /api/health endpoint
│   │   ├── test/              # Supertest API tests
│   │   ├── app.js             # Express app factory (testable)
│   │   └── server.js          # HTTP listener & graceful shutdown
│   ├── .env.example
│   ├── package.json
│   └── vitest.config.js
├── docs/
│   └── ARCHITECTURE.md        # Schema, API contract, security & UI architecture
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

See `backend/.env.example` and `frontend/.env.example` for documented variables.

### 3. Run in Development

Start the backend and frontend in separate terminals:

```bash
# Terminal 1 — Express API (http://localhost:5000)
npm run dev:backend

# Terminal 2 — Vite React App (http://localhost:5173, proxies /api → :5000)
npm run dev:frontend
```

Verify the backend health endpoint:

```bash
curl http://localhost:5000/api/health
```

### 4. Build & Test

```bash
# Production frontend build
npm run build

# Run backend and frontend tests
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
