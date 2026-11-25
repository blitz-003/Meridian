import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/server/data/prisma';
import { handleApiError, parseJson } from '@/server/api/errors';
import { requireRole, requireUser } from '@/server/auth/guards';
import { accountDto, getAccountsForUser } from '@/server/domain/accounts';
import { nextAccountNumber } from '@/server/domain/ids';

const createSchema = z.object({
  customerId: z.string().min(1),
  type: z.enum(['SAVINGS', 'CURRENT', 'BUSINESS']),
  note: z.string().optional(),
  openingBalanceCents: z.number().int().min(0).default(0)
});

export async function GET() {
  try {
    const user = await requireUser();
    const items = await getAccountsForUser(user);
    return NextResponse.json({ items });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireRole('STAFF', 'ADMIN');
    const data = await parseJson(request, createSchema);
    const settings = await prisma.bankSettings.findUnique({ where: { id: 'default' } });
    const account = await prisma.bankAccount.create({
      data: {
        number: nextAccountNumber(),
        customerId: data.customerId,
        type: data.type,
        status: 'ACTIVE',
        balanceCents: data.openingBalanceCents,
        dailyLimitCents: settings?.dailyTransferLimitCents ?? 1000000,
        perTransferLimitCents: settings?.maximumSingleTransactionCents ?? 500000,
        minimumBalanceCents: settings?.minimumBalanceCents ?? 10000
      },
      include: { customer: true }
    });
    await prisma.auditLog.create({ data: { actorId: actor.id, action: 'ACCOUNT_CREATED', entityType: 'BankAccount', entityId: account.id, afterJson: { customerId: data.customerId, type: data.type, note: data.note ?? null } as any } });
    return NextResponse.json(accountDto(account), { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
