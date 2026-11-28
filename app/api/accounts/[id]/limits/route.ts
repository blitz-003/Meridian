import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/server/data/prisma';
import { apiError, handleApiError, parseJson } from '@/server/api/errors';
import { requireRole } from '@/server/auth/guards';
import { accountDto } from '@/server/domain/accounts';
import { requireStepUp, twoFactorSchema } from '@/server/domain/twoFactor';

const schema = z.object({
  dailyLimitCents: z.number().int().min(0),
  perTransferLimitCents: z.number().int().min(0),
  frozen: z.boolean(),
  twoFactor: twoFactorSchema.optional()
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const actor = await requireRole('ADMIN');
    const { id } = await params;
    const { twoFactor, ...data } = await parseJson(request, schema);
    await requireStepUp(actor, 'ACCOUNT_LIMITS', { accountId: id, ...data }, twoFactor);
    const existing = await prisma.bankAccount.findUnique({ where: { id }, include: { customer: true } });
    if (!existing) throw apiError(404, 'NOT_FOUND', 'Account not found.');
    const account = await prisma.bankAccount.update({
      where: { id },
      data: {
        dailyLimitCents: data.dailyLimitCents,
        perTransferLimitCents: data.perTransferLimitCents,
        status: data.frozen ? 'FROZEN' : existing.status === 'FROZEN' ? 'ACTIVE' : existing.status
      },
      include: { customer: true }
    });
    await prisma.auditLog.create({ data: { actorId: actor.id, action: 'ACCOUNT_LIMITS_UPDATED', entityType: 'BankAccount', entityId: id, beforeJson: { dailyLimitCents: existing.dailyLimitCents, perTransferLimitCents: existing.perTransferLimitCents, status: existing.status } as any, afterJson: { dailyLimitCents: account.dailyLimitCents, perTransferLimitCents: account.perTransferLimitCents, status: account.status } as any } });
    return NextResponse.json(accountDto(account));
  } catch (error) {
    return handleApiError(error);
  }
}
