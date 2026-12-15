# Hashtic Tracker — Workspace & Project Management Platform

Full-stack project & task tracking dashboard built with **React 18 + Vite**, **Node.js + Express**, **PostgreSQL**, **Docker**, and **GitHub Actions CI/CD**.

Designed for **iTEL Foundation / HASHTIC** with a streamlined card-and-pill workspace UI, role-based access control (`Admin` vs `User`), expandable subitems, inline comments, threaded item updates, and a permanently immutable PostgreSQL audit trail.

---

## Key Features & Dashboard Layout

### 1. Streamlined Workspace UI
- **Top Bar (`frontend/src/components/layout/TopBar.jsx`)**:
  - **Hashtic Tracker** branding (`iTEL Foundation`).
  - **Unified Global Search (`Ctrl K`)**: Filters groups, items, subitems, owners, statuses, dates, and comments on the active board live, and lets you jump directly to matching projects.
  - **User Profile Menu**: Displays signed-in user role (`Admin` / `User`), **Change Password**, and **Sign Out**.
- **Left Navigation Rail (`frontend/src/components/layout/LeftRail.jsx`)**:
  - **Boards**: Main project workspace.
  - **ADMIN section** (Admin only): **Users** (account provisioning & access control) and **Audit log** (full immutable activity history).
- **Workspace Sidebar (`frontend/src/components/layout/WorkspaceSidebar.jsx`)**:
  - Workspace header (`Admin` can click to rename).
  - **Projects** list with a single `+` button to create new projects, and an Admin-only `...` menu (`Rename project`, `Delete project`) positioned cleanly above/below the viewport so bottom items never clip.
  - Compact **Board Pulse** progress indicator (`Groups`, `Tasks`, `Members`, `% Done`).
- **Board Header & Group Cards (`frontend/src/components/board/`)**:
  - **Board Header (`BoardHeader.jsx`)**: Shows project name, group/task counter chip, clickable workspace team avatars, **`+ New Group`** button (opens the inline group creator at the top of the board), and `...` menu (**Collapse/Expand all groups**, **Export board CSV**).
  - **Elevated Group Cards (`GroupSection.jsx`)**: Each group renders as a rounded card with a colored top accent bar, inline title/color/delete menu, `+ Add item` inline row, and a status summary progress bar.
  - **Item Rows (`ItemRow.jsx`)**:
    - Expandable **Subitems** toggle + inline rename + delete on hover.
    - Speech-bubble **`+` Updates icon** opening `ItemUpdatesDrawer` (threaded Updates with `@mentions`, likes, replies, per-item Activity Log, and File attachments).
    - **Columns**: `Item | Owner | Status | Date | Comments | + Add Column` (custom `text`, `numbers`, `status`, `priority`, `date` columns supported via `AddColumnPopover.jsx`).
    - **Status & Priority Pills (`constants.js`)**: Clean rounded pill badges with colored indicator dots.
    - **Inline `Comments` Column**: Placed directly next to `Date` on both items and subitems (`SubitemsTable.jsx`). Clicking the cell lets users type and save comments directly to PostgreSQL (`custom_values.comment`) on `Enter` or blur.

### 2. Authentication & Role-Based Access Control (RBAC)
- **First-Time Admin Bootstrap**: Public self-registration (`/api/auth/register`) is enabled only when no password-protected Admin exists (`/api/auth/setup-status` returns `needsAdminSetup: true`). Once an Admin exists, public signup returns `403`.
- **Admin User Provisioning (`AdminUsersView.jsx`, `AddUserModal.jsx`, `adminController.js`)**:
  - Admins create `User` and `Admin` accounts in PostgreSQL with email + strong password.
  - Admins can toggle role (`admin` / `user`), pause or resume `can_sign_in`, reset passwords, and delete users.
- **Role Permissions**:
  - **Admin**: Full access — create/rename/delete projects and workspaces, add/edit/pause/delete users, and view the full `Audit log`.
  - **User**: Create projects, groups, items, subitems, updates, and inline comments; cannot rename/delete projects, rename workspaces, or manage/delete users.
