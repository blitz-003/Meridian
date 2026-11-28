import { NextResponse } from 'next/server';
import { handleApiError } from '@/server/api/errors';
import { requireUser } from '@/server/auth/guards';
import { prisma } from '@/server/data/prisma';

export async function PATCH(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const result = await prisma.notification.updateMany({
      where: { id, userId: user.id },
      data: { readAt: new Date() }
    });
    if (!result.count) return NextResponse.json({ error: { message: 'Notification not found.' } }, { status: 404 });
    return NextResponse.json({ updated: true });
  } catch (error) {
    return handleApiError(error);
  }
}
