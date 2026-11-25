'use client';

import { useState } from 'react';
import { useAppSelector } from '@/src/app/hooks';
import { formatDate } from '@/src/lib/dates';
import { formatAccountNumber, formatMoney } from '@/src/lib/money';
import { ACCOUNT_TYPE_LABEL } from '@/src/lib/constants';
import type { LoanDTO } from '@/src/lib/types';
import { useLoanDetail } from './api';
import { initials, isOpenLoan, loanStatusLabel } from './constants';
import { Drawer, Modal, ProgressBar, SkeletonBlock, StatusBadge } from './ui';

type Decision = 'APPROVE' | 'REJECT';

type Props = {
  loanId: string | null;
  fallback?: LoanDTO | null;
  busy?: boolean;
  onClose: () => void;
  onDecided: (loan: LoanDTO, decision: Decision, reason?: string) => void;
};

type Summary = {
  accountAge?: string | number;
  averageBalanceCents?: number;
  existingLoans?: number;
  onTimePayments?: string | number;
};

function estimate(loan: LoanDTO) {
  const years = loan.months / 12;
  const interest = loan.requestedAmountCents * 0.0667 * years;
  const total = loan.requestedAmountCents + interest;
  return { interest, total, monthly: total / loan.months };
}

export default function LoanDrawer({ loanId, fallback, busy, onClose, onDecided }: Props) {
  const user = useAppSelector((state) => state.auth.user);
  const { loan: detail, isLoading } = useLoanDetail(loanId ?? undefined);
  const loan = (detail ?? fallback) as LoanDTO | null;
  const [decision, setDecision] = useState<Decision | null>(null);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');

  const open = Boolean(loanId && loan);
  const own = Boolean(
    loan && user && (loan.customerId === user.id || loan.customerName === user.name)
  );
  const loanExtras = loan as (LoanDTO & {
    accountType?: string;
    customerSummary?: Summary;
  }) | null;
  const summary = (loanExtras?.customerSummary ?? {}) as Summary;

  const confirm = () => {
    if (!loan || !decision) return;
    if (decision === 'REJECT' && reason.trim().length < 10) {
      setReasonError('Add a reason so the customer knows why.');
      return;
    }
    onDecided(loan, decision, reason.trim() || undefined);
    setDecision(null);
    setReason('');
    setReasonError('');
    onClose();
  };

  const estimateValues = loan ? estimate(loan) : null;
  const paidPercent = loan
    ? Math.min(100, Math.round((loan.totalPaidCents / (loan.approvedAmountCents || loan.requestedAmountCents || 1)) * 100))
    : 0;

  return (
    <>
      <Drawer open={open} onClose={onClose} title={loan ? `${loan.customerName} · ${loan.type}` : 'Loan review'}>
        {!loan || isLoading ? (
          <div className="space-y-4">
            <SkeletonBlock className="skeleton h-8 w-2/3" />
            <SkeletonBlock className="skeleton h-[420px] w-full" />
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold">{loan.customerName}</h2>
                <p className="mt-1 text-sm muted">{loan.type}</p>
              </div>
              <StatusBadge status={loan.status} label={loanStatusLabel[loan.status] ?? loan.status} />
            </div>

            <section>
              <h3 className="mb-3 text-[15px] font-bold">Application</h3>
              <div className="info-row">
                <span className="info-label">Requested amount</span>
                <span className="info-value">{formatMoney(loan.requestedAmountCents)}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Duration</span>
                <span className="info-value">{loan.months} months</span>
              </div>
              <div className="info-row">
                <span className="info-label">Estimated monthly payment</span>
                <span className="info-value">{estimateValues ? formatMoney(estimateValues.monthly) : '—'}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Monthly income</span>
                <span className="info-value">{formatMoney(loan.monthlyIncomeCents)}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Employment status</span>
                <span className="info-value">{loan.employmentStatus}</span>
              </div>
              <div className="mt-4 rounded-card bg-canvas p-4 text-sm text-ink-soft">
                {loan.description || 'No description provided.'}
              </div>
            </section>

            <section>
              <h3 className="mb-3 text-[15px] font-bold">Customer summary</h3>
              <div className="info-row">
                <span className="info-label">Account age</span>
                <span className="info-value">{summary.accountAge ?? '—'}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Average balance</span>
                <span className="info-value">
                  {typeof summary.averageBalanceCents === 'number'
                    ? formatMoney(summary.averageBalanceCents)
                    : '—'}
                </span>
              </div>
              <div className="info-row">
                <span className="info-label">Existing loans</span>
                <span className="info-value">{summary.existingLoans ?? '—'}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Payments made on time</span>
                <span className="info-value">{summary.onTimePayments ?? '—'}</span>
              </div>
            </section>

            <section>
              <h3 className="mb-3 text-[15px] font-bold">Staff notes</h3>
              {loan.notes?.length ? (
                <div className="space-y-4">
                  {loan.notes.map((note) => (
                    <div key={note.id} className="flex gap-3">
                      <span className="avatar shrink-0">{initials(note.authorName)}</span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold">
                          {note.authorName}{' '}
                          <span className="font-normal muted">· {formatDate(note.createdAt, 'dd MMM yyyy, HH:mm')}</span>
                        </p>
                        <p className="mt-1 text-sm text-ink-soft">{note.body}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm muted">No notes yet.</p>
              )}
            </section>

            <section className="border-t border-line pt-5">
              {isOpenLoan(loan.status) ? (
                <>
                  <h3 className="mb-3 text-[15px] font-bold">Decision</h3>
                  {own ? (
                    <div className="mb-4 rounded-option bg-[#fdf2dc] p-3 text-[13px] text-[#8a5a00]">
                      You can’t decide your own application.
                    </div>
                  ) : null}
                  <div className="flex gap-3">
                    <button
                      className="btn btn-primary flex-1"
                      type="button"
                      disabled={own || busy}
                      onClick={() => {
                        setReasonError('');
                        setDecision('APPROVE');
                      }}
                    >
                      Approve
                    </button>
                    <button
                      className="btn btn-danger flex-1"
                      type="button"
                      disabled={own || busy}
                      onClick={() => {
                        setReasonError('');
                        setDecision('REJECT');
                      }}
                    >
                      Reject
                    </button>
                  </div>
                </>
              ) : loan.status === 'ACTIVE' ? (
                <>
                  <h3 className="mb-3 text-[15px] font-bold">Repayment</h3>
                  <ProgressBar value={paidPercent} />
                  <p className="mt-2 text-[13px] muted">{paidPercent}% repaid</p>
                  <div className="info-row mt-3">
                    <span className="info-label">Remaining balance</span>
                    <span className="info-value">{formatMoney(loan.remainingCents)}</span>
                  </div>
                  <div className="mt-4 space-y-2">
                    {loan.repayments?.slice(-5).reverse().map((repayment) => (
                      <div key={repayment.id} className="flex items-center justify-between gap-3 text-sm">
                        <span className="muted">{formatDate(repayment.createdAt)}</span>
                        <span className="font-semibold tabular">{formatMoney(repayment.amountCents)}</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <h3 className="mb-3 text-[15px] font-bold">Decision record</h3>
                  <div className="info-row">
                    <span className="info-label">Decided by</span>
                    <span className="info-value">{loan.decidedByUserId ?? '—'}</span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Decided on</span>
                    <span className="info-value">
                      {loan.decidedAt ? formatDate(loan.decidedAt) : '—'}
                    </span>
                  </div>
                  <div className="info-row">
                    <span className="info-label">Reason</span>
                    <span className="info-value">{loan.rejectionReason ?? '—'}</span>
                  </div>
                </>
              )}
            </section>
          </div>
        )}
      </Drawer>

      <Modal open={decision === 'APPROVE'} onClose={() => setDecision(null)} title="Approve this loan?">
        {loan && estimateValues ? (
          <div>
            <div className="info-row">
              <span className="info-label">Amount</span>
              <span className="info-value">{formatMoney(loan.requestedAmountCents)}</span>
            </div>
            <div className="info-row">
              <span className="info-label">Paid into</span>
              <span className="info-value">
                {ACCOUNT_TYPE_LABEL[loanExtras?.accountType ?? ''] ?? 'Account'} ·{' '}
                {formatAccountNumber(loan.accountNumber)}
              </span>
            </div>
            <div className="info-row">
              <span className="info-label">Monthly payment</span>
              <span className="info-value">{formatMoney(estimateValues.monthly)} for {loan.months} months</span>
            </div>
            <div className="info-row">
              <span className="info-label">Total repayable</span>
              <span className="info-value">{formatMoney(estimateValues.total)}</span>
            </div>
            <p className="mt-4 text-[13px] text-ink-soft">
              The money is paid out right away and recorded as a loan disbursement transaction. The customer is notified.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button className="btn btn-ghost" type="button" onClick={() => setDecision(null)}>
                Cancel
              </button>
              <button className="btn btn-primary" type="button" disabled={busy} onClick={confirm}>
                Approve loan
              </button>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal open={decision === 'REJECT'} onClose={() => setDecision(null)} title="Reject this application?">
        <label className="block">
          <span className="mb-2 block text-[13px] font-semibold">Reason (shown to the customer)</span>
          <textarea
            className="input min-h-[120px] rounded-card py-3"
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              setReasonError('');
            }}
            placeholder="Explain why this application was declined."
          />
        </label>
        {reasonError ? <p className="field-error">{reasonError}</p> : null}
        <div className="mt-6 flex justify-end gap-3">
          <button className="btn btn-ghost" type="button" onClick={() => setDecision(null)}>
            Cancel
          </button>
          <button className="btn btn-danger" type="button" disabled={busy} onClick={confirm}>
            Reject application
          </button>
        </div>
      </Modal>
    </>
  );
}
