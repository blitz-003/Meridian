import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/server/data/prisma';
import { apiError } from '@/server/api/errors';
import { nextTransactionReference } from '@/server/domain/ids';
import { createNotification } from '@/server/domain/notifications';
import { sendNotificationEmail } from '@/server/mail/notify';
import type { LoanDTO, LoanNoteDTO, RepaymentScheduleItemDTO, TransactionDTO, UserDTO } from '@/src/lib/types';

export type LoanWithDetailsDTO = LoanDTO & {
  interestRateBps: number;
  disbursementTransactionId: string | null;
  disbursementReference: string | null;
  disbursementAt: string | null;
  schedule: RepaymentScheduleItemDTO[];
};

const LOAN_TYPES = [
  { label: 'Personal loan', rateBps: 1100, aliases: ['personal', 'personal loan'] },
  { label: 'Home loan', rateBps: 850, aliases: ['home', 'home loan', 'home improvement', 'home improvement loan'] },
  { label: 'Auto loan', rateBps: 950, aliases: ['auto', 'auto loan', 'car', 'car loan'] },
  { label: 'Education loan', rateBps: 700, aliases: ['education', 'education loan', 'student', 'student loan'] },
  { label: 'Business loan', rateBps: 1200, aliases: ['business', 'business loan'] }
];

function typeKey(value: string) {
  return value.trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
}

export function normalizeLoanType(value: string) {
  const key = typeKey(value);
  return LOAN_TYPES.find((item) => item.aliases.includes(key))?.label ?? value.trim();
}

export function loanRateBps(value: string) {
  const key = typeKey(value);
  return LOAN_TYPES.find((item) => item.aliases.includes(key))?.rateBps ?? 670;
}

function amortizedPaymentCents(principalCents: number, interestRateBps: number, months: number) {
  if (months <= 0) return 0;
  const monthlyRate = interestRateBps / 120000;
  if (monthlyRate === 0) return Math.ceil(principalCents / months);
  const payment = (principalCents * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -months));
  return Number.isFinite(payment) ? Math.ceil(payment) : Math.ceil(principalCents / months);
}

export const loanApplicationSchema = z.object({
  type: z.string().min(1),
  amountCents: z.number().int().min(50000).max(500000000),
  months: z.number().int().refine((v) => [12, 24, 36, 48, 60].includes(v), 'Months must be 12, 24, 36, 48, or 60'),
  monthlyIncomeCents: z.number().int().positive(),
  employmentStatus: z.string().min(1),
  description: z.string().min(20).max(300),
  payIntoAccountId: z.string().min(1)
});

export const loanNoteSchema = z.object({ note: z.string().min(1).max(1000) });
export const loanForwardSchema = z.object({
  verification: z.object({ identity: z.boolean(), income: z.boolean(), address: z.boolean() }),
  message: z.string().max(500).optional()
});
export const loanDecisionSchema = z
  .object({
    decision: z.enum(['APPROVE', 'REJECT']),
    reason: z.string().max(500).optional()
  })
  .superRefine((value, context) => {
    if (value.decision === 'REJECT' && (value.reason ?? '').trim().length < 10) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['reason'],
        message: 'Reason must be at least 10 characters.'
      });
    }
  });
export const loanRepaymentSchema = z.object({
  accountId: z.string().min(1).optional(),
  amountCents: z.number().int().positive().optional()
});

