import { api } from '@/src/features/api';
import type { MoneyRequestDTO, MoneyRequestType, Paginated } from '@/src/lib/types';

export interface RequestFilters {
  type?: MoneyRequestType | string;
  status?: string;
  accountId?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateRequestInput {
  type: MoneyRequestType;
  accountId: string;
  amountCents: number;
  requestDate: string;
  description?: string;
}

export interface DecideRequestInput {
  id: string;
  decision: 'APPROVE' | 'REJECT';
  reason?: string;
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

export const requestsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getRequests: builder.query<Paginated<MoneyRequestDTO>, RequestFilters>({
      query: (params) => `/requests${queryString(params as Record<string, unknown>)}`,
      providesTags: (result) => [
        { type: 'Request', id: 'LIST' },
        ...(result?.items?.map((item) => ({ type: 'Request' as const, id: item.id })) ?? [])
      ]
    }),
    createRequest: builder.mutation<MoneyRequestDTO, CreateRequestInput>({
      query: (body) => ({
        url: '/requests',
        method: 'POST',
        headers: idempotencyHeaders(),
        body
      }),
      invalidatesTags: [{ type: 'Request', id: 'LIST' }, 'Notification']
    }),
    decideRequest: builder.mutation<MoneyRequestDTO, DecideRequestInput>({
      query: ({ id, ...body }) => ({
        url: `/requests/${id}/decision`,
        method: 'PATCH',
        body
      }),
      invalidatesTags: (result, _error, arg) => [
        { type: 'Request', id: arg.id },
        { type: 'Request', id: 'LIST' },
        { type: 'Account', id: 'LIST' },
        'Transaction',
        'Approval',
        'Analytics',
        'Notification'
      ]
    })
  })
});

export const { useGetRequestsQuery, useCreateRequestMutation, useDecideRequestMutation } = requestsApi;
