import type { Prisma } from '@prisma/client';

export interface NotificationOptions {
  eventKey?: string;
}

function isUniqueConstraint(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: string }).code === 'P2002';
}

export async function createNotification(
  tx: Prisma.TransactionClient,
  userId: string,
  type: string,
  title: string,
  body: string,
  related?: { transactionId?: string; loanId?: string },
  options?: NotificationOptions
) {
  const eventKey = options?.eventKey ?? null;
  const notifications = tx.notification as any;
  if (eventKey) {
    const existing = await notifications.findFirst({ where: { eventKey } });
    if (existing) return existing;
  }
  try {
    return await notifications.create({
      data: {
        userId,
        type,
        title,
        body,
        relatedTransactionId: related?.transactionId ?? null,
        relatedLoanId: related?.loanId ?? null,
        eventKey
      }
    });
  } catch (error) {
    if (eventKey && isUniqueConstraint(error)) {
      const existing = await notifications.findFirst({ where: { eventKey } });
      if (existing) return existing;
    }
    throw error;
  }
}
