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

export const transactionsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getTransactions: builder.query<Paginated<TransactionDTO>, TransactionFilters>({
      query: (params) => `/transactions${queryString(params as Record<string, unknown>)}`,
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
