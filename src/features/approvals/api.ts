import { api } from '@/src/features/api';
import type { FlagDTO, FlagReason, Paginated } from '@/src/lib/types';

export type ApprovalTab = 'loans' | 'requests' | 'flagged';

export interface ApprovalFilters {
  type?: ApprovalTab;
  status?: string;
  search?: string;
  reason?: FlagReason | string;
  flaggedBy?: string;
  page?: number;
  pageSize?: number;
}

export interface ClearFlagInput {
  id: string;
}

export interface CreateFlagInput {
  transactionId: string;
  reason: FlagReason | string;
  note: string;
}

export interface ReverseTransactionInput {
  id?: string;
  transactionId?: string;
  reason?: string;
}

export interface ApprovalData extends Paginated<unknown> {
  loans?: Paginated<unknown>;
  requests?: Paginated<unknown>;
  flagged?: Paginated<unknown>;
  flags?: Paginated<unknown>;
}

type DetailArg = string | { id: string };

function detailId(arg: DetailArg) {
  return typeof arg === 'string' ? arg : arg.id;
}

function queryString(params: Record<string, unknown>) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (key === 'type') return;
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  });
  const result = search.toString();
  return result ? `?${result}` : '';
}

function idempotencyHeaders() {
  return { 'Idempotency-Key': globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}` };
}

export const approvalsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getApprovals: builder.query<ApprovalData, ApprovalFilters>({
      queryFn: async (arg, _api, _extraOptions, baseQuery) => {
        const { type, ...params } = arg ?? {};
        const suffix = queryString(params as Record<string, unknown>);
        if (type) {
          const result = await baseQuery(`/approvals/${type}${suffix}`);
          return result.error ? { error: result.error } : { data: result.data as ApprovalData };
        }
        const [loans, requests, flagged] = await Promise.all([
          baseQuery(`/approvals/loans${suffix}`),
          baseQuery(`/approvals/requests${suffix}`),
          baseQuery(`/approvals/flagged${suffix}`)
        ]);
        const error = loans.error ?? requests.error ?? flagged.error;
        if (error) return { error };
        return {
          data: {
            loans: loans.data,
            requests: requests.data,
            flagged: flagged.data,
            flags: flagged.data
          } as ApprovalData
        };
      },
      providesTags: (result, _error, arg) => [
        { type: 'Approval', id: arg?.type ?? 'all' },
        { type: 'Approval', id: 'LIST' }
      ]
    }),
    getFlag: builder.query<FlagDTO, DetailArg>({
      query: (arg) => `/flags/${detailId(arg)}`,
      providesTags: (_result, _error, arg) => [{ type: 'Flag', id: detailId(arg) }]
    }),
    createFlag: builder.mutation<FlagDTO, CreateFlagInput>({
      query: (body) => ({
        url: '/flags',
        method: 'POST',
        headers: idempotencyHeaders(),
        body
      }),
      invalidatesTags: [
        { type: 'Approval', id: 'flagged' },
        'Approval',
        'Analytics'
      ]
    }),
    clearFlag: builder.mutation<FlagDTO, ClearFlagInput>({
      query: ({ id }) => ({
        url: `/flags/${id}/clear`,
        method: 'PATCH'
      }),
      invalidatesTags: (result, _error, arg) => [
        { type: 'Flag', id: arg.id },
        { type: 'Approval', id: 'flagged' },
        'Approval',
        'Analytics'
      ]
    }),
    reverseTransaction: builder.mutation<unknown, ReverseTransactionInput>({
      query: ({ id, transactionId, ...body }) => ({
        url: `/transactions/${id ?? transactionId ?? ''}/reverse`,
        method: 'POST',
        headers: idempotencyHeaders(),
        body
      }),
      invalidatesTags: [
        'Transaction',
        { type: 'Approval', id: 'flagged' },
        { type: 'Account', id: 'LIST' },
        'Analytics'
      ]
    })
  })
});

export const {
  useGetApprovalsQuery,
  useGetFlagQuery,
  useCreateFlagMutation,
  useClearFlagMutation,
  useReverseTransactionMutation
} = approvalsApi;
