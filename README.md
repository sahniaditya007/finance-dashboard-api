# Finance Dashboard API

REST backend for a finance dashboard: **users and roles**, **financial records (CRUD + filters)**, **dashboard aggregations**, and **role-based access control**. Built with **Node.js**, **Express**, **TypeScript**, **Prisma**, and **PostgreSQL**.

## Requirements

- Node.js 20+ recommended
- PostgreSQL 16+ (local install or Docker)

## Quick start

1. **Clone and install**

   ```bash
   npm install
   ```

2. **Environment**

   Copy `.env.example` to `.env` and set:

   - `DATABASE_URL` — PostgreSQL connection string (see `docker-compose.yml` for a matching default)
   - `JWT_SECRET` — at least 16 characters
   - `PORT` — optional, default `3000`

3. **Database**

   Start Postgres (example with Docker):

   ```bash
   docker compose up -d
   ```

   Apply schema and seed demo data:

   ```bash
   npx prisma migrate deploy
   npx prisma db seed
   ```

4. **Run**

   ```bash
   npm run dev
   ```

   Health check: `GET http://localhost:3000/health`

## Seeded users (after `prisma db seed`)

All accounts use password **`Password123!`**:

| Email               | Role    |
| ------------------- | ------- |
| `admin@example.com` | ADMIN   |
| `analyst@example.com` | ANALYST |
| `viewer@example.com`  | VIEWER  |

Sample financial records are inserted once (when the `financial_records` table is empty).

## API overview

Base URL: `http://localhost:{PORT}`

### Auth

- `POST /auth/login` — `{ "email", "password" }` → `{ token, user }`

Send `Authorization: Bearer <token>` on protected routes.

### Users (ADMIN)

- `POST /users` — create user `{ email, password, role }`
- `GET /users` — list users
- `PATCH /users/:id` — update `{ role?, isActive?, password? }` (at least one field)

### Profile (any authenticated role)

- `GET /users/me`

### Financial records

| Method | Path        | Roles        |
| ------ | ----------- | ------------ |
| GET    | `/records`  | ANALYST, ADMIN |
| GET    | `/records/:id` | ANALYST, ADMIN |
| POST   | `/records`  | ADMIN        |
| PATCH  | `/records/:id` | ADMIN     |
| DELETE | `/records/:id` | ADMIN     |

**Query filters (GET list):** `fromDate`, `toDate`, `category`, `type` (`INCOME` \| `EXPENSE`), `limit` (1–100, default 50), `offset`.

### Dashboard

- `GET /dashboard/summary` — VIEWER, ANALYST, ADMIN  
  Optional query: `fromDate`, `toDate`.

Response includes:

- `totalIncome`, `totalExpenses`, `netBalance` (decimal strings)
- `byCategory` — per-category income and expense totals
- `monthlyTrends` / `weeklyTrends` — bucketed sums via PostgreSQL `date_trunc('month' | 'week', …)` (`weeklyTrends` periods use the bucket start date as `YYYY-MM-DD`)
- `recentActivity` — last 10 items; **VIEWER** sees only `category`, `type`, and `date` (no amounts or notes)

## Role matrix (assumptions)

| Capability                         | VIEWER | ANALYST | ADMIN |
| ---------------------------------- | ------ | ------- | ----- |
| Dashboard summary                  | Yes    | Yes     | Yes   |
| List/read records                  | No     | Yes     | Yes   |
| Create/update/delete records       | No     | No      | Yes   |
| User management                    | No     | No      | Yes   |

**Data scope:** All financial records are **global** (not scoped per user). Only **role** restricts access.

**Inactive users:** Cannot log in (`403`). JWT sessions are validated on each request against the database; revoked access is reflected after token refresh (tokens expire in 8 hours).

## Validation and errors

- Request bodies and query strings are validated with **Zod**; failures return **422** with `error.details`.
- Domain errors use JSON: `{ "error": { "code", "message" } }` with appropriate status codes (401, 403, 404, 409, 500).

## Scripts

| Script              | Description                    |
| ------------------- | ------------------------------ |
| `npm run dev`       | Dev server (`tsx watch`)       |
| `npm run build`     | Compile to `dist/`             |
| `npm start`         | Run compiled `dist/server.js`  |
| `npm test`          | Jest + supertest (needs DB + `.env`) |
| `npx prisma migrate dev` | Create/apply migrations (dev) |
| `npx prisma db seed`     | Seed users and sample data    |

## Tests

Integration tests expect a running database and a configured `.env` (same as local dev). After migrate + seed:

```bash
npm test
```

## Tradeoffs

- **PostgreSQL** chosen for relational data and SQL aggregations; SQLite would simplify local setup but was not required by the product brief.
- **JWT** is stateless; no refresh-token rotation (acceptable for an assessment/demo).
- **Monthly trends only** in raw SQL; weekly trends can be added similarly with `date_trunc('week', …)`.

## Project layout

- `src/app.ts` — Express app factory
- `src/routes/` — Route wiring and middleware order
- `src/controllers/` — Thin HTTP handlers
- `src/services/` — Business logic and Prisma access
- `src/middleware/` — Auth, RBAC, validation, errors
- `prisma/` — Schema, migrations, seed
