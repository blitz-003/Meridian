# Meridian Bank – API Contract

This document defines the HTTP boundary between the Next.js frontend and the backend services. All routes are under `/api`. The backend must own authorization, validation, balance checks and financial state transitions; the frontend only uses these APIs for display and fast feedback.

## Conventions

- Format: JSON UTF-8. Money amounts are integer minor units (cents) in request/response payloads.
- IDs: opaque strings. Account numbers are 12-digit display strings. Transaction IDs use `TXN-<number>`.
- Time: ISO 8601 UTC strings.
- Pagination: `page` (1-based) and `pageSize` (default 10, max 100). Responses include `{ items, total, page, pageSize, totalPages }`.
- Errors: `{ error: { code, message, details?, fieldErrors? } }` with an appropriate HTTP status.
- Idempotency: mutating money endpoints require an `Idempotency-Key` header. Replaying the same key returns the original result.
- Authorization: session cookie from NextAuth. Every request is checked server-side against the role and ownership rules in this document, except endpoints explicitly marked public.
- FastAPI rewrite boundary: route handlers are thin adapters over service functions. Service inputs/outputs match the DTOs below and contain no Next.js-specific code.

## Roles and permissions

| Action | Customer | Bank staff | Admin |
|---|---|---|---|
| Read own accounts/transactions/loans/requests | Yes | No | No |
| Read all customers/transactions | No | Yes | Yes |
| Register/verify other customers, create accounts | No | Yes | Yes |
| Review/flag transactions | No | Yes | Yes |
| Approve deposits/withdrawals up to staff limit | No | Yes | Yes |
| Approve deposits/withdrawals above staff limit | No | No | Yes |
| Add loan notes, forward applications | No | Yes | Yes |
| Approve/reject loans | No | No | Yes |
| Block/deactivate customers, freeze accounts, set limits | No | No | Yes |
| Change bank-wide settings | No | No | Yes |
| Approve own request/application | No | No | No |

## Auth endpoints

NextAuth owns `GET|POST /api/auth/[...nextauth]`. Additional endpoints:

### `GET /api/auth/me`
Returns the current session user.

```json
{
  "id": "usr_amina",
  "name": "Amina Rahman",
  "email": "amina@demo.meridian.bank",
  "role": "CUSTOMER",
  "status": "ACTIVE",
  "mustChangePin": false
}
```

### `POST /api/auth/pin/verify`
Verifies the signed-in user's transaction PIN.

Request: `{ "pin": "1234" }`  
Response: `{ "valid": true }`

### `POST /api/auth/pin/change`
Request: `{ "currentPin": "1234", "newPin": "5678" }`  
Response: `{ "changed": true }`

Five failed login attempts lock the account for five minutes. Five failed PIN attempts create a flag and temporarily block transfers.

### `POST /api/auth/register`

Public self-registration. No session, role guard or staff approval is required. Email is stored in lowercase, the password and a temporary PIN are bcrypt hashed, and one `SAVINGS` account is opened in the same database transaction. The username is stored as the user's display name. Phone and national ID are left empty. The new user is `CUSTOMER` / `ACTIVE` / `PENDING` with `mustChangePin: true`; pending verification does not block NextAuth sign-in. A `CUSTOMER_SELF_REGISTERED` audit entry is written with the id of the seeded system user (`system@meridian.internal`).

Request:

```json
{
  "email": "Jane@Example.com",
  "username": "janedoe",
  "password": "StrongPass123",
  "confirmPassword": "StrongPass123"
}
```

Username is required and cannot be empty. Password requires at least 8 characters and both password fields must match. The temporary PIN is `1234`; the user is asked to change it after sign-in. Account limits come from `BankSettings`, falling back to 1000000/500000/10000 cents.

Response `201`:

