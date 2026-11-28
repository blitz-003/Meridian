'use client';

import { useGetSettingsQuery, useUpdateSettingsMutation, type UpdateSettingsInput } from '@/src/features/settings/api';
import type { BankSettingsDTO } from '@/src/lib/types';

type QueryState<T> = {
  data?: T;
  isLoading?: boolean;
  isFetching?: boolean;
  isError?: boolean;
  error?: unknown;
  refetch?: () => unknown;
};

type MutationResult = { unwrap: () => Promise<unknown> };
type MutationState = { isLoading?: boolean; isError?: boolean; error?: unknown };

type SettingsResponse = BankSettingsDTO & {
  settings?: BankSettingsDTO;
  data?: unknown;
};

const useSettingsBase = useGetSettingsQuery as unknown as (arg?: unknown) => QueryState<SettingsResponse>;

export function unwrapSettings(data: unknown): BankSettingsDTO | null {
  if (!data || typeof data !== 'object') return null;
  const record = data as SettingsResponse;
  if (record.settings && typeof record.settings === 'object') return record.settings;
  if (record.data && record.data !== data) return unwrapSettings(record.data);
  return record as BankSettingsDTO;
}

export function useBankSettings() {
  const result = useSettingsBase({});
  return { ...result, settings: unwrapSettings(result.data) };
}

export function useUpdateBankSettings() {
  const [trigger, state] = useUpdateSettingsMutation() as unknown as [
    (payload: UpdateSettingsInput) => MutationResult,
    MutationState
  ];
  return { trigger, ...state };
}
