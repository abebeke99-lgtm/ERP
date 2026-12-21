# Smart ERP

Smart ERP is organized as two applications:

- `frontend/`: React, Vite, React Router, and Tailwind CSS.
- `backend/`: Express API, Prisma ORM, Neon PostgreSQL, JWT authentication, bcrypt password hashing, and RBAC.

The root `npm run dev` command starts the local SQLite demo server on port 3000 and serves the built `frontend/dist` app. It is separate from `backend/`, which runs on port 5000 and reads its PostgreSQL settings from `backend/.env`; the root server does not use `DATABASE_URL` or `JWT_SECRET`.

## Run the local SQLite demo

From the repository root, copy `.env.example` to `.env`, then run:

```powershell
npm install
npm run seed
npm run dev
```

<<<<<<< HEAD
Sign in with username `admin` (or `admin@smarterp.com`) and password `admin1234`. The seed command is idempotent and only updates the legacy local demo admin when migrating it to the new email. Set `ERP_ADMIN_SEED_PASSWORD` before seeding to use a different admin password. These demo credentials are for local development only.
=======
Sign in with username `admin` (or `admin@smarterp.com`) and password `Admin@123`. The seed command is idempotent and only updates the legacy local demo admin when migrating it to the new email. Set `ERP_ADMIN_SEED_PASSWORD` before seeding to use a different admin password. These demo credentials are for local development only.
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4

The existing React public pages and eight role-specific dashboard routes remain in `frontend/`. The backend exposes authentication, task, notification, administrator, and database health APIs. Domain tables are represented in the Prisma schema; business-module APIs not currently present in this project remain future work.

## Requirements

- Node.js 22.5+
- npm
- A Neon PostgreSQL project, database, and application role

## Configure Neon

Use the existing **development** Neon branch and database only. Do not select or connect to a production branch for local setup, migration, seeding, or verification. Confirm the branch and database in the Neon Console before running any database command; a Neon URL alone does not reliably identify whether its endpoint is development or production.

Set `DATABASE_URL` to the pooled connection string and `DIRECT_URL` to a direct connection string with schema migration privileges. Use a least-privilege runtime role for `DATABASE_URL`; do not use the migration/owner role for normal application traffic. Keep both values only in `backend/.env`. Do not send either URL in chat or commit them.

Set `DATABASE_NAME` to the confirmed development database name and `JWT_SECRET` to a private random secret of at least 32 characters. Never put database credentials in frontend configuration, logs, source control, or support messages. `.env` files are ignored by Git.

The checked-in `backend/.env.example` contains placeholders only. It is not a usable connection configuration. The local `backend/.env` must contain the real development Neon URLs and a valid JWT secret before the API can start. Do not overwrite an existing `.env` without first confirming its target environment.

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

`npm run db:migrate` creates or applies Prisma migrations against the direct URL. `npm run seed:roles` safely upserts the eight system roles, provisions their default ERP CRUD/report permissions, and adds the scoped task-management and leave permissions; it does not create, reset, or modify user accounts or revoke manually assigned permissions.

Legacy records are not copied automatically. The former local database configuration was not a verified source for a live migration. If records must be retained, export them from an authorized backup and map them to the relational schema before importing. Do not drop or reset either database.

After migrations and role seeding, `npm run create:admin` creates the default `admin` / `admin@smart-erp.local` account only if neither identifier is already in use. It generates a unique temporary password and stores it in the ignored `backend/data/initial-admin-credentials.txt` file; the script never prints the password or resets an existing account. Sign in and change that password immediately. While the generated password is active, backend authorization limits the account to profile, logout, and password-change operations.

The Prisma seed is create-only: on a dedicated development database, set `NODE_ENV=development`, set `SMART_ERP_ALLOW_DEFAULT_ADMIN_SEED=true`, and provide `SMART_ERP_DEV_ADMIN_PASSWORD` locally before running `npm run db:seed`. It first ensures system roles and their default permissions, then creates `admin` only when that username and its default email are unused, hashes the supplied password with bcrypt, assigns the seeded Administrator role, and requires a password change on first sign-in. Existing accounts are not modified by the seed. To explicitly configure or reset an existing admin account during development, use `npm run configure:dev-admin` with those same environment settings; this invalidates prior sessions and requires a password change. Both commands refuse production mode, and the opt-in must not be set for production. Never use the development default credential or these commands against a production Neon branch.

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

## Password reset email

