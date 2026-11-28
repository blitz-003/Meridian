import { prisma } from '@/server/data/prisma';
import { apiError } from '@/server/api/errors';
import type { MoneyRequestDTO, Paginated, UserDTO } from '@/src/lib/types';
import { Prisma } from '@prisma/client';
import { nextRequestReference, nextTransactionReference } from './ids';
import { createNotification } from './notifications';
import { sendNotificationEmail } from '@/server/mail/notify';
import type { MailTemplateData, MailTemplateName } from '@/server/mail/templates';
import { transactionDto } from './accounts';

function requestDto(r: any): MoneyRequestDTO {
  return {
    id: r.id,
    reference: r.reference,
    type: r.type,
    status: r.status,
    customerId: r.customerId,
    customerName: r.customer?.name ?? '',
    accountId: r.accountId,
    accountNumber: r.account?.number ?? '',
    accountType: r.account?.type ?? 'SAVINGS',
    amountCents: r.amountCents,
    requestDate: new Date(r.requestDate).toISOString(),
    description: r.description ?? null,
    decidedByUserId: r.decidedByUserId ?? null,
    decisionReason: r.decisionReason ?? null,
    createdAt: new Date(r.createdAt).toISOString()
  };
}

export async function listRequests(user: UserDTO, q: any): Promise<Paginated<MoneyRequestDTO>> {
  const page = Math.max(1, Number(q.page ?? 1));
  const pageSize = Math.min(100, Math.max(1, Number(q.pageSize ?? 10)));
  const where: Prisma.MoneyRequestWhereInput = {};
  if (q.type) where.type = q.type;
  if (q.status) where.status = q.status;
  if (q.accountId) where.accountId = String(q.accountId);
  if (q.search) {
    where.OR = [
      { reference: { contains: String(q.search), mode: 'insensitive' } },
      { customer: { name: { contains: String(q.search), mode: 'insensitive' } } }
    ];
  }
  if (user.role === 'CUSTOMER') where.customerId = user.id;
  const [total, items] = await Promise.all([
    prisma.moneyRequest.count({ where }),
    prisma.moneyRequest.findMany({ where, include: { customer: true, account: true }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize })
  ]);
  return { items: items.map(requestDto), total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

export async function createRequest(user: UserDTO, data: { type: 'DEPOSIT' | 'WITHDRAWAL'; accountId: string; amountCents: number; requestDate: string; description?: string | null }) {
  if (data.amountCents <= 0) throw apiError(400, 'VALIDATION_ERROR', 'Amount must be greater than zero.');
  const account = await prisma.bankAccount.findUnique({ where: { id: data.accountId } });
  if (!account) throw apiError(404, 'NOT_FOUND', 'Account not found.');
  if (account.customerId !== user.id) throw apiError(403, 'FORBIDDEN', 'You can only access your own information.');
  const req = await prisma.moneyRequest.create({
    data: {
      reference: nextRequestReference(),
      type: data.type,
      status: 'PENDING',
      customerId: user.id,
      accountId: data.accountId,
      amountCents: data.amountCents,
      requestDate: new Date(data.requestDate),
      description: data.description ?? null
    },
    include: { customer: true, account: true }
  });
  return requestDto(req);
}

export async function decideRequest(user: UserDTO, id: string, decision: 'APPROVE' | 'REJECT', reason?: string | null) {
  let mail: { to: string | null; template: MailTemplateName; data: MailTemplateData; eventKey: string } | null = null;
  const result = await prisma.$transaction(async (tx) => {
    const reqRows = await tx.$queryRaw<any[]>(Prisma.sql`SELECT * FROM "MoneyRequest" WHERE id = ${id} FOR UPDATE`);
    const req = reqRows[0];
    if (!req) throw apiError(404, 'NOT_FOUND', 'Request not found.');
    if (req.status !== 'PENDING') throw apiError(409, 'INVALID_STATE', 'Request already decided.');
    if (req.customerId === user.id) throw apiError(403, 'SELF_APPROVAL_FORBIDDEN', 'You cannot approve your own request.');

    const settings = await tx.bankSettings.findUnique({ where: { id: 'default' } });
    const staffLimit = settings?.staffApprovalLimitCents ?? 500000;
    if (user.role === 'STAFF' && req.amountCents > staffLimit) throw apiError(403, 'STAFF_LIMIT_EXCEEDED', 'Staff approval limit exceeded.');
    if (user.role !== 'STAFF' && user.role !== 'ADMIN') throw apiError(403, 'FORBIDDEN', 'You do not have access.');
    const customer = await tx.user.findUnique({ where: { id: req.customerId }, select: { email: true } });
    const eventKey = `request:${id}:${decision.toLowerCase()}`;

    if (decision === 'REJECT') {
      const updated = await tx.moneyRequest.update({ where: { id }, data: { status: 'REJECTED', decidedByUserId: user.id, decisionReason: reason ?? null, decidedAt: new Date() }, include: { customer: true, account: true } });
      await createNotification(tx, req.customerId, 'REQUEST_REJECTED', 'Request rejected', `${req.type === 'DEPOSIT' ? 'Deposit' : 'Withdrawal'} request ${req.reference} was rejected.`, {}, { eventKey });
      await tx.auditLog.create({ data: { actorId: user.id, action: 'REQUEST_REJECTED', entityType: 'MoneyRequest', entityId: id, afterJson: { reason: reason ?? null } as any } });
      mail = {
        to: customer?.email ?? null,
        template: req.type === 'WITHDRAWAL' ? 'withdrawalRejected' : 'depositRejected',
        data: { amountCents: req.amountCents, reference: req.reference, reason: reason ?? undefined },
        eventKey
      };
      return requestDto(updated);
    }

    const accountRows = await tx.$queryRaw<any[]>(Prisma.sql`SELECT * FROM "accounts" WHERE id = ${req.accountId} FOR UPDATE`);
    const account = accountRows[0];
    if (!account) throw apiError(404, 'NOT_FOUND', 'Account not found.');
    if (account.status !== 'ACTIVE') throw apiError(422, 'INVALID_STATE', 'Account is not active.');

    let balanceAfter = account.balanceCents;
    if (req.type === 'DEPOSIT') {
      balanceAfter = account.balanceCents + req.amountCents;
    } else {
      if (account.balanceCents - req.amountCents < account.minimumBalanceCents) {
        if (account.balanceCents < req.amountCents) throw apiError(422, 'INSUFFICIENT_BALANCE', 'Insufficient balance.');
        throw apiError(422, 'MIN_BALANCE', 'Withdrawal would breach minimum balance.');
      }
      balanceAfter = account.balanceCents - req.amountCents;
    }

    await tx.bankAccount.update({ where: { id: account.id }, data: { balanceCents: balanceAfter } });
    const txn = await tx.transaction.create({
      data: {
        reference: nextTransactionReference(),
        type: req.type === 'DEPOSIT' ? 'DEPOSIT' : 'WITHDRAWAL',
        status: 'COMPLETED',
        amountCents: req.amountCents,
        feeCents: 0,
        description: req.description ?? `${req.type === 'DEPOSIT' ? 'Deposit' : 'Withdrawal'} request ${req.reference}`,
        fromAccountId: req.type === 'WITHDRAWAL' ? account.id : null,
        toAccountId: req.type === 'DEPOSIT' ? account.id : null,
        initiatedByUserId: req.customerId
      },
      include: { fromAccount: true, toAccount: true, initiatedBy: true }
    });
    await tx.ledgerEntry.create({
      data: {
        transactionId: txn.id,
        accountId: account.id,
        direction: req.type === 'DEPOSIT' ? 'CREDIT' : 'DEBIT',
        amountCents: req.amountCents,
        balanceAfterCents: balanceAfter
      }
    });

    const updated = await tx.moneyRequest.update({ where: { id }, data: { status: 'APPROVED', decidedByUserId: user.id, decisionReason: reason ?? null, decidedAt: new Date() }, include: { customer: true, account: true } });
    await createNotification(tx, req.customerId, req.type === 'DEPOSIT' ? 'DEPOSIT_APPROVED' : 'WITHDRAWAL_APPROVED', `${req.type === 'DEPOSIT' ? 'Deposit' : 'Withdrawal'} approved`, `Request ${req.reference} was approved.`, { transactionId: txn.id }, { eventKey });
    await tx.auditLog.create({ data: { actorId: user.id, action: 'REQUEST_APPROVED', entityType: 'MoneyRequest', entityId: id, afterJson: { transactionId: txn.id } as any } });
    mail = {
      to: customer?.email ?? null,
      template: req.type === 'DEPOSIT' ? 'depositApproved' : 'withdrawalApproved',
      data: { amountCents: req.amountCents, reference: req.reference },
      eventKey
    };
    return requestDto(updated);
  });
  if (mail) await sendNotificationEmail(mail);
  return result;
}
