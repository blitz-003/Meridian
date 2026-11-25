import { NextResponse } from 'next/server';
import { handleApiError } from '@/server/api/errors';
import { requireUser } from '@/server/auth/guards';
import { accountDto, getAccountByIdForUser } from '@/server/domain/accounts';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const account = await getAccountByIdForUser(id, user);
    return NextResponse.json(accountDto(account));
  } catch (error) {
    return handleApiError(error);
  }
}
