# Meridian Bank – Database Design

## Conventions

- PostgreSQL via Prisma.
- All money fields are integers in cents (`balanceCents`, `amountCents`, `feeCents`). Display formatting happens in the UI.
- Every table has `id` as a stable string primary key and `createdAt`/`updatedAt` timestamps.
- Deletes are avoided for financial records; use statuses instead.
- Enum values are uppercase strings shared with TypeScript.

## Entity relationship overview

```text
User 1───* Account
User 1───* Session/Account (NextAuth)
User 1───* Notification
Account 1───* Transaction (from)
Account 0───* Transaction (to)
Transaction 1───* LedgerEntry
Account 1───* MoneyRequest
User 1───* Loan
Loan 1───* RepaymentScheduleItem
Loan 1───* LoanNote
Loan 1───* Repayment (Transaction)
Transaction 0───* Flag
BankSettings 1───* AuditLog
```

## Core tables

### `User`
`id`, `name`, `email` unique, `phone`, `nationalIdHash`, `passwordHash`, `pinHash`, `role` (`CUSTOMER|STAFF|ADMIN`), `status` (`ACTIVE|INACTIVE|BLOCKED`), `verificationStatus` (`PENDING|VERIFIED`), `failedLoginAttempts`, `lockedUntil`, `mustChangePin`, timestamps.

### `Account`
`id`, `number` unique 12-digit string, `customerId`, `type` (`SAVINGS|CURRENT|BUSINESS`), `status` (`ACTIVE|FROZEN|INACTIVE`), `balanceCents`, `dailyLimitCents`, `perTransferLimitCents`, `minimumBalanceCents`, `openedAt`, timestamps.

Indexes: `(customerId, status)`, `(number)`, `(type)`.

### `Transaction`
`id`, `reference` unique, `type` (`DEPOSIT|WITHDRAWAL|FUND_TRANSFER|LOAN_DISBURSEMENT|LOAN_REPAYMENT`), `status` (`PENDING|COMPLETED|FAILED|REVERSED`), `amountCents`, `feeCents`, `description`, `fromAccountId?`, `toAccountId?`, `initiatedByUserId`, `idempotencyKey` unique nullable, `failureReason?`, `reversedAt?`, timestamps.

Indexes: `(fromAccountId, createdAt)`, `(toAccountId, createdAt)`, `(status, createdAt)`, `(type, createdAt)`, `(reference)`.

### `LedgerEntry`
`id`, `transactionId`, `accountId`, `direction` (`DEBIT|CREDIT`), `amountCents`, `balanceAfterCents`, `createdAt`. Each completed transaction has balanced debit/credit entries.

### `MoneyRequest`
`id`, `reference` unique (`REQ-####`), `type` (`DEPOSIT|WITHDRAWAL`), `status` (`PENDING|APPROVED|REJECTED`), `customerId`, `accountId`, `amountCents`, `requestDate`, `description?`, `decidedByUserId?`, `decisionReason?`, `decidedAt?`, timestamps.

### `Loan`
`id`, `customerId`, `accountId`, `type`, `status` (`PENDING|UNDER_REVIEW|APPROVED|REJECTED|ACTIVE|COMPLETED`), `requestedAmountCents`, `approvedAmountCents?`, `months`, `interestRateBps`, `monthlyIncomeCents`, `employmentStatus`, `description`, `rejectionReason?`, `decidedByUserId?`, `decidedAt?`, `disbursementTransactionId?`, timestamps.

### `RepaymentScheduleItem`
`id`, `loanId`, `sequence`, `dueDate`, `amountCents`, `principalCents`, `interestCents`, `balanceAfterCents`, `status` (`SCHEDULED|UPCOMING|PAID|OVERDUE`), `transactionId?`, `paidAt?`.

Unique: `(loanId, sequence)`.

### `LoanNote`
`id`, `loanId`, `authorId`, `body`, `createdAt`. Internal notes are never returned to customers.

### `Flag`
`id`, `transactionId`, `reason` (`LARGE_TRANSACTION|RAPID_TRANSFERS|NEW_RECIPIENT|FAILED_PIN|OTHER`), `note?`, `flaggedByUserId?`, `source` (`STAFF|AUTOMATIC`), `status` (`OPEN|CLEARED`), timestamps.

### `Notification`
`id`, `userId`, `type`, `title`, `body`, `relatedTransactionId?`, `relatedLoanId?`, `readAt?`, `createdAt`.

### `BankSettings`
Single row with `dailyTransferLimitCents`, `maximumSingleTransactionCents`, `minimumBalanceCents`, `transferFeeCents`, `staffApprovalLimitCents`, `requirePin`, `requireTwoFactor`, `sessionTimeoutMinutes`, `failedLoginLockCount`, `rulesJson`, timestamps.

### `AuditLog`
`id`, `actorId`, `action`, `entityType`, `entityId`, `beforeJson?`, `afterJson?`, `ipAddress?`, `createdAt`.

Indexes: `(actorId, createdAt)`, `(entityType, entityId)`.

### NextAuth tables
`Account`, `Session`, `VerificationToken` following the standard Prisma NextAuth adapter model. OAuth is not enabled, but the tables are included for adapter compatibility.

## Money movement rules

- A transfer runs inside `prisma.$transaction` with `SELECT ... FOR UPDATE` on both accounts via raw SQL or Prisma `$queryRaw`.
- Validate source ownership, source/target status, amount > 0, PIN, min balance, per-transfer limit, daily sent total, fee and idempotency key before writing.
- Debit source and credit target with ledger entries sharing one transaction reference family; customer-facing records exist for both sides.
- If any check fails, throw inside the transaction so no balance changes are committed.
- Deposit/withdrawal approval, loan disbursement, repayment and reversal use the same transactional service pattern.
- Reversal keeps the original record, sets status `REVERSED`, creates compensating ledger entries and writes an audit log.

## State machines

Money request: `PENDING → APPROVED | REJECTED`.  
Loan: `PENDING → UNDER_REVIEW → APPROVED | REJECTED`; `APPROVED → ACTIVE → COMPLETED`.  
Transaction: `PENDING → COMPLETED | FAILED`; `COMPLETED → REVERSED`.  
Customer: `ACTIVE | INACTIVE | BLOCKED`, with staff verification independent of status.  
Account: `ACTIVE | FROZEN | INACTIVE`.

## Seed data

Seed the three demo users from `infrastructure_tech_stack.md`, their accounts, consistent transaction history, one active loan with schedule/repayments, pending requests, staff/admin review samples, settings and notifications. Demo balances should match the UX examples where possible, but all analytics are computed from seeded records rather than hardcoded values.
