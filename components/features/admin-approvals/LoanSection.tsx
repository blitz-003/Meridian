'use client';

import { useState } from 'react';
import { formatDate } from '@/src/lib/dates';
import { formatAccountNumber, formatMoney } from '@/src/lib/money';
import type { LoanDTO } from '@/src/lib/types';
import LoanDrawer from './LoanDrawer';
import {
  initials,
  loanStatusLabel,
  loanStatusOptions,
  loanTypeOptions,
  type LoanFilters
} from './constants';
import { Dropdown, EmptyState, ErrorBanner, SkeletonBlock, StatusBadge } from './ui';

type Decision = 'APPROVE' | 'REJECT';

type Props = {
  loans: LoanDTO[];
  filters: LoanFilters;
  busy?: boolean;
  isLoading?: boolean;
  isError?: boolean;
  onFiltersChange: (filters: LoanFilters) => void;
  onRetry: () => void;
  onDecided: (loan: LoanDTO, decision: Decision, reason?: string) => void;
};

function latestNote(loan: LoanDTO) {
  const note = loan.notes?.[loan.notes.length - 1];
  if (note?.body) return note.body;
  const extra = (loan as LoanDTO & { staffNote?: string }).staffNote;
  return extra ?? 'No notes';
}

export default function LoanSection({
  loans,
  filters,
  busy,
  isLoading,
  isError,
  onFiltersChange,
  onRetry,
  onDecided
}: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = loans.find((loan) => loan.id === selectedId) ?? null;

  return (
    <>
      <div className="mb-5 flex flex-wrap gap-3">
        <input
          className="input min-w-[220px] flex-[2]"
          placeholder="Search by applicant"
          value={filters.search}
          onChange={(event) => onFiltersChange({ ...filters, search: event.target.value })}
        />
        <div className="min-w-[180px] flex-1">
          <Dropdown
            ariaLabel="Loan status"
            value={filters.status}
            options={loanStatusOptions}
            onChange={(value) => onFiltersChange({ ...filters, status: value })}
          />
        </div>
        <div className="min-w-[180px] flex-1">
          <Dropdown
            ariaLabel="Loan type"
            value={filters.type}
            options={loanTypeOptions}
            onChange={(value) => onFiltersChange({ ...filters, type: value })}
          />
        </div>
      </div>

      {isError ? (
        <div className="py-4">
          <ErrorBanner message="We couldn’t load loan applications" onRetry={onRetry} />
        </div>
      ) : isLoading ? (
        <div className="space-y-3 py-2">
          {[0, 1, 2, 3, 4].map((item) => (
            <SkeletonBlock key={item} className="skeleton h-14 w-full" />
          ))}
        </div>
      ) : loans.length === 0 ? (
        <div className="py-6">
          <EmptyState message="Nothing waiting. You’re all caught up." />
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Applicant</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Duration</th>
                <th>Applied</th>
                <th>Staff note</th>
                <th>Status</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {loans.map((loan) => (
                <tr key={loan.id}>
                  <td className="relative">
                    <span className="row-marker" />
                    <div className="flex items-center gap-3">
                      <span className="avatar shrink-0">{initials(loan.customerName)}</span>
                      <span>
                        <span className="block font-semibold text-ink">{loan.customerName}</span>
                        <span className="block text-[13px] muted tabular">
                          {loan.accountNumber ? formatAccountNumber(loan.accountNumber) : '—'}
                        </span>
                      </span>
                    </div>
                  </td>
                  <td>{loan.type}</td>
                  <td className="font-semibold tabular text-ink">{formatMoney(loan.requestedAmountCents)}</td>
                  <td>{loan.months} months</td>
                  <td>{formatDate(loan.createdAt)}</td>
                  <td className="max-w-[220px] truncate">{latestNote(loan)}</td>
                  <td>
                    <StatusBadge status={loan.status} label={loanStatusLabel[loan.status] ?? loan.status} />
                  </td>
                  <td className="text-right">
                    <button className="btn btn-ghost btn-sm" type="button" onClick={() => setSelectedId(loan.id)}>
                      Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <LoanDrawer
        loanId={selectedId}
        fallback={selected}
        busy={busy}
        onClose={() => setSelectedId(null)}
        onDecided={onDecided}
      />
    </>
  );
}
