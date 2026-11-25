import { NextResponse } from 'next/server';
import { handleApiError } from '@/server/api/errors';
import { requireRole } from '@/server/auth/guards';
import { approvalQuerySchema, listApprovalLoans, listApprovalRequests, listFlagged } from '@/server/domain/approvals';

export async function GET(request: Request, { params }: { params: Promise<{ tab: string }> }) {
  try {
    const user = await requireRole('ADMIN');
    const { tab } = await params;
    const { searchParams } = new URL(request.url);
    const query = approvalQuerySchema.parse(Object.fromEntries(searchParams.entries()));
    if (tab === 'loans') return NextResponse.json(await listApprovalLoans(user, query));
    if (tab === 'requests') return NextResponse.json(await listApprovalRequests(query));
    if (tab === 'flagged') return NextResponse.json(await listFlagged(query));
    return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'Unknown approvals tab.' } }, { status: 404 });
  } catch (error) {
    return handleApiError(error);
  }
}
