import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError, parseJson } from '@/server/api/errors';
import { requireRole } from '@/server/auth/guards';
import { createStaffFlag } from '@/server/domain/fraud';

const schema = z.object({
  transactionId: z.string().min(1),
  reason: z.enum(['LARGE_TRANSACTION', 'RAPID_TRANSFERS', 'NEW_RECIPIENT', 'FAILED_PIN', 'OTHER']),
  note: z.string().min(1).max(1000)
});

export async function POST(request: Request) {
  try {
    const actor = await requireRole('STAFF', 'ADMIN');
    const body = await parseJson(request, schema);
    return NextResponse.json(await createStaffFlag({ ...body, actor }), { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
