import { Prisma } from '@prisma/client';
import { prisma } from '@/server/data/prisma';
import { apiError } from '@/server/api/errors';
import type { AccountDTO, AccountOverviewDTO, AdminAnalyticsDTO, AuditLogDTO, CustomerAnalyticsDTO, DistributionItem, MonthPoint, TransactionDTO, UserDTO } from '@/src/lib/types';
import { mapLoan, mapTransaction } from '@/server/domain/loans';

type MonthMeta = { key: string; year: number; month: number; label: string };
type CustomerAggregateRow = { year: number; month: number; spent: bigint; deposited: bigint };
type AdminTransactionMonthRow = { year: number; month: number; count: number; deposits: bigint; withdrawals: bigint };
type AccountMonthRow = { year: number; month: number; count: number };

export type CustomerDashboardData = {
  accounts: AccountDTO[];
  overview: AccountOverviewDTO;
  analytics: CustomerAnalyticsDTO;
};

const transactionSelect = {
  id: true,
  reference: true,
  type: true,
  status: true,
  amountCents: true,
  feeCents: true,
  description: true,
  createdAt: true,
  fromAccountId: true,
  toAccountId: true,
  failureReason: true,
  reversedAt: true,
  fromAccount: { select: { number: true } },
  toAccount: { select: { number: true } },
  initiatedBy: { select: { name: true } }
} satisfies Prisma.TransactionSelect;

const accountSelect = {
  id: true,
  number: true,
  type: true,
  status: true,
  balanceCents: true,
  customerId: true,
  dailyLimitCents: true,
  perTransferLimitCents: true,
  minimumBalanceCents: true,
  createdAt: true,
  customer: { select: { name: true } }
} satisfies Prisma.BankAccountSelect;

function monthKey(date: Date) {
  return date.toLocaleString('en-US', { month: 'short' });
}

function lastNMonths(n: number): MonthMeta[] {
  const now = new Date();
  const months: MonthMeta[] = [];
  for (let i = n - 1; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    months.push({ key: `${d.getUTCFullYear()}-${d.getUTCMonth()}`, year: d.getUTCFullYear(), month: d.getUTCMonth(), label: monthKey(d) });
  }
  return months;
}

function mapAccount(a: any): AccountDTO {
  return {
    id: String(a.id),
    number: String(a.number),
    type: a.type,
    status: a.status,
    balanceCents: Number(a.balanceCents ?? 0),
    availableCents: Number(a.availableCents ?? a.balanceCents ?? 0),
    customerId: String(a.customerId),
    customerName: String(a.customer?.name ?? ''),
    dailyLimitCents: Number(a.dailyLimitCents ?? 0),
    perTransferLimitCents: Number(a.perTransferLimitCents ?? 0),
    minimumBalanceCents: Number(a.minimumBalanceCents ?? 0)
  };
}

