# iTEL Project Tracker — Workspace & Project Management (React + Node.js + PostgreSQL + Docker + CI/CD)

Full-stack project management platform inspired by Monday.com capabilities (`Workspaces`, `Projects`, `Groups`, `Items`, nested `Subitems`, `Person/Owner` assignment, `Status` & `Date` tracking, `Custom Columns`, `Threaded Updates` with rich formatting/likes/replies, `Activity Log`, `Files`, `Status Board`, `My Work`, `Insights`, and `Automations`), designed with a distinct dark-command + Bento KPI UI.

## Project Structure

```text
.
├── .github/workflows/
│   └── ci-cd.yml           # GitHub Actions CI/CD (Postgres tests, Vite build, Docker build & GHCR push)
├── docker-compose.yml      # PostgreSQL + Backend + Frontend Nginx stack
├── database/
│   ├── schema.sql          # PostgreSQL tables & indexes
│   └── seed.sql            # Seed workspace, HASHTIC project, groups & task 1
├── backend/
│   ├── Dockerfile
│   ├── .env
│   ├── package.json
│   ├── tests/api.test.js   # Node built-in test suite
│   └── src/
│       ├── app.js          # Express app definition
│       ├── index.js        # Server bootstrapper
│       ├── config/         # pg Pool & auto schema/seed initializer
│       ├── middleware/     # Error handlers
│       ├── routes/         # Modular REST routes
│       └── controllers/    # Controllers for Workspaces, Projects, Groups, Items, Columns, People
└── frontend/
    ├── Dockerfile
    ├── nginx.conf
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── api/client.js
        ├── utils/constants.js
        ├── styles/
        └── components/
```

## Option 1: Run Backend + PostgreSQL + Frontend with Docker

```bash
docker compose up -d --build
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api/health`
- PostgreSQL: `localhost:5432` (database `hashtic_board`, user/pass `postgres`/`postgres`)

To run only the PostgreSQL database + Backend in Docker (while using Vite locally):
```bash
docker compose up -d --build db backend
cd frontend && npm run dev
```

## Option 2: Run Locally with Host PostgreSQL

1. Ensure PostgreSQL is running and matches `backend/.env`:
   ```bash
   sudo -u postgres psql -c "ALTER USER postgres WITH PASSWORD 'postgres';"
   sudo -u postgres createdb hashtic_board
   ```
2. Start backend & frontend:
   ```bash
   cd backend && npm install && npm run dev
   cd frontend && npm install && npm run dev
   ```
