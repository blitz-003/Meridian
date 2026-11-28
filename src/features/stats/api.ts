import { api } from '@/src/features/api';

export interface CustomerStats {
  total: number;
  underReview: number;
  active: number;
  blocked: number;
}

export interface StaffStats {
  pendingTransactions: number;
  flaggedTransactions: number;
  pendingLoans: number;
  unverifiedCustomers: number;
}

export interface ApprovalStats {
  pendingLoans: number;
  pendingRequests: number;
  flagged: number;
  approvedThisMonth: number;
}

export const statsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getCustomerStats: builder.query<CustomerStats, void>({
      query: () => '/stats/customers',
      providesTags: ['Customer', 'Analytics']
    }),
    getStaffStats: builder.query<StaffStats, void>({
      query: () => '/stats/staff',
      providesTags: ['Transaction', 'Loan', 'Customer', 'Analytics']
    }),
    getApprovalStats: builder.query<ApprovalStats, void>({
      query: () => '/stats/approvals',
      providesTags: ['Approval', 'Flag', 'Loan', 'Transaction', 'Analytics']
    })
  })
});

export const { useGetCustomerStatsQuery, useGetStaffStatsQuery, useGetApprovalStatsQuery } = statsApi;
