import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError, parseJson } from '@/server/api/errors';
import { requireRole } from '@/server/auth/guards';
import { reverseTransaction } from '@/server/domain/approvals';
import { requireStepUp, twoFactorSchema } from '@/server/domain/twoFactor';

const schema = z.object({
  reason: z.string().max(500).optional(),
  twoFactor: twoFactorSchema.optional()
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole('ADMIN');
    const { id } = await params;
    const body = await parseJson(request, schema);
    await requireStepUp(user, 'TRANSACTION_REVERSAL', { transactionId: id }, body.twoFactor);
    return NextResponse.json(await reverseTransaction(id, user));
  } catch (error) {
    return handleApiError(error);
  }
}
