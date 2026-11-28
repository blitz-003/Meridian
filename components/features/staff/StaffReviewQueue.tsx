'use client';

import { useGetStaffStatsQuery } from '@/src/features/stats/api';
import { Card, PageHeader, StatCard } from './ui';
import { useRegisterCustomerSignal, useStaffTab } from './navigation';
import { RegisterCustomerDialog } from './RegisterCustomerDialog';
import { StaffCustomersTab } from './StaffCustomersTab';
import { StaffLoansTab } from './StaffLoansTab';
import { StaffTransactionsTab } from './StaffTransactionsTab';

export function StaffReviewQueue() {
  const { tab } = useStaffTab();
  const registerSignal = useRegisterCustomerSignal();
  const { data: stats } = useGetStaffStatsQuery();

  return (
    <div className="mx-auto w-full max-w-[1160px] space-y-4">
      <PageHeader
        title="Review queue"
        description="Transactions, loan applications and customers waiting for you."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Pending transactions"
          value={(stats?.pendingTransactions ?? 0).toLocaleString()}
          caption="Waiting for review"
        />
        <StatCard label="Loans to review" value={(stats?.pendingLoans ?? 0).toLocaleString()} caption="Applications" />
        <StatCard label="Flagged today" value={(stats?.flaggedTransactions ?? 0).toLocaleString()} caption="Sent to admin" />
        <StatCard
          label="Unverified customers"
          value={(stats?.unverifiedCustomers ?? 0).toLocaleString()}
          caption="Need checking"
        />
      </div>

      <Card className="surface overflow-hidden p-0">
        <div key={tab} className="reveal">
          {tab === 'transactions' ? <StaffTransactionsTab /> : null}
          {tab === 'loans' ? <StaffLoansTab /> : null}
          {tab === 'customers' ? <StaffCustomersTab /> : null}
        </div>
      </Card>

      <RegisterCustomerDialog signal={registerSignal} />
    </div>
  );
}
