import { z } from 'zod';
import { prisma } from '@/server/data/prisma';
import { apiError } from '@/server/api/errors';
import { createNotification } from '@/server/domain/notifications';
import { nextTransactionReference } from '@/server/domain/ids';
import type { FlagDTO, MoneyRequestDTO, Paginated, UserDTO } from '@/src/lib/types';
import { mapLoan, mapTransaction } from '@/server/domain/loans';

export const approvalQuerySchema = z.object({
  status: z.string().optional(),
  type: z.string().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10)
});

function mapMoneyRequest(r: any): MoneyRequestDTO {
  return {
    id: String(r.id),
    reference: String(r.reference ?? r.id),
    type: r.type,
    status: r.status,
    customerId: String(r.customerId),
    customerName: String(r.customer?.name ?? ''),
    accountId: String(r.accountId),
    accountNumber: String(r.account?.number ?? ''),
    accountType: r.account?.type,
    amountCents: Number(r.amountCents ?? 0),
    requestDate: (r.requestDate instanceof Date ? r.requestDate.toISOString() : new Date(r.requestDate).toISOString()),
    description: r.description ?? null,
    decidedByUserId: r.decidedByUserId ?? null,
    decisionReason: r.decisionReason ?? null,
    createdAt: (r.createdAt instanceof Date ? r.createdAt.toISOString() : new Date(r.createdAt).toISOString())
  };
}

export function mapFlag(flag: any): FlagDTO {
  return {
    id: String(flag.id),
    transactionId: String(flag.transactionId),
    transaction: mapTransaction(flag.transaction),
    reason: flag.reason,
    note: flag.note ?? null,
    flaggedBy: flag.flaggedBy?.name ?? flag.flaggedBy ?? null,
    source: flag.source ?? 'AUTOMATIC',
    status: flag.status ?? 'OPEN',
    createdAt: (flag.createdAt instanceof Date ? flag.createdAt.toISOString() : new Date(flag.createdAt).toISOString())
  };
}

export async function listApprovalLoans(viewer: UserDTO, query: z.infer<typeof approvalQuerySchema>) {
  const where: any = { status: { in: ['PENDING', 'UNDER_REVIEW'] } };
  if (query.status) where.status = query.status;
  if (query.type) where.type = { contains: query.type, mode: 'insensitive' };
  if (query.search) {
    const s = query.search;
    where.OR = [{ id: { contains: s, mode: 'insensitive' } }, { customer: { name: { contains: s, mode: 'insensitive' } } }];
  }
  const [total, items] = await Promise.all([
    prisma.loan.count({ where }),
    prisma.loan.findMany({ where, include: { customer: true, account: true, notes: { include: { author: true } }, schedule: true, repayments: { include: { fromAccount: true, toAccount: true, initiatedBy: true } } }, orderBy: { createdAt: 'desc' }, skip: (query.page - 1) * query.pageSize, take: query.pageSize })
  ]);
  return { items: items.map((l: any) => mapLoan(l, viewer)), total, page: query.page, pageSize: query.pageSize, totalPages: Math.max(1, Math.ceil(total / query.pageSize)) };
}

export async function listApprovalRequests(query: z.infer<typeof approvalQuerySchema>): Promise<Paginated<MoneyRequestDTO>> {
  const where: any = {};
  if (query.status) where.status = query.status;
  if (query.type) where.type = query.type;
  if (query.search) {
    const s = query.search;
    where.OR = [{ reference: { contains: s, mode: 'insensitive' } }, { customer: { name: { contains: s, mode: 'insensitive' } } }, { account: { number: { contains: s } } }];
  }
  const [total, items] = await Promise.all([
    prisma.moneyRequest.count({ where }),
    prisma.moneyRequest.findMany({ where, include: { customer: true, account: true }, orderBy: { createdAt: 'desc' }, skip: (query.page - 1) * query.pageSize, take: query.pageSize })
  ]);
  return { items: items.map(mapMoneyRequest), total, page: query.page, pageSize: query.pageSize, totalPages: Math.max(1, Math.ceil(total / query.pageSize)) };
}

export async function listFlagged(query: z.infer<typeof approvalQuerySchema>): Promise<Paginated<FlagDTO>> {
  const where: any = {};
  if (query.status) where.status = query.status;
  if (query.type) where.reason = query.type;
  if (query.search) {
    const s = query.search;
    where.OR = [{ transaction: { reference: { contains: s, mode: 'insensitive' } } }, { transaction: { description: { contains: s, mode: 'insensitive' } } }];
  }
  const [total, items] = await Promise.all([
    prisma.flag.count({ where }),
    prisma.flag.findMany({ where, include: { transaction: { include: { fromAccount: true, toAccount: true, initiatedBy: true } }, flaggedBy: true }, orderBy: { createdAt: 'desc' }, skip: (query.page - 1) * query.pageSize, take: query.pageSize })
  ]);
  return { items: items.map(mapFlag), total, page: query.page, pageSize: query.pageSize, totalPages: Math.max(1, Math.ceil(total / query.pageSize)) };
}