- **Password & Token Security (`backend/src/utils/auth.js`)**:
  - Passwords require 8+ characters with uppercase, lowercase, number, and special character.
  - Stored as per-user random 16-byte salt + 64-byte `scrypt` hashes (`crypto.timingSafeEqual` verification).
  - Authenticated via HMAC-SHA256 JWT Bearer tokens (`JWT_SECRET`, `JWT_TTL_SECONDS`).

### 3. Permanent Immutable Audit Trail (`activity_logs`)
- Every task edit, status/date/owner/comment change, item/subitem/group/project deletion, user management action, and login is written to `activity_logs` via `backend/src/utils/activityLogger.js`.
- Protected at **both** layers:
  1. **API (`backend/src/routes/activity.js`)**: `DELETE /api/activity` and `DELETE /api/activity/:id` always return `403`.
  2. **PostgreSQL Triggers (`database/schema.sql`)**: `trg_activity_logs_no_delete` and `trg_activity_logs_no_update` raise an exception on any `UPDATE` or `DELETE` against `activity_logs`.
- Denormalized snapshot fields (`project_name`, `group_name`, `item_title`, `actor_name`) ensure audit entries remain readable even after items, groups, or projects are deleted.

---

## Project Structure

```text
.
├── .github/workflows/
│   └── ci-cd.yml                  # GitHub Actions CI/CD (Postgres integration tests, Vite build, Docker build & GHCR push)
├── .env.example                   # Root Docker Compose environment template
├── docker-compose.yml             # PostgreSQL 16 + Node Backend + Frontend Nginx stack
├── database/
│   ├── schema.sql                 # PostgreSQL tables, indexes, and immutable activity_logs triggers
│   └── seed.sql                   # Default workspace, seed projects, Owner column migration & sample task
├── backend/
│   ├── Dockerfile
│   ├── .env.example               # Backend local environment template
│   ├── package.json
│   ├── tests/
│   │   └── api.test.js            # Node built-in test runner (route mount + PostgreSQL RBAC/audit suite)
│   └── src/
│       ├── app.js                 # Express app, CORS, JSON parser, /api & error middleware
│       ├── index.js               # Server entry point (runs initDatabase() on startup)
│       ├── config/
│       │   ├── db.js              # pg Pool & SQL schema/seed bootstrapper
│       │   └── initDb.js          # Standalone CLI DB initializer (npm run db:init)
│       ├── middleware/
│       │   ├── authMiddleware.js  # Bearer JWT verification (requireAuth) & Admin guard (requireAdmin)
│       │   └── errorHandler.js    # 404 & centralized error handler
│       ├── routes/                # Express route definitions
│       │   ├── index.js
│       │   ├── auth.js
│       │   ├── admin.js
│       │   ├── workspaces.js
│       │   ├── projects.js
│       │   ├── groups.js
│       │   ├── items.js
│       │   ├── columns.js
│       │   ├── people.js
│       │   ├── activity.js
│       │   └── automations.js
│       ├── controllers/           # Business logic & DB queries
│       └── utils/
│           ├── auth.js            # scrypt hashing & HS256 JWT helpers
│           └── activityLogger.js  # Shared helper to persist immutable activity_logs rows
└── frontend/
    ├── Dockerfile                 # Multi-stage Vite build -> Nginx runtime
    ├── nginx.conf                 # SPA fallback + /api reverse proxy to backend:5000
    ├── .env.example               # Frontend Vite env template
    ├── index.html
    ├── package.json
    ├── vite.config.js             # Dev server & /api proxy to backend
    └── src/
        ├── App.jsx                # Root app state, auth lifecycle, board & CSV export
        ├── main.jsx
        ├── api/client.js          # Fetch wrapper with Bearer token & 401 expiry handling
        ├── utils/
        │   ├── constants.js       # Status/Priority options, pill color tokens, group colors, date formatting
        │   └── highlight.jsx      # Search match text highlighter
        ├── styles/
        │   ├── tokens.css
        │   └── global.css
        └── components/
            ├── auth/AuthPage.jsx
            ├── admin/
            │   ├── AdminUsersView.jsx
            │   └── AddUserModal.jsx
            ├── layout/
            │   ├── TopBar.jsx
            │   ├── LeftRail.jsx
            │   ├── WorkspaceSidebar.jsx
            │   └── ItelLogo.jsx
            ├── board/
            │   ├── BoardHeader.jsx
            │   ├── GroupSection.jsx
            │   ├── ItemRow.jsx
            │   ├── SubitemsTable.jsx
            │   ├── BulkActionBar.jsx
            │   └── ActivityLogView.jsx
            └── popovers/
                ├── PersonPicker.jsx
                ├── StatusPicker.jsx
                ├── DatePicker.jsx
                ├── AddColumnPopover.jsx
                ├── ItemUpdatesDrawer.jsx
                ├── NewProjectModal.jsx
                ├── InvitePersonModal.jsx
                └── ChangePasswordModal.jsx
```

