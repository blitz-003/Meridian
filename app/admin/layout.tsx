'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useAppSelector } from '@/src/app/hooks';
import { ROLE_HOME } from '@/src/lib/constants';
import { Card } from '@/components/features/admin-customers/ui';
import {
  dispatchCustomerExport,
  dispatchCustomerFilter,
  useCustomerFilterSignal,
  type CustomerQuickFilter
} from '@/components/features/admin-customers/navigation';

type SessionUser = { id?: string; name?: string | null; email?: string | null; role?: string };

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const reduxUser = useAppSelector((state) => state.auth.user);
  const sessionUser = session?.user as SessionUser | undefined;
  const role = reduxUser?.role ?? sessionUser?.role;
  const signal = useCustomerFilterSignal();
  const [customerFilter, setCustomerFilter] = useState<CustomerQuickFilter>('ALL');

  useEffect(() => {
    setCustomerFilter(signal.filter);
  }, [signal.id, signal.filter]);

  if (status === 'loading' && !reduxUser) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <Card className="surface w-[min(420px,calc(100vw-32px))] p-8 text-center muted">Loading your workspace…</Card>
      </div>
    );
  }

  if (role !== 'ADMIN') {
    const home = ROLE_HOME[role ?? 'CUSTOMER'] ?? ROLE_HOME.CUSTOMER;
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas p-4">
        <Card className="surface w-full max-w-md p-8 text-center">
          <h1 className="text-2xl font-bold">You don’t have access</h1>
          <p className="mt-2 muted">This workspace is for administrators only.</p>
          <a className="btn btn-primary mt-6" href={home}>
            Back to your home
          </a>
        </Card>
      </div>
    );
  }

  const isCustomers = pathname.startsWith('/admin/customers');

  const links = [
    { label: 'Overview', name: 'Overview', href: '/admin/overview', current: !isCustomers },
    { label: 'Customers', name: 'Customers', href: '/admin/customers', current: isCustomers },
    { label: 'Approvals', name: 'Approvals', href: '/admin/approvals', current: false },
    { label: 'Settings', name: 'Settings', href: '/admin/settings', current: false }
  ];

  const overviewAnchors = [
    { id: 'summary', label: 'Summary' },
    { id: 'volume', label: 'Volume' },
    { id: 'accounts', label: 'Accounts' },
    { id: 'loans', label: 'Loans' }
  ];

  const customerViews: Array<{ key: CustomerQuickFilter; label: string }> = [
    { key: 'ALL', label: 'All customers' },
    { key: 'ACTIVE', label: 'Active' },
    { key: 'UNDER_REVIEW', label: 'Under review' },
    { key: 'BLOCKED', label: 'Blocked' }
  ];

  const pageLinks = isCustomers
    ? customerViews.map((item) => ({
        label: item.label,
        name: item.label,
        onClick: () => {
          setCustomerFilter(item.key);
          dispatchCustomerFilter(item.key);
        },
        active: customerFilter === item.key,
        selected: customerFilter === item.key,
        id: item.key,
        key: item.key
      }))
    : overviewAnchors.map((item) => ({
        label: item.label,
        name: item.label,
        href: `#${item.id}`,
        onClick: () => document.getElementById(item.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
        active: false,
        selected: false,
        id: item.id,
        key: item.id
      }));

  const action = isCustomers ? (
    <button className="btn btn-primary" type="button" onClick={dispatchCustomerExport}>
      Export list
    </button>
  ) : (
    <a className="btn btn-primary" href="/admin/approvals">
      Review approvals
    </a>
  );

  return (
    <DashboardShell
      links={links}
      current={pathname}
      pageLinks={pageLinks}
      action={action}
    >
      {children}
    </DashboardShell>
  );
}
