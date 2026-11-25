import { NextResponse } from 'next/server';
import { handleApiError } from '@/server/api/errors';
import { requireRole } from '@/server/auth/guards';
import { getCustomerById } from '@/server/domain/customers';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireRole('STAFF', 'ADMIN');
    const { id } = await params;
    return NextResponse.json(await getCustomerById(id));
  } catch (error) {
    return handleApiError(error);
  }
}
