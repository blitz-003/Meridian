# Meridian Bank – Infrastructure and Tech Stack

## Core stack

| Layer | Choice | Reason |
|---|---|---|
| Framework | Next.js App Router | Required by the customer; frontend and backend in one deployable app. |
| Language | TypeScript | Shared DTOs, enums and domain types across UI and API route handlers. |
| Styling | Tailwind CSS | Design tokens from `design.md` implemented as CSS variables and utility classes. |
| State | Redux Toolkit | Required; feature slices for auth, accounts, transactions, loans, settings and UI. |
| API data | RTK Query | Caching, invalidation, polling and synchronization for all `/api` calls. |
| Charts | Recharts | Required chart library; all charts consume API data. |
| Auth | NextAuth credentials | Demo email/password roles with server-enforced RBAC. |
| Database | PostgreSQL | Relational integrity and transactional money operations. |
| ORM | Prisma | Typed schema, migrations and interactive transactions. |
| Validation | Zod | Shared request/response validation and form error messages. |
| Testing | Vitest + React Testing Library + Playwright | Unit, component and end-to-end coverage. |
| Linting | ESLint + Prettier | Consistent code quality. |

## Architecture

```text
app/
  (marketing)/page.tsx
  (auth)/login/page.tsx
  (customer)/customer/...
  (staff)/staff/...
  (admin)/admin/...
  api/...
components/
  ui/                 reusable design-system primitives
  layout/             sidebar, glass navbar, mobile menu, page shell
  features/           page-specific composed components
src/
  app/                Redux store + typed hooks
  features/           slices + RTK Query endpoint injections
  lib/                money, dates, formatters, validators
server/
  auth/               NextAuth config and session helpers
  api/                response/error helpers
  domain/             framework-agnostic banking services
  data/               Prisma client and repository helpers
prisma/
  schema.prisma
  migrations/
  seed.ts
docs/
  prototype HTML files kept for visual reference
```

Route handlers only parse input, call `requireRole`/`requireOwnership`, invoke a domain service and serialize the DTO. Domain services accept plain objects and return plain objects, so they can be reused by a future FastAPI backend with minimal changes.

## FastAPI rewrite boundary

- Keep API paths and JSON field names stable.
- Keep all money as integer cents in JSON.
- Keep business rules in `server/domain/*`, independent of Next.js request objects.
- Store hashed passwords and PINs with Argon2id/bcrypt-compatible hashes.
- Use PostgreSQL transactions for every balance-changing operation.
- Replace NextAuth with a FastAPI session/JWT layer implementing the same `/api/auth/me` DTO.

## Environment variables

```dotenv
DATABASE_URL="postgresql://postgres.[PROJECT_REF]:[DB_PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true&schema=public"
DIRECT_URL="postgresql://postgres.[PROJECT_REF]:[URL_ENCODED_DB_PASSWORD]@[POOLER_HOST]:5432/postgres?schema=public"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="replace-with-a-long-random-secret"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
SEED_DEMO_DATA="true"
```

Optional for deployed environments:

```dotenv
LOG_LEVEL="info"
RATE_LIMIT_REDIS_URL="redis://..."
```

`DATABASE_URL` uses the Supabase transaction pooler on port `6543` for app runtime. `DIRECT_URL` uses the Supabase session pooler on port `5432` for Prisma migrations; do not use the transaction pooler for migrations. URL-encode the database password. Do not use Supabase anon or service-role keys; this app uses Supabase only as PostgreSQL.

No real banking credentials, card data or payment gateway keys are used.

## Local setup

1. Install Node.js 20+.
2. `npm install`
3. Create `.env` from the variables above with Supabase connection strings.
4. `npx prisma migrate dev`
5. `npm run db:seed`
6. `npm run dev`
7. Open `http://localhost:3000`.

Demo accounts:

| Role | Email | Password |
|---|---|---|
| Customer | `amina@demo.meridian.bank` | `Demo@1234` |
| Bank staff | `nadia@demo.meridian.bank` | `Demo@1234` |
| Admin | `farid@demo.meridian.bank` | `Demo@1234` |

Demo transaction PIN: `1234`.

## Deployed setup

- Deploy the Next.js app to Vercel or Netlify with a managed PostgreSQL database (Neon, Supabase or Railway).
- Run Prisma migrations during the release step.
- Seed demo data once after the first production migration.
- Set `NEXTAUTH_URL` and `NEXTAUTH_SECRET` in the hosting provider.
- Use secure, HTTP-only, same-site session cookies.
- Do not expose `DATABASE_URL` to the browser; only `NEXT_PUBLIC_*` variables are client-safe.

## Scripts

```json
{
  "dev": "next dev",
  "build": "next build",
  "start": "next start",
  "lint": "next lint",
  "typecheck": "tsc --noEmit",
  "test": "vitest run",
  "test:e2e": "playwright test",
  "db:migrate": "prisma migrate dev",
  "db:seed": "tsx prisma/seed.ts",
  "db:studio": "prisma studio"
}
```

## Security and operations

- Server-side validation for every mutation; frontend validation is UX only.
- Authorization checks at both middleware/page level and API level.
- Rate-limit login, PIN and money-request endpoints.
- Audit all admin/staff actions with actor, timestamp, before/after values and IP where available.
- Log business failures without logging secrets, PINs or raw national IDs.
- Use integer cents everywhere; never use floating point for balances.
- Use DB transactions with row locking for transfers, approvals, reversals and repayments.
- Keep immutable transaction history; reversals create compensating entries and status changes, not deletions.
