'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAppDispatch } from '@/src/app/hooks';
import { showToast } from '@/src/features/ui/uiSlice';
import { useGetCustomersQuery } from '@/src/features/customers/api';
import { formatMoney } from '@/src/lib/money';
import { formatDate } from '@/src/lib/dates';
import { ACCOUNT_TYPE_LABEL } from '@/src/lib/constants';
import type { CustomerDTO } from '@/src/lib/types';
import { Card, Dropdown, EmptyState, ErrorBanner, PageHeader, SkeletonBlock, StatCard } from './ui';
import { AddCustomerDialog } from './AddCustomerDialog';
import { CustomerDrawer } from './CustomerDrawer';
import { customerStatus, customerStatusLabel, initials, StatusPill } from './AdminShared';
import { useCustomerExportSignal, useCustomerFilterSignal, useDebouncedValue, type CustomerQuickFilter } from './navigation';

const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'All statuses' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'UNDER_REVIEW', label: 'Under review' },
  { value: 'INACTIVE', label: 'Inactive' },
  { value: 'BLOCKED', label: 'Blocked' }
];

const ACCOUNT_OPTIONS = [
  { value: 'ALL', label: 'All account types' },
  { value: 'SAVINGS', label: 'Savings' },
  { value: 'CURRENT', label: 'Current' },
  { value: 'BUSINESS', label: 'Business' }
];

const QUICK_FILTER_TO_STATUS: Record<CustomerQuickFilter, string> = {
  ALL: 'ALL',
  ACTIVE: 'ACTIVE',
  UNDER_REVIEW: 'UNDER_REVIEW',
  BLOCKED: 'BLOCKED'
};

