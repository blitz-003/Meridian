'use client';

import { useMemo, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/src/app/hooks';
import { showToast } from '@/src/features/ui/uiSlice';
import {
  useGetTransactionQuery,
  useGetTransactionsQuery
} from '@/src/features/transactions/api';
import { useDecideRequestMutation, useGetRequestsQuery } from '@/src/features/requests/api';
import { formatAccountNumber, formatMoney } from '@/src/lib/money';
import { formatDate } from '@/src/lib/dates';
import { TRANSACTION_TYPE_LABEL } from '@/src/lib/constants';
import type { TransactionDTO } from '@/src/lib/types';
import { Dropdown, Drawer, EmptyState, ErrorBanner, Field, Skeleton } from './ui';
import { ConfirmDialog, FlagDialog, InfoRow, LoadingRows, Pagination, StatusPill, useDebouncedValue } from './StaffShared';

const PAGE_SIZE = 10;
const STAFF_LIMIT_CENTS = 1_000_000;

const TYPE_OPTIONS = [
  { value: 'ALL', label: 'All types' },
  { value: 'DEPOSIT', label: 'Deposit' },
  { value: 'WITHDRAWAL', label: 'Withdrawal' },
  { value: 'FUND_TRANSFER', label: 'Fund transfer' },
  { value: 'LOAN_DISBURSEMENT', label: 'Loan disbursement' },
  { value: 'LOAN_REPAYMENT', label: 'Loan repayment' }
];

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'All statuses' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'FAILED', label: 'Failed' },
  { value: 'REVERSED', label: 'Reversed' },
  { value: 'FLAGGED', label: 'Flagged' }
];

