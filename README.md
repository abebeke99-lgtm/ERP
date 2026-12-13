# Smart ERP

Smart ERP is organized as two applications:

- `frontend/`: React, Vite, React Router, and Tailwind CSS.
- `backend/`: Express API, Prisma ORM, Neon PostgreSQL, JWT authentication, bcrypt password hashing, and RBAC.

The existing React public pages and eight role-specific dashboard routes remain in `frontend/`. The backend exposes authentication, task, notification, administrator, and database health APIs. Domain tables are represented in the Prisma schema; business-module APIs not currently present in this project remain future work.

## Requirements

- Node.js 22.5+
- npm
- A Neon PostgreSQL project, database, and application role

## Configure Neon

The Neon project `smart-erp-database`, its `smart_erp` database, and a login role named `smart_erp_app` have been created in the existing Neon account. The role has no password configured yet. In the Neon Console:

1. Open that project and its production branch.
2. Open **Connect**, select the `smart_erp` database and `smart_erp_app` role, and set/reset its password in Neon.
3. Copy the pooled connection string for `DATABASE_URL`. This is the runtime role; the migration grants it CRUD privileges and keeps audit and ledger tables append-only.
4. Copy a direct (non-pooled) connection string for `DIRECT_URL` using a role with schema migration privileges. Do not use that owner/migration role for normal application traffic.
5. Put both values only in `backend/.env`. Do not send either URL in chat or commit them.

Set `DATABASE_NAME=smart_erp` and replace `JWT_SECRET` with a private random secret of at least 32 characters. Never put database credentials in frontend configuration, logs, source control, or support messages. `.env` files are ignored by Git.

The checked-in `backend/.env.example` contains placeholders only. It is not a usable connection configuration. The local `backend/.env` must contain the real Neon URLs and a valid JWT secret before the API can start.

## Install

```powershell
cd frontend
npm install
cd ..\backend
npm install
npm run db:generate
```

## Create and verify the database

Before applying the first migration, inspect the selected Neon database in the Console. The migration is additive and uses Prisma's migration history; it does not reset or drop tables.

```powershell
cd backend
npm run db:migrate
npm run seed:roles
npm run db:verify
npm test
```

`npm run db:migrate` creates or applies Prisma migrations against the direct URL. `npm run seed:roles` safely upserts the existing eight system roles and scoped task-management permission; it does not create, reset, or modify user accounts.

Legacy records are not copied automatically. The former local database configuration was not a verified source for a live migration. If records must be retained, export them from an authorized backup and map them to the relational schema before importing. Do not drop or reset either database.

After migrations and role seeding, `npm run create:admin` creates the default `admin` / `admin@smart-erp.local` account only if neither identifier is already in use. It generates a unique temporary password and stores it in the ignored `backend/data/initial-admin-credentials.txt` file; the script never prints the password or resets an existing account. Sign in and change that password immediately. While the generated password is active, backend authorization limits the account to profile, logout, and password-change operations.

## Run

In one terminal:

```powershell
cd frontend
npm run dev
```

In another:

```powershell
cd backend
npm run dev
```

Vite runs at <http://localhost:5173>; the API runs at <http://localhost:5000>. `GET /api/health` executes a real PostgreSQL query and returns HTTP 200 only when the configured database is reachable and named `smart_erp`; otherwise it returns HTTP 503.

## Backend API scope

- `POST /api/auth/register` assigns the seeded Employee role and never accepts a client-selected role.
- `POST /api/auth/login` accepts `identifier` (username or email) and password.
- Protected routes include `/api/auth/me`, `/api/auth/logout`, `/api/auth/password`, `/api/tasks`, `/api/notifications`, and `/api/admin`.
- The public `POST /api/contact` endpoint validates and stores contact messages in PostgreSQL. It is rate limited; contact submissions are not acknowledged as successful unless the database write succeeds.
- JWT requests recheck the user's current status, role, permissions, and token version in PostgreSQL. Logout, password resets, and security-sensitive account changes revoke older tokens.
- Task assignment and management are scoped by role and department. Task changes, audit records, task assignment history, and notifications are persisted transactionally.
- The eight seeded system roles are Administrator, Finance/Accounting Officer, Auditor, HR Manager, Store Keeper, Procurement Officer, Sales Officer, and Employee. Administrator endpoints remain restricted by backend RBAC.

The schema includes relational administration, HR, finance/accounting, inventory, procurement, sales, task, notification, activity, and audit entities with PostgreSQL foreign keys, unique constraints, indexes, timestamps, and exact decimal fields for monetary values. The front end's public and dashboard pages are retained.

Set `VITE_API_URL` in `frontend/.env` if the API is not at `http://localhost:5000/api`. ERP business domains represented only by schema models do not have CRUD APIs unless explicitly listed above.
