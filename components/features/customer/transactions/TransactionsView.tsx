'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { formatDate } from '@/src/lib/dates';
import { formatAccountNumber, formatMoney } from '@/src/lib/money';
import type { TransactionDTO } from '@/src/lib/types';
import { useAppDispatch } from '@/src/app/hooks';
import { showToast } from '@/src/features/ui/uiSlice';
import { useCustomerAccounts, useCustomerTransactions } from '@/components/features/customer/shared/api';
import {
  CUSTOMER_LINKS,
  STATUS_OPTIONS,
  sumCents,
  transactionAmount,
  transactionParty,
  transactionTypeLabel
} from '@/components/features/customer/shared/data';
import {
  Card,
  CustomerDropdown,
  CustomerShell,
  Drawer,
  ErrorMessage,
  FormError,
  InfoLine,
  Modal,
  SkeletonLine,
  StatCard,
  StatGrid,
  StatusBadge
} from '@/components/features/customer/shared/ui';

type Tab = 'all' | 'Deposit' | 'Withdrawal' | 'Transfer';
type ExportFormat = 'csv' | 'pdf';

const TAB_TYPES: Record<Tab, string | undefined> = {
  all: undefined,
  Deposit: 'DEPOSIT',
  Withdrawal: 'WITHDRAWAL',
  Transfer: 'FUND_TRANSFER'
};

const TABS: Array<{ label: string; value: Tab }> = [
  { label: 'All', value: 'all' },
  { label: 'Deposits', value: 'Deposit' },
  { label: 'Withdrawals', value: 'Withdrawal' },
  { label: 'Transfers', value: 'Transfer' }
];

const PERIOD_OPTIONS = [
  { value: 'all', label: 'All time' },
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' }
];

const STATUS_FILTER_OPTIONS = [{ value: '', label: 'All statuses' }, ...STATUS_OPTIONS];
const PAGE_SIZE = 8;

function displayType(type: string) {
  return type === 'FUND_TRANSFER' ? 'Transfer' : transactionTypeLabel(type);
}

