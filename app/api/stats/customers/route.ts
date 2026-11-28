import { NextResponse } from 'next/server';
import { handleApiError } from '@/server/api/errors';
import { requireRole } from '@/server/auth/guards';
import { prisma } from '@/server/data/prisma';

export async function GET() {
  try {
    await requireRole('ADMIN');
    const customerWhere = { role: 'CUSTOMER' as const };
    const [total, underReview, active, blocked] = await Promise.all([
      prisma.user.count({ where: customerWhere }),
      prisma.user.count({ where: { ...customerWhere, verificationStatus: 'PENDING' } }),
      prisma.user.count({ where: { ...customerWhere, status: 'ACTIVE' } }),
      prisma.user.count({ where: { ...customerWhere, status: 'BLOCKED' } })
    ]);
    return NextResponse.json({ total, underReview, active, blocked });
  } catch (error) {
    return handleApiError(error);
  }
}