```json
{
  "customer": {
    "id": "usr_new",
    "name": "janedoe",
    "email": "jane@example.com",
    "role": "CUSTOMER",
    "status": "ACTIVE",
    "verificationStatus": "PENDING",
    "mustChangePin": true
  },
  "account": {
    "id": "acc_new",
    "number": "100244719083",
    "type": "SAVINGS",
    "status": "ACTIVE",
    "balanceCents": 0,
    "availableCents": 0,
    "customerId": "usr_new",
    "customerName": "janedoe",
    "dailyLimitCents": 1000000,
    "perTransferLimitCents": 500000,
    "minimumBalanceCents": 10000
  }
}
```

No hashes, passwords or PINs are returned. Errors: `400 VALIDATION_ERROR` with field errors keyed by request field (including `confirmPassword`); `409 EMAIL_EXISTS` for an existing email or a unique-email race; `409 CONFLICT` for other unique constraints; `500 REGISTRATION_UNAVAILABLE` if the seeded system actor is missing. The client signs in with `signIn('credentials', { redirect: false, email, password, role: 'CUSTOMER' })` after a successful response.

## Two-factor step-up endpoints

Sensitive actions (settings updates, PIN changes, reversals, loan decisions, account freeze/limit changes) and transfers above `twoFactorTransferThresholdCents` require email-based verification. The action and payload used when requesting a challenge must be repeated when verifying or submitting the protected request.

### `POST /api/two-factor/challenge`
Authenticated. Request: `{ "action": "TRANSFER", "payload": { "amountCents": 15000000 } }`. Returns `{ "required": true, "challengeId": "...", "previewCode"?: "123456" }`, or `{ "required": false }` when the action does not need step-up. `previewCode` is only present when SMTP is not configured and the environment is not production. Codes expire after 5 minutes and allow 5 attempts.

### `POST /api/two-factor/verify`
Authenticated. Request: `{ "challengeId": "...", "code": "123456", "action": "TRANSFER", "payload": { "amountCents": 15000000 } }`. Response: `{ "verified": true }`. Errors: `400 INVALID_CHALLENGE | CHALLENGE_EXPIRED | CHALLENGE_USED`, `401 INVALID_CODE | TOO_MANY_ATTEMPTS`.

Protected mutations accept an optional `twoFactor: { "challengeId": "...", "code": "123456" }` field: `POST /api/auth/pin/change` (payload `{}`), `POST /api/transfers` (payload `{ "amountCents" }`), `PATCH /api/loans/:id/decision` (payload `{ "loanId", "decision" }`), `PATCH /api/accounts/:id/limits` (payload `{ "accountId", "dailyLimitCents", "perTransferLimitCents", "frozen" }`), `POST /api/transactions/:id/reverse` (payload `{ "transactionId" }`) and `PATCH /api/settings` (payload = request body without `twoFactor`). Missing or invalid verification returns `401 TWO_FACTOR_REQUIRED`.

## Account endpoints

### `GET /api/accounts`
Returns accounts visible to the caller. Customers receive only their own accounts; staff/admin receive accounts for customer management.

```json
{
  "items": [
    {
      "id": "acc_savings_amina",
      "number": "100244719083",
      "type": "SAVINGS",
      "status": "ACTIVE",
      "balanceCents": 2486050,
      "availableCents": 2476050,
      "customerId": "usr_amina",
      "customerName": "Amina Rahman",
      "dailyLimitCents": 1000000,
      "perTransferLimitCents": 500000,
      "minimumBalanceCents": 10000
    }
  ]
}
```

### `GET /api/accounts/:id/overview`
Customer-only unless staff/admin has management context. Returns balances, six-month deposits/withdrawals, distribution and five recent transactions used by the Overview page.

### `POST /api/accounts`
Staff/admin. Request: `{ "customerId", "type", "note?", "openingBalanceCents": 0 }`. Response: account DTO plus generated temporary PIN only when a new customer is registered.

### `PATCH /api/accounts/:id/limits`
Admin only. Request: `{ "dailyLimitCents", "perTransferLimitCents", "frozen": boolean }`. Response: account DTO.

## Transaction endpoints

### `GET /api/transactions`
Query: `accountId?`, `search?`, `type?`, `status?`, `from?`, `to?`, `direction?`, `page`, `pageSize`. Customers are always filtered to their own accounts.

