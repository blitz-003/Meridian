import { api } from '@/src/features/api';
import type { TwoFactorChallengeRequestDTO, TwoFactorChallengeResponseDTO } from '@/src/lib/types';

export const twoFactorApi = api.injectEndpoints({
  endpoints: (builder) => ({
    requestTwoFactorChallenge: builder.mutation<TwoFactorChallengeResponseDTO, TwoFactorChallengeRequestDTO>({
      query: (body) => ({ url: '/two-factor/challenge', method: 'POST', body })
    }),
    verifyTwoFactorChallenge: builder.mutation<{ verified: boolean }, {
      challengeId: string;
      code: string;
      action: string;
      payload?: unknown;
    }>({
      query: (body) => ({ url: '/two-factor/verify', method: 'POST', body })
    })
  })
});

export const { useRequestTwoFactorChallengeMutation, useVerifyTwoFactorChallengeMutation } = twoFactorApi;
