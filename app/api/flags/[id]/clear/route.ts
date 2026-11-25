import { NextResponse } from 'next/server';
import { handleApiError } from '@/server/api/errors';
import { requireRole } from '@/server/auth/guards';
import { clearFlag } from '@/server/domain/approvals';

export async function PATCH(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole('ADMIN');
    const { id } = await params;
    return NextResponse.json(await clearFlag(id, user));
  } catch (error) {
    return handleApiError(error);
  }
}
