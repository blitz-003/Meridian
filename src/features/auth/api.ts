import { api } from '@/src/features/api';
import type { UserDTO } from '@/src/lib/types';

export interface VerifyPinInput {
  pin: string;
}

export interface ChangePinInput {
  currentPin: string;
  newPin: string;
}

export const authApi = api.injectEndpoints({
  endpoints: (builder) => ({
    me: builder.query<UserDTO, void>({
      query: () => '/auth/me',
      providesTags: ['Auth']
    }),
    verifyPin: builder.mutation<{ valid: boolean }, VerifyPinInput>({
      query: (body) => ({
        url: '/auth/pin/verify',
        method: 'POST',
        body
      }),
      invalidatesTags: [{ type: 'Auth', id: 'PIN' }]
    }),
    changePin: builder.mutation<{ changed: boolean }, ChangePinInput>({
      query: (body) => ({
        url: '/auth/pin/change',
        method: 'POST',
        body
      }),
      invalidatesTags: ['Auth']
    })
  })
});

export const { useMeQuery, useVerifyPinMutation, useChangePinMutation } = authApi;
