import { NextResponse } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { prisma } from '@/server/data/prisma';
import { apiError, handleApiError, parseJson } from '@/server/api/errors';
import { requireUser } from '@/server/auth/guards';
import { requireStepUp, twoFactorSchema } from '@/server/domain/twoFactor';

const schema = z.object({
  currentPin: z.string().min(4).max(8),
  newPin: z.string().min(4).max(8),
  twoFactor: twoFactorSchema.optional()
});

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const { twoFactor, currentPin, newPin } = await parseJson(request, schema);
    await requireStepUp(user, 'PIN_CHANGE', {}, twoFactor);
    const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
    if (!dbUser) throw apiError(404, 'NOT_FOUND', 'User not found.');
    const ok = await bcrypt.compare(currentPin, dbUser.pinHash);
    if (!ok) throw apiError(422, 'INVALID_PIN', 'The PIN you entered is incorrect.');
    const pinHash = await bcrypt.hash(newPin, 10);
    await prisma.user.update({ where: { id: user.id }, data: { pinHash, mustChangePin: false } });
    return NextResponse.json({ changed: true });
  } catch (error) {
    return handleApiError(error);
  }
}