Transaction DTO:

```json
{
  "id": "TXN-48091",
  "reference": "MRD-20261122-48091",
  "type": "FUND_TRANSFER",
  "status": "COMPLETED",
  "amountCents": 25000,
  "feeCents": 0,
  "description": "Transfer to Rahim Traders",
  "createdAt": "2026-11-22T14:32:00.000Z",
  "fromAccountId": "acc_savings_amina",
  "fromAccountNumber": "100244719083",
  "toAccountId": "acc_rahim_business",
  "toAccountNumber": "100277810042",
  "direction": "OUT",
  "failureReason": null,
  "reversedAt": null
}
```

### `GET /api/transactions/:id`
Returns one transaction if the caller owns it or has staff/admin permission. Includes ledger entries.

### `POST /api/transfers`
Customer only. Atomic: debit sender, credit receiver, create both transaction records and ledger entries in one DB transaction.

Request:

```json
{
  "fromAccountId": "acc_savings_amina",
  "mode": "OWN_ACCOUNT",
  "toAccountId": "acc_current_amina",
  "recipientAccountNumber": null,
  "amountCents": 25000,
   "description": "Monthly savings",
   "pin": "1234",
   "twoFactor": { "challengeId": "...", "code": "123456" }
}
```

`twoFactor` is optional and only required for transfers above the configured threshold.

Response: `{ "transaction": TransactionDTO, "receiverTransaction": TransactionDTO, "balances": { "from": 2461050, "to": 337000 } }`. Validation errors include: recipient not found, same account, insufficient balance, min balance, per-transfer limit, daily limit, frozen/inactive account, invalid PIN.

### `POST /api/transactions/:id/receipt`
Returns PDF bytes for completed/reversed transactions. Pending and failed transactions have no receipt.

### `GET /api/statements/export`
Query: `accountId?`, `period`, `from?`, `to?`, `format=csv|pdf`. Streams a file. Customers can export only their own accounts.

## Money request endpoints

### `GET /api/requests`
Query: `type?`, `status?`, `accountId?`, `search?`, `page`, `pageSize`. Customer sees own requests; staff/admin see all.

### `POST /api/requests`
Customer only. Request: `{ "type": "DEPOSIT|WITHDRAWAL", "accountId", "amountCents", "requestDate", "description?" }`. Response: request DTO with `status: PENDING`. Balance does not change.

### `PATCH /api/requests/:id/decision`
Staff may approve/reject up to `staffApprovalLimitCents`; admin may decide any request. Request: `{ "decision": "APPROVE|REJECT", "reason?" }`. Approval atomically updates the request, account balance and creates a transaction. Server rejects self-approval.

## Loan endpoints

### `GET /api/loans`
Query: `status?`, `type?`, `search?`, `page`, `pageSize`. Customers see only their loans; staff/admin see all.

### `GET /api/loans/:id`
Response includes application fields, staff notes, status, repayment schedule and repayment history.

### `POST /api/loans`
Customer only. Request: `{ "type", "amountCents", "months", "monthlyIncomeCents", "employmentStatus", "description", "payIntoAccountId" }`. Response: loan DTO with `status: PENDING`.

### `POST /api/loans/:id/notes`
Staff/admin. Request: `{ "note" }`.

### `PATCH /api/loans/:id/forward`
Staff only. Request: `{ "verification": { "identity": true, "income": true, "address": true }, "message?" }`. Status becomes `UNDER_REVIEW`.

### `PATCH /api/loans/:id/decision`
Admin only. Request: `{ "decision": "APPROVE|REJECT", "reason?" }`. Approval creates an active loan, repayment schedule and `LOAN_DISBURSEMENT` transaction. Server rejects self-decisions.

### `POST /api/loans/:id/repayments`
Creates a `LOAN_REPAYMENT` transaction and updates the loan balance/schedule.

## Customer management endpoints

### `GET /api/customers`
Query: `search?`, `status?`, `accountType?`, `verification?`, `page`, `pageSize`. Staff/admin only.

