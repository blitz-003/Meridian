import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError, parseJson } from '@/server/api/errors';
import { requireRole, requireUser } from '@/server/auth/guards';
import { createRequest, listRequests } from '@/server/domain/requests';

const createSchema = z.object({
  type: z.enum(['DEPOSIT', 'WITHDRAWAL']),
  accountId: z.string().min(1),
  amountCents: z.number().int().positive(),
  requestDate: z.string().min(1),
  description: z.string().nullable().optional()
});

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(request.url);
    const result = await listRequests(user, Object.fromEntries(searchParams.entries()));
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireRole('CUSTOMER');
    const body = await parseJson(request, createSchema);
    const result = await createRequest(user, body);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
