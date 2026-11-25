'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { formatDate } from '@/src/lib/dates';
import { formatAccountNumber, formatMoney, parseMoneyToCents } from '@/src/lib/money';
import type { LoanDTO } from '@/src/lib/types';
import { useAppDispatch } from '@/src/app/hooks';
import { showToast } from '@/src/features/ui/uiSlice';
import {
  accountOptionLabel,
  parseApiError,
  unwrapLoan,
  useCustomerAccounts,
  useCustomerLoanDetail,
  useCustomerLoanMutation,
  useCustomerLoans
} from '@/components/features/customer/shared/api';
import {
  CUSTOMER_LINKS,
  EMPLOYMENT_OPTIONS,
  LOAN_TYPE_OPTIONS,
  accountDisplay,
  employmentLabel,
  findAccount,
  loanTypeLabel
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
  PageSection,
  ProgressMeter,
  SkeletonLine,
  SkeletonPanel,
  StatGrid,
  StatusBadge
} from '@/components/features/customer/shared/ui';

type ApplyForm = {
  type: string;
  amount: string;
  months: string;
  income: string;
  employment: string;
  payInto: string;
  description: string;
};

const EMPTY_FORM: ApplyForm = {
  type: '',
  amount: '',
  months: '',
  income: '',
  employment: '',
  payInto: '',
  description: ''
};

function LoadingStat() {
  return (
    <div className="stat-card">
      <SkeletonLine className="h-3 w-24" />
      <SkeletonLine className="mt-4 h-8 w-32" />
      <SkeletonLine className="mt-3 h-3 w-28" />
    </div>
  );
}

function TimelineRow({
  title,
  date,
  note,
  last
}: {
  title: string;
  date: string;
  note?: string;
  last?: boolean;
}) {
  return (
    <div className="flex gap-4">
      <div className="flex flex-col items-center">
        <span className="mt-1 h-3 w-3 rounded-full bg-blue" />
        {!last ? <span className="my-1 w-px flex-1 bg-line" /> : null}
      </div>
      <div className={last ? 'pb-0' : 'pb-5'}>
        <p className="font-semibold text-ink">{title}</p>
        <p className="mt-0.5 text-[13px] text-ink-muted">{date}</p>
        {note ? <p className="mt-1 text-[13px] text-ink-muted">{note}</p> : null}
      </div>
    </div>
  );
}

