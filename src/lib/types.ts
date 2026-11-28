export type Role = 'CUSTOMER' | 'STAFF' | 'ADMIN';
export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'BLOCKED';
export type VerificationStatus = 'PENDING' | 'VERIFIED';
export type AccountType = 'SAVINGS' | 'CURRENT' | 'BUSINESS';
export type AccountStatus = 'ACTIVE' | 'FROZEN' | 'INACTIVE';
export type TransactionType =
  | 'DEPOSIT'
  | 'WITHDRAWAL'
  | 'FUND_TRANSFER'
  | 'LOAN_DISBURSEMENT'
  | 'LOAN_REPAYMENT';
export type TransactionStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REVERSED';
export type MoneyRequestType = 'DEPOSIT' | 'WITHDRAWAL';
export type MoneyRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type LoanStatus =
  | 'PENDING'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'ACTIVE'
  | 'COMPLETED';
export type FlagReason =
  | 'LARGE_TRANSACTION'
  | 'RAPID_TRANSFERS'
  | 'NEW_RECIPIENT'
  | 'FAILED_PIN'
  | 'OTHER';
export type Direction = 'IN' | 'OUT';

export interface UserDTO {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: UserStatus;
  verificationStatus: VerificationStatus;
  mustChangePin: boolean;
}

export interface AccountDTO {
  id: string;
  number: string;
  type: AccountType;
  status: AccountStatus;
  balanceCents: number;
  availableCents: number;
  customerId: string;
  customerName: string;
  dailyLimitCents: number;
  perTransferLimitCents: number;
  minimumBalanceCents: number;
}

export interface TransactionDTO {
  id: string;
  reference: string;
  type: TransactionType;
  status: TransactionStatus;
  amountCents: number;
  feeCents: number;
  description: string;
  createdAt: string;
  fromAccountId: string | null;
  fromAccountNumber: string | null;
  toAccountId: string | null;
  toAccountNumber: string | null;
  direction: Direction;
  failureReason: string | null;
  reversedAt: string | null;
  customerName?: string;
}

export interface MoneyRequestDTO {
  id: string;
  reference: string;
  type: MoneyRequestType;
  status: MoneyRequestStatus;
  customerId: string;
  customerName: string;
  accountId: string;
  accountNumber: string;
  accountType: AccountType;
  amountCents: number;
  requestDate: string;
  description: string | null;
  decidedByUserId: string | null;
  decisionReason: string | null;
  createdAt: string;
}

export interface RepaymentScheduleItemDTO {
  id: string;
  sequence: number;
  dueDate: string;
  amountCents: number;
  balanceAfterCents: number;
  status: 'SCHEDULED' | 'UPCOMING' | 'PAID' | 'OVERDUE';
  transactionId: string | null;
}

export interface LoanNoteDTO {
  id: string;
  authorName: string;
  body: string;
  createdAt: string;
}

export interface LoanDTO {
  id: string;
  customerId: string;
  customerName: string;
  accountId: string;
  accountNumber: string;
  type: string;
  status: LoanStatus;
  requestedAmountCents: number;
  approvedAmountCents: number | null;
  months: number;
  monthlyIncomeCents: number;
  employmentStatus: string;
  description: string;
  rejectionReason: string | null;
  createdAt: string;
  decidedAt: string | null;
  decidedByUserId: string | null;
  remainingCents: number;
  totalPaidCents: number;
  monthlyPaymentCents: number;
  nextPaymentDate: string | null;
  schedule: RepaymentScheduleItemDTO[];
  notes: LoanNoteDTO[];
  repayments: TransactionDTO[];
}

export interface CustomerDTO {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: UserStatus;
  verificationStatus: VerificationStatus;
  registeredAt: string;
  accounts: AccountDTO[];
  recentTransactions: TransactionDTO[];
  dailyLimitCents: number;
}

export interface FlagDTO {
  id: string;
  transactionId: string;
  transaction: TransactionDTO;
  reason: FlagReason;
  note: string | null;
  flaggedBy: string | null;
  source: 'STAFF' | 'AUTOMATIC';
  status: 'OPEN' | 'CLEARED';
  createdAt: string;
}

export interface NotificationDTO {
  id: string;
  type: string;
  title: string;
  body: string;
  createdAt: string;
  readAt: string | null;
  eventKey?: string | null;
}

export interface AuditLogDTO {
  id: string;
  actor: string;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
}

export type TwoFactorAction =
  | 'SETTINGS_UPDATE'
  | 'PIN_CHANGE'
  | 'TRANSACTION_REVERSAL'
  | 'LOAN_DECISION'
  | 'ACCOUNT_FREEZE'
  | 'ACCOUNT_LIMITS'
  | 'TRANSFER';

export interface TwoFactorFieldDTO {
  challengeId: string;
  code: string;
}

export interface TwoFactorChallengeRequestDTO {
  action: TwoFactorAction | string;
  payload?: unknown;
}

export interface TwoFactorChallengeResponseDTO {
  required: boolean;
  challengeId?: string;
  previewCode?: string;
}

export interface TwoFactorVerifyRequestDTO extends TwoFactorFieldDTO {
  action: TwoFactorAction | string;
  payload?: unknown;
}

export interface FlagCounts {
  total: number;
  monthStart: string;
  byReason: Record<FlagReason, number>;
}

export interface BankSettingsDTO {
  dailyTransferLimitCents: number;
  maximumSingleTransactionCents: number;
  minimumBalanceCents: number;
  transferFeeCents: number;
  staffApprovalLimitCents: number;
  requirePin: boolean;
  requireTwoFactor: boolean;
  sessionTimeoutMinutes: number;
  failedLoginLockCount: number;
  twoFactorTransferThresholdCents: number;
  flagCounts?: FlagCounts;
  rules: Array<{
    key: 'LARGE_TRANSACTION' | 'RAPID_TRANSFERS' | 'NEW_RECIPIENT' | 'FAILED_PIN';
    enabled: boolean;
    threshold: number;
  }>;
  lastChangedBy: string;
  lastChangedAt: string;
  activityLog: AuditLogDTO[];
}

export interface MonthPoint {
  month: string;
  value: number;
}

export interface DistributionItem {
  label: string;
  valueCents: number;
  share: number;
  color: string;
}

export interface AccountOverviewDTO {
  account: AccountDTO;
  totalBalanceCents: number;
  depositsCents: number;
  withdrawalsCents: number;
  monthlySpending: MonthPoint[];
  monthlyDeposits: MonthPoint[];
  distribution: DistributionItem[];
  recentTransactions: TransactionDTO[];
  activeLoan: LoanDTO | null;
}

export interface CustomerAnalyticsDTO extends AccountOverviewDTO {
  accounts: AccountDTO[];
}

export interface AdminAnalyticsDTO {
  period: string;
  stats: Array<{ label: string; value: string; caption: string; href?: string }>;
  monthlyVolume: MonthPoint[];
  accountDistribution: DistributionItem[];
  depositsVsWithdrawals: Array<{ month: string; deposits: number; withdrawals: number }>;
  loanApprovalStats: Array<{ label: string; count: number; share: number; color: string }>;
  monthlyActivity: MonthPoint[];
  needsAttention: Array<{ label: string; count: number; href: string }>;
  recentActivity: AuditLogDTO[];
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
    fieldErrors?: Record<string, string>;
  };
}
