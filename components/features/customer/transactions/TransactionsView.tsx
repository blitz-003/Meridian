'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { formatDate } from '@/src/lib/dates';
import { formatMoney } from '@/src/lib/money';
import type { TransactionDTO } from '@/src/lib/types';
import { useAppDispatch } from '@/src/app/hooks';
import { showToast } from '@/src/features/ui/uiSlice';
import {
  accountOptionLabel,
  monthStartInputValue,
  useCustomerAccounts,
  useCustomerRequests,
  useCustomerTransactions
} from '@/components/features/customer/shared/api';
import {
  CUSTOMER_LINKS,
  STATUS_OPTIONS,
  TRANSACTION_TYPE_OPTIONS,
  transactionAmount,
  transactionParty,
  transactionTypeLabel,
  sumCents
} from '@/components/features/customer/shared/data';
import {
  Card,
  CustomerDropdown,
  CustomerShell,
  StatCard,
  Drawer,
  EmptyMessage,
  ErrorMessage,
  FormError,
  InfoLine,
  Modal,
  SkeletonLine,
  StatGrid,
  StatusBadge,
  TogglePair
} from '@/components/features/customer/shared/ui';

type QuickFilter = 'all' | 'in' | 'out' | 'pending';
type ExportFormat = 'pdf' | 'csv';

function LoadingRow() {
  return (
    <tr>
      {Array.from({ length: 6 }, (_, index) => (
        <td key={index}><SkeletonLine className="h-4 w-full" /></td>
      ))}
    </tr>
  );
}