Password reset links are single-use, expire after 30 minutes, and are emailed only when SMTP delivery is configured. Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM` in `backend/.env`; set `FRONTEND_URL` to the public ERP frontend origin used in reset links. Until the required SMTP values are set, `POST /api/auth/forgot-password` returns HTTP 503 with a configuration message instead of reporting success. The response remains generic for registered and unregistered addresses once mail configuration is present.

## Backend API scope

- `POST /api/auth/register` assigns the seeded Employee role and never accepts a client-selected role.
- `POST /api/auth/login` accepts `identifier` (username or email) and password.
- `POST /api/auth/forgot-password` sends a generic-response reset email when SMTP is configured; `POST /api/auth/reset-password` accepts a valid, unexpired, single-use token and a new password.
- Protected routes include `/api/auth/me`, `/api/auth/logout`, `/api/auth/password`, `/api/tasks`, `/api/notifications`, and `/api/admin`.
- The public `POST /api/contact` endpoint validates and stores contact messages in PostgreSQL. It is rate limited; contact submissions are not acknowledged as successful unless the database write succeeds.
- JWT requests recheck the user's current status, role, permissions, and token version in PostgreSQL. Logout, password resets, and security-sensitive account changes revoke older tokens.
- Task assignment and management are scoped by role and department. Task changes, audit records, task assignment history, and notifications are persisted transactionally.
- The eight seeded system roles are Administrator, Finance/Accounting Officer, Auditor, HR Manager, Store Keeper, Procurement Officer, Sales Officer, and Employee. Administrator endpoints remain restricted by backend RBAC.
- ERP module endpoints authorize database-backed `resource:action` permissions. Seeded roles receive the existing default access map; custom roles can be granted module permissions in Role Management, and their ERP navigation reflects assigned read permissions. After upgrading, run `npm run seed:roles` to provision the default permissions before using ERP APIs.

The schema includes relational administration, HR, finance/accounting, inventory, procurement, sales, task, notification, activity, and audit entities with PostgreSQL foreign keys, unique constraints, indexes, timestamps, and exact decimal fields for monetary values. The front end's public and dashboard pages are retained.

Set `VITE_API_URL` in `frontend/.env` if the API is not at `http://localhost:5000/api`.

The authenticated `/api/erp` API exposes paginated, searchable record handlers for the existing ERP modules. Stock workflows are available under `/api/stock`: draft receipts, issues, transfers, and returns are posted transactionally; signed adjustments apply immediately with an idempotency key; movement history, low-stock alert updates, and warehouse-level valuation are recorded in PostgreSQL. Posting locks the affected inventory items, prevents negative warehouse stock, rejects duplicate document postings, and prevents purchase-order over-receipts. CSV export and print are available from the inventory workflow pages.

Journal entries are balanced before creation and again before posting. Posted journals can be reversed with an inverse posted journal; the original general-ledger rows remain append-only. General ledger, trial balance, balance sheet, income statement, and cash-flow endpoints read posted ledger data. Set `Account.isCashAccount` on cash/bank accounts and `Account.cashFlowCategory` (`operating`, `investing`, or `financing`) on counterpart accounts to classify cash-flow movements; entries without enough classification are reported as unclassified. Stock valuation currently multiplies on-hand stock by the inventory item's current `unitCost`; it is not historical FIFO or weighted-average costing.

Financial periods can be created and listed by users with `financial_periods` permissions, and users with the `close` action can close an open period after all draft journals in its date range have been posted or voided. Period ranges cannot overlap. Journal creation, posting, and reversal are rejected when their transaction date falls within a closed period. Period changes are audited; closing is not reversible through the API.

These workflows require the additive Prisma migrations and the additive role-permission seed to be applied to the intended database. Review the selected database and migration plan before running either command. Rollback should restore the prior application version while leaving the new columns and tables in place; do not drop them or reset the database. Live PostgreSQL migration, data, and API behavior have not been verified unless separately reported. Payroll tax/pension processing remains unimplemented; payroll rules must be configured for the applicable jurisdiction before they can be calculated safely.

CSV, Excel, and PDF summary exports include only aggregate metrics permitted for the requesting role; they do not expose system-wide user or finance totals to every report consumer.

## Incremental TypeScript checks

The frontend TypeScript migration starts with the centralized Axios service; existing JSX pages remain JavaScript while they are migrated incrementally. Run `npm run typecheck` and `npm run build` from `frontend/`.

The backend now has a TypeScript build configuration and a typed server bootstrap. Existing Express routes, controllers, and middleware remain JavaScript and are compiled as-is for the staged build. Run `npm run typecheck` and `npm run build` from `backend/`; the existing `npm start` development/runtime entrypoint remains unchanged while the rest of the backend is migrated.
<<<<<<< HEAD

## Quick start (all demo accounts use password `admin1234`)

Accounts: admin, finance, auditor, hr, storekeeper, procurement, sales, employee.

```powershell
cd backend
npm install
npm run db:generate
npm run db:migrate
npm run seed:roles
npm run seed:demo
npm run dev
```
Then in another terminal: `cd frontend && npm install && npm run dev`, open http://localhost:5173 and sign in as `admin` / `admin1234`.
=======
>>>>>>> ce4180a16aeaff68c4fcd6825c3fe3cb546d1de4
