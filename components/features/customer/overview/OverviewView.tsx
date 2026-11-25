'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { formatDate } from '@/src/lib/dates';
import { formatAccountNumber, formatMoney } from '@/src/lib/money';
import type { MonthPoint } from '@/src/lib/types';
import {
  accountOptionLabel,
  isAccountUsable,
  useCustomerAccountOverview,
  useCustomerAccounts,
  useCustomerAnalytics
} from '@/components/features/customer/shared/api';
import {
  accountTitle,
  CUSTOMER_LINKS,
  clampShare,
  DISTRIBUTION_COLORS,
  findAccount,
  sumCents,
  transactionAmount
} from '@/components/features/customer/shared/data';
import {
  Card,
  CustomerDropdown,
  CustomerShell,
  StatCard,
  EmptyMessage,
  ErrorMessage,
  PageSection,
  ProgressMeter,
  SegmentedMeter,
  SkeletonLine,
  SkeletonPanel,
  StatGrid,
  StatusBadge
} from '@/components/features/customer/shared/ui';

type ChartTooltipProps = {
  active?: boolean;
  payload?: Array<{ payload?: MonthPoint }>;
};

function ChartTooltip({ active, payload }: ChartTooltipProps) {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload;
  if (!point) return null;
  return (
    <div className="rounded-option border border-line bg-white px-3 py-2 text-[13px] shadow-card">
      <span className="text-ink-muted">{point.month}</span>
      <span className="tabular ml-3 font-semibold text-ink">{formatMoney(point.value)}</span>
    </div>
  );
}