function periodStart(period: string) {
  if (period === 'all') return undefined;
  const date = new Date();
  date.setDate(date.getDate() - Number(period));
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

function partyInitials(value: string) {
  const cleaned = value.replace(/[^a-zA-Z0-9 ]/g, ' ').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  return parts.slice(0, 2).map((part) => part.charAt(0).toUpperCase()).join('') || 'TX';
}

function tabFromType(value: string | null) {
  if (!value) return { tab: 'all' as Tab, extraType: '' };
  const key = value.trim().toUpperCase();
  if (key === 'DEPOSIT' || key === 'DEPOSITS') return { tab: 'Deposit' as Tab, extraType: '' };
  if (key === 'WITHDRAWAL' || key === 'WITHDRAWALS') return { tab: 'Withdrawal' as Tab, extraType: '' };
  if (key === 'TRANSFER' || key === 'TRANSFERS' || key === 'FUND_TRANSFER') return { tab: 'Transfer' as Tab, extraType: '' };
  return { tab: 'all' as Tab, extraType: value };
}

function LoadingRows() {
  return (
    <>
      {Array.from({ length: PAGE_SIZE }, (_, index) => (
        <tr key={index}>
          {Array.from({ length: 5 }, (_, cell) => (
            <td key={cell}><SkeletonLine className="h-4 w-full" /></td>
          ))}
        </tr>
      ))}
    </>
  );
}

export default function TransactionsView() {
  const dispatch = useAppDispatch();
  const autoOpened = useRef<string | null>(null);
  const [tab, setTab] = useState<Tab>('all');
  const [extraType, setExtraType] = useState('');
  const [search, setSearch] = useState('');
  const [period, setPeriod] = useState('all');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<TransactionDTO | null>(null);
  const [copyError, setCopyError] = useState('');
  const [exportOpen, setExportOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('csv');

  const accountsResult = useCustomerAccounts();
  const accounts = accountsResult.accounts;
  const effectiveType = extraType || TAB_TYPES[tab];

  const query = useMemo(
    () => ({
      search: search || undefined,
      type: effectiveType || undefined,
      status: status || undefined,
      from: periodStart(period),
      page,
      pageSize: PAGE_SIZE
    }),
    [search, effectiveType, status, period, page]
  );
  const statsQuery = useMemo(
    () => ({
      search: search || undefined,
      type: effectiveType || undefined,
      status: status || undefined,
      from: periodStart(period),
      page: 1,
      pageSize: 100
    }),
    [search, effectiveType, status, period]
  );
  const transactionsResult = useCustomerTransactions(query);
  const statsResult = useCustomerTransactions(statsQuery);

  const rows = transactionsResult.rows;
  const total = transactionsResult.total;
  const totalPages = Math.max(1, transactionsResult.totalPages);
  const statsRows = statsResult.rows;
  const moneyIn = sumCents(statsRows.filter((item) => item.status !== 'FAILED' && item.direction === 'IN').map((item) => item.amountCents));
  const moneyOut = sumCents(statsRows.filter((item) => item.status !== 'FAILED' && item.direction === 'OUT').map((item) => item.amountCents));
  const stats = [
    { label: 'Transactions', value: String(statsResult.total || statsRows.length) },
    { label: 'Money in', value: formatMoney(moneyIn) },
    { label: 'Money out', value: formatMoney(-moneyOut) },
    { label: 'Pending', value: String(statsRows.filter((item) => item.status === 'PENDING').length) }
  ];
  const loading = accountsResult.isLoading || transactionsResult.isLoading || statsResult.isLoading;
  const failed = accountsResult.isError || transactionsResult.isError || statsResult.isError;
  const hasFilters = Boolean(search || status || period !== 'all' || tab !== 'all' || extraType);
  const showingFrom = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const showingTo = (page - 1) * PAGE_SIZE + rows.length;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const txn = params.get('txn');
    if (txn) setSearch(txn);
    const requested = tabFromType(params.get('type'));
    setTab(requested.tab);
    setExtraType(requested.extraType);
  }, []);

  useEffect(() => {
    setPage(1);
  }, [search, effectiveType, status, period]);

  useEffect(() => {
    if (!search || autoOpened.current === search) return;
    const match = rows.find((item) => item.id === search);
    if (match) {
      autoOpened.current = search;
      setSelected(match);
    }
  }, [rows, search]);

  const clearFilters = () => {
    setTab('all');
    setExtraType('');
    setSearch('');
    setPeriod('all');
    setStatus('');
    setPage(1);
  };

  const copyTransactionId = async () => {
    if (!selected) return;
    try {
      await navigator.clipboard.writeText(selected.id);
      setCopyError('');
      dispatch(showToast('Transaction ID copied'));
    } catch {
      setCopyError('Copy failed. Select the transaction ID and copy it manually.');
    }
  };

  const exportHref = () => {
    const params = new URLSearchParams();
    if (effectiveType) params.set('type', effectiveType);
    if (status) params.set('status', status);
    if (period !== 'all') params.set('period', period);
    if (search) params.set('search', search);
    params.set('format', exportFormat);
    return `/api/statements/export?${params.toString()}`;
  };

  const retry = () => {
    accountsResult.refetch?.();
    transactionsResult.refetch?.();
    statsResult.refetch?.();
  };

  const pageLinks = TABS.map((item) => ({
    label: item.label,
    active: tab === item.value,
    onClick: () => {
      setTab(item.value);
      setExtraType('');
    }
  }));

  const selectedAmount = selected ? transactionAmount(selected) : 0;
  const selectedAccount = selected
    ? (selectedAmount > 0 ? selected.toAccountNumber : selected.fromAccountNumber)
    : null;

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
        <div className="reveal">
          <h1 className="text-[32px] font-bold leading-tight tracking-tight">Transactions</h1>
          <p className="mt-2 text-[17px] text-ink-muted">Every deposit, withdrawal and transfer on your accounts.</p>
        </div>
        <Link
          href="/customer/payments"
          className="reveal inline-flex h-11 items-center gap-3 rounded-full bg-bg py-1 pl-2 pr-6 text-[16px] font-semibold text-white transition-transform duration-300 ease-brand hover:-translate-y-0.5"
          style={{ animationDelay: '.08s' }}
        >
          <span className="grid h-7 w-7 place-items-center rounded-full bg-blue text-xl leading-none">+</span>
          New transfer
        </Link>
      </div>

      {failed ? (
        <div className="mb-4">
          <ErrorMessage message="We couldn’t load your transactions" onRetry={retry} />
        </div>
      ) : null}

      <StatGrid>
        {loading
          ? Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="reveal" style={{ animationDelay: `${index * 0.1}s` }}>
                <div className="stat-card">
                  <SkeletonLine className="h-3 w-24" />
                  <SkeletonLine className="mt-4 h-8 w-32" />
                </div>
              </div>
            ))
          : stats.map((item, index) => (
              <div key={item.label} className="reveal" style={{ animationDelay: `${index * 0.1}s` }}>
                <StatCard label={item.label} value={item.value} />
              </div>
            ))}
      </StatGrid>

      <div className="reveal" style={{ animationDelay: '.2s' }}>
        <Card className="mt-4 p-5 sm:p-6">
          <div className="flex flex-wrap gap-3">
            <div className="relative min-w-[240px] flex-[2]">
              <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted" />
              <input
                className="input pl-11"
                type="search"
                placeholder="Search by transaction ID or reference"
                aria-label="Search by transaction ID or reference"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <CustomerDropdown
              value={period}
              onChange={setPeriod}
              options={PERIOD_OPTIONS}
              className="min-w-[170px] flex-1 sm:max-w-[200px]"
              ariaLabel="Date filter"
            />
            <CustomerDropdown
              value={status}
              onChange={setStatus}
              options={STATUS_FILTER_OPTIONS}
              className="min-w-[170px] flex-1 sm:max-w-[200px]"
              ariaLabel="Status filter"
            />
            {hasFilters ? (
              <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>Clear</button>
            ) : null}
          </div>

          <div className="table-wrap mt-4">
            <table className="table min-w-[720px]">
              <thead>
                <tr>
                  <th>Transaction</th>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th className="text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <LoadingRows />
                ) : (
                  rows.map((transaction) => {
                    const amount = transactionAmount(transaction);
                    const party = transactionParty(transaction, accounts, amount > 0 ? 'from' : 'to');
                    return (
                      <tr
                        key={transaction.id}
                        tabIndex={0}
                        className="cursor-pointer"
                        onClick={() => {
                          setSelected(transaction);
                          setCopyError('');
                        }}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            setSelected(transaction);
                            setCopyError('');
                          }
                        }}
                      >
                        <td className="relative">
                          <span className="row-marker" />
                          <div className="flex items-center gap-3">
                            <span className="avatar">{partyInitials(party)}</span>
                            <span>
                              <span className="block font-semibold text-ink">{transaction.description}</span>
                              <span className="tabular mt-0.5 block text-[13px] text-ink-muted">{transaction.id}</span>
                            </span>
                          </div>
                        </td>
                        <td>{formatDate(transaction.createdAt, 'MMM d, yyyy')}</td>
                        <td>{displayType(transaction.type)}</td>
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
                  })
                )}
              </tbody>
            </table>
          </div>

          {!loading && !rows.length ? (
            <div className="py-12 text-center text-[13px] text-ink-muted">
              <b className="mb-1.5 block text-[17px] text-ink">No transactions found</b>
              {hasFilters ? 'Try a different ID, date range or status.' : 'Transactions will appear here once money moves.'}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-4 text-[13px] text-ink-muted">
            <span>{total ? `Showing ${showingFrom}–${showingTo} of ${total} transactions` : '0 transactions'}</span>
            <div className="flex gap-2">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={page >= totalPages}
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              >
                Next
              </button>
            </div>
          </div>
        </Card>
      </div>

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Receipt"
        footer={
          selected && (selected.status === 'COMPLETED' || selected.status === 'REVERSED') ? (
            <div className="flex flex-wrap gap-2">
              <a
                className="btn btn-primary"
                href={`/api/transactions/${encodeURIComponent(selected.id)}/receipt`}
                download
                onClick={() => dispatch(showToast('Receipt downloaded'))}
              >
                Download receipt (PDF)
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
            <div className="dark-card rounded-panel p-6">
              <p className="text-[13px] text-muted-d">{selected.description}</p>
              <p className="tabular mt-2 text-[30px] font-bold leading-tight text-white">
                {selectedAmount > 0 ? '+' : '−'}{formatMoney(Math.abs(selectedAmount))}
              </p>
              <div className="mt-3"><StatusBadge status={selected.status} className="bg-white/15 text-white" /></div>
            </div>
            <div className="mt-4">
              <InfoLine
                label="Transaction ID"
                value={
                  <span className="flex items-center gap-2">
                    <span className="tabular font-semibold">{selected.id}</span>
                    <button type="button" className="text-[13px] font-semibold text-blue" onClick={copyTransactionId}>Copy</button>
                  </span>
                }
              />
              <FormError message={copyError} />
              <InfoLine label="Date" value={formatDate(selected.createdAt, 'MMM d, yyyy')} />
              <InfoLine label="Type" value={displayType(selected.type)} />
              <InfoLine label={selectedAmount > 0 ? 'From' : 'To'} value={transactionParty(selected, accounts, selectedAmount > 0 ? 'from' : 'to')} />
              <InfoLine label="Account" value={selectedAccount ? formatAccountNumber(selectedAccount) : '—'} />
              <InfoLine label="Fee" value={formatMoney(selected.feeCents)} />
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
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-ghost" onClick={() => setExportOpen(false)}>Cancel</button>
            <a
              className="btn btn-primary"
              href={exportHref()}
              download
              onClick={() => {
                setExportOpen(false);
                dispatch(showToast('Statement exported'));
              }}
            >
              Export statement
            </a>
          </div>
        }
      >
        <p className="text-ink-muted">Choose a format. The statement includes the transactions that match your current filters.</p>
        <div className="mt-5 grid gap-2.5">
          {(['csv', 'pdf'] as ExportFormat[]).map((format) => (
            <label
              key={format}
              className={`flex cursor-pointer items-center gap-3 rounded-full border px-4 py-3 font-semibold transition-colors ${
                exportFormat === format ? 'border-blue bg-blue-t text-blue-d' : 'border-line text-ink hover:bg-[#f1f6fd]'
              }`}
            >
              <input
                type="radio"
                name="format"
                value={format}
                checked={exportFormat === format}
                onChange={() => setExportFormat(format)}
                className="accent-blue"
              />
              {format === 'csv' ? 'CSV spreadsheet' : 'PDF document'}
            </label>
          ))}
        </div>
        <p className="mt-4 text-[13px] text-ink-muted">{total} transactions will be included.</p>
      </Modal>
    </CustomerShell>
  );
}
