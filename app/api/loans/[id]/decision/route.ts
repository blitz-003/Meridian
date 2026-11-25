import { NextResponse } from 'next/server';
import { handleApiError, parseJson } from '@/server/api/errors';
import { requireRole } from '@/server/auth/guards';
import { decideLoan, loanDecisionSchema } from '@/server/domain/loans';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole('ADMIN');
    const { id } = await params;
    const body = await parseJson(request, loanDecisionSchema);
    return NextResponse.json(await decideLoan(id, user, body));
  } catch (error) {
    return handleApiError(error);
  }
}