---

## Database Schema Overview (`database/schema.sql`)

| Table | Purpose |
| :--- | :--- |
| `workspaces` | Top-level workspace metadata (`name`, `icon_letter`) |
| `people` | User & Admin accounts (`email`, `account_role`, `can_sign_in`, `password_hash`, `avatar_color`, `initials`, `last_login_at`) |
| `projects` | Project boards within a workspace (`name`, `description`, `accent_color`, `position`) |
| `board_columns` | Per-project column definitions (`Owner`, `Status`, `Date`, plus custom `text`/`numbers`/`status`/`priority`/`date` columns) |
| `groups` | Colored task groups within a project (`title`, `color`, `position`, `is_collapsed`) |
| `items` | Work items (`title`, `status`, `due_date`, `is_expanded`, `custom_values` JSONB including inline `comment`) |
| `item_assignees` | Many-to-many join between `items` and `people` (`Owner`) |
| `subitems` | Nested child tasks under an `item` (`title`, `status`, `due_date`, `custom_values` JSONB including inline `comment`) |
| `subitem_owners` | Many-to-many join between `subitems` and `people` |
| `item_updates` | Threaded comments/updates (`parent_id` replies, `liked_by` JSONB) shown in `ItemUpdatesDrawer` |
| `item_files` | File link attachments attached to items |
| `item_activity` | Item-level activity table (legacy/seed support) |
| `activity_logs` | **Immutable audit log** protected by `BEFORE UPDATE` and `BEFORE DELETE` PostgreSQL triggers |
| `automation_rules` | Stored board automation rules |

---

## REST API Endpoints

All routes are mounted under `/api` (plus `GET /api/health` in `backend/src/app.js`). Protected routes require `Authorization: Bearer <token>`.

| Group | Endpoints | Access |
| :--- | :--- | :--- |
| **Auth** | `GET /api/auth/setup-status`, `POST /api/auth/register`, `POST /api/auth/login` | Public (`register` blocked once an Admin exists) |
| **Auth (Self)** | `GET /api/auth/me`, `POST /api/auth/change-password` | Authenticated |
| **Admin** | `GET /api/admin/users`, `POST /api/admin/users`, `PATCH /api/admin/users/:id`, `DELETE /api/admin/users/:id` | Admin only |
| **Workspaces** | `GET /api/workspaces` | Authenticated |
| **Workspaces (Edit)** | `PUT /api/workspaces/:id` | Admin only |
| **Projects** | `GET /api/projects`, `GET /api/projects/:id/board`, `POST /api/projects`, `PATCH /api/projects/:id` (`name`/`description` requires Admin), `POST /api/projects/:projectId/groups`, `POST /api/projects/:projectId/columns` | Authenticated (RBAC checks in controller) |
| **Projects (Delete)** | `DELETE /api/projects/:id` | Admin only |
| **Groups** | `PATCH /api/groups/:id`, `DELETE /api/groups/:id`, `POST /api/groups/:groupId/items` | Authenticated |
| **Items & Subitems** | `PATCH /api/items/:id`, `DELETE /api/items/:id`, `POST /api/items/bulk-delete`, `PUT /api/items/:id/assignees`, `POST /api/items/:id/subitems`, `PATCH /api/items/subitems/:id`, `DELETE /api/items/subitems/:id`, `PUT /api/items/subitems/:id/owners` | Authenticated |
| **Updates & Files** | `GET/POST /api/items/:id/updates`, `POST /api/items/updates/:id/like`, `DELETE /api/items/updates/:id`, `GET /api/items/:id/activity`, `GET/POST /api/items/:id/files`, `DELETE /api/items/files/:id` | Authenticated |
| **Columns** | `PATCH /api/columns/:id`, `DELETE /api/columns/:id` | Authenticated |
| **People** | `GET /api/people` (Authenticated), `POST /api/people`, `DELETE /api/people/:id` | Admin only for write/delete |
| **Activity Log** | `GET /api/activity`, `GET /api/activity/inbox`, `DELETE /api/activity(/:id)` (returns `403`) | Authenticated |
| **Automations** | `GET/POST /api/automations`, `PATCH/DELETE /api/automations/:id` | Authenticated |

