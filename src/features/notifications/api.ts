import { api } from '@/src/features/api';
import type { NotificationDTO } from '@/src/lib/types';

export interface NotificationFilters {
  page?: number;
  pageSize?: number;
}

function queryString(params: Record<string, unknown>) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  });
  const result = search.toString();
  return result ? `?${result}` : '';
}

export const notificationsApi = api.injectEndpoints({
  endpoints: (builder) => ({
    getNotifications: builder.query<NotificationDTO[] | { items: NotificationDTO[] }, NotificationFilters>({
      query: (params) => `/notifications${queryString(params as Record<string, unknown>)}`,
      providesTags: ['Notification']
    }),
    markNotificationRead: builder.mutation<{ updated: boolean }, string>({
      query: (id) => ({ url: `/notifications/${id}/read`, method: 'PATCH' }),
      invalidatesTags: ['Notification']
    })
  })
});

export const { useGetNotificationsQuery, useMarkNotificationReadMutation } = notificationsApi;
