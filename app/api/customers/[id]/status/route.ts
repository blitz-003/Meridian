import { NextResponse } from 'next/server';
import { handleApiError, parseJson } from '@/server/api/errors';
import { requireRole } from '@/server/auth/guards';
import { customerStatusSchema, updateCustomerStatus } from '@/server/domain/customers';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole('ADMIN');
    const { id } = await params;
    const body = await parseJson(request, customerStatusSchema);
    return NextResponse.json(await updateCustomerStatus(id, user, body.status));
  } catch (error) {
    return handleApiError(error);
  }
}
