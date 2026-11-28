import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError, parseJson } from '@/server/api/errors';
import { requireUser } from '@/server/auth/guards';
import { verifyChallenge } from '@/server/domain/twoFactor';

const schema = z.object({
  challengeId: z.string().min(1),
  code: z.string().regex(/^\d{6}$/),
  action: z.string().min(1),
  payload: z.unknown().optional()
});

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const { challengeId, code, action, payload } = await parseJson(request, schema);
    await verifyChallenge(user.id, challengeId, code, action, payload);
    return NextResponse.json({ verified: true });
  } catch (error) {
    return handleApiError(error);
  }
}
