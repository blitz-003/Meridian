import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError, parseJson } from '@/server/api/errors';
import { requireRole } from '@/server/auth/guards';
import { decideLoan, loanDecisionSchema } from '@/server/domain/loans';
import { requireStepUp, twoFactorSchema } from '@/server/domain/twoFactor';

const schema = z.intersection(loanDecisionSchema, z.object({ twoFactor: twoFactorSchema.optional() }));

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole('ADMIN');
    const { id } = await params;
    const { twoFactor, ...body } = await parseJson(request, schema);
    await requireStepUp(user, 'LOAN_DECISION', { loanId: id, decision: body.decision }, twoFactor);
    return NextResponse.json(await decideLoan(id, user, body));
  } catch (error) {
    return handleApiError(error);
  }
}
