import { NextResponse } from 'next/server';
import { z } from 'zod';
import { handleApiError, parseJson } from '@/server/api/errors';
import { requireUser } from '@/server/auth/guards';
import { createChallenge, requiresTwoFactor } from '@/server/domain/twoFactor';
import type { TwoFactorChallengeResponseDTO } from '@/src/lib/types';

const schema = z.object({
  action: z.string().min(1),
  payload: z.unknown().optional()
});

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const { action, payload } = await parseJson(request, schema);
    if (!(await requiresTwoFactor(user, action, payload))) {
      return NextResponse.json({ required: false } satisfies TwoFactorChallengeResponseDTO);
    }
    const { challengeId, previewCodeOnlyWhenUnconfigured } = await createChallenge(user, action, payload);
    return NextResponse.json({
      required: true,
      challengeId,
      ...(previewCodeOnlyWhenUnconfigured ? { previewCode: previewCodeOnlyWhenUnconfigured } : {})
    } satisfies TwoFactorChallengeResponseDTO);
  } catch (error) {
    return handleApiError(error);
  }
}
