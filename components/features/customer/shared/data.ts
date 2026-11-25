'use client';

import { ACCOUNT_TYPE_LABEL, TRANSACTION_TYPE_LABEL } from '@/src/lib/constants';
import { formatAccountNumber } from '@/src/lib/money';
import type { AccountDTO, TransactionDTO } from '@/src/lib/types';
import type { CustomerLink } from './ui';

export const CUSTOMER_LINKS: CustomerLink[] = [
  { href: '/customer/overview', label: 'Overview' },
  { href: '/customer/payments', label: 'Payments' },
  { href: '/customer/transactions', label: 'Transactions' },
  { href: '/customer/loans', label: 'Loans' }
];

export const DEMO_RECIPIENTS = [
  { number: '100277810042', name: 'Rahim Traders' },
  { number: '100290142276', name: 'Lamia Chowdhury' },
  { number: '100266438830', name: 'Nusrat Jahan' }
];

export const TRANSACTION_TYPE_OPTIONS = Object.entries(TRANSACTION_TYPE_LABEL).map(([value, label]) => ({
  value,
  label
}));

export const STATUS_OPTIONS = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'FAILED', label: 'Failed' },
  { value: 'REVERSED', label: 'Reversed' }
];

export const LOAN_TYPE_OPTIONS = [
  { value: 'PERSONAL', label: 'Personal' },
  { value: 'BUSINESS', label: 'Business' },
  { value: 'EDUCATION', label: 'Education' },
  { value: 'HOME_IMPROVEMENT', label: 'Home improvement' }
];

export const EMPLOYMENT_OPTIONS = [
  { value: 'EMPLOYED', label: 'Employed' },
  { value: 'SELF_EMPLOYED', label: 'Self-employed' },
  { value: 'STUDENT', label: 'Student' },
  { value: 'RETIRED', label: 'Retired' },
  { value: 'UNEMPLOYED', label: 'Unemployed' }
];

export const DISTRIBUTION_COLORS = ['#1c69d4', '#6aa5ee', '#b8d2f6', '#d8dee7'];

export function accountTitle(account?: AccountDTO | null) {
  if (!account) return 'Account';
  return ACCOUNT_TYPE_LABEL[account.type] ?? account.type;
}

export function accountDisplay(account?: AccountDTO | null) {
  if (!account) return '';
  return `${accountTitle(account)} · ${formatAccountNumber(account.number)}`;
}

export function findAccount(accounts: AccountDTO[], id?: string | null) {
  if (!id) return null;
  return accounts.find((account) => account.id === id) ?? null;
}

export function recipientName(accountNumber?: string | null) {
  if (!accountNumber) return null;
  const digits = accountNumber.replace(/\D/g, '');
  return DEMO_RECIPIENTS.find((recipient) => recipient.number === digits)?.name ?? null;
}

export function transactionAmount(transaction: TransactionDTO) {
  const absolute = Math.abs(transaction.amountCents);
  return transaction.direction === 'IN' ? absolute : -absolute;
}

export function transactionParty(transaction: TransactionDTO, accounts: AccountDTO[], side: 'from' | 'to') {
  const id = side === 'from' ? transaction.fromAccountId : transaction.toAccountId;
  const number = side === 'from' ? transaction.fromAccountNumber : transaction.toAccountNumber;
  const account = findAccount(accounts, id) ?? accounts.find((item) => item.number === number);
  if (account) return accountDisplay(account);
  const external = recipientName(number);
  return external && number ? `${external} · ${formatAccountNumber(number)}` : number ? formatAccountNumber(number) : '—';
}

export function transactionTypeLabel(type: string) {
  return TRANSACTION_TYPE_LABEL[type] ?? type.replaceAll('_', ' ').toLowerCase();
}

export function loanTypeLabel(type: string) {
  const option = LOAN_TYPE_OPTIONS.find((item) => item.value === type);
  if (option) return option.label;
  return type.charAt(0) + type.slice(1).toLowerCase();
}

export function employmentLabel(status: string) {
  return EMPLOYMENT_OPTIONS.find((item) => item.value === status)?.label ?? status;
}

export function sumCents(values: number[]) {
  return values.reduce((total, value) => total + value, 0);
}

export function clampShare(value: number) {
  if (!Number.isFinite(value)) return 0;
  return value > 1 ? value : value * 100;
}
