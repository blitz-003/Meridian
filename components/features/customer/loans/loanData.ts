import type { LoanDTO, RepaymentScheduleItemDTO } from '@/src/lib/types';

export type LoanTab = 'all' | 'Active' | 'Pending' | 'Closed';

export type LoanWithExtras = LoanDTO & {
  interestRateBps?: number;
  disbursementTransactionId?: string | null;
  disbursementReference?: string | null;
  disbursementAt?: string | null;
  schedule: RepaymentScheduleItemDTO[];
};

const loanTypes = [
  { value: 'Personal loan', label: 'Personal loan', rateBps: 1100 },
  { value: 'Home loan', label: 'Home loan', rateBps: 850 },
  { value: 'Auto loan', label: 'Auto loan', rateBps: 950 },
  { value: 'Education loan', label: 'Education loan', rateBps: 700 },
  { value: 'Business loan', label: 'Business loan', rateBps: 1200 }
];

export const LOAN_TABS: Array<{ value: LoanTab; label: string }> = [
  { value: 'all', label: 'All loans' },
  { value: 'Active', label: 'Active' },
  { value: 'Pending', label: 'Pending' },
  { value: 'Closed', label: 'Closed' }
];

export const LOAN_TYPE_OPTIONS = loanTypes.map(({ value, label, rateBps }) => ({
  value,
  label: `${label} · ${rateBps / 100}%`
}));

export const LOAN_TYPE_FILTER_OPTIONS = [
  { value: 'all', label: 'All loan types' },
  ...loanTypes.map(({ value, label }) => ({ value, label }))
];

export const APPLICATION_DATE_OPTIONS = [
  { value: 'all', label: 'Any application date' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
  { value: '365', label: 'Last 12 months' }
];

export const LOAN_DURATION_OPTIONS = [12, 24, 36, 48, 60].map((months) => ({
  value: String(months),
  label: `${months} months`
}));

function typeKey(value: string) {
  return value.trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
}

export function loanTypeLabel(type: string) {
  const key = typeKey(type);
  return loanTypes.find((item) => typeKey(item.value) === key || typeKey(item.label) === key)?.label ?? type.trim();
}

export function loanRateBps(type: string) {
  const key = typeKey(type);
  return loanTypes.find((item) => typeKey(item.value) === key || typeKey(item.label) === key)?.rateBps ?? 670;
}

export function loanInterestBps(loan: LoanWithExtras) {
  return Number(loan.interestRateBps) || loanRateBps(loan.type);
}

export function rateLabel(bps: number) {
  const percent = bps / 100;
  return `${Number.isInteger(percent) ? percent.toFixed(0) : percent.toFixed(1)}% a year`;
}

export function amortizedPaymentCents(principalCents: number, interestRateBps: number, months: number) {
  if (months <= 0) return 0;
  const monthlyRate = interestRateBps / 120000;
  if (monthlyRate === 0) return Math.ceil(principalCents / months);
  const payment = (principalCents * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -months));
  return Number.isFinite(payment) ? Math.ceil(payment) : Math.ceil(principalCents / months);
}

export function loanMonthlyPaymentCents(loan: LoanWithExtras) {
  const principal = loan.approvedAmountCents ?? loan.requestedAmountCents;
  return Number(loan.monthlyPaymentCents) || amortizedPaymentCents(principal, loanInterestBps(loan), loan.months);
}

export function isActiveLoan(loan: LoanWithExtras) {
  return loan.status === 'ACTIVE' || loan.status === 'APPROVED';
}

export function isPendingLoan(loan: LoanWithExtras) {
  return loan.status === 'PENDING' || loan.status === 'UNDER_REVIEW';
}

export function isClosedLoan(loan: LoanWithExtras) {
  return loan.status === 'COMPLETED' || loan.status === 'REJECTED';
}

export function loanMatchesTab(loan: LoanWithExtras, tab: LoanTab) {
  if (tab === 'all') return true;
  if (tab === 'Active') return isActiveLoan(loan);
  if (tab === 'Pending') return isPendingLoan(loan);
  return isClosedLoan(loan);
}

export function loanStatusLabel(status: string) {
  if (status === 'COMPLETED') return 'Closed';
  if (status === 'UNDER_REVIEW') return 'Under review';
  return status.charAt(0) + status.slice(1).toLowerCase();
}

export function loanStatusTone(status: string) {
  if (status === 'COMPLETED') return 'neutral';
  if (status === 'REJECTED') return 'danger';
  if (status === 'PENDING' || status === 'UNDER_REVIEW') return 'pending';
  return 'success';
}

export function loanTitle(loan: LoanWithExtras) {
  return loan.description.trim() || loanTypeLabel(loan.type);
}

export function loanRemainingCents(loan: LoanWithExtras) {
  if (loan.status === 'COMPLETED') return 0;
  if (isActiveLoan(loan)) return Math.max(0, Number(loan.remainingCents));
  return null;
}

export function filterLoans(
  loans: LoanWithExtras[],
  options: { tab: LoanTab; search: string; type: string; applicationDate: string }
) {
  const query = options.search.trim().toLowerCase();
  const days = Number(options.applicationDate);
  const cutoff = Number.isFinite(days) && days > 0 ? Date.now() - days * 86_400_000 : null;
  return loans.filter((loan) => {
    if (!loanMatchesTab(loan, options.tab)) return false;
    if (options.type !== 'all' && typeKey(loan.type) !== typeKey(options.type)) return false;
    if (query && !loan.id.toLowerCase().includes(query) && !typeKey(loan.type).includes(query) && !typeKey(loanTypeLabel(loan.type)).includes(query)) return false;
    if (cutoff !== null && new Date(loan.createdAt).getTime() < cutoff) return false;
    return true;
  });
}
