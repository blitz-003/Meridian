import { NextResponse } from 'next/server';
import { handleApiError } from '@/server/api/errors';
import { requireRole } from '@/server/auth/guards';
import { prisma } from '@/server/data/prisma';

export async function GET() {
  try {
    await requireRole('ADMIN');
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const [pendingLoans, pendingRequests, flagged, approvedThisMonth] = await Promise.all([
      prisma.loan.count({ where: { status: { in: ['PENDING', 'UNDER_REVIEW'] } } }),
      prisma.moneyRequest.count({ where: { status: 'PENDING' } }),
      prisma.flag.count({ where: { status: 'OPEN' } }),
      prisma.loan.count({
        where: {
          status: { in: ['APPROVED', 'ACTIVE', 'COMPLETED'] },
          decidedAt: { gte: monthStart }
        }
      })
    ]);
    return NextResponse.json({ pendingLoans, pendingRequests, flagged, approvedThisMonth });
  } catch (error) {
    return handleApiError(error);
  }
}
