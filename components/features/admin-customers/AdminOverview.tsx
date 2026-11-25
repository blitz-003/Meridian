'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { useGetAdminAnalyticsQuery } from '@/src/features/analytics/api';
import { formatCompactMoney } from '@/src/lib/money';
import { formatDate } from '@/src/lib/dates';
import { Card, Dropdown, EmptyState, ErrorBanner, MiniBarChart, PageHeader, ProgressBar, SegmentedBar, Skeleton, SkeletonBlock, StatCard } from './ui';

const PERIOD_OPTIONS = [
  { value: '6m', label: 'Last 6 months' },
  { value: '12m', label: 'Last 12 months' },
  { value: 'ytd', label: 'This year' }
];

const BLUE = '#1c69d4';
const BLUE_LIGHT = '#6aa5ee';

function ChartCard({
  title,
  subtitle,
  value,
  children,
  id
}: {
  title: string;
  subtitle?: string;
  value?: string;
  children: ReactNode;
  id?: string;
}) {
  return (
    <Card className="surface p-6" >
      <div id={id} className="scroll-mt-32">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-bold">{title}</h2>
            {subtitle ? <p className="mt-1 text-[13px] muted">{subtitle}</p> : null}
          </div>
          {value ? <span className="text-lg font-bold tabular">{value}</span> : null}
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </Card>
  );
}

function BarTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number; name?: string }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-option bg-white px-3 py-2 text-[13px] shadow-card">
      <p className="font-semibold">{label}</p>
      {payload.map((entry, index) => (
        <p key={index} className="muted">
          {entry.name ?? 'Value'}: <span className="font-semibold tabular">{entry.value.toLocaleString()}</span>
        </p>
      ))}
    </div>
  );
}

function Reveal({ index, children }: { index: number; children: ReactNode }) {
  return (
    <div className="reveal" style={{ animationDelay: `${index * 0.1}s` }}>
      {children}
    </div>
  );
}

