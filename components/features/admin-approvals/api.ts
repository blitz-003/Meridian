'use client';

import { skipToken } from '@reduxjs/toolkit/query/react';
import {
  useGetApprovalsQuery,
  useGetFlagQuery,
  useClearFlagMutation,
  useReverseTransactionMutation
} from '@/src/features/approvals/api';
import { useGetLoanQuery, useDecideLoanMutation } from '@/src/features/loans/api';
import { useDecideRequestMutation } from '@/src/features/requests/api';
import type {
  AccountDTO,
  FlagDTO,
  LoanDTO,
  MoneyRequestDTO,
  TransactionDTO
} from '@/src/lib/types';
import type { ApprovalCounts, ApprovalTab } from './navigation';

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
};

type ApprovalsData = {
  loans?: ListData<LoanDTO> | LoanDTO[];
  requests?: ListData<MoneyRequestDTO> | MoneyRequestDTO[];
  flagged?: ListData<FlagDTO> | FlagDTO[];
  flags?: ListData<FlagDTO> | FlagDTO[];
  transactions?: ListData<TransactionDTO> | TransactionDTO[];
  accounts?: AccountDTO[];
  stats?: Record<string, unknown>;
} & Record<string, unknown>;

type MutationResult = { unwrap: () => Promise<unknown> };
type MutationState = { isLoading?: boolean; isError?: boolean; error?: unknown };

const useApprovalsBase = useGetApprovalsQuery as unknown as (arg?: unknown) => QueryState<ApprovalsData>;
const useLoanDetailBase = useGetLoanQuery as unknown as (
  arg: string | typeof skipToken
) => QueryState<LoanDTO & Record<string, unknown>>;
const useFlagDetailBase = useGetFlagQuery as unknown as (
  arg: string | typeof skipToken
) => QueryState<FlagDTO & Record<string, unknown>>;

export function unwrapList<T>(data: unknown, keys: string[]): T[] {
  if (!data) return [];
  if (Array.isArray(data)) return data as T[];
  if (typeof data !== 'object') return [];
  const record = data as Record<string, unknown>;
  for (const key of keys) {
    const value = record[key];
    if (Array.isArray(value)) return value as T[];
    if (value && typeof value === 'object') {
      const nested = (value as Record<string, unknown>).items;
      if (Array.isArray(nested)) return nested as T[];
    }
  }
  return [];
}

function unwrapCount(record: Record<string, unknown> | undefined, keys: string[], fallback: number) {
  if (!record) return fallback;
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return fallback;
}

export function useApprovalsData(tab?: ApprovalTab) {
  const result = useApprovalsBase({ type: tab, pageSize: 100 });
  const raw = result.data;
  const loans = unwrapList<LoanDTO>(raw, ['loans', 'applications', 'loanApplications']);
  const requests = unwrapList<MoneyRequestDTO>(raw, ['requests', 'moneyRequests']);
  const flags = unwrapList<FlagDTO>(raw, ['flagged', 'flags', 'flaggedTransactions']);
  const accounts = unwrapList<AccountDTO>(raw, ['accounts']);
  const transactions = unwrapList<TransactionDTO>(raw, ['transactions']);
  const stats = raw?.stats ?? raw;
  const counts: ApprovalCounts = {
    loans: unwrapCount(stats, ['pendingLoans', 'pendingLoanCount', 'loansPending'], loans.length),
    requests: unwrapCount(stats, ['pendingRequests', 'pendingRequestCount', 'requestsPending'], requests.length),
    flagged: unwrapCount(stats, ['flagged', 'flaggedCount', 'openFlags'], flags.length),
    approvedThisMonth: unwrapCount(stats, ['approvedThisMonth', 'approvedCount'], 31)
  };
  return { ...result, raw, loans, requests, flags, accounts, transactions, counts };
}

export function useLoanDetail(loanId?: string) {
  const result = useLoanDetailBase(loanId ?? skipToken);
  return { ...result, loan: loanId && result.data ? result.data : null };
}

export function useFlagDetail(flagId?: string) {
  const result = useFlagDetailBase(flagId ?? skipToken);
  return { ...result, flag: flagId && result.data ? result.data : null };
}

export function useLoanDecisionMutation() {
  const [trigger, state] = useDecideLoanMutation() as unknown as [
    (payload: { id: string; decision: 'APPROVE' | 'REJECT'; reason?: string; twoFactor?: { challengeId: string; code: string } }) => MutationResult,
    MutationState
  ];
  return { trigger, ...state };
}

export function useRequestDecisionMutation() {
  const [trigger, state] = useDecideRequestMutation() as unknown as [
    (payload: { id: string; decision: 'APPROVE' | 'REJECT'; reason?: string }) => MutationResult,
    MutationState
  ];
  return { trigger, ...state };
}

export function useClearFlagMutationAction() {
  const [trigger, state] = useClearFlagMutation() as unknown as [
    (payload: { id: string }) => MutationResult,
    MutationState
  ];
  return { trigger, ...state };
}

export function useReverseTransactionMutationAction() {
  const [trigger, state] = useReverseTransactionMutation() as unknown as [
    (payload: { id?: string; transactionId?: string; reason?: string; twoFactor?: { challengeId: string; code: string } }) => MutationResult,
    MutationState
  ];
  return { trigger, ...state };
}
