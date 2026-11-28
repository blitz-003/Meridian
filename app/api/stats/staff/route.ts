import { NextResponse } from 'next/server';
import { handleApiError } from '@/server/api/errors';
import { requireRole } from '@/server/auth/guards';
import { prisma } from '@/server/data/prisma';

export async function GET() {
  try {
    await requireRole('STAFF', 'ADMIN');
    const [pendingTransactions, flaggedTransactions, pendingLoans, unverifiedCustomers] = await Promise.all([
      prisma.transaction.count({ where: { status: 'PENDING' } }),
      prisma.flag.count({ where: { status: 'OPEN' } }),
      prisma.loan.count({ where: { status: { in: ['PENDING', 'UNDER_REVIEW'] } } }),
      prisma.user.count({ where: { role: 'CUSTOMER', verificationStatus: 'PENDING' } })
    ]);
    return NextResponse.json({ pendingTransactions, flaggedTransactions, pendingLoans, unverifiedCustomers });
  } catch (error) {
    return handleApiError(error);
  }
}
