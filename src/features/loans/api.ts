import { api } from '@/src/features/api';
import type { LoanDTO, LoanStatus, Paginated } from '@/src/lib/types';

export interface LoanFilters {
  status?: LoanStatus | string;
  type?: string;
  search?: string;
  appliedFrom?: string;
  page?: number;
  pageSize?: number;
}

export interface CreateLoanInput {
  type: string;
  amountCents: number;
  months: number;
  monthlyIncomeCents: number;
  employmentStatus: string;
  description: string;
  payIntoAccountId: string;
}

export interface LoanNoteInput {
  id: string;
  note: string;
}

export interface ForwardLoanInput {
  id: string;
  verification: { identity: boolean; income: boolean; address: boolean };
  message?: string;
}

export interface DecideLoanInput {
  id: string;
  decision: 'APPROVE' | 'REJECT';
  reason?: string;
}

export interface CreateRepaymentInput {
  id: string;
  amountCents: number;
  paidAt?: string;
  description?: string;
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

export const loansApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getLoans: builder.query<Paginated<LoanDTO>, LoanFilters>({
      query: (params) => `/loans${queryString(params as Record<string, unknown>)}`,
      providesTags: (result) => [
        { type: 'Loan', id: 'LIST' },
        ...(result?.items?.map((item) => ({ type: 'Loan' as const, id: item.id })) ?? [])
      ]
    }),
    getLoan: builder.query<LoanDTO, DetailArg>({
      query: (arg) => `/loans/${detailId(arg)}`,
      providesTags: (_result, _error, arg) => [{ type: 'Loan', id: detailId(arg) }]
    }),
    createLoan: builder.mutation<LoanDTO, CreateLoanInput>({
      query: (body) => ({
        url: '/loans',
        method: 'POST',
        headers: idempotencyHeaders(),
        body
      }),
      invalidatesTags: [{ type: 'Loan', id: 'LIST' }, 'Approval', 'Notification']
    }),
    addLoanNote: builder.mutation<LoanDTO, LoanNoteInput>({
      query: ({ id, ...body }) => ({
        url: `/loans/${id}/notes`,
        method: 'POST',
        body
      }),
      invalidatesTags: (result, _error, arg) => [{ type: 'Loan', id: arg.id }]
    }),
    forwardLoan: builder.mutation<LoanDTO, ForwardLoanInput>({
      query: ({ id, ...body }) => ({
        url: `/loans/${id}/forward`,
        method: 'PATCH',
        body
      }),
      invalidatesTags: (result, _error, arg) => [
        { type: 'Loan', id: arg.id },
        { type: 'Loan', id: 'LIST' },
        'Approval'
      ]
    }),
    decideLoan: builder.mutation<LoanDTO, DecideLoanInput>({
      query: ({ id, ...body }) => ({
        url: `/loans/${id}/decision`,
        method: 'PATCH',
        body
      }),
      invalidatesTags: (result, _error, arg) => [
        { type: 'Loan', id: arg.id },
        { type: 'Loan', id: 'LIST' },
        { type: 'Account', id: 'LIST' },
        'Transaction',
        'Approval',
        'Analytics',
        'Notification'
      ]
    }),
    createRepayment: builder.mutation<{ transaction: LoanDTO['repayments'][number]; loan: LoanDTO }, CreateRepaymentInput>({
      query: ({ id, ...body }) => ({
        url: `/loans/${id}/repayments`,
        method: 'POST',
        headers: idempotencyHeaders(),
        body
      }),
      invalidatesTags: (result, _error, arg) => [
        { type: 'Loan', id: arg.id },
        { type: 'Loan', id: 'LIST' },
        { type: 'Account', id: 'LIST' },
        'Transaction',
        'Analytics',
        'Notification'
      ]
    })
  })
});

export const {
  useGetLoansQuery,
  useGetLoanQuery,
  useCreateLoanMutation,
  useAddLoanNoteMutation,
  useForwardLoanMutation,
  useDecideLoanMutation,
  useCreateRepaymentMutation
} = loansApi;
