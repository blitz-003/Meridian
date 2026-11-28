import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError, parseJson } from '@/server/api/errors';
import { requireRole } from '@/server/auth/guards';
import { createTransfer } from '@/server/domain/transactions';
import { requireStepUp, twoFactorSchema } from '@/server/domain/twoFactor';

const schema = z.object({
  fromAccountId: z.string().min(1),
  mode: z.enum(['OWN_ACCOUNT', 'OTHER_ACCOUNT']),
  toAccountId: z.string().nullable().optional(),
  recipientAccountNumber: z.string().nullable().optional(),
  amountCents: z.number().int().positive(),
  description: z.string().min(1),
  pin: z.string().min(4).max(8),
  twoFactor: twoFactorSchema.optional()
});

export async function POST(request: Request) {
  try {
    const user = await requireRole('CUSTOMER');
    const { twoFactor, ...body } = await parseJson(request, schema);
    await requireStepUp(user, 'TRANSFER', { amountCents: body.amountCents }, twoFactor);
    const idempotencyKey = request.headers.get('idempotency-key');
    const result = await createTransfer({ user, ...body, idempotencyKey });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
