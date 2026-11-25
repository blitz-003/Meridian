'use client';

import { useState } from 'react';
import { formatDate } from '@/src/lib/dates';
import { formatAccountNumber, formatMoney } from '@/src/lib/money';
import { TRANSACTION_TYPE_LABEL } from '@/src/lib/constants';
import type { AccountDTO, FlagDTO } from '@/src/lib/types';
import FlagDrawer, { type FlagAction } from './FlagDrawer';
import {
  flagReasonLabel,
  flagReasonOptions,
  flagSourceOptions,
  initials,
  type FlagFilters
} from './constants';
import { Dropdown, EmptyState, ErrorBanner, SkeletonBlock, StatusBadge } from './ui';

type Props = {
  flags: FlagDTO[];
  allFlags: FlagDTO[];
  filters: FlagFilters;
  accounts: AccountDTO[];
  busy?: boolean;
  isLoading?: boolean;
  isError?: boolean;
  onFiltersChange: (filters: FlagFilters) => void;
  onRetry: () => void;
  onAction: (flag: FlagDTO, action: FlagAction) => void;
};

export default function FlagSection({
  flags,
  allFlags,
  filters,
  accounts,
  busy,
  isLoading,
  isError,
  onFiltersChange,
  onRetry,
  onAction
}: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = flags.find((flag) => flag.id === selectedId) ?? null;

  return (
    <>
      <div className="mb-5 flex flex-wrap gap-3">
        <input
          className="input min-w-[220px] flex-[2]"
          placeholder="Search by transaction ID"
          value={filters.search}
          onChange={(event) => onFiltersChange({ ...filters, search: event.target.value })}
        />
        <div className="min-w-[180px] flex-1">
          <Dropdown
            ariaLabel="Flag reason"
            value={filters.reason}
            options={flagReasonOptions}
            onChange={(value) => onFiltersChange({ ...filters, reason: value })}
          />
        </div>
        <div className="min-w-[180px] flex-1">
          <Dropdown
            ariaLabel="Flagged by"
            value={filters.source}
            options={flagSourceOptions}
            onChange={(value) => onFiltersChange({ ...filters, source: value })}
          />
        </div>
      </div>

      {isError ? (
        <div className="py-4">
          <ErrorBanner message="We couldn’t load flagged activity" onRetry={onRetry} />
        </div>
      ) : isLoading ? (
        <div className="space-y-3 py-2">
          {[0, 1, 2, 3].map((item) => (
            <SkeletonBlock key={item} className="skeleton h-14 w-full" />
          ))}
        </div>
      ) : flags.length === 0 ? (
        <div className="py-6">
          <EmptyState message="Nothing waiting. You’re all caught up." />
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Transaction ID</th>
                <th>Customer</th>
                <th>Reason</th>
                <th>Flagged by</th>
                <th>Amount</th>
                <th>Date</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {flags.map((flag) => (
                <tr key={flag.id} onClick={() => setSelectedId(flag.id)} className="cursor-pointer">
                  <td className="relative">
                    <span className="row-marker" />
                    <span className="font-semibold tabular text-ink">{flag.transaction.id}</span>
                    <span className="mt-1 block text-[13px] muted">
                      {TRANSACTION_TYPE_LABEL[flag.transaction.type] ?? flag.transaction.type}
                    </span>
                  </td>
                  <td>
                    <div className="flex items-center gap-3">
                      <span className="avatar shrink-0">{initials(flag.transaction.customerName ?? '?')}</span>
                      <span className="font-semibold text-ink">{flag.transaction.customerName ?? 'Customer'}</span>
                    </div>
                  </td>
                  <td>
                    <StatusBadge
                      status={flag.reason}
                      label={flagReasonLabel[flag.reason] ?? flag.reason}
                    />
                  </td>
                  <td>{flag.flaggedBy ?? (flag.source === 'AUTOMATIC' ? 'Automatic rule' : 'Staff')}</td>
                  <td className="font-semibold tabular text-ink">
                    {formatMoney(flag.transaction.amountCents)}
                    <span className="mt-1 block text-[13px] font-normal muted">
                      {formatAccountNumber(flag.transaction.fromAccountNumber ?? flag.transaction.toAccountNumber ?? '')}
                    </span>
                  </td>
                  <td>{formatDate(flag.transaction.createdAt)}</td>
                  <td className="text-right">
                    <button
                      className="btn btn-ghost btn-sm"
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setSelectedId(flag.id);
                      }}
                    >
                      Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <FlagDrawer
        flagId={selectedId}
        fallback={selected}
        allFlags={allFlags}
        accounts={accounts}
        onClose={() => setSelectedId(null)}
        onAction={onAction}
      />
      {busy ? <span className="sr-only">Working…</span> : null}
    </>
  );
}
