import { prisma } from '@/server/data/prisma';
import { apiError } from '@/server/api/errors';
import type { AccountDTO, AccountOverviewDTO, DistributionItem, LoanDTO, MonthPoint, TransactionDTO, UserDTO } from '@/src/lib/types';
import { Prisma } from '@prisma/client';

export function accountDto(a: any): AccountDTO {
  return {
    id: a.id,
    number: a.number,
    type: a.type,
    status: a.status,
    balanceCents: a.balanceCents,
    availableCents: Math.max(0, a.balanceCents - a.minimumBalanceCents),
    customerId: a.customerId,
    customerName: a.customer?.name ?? a.customerName ?? '',
    dailyLimitCents: a.dailyLimitCents,
    perTransferLimitCents: a.perTransferLimitCents,
    minimumBalanceCents: a.minimumBalanceCents
  };
}

export function txDirection(tx: any, accountId?: string | null, customerAccountIds?: Set<string>): 'IN' | 'OUT' {
  if (accountId) {
    if (tx.fromAccountId === accountId) return 'OUT';
    if (tx.toAccountId === accountId) return 'IN';
  }
  if (customerAccountIds) {
    if (tx.fromAccountId && customerAccountIds.has(tx.fromAccountId)) return 'OUT';
    if (tx.toAccountId && customerAccountIds.has(tx.toAccountId)) return 'IN';
  }
  return tx.toAccountId ? 'IN' : 'OUT';
}

export function transactionDto(tx: any, viewer: { accountId?: string | null; customerAccountIds?: Set<string>; includeCustomerName?: boolean }): TransactionDTO {
  return {
    id: tx.id,
    reference: tx.reference,
    type: tx.type,
    status: tx.status,
    amountCents: tx.amountCents,
    feeCents: tx.feeCents,
    description: tx.description,
    createdAt: new Date(tx.createdAt).toISOString(),
    fromAccountId: tx.fromAccountId ?? null,
    fromAccountNumber: tx.fromAccount?.number ?? tx.fromAccountNumber ?? null,
    toAccountId: tx.toAccountId ?? null,
    toAccountNumber: tx.toAccount?.number ?? tx.toAccountNumber ?? null,
    direction: txDirection(tx, viewer.accountId, viewer.customerAccountIds),
    failureReason: tx.failureReason ?? null,
    reversedAt: tx.reversedAt ? new Date(tx.reversedAt).toISOString() : null,
    ...(viewer.includeCustomerName ? { customerName: tx.initiatedBy?.name ?? tx.customerName ?? undefined } : {})
  };
}

function monthKey(d: Date) {
  return d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
}

function lastSixMonths() {
  const now = new Date();
  const months: { key: string; year: number; month: number; label: string }[] = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    months.push({ key: `${d.getUTCFullYear()}-${d.getUTCMonth()}`, year: d.getUTCFullYear(), month: d.getUTCMonth(), label: monthKey(d) });
  }
  return months;
}

export async function getAccountsForUser(user: UserDTO): Promise<AccountDTO[]> {
  const where = user.role === 'CUSTOMER' ? { customerId: user.id } : {};
  const accounts = await prisma.bankAccount.findMany({ where, include: { customer: true }, orderBy: { openedAt: 'asc' } });
  return accounts.map(accountDto);
}

export async function getAccountByIdForUser(id: string, user: UserDTO) {
  const account = await prisma.bankAccount.findUnique({ where: { id }, include: { customer: true } });
  if (!account) throw apiError(404, 'NOT_FOUND', 'Account not found.');
  if (user.role === 'CUSTOMER' && account.customerId !== user.id) throw apiError(403, 'FORBIDDEN', 'You can only access your own information.');
  return account;
}

