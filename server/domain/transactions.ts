import { prisma } from '@/server/data/prisma';
import { apiError } from '@/server/api/errors';
import type { Paginated, TransactionDTO, UserDTO } from '@/src/lib/types';
import { Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { nextTransactionReference } from './ids';
import { createNotification } from './notifications';
import { transactionDto } from './accounts';

export async function listTransactions(user: UserDTO, q: any): Promise<Paginated<TransactionDTO>> {
  const page = Math.max(1, Number(q.page ?? 1));
  const pageSize = Math.min(100, Math.max(1, Number(q.pageSize ?? 10)));
  const where: Prisma.TransactionWhereInput = {};
  if (q.type) where.type = q.type;
  if (q.status) where.status = q.status;
  if (q.from || q.to) {
    where.createdAt = {};
    if (q.from) (where.createdAt as any).gte = new Date(q.from);
    if (q.to) (where.createdAt as any).lte = new Date(q.to);
  }
  if (q.search) {
    where.OR = [
      { reference: { contains: String(q.search), mode: 'insensitive' } },
      { description: { contains: String(q.search), mode: 'insensitive' } }
    ];
  }

  let customerAccountIds: Set<string> | undefined;
  if (user.role === 'CUSTOMER') {
    const accounts = await prisma.bankAccount.findMany({ where: { customerId: user.id }, select: { id: true } });
    customerAccountIds = new Set(accounts.map((a) => a.id));
    const ids = Array.from(customerAccountIds);
    const ownership = [{ fromAccountId: { in: ids } }, { toAccountId: { in: ids } }];
    where.AND = [...(where.AND as any[] ?? []), { OR: ownership }];
  }

  if (q.accountId) {
    const accId = String(q.accountId);
    if (user.role === 'CUSTOMER' && !customerAccountIds?.has(accId)) throw apiError(403, 'FORBIDDEN', 'You can only access your own information.');
    where.AND = [...(where.AND as any[] ?? []), { OR: [{ fromAccountId: accId }, { toAccountId: accId }] }];
  }

  const [total, items] = await Promise.all([
    prisma.transaction.count({ where }),
    prisma.transaction.findMany({ where, include: { fromAccount: true, toAccount: true, initiatedBy: true }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize })
  ]);

  const mapped = items.map((tx) => {
    const accountId = q.accountId ? String(q.accountId) : undefined;
    let direction: 'IN' | 'OUT' = 'IN';
    if (accountId) direction = tx.fromAccountId === accountId ? 'OUT' : 'IN';
    else if (customerAccountIds) direction = tx.fromAccountId && customerAccountIds.has(tx.fromAccountId) ? 'OUT' : 'IN';
    else direction = tx.toAccountId ? 'IN' : 'OUT';
    if (q.direction && direction !== q.direction) return null;
    return transactionDto(tx, { accountId, customerAccountIds, includeCustomerName: user.role !== 'CUSTOMER' });
  }).filter(Boolean) as TransactionDTO[];

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  return { items: mapped, total, page, pageSize, totalPages };
}

export async function getTransactionById(id: string, user: UserDTO) {
  const tx = await prisma.transaction.findUnique({ where: { id }, include: { fromAccount: true, toAccount: true, initiatedBy: true, ledgerEntries: { orderBy: { createdAt: 'asc' } } } });
  if (!tx) throw apiError(404, 'NOT_FOUND', 'Transaction not found.');
  if (user.role === 'CUSTOMER') {
    const owns = await prisma.bankAccount.count({ where: { customerId: user.id, id: { in: [tx.fromAccountId ?? '', tx.toAccountId ?? ''] } } });
    if (!owns) throw apiError(403, 'FORBIDDEN', 'You can only access your own information.');
  }
  const customerAccountIds = user.role === 'CUSTOMER' ? new Set((await prisma.bankAccount.findMany({ where: { customerId: user.id }, select: { id: true } })).map((a) => a.id)) : undefined;
  return {
    ...transactionDto(tx, { customerAccountIds, includeCustomerName: user.role !== 'CUSTOMER' }),
    ledgerEntries: tx.ledgerEntries.map((l) => ({ id: l.id, accountId: l.accountId, direction: l.direction, amountCents: l.amountCents, balanceAfterCents: l.balanceAfterCents, createdAt: l.createdAt.toISOString() }))
  };
}

export async function createTransfer(args: {
  user: UserDTO;
  fromAccountId: string;
  mode: 'OWN_ACCOUNT' | 'OTHER_ACCOUNT';
  toAccountId?: string | null;
  recipientAccountNumber?: string | null;
  amountCents: number;
  description: string;
  pin: string;
  idempotencyKey?: string | null;
}) {
  const { user } = args;
  if (args.amountCents <= 0) throw apiError(400, 'VALIDATION_ERROR', 'Amount must be greater than zero.');

  if (args.idempotencyKey) {
    const existing = await prisma.transaction.findFirst({ where: { idempotencyKey: args.idempotencyKey, initiatedByUserId: user.id, type: 'FUND_TRANSFER' }, include: { fromAccount: true, toAccount: true } });
    if (existing) {
      const pair = await prisma.transaction.findFirst({ where: { reference: existing.reference, id: { not: existing.id } }, include: { fromAccount: true, toAccount: true } });
      return {
        transaction: transactionDto(existing, { customerAccountIds: new Set([args.fromAccountId]) }),
        receiverTransaction: pair ? transactionDto(pair, { accountId: pair.toAccountId ?? undefined }) : transactionDto(existing, { accountId: existing.toAccountId ?? undefined }),
        balances: { from: existing.fromAccount?.balanceCents ?? 0, to: existing.toAccount?.balanceCents ?? 0 }
      };
    }
  }

  return prisma.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<any[]>(Prisma.sql`SELECT id, number, "customerId", status, "balanceCents", "dailyLimitCents", "perTransferLimitCents", "minimumBalanceCents" FROM "accounts" WHERE id IN (${args.fromAccountId}, ${args.toAccountId ?? ''}) OR number = ${args.recipientAccountNumber ?? ''} FOR UPDATE`);
    const byId = new Map(rows.map((r) => [r.id, r]));
    const byNumber = new Map(rows.map((r) => [r.number, r]));
    const from = byId.get(args.fromAccountId);
    if (!from) throw apiError(404, 'NOT_FOUND', 'Source account not found.');
    if (from.customerId !== user.id) throw apiError(403, 'FORBIDDEN', 'You can only transfer from your own account.');
    if (from.status !== 'ACTIVE') throw apiError(422, from.status === 'FROZEN' ? 'ACCOUNT_FROZEN' : 'INVALID_STATE', 'Source account is not active.');

    let to = args.mode === 'OWN_ACCOUNT' ? (args.toAccountId ? byId.get(args.toAccountId) : null) : (args.recipientAccountNumber ? byNumber.get(args.recipientAccountNumber) : null);
    if (args.mode === 'OWN_ACCOUNT' && to && to.customerId !== user.id) throw apiError(403, 'FORBIDDEN', 'You can only transfer to your own account.');
    if (!to) throw apiError(404, 'NOT_FOUND', 'Recipient account not found.');
    if (to.id === from.id) throw apiError(422, 'INVALID_STATE', 'Cannot transfer to the same account.');
    if (to.status !== 'ACTIVE') throw apiError(422, to.status === 'FROZEN' ? 'ACCOUNT_FROZEN' : 'INVALID_STATE', 'Recipient account is not active.');

    const dbUser = await tx.user.findUnique({ where: { id: user.id } });
    if (!dbUser) throw apiError(401, 'UNAUTHENTICATED', 'Please sign in.');
    const pinOk = await bcrypt.compare(args.pin, dbUser.pinHash);
    if (!pinOk) {
      const failed = dbUser.failedPinAttempts + 1;
      const update: any = { failedPinAttempts: failed >= 5 ? 0 : failed };
      await tx.user.update({ where: { id: user.id }, data: update });
      if (failed >= 5) {
        const recentTx = await tx.transaction.findFirst({ where: { OR: [{ fromAccountId: from.id }, { toAccountId: from.id }], initiatedByUserId: user.id }, orderBy: { createdAt: 'desc' } });
        if (recentTx) {
          await tx.flag.create({ data: { transactionId: recentTx.id, reason: 'FAILED_PIN', note: 'Five failed PIN attempts during transfer', flaggedByUserId: null, source: 'AUTOMATIC', status: 'OPEN' } });
        }
      }
      throw apiError(422, 'INVALID_PIN', 'The PIN you entered is incorrect.');
    }
    if (dbUser.failedPinAttempts !== 0) await tx.user.update({ where: { id: user.id }, data: { failedPinAttempts: 0 } });

    const settings = await tx.bankSettings.findUnique({ where: { id: 'default' } });
    const fee = settings?.transferFeeCents ?? 0;
    const perTransferLimit = Math.min(from.perTransferLimitCents, settings?.maximumSingleTransactionCents ?? from.perTransferLimitCents);
    const dailyLimit = Math.min(from.dailyLimitCents, settings?.dailyTransferLimitCents ?? from.dailyLimitCents);

    if (args.amountCents > perTransferLimit) throw apiError(422, 'LIMIT_EXCEEDED', 'Amount exceeds per-transfer limit.');

    const dayStart = new Date(); dayStart.setUTCHours(0, 0, 0, 0);
    const sentToday = await tx.transaction.aggregate({
      where: { fromAccountId: from.id, type: 'FUND_TRANSFER', status: { in: ['COMPLETED', 'PENDING'] }, createdAt: { gte: dayStart } },
      _sum: { amountCents: true, feeCents: true }
    });
    const todayTotal = (sentToday._sum.amountCents ?? 0) + (sentToday._sum.feeCents ?? 0);
    if (todayTotal + args.amountCents + fee > dailyLimit) throw apiError(422, 'DAILY_LIMIT_EXCEEDED', 'Daily transfer limit exceeded.');

    const totalDebit = args.amountCents + fee;
    if (from.balanceCents - totalDebit < from.minimumBalanceCents) {
      if (from.balanceCents < totalDebit) throw apiError(422, 'INSUFFICIENT_BALANCE', 'Insufficient balance.');
      throw apiError(422, 'MIN_BALANCE', 'Transfer would breach minimum balance.');
    }

    const reference = nextTransactionReference();
    const fromBalanceAfter = from.balanceCents - totalDebit;
    const toBalanceAfter = to.balanceCents + args.amountCents;

    await tx.bankAccount.update({ where: { id: from.id }, data: { balanceCents: fromBalanceAfter } });
    await tx.bankAccount.update({ where: { id: to.id }, data: { balanceCents: toBalanceAfter } });

    const outTx = await tx.transaction.create({
      data: {
        reference,
        type: 'FUND_TRANSFER',
        status: 'COMPLETED',
        amountCents: args.amountCents,
        feeCents: fee,
        description: args.description,
        fromAccountId: from.id,
        toAccountId: to.id,
        initiatedByUserId: user.id,
        idempotencyKey: args.idempotencyKey ?? null
      },
      include: { fromAccount: true, toAccount: true, initiatedBy: true }
    });
    const inTx = await tx.transaction.create({
      data: {
        reference: `${reference}-IN`,
        type: 'FUND_TRANSFER',
        status: 'COMPLETED',
        amountCents: args.amountCents,
        feeCents: 0,
        description: args.description,
        fromAccountId: from.id,
        toAccountId: to.id,
        initiatedByUserId: user.id
      },
      include: { fromAccount: true, toAccount: true, initiatedBy: true }
    });

    await tx.ledgerEntry.createMany({
      data: [
        { transactionId: outTx.id, accountId: from.id, direction: 'DEBIT', amountCents: totalDebit, balanceAfterCents: fromBalanceAfter },
        { transactionId: inTx.id, accountId: to.id, direction: 'CREDIT', amountCents: args.amountCents, balanceAfterCents: toBalanceAfter }
      ]
    });

    await createNotification(tx, from.customerId, 'TRANSFER_COMPLETED', 'Transfer completed', `You sent $${(args.amountCents / 100).toFixed(2)} to ${to.number}.`, { transactionId: outTx.id });
    await createNotification(tx, to.customerId, 'MONEY_RECEIVED', 'Money received', `You received $${(args.amountCents / 100).toFixed(2)} from ${from.number}.`, { transactionId: inTx.id });
    await tx.auditLog.create({ data: { actorId: user.id, action: 'TRANSFER_COMPLETED', entityType: 'Transaction', entityId: outTx.id, afterJson: { reference, from: from.id, to: to.id, amountCents: args.amountCents, feeCents: fee } as any } });

    return {
      transaction: transactionDto(outTx, { accountId: from.id }),
      receiverTransaction: transactionDto(inTx, { accountId: to.id }),
      balances: { from: fromBalanceAfter, to: toBalanceAfter }
    };
  });
}