export function AdminOverview() {
  const [period, setPeriod] = useState('6m');
  const { data, isLoading, isError, refetch, isFetching } = useGetAdminAnalyticsQuery({ period });

  const stats = data?.stats ?? [];
  const volume = data?.monthlyVolume ?? [];
  const distribution = data?.accountDistribution ?? [];
  const flows = data?.depositsVsWithdrawals ?? [];
  const loans = data?.loanApprovalStats ?? [];
  const activity = data?.monthlyActivity ?? [];
  const attention = data?.needsAttention ?? [];
  const recent = data?.recentActivity ?? [];
  const volumeTotal = volume.reduce((sum, point) => sum + point.value, 0);
  const netFlowCents = flows.reduce((sum, point) => sum + point.deposits - point.withdrawals, 0) * 100;
  const hasAnyData = volume.length + distribution.length + flows.length + activity.length > 0;

  return (
    <div className="mx-auto w-full max-w-[1160px] space-y-4">
      <PageHeader
        title="Bank overview"
        description="Everything happening across the bank."
        action={
          <div className="w-[220px]">
            <Dropdown value={period} onChange={setPeriod} options={PERIOD_OPTIONS} ariaLabel="Period" />
          </div>
        }
      />

      {isError ? (
        <ErrorBanner message="We couldn’t load the overview" onRetry={() => refetch()} />
      ) : null}

      <div id="summary" className="scroll-mt-32">
        {isLoading ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <Reveal key={index} index={index}>
                  <SkeletonBlock className="h-[116px] w-full" />
                </Reveal>
              ))}
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <Reveal key={index} index={index + 4}>
                  <SkeletonBlock className="h-[116px] w-full" />
                </Reveal>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {stats.slice(0, 4).map((stat, index) => (
                <Reveal key={stat.label} index={index}>
                  <StatCard label={stat.label} value={stat.value} caption={stat.caption} />
                </Reveal>
              ))}
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {stats.slice(4).map((stat, index) => (
                <Reveal key={stat.label} index={index + 4}>
                  <StatCard label={stat.label} value={stat.value} caption={stat.caption} href={stat.href} />
                </Reveal>
              ))}
            </div>
          </div>
        )}
      </div>

      {!isLoading && !isError && !hasAnyData ? (
        <Card className="surface p-8">
          <EmptyState title="No data for this period." message="Try another period to see bank activity." />
        </Card>
      ) : null}

      <div className={`grid grid-cols-1 gap-4 lg:grid-cols-[1.6fr_1fr] ${isFetching ? 'opacity-70' : 'opacity-100'} transition-opacity`}>
        <Reveal index={8}>
        <ChartCard
          id="volume"
          title="Monthly transaction volume"
          subtitle="Number of transactions per month"
          value={volumeTotal.toLocaleString()}
        >
          {isLoading ? (
            <Skeleton className="h-[170px] w-full" />
          ) : volume.length === 0 ? (
            <EmptyState title="No data for this period." />
          ) : (
            <div className="h-[190px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={volume} margin={{ top: 8, right: 4, left: -20, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#eef0f3" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#6f7a8b', fontSize: 12 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6f7a8b', fontSize: 12 }} />
                  <Tooltip content={<BarTooltip />} cursor={{ fill: '#f1f6fd' }} />
                  <Bar dataKey="value" name="Transactions" radius={[8, 8, 4, 4]}>
                    {volume.map((point, index) => (
                      <Cell key={point.month} fill={index === volume.length - 1 ? BLUE_LIGHT : BLUE} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>
        </Reveal>

        <Reveal index={9}>
        <ChartCard id="accounts" title="Account distribution" subtitle="By account type">
          {isLoading ? (
            <Skeleton className="h-[170px] w-full" />
          ) : distribution.length === 0 ? (
            <EmptyState title="No data for this period." />
          ) : (
            <div>
              <SegmentedBar items={distribution.map((item) => ({ label: item.label, value: item.valueCents, color: item.color }))} />
              <div className="mt-5 space-y-3">
                {distribution.map((item) => (
                  <div key={item.label} className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: item.color }} />
                      {item.label}
                    </span>
                    <span className="tabular muted">
                      {item.share}% · {item.valueCents.toLocaleString('en-US')} accounts
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between border-t border-line pt-3 text-sm font-bold">
                  <span>Total</span>
                  <span className="tabular">{distribution.reduce((sum, item) => sum + item.valueCents, 0).toLocaleString('en-US')}</span>
                </div>
              </div>
            </div>
          )}
        </ChartCard>
        </Reveal>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Reveal index={10}>
        <ChartCard
          title="Deposits vs withdrawals"
          subtitle="Money in and out per month, in millions"
          value={`${netFlowCents >= 0 ? '+' : '-'}${formatCompactMoney(Math.abs(netFlowCents))} net inflow`}
        >
          {isLoading ? (
            <Skeleton className="h-[190px] w-full" />
          ) : flows.length === 0 ? (
            <EmptyState title="No data for this period." />
          ) : (
            <div>
              <div className="mb-3 flex gap-4 text-[13px] muted">
                <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: BLUE }} />Deposits</span>
                <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: BLUE_LIGHT }} />Withdrawals</span>
              </div>
              <div className="h-[190px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={flows} margin={{ top: 8, right: 4, left: -20, bottom: 0 }} barGap={2}>
                    <CartesianGrid vertical={false} stroke="#eef0f3" />
                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#6f7a8b', fontSize: 12 }} />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#6f7a8b', fontSize: 12 }}
                      tickFormatter={(value) => formatCompactMoney(Number(value))}
                    />
                    <Tooltip
                      cursor={{ fill: '#f1f6fd' }}
                      formatter={(value) => formatCompactMoney(Number(value))}
                    />
                    <Bar dataKey="deposits" name="Deposits" fill={BLUE} radius={[8, 8, 4, 4]} />
                    <Bar dataKey="withdrawals" name="Withdrawals" fill={BLUE_LIGHT} radius={[8, 8, 4, 4]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </ChartCard>
        </Reveal>

        <Reveal index={11}>
        <ChartCard id="loans" title="Loan approval statistics" value={`${loans.reduce((sum, item) => sum + item.count, 0).toLocaleString()} applications`}>
          {isLoading ? (
            <Skeleton className="h-[190px] w-full" />
          ) : loans.length === 0 ? (
            <EmptyState title="No data for this period." />
          ) : (
            <div className="space-y-5">
              {loans.map((item) => (
                <div key={item.label}>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-semibold">{item.label}</span>
                    <span className="tabular muted">{item.count.toLocaleString('en-US')} · {item.share}%</span>
                  </div>
                  <div className="mt-2"><ProgressBar value={item.share} color={item.color} /></div>
                </div>
              ))}
            </div>
          )}
        </ChartCard>
        </Reveal>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Reveal index={12}>
        <ChartCard title="Monthly banking activity" subtitle="New accounts opened per month">
          {isLoading ? (
            <Skeleton className="h-[170px] w-full" />
          ) : activity.length === 0 ? (
            <EmptyState title="No data for this period." />
          ) : (
            <MiniBarChart
              data={activity.map((point) => ({ label: point.month, value: point.value }))}
              height={170}
              formatValue={(value) => value.toLocaleString()}
            />
          )}
        </ChartCard>
        </Reveal>

        <Reveal index={13}>
        <ChartCard title="Needs your attention">
          {isLoading ? (
            <Skeleton className="h-[170px] w-full" />
          ) : attention.length === 0 ? (
            <EmptyState title="Nothing needs your attention." />
          ) : (
            <div className="divide-y divide-line">
              {attention.map((item) => (
                <Link key={item.label} href={item.href} className="flex items-center justify-between gap-4 py-4 transition-colors hover:bg-blue-tint/40">
                  <span className="flex items-baseline gap-3">
                    <span className="text-[22px] font-bold tabular">{item.count}</span>
                    <span className="text-sm text-ink-soft">{item.label}</span>
                  </span>
                  <span className="btn btn-ghost btn-sm">Open</span>
                </Link>
              ))}
            </div>
          )}
        </ChartCard>
        </Reveal>
      </div>

      <Reveal index={14}>
      <ChartCard title="Recent activity">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, index) => <SkeletonBlock key={index} className="h-10 w-full" />)}
          </div>
        ) : recent.length === 0 ? (
          <EmptyState title="No recent activity." />
        ) : (
          <div className="divide-y divide-line">
            {recent.map((item) => (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-semibold text-ink">{item.action}</p>
                  <p className="text-[13px] muted">{item.actor} · {item.entityType} · {item.entityId}</p>
                </div>
                <span className="text-[13px] muted tabular">{formatDate(item.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </ChartCard>
      </Reveal>
    </div>
  );
}