export function AdminCustomers() {
  const dispatch = useAppDispatch();
  const filterSignal = useCustomerFilterSignal();
  const exportSignal = useCustomerExportSignal();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search);
  const [status, setStatus] = useState('ALL');
  const [accountType, setAccountType] = useState('ALL');
  const [page, setPage] = useState(1);
  const [addOpen, setAddOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    setStatus(QUICK_FILTER_TO_STATUS[filterSignal.filter]);
    setPage(1);
  }, [filterSignal.id, filterSignal.filter]);

  useEffect(() => {
    if (exportSignal > 0) dispatch(showToast('Customer list exported'));
  }, [exportSignal, dispatch]);

  const queryArgs = useMemo(
    () => ({
      page,
      pageSize: PAGE_SIZE,
      search: debouncedSearch || undefined,
      status: status === 'ALL' || status === 'UNDER_REVIEW' ? undefined : status,
      verification: status === 'UNDER_REVIEW' ? 'PENDING' : undefined,
      accountType: accountType === 'ALL' ? undefined : accountType
    }),
    [page, debouncedSearch, status, accountType]
  );

  const { data, isLoading, isError, refetch, isFetching } = useGetCustomersQuery(queryArgs as never);
  const { data: totalData } = useGetCustomersQuery({ pageSize: 1 } as never);
  const { data: reviewData } = useGetCustomersQuery({ verification: 'PENDING', pageSize: 1 } as never);
  const { data: activeData } = useGetCustomersQuery({ status: 'ACTIVE', pageSize: 1 } as never);
  const { data: blockedData } = useGetCustomersQuery({ status: 'BLOCKED', pageSize: 1 } as never);

  const customers = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;
  const filtersActive = Boolean(search || status !== 'ALL' || accountType !== 'ALL');

  const resetAndRefresh = () => {
    setSearch('');
    setStatus('ALL');
    setAccountType('ALL');
    setPage(1);
    refetch();
  };

  const balanceFor = (customer: CustomerDTO) => (customer.accounts ?? []).reduce((sum, account) => sum + account.balanceCents, 0);

  return (
    <div className="mx-auto w-full max-w-[1160px] space-y-4">
      <PageHeader
        title="Customers"
        description="Search, review and manage every customer account."
        action={
          <button
            className="inline-flex h-11 items-center gap-3 rounded-full bg-bg pl-[9px] pr-[23px] text-base font-semibold text-white transition-all duration-300 ease-brand hover:-translate-y-[3px] hover:shadow-overlay"
            type="button"
            onClick={() => setAddOpen(true)}
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue text-lg leading-none">+</span>
            Add customer
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total customers" value={(totalData?.total ?? 0).toLocaleString()} />
        <StatCard label="Under review" value={(reviewData?.total ?? 0).toLocaleString()} />
        <StatCard label="Active" value={(activeData?.total ?? 0).toLocaleString()} />
        <StatCard label="Blocked" value={(blockedData?.total ?? 0).toLocaleString()} />
      </div>

      <Card className="surface overflow-hidden p-0">
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-6">
          <input
            className="input min-w-[260px] flex-[2]"
            placeholder="Search by name, email or account number"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
          <div className="w-[190px]">
            <Dropdown value={status} onChange={(value) => { setStatus(value); setPage(1); }} options={STATUS_OPTIONS} ariaLabel="Status" />
          </div>
          <div className="w-[210px]">
            <Dropdown value={accountType} onChange={(value) => { setAccountType(value); setPage(1); }} options={ACCOUNT_OPTIONS} ariaLabel="Account type" />
          </div>
          {filtersActive ? (
            <button className="btn btn-ghost btn-sm" type="button" onClick={resetAndRefresh}>Clear filters</button>
          ) : null}
        </div>

        {isError ? (
          <div className="p-6"><ErrorBanner message="We couldn’t load customers" onRetry={() => refetch()} /></div>
        ) : isLoading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 8 }).map((_, index) => <SkeletonBlock key={index} className="h-12 w-full" />)}
          </div>
        ) : customers.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="No customers match these filters. Clear the search to see everyone."
              message={!filtersActive ? 'No customers yet.' : undefined}
              action={filtersActive ? <button className="btn btn-ghost btn-sm" onClick={resetAndRefresh}>Clear filters</button> : undefined}
            />
          </div>
        ) : (
          <div className={`table-wrap transition-opacity duration-200 ${isFetching ? 'opacity-60' : 'opacity-100'}`}>
            <table className="table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Account type</th>
                  <th className="text-right">Balance</th>
                  <th>Joined</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((customer) => {
                  const currentStatus = customerStatus(customer);
                  const firstAccount = customer.accounts?.[0];
                  return (
                    <tr key={customer.id}>
                      <td>
                        <span className="row-marker" />
                        <span className="flex items-center gap-3">
                          <span className="avatar">{initials(customer.name)}</span>
                          <span>
                            <span className="block font-semibold text-ink">{customer.name}</span>
                            <span className="block text-[13px] muted">{customer.email}</span>
                          </span>
                        </span>
                      </td>
                      <td>{firstAccount ? ACCOUNT_TYPE_LABEL[firstAccount.type] ?? firstAccount.type : '—'}</td>
                      <td className="text-right tabular font-semibold">{formatMoney(balanceFor(customer))}</td>
                      <td className="tabular">{formatDate(customer.registeredAt)}</td>
                      <td><StatusPill status={currentStatus} label={customerStatusLabel(customer)} /></td>
                      <td className="text-right">
                        <button className="btn btn-ghost btn-sm" type="button" onClick={() => setSelectedId(customer.id)}>View</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!isLoading && !isError ? (
          <div className="flex flex-col gap-3 border-t border-line px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[13px] muted">Showing {customers.length} of {total.toLocaleString()} customers</p>
            <div className="flex items-center gap-2">
              <button className="btn btn-ghost btn-sm" type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button>
              <button className="btn btn-primary btn-sm" type="button" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>Next</button>
            </div>
          </div>
        ) : null}
      </Card>

      <AddCustomerDialog open={addOpen} onClose={() => setAddOpen(false)} onAdded={resetAndRefresh} />
      <CustomerDrawer customerId={selectedId} onClose={() => setSelectedId(null)} onChanged={() => refetch()} />
    </div>
  );
}