export async function getFlagDetails(id: string) {
  const flag = await prisma.flag.findUnique({ where: { id }, include: { transaction: { include: { fromAccount: { include: { customer: true } }, toAccount: { include: { customer: true } }, initiatedBy: true } }, flaggedBy: true } });
  if (!flag) throw apiError(404, 'NOT_FOUND', 'Flag not found.');
  const customerIds = [flag.transaction.fromAccount?.customerId, flag.transaction.toAccount?.customerId].filter(Boolean) as string[];
  const history = customerIds.length ? await prisma.transaction.findMany({
    where: { OR: [{ fromAccount: { customerId: { in: customerIds } } }, { toAccount: { customerId: { in: customerIds } } }] },
    include: { fromAccount: true, toAccount: true, initiatedBy: true },
    orderBy: { createdAt: 'desc' },
    take: 10
  }) : [];
  return { flag: mapFlag(flag), customerHistory: history.map((t: any) => mapTransaction(t)) };
}

export async function clearFlag(id: string, viewer: UserDTO) {
  const flag = await prisma.flag.findUnique({ where: { id } });
  if (!flag) throw apiError(404, 'NOT_FOUND', 'Flag not found.');
  await prisma.$transaction(async (tx: any) => {
    await tx.flag.update({ where: { id }, data: { status: 'CLEARED' } });
    await tx.auditLog.create({ data: { actorId: viewer.id, action: 'FLAG_CLEARED', entityType: 'Flag', entityId: id, beforeJson: { status: flag.status } as any, afterJson: { status: 'CLEARED' } as any } });
  });
  return getFlagDetails(id);
}

export async function reverseTransaction(id: string, viewer: UserDTO) {
  const txRecord = await prisma.transaction.findUnique({ where: { id }, include: { fromAccount: true, toAccount: true, ledgerEntries: true } });
  if (!txRecord) throw apiError(404, 'NOT_FOUND', 'Transaction not found.');
  if (txRecord.status !== 'COMPLETED') throw apiError(409, 'INVALID_STATE', 'Only completed transactions can be reversed.');

  await prisma.$transaction(async (tx: any) => {
    const fresh = await tx.transaction.findUnique({ where: { id }, include: { fromAccount: true, toAccount: true } });
    if (!fresh || fresh.status !== 'COMPLETED') throw apiError(409, 'INVALID_STATE', 'Only completed transactions can be reversed.');
    const amountCents = Number(fresh.amountCents ?? 0);
    const updates: any[] = [];
    if (fresh.fromAccountId) {
      const from = await tx.bankAccount.findUnique({ where: { id: fresh.fromAccountId } });
      if (from) {
        const bal = Number(from.balanceCents) + amountCents;
        await tx.bankAccount.update({ where: { id: from.id }, data: { balanceCents: bal } });
        updates.push({ transactionId: fresh.id, accountId: from.id, direction: 'CREDIT', amountCents, balanceAfterCents: bal });
      }
    }
    if (fresh.toAccountId) {
      const to = await tx.bankAccount.findUnique({ where: { id: fresh.toAccountId } });
      if (to) {
        const bal = Number(to.balanceCents) - amountCents;
        if (bal < 0) throw apiError(422, 'INSUFFICIENT_BALANCE', 'Cannot reverse: destination account has insufficient balance.');
        await tx.bankAccount.update({ where: { id: to.id }, data: { balanceCents: bal } });
        updates.push({ transactionId: fresh.id, accountId: to.id, direction: 'DEBIT', amountCents, balanceAfterCents: bal });
      }
    }
    if (updates.length) await tx.ledgerEntry.createMany({ data: updates });
    await tx.transaction.update({ where: { id }, data: { status: 'REVERSED', reversedAt: new Date(), failureReason: fresh.failureReason ?? 'Reversed by admin' } });
    await tx.auditLog.create({ data: { actorId: viewer.id, action: 'TRANSACTION_REVERSED', entityType: 'Transaction', entityId: id, beforeJson: { status: fresh.status } as any, afterJson: { status: 'REVERSED' } as any } });
    const notifyUserIds = new Set<string>();
    if (fresh.fromAccount?.customerId) notifyUserIds.add(fresh.fromAccount.customerId);
    if (fresh.toAccount?.customerId) notifyUserIds.add(fresh.toAccount.customerId);
    for (const uid of notifyUserIds) {
      await createNotification(tx, uid, 'TRANSACTION_REVERSED', 'Transaction reversed', `Transaction ${fresh.reference} was reversed by an administrator.`, { transactionId: id });
    }
  });

  const updated = await prisma.transaction.findUnique({ where: { id }, include: { fromAccount: true, toAccount: true, initiatedBy: true } });
  return mapTransaction(updated);
}
