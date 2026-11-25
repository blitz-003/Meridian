'use client';

import { Suspense, useCallback, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { DashboardShell, type ShellPageLink } from '@/components/layout/DashboardShell';
import { useAppDispatch, useAppSelector } from '@/src/app/hooks';
import { useGetAdminAnalyticsQuery } from '@/src/features/analytics/api';
import { showToast } from '@/src/features/ui/uiSlice';
import { ROLE_HOME } from '@/src/lib/constants';
import { Card } from '@/components/features/admin-customers/ui';
import { downloadCustomerCsv } from '@/components/features/admin-customers/csv';
import {
  CUSTOMER_FILTER_TO_STATUS,
  CUSTOMER_QUICK_FILTERS,
  dispatchCustomerFilter,
  parseCustomerQuickFilter,
  type CustomerQuickFilter
} from '@/components/features/admin-customers/navigation';
import {
  APPROVAL_TABS,
  dispatchApprovalExport,
  dispatchApprovalTab,
  useApprovalCountsSignal,
  useApprovalTabSignal
} from '@/components/features/admin-approvals/navigation';

type SessionUser = { id?: string; name?: string | null; email?: string | null; role?: string };

const CUSTOMER_VIEW_LABELS: Record<CustomerQuickFilter, string> = {
  ALL: 'All customers',
  ACTIVE: 'Active',
  UNDER_REVIEW: 'Under review',
  BLOCKED: 'Blocked'
};

const OVERVIEW_ANCHORS = [
  { id: 'summary', label: 'Summary' },
  { id: 'volume', label: 'Volume' },
  { id: 'accounts', label: 'Accounts' },
  { id: 'loans', label: 'Loans' }
];

const SETTINGS_ANCHORS = [
  { id: 'limits', label: 'Limits' },
  { id: 'suspicious-activity', label: 'Suspicious activity' },
  { id: 'security', label: 'Security' },
  { id: 'activity-log', label: 'Activity log' }
];

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas">
      <Card className="surface w-[min(420px,calc(100vw-32px))] p-8 text-center muted">Loading your workspace…</Card>
    </div>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <AdminLayoutContent>{children}</AdminLayoutContent>
    </Suspense>
  );
}

function AdminLayoutContent({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const { data: session, status } = useSession();
  const reduxUser = useAppSelector((state) => state.auth.user);
  const sessionUser = session?.user as SessionUser | undefined;
  const role = reduxUser?.role ?? sessionUser?.role;
  const { tab: approvalTab } = useApprovalTabSignal('loans');
  const counts = useApprovalCountsSignal();
  const { data: analytics } = useGetAdminAnalyticsQuery({ period: '6m' }, { skip: role !== 'ADMIN' });

  const isOverview = pathname.startsWith('/admin/overview');
  const isCustomers = pathname.startsWith('/admin/customers');
  const isApprovals = pathname.startsWith('/admin/approvals');
  const isSettings = pathname.startsWith('/admin/settings');
  const quickFilter = parseCustomerQuickFilter(searchParams.get('filter'));

  const attentionCount = (tab: string) =>
    analytics?.needsAttention.find((item) => item.href.endsWith(`tab=${tab}`))?.count ?? 0;
  const tabCounts = {
    loans: counts.received ? counts.loans : attentionCount('loans'),
    requests: counts.received ? counts.requests : attentionCount('requests'),
    flagged: counts.received ? counts.flagged : attentionCount('flagged')
  };
  const pendingApprovals = tabCounts.loans + tabCounts.requests + tabCounts.flagged;

  const customerHref = useCallback((filter: CustomerQuickFilter) => {
    const params = new URLSearchParams();
    params.set('filter', filter);
    params.set('status', CUSTOMER_FILTER_TO_STATUS[filter]);
    const search = searchParams.get('search');
    const accountType = searchParams.get('accountType');
    if (search) params.set('search', search);
    if (accountType) params.set('accountType', accountType);
    return `/admin/customers?${params.toString()}`;
  }, [searchParams]);

  const exportList = useCallback(async () => {
    const status = searchParams.get('status') ?? CUSTOMER_FILTER_TO_STATUS[quickFilter];
    try {
      await downloadCustomerCsv({
        search: searchParams.get('search'),
        status: status === 'ALL' || status === 'UNDER_REVIEW' ? undefined : status,
        accountType: searchParams.get('accountType'),
        verification: status === 'UNDER_REVIEW' ? 'PENDING' : undefined
      });
      dispatch(showToast('Customer list exported'));
    } catch {
      dispatch(showToast('Something went wrong. Nothing was changed.', 'error'));
    }
  }, [dispatch, quickFilter, searchParams]);

  if (status === 'loading' && !reduxUser) return <LoadingScreen />;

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

  const links = [
    { label: 'Overview', href: '/admin/overview', current: isOverview },
    { label: 'Customers', href: '/admin/customers', current: isCustomers },
    { label: 'Approvals', href: '/admin/approvals', current: isApprovals },
    { label: 'Settings', href: '/admin/settings', current: isSettings }
  ];

  const scrollToAnchor = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  let pageLinks: ShellPageLink[] = [];
  let pageLinksLabel: string | undefined;

  if (isCustomers) {
    pageLinksLabel = 'Customer views';
    pageLinks = CUSTOMER_QUICK_FILTERS.map((key) => ({
      label: CUSTOMER_VIEW_LABELS[key],
      href: customerHref(key),
      onClick: () => dispatchCustomerFilter(key),
      active: quickFilter === key,
      current: quickFilter === key
    }));
  } else if (isApprovals) {
    pageLinks = APPROVAL_TABS.map((item) => ({
      label: `${item.label} (${tabCounts[item.key]})`,
      href: `/admin/approvals?tab=${item.key}`,
      onClick: () => dispatchApprovalTab(item.key),
      active: approvalTab === item.key,
      current: approvalTab === item.key
    }));
  } else if (isSettings) {
    pageLinks = SETTINGS_ANCHORS.map((item) => ({
      label: item.label,
      href: `#${item.id}`,
      onClick: () => scrollToAnchor(item.id),
      active: false,
      current: false
    }));
  } else {
    pageLinks = OVERVIEW_ANCHORS.map((item) => ({
      label: item.label,
      href: `#${item.id}`,
      onClick: () => scrollToAnchor(item.id),
      active: false,
      current: false
    }));
  }

  const action = isCustomers ? (
    <button className="btn btn-primary" type="button" onClick={exportList}>
      Export list
    </button>
  ) : isApprovals ? (
    <button className="btn btn-primary" type="button" onClick={dispatchApprovalExport}>
      Export
    </button>
  ) : (
    <Link className="btn btn-primary" href="/admin/approvals">
      Review approvals ({pendingApprovals})
    </Link>
  );

  return (
    <DashboardShell
      links={links}
      current={pathname}
      pageLinks={pageLinks}
      pageLinksLabel={pageLinksLabel}
      action={action}
    >
      {children}
    </DashboardShell>
  );
}
