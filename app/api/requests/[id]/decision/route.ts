import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError, parseJson } from '@/server/api/errors';
import { requireRole } from '@/server/auth/guards';
import { decideRequest } from '@/server/domain/requests';

const schema = z.object({ decision: z.enum(['APPROVE', 'REJECT']), reason: z.string().nullable().optional() });

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireRole('STAFF', 'ADMIN');
    const { id } = await params;
    const body = await parseJson(request, schema);
    const result = await decideRequest(user, id, body.decision, body.reason);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
