# Meridian

Meridian is a simulated digital banking management system built with Next.js App Router, TypeScript, Redux Toolkit and Prisma. It supports customers, bank staff and admins with realistic banking workflows: accounts, transfers, deposit/withdrawal requests, loans, approvals, flags, limits and analytics. No real payment integration or financial credentials are used.

## Application features

- Public marketing homepage, public self-registration with automatic sign-in, and role-based login with demo credentials.
- Customer overview with account switching, balances, charts, active loan and recent activity.
- Customer transfers between own accounts or to another Meridian customer; deposit and withdrawal requests.
- Customer transaction history with filters, detail drawer, receipt download and statement export.
- Customer loan applications, repayment schedule, history and status tracking.
- Staff review queue for transactions, loans and customer verification/registration.
- Admin overview, customer management, approvals, flagged transactions and bank-wide settings.
- Atomic money movements, audit logs, notifications and server-side authorization.

## User roles and permissions

| Role | Home | Permissions |
|---|---|---|
| Customer | `/customer/overview` | Own accounts, transfers, requests, loans and statements. |
| Bank staff | `/staff/review` | Register/verify customers, review/flag transactions, add loan notes and forward applications. Cannot approve loans, block customers or change settings. |
| Admin | `/admin/overview` | Full management, approvals, reversals, freezes, limits and settings. Cannot approve their own request or loan. |

## Redux Toolkit architecture

Feature modules live under `src/features`: `auth`, `accounts`, `transactions`, `requests`, `loans`, `customers`, `approvals`, `analytics`, `settings`, `notifications` and `ui`. `authSlice` and `uiSlice` hold session/user and global feedback state. Loading and error states come from RTK Query hooks through `useAppSelector`, and feature components dispatch `showToast` for confirmations.

## RTK Query implementation

`src/features/api.ts` defines the base API, tag types and fetch base query. Each feature injects endpoints into the same API slice, with cache tags such as `Account`, `Transaction`, `Loan`, `Approval` and `Settings`. Mutations invalidate the relevant tags so balances, counters and tables refresh after each workflow.

## Authentication strategy

NextAuth credentials authenticate demo users against hashed passwords in PostgreSQL. JWT and session callbacks carry `id`, `role`, `status`, `verificationStatus` and `mustChangePin`. `middleware.ts` protects role routes, while `server/auth/guards.ts` and every API route enforce authorization server-side, except the public `POST /api/auth/register` endpoint. Self-registration accepts only email, username, password and password confirmation; it creates an active customer with pending verification (which does not block login), stores the username as the display name, opens a default `SAVINGS` account, hashes the password and temporary PIN `1234` with bcrypt cost 10, leaves phone/national ID empty, and writes an audit entry under the seeded `system@meridian.internal` user. New users must change their PIN after sign-in. Transaction PINs are verified on the server before transfers.

## Transaction processing logic

Transfers, request approvals, loan disbursements, repayments and reversals run inside Prisma interactive transactions. The transfer service checks ownership, account status, amount, PIN, minimum balance, daily usage, per-transfer limits, fees and idempotency, locks both account rows, then writes balanced debit/credit ledger entries. Failed checks throw before commit, so no partial debit is possible. All amounts are integer cents.

## Database structure

PostgreSQL schema and model design are documented in `database_design.md`. Core tables are `User`, `accounts`, `Transaction`, `LedgerEntry`, `MoneyRequest`, `Loan`, `RepaymentScheduleItem`, `LoanNote`, `Flag`, `Notification`, `BankSettings`, `AuditLog` and NextAuth tables. `prisma/seed.ts` creates consistent demo data used by charts and workflows.

## Security implementation

- Server-side balance, ownership, limit and PIN validation on every financial mutation.
- Role-based API guards in addition to route middleware.
- Atomic database transactions and immutable transaction history.
- Idempotency keys for transfers and duplicate transaction references.
- Hashed passwords/PINs, login lockout and failed-PIN flags.
- Audit logs for admin/staff decisions and settings changes.
- No client-supplied balances are trusted.

## Environment variables

See `.env.example` and `infrastructure_tech_stack.md`. Required variables: `DATABASE_URL` (Supabase transaction pooler on port `6543`), `DIRECT_URL` (Supabase session pooler on port `5432`), `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `NEXT_PUBLIC_APP_URL`. Optional: `LOG_LEVEL`, `RATE_LIMIT_REDIS_URL`. Email delivery uses generic SMTP: set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` and `EMAIL_FROM` to enable it. Supabase anon/service-role keys are not used.

## Email notifications and 2FA step-up

When SMTP is configured, in-app notifications are mirrored by email for money received, completed transfers, approved deposits, rejected withdrawals, loan decisions and suspicious flags. Signed-in dashboards include a notification bell with unread counts and mark-as-read controls, plus a persisted light/dark theme toggle. Codes are never logged; when SMTP is not configured, delivery is skipped and, outside production, the challenge response includes `previewCode` for local development. Sensitive actions (settings changes, PIN change, transaction reversals, loan decisions and account freeze/limit changes) and transfers above `twoFactorTransferThresholdCents` require an emailed 6-digit code: request it via `POST /api/two-factor/challenge` and pass `{ challengeId, code }` as `twoFactor` with the protected request. Codes expire after 5 minutes and allow 5 attempts.

## Local setup

1. Install Node.js 20+.
2. `npm install`
3. Copy `.env.example` to `.env` and set the Supabase `DATABASE_URL` and `DIRECT_URL`.
4. `npx prisma migrate dev --name init`
5. `npm run db:seed` (creates demo data and the inactive system user required by public registration)
6. `npm run dev`
7. Open `http://localhost:3000`.

## Deployment

Deploy the Next.js app to Vercel or Netlify with a managed PostgreSQL database. Set the environment variables above, run Prisma migrations during release, seed demo data once, and use `npm run build` / `npm start` for production.

## Demo credentials

| Role | Email | Password |
|---|---|---|
| Customer | `amina@demo.meridian.bank` | `Demo@1234` |
| Bank staff | `nadia@demo.meridian.bank` | `Demo@1234` |
| Admin | `farid@demo.meridian.bank` | `Demo@1234` |

Transaction PIN for all demo customers: `1234`.

## Verification

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Additional documentation

- `User_requirements.md` – customer requirements
- `UX specification.md` – page-by-page UX behavior
- `design.md` – design system
- `api_contract.md` – HTTP API contract
- `infrastructure_tech_stack.md` – stack, setup and deployment
- `database_design.md` – schema and data integrity design
