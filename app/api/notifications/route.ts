import { NextResponse } from 'next/server';
import { handleApiError } from '@/server/api/errors';
import { requireUser } from '@/server/auth/guards';
import { prisma } from '@/server/data/prisma';
import type { NotificationDTO } from '@/src/lib/types';

export async function GET() {
  try {
    const user = await requireUser();
    const items = await prisma.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'desc' } });
    const dto: NotificationDTO[] = items.map((n: any) => ({
      id: String(n.id),
      type: String(n.type),
      title: String(n.title),
      body: String(n.body ?? ''),
      createdAt: (n.createdAt instanceof Date ? n.createdAt.toISOString() : new Date(n.createdAt).toISOString()),
      readAt: n.readAt ? (n.readAt instanceof Date ? n.readAt.toISOString() : new Date(n.readAt).toISOString()) : null,
      eventKey: n.eventKey ?? null
    }));
    return NextResponse.json({ items: dto });
  } catch (error) {
    return handleApiError(error);
  }
}
