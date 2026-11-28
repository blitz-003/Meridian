import { api } from '@/src/features/api';
import type { BankSettingsDTO } from '@/src/lib/types';

export type UpdateSettingsInput = Partial<BankSettingsDTO> & {
  twoFactor?: { challengeId: string; code: string };
};

export const settingsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getSettings: builder.query<BankSettingsDTO, void>({
      query: () => '/settings',
      providesTags: ['Settings']
    }),
    updateSettings: builder.mutation<BankSettingsDTO, UpdateSettingsInput>({
      query: (body) => ({
        url: '/settings',
        method: 'PATCH',
        body
      }),
      invalidatesTags: ['Settings', 'Analytics']
    })
  })
});

export const { useGetSettingsQuery, useUpdateSettingsMutation } = settingsApi;