export async function getCustomerDashboard(viewer: UserDTO, accountId?: string): Promise<CustomerDashboardData> {
  const accounts = await prisma.bankAccount.findMany({
    where: { customerId: viewer.id },
    select: accountSelect,
    orderBy: { createdAt: 'asc' }
  });
  if (!accounts.length) throw apiError(404, 'NOT_FOUND', 'No accounts found.');
  const selected = accountId ? accounts.find((a) => a.id === accountId) : accounts[0];
  if (!selected) throw apiError(404, 'NOT_FOUND', 'Account not found.');

  const [recentRows, aggregateRows, loan] = await Promise.all([
    prisma.transaction.findMany({
      where: {
        OR: [{ fromAccountId: selected.id }, { toAccountId: selected.id }],
        status: { in: ['COMPLETED', 'REVERSED'] }
      },
      select: transactionSelect,
      orderBy: { createdAt: 'desc' },
      take: 5
    }),
    prisma.$queryRaw<CustomerAggregateRow[]>(Prisma.sql`
      SELECT
        EXTRACT(YEAR FROM t."createdAt" AT TIME ZONE 'UTC')::int AS year,
        EXTRACT(MONTH FROM t."createdAt" AT TIME ZONE 'UTC')::int AS month,
        COALESCE(SUM(CASE WHEN t."fromAccountId" = a.id THEN t."amountCents" ELSE 0 END), 0)::bigint AS spent,
        COALESCE(SUM(CASE WHEN t."toAccountId" = a.id THEN t."amountCents" ELSE 0 END), 0)::bigint AS deposited
      FROM "Transaction" t
      JOIN "accounts" a ON a.id = ${selected.id} AND a."customerId" = ${viewer.id}
      WHERE (t."fromAccountId" = a.id OR t."toAccountId" = a.id) AND t.status = 'COMPLETED'
      GROUP BY 1, 2
    `),
    prisma.loan.findFirst({
      where: { customerId: viewer.id, status: { in: ['ACTIVE', 'APPROVED'] } },
      select: {
        id: true,
        customerId: true,
        accountId: true,
        type: true,
        status: true,
        requestedAmountCents: true,
        approvedAmountCents: true,
        months: true,
        interestRateBps: true,
        monthlyIncomeCents: true,
        employmentStatus: true,
        description: true,
        rejectionReason: true,
        decidedByUserId: true,
        decidedAt: true,
        disbursementTransactionId: true,
        createdAt: true,
        customer: { select: { name: true } },
        account: { select: { number: true } },
        notes: {
          select: { id: true, body: true, createdAt: true, author: { select: { name: true } } },
          orderBy: { createdAt: 'asc' },
          take: 20
        },
        schedule: {
          select: { id: true, sequence: true, dueDate: true, amountCents: true, balanceAfterCents: true, status: true, transactionId: true },
          orderBy: { sequence: 'asc' },
          take: 60
        },
        repayments: {
          where: { type: 'LOAN_REPAYMENT' },
          select: transactionSelect,
          orderBy: { createdAt: 'desc' },
          take: 60
        }
      },
      orderBy: { createdAt: 'desc' }
    })
  ]);

  const months = lastNMonths(6);
  const aggregatesByMonth = new Map(aggregateRows.map((row) => [`${Number(row.year)}-${Number(row.month)}`, row]));
  const monthlySpending: MonthPoint[] = months.map((m) => ({ month: m.label, value: Math.round(Number(aggregatesByMonth.get(m.key)?.spent ?? 0) / 100) }));
  const monthlyDeposits: MonthPoint[] = months.map((m) => ({ month: m.label, value: Math.round(Number(aggregatesByMonth.get(m.key)?.deposited ?? 0) / 100) }));
  const depositsCents = aggregateRows.reduce((sum, row) => sum + Number(row.deposited ?? 0), 0);
  const withdrawalsCents = aggregateRows.reduce((sum, row) => sum + Number(row.spent ?? 0), 0);
  const totalBalanceCents = accounts.reduce((sum, a) => sum + Number(a.balanceCents ?? 0), 0);
  const distributionColors = ['#1d4ed8', '#059669', '#d97706', '#7c3aed'];
  const distribution: DistributionItem[] = accounts.map((a, i) => {
    const valueCents = Number(a.balanceCents ?? 0);
    return { label: a.type, valueCents, share: totalBalanceCents ? Math.round((valueCents / totalBalanceCents) * 100) : 0, color: distributionColors[i % distributionColors.length] };
  });
  const recentTransactions: TransactionDTO[] = recentRows.map((t: any) => mapTransaction(t, selected.id));
  const overview: AccountOverviewDTO = {
    account: mapAccount(selected),
    totalBalanceCents,
    depositsCents,
    withdrawalsCents,
    monthlySpending,
    monthlyDeposits,
    distribution,
    recentTransactions,
    activeLoan: loan ? mapLoan(loan, viewer) : null
  };
  const mappedAccounts = accounts.map(mapAccount);
  return { accounts: mappedAccounts, overview, analytics: { ...overview, accounts: mappedAccounts } };
}

export async function getCustomerAnalytics(viewer: UserDTO, accountId?: string): Promise<CustomerAnalyticsDTO> {
  const { analytics } = await getCustomerDashboard(viewer, accountId);
  return analytics;
}