### `POST /api/customers`
Staff/admin. Request: `{ "name", "email", "phone", "nationalId", "firstAccountType", "note?" }`. Response includes customer DTO, account DTO and one-time temporary PIN.

### `GET /api/customers/:id`
Returns profile, accounts and recent transactions, role permitting.

### `PATCH /api/customers/:id/status`
Admin only. Request: `{ "status": "ACTIVE|INACTIVE|BLOCKED" }`.

### `PATCH /api/customers/:id/verify`
Staff/admin. Request: `{ "identityDocument", "addressProof", "phoneConfirmed" }`.

## Approval endpoints

### `GET /api/approvals/loans|requests|flagged`
Admin only. Status/type/reason filters and pagination.

### `GET /api/flags/:id`
Admin/staff. Returns transaction, reason, flagger note and customer history.

### `POST /api/flags`
Staff/admin. Request: `{ "transactionId": "...", "reason": "LARGE_TRANSACTION|RAPID_TRANSFERS|NEW_RECIPIENT|FAILED_PIN|OTHER", "note": "..." }`. Creates a `STAFF` flag with an audit entry and admin/staff notifications. Automatic rules (`LARGE_TRANSACTION`, `RAPID_TRANSFERS`, `NEW_RECIPIENT`, `FAILED_PIN`) are evaluated after transfers using the thresholds in bank settings and dedupe against open flags for the same transaction and reason.

### `PATCH /api/flags/:id/clear`
Admin only. Clears the flag without changing the transaction.

### `POST /api/transactions/:id/reverse`
Admin only. Optional body `twoFactor`. Reverses balances with a compensating ledger entry, keeps the original transaction status `REVERSED`, and records an audit entry.

## Analytics endpoints

### `GET /api/analytics/customer`
Customer dashboard data for the selected account and six-month period: stats, spending/deposit bars, distribution, active loan summary, recent transactions.

### `GET /api/analytics/admin`
Query: `period=6m|12m|ytd`. Admin-only totals, charts, distributions, attention counts and recent activity. All values are derived from database records.

### `GET /api/analytics/customer/dashboard`
Customer-only combined dashboard payload for the selected account: accounts, overview stats and six-month analytics in one request.

### `GET /api/stats/customers`
Admin-only customer counts: `total`, `underReview`, `active` and `blocked`.

### `GET /api/stats/staff`
Staff-only queue counts: `pendingTransactions`, `flaggedTransactions`, `pendingLoans` and `unverifiedCustomers`.

### `GET /api/stats/approvals`
Admin-only approval counts: `pendingLoans`, `pendingRequests`, `flagged` and `approvedThisMonth`.

## Settings endpoints

### `GET /api/settings`
Admin-only current bank settings, suspicious rules, security options, monthly `flagCounts` and activity log.

### `PATCH /api/settings`
Admin-only partial update. Validates that per-transaction maximum <= daily limit and minimum balance <= per-transaction maximum. Writes an audit log entry and returns updated settings plus new activity log entries.

## Notifications

Notifications are created as database records by each workflow: money received, transfer completed, deposit approved, withdrawal rejected, loan approved/rejected, account frozen and flag raised. Records carry an optional `eventKey` used to deduplicate repeated workflow events. With SMTP configured, the same events are also delivered by email.

### `GET /api/notifications`
Returns notifications for the signed-in user, newest first.

## Status codes

- `200` success, `201` created, `204` no content where applicable.
- `400` validation failure, `401` unauthenticated, `403` forbidden, `404` not found, `409` invalid state/conflict, `422` business-rule failure, `429` rate limited, `500` unexpected failure.

Business failures use stable codes such as `INSUFFICIENT_BALANCE`, `ACCOUNT_FROZEN`, `INVALID_PIN`, `DAILY_LIMIT_EXCEEDED`, `SELF_APPROVAL_FORBIDDEN`, `STAFF_LIMIT_EXCEEDED`, `IDEMPOTENCY_CONFLICT`, `EMAIL_EXISTS`, `REGISTRATION_UNAVAILABLE`.
