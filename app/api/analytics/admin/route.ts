import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError } from '@/server/api/errors';
import { requireRole } from '@/server/auth/guards';
import { getAdminAnalytics } from '@/server/domain/analytics';

const querySchema = z.object({ period: z.enum(['6m', '12m', 'ytd']).default('6m') });

export async function GET(request: Request) {
  try {
    await requireRole('ADMIN');
    const { searchParams } = new URL(request.url);
    const query = querySchema.parse(Object.fromEntries(searchParams.entries()));
    return NextResponse.json(await getAdminAnalytics(query.period));
  } catch (error) {
    return handleApiError(error);
  }
}
