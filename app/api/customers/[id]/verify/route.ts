import { NextResponse } from 'next/server';
import { handleApiError, parseJson } from '@/server/api/errors';
import { requireRole } from '@/server/auth/guards';
import { customerVerifySchema, verifyCustomer } from '@/server/domain/customers';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole('STAFF', 'ADMIN');
    const { id } = await params;
    const body = await parseJson(request, customerVerifySchema);
    return NextResponse.json(await verifyCustomer(id, user, body));
  } catch (error) {
    return handleApiError(error);
  }
}