function periodMonths(period: string) {
  if (period === '12m') return 12;
  if (period === 'ytd') return Math.max(1, new Date().getUTCMonth() + 1);
  return 6;
}

function periodCaption(period: string) {
  if (period === '12m') return 'Last 12 months';
  if (period === 'ytd') return 'This year';
  return 'Last 6 months';
}

function toAudit(a: any): AuditLogDTO {
  return { id: String(a.id), actor: String(a.actor?.name ?? a.actorId ?? 'System'), action: String(a.action ?? ''), entityType: String(a.entityType ?? ''), entityId: String(a.entityId ?? ''), createdAt: (a.createdAt instanceof Date ? a.createdAt.toISOString() : new Date(a.createdAt).toISOString()) };
}

export async function getAdminAnalytics(period: string): Promise<AdminAnalyticsDTO> {
  const monthsCount = periodMonths(period);
  const months = lastNMonths(monthsCount);
  const since = new Date(Date.UTC(months[0].year, months[0].month, 1));

  const [accountTotals, accountTypes, depositsByType, loanStatuses, pendingRequests, openFlags, customerCount, transactionCount, transactionMonths, accountMonths, audits] = await Promise.all([
    prisma.bankAccount.aggregate({ _sum: { balanceCents: true }, _count: { _all: true } }),
    prisma.bankAccount.groupBy({ by: ['type'], _count: { _all: true } }),
    prisma.transaction.groupBy({
      by: ['type'],
      where: { status: 'COMPLETED', createdAt: { gte: since }, type: { in: ['DEPOSIT', 'WITHDRAWAL'] } },
      _sum: { amountCents: true }
    }),
    prisma.loan.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.moneyRequest.count({ where: { status: 'PENDING' } }),
    prisma.flag.count({ where: { status: 'OPEN' } }),
    prisma.user.count({ where: { role: 'CUSTOMER' } }),
    prisma.transaction.count(),
    prisma.$queryRaw<AdminTransactionMonthRow[]>(Prisma.sql`
      SELECT
        EXTRACT(YEAR FROM t."createdAt" AT TIME ZONE 'UTC')::int AS year,
        EXTRACT(MONTH FROM t."createdAt" AT TIME ZONE 'UTC')::int AS month,
        COUNT(*)::int AS count,
        COALESCE(SUM(CASE WHEN t.status = 'COMPLETED' AND t.type = 'DEPOSIT' THEN t."amountCents" ELSE 0 END), 0)::bigint AS deposits,
        COALESCE(SUM(CASE WHEN t.status = 'COMPLETED' AND t.type = 'WITHDRAWAL' THEN t."amountCents" ELSE 0 END), 0)::bigint AS withdrawals
      FROM "Transaction" t
      WHERE t."createdAt" >= ${since}
      GROUP BY 1, 2
    `),
    prisma.$queryRaw<AccountMonthRow[]>(Prisma.sql`
      SELECT
        EXTRACT(YEAR FROM a."createdAt" AT TIME ZONE 'UTC')::int AS year,
        EXTRACT(MONTH FROM a."createdAt" AT TIME ZONE 'UTC')::int AS month,
        COUNT(*)::int AS count
      FROM "accounts" a
      WHERE a."createdAt" >= ${since}
      GROUP BY 1, 2
    `),
    prisma.auditLog.findMany({
      select: {
        id: true,
        action: true,
        entityType: true,
        entityId: true,
        createdAt: true,
        actor: { select: { name: true } }
      },
      orderBy: { createdAt: 'desc' },
      take: 10
    })
  ]);

  const accountCount = Number(accountTotals._count._all);
  const totalBalance = Number(accountTotals._sum.balanceCents ?? 0);
  const depositTotals = new Map(depositsByType.map((row) => [String(row.type), Number(row._sum.amountCents ?? 0)]));
  const depositsCents = depositTotals.get('DEPOSIT') ?? 0;
  const withdrawalsCents = depositTotals.get('WITHDRAWAL') ?? 0;
  const loanCountsByStatus = new Map(loanStatuses.map((row) => [String(row.status), Number(row._count._all)]));
  const pendingLoans = (loanCountsByStatus.get('PENDING') ?? 0) + (loanCountsByStatus.get('UNDER_REVIEW') ?? 0);
  const fmtMoney = (cents: number) => `$${(cents / 100).toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
  const caption = periodCaption(period);
  const stats = [
    { label: 'Total customers', value: customerCount.toLocaleString('en-US'), caption: 'Registered' },
    { label: 'Bank accounts', value: accountCount.toLocaleString('en-US'), caption: 'Across all customers' },
    { label: 'Total bank balance', value: fmtMoney(totalBalance), caption: 'Sum of all accounts' },
    { label: 'Total transactions', value: transactionCount.toLocaleString('en-US'), caption: 'All time' },
    { label: 'Total deposits', value: fmtMoney(depositsCents), caption },
    { label: 'Total withdrawals', value: fmtMoney(withdrawalsCents), caption },
    { label: 'Pending loan applications', value: pendingLoans.toLocaleString('en-US'), caption: 'Need a decision', href: '/admin/approvals?tab=loans' },
    { label: 'Flagged transactions', value: openFlags.toLocaleString('en-US'), caption: 'Need review', href: '/admin/approvals?tab=flagged' }
  ];

  const transactionMonthsByKey = new Map(transactionMonths.map((row) => [`${Number(row.year)}-${Number(row.month)}`, row]));
  const accountMonthsByKey = new Map(accountMonths.map((row) => [`${Number(row.year)}-${Number(row.month)}`, row]));
  const monthlyVolume: MonthPoint[] = months.map((m) => ({ month: m.label, value: Number(transactionMonthsByKey.get(m.key)?.count ?? 0) }));
  const depositsVsWithdrawals = months.map((m) => {
    const row = transactionMonthsByKey.get(m.key);
    return {
      month: m.label,
      deposits: Math.round(Number(row?.deposits ?? 0) / 100),
      withdrawals: Math.round(Number(row?.withdrawals ?? 0) / 100)
    };
  });
  const monthlyActivity: MonthPoint[] = months.map((m) => ({ month: m.label, value: Number(accountMonthsByKey.get(m.key)?.count ?? 0) }));

  const totalTyped = accountTypes.reduce((sum, row) => sum + Number(row._count._all), 0) || 1;
  const colors = ['#1c69d4', '#6aa5ee', '#b9d3f4', '#dfe7f2'];
  const accountDistribution: DistributionItem[] = accountTypes.map((row, i) => {
    const count = Number(row._count._all);
    return { label: String(row.type), valueCents: count, share: Math.round((count / totalTyped) * 100), color: colors[i % colors.length] };
  });

  const loanCounts = {
    Approved: (loanCountsByStatus.get('APPROVED') ?? 0) + (loanCountsByStatus.get('ACTIVE') ?? 0) + (loanCountsByStatus.get('COMPLETED') ?? 0),
    Rejected: loanCountsByStatus.get('REJECTED') ?? 0,
    'Pending and under review': pendingLoans
  };
  const loanTotal = Object.values(loanCounts).reduce((sum, value) => sum + value, 0) || 1;
  const loanColors: Record<string, string> = {
    Approved: '#1c69d4',
    Rejected: '#6aa5ee',
    'Pending and under review': '#b9d3f4'
  };
  const loanApprovalStats = Object.entries(loanCounts).map(([label, count]) => ({
    label,
    count,
    share: Math.round((count / loanTotal) * 100),
    color: loanColors[label]
  }));

  const needsAttention = [
    { label: 'Loan reviews', count: pendingLoans, href: '/admin/approvals?tab=loans' },
    { label: 'Pending requests', count: pendingRequests, href: '/admin/approvals?tab=requests' },
    { label: 'Open flags', count: openFlags, href: '/admin/approvals?tab=flagged' }
  ];

  return { period, stats, monthlyVolume, accountDistribution, depositsVsWithdrawals, loanApprovalStats, monthlyActivity, needsAttention, recentActivity: audits.map(toAudit) };
}