function asIso(value: Date | string | null | undefined) {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function txDirection(tx: any, accountId?: string | null): 'IN' | 'OUT' {
  if (!accountId) return tx.toAccountId ? 'IN' : 'OUT';
  if (tx.toAccountId === accountId && tx.fromAccountId === accountId) return 'IN';
  if (tx.toAccountId === accountId) return 'IN';
  return 'OUT';
}

export function mapTransaction(tx: any, accountId?: string | null): TransactionDTO {
  return {
    id: String(tx.id),
    reference: String(tx.reference ?? tx.id),
    type: tx.type,
    status: tx.status,
    amountCents: Number(tx.amountCents ?? 0),
    feeCents: Number(tx.feeCents ?? 0),
    description: String(tx.description ?? ''),
    createdAt: asIso(tx.createdAt) ?? new Date().toISOString(),
    fromAccountId: tx.fromAccountId ?? null,
    fromAccountNumber: tx.fromAccount?.number ?? tx.fromAccountNumber ?? null,
    toAccountId: tx.toAccountId ?? null,
    toAccountNumber: tx.toAccount?.number ?? tx.toAccountNumber ?? null,
    direction: txDirection(tx, accountId),
    failureReason: tx.failureReason ?? null,
    reversedAt: asIso(tx.reversedAt),
    customerName: tx.initiatedBy?.name ?? tx.customerName
  };
}

export function mapLoanNote(note: any): LoanNoteDTO {
  return {
    id: String(note.id),
    authorName: String(note.author?.name ?? note.authorName ?? 'Staff'),
    body: String(note.body ?? ''),
    createdAt: asIso(note.createdAt) ?? new Date().toISOString()
  };
}

export function mapScheduleItem(item: any): RepaymentScheduleItemDTO {
  return {
    id: String(item.id),
    sequence: Number(item.sequence ?? 0),
    dueDate: asIso(item.dueDate) ?? new Date().toISOString(),
    amountCents: Number(item.amountCents ?? 0),
    balanceAfterCents: Number(item.balanceAfterCents ?? 0),
    status: item.status,
    transactionId: item.transactionId ?? null
  };
}

export function mapLoan(loan: any, viewer: UserDTO): LoanWithDetailsDTO {
  const rawSchedule = [...(loan.schedule ?? loan.repaymentScheduleItems ?? [])].sort((a: any, b: any) => Number(a.sequence ?? 0) - Number(b.sequence ?? 0));
  const schedule = rawSchedule.map(mapScheduleItem);
  const repayments = (loan.repayments ?? loan.transactions ?? []).filter((t: any) => t.type === 'LOAN_REPAYMENT').map((t: any) => mapTransaction(t, loan.accountId));
  const totalPaidCents = repayments.filter((t: TransactionDTO) => t.status === 'COMPLETED').reduce((sum: number, t: TransactionDTO) => sum + t.amountCents, 0);
  const approved = Number(loan.approvedAmountCents ?? loan.requestedAmountCents ?? 0);
  const interestRateBps = Number(loan.interestRateBps ?? 0) || loanRateBps(String(loan.type ?? ''));
  const unpaid = rawSchedule.filter((s: any) => s.status !== 'PAID');
  const remainingCents = loan.status === 'COMPLETED'
    ? 0
    : unpaid.length
      ? unpaid.reduce((sum: number, s: any) => sum + Number(s.principalCents ?? s.amountCents ?? 0), 0)
      : Math.max(0, approved - totalPaidCents);
  const next = schedule.find((s: RepaymentScheduleItemDTO) => ['SCHEDULED', 'UPCOMING', 'OVERDUE'].includes(s.status));
  const monthlyPaymentCents = Number(loan.monthlyPaymentCents ?? (schedule[0]?.amountCents ?? amortizedPaymentCents(approved, interestRateBps, Number(loan.months ?? 0))));
  const disbursement = loan.disbursementTransaction ?? null;
  const notes = viewer.role === 'CUSTOMER' ? [] : (loan.notes ?? []).map(mapLoanNote);
  return {
    id: String(loan.id),
    customerId: String(loan.customerId),
    customerName: String(loan.customer?.name ?? loan.customerName ?? ''),
    accountId: String(loan.accountId),
    accountNumber: String(loan.account?.number ?? loan.accountNumber ?? ''),
    type: String(loan.type ?? ''),
    status: loan.status,
    requestedAmountCents: Number(loan.requestedAmountCents ?? 0),
    approvedAmountCents: loan.approvedAmountCents == null ? null : Number(loan.approvedAmountCents),
    months: Number(loan.months ?? 0),
    interestRateBps,
    disbursementTransactionId: loan.disbursementTransactionId ?? disbursement?.id ?? null,
    disbursementReference: disbursement?.reference ?? null,
    disbursementAt: asIso(disbursement?.createdAt) ?? asIso(loan.decidedAt),
    monthlyIncomeCents: Number(loan.monthlyIncomeCents ?? 0),
    employmentStatus: String(loan.employmentStatus ?? ''),
    description: String(loan.description ?? ''),
    rejectionReason: loan.rejectionReason ?? null,
    createdAt: asIso(loan.createdAt) ?? new Date().toISOString(),
    decidedAt: asIso(loan.decidedAt),
    decidedByUserId: loan.decidedByUserId ?? null,
    remainingCents,
    totalPaidCents,
    monthlyPaymentCents,
    nextPaymentDate: next?.dueDate ?? null,
    schedule,
    notes,
    repayments
  };
}

const loanInclude = {
  customer: true,
  account: true,
  notes: { include: { author: true }, orderBy: { createdAt: 'asc' } },
  disbursementTransaction: true,
  schedule: { orderBy: { sequence: 'asc' } },
  repayments: { include: { fromAccount: true, toAccount: true, initiatedBy: true }, orderBy: { createdAt: 'desc' } }
} as const;

export async function listLoans(viewer: UserDTO, query: { status?: string; type?: string; search?: string; appliedFrom?: string; page: number; pageSize: number }) {
  const where: any = {};
  if (viewer.role === 'CUSTOMER') where.customerId = viewer.id;
  if (query.status) {
    const statuses = query.status.split(',').map((item) => item.trim()).filter(Boolean);
    where.status = statuses.length > 1 ? { in: statuses } : (statuses[0] ?? query.status);
  }
  if (query.type) where.type = { contains: query.type, mode: 'insensitive' };
  if (query.appliedFrom && !Number.isNaN(Date.parse(query.appliedFrom))) where.createdAt = { gte: new Date(query.appliedFrom) };
  if (query.search) {
    const s = query.search;
    where.OR = [
      { id: { contains: s, mode: 'insensitive' } },
      { type: { contains: s, mode: 'insensitive' } },
      { customer: { name: { contains: s, mode: 'insensitive' } } },
      { account: { number: { contains: s } } }
    ];
  }
  const [total, items] = await Promise.all([
    prisma.loan.count({ where }),
    prisma.loan.findMany({ where, include: loanInclude, orderBy: { createdAt: 'desc' }, skip: (query.page - 1) * query.pageSize, take: query.pageSize })
  ]);
  return { items: items.map((l: any) => mapLoan(l, viewer)), total, page: query.page, pageSize: query.pageSize, totalPages: Math.max(1, Math.ceil(total / query.pageSize)) };
}

export async function getLoanById(id: string, viewer: UserDTO) {
  const loan = await prisma.loan.findUnique({ where: { id }, include: loanInclude });
  if (!loan) throw apiError(404, 'NOT_FOUND', 'Loan not found.');
  if (viewer.role === 'CUSTOMER' && loan.customerId !== viewer.id) throw apiError(403, 'FORBIDDEN', 'You can only access your own information.');
  return mapLoan(loan, viewer);
}

export async function createLoan(viewer: UserDTO, input: z.infer<typeof loanApplicationSchema>) {
  const account = await prisma.bankAccount.findUnique({ where: { id: input.payIntoAccountId } });
  if (!account || account.customerId !== viewer.id) throw apiError(422, 'INVALID_ACCOUNT', 'Selected account was not found.');
  if (account.status !== 'ACTIVE') throw apiError(422, 'ACCOUNT_INACTIVE', 'Selected account is not active.');
  const type = normalizeLoanType(input.type);
  const interestRateBps = loanRateBps(type);
  const loan = await prisma.loan.create({
    data: {
      customerId: viewer.id,
      accountId: input.payIntoAccountId,
      type,
      status: 'PENDING',
      requestedAmountCents: input.amountCents,
      months: input.months,
      interestRateBps,
      monthlyIncomeCents: input.monthlyIncomeCents,
      employmentStatus: input.employmentStatus,
      description: input.description
    },
    include: loanInclude
  });
  return mapLoan(loan, viewer);
}

export async function addLoanNote(id: string, viewer: UserDTO, body: string) {
  const loan = await prisma.loan.findUnique({ where: { id } });
  if (!loan) throw apiError(404, 'NOT_FOUND', 'Loan not found.');
  await prisma.loanNote.create({ data: { loanId: id, authorId: viewer.id, body } });
  return getLoanById(id, viewer);
}

export async function forwardLoan(id: string, viewer: UserDTO, input: z.infer<typeof loanForwardSchema>) {
  const loan = await prisma.loan.findUnique({ where: { id } });
  if (!loan) throw apiError(404, 'NOT_FOUND', 'Loan not found.');
  if (loan.status !== 'PENDING' && loan.status !== 'UNDER_REVIEW') throw apiError(409, 'INVALID_STATE', 'Loan cannot be forwarded in its current state.');
  await prisma.$transaction(async (tx: any) => {
    await tx.loan.update({ where: { id }, data: { status: 'UNDER_REVIEW' } });
    await tx.loanNote.create({
      data: {
        loanId: id,
        authorId: viewer.id,
        body: `Forwarded for admin review. Identity: ${input.verification.identity ? 'verified' : 'pending'}, Income: ${input.verification.income ? 'verified' : 'pending'}, Address: ${input.verification.address ? 'verified' : 'pending'}${input.message ? `. ${input.message}` : ''}`
      }
    });
  });
  return getLoanById(id, viewer);
}

function buildSchedule(loanId: string, principalCents: number, months: number, start: Date, interestRateBps: number) {
  const monthlyRate = interestRateBps / 120000;
  const payment = amortizedPaymentCents(principalCents, interestRateBps, months);
  let remaining = principalCents;
  const items: any[] = [];
  for (let i = 1; i <= months; i += 1) {
    const dueDate = new Date(start);
    dueDate.setMonth(dueDate.getMonth() + i);
    const interestCents = Math.round(remaining * monthlyRate);
    const principalPart = i === months ? remaining : Math.min(Math.max(0, payment - interestCents), remaining);
    const amountCents = principalPart + interestCents;
    remaining = Math.max(0, remaining - principalPart);
    items.push({ loanId, sequence: i, dueDate, amountCents, principalCents: principalPart, interestCents, balanceAfterCents: remaining, status: i === 1 ? 'UPCOMING' : 'SCHEDULED' });
  }
  return items;
}

export async function decideLoan(id: string, viewer: UserDTO, input: z.infer<typeof loanDecisionSchema>) {
  const existing = await prisma.loan.findUnique({ where: { id }, include: { customer: true, account: true } });
  if (!existing) throw apiError(404, 'NOT_FOUND', 'Loan not found.');
  if (existing.decidedByUserId === viewer.id || existing.customerId === viewer.id) throw apiError(403, 'SELF_APPROVAL_FORBIDDEN', 'You cannot decide your own loan.');
  if (!['PENDING', 'UNDER_REVIEW'].includes(existing.status)) throw apiError(409, 'INVALID_STATE', 'Loan has already been decided.');

  if (input.decision === 'REJECT') {
    const reason = (input.reason ?? '').trim();
    if (reason.length < 10) throw apiError(400, 'VALIDATION_ERROR', 'Rejection reason must be at least 10 characters.', undefined, { reason: 'Reason must be at least 10 characters.' });
    await prisma.$transaction(async (tx: any) => {
      await tx.loan.update({ where: { id }, data: { status: 'REJECTED', rejectionReason: reason, decidedByUserId: viewer.id, decidedAt: new Date() } });
      await createNotification(tx, existing.customerId, 'LOAN_REJECTED', 'Loan application rejected', reason, { loanId: id }, { eventKey: `loan:${id}:rejected` });
      await tx.auditLog.create({ data: { actorId: viewer.id, action: 'LOAN_REJECTED', entityType: 'Loan', entityId: id, afterJson: { reason } as any } });
    });
    await sendNotificationEmail({
      to: existing.customer.email,
      template: 'loanRejected',
      data: { loanType: existing.type, reason },
      eventKey: `loan:${id}:rejected`
    });
    return getLoanById(id, viewer);
  }

  let amountCents = 0;
  let reference = '';
  await prisma.$transaction(async (tx: any) => {
    const loan = await tx.loan.findUnique({ where: { id } });
    if (!loan || !['PENDING', 'UNDER_REVIEW'].includes(loan.status)) throw apiError(409, 'INVALID_STATE', 'Loan has already been decided.');
    const account = await tx.bankAccount.findUnique({ where: { id: loan.accountId } });
    if (!account) throw apiError(404, 'NOT_FOUND', 'Disbursement account not found.');
    amountCents = Number(loan.requestedAmountCents);
    reference = await nextTransactionReference(tx);
    const balanceAfterCents = Number(account.balanceCents) + amountCents;
    const disbursement = await tx.transaction.create({
      data: {
        reference,
        type: 'LOAN_DISBURSEMENT',
        status: 'COMPLETED',
        amountCents,
        feeCents: 0,
        description: `Loan disbursement for ${loan.type}`,
        toAccountId: account.id,
        initiatedByUserId: viewer.id
      }
    });
    await tx.bankAccount.update({ where: { id: account.id }, data: { balanceCents: balanceAfterCents } });
    await tx.ledgerEntry.createMany({
      data: [
        { transactionId: disbursement.id, accountId: account.id, direction: 'CREDIT', amountCents, balanceAfterCents }
      ]
    });
    const interestRateBps = Number(loan.interestRateBps) || loanRateBps(String(loan.type));
    const schedule = buildSchedule(id, amountCents, Number(loan.months), new Date(), interestRateBps);
    await tx.repaymentScheduleItem.createMany({ data: schedule });
    await tx.loan.update({
      where: { id },
      data: {
        status: 'ACTIVE',
        approvedAmountCents: amountCents,
        decidedByUserId: viewer.id,
        decidedAt: new Date(),
        disbursementTransactionId: disbursement.id
      }
    });
    await createNotification(tx, loan.customerId, 'LOAN_APPROVED', 'Loan approved', `Your ${loan.type} loan was approved and disbursed.`, { loanId: id, transactionId: disbursement.id }, { eventKey: `loan:${id}:approved` });
    await tx.auditLog.create({ data: { actorId: viewer.id, action: 'LOAN_APPROVED', entityType: 'Loan', entityId: id, afterJson: { amountCents, disbursementTransactionId: disbursement.id } as any } });
  });
  await sendNotificationEmail({
    to: existing.customer.email,
    template: 'loanApproved',
    data: { loanType: existing.type, amountCents, reference },
    eventKey: `loan:${id}:approved`
  });
  return getLoanById(id, viewer);
}

export async function createLoanRepayment(id: string, viewer: UserDTO, input: z.infer<typeof loanRepaymentSchema>) {
  const loan = await prisma.loan.findUnique({ where: { id }, include: { schedule: { orderBy: { sequence: 'asc' } }, account: true } });
  if (!loan) throw apiError(404, 'NOT_FOUND', 'Loan not found.');
  if (viewer.role === 'CUSTOMER' && loan.customerId !== viewer.id) throw apiError(403, 'FORBIDDEN', 'You can only access your own information.');
  if (!['ACTIVE', 'APPROVED'].includes(loan.status)) throw apiError(409, 'INVALID_STATE', 'Loan is not active.');
  const nextItem = (loan.schedule ?? []).find((s: any) => ['SCHEDULED', 'UPCOMING', 'OVERDUE'].includes(s.status));
  if (!nextItem) throw apiError(409, 'INVALID_STATE', 'Loan has no pending repayments.');
  const amountCents = Number(input.amountCents ?? nextItem.amountCents);
  if (amountCents !== Number(nextItem.amountCents)) throw apiError(422, 'INVALID_AMOUNT', 'Repayment amount must match the next scheduled amount.');
  const accountId = input.accountId ?? loan.accountId;
  const account = await prisma.bankAccount.findUnique({ where: { id: accountId } });
  if (!account) throw apiError(404, 'NOT_FOUND', 'Account not found.');
  if (viewer.role === 'CUSTOMER' && account.customerId !== viewer.id) throw apiError(403, 'FORBIDDEN', 'You can only repay from your own account.');

  await prisma.$transaction(async (tx: any) => {
    const freshLoan = await tx.loan.findUnique({ where: { id }, include: { schedule: { orderBy: { sequence: 'asc' } } } });
    const freshAccount = await tx.bankAccount.findUnique({ where: { id: accountId } });
    if (!freshLoan || !freshAccount) throw apiError(404, 'NOT_FOUND', 'Loan or account not found.');
    const due = (freshLoan.schedule ?? []).find((s: any) => ['SCHEDULED', 'UPCOMING', 'OVERDUE'].includes(s.status));
    if (!due) throw apiError(409, 'INVALID_STATE', 'Loan has no pending repayments.');
    if (Number(freshAccount.balanceCents) < amountCents) throw apiError(422, 'INSUFFICIENT_BALANCE', 'Insufficient balance.');
    const reference = await nextTransactionReference(tx);
    const fromBalance = Number(freshAccount.balanceCents) - amountCents;
    const repaymentTx = await tx.transaction.create({
      data: {
        reference,
        type: 'LOAN_REPAYMENT',
        status: 'COMPLETED',
        amountCents,
        feeCents: 0,
        description: `Loan repayment for ${freshLoan.type}`,
        fromAccountId: freshAccount.id,
        initiatedByUserId: viewer.id
      }
    });
    await tx.bankAccount.update({ where: { id: freshAccount.id }, data: { balanceCents: fromBalance } });
    await tx.ledgerEntry.create({ data: { transactionId: repaymentTx.id, accountId: freshAccount.id, direction: 'DEBIT', amountCents, balanceAfterCents: fromBalance } });
    await tx.repaymentScheduleItem.update({ where: { id: due.id }, data: { status: 'PAID', transactionId: repaymentTx.id, paidAt: new Date() } });
    const remainingItems = (freshLoan.schedule ?? []).filter((s: any) => s.id !== due.id && ['SCHEDULED', 'UPCOMING', 'OVERDUE'].includes(s.status));
    const remainingCents = remainingItems.reduce((sum: number, s: any) => sum + Number(s.principalCents ?? s.amountCents), 0);
    const next = remainingItems.sort((a: any, b: any) => a.sequence - b.sequence)[0];
    if (next) await tx.repaymentScheduleItem.update({ where: { id: next.id }, data: { status: 'UPCOMING' } });
    await tx.loan.update({ where: { id }, data: { status: remainingCents === 0 ? 'COMPLETED' : 'ACTIVE' } });
    await createNotification(tx, freshLoan.customerId, 'LOAN_REPAYMENT', 'Loan repayment received', `A repayment of ${amountCents} cents was applied.`, { loanId: id, transactionId: repaymentTx.id });
    await tx.auditLog.create({ data: { actorId: viewer.id, action: 'LOAN_REPAYMENT', entityType: 'Loan', entityId: id, afterJson: { amountCents, transactionId: repaymentTx.id } as any } });
  });
  return getLoanById(id, viewer);
}
