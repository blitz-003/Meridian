import { NextResponse } from 'next/server';
import { handleApiError } from '@/server/api/errors';
import { requireRole } from '@/server/auth/guards';
import { getCustomerDashboard } from '@/server/domain/analytics';

export async function GET(request: Request) {
  try {
    const user = await requireRole('CUSTOMER');
    const { searchParams } = new URL(request.url);
    const accountId = searchParams.get('accountId') ?? undefined;
    return NextResponse.json(await getCustomerDashboard(user, accountId));
  } catch (error) {
    return handleApiError(error);
  }
}
