import { NextResponse } from 'next/server';
import { handleApiError } from '@/server/api/errors';
import { requireUser } from '@/server/auth/guards';
import { getTransactionById } from '@/server/domain/transactions';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const tx = await getTransactionById(id, user);
    return NextResponse.json(tx);
  } catch (error) {
    return handleApiError(error);
  }
}
