import { NextResponse } from 'next/server';
import { handleApiError } from '@/server/api/errors';
import { requireUser } from '@/server/auth/guards';
import { listTransactions } from '@/server/domain/transactions';

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(request.url);
    const q = Object.fromEntries(searchParams.entries());
    const result = await listTransactions(user, q);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
