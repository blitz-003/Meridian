import { api } from '@/src/features/api';
import type { AccountType, CustomerDTO, Paginated, UserStatus, VerificationStatus } from '@/src/lib/types';

export interface CustomerFilters {
  search?: string;
  status?: UserStatus | string;
  accountType?: AccountType | string;
  verification?: VerificationStatus | string;
  page?: number;
  pageSize?: number;
}

export interface CreateCustomerInput {
  name: string;
  email: string;
  phone: string;
  nationalId: string;
  firstAccountType: AccountType | string;
  note?: string;
}

export interface CustomerStatusInput {
  id: string;
  status: UserStatus | 'ACTIVE' | 'INACTIVE' | 'BLOCKED';
}

export interface VerifyCustomerInput {
  id: string;
  identityDocument: boolean;
  addressProof: boolean;
  phoneConfirmed: boolean;
}

export interface CreateCustomerResponse {
  customer: CustomerDTO;
  account?: { id: string; number: string; type: AccountType | string };
  temporaryPin?: string;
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

export const customersApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getCustomers: builder.query<Paginated<CustomerDTO>, CustomerFilters>({
      query: (params) => `/customers${queryString(params as Record<string, unknown>)}`,
      providesTags: (result) => [
        { type: 'Customer', id: 'LIST' },
        ...(result?.items?.map((item) => ({ type: 'Customer' as const, id: item.id })) ?? [])
      ]
    }),
    getCustomer: builder.query<CustomerDTO, DetailArg>({
      query: (arg) => `/customers/${detailId(arg)}`,
      providesTags: (_result, _error, arg) => [{ type: 'Customer', id: detailId(arg) }]
    }),
    createCustomer: builder.mutation<CreateCustomerResponse, CreateCustomerInput>({
      query: (body) => ({
        url: '/customers',
        method: 'POST',
        headers: idempotencyHeaders(),
        body
      }),
      invalidatesTags: [{ type: 'Customer', id: 'LIST' }, { type: 'Account', id: 'LIST' }, 'Analytics']
    }),
    updateCustomerStatus: builder.mutation<CustomerDTO, CustomerStatusInput>({
      query: ({ id, ...body }) => ({
        url: `/customers/${id}/status`,
        method: 'PATCH',
        body
      }),
      invalidatesTags: (result, _error, arg) => [
        { type: 'Customer', id: arg.id },
        { type: 'Customer', id: 'LIST' },
        { type: 'Auth', id: arg.id },
        'Analytics'
      ]
    }),
    verifyCustomer: builder.mutation<CustomerDTO, VerifyCustomerInput>({
      query: ({ id, ...body }) => ({
        url: `/customers/${id}/verify`,
        method: 'PATCH',
        body
      }),
      invalidatesTags: (result, _error, arg) => [
        { type: 'Customer', id: arg.id },
        { type: 'Customer', id: 'LIST' }
      ]
    })
  })
});

export const {
  useGetCustomersQuery,
  useGetCustomerQuery,
  useCreateCustomerMutation,
  useUpdateCustomerStatusMutation,
  useVerifyCustomerMutation
} = customersApi;
