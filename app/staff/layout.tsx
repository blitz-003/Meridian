'use client';

import type { ReactNode } from 'react';
import { useSession } from 'next-auth/react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useAppSelector } from '@/src/app/hooks';
import { ROLE_HOME } from '@/src/lib/constants';
import { Card } from '@/components/features/staff/ui';
import {
  dispatchRegisterCustomer,
  dispatchStaffTab,
  useStaffTab,
  type StaffTab
} from '@/components/features/staff/navigation';

type SessionUser = {
  id?: string;
  name?: string | null;
  email?: string | null;
  role?: string;
};

export default function StaffLayout({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();
  const reduxUser = useAppSelector((state) => state.auth.user);
  const { tab } = useStaffTab();
  const sessionUser = session?.user as SessionUser | undefined;

  const role = reduxUser?.role ?? sessionUser?.role;

  if (status === 'loading' && !reduxUser) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <Card className="surface w-[min(420px,calc(100vw-32px))] p-8 text-center muted">Loading your workspace…</Card>
      </div>
    );
  }

  if (role !== 'STAFF') {
    const home = ROLE_HOME[role ?? 'CUSTOMER'] ?? ROLE_HOME.CUSTOMER;
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas p-4">
        <Card className="surface w-full max-w-md p-8 text-center">
          <h1 className="text-2xl font-bold">You don’t have access</h1>
          <p className="mt-2 muted">This workspace is for bank staff only.</p>
          <a className="btn btn-primary mt-6" href={home}>
            Back to your home
          </a>
        </Card>
      </div>
    );
  }

  const links = [
    { label: 'Review queue', name: 'Review queue', href: '/staff/review', current: true }
  ];

  const tabs: Array<{ key: StaffTab; label: string }> = [
    { key: 'transactions', label: 'Transactions' },
    { key: 'loans', label: 'Loans' },
    { key: 'customers', label: 'Customers' }
  ];

  const pageLinks = tabs.map((item) => ({
    label: item.label,
    name: item.label,
    onClick: () => dispatchStaffTab(item.key),
    active: tab === item.key,
    selected: tab === item.key,
    id: item.key,
    key: item.key
  }));

  const action = (
    <button className="btn btn-primary" type="button" onClick={dispatchRegisterCustomer}>
      Register customer
    </button>
  );

  return (
    <DashboardShell
      links={links}
      current="/staff/review"
      pageLinks={pageLinks}
      action={action}
    >
      {children}
    </DashboardShell>
  );
}
