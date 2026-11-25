import type { Prisma } from '@prisma/client';

export async function createNotification(
  tx: Prisma.TransactionClient,
  userId: string,
  type: string,
  title: string,
  body: string,
  related?: { transactionId?: string; loanId?: string }
) {
  await tx.notification.create({
    data: {
      userId,
      type,
      title,
      body,
      relatedTransactionId: related?.transactionId ?? null,
      relatedLoanId: related?.loanId ?? null
    }
  });
}