function titleCase(value: string) {
  return value
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function StaffTransactionsTab() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search);
  const [type, setType] = useState('ALL');
  const [status, setStatus] = useState('PENDING');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [flaggedIds, setFlaggedIds] = useState<string[]>([]);
  const [reviewedIds, setReviewedIds] = useState<string[]>([]);
  const [flagOpen, setFlagOpen] = useState(false);
  const [flagTarget, setFlagTarget] = useState<TransactionDTO | null>(null);
  const [decision, setDecision] = useState<'APPROVE' | 'REJECT' | null>(null);
  const [decisionReason, setDecisionReason] = useState('');

  const queryArgs = useMemo(
    () => ({
      page,
      pageSize: PAGE_SIZE,
      search: debouncedSearch || undefined,
      type: type === 'ALL' ? undefined : type,
      status: status === 'ALL' ? undefined : status,
      from: from || undefined,
      to: to || undefined
    }),
    [page, debouncedSearch, type, status, from, to]
  );

  const { data, isLoading, isError, refetch, isFetching } = useGetTransactionsQuery(queryArgs as never);
  const { data: requestsData } = useGetRequestsQuery({ status: 'PENDING', pageSize: 100 });
  const [decideRequest, { isLoading: deciding }] = useDecideRequestMutation();

  const transactions = data?.items ?? [];
  const selectedRow = transactions.find((item) => item.id === selectedId) ?? null;
  const { data: detail } = useGetTransactionQuery(selectedId ?? '', { skip: !selectedId });
  const current = detail ?? selectedRow;
  const historyAccountId = current?.fromAccountId ?? current?.toAccountId;
  const { data: historyData } = useGetTransactionsQuery(
    { accountId: historyAccountId, pageSize: 3 } as never,
    { skip: !historyAccountId }
  );

  const filtersActive = Boolean(search || type !== 'ALL' || status !== 'PENDING' || from || to);
  const isOwn = Boolean(current?.customerName && current.customerName === user?.name);
  const aboveLimit = Boolean(current && current.amountCents > STAFF_LIMIT_CENTS);
  const flagLabel = (item: TransactionDTO) => (flaggedIds.includes(item.id) ? 'Flagged' : titleCase(item.status));

  const clearFilters = () => {
    setSearch('');
    setType('ALL');
    setStatus('PENDING');
    setFrom('');
    setTo('');
    setPage(1);
  };

  const confirmDecision = async () => {
    if (!current || !decision) return;
    const matchingRequest = requestsData?.items.find(
      (item) =>
        item.customerName === current.customerName &&
        item.amountCents === current.amountCents &&
        item.type === current.type
    );
    try {
      await decideRequest({
        id: matchingRequest?.id ?? current.id,
        decision,
        reason: decisionReason || undefined
      }).unwrap();
      dispatch(showToast(decision === 'APPROVE' ? 'Approved. Customer notified.' : 'Rejected. Customer notified.'));
      setDecision(null);
      setDecisionReason('');
      setSelectedId(null);
      refetch();
    } catch {
      dispatch(showToast('Something went wrong. Nothing was changed.', 'error'));
    }
  };

  const confirmFlag = (_reason: string, _note: string) => {
    if (flagTarget && !flaggedIds.includes(flagTarget.id)) {
      setFlaggedIds((ids) => [...ids, flagTarget.id]);
    }
    setFlagOpen(false);
    setFlagTarget(null);
    dispatch(showToast('Flagged. The admin has been notified.'));
  };

  const markReviewed = () => {
    if (!current) return;
    if (!reviewedIds.includes(current.id)) setReviewedIds((ids) => [...ids, current.id]);
    setSelectedId(null);
    dispatch(showToast('Marked as reviewed'));
  };

  const openFlag = (item: TransactionDTO) => {
    setFlagTarget(item);
    setFlagOpen(true);
  };

  const rules: string[] = [];
  if (current && current.amountCents >= 900_000) rules.push('Large amount');
  if (current?.type === 'FUND_TRANSFER') rules.push('New recipient');
  if (current?.status === 'FAILED') rules.push('Failed attempt');

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 border-b border-line p-6">
        <div className="relative min-w-[220px] flex-1">
          <input
            className="input w-full"
            placeholder="Search by transaction ID"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
          {isFetching && !isLoading ? <Skeleton className="absolute right-4 top-4 h-4 w-4" /> : null}
        </div>
        <div className="w-[170px]">
          <Dropdown value={type} onChange={(value) => { setType(value); setPage(1); }} options={TYPE_OPTIONS} ariaLabel="Type" />
        </div>
        <div className="w-[170px]">
          <Dropdown value={status} onChange={(value) => { setStatus(value); setPage(1); }} options={STATUS_OPTIONS} ariaLabel="Status" />
        </div>
        <input className="input w-[150px]" type="date" aria-label="From date" value={from} onChange={(event) => setFrom(event.target.value)} />
        <input className="input w-[150px]" type="date" aria-label="To date" value={to} onChange={(event) => setTo(event.target.value)} />
        {filtersActive ? (
          <button className="btn btn-ghost btn-sm" type="button" onClick={clearFilters}>
            Clear filters
          </button>
        ) : null}
      </div>

      {isError ? (
        <div className="p-6">
          <ErrorBanner message="We couldn’t load transactions" onRetry={() => refetch()} />
        </div>
      ) : isLoading ? (
        <LoadingRows rows={5} />
      ) : transactions.length === 0 ? (
        <div className="p-8">
          <EmptyState
            title="Nothing waiting for review. Nice work."
            message={filtersActive ? 'No transactions match these filters.' : undefined}
            action={filtersActive ? <button className="btn btn-ghost btn-sm" onClick={clearFilters}>Clear filters</button> : undefined}
          />
        </div>
      ) : (
        <div className={`table-wrap transition-opacity duration-200 ${isFetching ? 'opacity-60' : 'opacity-100'}`}>
          <table className="table">
            <thead>
              <tr>
                <th>Transaction ID</th>
                <th>Type</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Status</th>
                <th className="text-right">Amount</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((item) => (
                <tr key={item.id}>
                  <td className="tabular font-semibold">
                    <span className="row-marker" />
                    {item.id}
                  </td>
                  <td>{TRANSACTION_TYPE_LABEL[item.type] ?? titleCase(item.type)}</td>
                  <td>
                    <span className="block font-semibold text-ink">{item.customerName ?? 'Customer'}</span>
                    <span className="block text-[13px] muted tabular">
                      {formatAccountNumber(item.fromAccountNumber ?? item.toAccountNumber ?? '')}
                    </span>
                  </td>
                  <td className="tabular">{formatDate(item.createdAt)}</td>
                  <td>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill status={flaggedIds.includes(item.id) ? 'FLAGGED' : item.status} label={flagLabel(item)} />
                      {item.amountCents > STAFF_LIMIT_CENTS ? <span className="badge badge-neutral">Needs admin</span> : null}
                    </div>
                  </td>
                  <td className="text-right tabular font-semibold">{formatMoney(item.amountCents)}</td>
                  <td className="text-right">
                    <button className="btn btn-ghost btn-sm" type="button" onClick={() => setSelectedId(item.id)}>
                      Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!isLoading && !isError ? (
        <Pagination
          page={data?.page ?? page}
          pageSize={data?.pageSize ?? PAGE_SIZE}
          total={data?.total ?? 0}
          totalPages={data?.totalPages ?? 1}
          onChange={setPage}
        />
      ) : null}

      <Drawer open={Boolean(selectedId)} onClose={() => setSelectedId(null)} title="Transaction review">
        {current ? (
          <div>
            <div>
              <p className="text-[13px] muted">{TRANSACTION_TYPE_LABEL[current.type] ?? titleCase(current.type)}</p>
              <p className="mt-2 text-[34px] font-bold tracking-tight tabular text-ink">{formatMoney(current.amountCents)}</p>
              <div className="mt-2">
                <StatusPill
                  status={flaggedIds.includes(current.id) ? 'FLAGGED' : current.status}
                  label={flagLabel(current)}
                />
              </div>
            </div>

            <div className="mt-6">
              <InfoRow label="Transaction ID" value={current.id} />
              <InfoRow label="Type" value={TRANSACTION_TYPE_LABEL[current.type] ?? titleCase(current.type)} />
              <InfoRow label="Customer" value={current.customerName ?? 'Customer'} />
              <InfoRow label="From account" value={formatAccountNumber(current.fromAccountNumber ?? '—')} />
              <InfoRow label="To account" value={formatAccountNumber(current.toAccountNumber ?? '—')} />
              <InfoRow label="Fee" value={formatMoney(current.feeCents)} />
              <InfoRow label="Date" value={formatDate(current.createdAt)} />
              <InfoRow label="Description" value={current.description} />
            </div>

            <div className="mt-6">
              <h3 className="text-sm font-bold">Customer history</h3>
              <div className="mt-3 space-y-2">
                {(historyData?.items ?? []).length === 0 ? (
                  <p className="text-sm muted">No recent history available.</p>
                ) : (
                  historyData?.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 rounded-option bg-canvas px-3 py-2 text-[13px]">
                      <span className="min-w-0">
                        <span className="block font-semibold tabular">{item.id}</span>
                        <span className="block truncate muted">{item.description}</span>
                      </span>
                      <span className="tabular font-semibold">{formatMoney(item.amountCents)}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {rules.length > 0 ? (
              <div className="mt-5 flex flex-wrap gap-2">
                {rules.map((rule) => (
                  <span key={rule} className="badge badge-neutral">{rule}</span>
                ))}
              </div>
            ) : null}

            {isOwn ? (
              <p className="mt-6 rounded-2xl bg-[#fdf2dc] p-3 text-[13px] text-[#8a5a00]">
                You can’t review your own transaction.
              </p>
            ) : null}

            <div className="mt-6 space-y-3">
              {(current.type === 'DEPOSIT' || current.type === 'WITHDRAWAL') && !aboveLimit && !isOwn ? (
                <div className="flex flex-wrap gap-3">
                  <button className="btn btn-primary" type="button" onClick={() => setDecision('APPROVE')}>
                    Approve
                  </button>
                  <button className="btn btn-danger" type="button" onClick={() => setDecision('REJECT')}>
                    Reject
                  </button>
                </div>
              ) : null}
              {aboveLimit ? (
                <p className="text-[13px] muted">Above your approval limit. Flag it for an admin.</p>
              ) : null}
              <div className="flex flex-wrap gap-3">
                <button className="btn btn-ghost" type="button" disabled={isOwn || reviewedIds.includes(current.id)} onClick={markReviewed}>
                  {reviewedIds.includes(current.id) ? 'Reviewed' : 'Mark as reviewed'}
                </button>
                <button className="btn btn-danger" type="button" disabled={isOwn} onClick={() => openFlag(current)}>
                  Flag for admin
                </button>
              </div>
            </div>
          </div>
        ) : (
          <LoadingRows rows={3} />
        )}
      </Drawer>

      <FlagDialog
        open={flagOpen}
        onClose={() => {
          setFlagOpen(false);
          setFlagTarget(null);
        }}
        onConfirm={confirmFlag}
      />

      <ConfirmDialog
        open={Boolean(decision)}
        title={decision === 'APPROVE' ? 'Approve this item?' : 'Reject this item?'}
        description={
          decision === 'APPROVE'
            ? 'The customer’s balance will be updated and they will be notified.'
            : 'The customer will be notified and no money will move.'
        }
        confirmLabel={decision === 'APPROVE' ? 'Approve' : 'Reject'}
        tone={decision === 'APPROVE' ? 'primary' : 'danger'}
        busy={deciding}
        onClose={() => {
          setDecision(null);
          setDecisionReason('');
        }}
        onConfirm={confirmDecision}
      >
        {decision === 'REJECT' ? (
          <div className="mt-4">
            <Field label="Reason (optional)">
              <textarea
                className="input min-h-[90px] resize-y"
                value={decisionReason}
                onChange={(event) => setDecisionReason(event.target.value)}
              />
            </Field>
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
