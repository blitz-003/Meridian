'use client';

import { skipToken } from '@reduxjs/toolkit/query/react';
import { useGetAccountsQuery, useGetAccountOverviewQuery } from '@/src/features/accounts/api';
import { useGetTransactionsQuery, useCreateTransferMutation } from '@/src/features/transactions/api';
import { useGetRequestsQuery, useCreateRequestMutation } from '@/src/features/requests/api';
import { useGetLoansQuery, useGetLoanQuery, useCreateLoanMutation } from '@/src/features/loans/api';
import { useGetCustomerAnalyticsQuery, useGetCustomerDashboardQuery } from '@/src/features/analytics/api';
import type {
  AccountDTO,
  AccountOverviewDTO,
  CustomerAnalyticsDTO,
  LoanDTO,
  MoneyRequestDTO,
  TransactionDTO
} from '@/src/lib/types';
import { formatAccountNumber, formatMoney } from '@/src/lib/money';

type QueryState<T> = {
  data?: T;
  isLoading?: boolean;
  isFetching?: boolean;
  isError?: boolean;
  error?: unknown;
  refetch?: () => unknown;
};

type ListData<T> = {
  items?: T[];
  total?: number;
  page?: number;
  pageSize?: number;
  totalPages?: number;
} & Record<string, unknown>;

type AccountsHook = (arg?: unknown) => QueryState<ListData<AccountDTO>>;
type OverviewHook = (arg: string | typeof skipToken) => QueryState<AccountOverviewDTO & Record<string, unknown>>;
type AnalyticsHook = (arg: string | typeof skipToken) => QueryState<CustomerAnalyticsDTO & Record<string, unknown>>;
type DashboardData = {
  accounts?: AccountDTO[];
  overview?: AccountOverviewDTO;
  analytics?: CustomerAnalyticsDTO;
} & Record<string, unknown>;
type DashboardHook = (arg: { accountId?: string }) => QueryState<DashboardData>;
type TransactionsHook = (arg: TransactionQuery) => QueryState<ListData<TransactionDTO>>;
type RequestsHook = (arg: unknown) => QueryState<ListData<MoneyRequestDTO>>;
type LoansHook = (arg: unknown) => QueryState<ListData<LoanDTO>>;
type LoanDetailHook = (arg: string | typeof skipToken) => QueryState<LoanDTO & Record<string, unknown>>;

export type TransactionQuery = {
  accountId?: string;
  search?: string;
  type?: string;
  status?: string;
  from?: string;
  to?: string;
  direction?: string;
  page?: number;
  pageSize?: number;
};

export type TransferPayload = {
  fromAccountId: string;
  mode: string;
  toAccountId: string | null;
  recipientAccountNumber: string | null;
  amountCents: number;
  description: string;
  pin: string;
  twoFactor?: { challengeId: string; code: string };
};

export type RequestPayload = {
  type: 'DEPOSIT' | 'WITHDRAWAL';
  accountId: string;
  amountCents: number;
  requestDate: string;
  description?: string;
};

export type LoanPayload = {
  type: string;
  amountCents: number;
  months: number;
  monthlyIncomeCents: number;
  employmentStatus: string;
  description: string;
  payIntoAccountId: string;
};

export type CustomerApiError = {
  code?: string;
  message: string;
  fieldErrors: Record<string, string>;
};

const useAccountsBase = useGetAccountsQuery as unknown as AccountsHook;
const useOverviewBase = useGetAccountOverviewQuery as unknown as OverviewHook;
const useAnalyticsBase = useGetCustomerAnalyticsQuery as unknown as AnalyticsHook;
const useDashboardBase = useGetCustomerDashboardQuery as unknown as DashboardHook;
const useTransactionsBase = useGetTransactionsQuery as unknown as TransactionsHook;
const useRequestsBase = useGetRequestsQuery as unknown as RequestsHook;
const useLoansBase = useGetLoansQuery as unknown as LoansHook;
const useLoanDetailBase = useGetLoanQuery as unknown as LoanDetailHook;

export function unwrapItems<T>(data: unknown): T[] {
  if (!data) return [];
  if (Array.isArray(data)) return data as T[];
  if (typeof data !== 'object') return [];
  const record = data as Record<string, unknown>;
  for (const key of ['items', 'transactions', 'loans', 'requests', 'results', 'data']) {
    const value = record[key];
    if (Array.isArray(value)) return value as T[];
  }
  if (record.account && typeof record.account === 'object') {
    for (const key of ['recentTransactions', 'repayments']) {
      const value = record[key];
      if (Array.isArray(value)) return value as T[];
    }
  }
  return [];
}

function unwrapNumber(data: unknown, keys: string[], fallback = 0) {
  if (!data || typeof data !== 'object') return fallback;
  const record = data as Record<string, unknown>;
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'number') return value;
  }
  return fallback;
}

export function parseApiError(error: unknown): CustomerApiError {
  if (!error || typeof error !== 'object') return { message: '', fieldErrors: {} };
  const record = error as { data?: unknown };
  const data = record.data ?? error;
  if (!data || typeof data !== 'object') return { message: '', fieldErrors: {} };
  const wrapper = data as { error?: unknown; message?: string; fieldErrors?: Record<string, string> };
  const body = (wrapper.error ?? wrapper) as {
    code?: string;
    message?: string;
    details?: unknown;
    fieldErrors?: Record<string, string>;
  };
  const fieldErrors = body.fieldErrors ?? wrapper.fieldErrors ?? {};
  let message = body.message ?? wrapper.message ?? '';
  if (!message && body.details && typeof body.details === 'object') {
    const details = body.details as { message?: string };
    message = details.message ?? '';
  }
  return { code: body.code, message, fieldErrors };
}

