import { prisma } from '@/server/data/prisma';
import { apiError } from '@/server/api/errors';
import type { AccountDTO, AccountOverviewDTO, AdminAnalyticsDTO, AuditLogDTO, CustomerAnalyticsDTO, DistributionItem, LoanDTO, MonthPoint, TransactionDTO, UserDTO } from '@/src/lib/types';
import { mapLoan, mapTransaction } from '@/server/domain/loans';

function monthKey(date: Date) {
  return date.toLocaleString('en-US', { month: 'short' });
}

function lastNMonths(n: number) {
  const now = new Date();
  const months: { key: string; year: number; month: number; label: string }[] = [];
  for (let i = n - 1; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    months.push({ key: `${d.getUTCFullYear()}-${d.getUTCMonth()}`, year: d.getUTCFullYear(), month: d.getUTCMonth(), label: monthKey(d) });
  }
  return months;
}

function inMonth(date: Date, year: number, month: number) {
  return date.getUTCFullYear() === year && date.getUTCMonth() === month;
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

function sumCents(items: any[], pred: (t: any) => boolean) {
  return items.filter(pred).reduce((s, t) => s + Number(t.amountCents ?? 0), 0);
}

export async function getCustomerAnalytics(viewer: UserDTO, accountId?: string): Promise<CustomerAnalyticsDTO> {
  const accounts = await prisma.bankAccount.findMany({ where: { customerId: viewer.id }, include: { customer: true }, orderBy: { createdAt: 'asc' } });
  if (!accounts.length) throw apiError(404, 'NOT_FOUND', 'No accounts found.');
  const selected = accountId ? accounts.find((a: any) => a.id === accountId) : accounts[0];
  if (!selected) throw apiError(404, 'NOT_FOUND', 'Account not found.');
  const accountIds = accounts.map((a: any) => a.id);
  const txs = await prisma.transaction.findMany({
    where: { OR: [{ fromAccountId: { in: accountIds } }, { toAccountId: { in: accountIds } }], status: { in: ['COMPLETED', 'REVERSED'] } },
    include: { fromAccount: true, toAccount: true, initiatedBy: true },
    orderBy: { createdAt: 'desc' }
  });
  const selectedTxs = txs.filter((t: any) => t.fromAccountId === selected.id || t.toAccountId === selected.id);
  const months = lastNMonths(6);
  const monthlySpending: MonthPoint[] = months.map((m) => ({
    month: m.label,
    value: Math.round(sumCents(selectedTxs, (t) => t.fromAccountId === selected.id && t.status === 'COMPLETED' && inMonth(new Date(t.createdAt), m.year, m.month)) / 100)
  }));
  const monthlyDeposits: MonthPoint[] = months.map((m) => ({
    month: m.label,
    value: Math.round(sumCents(selectedTxs, (t) => t.toAccountId === selected.id && t.status === 'COMPLETED' && inMonth(new Date(t.createdAt), m.year, m.month)) / 100)
  }));
  const depositsCents = sumCents(selectedTxs, (t) => t.toAccountId === selected.id && t.status === 'COMPLETED');
  const withdrawalsCents = sumCents(selectedTxs, (t) => t.fromAccountId === selected.id && t.status === 'COMPLETED');
  const totalBalanceCents = accounts.reduce((s: number, a: any) => s + Number(a.balanceCents ?? 0), 0);
  const distributionColors = ['#1d4ed8', '#059669', '#d97706', '#7c3aed'];
  const distribution: DistributionItem[] = accounts.map((a: any, i: number) => {
    const valueCents = Number(a.balanceCents ?? 0);
    return { label: a.type, valueCents, share: totalBalanceCents ? Math.round((valueCents / totalBalanceCents) * 100) : 0, color: distributionColors[i % distributionColors.length] };
  });
  const loan = await prisma.loan.findFirst({
    where: { customerId: viewer.id, status: { in: ['ACTIVE', 'APPROVED'] } },
    include: { customer: true, account: true, notes: { include: { author: true } }, schedule: { orderBy: { sequence: 'asc' } }, repayments: { include: { fromAccount: true, toAccount: true, initiatedBy: true }, orderBy: { createdAt: 'desc' } } },
    orderBy: { createdAt: 'desc' }
  });
  const recentTransactions: TransactionDTO[] = selectedTxs.slice(0, 5).map((t: any) => mapTransaction(t, selected.id));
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
  return { ...overview, accounts: accounts.map(mapAccount) };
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
  const [accounts, txs, loans, requests, flags, audits, customerCount, transactionCount] = await Promise.all([
    prisma.bankAccount.findMany({ include: { customer: true } }),
    prisma.transaction.findMany({ where: { createdAt: { gte: since } }, orderBy: { createdAt: 'desc' } }),
    prisma.loan.findMany({ include: { customer: true, account: true, notes: { include: { author: true } }, schedule: true, repayments: { include: { fromAccount: true, toAccount: true, initiatedBy: true } } } }),
    prisma.moneyRequest.findMany({ include: { customer: true, account: true } }),
    prisma.flag.findMany({ include: { transaction: true } }),
    prisma.auditLog.findMany({ include: { actor: true }, orderBy: { createdAt: 'desc' }, take: 10 }),
    prisma.user.count({ where: { role: 'CUSTOMER' } }),
    prisma.transaction.count()
  ]);

  const completed = txs.filter((t: any) => t.status === 'COMPLETED');
  const totalBalance = accounts.reduce((s: number, a: any) => s + Number(a.balanceCents ?? 0), 0);
  const depositsCents = sumCents(completed, (t) => t.type === 'DEPOSIT');
  const withdrawalsCents = sumCents(completed, (t) => t.type === 'WITHDRAWAL');
  const pendingLoans = loans.filter((l: any) => ['PENDING', 'UNDER_REVIEW'].includes(l.status)).length;
  const pendingRequests = requests.filter((r: any) => r.status === 'PENDING').length;
  const openFlags = flags.filter((f: any) => f.status === 'OPEN').length;
  const fmtMoney = (cents: number) => `$${(cents / 100).toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
  const caption = periodCaption(period);
  const stats = [
    { label: 'Total customers', value: customerCount.toLocaleString('en-US'), caption: 'Registered' },
    { label: 'Bank accounts', value: accounts.length.toLocaleString('en-US'), caption: 'Across all customers' },
    { label: 'Total bank balance', value: fmtMoney(totalBalance), caption: 'Sum of all accounts' },
    { label: 'Total transactions', value: transactionCount.toLocaleString('en-US'), caption: 'All time' },
    { label: 'Total deposits', value: fmtMoney(depositsCents), caption },
    { label: 'Total withdrawals', value: fmtMoney(withdrawalsCents), caption },
    { label: 'Pending loan applications', value: pendingLoans.toLocaleString('en-US'), caption: 'Need a decision', href: '/admin/approvals?tab=loans' },
    { label: 'Flagged transactions', value: openFlags.toLocaleString('en-US'), caption: 'Need review', href: '/admin/approvals?tab=flagged' }
  ];

  const monthlyVolume: MonthPoint[] = months.map((m) => ({ month: m.label, value: txs.filter((t: any) => inMonth(new Date(t.createdAt), m.year, m.month)).length }));
  const depositsVsWithdrawals = months.map((m) => ({
    month: m.label,
    deposits: Math.round(sumCents(completed, (t) => t.type === 'DEPOSIT' && inMonth(new Date(t.createdAt), m.year, m.month)) / 100),
    withdrawals: Math.round(sumCents(completed, (t) => t.type === 'WITHDRAWAL' && inMonth(new Date(t.createdAt), m.year, m.month)) / 100)
  }));
  const monthlyActivity: MonthPoint[] = months.map((m) => ({ month: m.label, value: accounts.filter((a: any) => inMonth(new Date(a.createdAt), m.year, m.month)).length }));

  const byType = new Map<string, number>();
  for (const a of accounts as any[]) byType.set(a.type, (byType.get(a.type) ?? 0) + 1);
  const totalTyped = accounts.length || 1;
  const colors = ['#1c69d4', '#6aa5ee', '#b9d3f4', '#dfe7f2'];
  const accountDistribution: DistributionItem[] = Array.from(byType.entries()).map(([label, count], i) => ({ label, valueCents: count, share: Math.round((count / totalTyped) * 100), color: colors[i % colors.length] }));

  const loanCounts = {
    Approved: loans.filter((l: any) => ['APPROVED', 'ACTIVE', 'COMPLETED'].includes(l.status)).length,
    Rejected: loans.filter((l: any) => l.status === 'REJECTED').length,
    'Pending and under review': pendingLoans
  };
  const loanTotal = Object.values(loanCounts).reduce((s, v) => s + v, 0) || 1;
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