export default function TransactionsView() {
  const dispatch = useAppDispatch();
  const autoOpened = useRef<string | null>(null);
  const [accountId, setAccountId] = useState('');
  const [quick, setQuick] = useState<QuickFilter>('all');
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<TransactionDTO | null>(null);
  const [copyError, setCopyError] = useState('');
  const [exportOpen, setExportOpen] = useState(false);
  const [exportAccount, setExportAccount] = useState('');
  const [exportPeriod, setExportPeriod] = useState('this-month');
  const [exportFormat, setExportFormat] = useState<ExportFormat>('pdf');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  const accountsResult = useCustomerAccounts();
  const requestsResult = useCustomerRequests({ pageSize: 100 });
  const accounts = accountsResult.accounts;

  const statsResult = useCustomerTransactions({
    accountId: accountId || undefined,
    from: monthStartInputValue(),
    pageSize: 100
  });

  const effectiveStatus = quick === 'pending' ? 'PENDING' : status || undefined;
  const query = useMemo(
    () => ({
      accountId: accountId || undefined,
      search: search || undefined,
      type: type || undefined,
      status: effectiveStatus,
      from: from || undefined,
      to: to || undefined,
      direction: quick === 'in' ? 'IN' : quick === 'out' ? 'OUT' : undefined,
      page,
      pageSize: 10
    }),
    [accountId, search, type, effectiveStatus, from, to, quick, page]
  );
  const transactionsResult = useCustomerTransactions(query);

  const rows = transactionsResult.rows;
  const total = transactionsResult.total;
  const totalPages = Math.max(1, transactionsResult.totalPages);
  const statsRows = statsResult.rows;
  const moneyIn = sumCents(statsRows.filter((item) => item.status === 'COMPLETED' && item.direction === 'IN').map((item) => item.amountCents));
  const moneyOut = sumCents(statsRows.filter((item) => item.status === 'COMPLETED' && item.direction === 'OUT').map((item) => item.amountCents));
  const monthCount = statsRows.filter((item) => item.status === 'COMPLETED').length;
  const pendingCount =
    statsRows.filter((item) => item.status === 'PENDING').length + requestsResult.pendingCount;

  const hasFilters = Boolean(accountId || search || type || status || from || to || quick !== 'all');
  const loading = accountsResult.isLoading || transactionsResult.isLoading || statsResult.isLoading;
  const failed = accountsResult.isError || transactionsResult.isError || statsResult.isError;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const txn = params.get('txn');
    if (txn) setSearch(txn);
    const requestedType = params.get('type');
    if (requestedType) setType(requestedType);
  }, []);

  useEffect(() => {
    setPage(1);
  }, [accountId, quick, search, type, status, from, to]);

  useEffect(() => {
    if (!search || autoOpened.current === search) return;
    const match = rows.find((item) => item.id === search);
    if (match) {
      autoOpened.current = search;
      setSelected(match);
    }
  }, [rows, search]);

  const clearFilters = () => {
    setAccountId('');
    setQuick('all');
    setSearch('');
    setType('');
    setStatus('');
    setFrom('');
    setTo('');
    setPage(1);
  };

  const copyReference = async () => {
    if (!selected) return;
    try {
      await navigator.clipboard.writeText(selected.reference);
      setCopyError('');
      dispatch(showToast('Reference copied'));
    } catch {
      setCopyError('Copy failed. Select the reference and copy it manually.');
    }
  };

  const exportHref = () => {
    const params = new URLSearchParams();
    if (exportAccount) params.set('accountId', exportAccount);
    params.set('period', exportPeriod === 'custom' ? 'custom' : exportPeriod);
    if (exportPeriod === 'custom') {
      if (customFrom) params.set('from', customFrom);
      if (customTo) params.set('to', customTo);
    }
    params.set('format', exportFormat);
    return `/api/statements/export?${params.toString()}`;
  };

  const retry = () => {
    accountsResult.refetch?.();
    transactionsResult.refetch?.();
    statsResult.refetch?.();
  };

  const pageLinks = [
    { label: 'All', onClick: () => setQuick('all'), active: quick === 'all' },
    { label: 'Money in', onClick: () => setQuick('in'), active: quick === 'in' },
    { label: 'Money out', onClick: () => setQuick('out'), active: quick === 'out' },
    { label: 'Pending', onClick: () => setQuick('pending'), active: quick === 'pending' }
  ];

  const pageNumbers = Array.from({ length: Math.min(totalPages, 7) }, (_, index) => index + 1);
  const showingFrom = total === 0 ? 0 : (page - 1) * 10 + 1;
  const showingTo = Math.min(total, page * 10);

  return (
    <CustomerShell
      links={CUSTOMER_LINKS}
      current="/customer/transactions"
      pageLinks={pageLinks}
      action={
        <button type="button" className="btn btn-primary" onClick={() => setExportOpen(true)}>
          Export statement
        </button>
      }
    >
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[32px] font-bold leading-tight tracking-tight">Transactions</h1>
          <p className="mt-1 text-[17px] text-ink-muted">Every payment in and out of your accounts.</p>
        </div>
        <CustomerDropdown
          value={accountId}
          onChange={setAccountId}
          options={[
            { value: '', label: 'All accounts' },
            ...accounts.map((account) => ({ value: account.id, label: accountOptionLabel(account) }))
          ]}
          placeholder="All accounts"
          className="w-full sm:w-[320px]"
        />
      </div>

      {failed ? (
        <div className="mb-4">
          <ErrorMessage message="We couldn’t load your transactions" onRetry={retry} />
        </div>
      ) : null}

      <StatGrid>
        {loading ? (
          <>
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="stat-card">
                <SkeletonLine className="h-3 w-24" />
                <SkeletonLine className="mt-4 h-8 w-32" />
                <SkeletonLine className="mt-3 h-3 w-28" />
              </div>
            ))}
          </>
        ) : (
          <>
            <StatCard label="Money in" value={formatMoney(moneyIn)} caption="This month" />
            <StatCard label="Money out" value={formatMoney(moneyOut)} caption="This month" />
            <StatCard label="Transactions" value={String(monthCount)} caption="This month" />
            <StatCard label="Pending" value={String(pendingCount)} caption="Awaiting approval" />
          </>
        )}
      </StatGrid>

      <Card className="mt-4 p-6">
        <div className="flex flex-wrap gap-2.5">
          <div className="relative min-w-[220px] flex-[2] sm:max-w-md">
            <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted" />
            <input
              className="input pl-11"
              placeholder="Search by transaction ID"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <CustomerDropdown
            value={type}
            onChange={setType}
            options={[{ value: '', label: 'All types' }, ...TRANSACTION_TYPE_OPTIONS]}
            className="min-w-[160px] flex-1"
          />
          <CustomerDropdown
            value={status}
            onChange={setStatus}
            options={[{ value: '', label: 'All statuses' }, ...STATUS_OPTIONS]}
            className="min-w-[160px] flex-1"
          />
          <input className="input min-w-[150px] flex-1" type="date" value={from} onChange={(event) => setFrom(event.target.value)} aria-label="From date" />
          <input className="input min-w-[150px] flex-1" type="date" value={to} onChange={(event) => setTo(event.target.value)} aria-label="To date" />
          {hasFilters ? (
            <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>Clear filters</button>
          ) : null}
        </div>

        {loading ? (
          <div className="table-wrap mt-5">
            <table className="table min-w-[720px]">
              <thead>
                <tr>
                  <th>Transaction ID</th><th>Description</th><th>Type</th><th>Date</th><th>Status</th><th className="text-right">Amount</th>
                </tr>
              </thead>
              <tbody>{Array.from({ length: 10 }, (_, index) => <LoadingRow key={index} />)}</tbody>
            </table>
          </div>
        ) : rows.length ? (
          <>
            <div className="table-wrap mt-5 animate-[fadeIn_.25s_var(--ease)_both]">
              <table className="table min-w-[720px]">
                <thead>
                  <tr>
                    <th>Transaction ID</th><th>Description</th><th>Type</th><th>Date</th><th>Status</th><th className="text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((transaction) => {
                    const amount = transactionAmount(transaction);
                    const party = transactionParty(transaction, accounts, amount < 0 ? 'to' : 'from');
                    return (
                      <tr key={transaction.id} className="cursor-pointer" onClick={() => { setSelected(transaction); setCopyError(''); }}>
                        <td className="relative tabular font-semibold text-ink">
                          <span className="row-marker" />
                          {transaction.id}
                        </td>
                        <td>
                          <span className="font-medium text-ink">{transaction.description}</span>
                          <span className="mt-0.5 block text-[13px] text-ink-muted">{party}</span>
                        </td>
                        <td>{transactionTypeLabel(transaction.type)}</td>
                        <td>{formatDate(transaction.createdAt)}</td>
                        <td><StatusBadge status={transaction.status} /></td>
                        <td
                          className={`tabular text-right font-semibold ${
                            transaction.status === 'FAILED'
                              ? 'text-ink-muted line-through decoration-1'
                              : amount > 0
                                ? 'text-[#1f7a45]'
                                : 'text-ink'
                          }`}
                        >
                          {amount > 0 ? '+' : '−'}{formatMoney(Math.abs(amount))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[13px] text-ink-muted">
                Showing {showingFrom}–{showingTo} of {total} transactions
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  Previous
                </button>
                {pageNumbers.map((number) => (
                  <button
                    key={number}
                    type="button"
                    className={`btn btn-sm ${
                      number === page ? 'bg-blue-tint text-blue-dark' : 'border border-line bg-white text-ink-muted'
                    }`}
                    onClick={() => setPage(number)}
                  >
                    {number}
                  </button>
                ))}
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="py-10 text-center">
            <EmptyMessage
              message={
                hasFilters
                  ? 'No transactions match these filters.'
                  : 'No transactions yet. Money you send or receive will show up here.'
              }
              action={hasFilters ? <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>Clear filters</button> : undefined}
            />
          </div>
        )}
      </Card>

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Transaction details"
        footer={
          selected && (selected.status === 'COMPLETED' || selected.status === 'REVERSED') ? (
            <div className="flex flex-wrap gap-3">
              <a
                className="btn btn-primary"
                href={`/api/transactions/${encodeURIComponent(selected.id)}/receipt`}
                download
                onClick={() => dispatch(showToast('Receipt downloaded'))}
              >
                Download receipt
              </a>
              <button type="button" className="btn btn-ghost" onClick={() => setSelected(null)}>Close</button>
            </div>
          ) : (
            <button type="button" className="btn btn-ghost" onClick={() => setSelected(null)}>Close</button>
          )
        }
      >
        {selected ? (
          <div className="animate-[fadeIn_.6s_var(--ease)_both]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[13px] text-ink-muted">{transactionTypeLabel(selected.type)}</p>
                <p className="tabular mt-2 text-[34px] font-bold">
                  {transactionAmount(selected) > 0 ? '+' : '−'}{formatMoney(Math.abs(selected.amountCents))}
                </p>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelected(null)}>Close</button>
            </div>
            <div className="mt-3"><StatusBadge status={selected.status} /></div>

            {selected.status === 'PENDING' ? (
              <p className="mt-4 rounded-option bg-[#fdf2dc] px-4 py-3 text-[13px] text-[#8a5a00]">
                Waiting for approval by the bank.
              </p>
            ) : null}
            {selected.status === 'FAILED' ? (
              <p className="mt-4 rounded-option bg-[#fbe6e6] px-4 py-3 text-[13px] text-[#a42a2a]">
                {selected.failureReason ?? 'This payment didn’t go through, so no money moved.'}
              </p>
            ) : null}
            {selected.status === 'REVERSED' && selected.reversedAt ? (
              <p className="mt-4 rounded-option bg-canvas px-4 py-3 text-[13px] text-ink-muted">
                This transaction was reversed on {formatDate(selected.reversedAt)}.
              </p>
            ) : null}

            <div className="mt-6">
              <div className="info-row">
                <span className="info-label">Transaction ID</span>
                <span className="flex items-center gap-2">
                  <span className="tabular font-semibold">{selected.id}</span>
                  <button type="button" className="text-[13px] font-semibold text-blue" onClick={copyReference}>Copy</button>
                </span>
              </div>
              <FormError message={copyError} />
              <InfoLine label="Type" value={transactionTypeLabel(selected.type)} />
              <InfoLine label="From account" value={transactionParty(selected, accounts, 'from')} />
              <InfoLine label="To account" value={transactionParty(selected, accounts, 'to')} />
              <InfoLine label="Fee" value={formatMoney(selected.feeCents)} />
              <InfoLine label="Date and time" value={formatDate(selected.createdAt, 'dd MMM yyyy, HH:mm')} />
              <InfoLine label="Description" value={selected.description} />
              <InfoLine label="Reference" value={selected.reference || '—'} />
            </div>
          </div>
        ) : null}
      </Drawer>

      <Modal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        title="Export statement"
        footer={
          <div className="flex justify-end gap-3">
            <button type="button" className="btn btn-ghost" onClick={() => setExportOpen(false)}>Cancel</button>
            <a
              className="btn btn-primary"
              href={exportHref()}
              download
              onClick={() => {
                dispatch(showToast('Statement downloaded'));
                setExportOpen(false);
              }}
            >
              Download
            </a>
          </div>
        }
      >
        <p className="text-ink-muted">Choose what to include.</p>
        <div className="mt-5 grid gap-4">
          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-ink-soft">Account</label>
            <CustomerDropdown
              value={exportAccount}
              onChange={setExportAccount}
              options={[
                { value: '', label: 'All accounts' },
                ...accounts.map((account) => ({ value: account.id, label: accountOptionLabel(account) }))
              ]}
              className="w-full"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-ink-soft">Period</label>
            <CustomerDropdown
              value={exportPeriod}
              onChange={setExportPeriod}
              options={[
                { value: 'this-month', label: 'This month' },
                { value: 'last-3-months', label: 'Last 3 months' },
                { value: 'last-6-months', label: 'Last 6 months' },
                { value: 'custom', label: 'Custom range' }
              ]}
              className="w-full"
            />
          </div>
          {exportPeriod === 'custom' ? (
            <div className="grid grid-cols-2 gap-3">
              <input className="input" type="date" value={customFrom} onChange={(event) => setCustomFrom(event.target.value)} aria-label="From date" />
              <input className="input" type="date" value={customTo} onChange={(event) => setCustomTo(event.target.value)} aria-label="To date" />
            </div>
          ) : null}
          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-ink-soft">Format</label>
            <TogglePair<ExportFormat>
              value={exportFormat}
              onChange={setExportFormat}
              options={[{ value: 'pdf', label: 'PDF' }, { value: 'csv', label: 'CSV' }]}
            />
          </div>
        </div>
        <p className="mt-5 text-[13px] text-ink-muted">{total} transactions will be included.</p>
      </Modal>
    </CustomerShell>
  );
}
