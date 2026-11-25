import type { FlagReason, LoanStatus, MoneyRequestStatus } from '@/src/lib/types';

export type LoanFilters = { search: string; status: string; type: string };
export type RequestFilters = { search: string; type: string; status: string };
export type FlagFilters = { search: string; reason: string; source: string };

export const initialLoanFilters: LoanFilters = { search: '', status: 'OPEN', type: 'ALL' };
export const initialRequestFilters: RequestFilters = { search: '', type: 'ALL', status: 'PENDING' };
export const initialFlagFilters: FlagFilters = { search: '', reason: 'ALL', source: 'ANY' };

export const loanStatusOptions = [
  { value: 'OPEN', label: 'Pending and under review' },
  { value: 'ALL', label: 'All statuses' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'UNDER_REVIEW', label: 'Under review' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'COMPLETED', label: 'Completed' }
];

export const loanTypeOptions = [
  { value: 'ALL', label: 'All types' },
  { value: 'PERSONAL', label: 'Personal' },
  { value: 'BUSINESS', label: 'Business' },
  { value: 'EDUCATION', label: 'Education' },
  { value: 'HOME_IMPROVEMENT', label: 'Home improvement' }
];

export const requestTypeOptions = [
  { value: 'ALL', label: 'All types' },
  { value: 'DEPOSIT', label: 'Deposit' },
  { value: 'WITHDRAWAL', label: 'Withdrawal' }
];

export const requestStatusOptions = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'ALL', label: 'All statuses' }
];

export const flagReasonOptions = [
  { value: 'ALL', label: 'All reasons' },
  { value: 'LARGE_TRANSACTION', label: 'Unusually large amount' },
  { value: 'RAPID_TRANSFERS', label: 'Repeated payments' },
  { value: 'NEW_RECIPIENT', label: 'Unfamiliar recipient' },
  { value: 'FAILED_PIN', label: 'Failed PIN attempts' },
  { value: 'OTHER', label: 'Other' }
];

export const flagSourceOptions = [
  { value: 'ANY', label: 'Anyone' },
  { value: 'STAFF', label: 'Staff' },
  { value: 'AUTOMATIC', label: 'Automatic rule' }
];

export const flagReasonLabel: Record<FlagReason, string> = {
  LARGE_TRANSACTION: 'Unusually large amount',
  RAPID_TRANSFERS: 'Repeated payments',
  NEW_RECIPIENT: 'Unfamiliar recipient',
  FAILED_PIN: 'Failed PIN attempts',
  OTHER: 'Other'
};

export const loanStatusLabel: Record<LoanStatus, string> = {
  PENDING: 'Pending',
  UNDER_REVIEW: 'Under review',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  ACTIVE: 'Active',
  COMPLETED: 'Completed'
};

export const requestStatusLabel: Record<MoneyRequestStatus, string> = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected'
};

export function normalizeType(value: string) {
  return value.toUpperCase().replace(/[\s-]+/g, '_');
}

export function isOpenLoan(status: string) {
  return status === 'PENDING' || status === 'UNDER_REVIEW';
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}