export async function getAccountOverview(accountId: string, user: UserDTO): Promise<AccountOverviewDTO> {
  const account = await getAccountByIdForUser(accountId, user);
  const customerAccounts = await prisma.bankAccount.findMany({ where: { customerId: account.customerId } });
  const totalBalanceCents = customerAccounts.reduce((s, a) => s + a.balanceCents, 0);
  const months = lastSixMonths();
  const start = new Date(Date.UTC(months[0].year, months[0].month, 1));

  const txs = await prisma.transaction.findMany({
    where: {
      status: 'COMPLETED',
      createdAt: { gte: start },
      OR: [{ fromAccountId: account.id }, { toAccountId: account.id }]
    },
    include: { fromAccount: true, toAccount: true, initiatedBy: true },
    orderBy: { createdAt: 'desc' }
  });

  const monthlyDeposits: MonthPoint[] = months.map((m) => ({ month: m.label, value: 0 }));
  const monthlySpending: MonthPoint[] = months.map((m) => ({ month: m.label, value: 0 }));
  let depositsCents = 0;
  let withdrawalsCents = 0;
  const distributionMap = new Map<string, number>();
  const distLabel = (t: any) => {
    if (t.type === 'DEPOSIT' || t.type === 'LOAN_DISBURSEMENT') return 'Deposits';
    if (t.type === 'WITHDRAWAL') return 'Withdrawals';
    if (t.type === 'LOAN_REPAYMENT') return 'Loan payments';
    if (t.type === 'FUND_TRANSFER') return t.fromAccountId === account.id ? 'Transfers out' : 'Transfers in';
    return 'Other';
  };

  for (const tx of txs) {
    const d = new Date(tx.createdAt);
    const key = `${d.getUTCFullYear()}-${d.getUTCMonth()}`;
    const idx = months.findIndex((m) => m.key === key);
    const isOut = tx.fromAccountId === account.id;
    const isIn = tx.toAccountId === account.id;
    if (isIn) {
      depositsCents += tx.amountCents;
      if (idx >= 0) monthlyDeposits[idx].value += tx.amountCents / 100;
    }
    if (isOut) {
      const totalOut = tx.amountCents + tx.feeCents;
      withdrawalsCents += totalOut;
      if (idx >= 0) monthlySpending[idx].value += totalOut / 100;
      const label = distLabel(tx);
      distributionMap.set(label, (distributionMap.get(label) ?? 0) + totalOut);
    }
  }

  const colors = ['#0f766e', '#0ea5e9', '#f59e0b', '#ef4444', '#64748b'];
  const distEntries = Array.from(distributionMap.entries());
  const distTotal = distEntries.reduce((s, [, v]) => s + v, 0) || 1;
  const distribution: DistributionItem[] = distEntries.map(([label, valueCents], i) => ({
    label,
    valueCents,
    share: Number(((valueCents / distTotal) * 100).toFixed(1)),
    color: colors[i % colors.length]
  }));

  const recent = txs.slice(0, 5).map((tx) => transactionDto(tx, { accountId: account.id, includeCustomerName: user.role !== 'CUSTOMER' }));
  const activeLoan = await prisma.loan.findFirst({
    where: { customerId: account.customerId, status: { in: ['ACTIVE', 'APPROVED'] } },
    include: { account: true, customer: true, schedule: { orderBy: { sequence: 'asc' } }, notes: { include: { author: true }, orderBy: { createdAt: 'asc' } } },
    orderBy: { createdAt: 'desc' }
  });

  let activeLoanDto: LoanDTO | null = null;
  if (activeLoan) {
    const repayments = await prisma.transaction.findMany({
      where: { type: 'LOAN_REPAYMENT', toAccountId: null, description: { contains: activeLoan.id } },
      orderBy: { createdAt: 'desc' }
    }).catch(() => []);
    const repTxIds = activeLoan.schedule.map((r) => r.transactionId).filter(Boolean) as string[];
    const repTxs = repTxIds.length ? await prisma.transaction.findMany({ where: { id: { in: repTxIds } }, include: { fromAccount: true, toAccount: true }, orderBy: { createdAt: 'desc' } }) : [];
    activeLoanDto = loanDto(activeLoan, repTxs);
  }

  return {
    account: accountDto(account),
    totalBalanceCents,
    depositsCents,
    withdrawalsCents,
    monthlySpending: monthlySpending.map((m) => ({ ...m, value: Number(m.value.toFixed(2)) })),
    monthlyDeposits: monthlyDeposits.map((m) => ({ ...m, value: Number(m.value.toFixed(2)) })),
    distribution,
    recentTransactions: recent,
    activeLoan: activeLoanDto
  };
}

export function loanDto(loan: any, repayments: any[] = []): LoanDTO {
  const schedule = (loan.schedule ?? []).map((s: any) => ({
    id: s.id,
    sequence: s.sequence,
    dueDate: new Date(s.dueDate).toISOString(),
    amountCents: s.amountCents,
    balanceAfterCents: s.balanceAfterCents,
    status: s.status,
    transactionId: s.transactionId ?? null
  }));
  const paid = schedule.filter((s: any) => s.status === 'PAID');
  const totalPaidCents = paid.reduce((sum: number, s: any) => sum + s.amountCents, 0);
  const approved = loan.approvedAmountCents ?? loan.requestedAmountCents;
  const remainingCents = Math.max(0, approved - totalPaidCents);
  const next = schedule.find((s: any) => s.status !== 'PAID');
  const monthlyPaymentCents = schedule[0]?.amountCents ?? Math.ceil(approved / Math.max(1, loan.months));
  return {
    id: loan.id,
    customerId: loan.customerId,
    customerName: loan.customer?.name ?? '',
    accountId: loan.accountId,
    accountNumber: loan.account?.number ?? '',
    type: loan.type,
    status: loan.status,
    requestedAmountCents: loan.requestedAmountCents,
    approvedAmountCents: loan.approvedAmountCents ?? null,
    months: loan.months,
    monthlyIncomeCents: loan.monthlyIncomeCents,
    employmentStatus: loan.employmentStatus,
    description: loan.description,
    rejectionReason: loan.rejectionReason ?? null,
    createdAt: new Date(loan.createdAt).toISOString(),
    decidedAt: loan.decidedAt ? new Date(loan.decidedAt).toISOString() : null,
    decidedByUserId: loan.decidedByUserId ?? null,
    remainingCents,
    totalPaidCents,
    monthlyPaymentCents,
    nextPaymentDate: next ? next.dueDate : null,
    schedule,
    notes: (loan.notes ?? []).map((n: any) => ({ id: n.id, authorName: n.author?.name ?? 'Staff', body: n.body, createdAt: new Date(n.createdAt).toISOString() })),
    repayments: repayments.map((tx) => transactionDto(tx, { customerAccountIds: new Set([loan.accountId]) }))
  };
}
