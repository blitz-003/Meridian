import { NextResponse } from 'next/server';
import { handleApiError } from '@/server/api/errors';
import { requireRole } from '@/server/auth/guards';
import { getLoanById } from '@/server/domain/loans';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole('CUSTOMER', 'STAFF', 'ADMIN');
    const { id } = await params;
    return NextResponse.json(await getLoanById(id, user));
  } catch (error) {
    return handleApiError(error);
  }
}
