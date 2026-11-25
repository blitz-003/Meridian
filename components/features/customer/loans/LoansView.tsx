'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { formatDate } from '@/src/lib/dates';
import { formatAccountNumber, formatMoney, parseMoneyToCents } from '@/src/lib/money';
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
  accountDisplay,
  employmentLabel,
  findAccount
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
  ProgressMeter,
  SkeletonLine,
  SkeletonPanel,
  StatCard,
  StatGrid,
  StatusBadge,
  TogglePair
} from '@/components/features/customer/shared/ui';
import {
  APPLICATION_DATE_OPTIONS,
  LOAN_DURATION_OPTIONS,
  LOAN_TABS,
  LOAN_TYPE_FILTER_OPTIONS,
  LOAN_TYPE_OPTIONS,
  type LoanTab,
  type LoanWithExtras,
  amortizedPaymentCents,
  filterLoans,
  isActiveLoan,
  isPendingLoan,
  loanInterestBps,
  loanMonthlyPaymentCents,
  loanRateBps,
  loanRemainingCents,
  loanStatusLabel,
  loanStatusTone,
  loanTitle,
  loanTypeLabel,
  rateLabel
} from './loanData';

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

function LoanStatus({ status }: { status: string }) {
  return <StatusBadge status={status} label={loanStatusLabel(status)} tone={loanStatusTone(status)} />;
}