---

## Getting Started

### Environment Files
Create `.env` files from the provided examples before running:
- **Root `.env`** (for Docker Compose): copy `.env.example` -> `.env` (`PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE`, `BACKEND_PORT`, `FRONTEND_PORT`, `CORS_ORIGIN`, `JWT_SECRET`, `JWT_TTL_SECONDS`).
- **`backend/.env`**: copy `backend/.env.example` -> `backend/.env` (`PORT`, `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE`, `CORS_ORIGIN`, `JWT_SECRET`, `JWT_TTL_SECONDS`).
- **`frontend/.env`**: copy `frontend/.env.example` -> `frontend/.env` (`VITE_PORT`, `VITE_API_TARGET`, `VITE_API_BASE_URL`).

---

### Option 1: Run Full Stack with Docker Compose

```bash
cp .env.example .env
# Edit .env and set PGPASSWORD and a strong random JWT_SECRET
docker compose up -d --build
```

- **Frontend (Nginx)**: `http://localhost:5173` (or `${FRONTEND_PORT}`)
- **Backend API**: `http://localhost:5000/api/health` (or `${BACKEND_PORT}`)
- **PostgreSQL 16**: `localhost:5435` (or `${PGPORT}`)

To run only PostgreSQL + Backend in Docker while running Vite locally:
```bash
docker compose up -d --build db backend
cd frontend && npm install && npm run dev
```

---

### Option 2: Run Locally with Host PostgreSQL

1. Ensure PostgreSQL is running and create the database matching `backend/.env`:
   ```bash
   sudo -u postgres createdb hashtic_board
   ```
2. Install dependencies and start the backend (startup runs `initDatabase()` automatically, or you can run `npm run db:init` manually):
   ```bash
   cd backend
   npm install
   npm run db:init
   npm run dev
   ```
3. In a second terminal, start the Vite frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
4. Open `http://localhost:5173`. If no Admin account with a password exists yet, the UI will prompt you to register the first Admin account; otherwise sign in with credentials provisioned by an Admin.

---

## Testing & CI/CD

### Run Backend Tests
- **Unit / route mount test only** (no database required):
  ```bash
  cd backend && NODE_ENV=test npm test
  ```
- **Full PostgreSQL integration test suite** (verifies schema, RBAC, Admin user provisioning, boards, and `activity_logs` immutability):
  ```bash
  cd backend && NODE_ENV=test RUN_DB_TESTS=true npm test
  ```

### Build Frontend Bundle
```bash
cd frontend && npm run build
```

### GitHub Actions Workflow (`.github/workflows/ci-cd.yml`)
On pushes/PRs to `main` or `master`:
1. **`backend-ci`**: Installs backend deps, runs `node --check`, and runs `RUN_DB_TESTS=true npm test` against a `postgres:16-alpine` service container.
2. **`frontend-ci`**: Installs frontend deps, builds `frontend/dist`, and uploads the artifact.
3. **`docker-build-and-push`**: Validates `docker compose config`, builds both Docker images, and pushes to `ghcr.io` on pushes to `main` / `master`.
