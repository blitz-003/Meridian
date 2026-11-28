import { api } from '@/src/features/api';
import type { AccountOverviewDTO, AccountDTO, AdminAnalyticsDTO, CustomerAnalyticsDTO } from '@/src/lib/types';

export interface CustomerAnalyticsFilters {
  accountId?: string;
  period?: string;
}

export interface AdminAnalyticsFilters {
  period?: '6m' | '12m' | 'ytd' | string;
}

type CustomerAnalyticsArg = string | CustomerAnalyticsFilters;
type AdminAnalyticsArg = string | AdminAnalyticsFilters;
type CustomerDashboardArg = string | { accountId?: string };

export interface CustomerDashboardDTO {
  accounts: AccountDTO[];
  overview: AccountOverviewDTO;
  analytics: CustomerAnalyticsDTO;
}

function queryString(params: Record<string, unknown>) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  });
  const result = search.toString();
  return result ? `?${result}` : '';
}

export const analyticsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getCustomerAnalytics: builder.query<CustomerAnalyticsDTO, CustomerAnalyticsArg>({
      query: (arg) => {
        const params: CustomerAnalyticsFilters = typeof arg === 'string' ? { accountId: arg } : arg ?? {};
        return `/analytics/customer${queryString(params as Record<string, unknown>)}`;
      },
      providesTags: ['Analytics', { type: 'Account', id: 'LIST' }]
    }),
    getCustomerDashboard: builder.query<CustomerDashboardDTO, CustomerDashboardArg>({
      query: (arg) => {
        const params = typeof arg === 'string' ? { accountId: arg } : arg ?? {};
        return `/analytics/customer/dashboard${queryString(params as Record<string, unknown>)}`;
      },
      providesTags: ['Analytics', { type: 'Account', id: 'LIST' }]
    }),
    getAdminAnalytics: builder.query<AdminAnalyticsDTO, AdminAnalyticsArg>({
      query: (arg) => {
        const params: AdminAnalyticsFilters = typeof arg === 'string' ? { period: arg } : arg ?? {};
        return `/analytics/admin${queryString(params as Record<string, unknown>)}`;
      },
      providesTags: (result, _error, arg) => [
        { type: 'Analytics', id: (typeof arg === 'string' ? arg : arg?.period) ?? '6m' },
        'Analytics'
      ]
    })
  })
});

export const { useGetCustomerAnalyticsQuery, useGetCustomerDashboardQuery, useGetAdminAnalyticsQuery } = analyticsApi;
