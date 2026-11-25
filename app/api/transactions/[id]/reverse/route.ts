import { NextResponse } from 'next/server';
import { handleApiError } from '@/server/api/errors';
import { requireRole } from '@/server/auth/guards';
import { reverseTransaction } from '@/server/domain/approvals';

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole('ADMIN');
    const { id } = await params;
    return NextResponse.json(await reverseTransaction(id, user));
  } catch (error) {
    return handleApiError(error);
  }
}