export function unwrapTransaction(data: unknown): TransactionDTO | null {
  if (!data || typeof data !== 'object') return null;
  const record = data as { transaction?: TransactionDTO; data?: unknown };
  if (record.transaction) return record.transaction;
  if (record.data && record.data !== data) return unwrapTransaction(record.data);
  return data as TransactionDTO;
}

export function unwrapRequest(data: unknown): MoneyRequestDTO | null {
  if (!data || typeof data !== 'object') return null;
  const record = data as { request?: MoneyRequestDTO; data?: unknown };
  if (record.request) return record.request;
  if (record.data && record.data !== data) return unwrapRequest(record.data);
  return data as MoneyRequestDTO;
}

export function unwrapLoan(data: unknown): LoanDTO | null {
  if (!data || typeof data !== 'object') return null;
  const record = data as { loan?: LoanDTO; application?: LoanDTO; data?: unknown };
  if (record.loan) return record.loan;
  if (record.application) return record.application;
  if (record.data && record.data !== data) return unwrapLoan(record.data);
  return data as LoanDTO;
}

function unwrapOverview(data: unknown): AccountOverviewDTO | null {
  if (!data || typeof data !== 'object') return null;
  const record = data as { overview?: AccountOverviewDTO; analytics?: AccountOverviewDTO; data?: unknown };
  if (record.overview) return record.overview;
  if (record.analytics) return record.analytics;
  if (record.data && record.data !== data) return unwrapOverview(record.data);
  return data as AccountOverviewDTO;
}

export function useCustomerAccounts() {
  const result = useAccountsBase({});
  return { ...result, accounts: unwrapItems<AccountDTO>(result.data) };
}

export function useCustomerAccountOverview(accountId?: string) {
  const result = useOverviewBase(accountId ? accountId : skipToken);
  return { ...result, overview: unwrapOverview(result.data) };
}

export function useCustomerAnalytics(accountId?: string) {
  const result = useAnalyticsBase(accountId ? accountId : skipToken);
  return { ...result, analytics: result.data ? (result.data as CustomerAnalyticsDTO) : null };
}

export function useCustomerDashboard(accountId?: string) {
  const result = useDashboardBase(accountId ? { accountId } : {});
  const accounts = unwrapItems<AccountDTO>(result.data?.accounts ?? []);
  const overview = unwrapOverview(result.data?.overview ?? result.data);
  const analytics = result.data?.analytics ?? (overview ? ({ ...overview, accounts } as CustomerAnalyticsDTO) : null);
  return { ...result, accounts, overview, analytics };
}

export function useCustomerTransactions(params: TransactionQuery) {
  const result = useTransactionsBase(params);
  const rows = unwrapItems<TransactionDTO>(result.data);
  const total = unwrapNumber(result.data, ['total', 'count'], rows.length);
  const totalPages = unwrapNumber(result.data, ['totalPages'], Math.max(1, Math.ceil(total / (params.pageSize ?? 10))));
  return { ...result, rows, total, totalPages };
}

export function useCustomerRequests(params: unknown = { pageSize: 100 }) {
  const result = useRequestsBase(params);
  const requests = unwrapItems<MoneyRequestDTO>(result.data);
  const pendingCount = requests.filter((request) => request.status === 'PENDING').length;
  return { ...result, requests, pendingCount };
}

export function useCustomerLoans(params: unknown = { pageSize: 100 }) {
  const result = useLoansBase(params);
  const loans = unwrapItems<LoanDTO>(result.data);
  return { ...result, loans };
}

export function useCustomerLoanDetail(loanId?: string) {
  const result = useLoanDetailBase(loanId ? loanId : skipToken);
  return { ...result, loan: loanId && result.data ? unwrapLoan(result.data) : null };
}

export function useCustomerTransferMutation() {
  const [trigger, state] = useCreateTransferMutation() as unknown as [
    (payload: TransferPayload) => { unwrap: () => Promise<unknown> },
    { isLoading?: boolean; isError?: boolean; error?: unknown }
  ];
  return { trigger, ...state };
}

export function useCustomerRequestMutation() {
  const [trigger, state] = useCreateRequestMutation() as unknown as [
    (payload: RequestPayload) => { unwrap: () => Promise<unknown> },
    { isLoading?: boolean; isError?: boolean; error?: unknown }
  ];
  return { trigger, ...state };
}

export function useCustomerLoanMutation() {
  const [trigger, state] = useCreateLoanMutation() as unknown as [
    (payload: LoanPayload) => { unwrap: () => Promise<unknown> },
    { isLoading?: boolean; isError?: boolean; error?: unknown }
  ];
  return { trigger, ...state };
}

export function isAccountUsable(account: AccountDTO) {
  return account.status === 'ACTIVE';
}

export function accountOptionLabel(account: AccountDTO, includeBalance = false) {
  const type = account.type.charAt(0) + account.type.slice(1).toLowerCase();
  const status = isAccountUsable(account) ? '' : ` · ${account.status === 'FROZEN' ? 'Frozen' : 'Inactive'}`;
  const number = formatAccountNumber(account.number);
  return `${type} · ${number}${includeBalance ? ` · ${formatMoney(account.balanceCents)}` : ''}${status}`;
}

export function todayInputValue() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

export function monthStartInputValue() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
}
