import { NextResponse } from 'next/server';
import { handleApiError, parseJson } from '@/server/api/errors';
import { requireRole } from '@/server/auth/guards';
import { addLoanNote, loanNoteSchema } from '@/server/domain/loans';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole('STAFF', 'ADMIN');
    const { id } = await params;
    const body = await parseJson(request, loanNoteSchema);
    return NextResponse.json(await addLoanNote(id, user, body.note));
  } catch (error) {
    return handleApiError(error);
  }
}