function MonthBars({ points }: { points: MonthPoint[] }) {
  if (!points.length) {
    return (
      <div className="flex h-[170px] items-end gap-2.5 pt-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="h-[3%] flex-1 rounded-t-lg bg-blue-tint" />
        ))}
      </div>
    );
  }
  return (
    <div className="h-[170px] pt-3">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={points} margin={{ top: 4, right: 0, bottom: 0, left: 0 }} barCategoryGap={10}>
          <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#6f7a8b', fontSize: 12 }} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(28,105,212,.06)' }} />
          <Bar dataKey="value" radius={[8, 8, 4, 4]} maxBarSize={38}>
            {points.map((point, index) => (
              <Cell key={`${point.month}-${index}`} fill={index === points.length - 1 ? '#6aa5ee' : '#1c69d4'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function LoadingStat() {
  return (
    <div className="stat-card">
      <SkeletonLine className="h-3 w-24" />
      <SkeletonLine className="mt-4 h-8 w-32" />
      <SkeletonLine className="mt-3 h-3 w-28" />
    </div>
  );
}

export default function OverviewView() {
  const router = useRouter();
  const [accountId, setAccountId] = useState('');
  const accountsResult = useCustomerAccounts();
  const overviewResult = useCustomerAccountOverview(accountId);
  const analyticsResult = useCustomerAnalytics(accountId);

  const analyticsAccounts = analyticsResult.analytics?.accounts;
  const accounts = useMemo(
    () => (accountsResult.accounts.length ? accountsResult.accounts : analyticsAccounts ?? []),
    [accountsResult.accounts, analyticsAccounts]
  );
  const overview = overviewResult.overview ?? analyticsResult.analytics ?? null;
  const loading = accountsResult.isLoading || (Boolean(accountId) && (overviewResult.isLoading || analyticsResult.isLoading));
  const failed = accountsResult.isError || overviewResult.isError || analyticsResult.isError;
  const selectedAccount = findAccount(accounts, accountId);
  const frozen = Boolean(selectedAccount && !isAccountUsable(selectedAccount));

  useEffect(() => {
    if (accountId || !accounts.length) return;
    const firstUsable = accounts.find((account) => isAccountUsable(account));
    setAccountId((firstUsable ?? accounts[0]).id);
  }, [accounts, accountId]);

  const totalBalance = accounts.length
    ? sumCents(accounts.map((account) => account.balanceCents))
    : overview?.totalBalanceCents ?? 0;
  const activeLoan = overview?.activeLoan ?? null;
  const recent = useMemo(() => overview?.recentTransactions ?? [], [overview]);
  const spending = useMemo(() => overview?.monthlySpending ?? [], [overview]);
  const deposits = useMemo(() => overview?.monthlyDeposits ?? [], [overview]);
  const distribution = useMemo(() => overview?.distribution ?? [], [overview]);

  const loanBase = activeLoan ? activeLoan.approvedAmountCents ?? activeLoan.requestedAmountCents : 0;
  const loanPaid = activeLoan ? Math.max(0, loanBase - activeLoan.remainingCents) : 0;
  const loanProgress = loanBase > 0 ? Math.min(100, (loanPaid / loanBase) * 100) : 0;

  const skipTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const pageLinks = [
    { label: 'Balance', href: '#balance', onClick: () => skipTo('balance') },
    { label: 'Spending', href: '#spending', onClick: () => skipTo('spending') },
    { label: 'Loan', href: '#loan', onClick: () => skipTo('loan') },
    { label: 'Activity', href: '#activity', onClick: () => skipTo('activity') }
  ];

  const retry = () => {
    accountsResult.refetch?.();
    overviewResult.refetch?.();
    analyticsResult.refetch?.();
  };

  return (
    <CustomerShell
      links={CUSTOMER_LINKS}
      current="/customer/overview"
      pageLinks={pageLinks}
      action={
        <button
          type="button"
          className="btn btn-primary"
          disabled={frozen}
          onClick={() => router.push('/customer/payments')}
        >
          Send money
        </button>
      }
    >
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[32px] font-bold leading-tight tracking-tight">Overview</h1>
          <p className="mt-1 text-[17px] text-ink-muted">Your balances and recent activity.</p>
        </div>
        <CustomerDropdown
          value={accountId}
          onChange={setAccountId}
          options={accounts.map((account) => ({ value: account.id, label: accountOptionLabel(account) }))}
          placeholder="Choose an account"
          className="w-full sm:w-[320px]"
        />
      </div>

      {frozen ? (
        <div className="mb-4 rounded-option bg-[#fdf2dc] px-4 py-3 text-[14px] text-[#8a5a00]">
          This account is frozen. You can see your balance but can’t send money. Contact the bank for help.
        </div>
      ) : null}

      {failed ? (
        <div className="mb-4">
          <ErrorMessage message="We couldn’t load your overview" onRetry={retry} />
        </div>
      ) : null}

      <StatGrid>
        {loading ? (
          <>
            <LoadingStat />
            <LoadingStat />
            <LoadingStat />
            <LoadingStat />
          </>
        ) : (
          <>
            <StatCard label="Total balance" value={formatMoney(totalBalance)} caption="All accounts" />
            <StatCard
              label="Total deposits"
              value={formatMoney(overview?.depositsCents ?? 0)}
              caption={`${accountTitle(selectedAccount)} · last 6 months`}
            />
            <StatCard
              label="Total withdrawals"
              value={formatMoney(overview?.withdrawalsCents ?? 0)}
              caption={`${accountTitle(selectedAccount)} · last 6 months`}
            />
            <StatCard
              label="Active loans"
              value={String(activeLoan ? 1 : 0)}
              caption={activeLoan ? `${formatMoney(activeLoan.remainingCents)} remaining` : 'No active loans'}
            />
          </>
        )}
      </StatGrid>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[1fr_1.6fr]">
        <Card id="balance" className="scroll-mt-28">
          {loading || !selectedAccount ? (
            <SkeletonPanel lines={5} className="p-6" />
          ) : (
            <div className="dark-card">
              <p className="text-[13px] text-muted-d">{accountTitle(selectedAccount)} balance</p>
              <p className="tabular mt-1.5 text-[34px] font-bold text-white sm:text-[40px]">
                {formatMoney(selectedAccount.balanceCents)}
              </p>
              <div className="mt-4">
                <div className="divider-row">
                  <span className="text-[13px] text-muted-d">Account number</span>
                  <span className="tabular text-sm font-semibold text-white">
                    {formatAccountNumber(selectedAccount.number)}
                  </span>
                </div>
                <div className="divider-row">
                  <span className="text-[13px] text-muted-d">Account type</span>
                  <span className="text-sm font-semibold text-white">{accountTitle(selectedAccount)}</span>
                </div>
                <div className="flex items-center justify-between gap-4 pt-3">
                  <span className="text-[13px] text-muted-d">Status</span>
                  <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
                    {selectedAccount.status === 'ACTIVE' ? 'Active' : selectedAccount.status === 'FROZEN' ? 'Frozen' : 'Inactive'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </Card>

        <PageSection
          id="spending"
          className="scroll-mt-28"
          title="Monthly spending"
          caption="June to November, completed payments"
          action={
            <span className="tabular text-[20px] font-bold">
              {formatMoney(sumCents(spending.map((point) => point.value)))}
            </span>
          }
        >
          {loading ? <SkeletonLine className="h-[170px] w-full" /> : <MonthBars points={spending} />}
        </PageSection>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <PageSection
          title="Monthly deposits"
          caption="June to November, money received"
          action={
            <span className="tabular text-[20px] font-bold">
              {formatMoney(sumCents(deposits.map((point) => point.value)))}
            </span>
          }
        >
          {loading ? <SkeletonLine className="h-[170px] w-full" /> : <MonthBars points={deposits} />}
        </PageSection>

        <PageSection title="Transaction distribution" caption="Share of completed activity by type">
          {loading ? (
            <SkeletonPanel lines={4} />
          ) : distribution.length ? (
            <>
              <div className="mb-2">
                <SegmentedMeter
                  segments={distribution.map((item, index) => ({
                    label: item.label,
                    value: item.valueCents,
                    color: item.color ?? DISTRIBUTION_COLORS[index % DISTRIBUTION_COLORS.length]
                  }))}
                />
              </div>
              <div>
                {distribution.map((item, index) => (
                  <div key={`${item.label}-row-${index}`} className="flex items-center justify-between gap-3 border-b border-line py-3 last:border-0">
                    <span className="flex items-center gap-2 text-sm text-ink-soft">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: item.color ?? DISTRIBUTION_COLORS[index % DISTRIBUTION_COLORS.length] }}
                      />
                      {item.label}
                    </span>
                    <span className="tabular text-sm font-semibold">
                      {clampShare(item.share).toFixed(0)}% · {formatMoney(item.valueCents)}
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <EmptyMessage message="No completed activity to distribute yet." />
          )}
        </PageSection>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[1fr_1.6fr]">
        <PageSection
          id="loan"
          className="scroll-mt-28"
          title="Active loan"
          caption={activeLoan ? `${activeLoan.type} · ${activeLoan.months} months` : undefined}
        >
          {loading ? (
            <SkeletonPanel lines={5} />
          ) : activeLoan ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="tabular text-[28px] font-bold">{formatMoney(activeLoan.remainingCents)} left</p>
                <StatusBadge status={activeLoan.status} />
              </div>
              <div className="mt-3.5">
                <ProgressMeter value={loanProgress} />
              </div>
              <p className="mt-2 text-[13px] text-ink-muted">{loanProgress.toFixed(0)}% repaid</p>
              <div className="mt-3">
                <div className="info-row">
                  <span className="info-label">Monthly payment</span>
                  <span className="info-value">{formatMoney(activeLoan.monthlyPaymentCents)}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Next payment</span>
                  <span className="info-value">
                    {activeLoan.nextPaymentDate ? formatDate(activeLoan.nextPaymentDate) : '—'}
                  </span>
                </div>
              </div>
              <button type="button" className="btn btn-ghost btn-sm mt-3.5" onClick={() => router.push('/customer/loans')}>
                View loan details
              </button>
            </>
          ) : (
            <div className="py-4 text-center">
              <p className="text-ink-muted">You have no active loan.</p>
              <button type="button" className="btn btn-primary mt-4" onClick={() => router.push('/customer/loans#apply')}>
                Apply for a loan
              </button>
            </div>
          )}
        </PageSection>

        <PageSection
          id="activity"
          className="scroll-mt-28"
          title="Recent transactions"
          action={
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => router.push('/customer/transactions')}>
              View all
            </button>
          }
        >
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }, (_, index) => (
                <SkeletonLine key={index} className="h-10 w-full" />
              ))}
            </div>
          ) : recent.length ? (
            <div className="table-wrap">
              <table className="table min-w-[620px]">
                <thead>
                  <tr>
                    <th>Transaction ID</th>
                    <th>Description</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th className="text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.slice(0, 5).map((transaction) => {
                    const amount = transactionAmount(transaction);
                    return (
                      <tr
                        key={transaction.id}
                        className="cursor-pointer"
                        onClick={() => router.push(`/customer/transactions?txn=${encodeURIComponent(transaction.id)}`)}
                      >
                        <td className="relative tabular font-semibold text-ink">
                          <span className="row-marker" />
                          {transaction.id}
                        </td>
                        <td>{transaction.description}</td>
                        <td>{formatDate(transaction.createdAt)}</td>
                        <td><StatusBadge status={transaction.status} /></td>
                        <td className={`tabular text-right font-semibold ${amount > 0 ? 'text-[#1f7a45]' : 'text-ink'}`}>
                          {amount > 0 ? '+' : '−'}{formatMoney(Math.abs(amount))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyMessage message="No transactions yet. Money you send or receive will show up here." />
          )}
        </PageSection>
      </div>
    </CustomerShell>
  );
}
