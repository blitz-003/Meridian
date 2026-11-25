import { NextResponse } from 'next/server';
import { handleApiError, parseJson } from '@/server/api/errors';
import { requireRole } from '@/server/auth/guards';
import { createLoanRepayment, loanRepaymentSchema } from '@/server/domain/loans';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole('CUSTOMER', 'ADMIN');
    const { id } = await params;
    const body = await parseJson(request, loanRepaymentSchema);
    return NextResponse.json(await createLoanRepayment(id, user, body), { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