export default function LoansView() {
  const dispatch = useAppDispatch();
  const [tab, setTab] = useState<LoanTab>('all');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [applicationDate, setApplicationDate] = useState('all');
  const [applyOpen, setApplyOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedLoanId, setSelectedLoanId] = useState('');
  const [showAllSchedule, setShowAllSchedule] = useState(false);
  const [form, setForm] = useState<ApplyForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [extraLoans, setExtraLoans] = useState<LoanWithExtras[]>([]);

  const accountsResult = useCustomerAccounts();
  const loansResult = useCustomerLoans({ pageSize: 100 });
  const accounts = accountsResult.accounts;
  const detailResult = useCustomerLoanDetail(selectedLoanId);
  const loanMutation = useCustomerLoanMutation();

  const loans = useMemo(() => {
    const byId = new Map<string, LoanWithExtras>();
    [...extraLoans, ...(loansResult.loans as LoanWithExtras[])].forEach((loan) => byId.set(loan.id, loan));
    return Array.from(byId.values());
  }, [extraLoans, loansResult.loans]);

  const detail = detailResult.loan?.id === selectedLoanId ? (detailResult.loan as LoanWithExtras) : null;
  const selectedLoan = loans.find((loan) => loan.id === selectedLoanId) ?? null;
  const loan = detail ?? selectedLoan;
  const loading = accountsResult.isLoading || loansResult.isLoading;
  const failed = accountsResult.isError || loansResult.isError;

  const visibleLoans = useMemo(
    () => filterLoans(loans, { tab, search, type: typeFilter, applicationDate }),
    [loans, tab, search, typeFilter, applicationDate]
  );

  const activeLoans = useMemo(() => loans.filter(isActiveLoan), [loans]);
  const remainingBalanceCents = activeLoans.reduce((sum, item) => sum + (loanRemainingCents(item) ?? 0), 0);
  const nextPayment = activeLoans
    .flatMap((item) => {
      const next = item.schedule.find((scheduleItem) => scheduleItem.status !== 'PAID');
      return next ? [{ date: next.dueDate, amountCents: Number(next.amountCents) }] : [];
    })
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0] ?? null;
  const totalRepaidCents = loans.reduce((sum, item) => sum + Number(item.totalPaidCents), 0);

  const amountCents = parseMoneyToCents(form.amount);
  const incomeCents = parseMoneyToCents(form.income);
  const months = Number(form.months);
  const estimate = useMemo(() => {
    if (amountCents <= 0 || !months || !form.type) return null;
    const rateBps = loanRateBps(form.type);
    const monthly = amortizedPaymentCents(amountCents, rateBps, months);
    const total = monthly * months;
    return { monthly, total, interest: total - amountCents, rate: rateLabel(rateBps) };
  }, [amountCents, months, form.type]);
  const highPayment = Boolean(estimate && incomeCents > 0 && estimate.monthly > incomeCents * 0.5);

  const schedule = loan?.schedule ?? [];
  const nextScheduleItem = schedule.find((item) => item.status !== 'PAID') ?? null;
  const nextIndex = schedule.findIndex((item) => item.id === nextScheduleItem?.id);
  const defaultStart = nextIndex > 3 ? nextIndex - 3 : 0;
  const visibleSchedule = showAllSchedule ? schedule : schedule.slice(defaultStart, defaultStart + 8);
  const paidCount = schedule.filter((item) => item.status === 'PAID').length;
  const hasSchedule = Boolean(loan && (schedule.length > 0 || isActiveLoan(loan) || loan.status === 'COMPLETED'));
  const progress = loan?.status === 'COMPLETED'
    ? 100
    : hasSchedule && loan
      ? Math.min(100, (paidCount / Math.max(1, loan.months)) * 100)
      : 0;
  const repayments = useMemo(
    () => [...(loan?.repayments ?? [])].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [loan]
  );
  const paidOutAccount = loan
    ? accountDisplay(findAccount(accounts, loan.accountId)) || (loan.accountNumber ? formatAccountNumber(loan.accountNumber) : '')
    : '';
  const paidOutDate = loan ? loan.disbursementAt ?? loan.decidedAt ?? loan.createdAt : null;
  const disbursementTarget = loan?.disbursementTransactionId ?? loan?.disbursementReference ?? null;
  const payIntoAccount = findAccount(accounts, form.payInto);

  useEffect(() => {
    if (form.payInto || !accounts.length) return;
    const first = accounts.find((account) => account.status === 'ACTIVE') ?? accounts[0];
    setForm((current) => ({ ...current, payInto: first.id }));
  }, [accounts, form.payInto]);

  useEffect(() => {
    setShowAllSchedule(false);
  }, [selectedLoanId]);

  const retry = () => {
    accountsResult.refetch?.();
    loansResult.refetch?.();
    detailResult.refetch?.();
  };

  const openApply = () => {
    setErrors({});
    setApplyOpen(true);
  };

  const closeApply = () => {
    setApplyOpen(false);
    setConfirmOpen(false);
  };

  const validateForm = () => {
    const next: Record<string, string> = {};
    if (amountCents < 50_000 || amountCents > 10_000_000) next.amount = 'Enter an amount between $500 and $100,000.';
    if (!form.type) next.type = 'Choose a loan type.';
    if (![12, 24, 36, 48, 60].includes(months)) next.months = 'Choose a loan duration.';
    if (incomeCents <= 0) next.income = 'Enter your monthly income.';
    else if (estimate && estimate.monthly > incomeCents * 0.5)
      next.income = 'The monthly payment is over half your income. Lower the amount or extend the term.';
    if (!form.employment) next.employment = 'Choose your employment status.';
    if (!form.payInto) next.payInto = 'Choose an account to pay into.';
    const description = form.description.trim();
    if (description.length < 20) next.description = 'Tell us a little more (at least 20 characters).';
    else if (description.length > 300) next.description = 'Use at most 300 characters.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submitApplication = async () => {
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
      ) as LoanWithExtras | null;
      const fallback: LoanWithExtras = {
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
        interestRateBps: loanRateBps(form.type),
        disbursementTransactionId: null,
        disbursementReference: null,
        disbursementAt: null,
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
      const nextLoan = created ?? fallback;
      setExtraLoans((current) => [nextLoan, ...current.filter((item) => item.id !== nextLoan.id)]);
      setForm(EMPTY_FORM);
      setErrors({});
      setConfirmOpen(false);
      setApplyOpen(false);
      setTab('all');
      setSearch('');
      setTypeFilter('all');
      setApplicationDate('all');
      dispatch(showToast('Application submitted. We’ll let you know when it’s reviewed.'));
      loansResult.refetch?.();
    } catch (error) {
      const parsed = parseApiError(error);
      setConfirmOpen(false);
      setErrors(parsed.fieldErrors);
      dispatch(showToast('Something went wrong. Nothing was sent.', 'error'));
    }
  };

  return (
    <CustomerShell
      links={CUSTOMER_LINKS}
      current="/customer/loans"
      action={
        <button type="button" className="btn btn-primary" onClick={openApply}>
          Apply for a loan
        </button>
      }
    >
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <TogglePair value={tab} options={LOAN_TABS} onChange={setTab} />
      </div>

      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold leading-tight tracking-tight">Loans</h1>
          <p className="mt-1 text-[17px] text-ink-muted">
            Track your applications, repayments and remaining balance.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openApply}>
          New application
        </button>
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
            <StatCard label="Remaining balance" value={formatMoney(remainingBalanceCents)} caption={`${activeLoans.length} active loans`} />
            <StatCard
              label={nextPayment ? `Next payment · ${formatDate(nextPayment.date)}` : 'Next payment'}
              value={nextPayment ? formatMoney(nextPayment.amountCents) : '—'}
              caption={nextPayment ? 'Scheduled repayment' : 'No payment due'}
            />
            <StatCard label="Total repaid" value={formatMoney(totalRepaidCents)} caption="Across all loans" />
            <StatCard label="Applications" value={String(loans.length)} caption={`${loans.filter(isPendingLoan).length} under review`} />
          </>
        )}
      </StatGrid>

      <Card className="mt-4 p-0">
        <div className="grid gap-3 p-5 sm:grid-cols-[minmax(0,1fr)_210px_210px]">
          <input
            className="input"
            type="search"
            value={search}
            placeholder="Search by loan ID or type"
            aria-label="Search by loan ID or type"
            onChange={(event) => setSearch(event.target.value)}
          />
          <CustomerDropdown
            value={typeFilter}
            onChange={setTypeFilter}
            options={LOAN_TYPE_FILTER_OPTIONS}
            placeholder="All loan types"
            ariaLabel="Loan type filter"
            className="w-full"
          />
          <CustomerDropdown
            value={applicationDate}
            onChange={setApplicationDate}
            options={APPLICATION_DATE_OPTIONS}
            placeholder="Any application date"
            ariaLabel="Application date filter"
            className="w-full"
          />
        </div>

        {loading ? (
          <div className="px-5 pb-5">
            <SkeletonPanel lines={5} />
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="table min-w-[640px]">
                <thead>
                  <tr>
                    <th>Loan</th>
                    <th>Amount</th>
                    <th>Term</th>
                    <th>Status</th>
                    <th className="text-right">Remaining</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleLoans.map((item) => {
                    const remaining = loanRemainingCents(item);
                    return (
                      <tr
                        key={item.id}
                        tabIndex={0}
                        className="cursor-pointer"
                        onClick={() => setSelectedLoanId(item.id)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            setSelectedLoanId(item.id);
                          }
                        }}
                      >
                        <td>
                          <div className="flex items-center gap-3">
                            <span className="avatar">{loanTitle(item).charAt(0).toUpperCase()}</span>
                            <div className="min-w-0">
                              <span className="block font-semibold text-ink">{loanTitle(item)}</span>
                              <span className="block truncate text-[13px] text-ink-muted">
                                {loanTypeLabel(item.type)} · {item.id}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="tabular font-semibold text-ink">{formatMoney(item.requestedAmountCents)}</td>
                        <td>{item.months} months</td>
                        <td><LoanStatus status={item.status} /></td>
                        <td className="tabular text-right font-semibold text-ink">
                          {remaining === null ? '—' : formatMoney(remaining)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {!visibleLoans.length ? (
              <div className="px-5 py-12 text-center text-ink-muted">
                <b className="mb-1.5 block text-[17px] text-ink">No loans found</b>
                Try a different ID, loan type, status or date range.
              </div>
            ) : null}

            <p className="border-t border-line px-5 py-3 text-[13px] text-ink-muted">
              {visibleLoans.length} {visibleLoans.length === 1 ? 'loan' : 'loans'}
              {visibleLoans.length < loans.length ? ` of ${loans.length}` : ''}
            </p>
          </>
        )}
      </Card>

      <Drawer
        open={Boolean(loan)}
        onClose={() => setSelectedLoanId('')}
        title={loan ? loanTitle(loan) : 'Loan detail'}
        className="w-[min(480px,calc(100vw-24px))]"
        footer={
          <Link href="/customer/transactions?type=LOAN_REPAYMENT" className="btn btn-ghost">
            View all in Transactions
          </Link>
        }
      >
        {loan ? (
          <div className="animate-[fadeIn_.6s_var(--ease)_both]">
            <div className="dark-card">
              <p className="text-[13px] text-muted-d">
                {hasSchedule ? 'Remaining balance' : 'Requested amount'}
              </p>
              <p className="tabular mt-2 text-[34px] font-bold leading-none text-white">
                {formatMoney(
                  hasSchedule
                    ? loanRemainingCents(loan) ?? loan.approvedAmountCents ?? loan.requestedAmountCents
                    : loan.requestedAmountCents
                )}
              </p>
              {hasSchedule ? (
                <>
                  <div className="mt-4">
                    <ProgressMeter value={progress} />
                  </div>
                  <p className="mt-2 text-[13px] text-muted-d">
                    {loan.status === 'COMPLETED' ? 'Fully repaid' : `${paidCount} of ${loan.months} payments made`}
                  </p>
                </>
              ) : (
                <div className="mt-4">
                  <LoanStatus status={loan.status} />
                </div>
              )}
            </div>

            <div className="mt-3">
              <InfoLine label="Loan ID" value={loan.id} />
              <InfoLine label="Status" value={<LoanStatus status={loan.status} />} />
              <InfoLine label="Loan type" value={loanTypeLabel(loan.type)} />
              <InfoLine label="Amount" value={formatMoney(loan.approvedAmountCents ?? loan.requestedAmountCents)} />
              <InfoLine label="Interest rate" value={rateLabel(loanInterestBps(loan))} />
              <InfoLine label="Term" value={`${loan.months} months`} />
              <InfoLine label="Monthly payment" value={formatMoney(loanMonthlyPaymentCents(loan))} />
              <InfoLine label="Applied" value={formatDate(loan.createdAt)} />
              {loan.decidedAt && paidOutDate ? (
                <>
                  <InfoLine
                    label="Paid out"
                    value={paidOutAccount ? `${paidOutAccount} · ${formatDate(paidOutDate)}` : formatDate(paidOutDate)}
                  />
                  <InfoLine
                    label="Disbursement"
                    value={
                      disbursementTarget ? (
                        <Link
                          href={`/customer/transactions?txn=${encodeURIComponent(disbursementTarget)}`}
                          className="font-semibold text-blue-d underline"
                        >
                          {loan.disbursementReference ?? disbursementTarget}
                        </Link>
                      ) : (
                        '—'
                      )
                    }
                  />
                </>
              ) : null}
              {loan.rejectionReason ? <InfoLine label="Review note" value={loan.rejectionReason} /> : null}
              {isPendingLoan(loan) ? <InfoLine label="Review note" value="Waiting for staff review" /> : null}
            </div>

            <h3 className="mt-7 text-[16px] font-bold text-ink">Amortization schedule</h3>
            {hasSchedule && schedule.length ? (
              <>
                <div className="mt-2 max-h-[280px] overflow-auto rounded-[20px] border border-line">
                  <table className="table min-w-0">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Due</th>
                        <th className="text-right">Payment</th>
                        <th className="text-right">Balance</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleSchedule.map((item) => {
                        const next = item.id === nextScheduleItem?.id;
                        return (
                          <tr key={item.id} className={next ? 'bg-blue-t' : undefined}>
                            <td className="tabular">{item.sequence}</td>
                            <td>{formatDate(item.dueDate)}</td>
                            <td className="tabular text-right">{formatMoney(item.amountCents)}</td>
                            <td className="tabular text-right">{formatMoney(item.balanceAfterCents)}</td>
                            <td>
                              <StatusBadge
                                status={item.status}
                                label={item.status === 'PAID' ? 'Paid' : next ? 'Next' : 'Upcoming'}
                                tone={item.status === 'PAID' ? 'success' : next ? 'info' : 'neutral'}
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {schedule.length > 8 ? (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm mt-3"
                    onClick={() => setShowAllSchedule((current) => !current)}
                  >
                    {showAllSchedule ? 'Show fewer' : `Show all ${schedule.length} payments`}
                  </button>
                ) : null}
              </>
            ) : (
              <p className="py-4 text-[14px] text-ink-muted">
                {isPendingLoan(loan)
                  ? 'Your schedule appears here once an admin approves this application.'
                  : 'No schedule was created for this application.'}
              </p>
            )}

            <h3 className="mt-7 text-[16px] font-bold text-ink">Repayment history</h3>
            {repayments.length ? (
              <>
                {repayments.map((repayment) => {
                  const item = schedule.find((scheduleItem) => scheduleItem.transactionId === repayment.id);
                  return (
                    <Link
                      key={repayment.id}
                      href={`/customer/transactions?txn=${encodeURIComponent(repayment.id)}`}
                      className="info-row hover:bg-blue-tint/50"
                    >
                      <span>
                        <span className="block font-semibold text-ink">
                          {formatDate(repayment.createdAt)} · {repayment.reference}
                        </span>
                        <span className="mt-0.5 block text-[13px] text-ink-muted">
                          Payment {item?.sequence ?? '—'}
                        </span>
                      </span>
                      <span className="info-value">{formatMoney(repayment.amountCents)}</span>
                    </Link>
                  );
                })}
              </>
            ) : (
              <p className="py-4 text-[14px] text-ink-muted">No payments yet.</p>
            )}
            {detailResult.isLoading ? <SkeletonLine className="mt-4 h-20 w-full" /> : null}
          </div>
        ) : null}
      </Drawer>

      <Modal
        open={applyOpen && !confirmOpen}
        onClose={closeApply}
        title="Apply for a loan"
        width={720}
        footer={
          <div className="flex justify-end gap-3">
            <button type="button" className="btn btn-ghost" onClick={closeApply}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                if (validateForm()) setConfirmOpen(true);
              }}
            >
              Review application
            </button>
          </div>
        }
      >
        <p className="mt-1.5 text-[15px] text-ink-muted">
          Tell us what you need. A staff member reviews every application before it goes to an admin for approval.
        </p>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-ink-soft">Loan type</label>
            <CustomerDropdown
              value={form.type}
              onChange={(value) => setForm((current) => ({ ...current, type: value }))}
              options={[{ value: '', label: 'Choose a loan type' }, ...LOAN_TYPE_OPTIONS]}
              className="w-full"
            />
            <FormError message={errors.type} />
          </div>
          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-ink-soft">Amount (USD)</label>
            <input
              className={`input tabular ${errors.amount ? 'input-error' : ''}`}
              type="number"
              min="500"
              max="100000"
              step="0.01"
              placeholder="10,000"
              value={form.amount}
              onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))}
            />
            <FormError message={errors.amount} />
          </div>
          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-ink-soft">Duration</label>
            <CustomerDropdown
              value={form.months}
              onChange={(value) => setForm((current) => ({ ...current, months: value }))}
              options={[{ value: '', label: 'Choose a duration' }, ...LOAN_DURATION_OPTIONS]}
              className="w-full"
            />
            <FormError message={errors.months} />
          </div>
          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-ink-soft">Monthly income (USD)</label>
            <input
              className={`input tabular ${errors.income ? 'input-error' : ''}`}
              type="number"
              min="0"
              step="0.01"
              placeholder="3,500"
              value={form.income}
              onChange={(event) => setForm((current) => ({ ...current, income: event.target.value }))}
            />
            <FormError message={errors.income} />
          </div>
          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-ink-soft">Employment</label>
            <CustomerDropdown
              value={form.employment}
              onChange={(value) => setForm((current) => ({ ...current, employment: value }))}
              options={[{ value: '', label: 'Choose one' }, ...EMPLOYMENT_OPTIONS]}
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
            <label className="mb-1.5 block text-[13px] font-semibold text-ink-soft">What is the loan for?</label>
            <textarea
              className={`input min-h-[120px] rounded-[20px] ${errors.description ? 'input-error' : ''}`}
              maxLength={300}
              placeholder="Describe how you plan to use the money"
              value={form.description}
              onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
            />
            <div className="flex justify-between gap-3">
              <FormError message={errors.description} />
              <span className="ml-auto mt-1.5 text-[13px] text-ink-muted">{form.description.length}/300</span>
            </div>
          </div>
        </div>
        <div className="mt-4 rounded-[20px] bg-blue-t px-4 py-3 text-[14px] font-semibold text-blue-d">
          {estimate
            ? `Estimated payment: ${formatMoney(estimate.monthly)} a month at ${estimate.rate}. Total repayable ${formatMoney(estimate.total)}.`
            : 'Choose a loan type, amount and duration to see your estimated monthly payment.'}
        </div>
        {highPayment ? (
          <p className="mt-3 text-[13px] text-[#8a5a00]">
            The monthly payment is over half your income. Lower the amount or extend the term.
          </p>
        ) : null}
      </Modal>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Submit application?"
        footer={
          <div className="flex justify-end gap-3">
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmOpen(false)}>
              Back
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={loanMutation.isLoading}
              onClick={submitApplication}
            >
              {loanMutation.isLoading ? 'Submitting…' : 'Submit application'}
            </button>
          </div>
        }
      >
        <p className="text-ink-muted">You can’t edit it after sending.</p>
        <div className="mt-5">
          <InfoLine label="Type" value={loanTypeLabel(form.type)} />
          <InfoLine label="Amount" value={formatMoney(amountCents)} />
          <InfoLine label="Duration" value={months ? `${months} months` : '—'} />
          <InfoLine label="Estimated payment" value={estimate ? formatMoney(estimate.monthly) : '—'} />
          <InfoLine label="Paid into" value={payIntoAccount ? accountOptionLabel(payIntoAccount) : '—'} />
        </div>
      </Modal>
    </CustomerShell>
  );
}
