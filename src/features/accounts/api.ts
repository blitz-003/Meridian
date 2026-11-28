import { api } from '@/src/features/api';
import type { AccountDTO, AccountOverviewDTO, AccountType } from '@/src/lib/types';

export interface AccountsResponse {
  items: AccountDTO[];
}

export interface CreateAccountInput {
  customerId: string;
  type: AccountType | string;
  note?: string;
  openingBalanceCents?: number;
}

export interface UpdateAccountLimitsInput {
  id: string;
  dailyLimitCents?: number;
  perTransferLimitCents?: number;
  frozen?: boolean;
  twoFactor?: { challengeId: string; code: string };
}

type DetailArg = string | { id: string };

function detailId(arg: DetailArg) {
  return typeof arg === 'string' ? arg : arg.id;
}

export const accountsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getAccounts: builder.query<AccountsResponse, void>({
      query: () => '/accounts',
      providesTags: (result) => [
        { type: 'Account', id: 'LIST' },
        ...(result?.items?.map((item) => ({ type: 'Account' as const, id: item.id })) ?? [])
      ]
    }),
    getAccountOverview: builder.query<AccountOverviewDTO, DetailArg>({
      query: (arg) => `/accounts/${detailId(arg)}/overview`,
      providesTags: (result, _error, arg) => [
        { type: 'Account', id: detailId(arg) },
        { type: 'Analytics', id: 'CUSTOMER' }
      ]
    }),
    createAccount: builder.mutation<AccountDTO, CreateAccountInput>({
      query: (body) => ({
        url: '/accounts',
        method: 'POST',
        body
      }),
      invalidatesTags: [{ type: 'Account', id: 'LIST' }, 'Customer', 'Analytics']
    }),
    updateAccountLimits: builder.mutation<AccountDTO, UpdateAccountLimitsInput>({
      query: ({ id, ...body }) => ({
        url: `/accounts/${id}/limits`,
        method: 'PATCH',
        body
      }),
      invalidatesTags: (result, _error, arg) => [
        { type: 'Account', id: arg.id },
        { type: 'Account', id: 'LIST' },
        'Customer',
        'Analytics'
      ]
    })
  })
});

export const {
  useGetAccountsQuery,
  useGetAccountOverviewQuery,
  useCreateAccountMutation,
  useUpdateAccountLimitsMutation
} = accountsApi;
