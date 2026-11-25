import { api } from '@/src/features/api';
import type { Paginated, TransactionDTO } from '@/src/lib/types';

export interface TransactionFilters {
  accountId?: string;
  search?: string;
  type?: string;
  status?: string;
  from?: string;
  to?: string;
  direction?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateTransferInput {
  fromAccountId: string;
  mode: 'OWN_ACCOUNT' | 'ANOTHER_CUSTOMER';
  toAccountId?: string | null;
  recipientAccountNumber?: string | null;
  amountCents: number;
  description?: string;
  pin: string;
}

export interface TransferResponse {
  transaction: TransactionDTO;
  receiverTransaction?: TransactionDTO | null;
  balances?: { from: number; to?: number };
}

type DetailArg = string | { id: string };

function detailId(arg: DetailArg) {
  return typeof arg === 'string' ? arg : arg.id;
}

function queryString(params: Record<string, unknown>) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  });
  const result = search.toString();
  return result ? `?${result}` : '';
}

function idempotencyHeaders() {
  return { 'Idempotency-Key': globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}` };
}

function looksLikeTransactionId(value: string) {
  const trimmed = value.trim();
  return trimmed.length >= 12 && !/\s/.test(trimmed) && !/^(MRD-|REQ-)/i.test(trimmed);
}

function matchesFilters(transaction: TransactionDTO, params: TransactionFilters) {
  if (params.accountId && transaction.fromAccountId !== params.accountId && transaction.toAccountId !== params.accountId) return false;
  if (params.type && transaction.type !== params.type) return false;
  if (params.status && transaction.status !== params.status) return false;
  if (params.from && new Date(transaction.createdAt) < new Date(params.from)) return false;
  if (params.to && new Date(transaction.createdAt) > new Date(params.to)) return false;
  if (params.direction && transaction.direction !== params.direction) return false;
  return true;
}

export const transactionsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getTransactions: builder.query<Paginated<TransactionDTO>, TransactionFilters>({
      async queryFn(params, _queryApi, _extraOptions, baseQuery) {
        const search = params.search?.trim();
        if (search && looksLikeTransactionId(search)) {
          const detail = await baseQuery(`/transactions/${encodeURIComponent(search)}`);
          if ('data' in detail && detail.data) {
            const wrapper = detail.data as { transaction?: TransactionDTO };
            const transaction = wrapper.transaction ?? (detail.data as TransactionDTO);
            const match = matchesFilters(transaction, params) ? transaction : null;
            const page = Math.max(1, Number(params.page ?? 1));
            const pageSize = Math.max(1, Number(params.pageSize ?? 10));
            return {
              data: {
                items: match && page === 1 ? [match] : [],
                total: match ? 1 : 0,
                page,
                pageSize,
                totalPages: match ? 1 : 1
              }
            };
          }
        }
        const result = await baseQuery(`/transactions${queryString(params as Record<string, unknown>)}`);
        if (result.error) return { error: result.error };
        return { data: result.data as Paginated<TransactionDTO> };
      },
      providesTags: (result) => [
        { type: 'Transaction', id: 'LIST' },
        ...(result?.items?.map((item) => ({ type: 'Transaction' as const, id: item.id })) ?? [])
      ]
    }),
    getTransaction: builder.query<TransactionDTO, DetailArg>({
      query: (arg) => `/transactions/${detailId(arg)}`,
      providesTags: (_result, _error, arg) => [{ type: 'Transaction', id: detailId(arg) }]
    }),
    createTransfer: builder.mutation<TransferResponse, CreateTransferInput>({
      query: (body) => ({
        url: '/transfers',
        method: 'POST',
        headers: idempotencyHeaders(),
        body
      }),
      invalidatesTags: [
        { type: 'Transaction', id: 'LIST' },
        { type: 'Account', id: 'LIST' },
        'Analytics',
        'Notification'
      ]
    })
  })
});

export const { useGetTransactionsQuery, useGetTransactionQuery, useCreateTransferMutation } = transactionsApi;