export default function LoansView() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [showAllSchedule, setShowAllSchedule] = useState(false);
  const [selectedApplicationId, setSelectedApplicationId] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [form, setForm] = useState<ApplyForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [extraLoans, setExtraLoans] = useState<LoanDTO[]>([]);

  const accountsResult = useCustomerAccounts();
  const loansResult = useCustomerLoans({ pageSize: 100 });
  const accounts = accountsResult.accounts;
  const loans = [...extraLoans, ...loansResult.loans];
  const activeLoanItem = loans.find((loan) => loan.status === 'ACTIVE') ?? null;
  const activeDetailResult = useCustomerLoanDetail(activeLoanItem?.id);
  const activeLoan = activeDetailResult.loan ?? activeLoanItem;
  const applicationDetailResult = useCustomerLoanDetail(selectedApplicationId);
  const selectedApplication = applicationDetailResult.loan ?? loans.find((loan) => loan.id === selectedApplicationId) ?? null;
  const loanMutation = useCustomerLoanMutation();

  const loading = accountsResult.isLoading || loansResult.isLoading || Boolean(activeLoanItem && activeDetailResult.isLoading);
  const failed = accountsResult.isError || loansResult.isError || activeDetailResult.isError;

  const estimate = useMemo(() => {
    const amountCents = parseMoneyToCents(form.amount);
    const months = Number(form.months);
    if (amountCents <= 0 || !months) return null;
    const interest = Math.round(amountCents * 0.067 * months / 12);
    const total = amountCents + interest;
    return { interest, total, monthly: Math.round(total / months) };
  }, [form.amount, form.months]);

  const incomeCents = parseMoneyToCents(form.income);
  const highPayment = Boolean(estimate && incomeCents > 0 && estimate.monthly > incomeCents * 0.4);

  const schedule = activeLoan?.schedule ?? [];
  const nextIndex = schedule.findIndex((item) => item.status !== 'PAID');
  const defaultStart = nextIndex > 3 ? nextIndex - 3 : 0;
  const visibleSchedule = showAllSchedule ? schedule : schedule.slice(defaultStart, defaultStart + 8);
  const paidCount = schedule.filter((item) => item.status === 'PAID').length;
  const remainingPayments = schedule.filter((item) => item.status !== 'PAID').length;
  const loanBase = activeLoan ? activeLoan.approvedAmountCents ?? activeLoan.requestedAmountCents : 0;
  const loanPaid = activeLoan ? Math.max(0, loanBase - activeLoan.remainingCents) : 0;
  const loanProgress = loanBase > 0 ? Math.min(100, (loanPaid / loanBase) * 100) : 0;
  const pendingApplications = loans.filter((loan) => loan.status === 'PENDING' || loan.status === 'UNDER_REVIEW').length;
  const repayments = [...(activeLoan?.repayments ?? [])].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const loanInterest = loanBase > 0 && activeLoan ? Math.round(loanBase * 0.067 * activeLoan.months / 12) : 0;
  const totalRepayable = loanBase + loanInterest;

  useEffect(() => {
    if (form.payInto || !accounts.length) return;
    const first = accounts.find((account) => account.status === 'ACTIVE') ?? accounts[0];
    setForm((current) => ({ ...current, payInto: first.id }));
  }, [accounts, form.payInto]);

  const skipTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const pageLinks = [
    { label: 'My loan', href: '#my-loan', onClick: () => skipTo('my-loan') },
    { label: 'Repayments', href: '#repayments', onClick: () => skipTo('repayments') },
    { label: 'Applications', href: '#applications', onClick: () => skipTo('applications') },
    { label: 'Apply', href: '#apply', onClick: () => skipTo('apply') }
  ];

  const retry = () => {
    accountsResult.refetch?.();
    loansResult.refetch?.();
    activeDetailResult.refetch?.();
  };

  const validateForm = () => {
    const next: Record<string, string> = {};
    const amountCents = parseMoneyToCents(form.amount);
    if (amountCents < 50_000 || amountCents > 5_000_000)
      next.amount = 'Enter an amount between $500 and $50,000.';
    if (!form.type) next.type = 'Choose a loan type.';
    if (!form.months) next.months = 'Choose a loan duration.';
    if (incomeCents <= 0) next.income = 'Enter your monthly income.';
    if (!form.employment) next.employment = 'Choose your employment status.';
    if (!form.payInto) next.payInto = 'Choose an account to pay into.';
    const description = form.description.trim();
    if (description.length < 20) next.description = 'Tell us a little more (at least 20 characters).';
    else if (description.length > 300) next.description = 'Use at most 300 characters.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submitApplication = async () => {
    const amountCents = parseMoneyToCents(form.amount);
    const months = Number(form.months);
    try {
      const created = unwrapLoan(
        await loanMutation.trigger({
          type: form.type,
          amountCents,
          months,
          monthlyIncomeCents: incomeCents,
          employmentStatus: form.employment,
          description: form.description,
          payIntoAccountId: form.payInto
        }).unwrap()
      );
      const fallback: LoanDTO = {
        id: `loan_${Date.now()}`,
        customerId: '',
        customerName: '',
        accountId: form.payInto,
        accountNumber: findAccount(accounts, form.payInto)?.number ?? '',
        type: form.type,
        status: 'PENDING',
        requestedAmountCents: amountCents,
        approvedAmountCents: null,
        months,
        monthlyIncomeCents: incomeCents,
        employmentStatus: form.employment,
        description: form.description,
        rejectionReason: null,
        createdAt: new Date().toISOString(),
        decidedAt: null,
        decidedByUserId: null,
        remainingCents: 0,
        totalPaidCents: 0,
        monthlyPaymentCents: estimate?.monthly ?? 0,
        nextPaymentDate: null,
        schedule: [],
        notes: [],
        repayments: []
      };
      setExtraLoans((current) => [created ?? fallback, ...current]);
      setForm(EMPTY_FORM);
      setErrors({});
      setConfirmOpen(false);
      dispatch(showToast('Application submitted. We’ll let you know when it’s reviewed.'));
      loansResult.refetch?.();
    } catch (error) {
      const parsed = parseApiError(error);
      setConfirmOpen(false);
      setErrors(parsed.fieldErrors);
      dispatch(showToast('Something went wrong. Nothing was sent.', 'error'));
    }
  };

  const decisionLabel = selectedApplication
    ? selectedApplication.status === 'REJECTED'
      ? 'Rejected'
      : selectedApplication.status === 'APPROVED' || selectedApplication.status === 'ACTIVE'
        ? 'Approved'
        : selectedApplication.status
    : '';

  return (
    <CustomerShell
      links={CUSTOMER_LINKS}
      current="/customer/loans"
      pageLinks={pageLinks}
      action={
        <button type="button" className="btn btn-primary" onClick={() => skipTo('apply')}>
          Apply for a loan
        </button>
      }
    >
      <div className="mb-8">
        <h1 className="text-[32px] font-bold leading-tight tracking-tight">Loans</h1>
        <p className="mt-1 text-[17px] text-ink-muted">Track what you owe and apply for something new.</p>
      </div>

      {failed ? (
        <div className="mb-4">
          <ErrorMessage message="We couldn’t load your loans" onRetry={retry} />
        </div>
      ) : null}

      <StatGrid>
        {loading ? (
          <>
            <LoadingStat /><LoadingStat /><LoadingStat /><LoadingStat />
          </>
        ) : (
          <>
            <StatCard
              label="Remaining balance"
              value={formatMoney(activeLoan?.remainingCents ?? 0)}
              caption={activeLoan ? `${remainingPayments} payments left` : 'No active loan'}
            />
            <StatCard
              label="Next payment"
              value={formatMoney(activeLoan?.monthlyPaymentCents ?? 0)}
              caption={activeLoan?.nextPaymentDate ? `Due ${formatDate(activeLoan.nextPaymentDate)}` : 'No payment due'}
            />
            <StatCard
              label="Total paid"
              value={formatMoney(activeLoan?.totalPaidCents ?? 0)}
              caption={activeLoan ? `${paidCount} of ${activeLoan.months} payments` : 'No payments'}
            />
            <StatCard
              label="Applications"
              value={String(loans.length)}
              caption={pendingApplications ? `${pendingApplications} under review` : 'No pending applications'}
            />
          </>
        )}
      </StatGrid>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[1fr_1.6fr]">
        <PageSection
          id="my-loan"
          className="scroll-mt-28"
          title="Active loan"
          caption={activeLoan ? `${loanTypeLabel(activeLoan.type)} · ${activeLoan.months} months` : undefined}
        >
          {loading ? (
            <SkeletonPanel lines={6} />
          ) : activeLoan ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-[20px] font-bold">{loanTypeLabel(activeLoan.type)}</h3>
                <StatusBadge status={activeLoan.status} />
              </div>
              <p className="mt-1 text-[13px] text-ink-muted">
                {loanTypeLabel(activeLoan.type)} loan · approved {activeLoan.decidedAt ? formatDate(activeLoan.decidedAt) : '—'}
              </p>
              <div className="mt-4">
                <ProgressMeter value={loanProgress} />
              </div>
              <p className="mt-2 text-[13px] text-ink-muted">{loanProgress.toFixed(0)}% repaid</p>
              <div className="mt-3">
                <InfoLine label="Amount borrowed" value={formatMoney(loanBase)} />
                <InfoLine label="Interest" value={formatMoney(loanInterest)} />
                <InfoLine label="Total repayable" value={formatMoney(totalRepayable)} />
                <InfoLine label="Remaining balance" value={formatMoney(activeLoan.remainingCents)} />
                <InfoLine label="Monthly payment" value={formatMoney(activeLoan.monthlyPaymentCents)} />
                <InfoLine label="Term" value={`${activeLoan.months} months`} />
                <InfoLine label="Next payment" value={activeLoan.nextPaymentDate ? formatDate(activeLoan.nextPaymentDate) : '—'} />
                <InfoLine
                  label="Paid out to"
                  value={
                    accountDisplay(findAccount(accounts, activeLoan.accountId)) ||
                    (activeLoan.accountNumber ? formatAccountNumber(activeLoan.accountNumber) : '—')
                  }
                />
              </div>
            </>
          ) : (
            <div className="py-5 text-center">
              <p className="text-ink-muted">You have no active loan.</p>
              <button type="button" className="btn btn-primary mt-4" onClick={() => skipTo('apply')}>
                Apply for a loan
              </button>
            </div>
          )}
        </PageSection>

        <PageSection
          id="repayments"
          className="scroll-mt-28"
          title="Repayment schedule"
          caption="Every payment is taken from your account on the due date."
        >
          {loading ? (
            <SkeletonPanel lines={5} />
          ) : !activeLoan ? (
            <EmptyMessage message="No repayment schedule yet." />
          ) : schedule.length ? (
            <>
              <div className={`table-wrap ${showAllSchedule ? 'max-h-[320px] overflow-y-auto' : ''}`}>
                <table className="table min-w-[560px]">
                  <thead>
                    <tr>
                      <th>No.</th><th>Due date</th><th>Amount</th><th>Balance after</th><th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleSchedule.map((item) => (
                      <tr key={item.id}>
                        <td className="tabular">{item.sequence}</td>
                        <td>{formatDate(item.dueDate)}</td>
                        <td className="tabular">{formatMoney(item.amountCents)}</td>
                        <td className="tabular">{formatMoney(item.balanceAfterCents)}</td>
                        <td><StatusBadge status={item.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button type="button" className="btn btn-ghost btn-sm mt-3" onClick={() => setShowAllSchedule((current) => !current)}>
                {showAllSchedule ? 'Show fewer' : `Show all ${schedule.length} payments`}
              </button>
            </>
          ) : (
            <EmptyMessage message="No repayment schedule yet." />
          )}
        </PageSection>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <PageSection title="Repayment history">
          {loading ? (
            <SkeletonPanel lines={4} />
          ) : !activeLoan || !repayments.length ? (
            <EmptyMessage message="No repayments yet." />
          ) : (
            <>
              {repayments.map((repayment, index) => {
                const scheduleItem = schedule.find((item) => item.transactionId === repayment.id);
                return (
                  <button
                    key={repayment.id}
                    type="button"
                    className="info-row w-full text-left hover:bg-blue-tint/50"
                    onClick={() => router.push(`/customer/transactions?txn=${encodeURIComponent(repayment.id)}`)}
                  >
                    <span>
                      <span className="font-semibold text-ink">
                        Payment {scheduleItem?.sequence ?? index + 1} · {formatMoney(repayment.amountCents)}
                      </span>
                      <span className="mt-0.5 block text-[13px] text-ink-muted">
                        {formatDate(repayment.createdAt)} · {repayment.id}
                      </span>
                    </span>
                    <StatusBadge status={repayment.status} />
                  </button>
                );
              })}
              <button
                type="button"
                className="btn btn-ghost btn-sm mt-4"
                onClick={() => router.push('/customer/transactions?type=LOAN_REPAYMENT')}
              >
                View all in Transactions
              </button>
            </>
          )}
        </PageSection>

        <PageSection id="applications" className="scroll-mt-28" title="Applications">
          {loading ? (
            <SkeletonPanel lines={4} />
          ) : loans.length ? (
            <>
              {loans.map((loan) => (
                <button
                  key={loan.id}
                  type="button"
                  className="info-row w-full text-left hover:bg-blue-tint/50"
                  onClick={() => setSelectedApplicationId(loan.id)}
                >
                  <span>
                    <span className="font-semibold text-ink">
                      {loanTypeLabel(loan.type)} · {formatMoney(loan.requestedAmountCents)} · {loan.months} months
                    </span>
                    <span className="mt-0.5 block text-[13px] text-ink-muted">
                      {loan.status === 'PENDING' || loan.status === 'UNDER_REVIEW' ? 'Applied' : 'Decided'} {formatDate(loan.createdAt)}
                    </span>
                  </span>
                  <StatusBadge status={loan.status} />
                </button>
              ))}
            </>
          ) : (
            <EmptyMessage message="No applications yet." />
          )}
        </PageSection>
      </div>

      <Card id="apply" className="mt-4 scroll-mt-28 p-6">
        <h2 className="text-[22px] font-bold">Apply for a loan</h2>
        <p className="mt-1.5 text-[15px] text-ink-muted">Tell us what you need. The bank reviews every application.</p>
        <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[1.6fr_1fr]">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-ink-soft">Loan type</label>
              <CustomerDropdown
                value={form.type}
                onChange={(value) => setForm((current) => ({ ...current, type: value }))}
                options={[{ value: '', label: 'Choose a type' }, ...LOAN_TYPE_OPTIONS]}
                className="w-full"
              />
              <FormError message={errors.type} />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-ink-soft">Requested amount</label>
              <input
                className={`input tabular ${errors.amount ? 'input-error' : ''}`}
                type="number"
                min="500"
                max="50000"
                step="0.01"
                placeholder="0.00"
                value={form.amount}
                onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))}
              />
              <FormError message={errors.amount} />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-ink-soft">Loan duration</label>
              <CustomerDropdown
                value={form.months}
                onChange={(value) => setForm((current) => ({ ...current, months: value }))}
                options={[
                  { value: '', label: 'Choose a duration' },
                  { value: '12', label: '12 months' },
                  { value: '24', label: '24 months' },
                  { value: '36', label: '36 months' },
                  { value: '48', label: '48 months' }
                ]}
                className="w-full"
              />
              <FormError message={errors.months} />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-ink-soft">Monthly income</label>
              <input
                className={`input tabular ${errors.income ? 'input-error' : ''}`}
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={form.income}
                onChange={(event) => setForm((current) => ({ ...current, income: event.target.value }))}
              />
              <FormError message={errors.income} />
              {highPayment ? (
                <p className="mt-1.5 rounded-option bg-[#fdf2dc] px-3 py-2 text-[13px] text-[#8a5a00]">
                  This payment is more than 40% of your monthly income. The bank may decline it.
                </p>
              ) : null}
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-ink-soft">Employment status</label>
              <CustomerDropdown
                value={form.employment}
                onChange={(value) => setForm((current) => ({ ...current, employment: value }))}
                options={[{ value: '', label: 'Choose a status' }, ...EMPLOYMENT_OPTIONS]}
                className="w-full"
              />
              <FormError message={errors.employment} />
            </div>
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-ink-soft">Pay into account</label>
              <CustomerDropdown
                value={form.payInto}
                onChange={(value) => setForm((current) => ({ ...current, payInto: value }))}
                options={accounts.map((account) => ({ value: account.id, label: accountOptionLabel(account) }))}
                className="w-full"
              />
              <FormError message={errors.payInto} />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-[13px] font-semibold text-ink-soft">Why do you need this loan?</label>
              <textarea
                className={`input min-h-[120px] rounded-[20px] ${errors.description ? 'input-error' : ''}`}
                maxLength={300}
                value={form.description}
                onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
              />
              <div className="flex justify-between gap-3">
                <FormError message={errors.description} />
                <span className="ml-auto mt-1.5 text-[13px] text-ink-muted">{form.description.length}/300</span>
              </div>
            </div>
          </div>

          <div className="h-fit rounded-option bg-blue-tint/70 p-5">
            <h3 className="text-[18px] font-bold">Estimate</h3>
            <div className="mt-4">
              <InfoLine label="Monthly payment" value={estimate ? formatMoney(estimate.monthly) : '—'} />
              <InfoLine label="Total repayable" value={estimate ? formatMoney(estimate.total) : '—'} />
              <InfoLine label="Interest" value={estimate ? formatMoney(estimate.interest) : '—'} />
            </div>
            <p className="mt-4 text-[13px] text-ink-muted">
              Estimate only, based on 6.7% a year (flat). The bank decides after review.
            </p>
            <button
              type="button"
              className="btn btn-primary mt-5 w-full"
              disabled={loanMutation.isLoading}
              onClick={() => {
                if (validateForm()) setConfirmOpen(true);
              }}
            >
              Submit application
            </button>
          </div>
        </div>
      </Card>

      <Drawer
        open={Boolean(selectedApplication)}
        onClose={() => setSelectedApplicationId('')}
        title={selectedApplication ? loanTypeLabel(selectedApplication.type) : 'Application'}
        footer={
          <button type="button" className="btn btn-ghost" onClick={() => setSelectedApplicationId('')}>Close</button>
        }
      >
        {selectedApplication ? (
          <div className="animate-[fadeIn_.6s_var(--ease)_both]">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[13px] text-ink-muted">{formatDate(selectedApplication.createdAt)}</p>
              <StatusBadge status={selectedApplication.status} />
            </div>
            <div className="mt-6">
              <TimelineRow title="Submitted" date={formatDate(selectedApplication.createdAt)} />
              <TimelineRow
                title="Under review"
                date={selectedApplication.status === 'PENDING' ? 'Waiting' : formatDate(selectedApplication.decidedAt ?? selectedApplication.createdAt)}
                note="The bank is checking your details."
              />
              <TimelineRow
                title="Decision"
                date={selectedApplication.decidedAt ? formatDate(selectedApplication.decidedAt) : 'Waiting'}
                note={decisionLabel}
                last
              />
            </div>
            <div className="mt-6">
              <InfoLine label="Loan type" value={loanTypeLabel(selectedApplication.type)} />
              <InfoLine label="Requested amount" value={formatMoney(selectedApplication.requestedAmountCents)} />
              <InfoLine label="Duration" value={`${selectedApplication.months} months`} />
              <InfoLine label="Monthly income" value={formatMoney(selectedApplication.monthlyIncomeCents)} />
              <InfoLine label="Employment status" value={employmentLabel(selectedApplication.employmentStatus)} />
            </div>
            <div className="mt-4 rounded-option bg-canvas p-4 text-[14px] text-ink-soft">{selectedApplication.description}</div>
            {selectedApplication.rejectionReason ? (
              <p className="mt-4 rounded-option bg-[#fbe6e6] px-4 py-3 text-[13px] text-[#a42a2a]">
                {selectedApplication.rejectionReason}
              </p>
            ) : null}
            {selectedApplication.status === 'APPROVED' || selectedApplication.status === 'ACTIVE' ? (
              <p className="mt-4 text-[13px] text-ink-muted">
                Paid into {accountDisplay(findAccount(accounts, selectedApplication.accountId)) || selectedApplication.accountNumber}
              </p>
            ) : null}
            {selectedApplication.status === 'ACTIVE' ? (
              <button type="button" className="btn btn-ghost btn-sm mt-4" onClick={() => { setSelectedApplicationId(''); skipTo('my-loan'); }}>
                View loan
              </button>
            ) : null}
            {applicationDetailResult.isLoading ? <SkeletonLine className="mt-4 h-20 w-full" /> : null}
          </div>
        ) : null}
      </Drawer>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Submit application?"
        footer={
          <div className="flex justify-end gap-3">
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmOpen(false)}>Back</button>
            <button type="button" className="btn btn-primary" disabled={loanMutation.isLoading} onClick={submitApplication}>
              {loanMutation.isLoading ? 'Submitting…' : 'Submit'}
            </button>
          </div>
        }
      >
        <p className="text-ink-muted">You can’t edit it after sending.</p>
        <div className="mt-5">
          <InfoLine label="Type" value={loanTypeLabel(form.type)} />
          <InfoLine label="Amount" value={formatMoney(parseMoneyToCents(form.amount))} />
          <InfoLine label="Duration" value={form.months ? `${form.months} months` : '—'} />
          <InfoLine label="Estimated payment" value={estimate ? formatMoney(estimate.monthly) : '—'} />
        </div>
      </Modal>
    </CustomerShell>
  );
}
