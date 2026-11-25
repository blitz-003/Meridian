'use client';

import { useState } from 'react';
import { useAppSelector } from '@/src/app/hooks';
import { formatDate } from '@/src/lib/dates';
import { formatAccountNumber, formatMoney } from '@/src/lib/money';
import { ACCOUNT_TYPE_LABEL } from '@/src/lib/constants';
import type { AccountDTO, MoneyRequestDTO } from '@/src/lib/types';
import {
  initials,
  requestStatusLabel,
  requestStatusOptions,
  requestTypeOptions,
  type RequestFilters
} from './constants';
import { Dropdown, EmptyState, ErrorBanner, Modal, SkeletonBlock, StatusBadge } from './ui';

type Decision = 'APPROVE' | 'REJECT';

type Props = {
  requests: MoneyRequestDTO[];
  filters: RequestFilters;
  accounts: AccountDTO[];
  busy?: boolean;
  isLoading?: boolean;
  isError?: boolean;
  onFiltersChange: (filters: RequestFilters) => void;
  onRetry: () => void;
  onDecided: (request: MoneyRequestDTO, decision: Decision, reason?: string) => void;
};

type BalanceCarrier = MoneyRequestDTO & { accountBalanceCents?: number };

function accountLabel(request: MoneyRequestDTO) {
  return `${ACCOUNT_TYPE_LABEL[request.accountType] ?? 'Account'} · ${formatAccountNumber(request.accountNumber)}`;
}

export default function RequestSection({
  requests,
  filters,
  accounts,
  busy,
  isLoading,
  isError,
  onFiltersChange,
  onRetry,
  onDecided
}: Props) {
  const user = useAppSelector((state) => state.auth.user);
  const [active, setActive] = useState<MoneyRequestDTO | null>(null);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [reason, setReason] = useState('');

  const openDialog = (request: MoneyRequestDTO, next: Decision) => {
    setActive(request);
    setDecision(next);
    setReason('');
  };

  const confirm = () => {
    if (!active || !decision || tooLow) return;
    onDecided(active, decision, reason.trim() || undefined);
    setDecision(null);
    setActive(null);
    setReason('');
  };

  const balanceFor = (request: MoneyRequestDTO) => {
    const direct = (request as BalanceCarrier).accountBalanceCents;
    if (typeof direct === 'number') return direct;
    const account = accounts.find((item) => item.id === request.accountId);
    return account ? account.availableCents ?? account.balanceCents : undefined;
  };

  const balance = active ? balanceFor(active) : undefined;
  const tooLow = Boolean(
    active && active.type === 'WITHDRAWAL' && typeof balance === 'number' && active.amountCents > balance
  );
  const isOwn = (request: MoneyRequestDTO) =>
    Boolean(user && (request.customerId === user.id || request.customerName === user.name));

  return (
    <>
      <div className="mb-5 flex flex-wrap gap-3">
        <input
          className="input min-w-[220px] flex-[2]"
          placeholder="Search by customer"
          value={filters.search}
          onChange={(event) => onFiltersChange({ ...filters, search: event.target.value })}
        />
        <div className="min-w-[180px] flex-1">
          <Dropdown
            ariaLabel="Request type"
            value={filters.type}
            options={requestTypeOptions}
            onChange={(value) => onFiltersChange({ ...filters, type: value })}
          />
        </div>
        <div className="min-w-[180px] flex-1">
          <Dropdown
            ariaLabel="Request status"
            value={filters.status}
            options={requestStatusOptions}
            onChange={(value) => onFiltersChange({ ...filters, status: value })}
          />
        </div>
      </div>

      {isError ? (
        <div className="py-4">
          <ErrorBanner message="We couldn’t load the requests" onRetry={onRetry} />
        </div>
      ) : isLoading ? (
        <div className="space-y-3 py-2">
          {[0, 1, 2, 3, 4].map((item) => (
            <SkeletonBlock key={item} className="skeleton h-14 w-full" />
          ))}
        </div>
      ) : requests.length === 0 ? (
        <div className="py-6">
          <EmptyState message="Nothing waiting. You’re all caught up." />
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Request</th>
                <th>Customer</th>
                <th>Amount</th>
                <th>Requested</th>
                <th>Note</th>
                <th>Status</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((request) => (
                <tr key={request.id}>
                  <td className="relative">
                    <span className="row-marker" />
                    <span className="font-semibold text-ink">{request.type === 'DEPOSIT' ? 'Deposit' : 'Withdrawal'}</span>
                    <span className="mt-1 block text-[13px] muted">{request.reference}</span>
                  </td>
                  <td>
                    <div className="flex items-center gap-3">
                      <span className="avatar shrink-0">{initials(request.customerName)}</span>
                      <span>
                        <span className="block font-semibold text-ink">{request.customerName}</span>
                        <span className="block text-[13px] muted">{accountLabel(request)}</span>
                      </span>
                    </div>
                  </td>
                  <td className="font-semibold tabular text-ink">{formatMoney(request.amountCents)}</td>
                  <td>{formatDate(request.requestDate)}</td>
                  <td className="max-w-[220px] truncate">{request.description ?? 'No note'}</td>
                  <td>
                    <StatusBadge status={request.status} label={requestStatusLabel[request.status] ?? request.status} />
                  </td>
                  <td>
                    {isOwn(request) ? (
                      <span className="text-[13px] muted" title="You can’t approve your own request.">
                        You can’t approve your own request.
                      </span>
                    ) : request.status === 'PENDING' ? (
                      <div className="flex justify-end gap-2">
                        <button className="btn btn-primary btn-sm" type="button" disabled={busy} onClick={() => openDialog(request, 'APPROVE')}>
                          Approve
                        </button>
                        <button className="btn btn-danger btn-sm" type="button" disabled={busy} onClick={() => openDialog(request, 'REJECT')}>
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span className="block text-right text-[13px] muted">Decided</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(active && decision === 'APPROVE')}
        onClose={() => setDecision(null)}
        title={`Approve this ${active?.type === 'WITHDRAWAL' ? 'withdrawal' : 'deposit'}?`}
      >
        {active ? (
          <div>
            <div className="info-row">
              <span className="info-label">Customer</span>
              <span className="info-value">{active.customerName}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Account</span>
              <span className="info-value">{accountLabel(active)}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Amount</span>
              <span className="info-value">{formatMoney(active.amountCents)}</span>
            </div>
            {tooLow ? (
              <p className="mt-4 rounded-option bg-[#fbe6e6] p-3 text-[13px] text-[#a42a2a]">
                The balance is too low to approve this withdrawal.
              </p>
            ) : (
              <p className="mt-4 text-[13px] text-ink-soft">
                The balance changes right away and the customer is notified.
              </p>
            )}
            <div className="mt-6 flex justify-end gap-3">
              <button className="btn btn-ghost" type="button" onClick={() => setDecision(null)}>
                Cancel
              </button>
              <button className="btn btn-primary" type="button" disabled={busy || tooLow} onClick={confirm}>
                Approve
              </button>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal open={decision === 'REJECT'} onClose={() => setDecision(null)} title="Reject this request?">
        <label className="block">
          <span className="mb-2 block text-[13px] font-semibold">Reason (optional)</span>
          <textarea
            className="input min-h-[110px] rounded-card py-3"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Add a note for the customer."
          />
        </label>
        <div className="mt-6 flex justify-end gap-3">
          <button className="btn btn-ghost" type="button" onClick={() => setDecision(null)}>
            Cancel
          </button>
          <button className="btn btn-danger" type="button" disabled={busy} onClick={confirm}>
            Reject request
          </button>
        </div>
      </Modal>
    </>
  );
}
