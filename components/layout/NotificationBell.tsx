'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useAppDispatch } from '@/src/app/hooks';
import { useGetNotificationsQuery, useMarkNotificationReadMutation } from '@/src/features/notifications/api';
import { showToast } from '@/src/features/ui/uiSlice';
import { formatDate } from '@/src/lib/dates';
import { cn } from '@/src/lib/utils';
import type { NotificationDTO } from '@/src/lib/types';

function extractNotifications(data: NotificationDTO[] | { items: NotificationDTO[] } | undefined) {
  if (!data) return [];
  return Array.isArray(data) ? data : data.items;
}

export function NotificationBell() {
  const dispatch = useAppDispatch();
  const { data, isLoading } = useGetNotificationsQuery({ pageSize: 20 });
  const [markRead, { isLoading: marking }] = useMarkNotificationReadMutation();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const notifications = useMemo(() => extractNotifications(data), [data]);
  const unread = notifications.filter((item) => !item.readAt);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const handleMarkRead = async (notification: NotificationDTO) => {
    if (notification.readAt) return;
    try {
      await markRead(notification.id).unwrap();
    } catch {
      dispatch(showToast('Could not mark notification as read.', 'error'));
    }
  };

  const handleMarkAll = async () => {
    for (const notification of unread) await handleMarkRead(notification);
  };

  return (
    <div className="relative shrink-0" ref={containerRef}>
      <button
        type="button"
        aria-label={unread.length ? `Notifications, ${unread.length} unread` : 'Notifications'}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="relative flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink transition-colors hover:bg-blue-t"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Z" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M10 21h4" strokeLinecap="round" />
        </svg>
        {unread.length ? (
          <span className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-blue px-1 text-[11px] font-bold text-white">
            {unread.length > 9 ? '9+' : unread.length}
          </span>
        ) : null}
      </button>
      {open ? (
        <div className="absolute right-0 top-12 z-50 w-[min(92vw,380px)] surface p-0 shadow-overlay">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <div>
              <p className="text-base font-bold">Notifications</p>
              <p className="mt-0.5 text-[13px] muted">{unread.length ? `${unread.length} unread` : 'All caught up'}</p>
            </div>
            {unread.length ? (
              <button className="btn btn-ghost btn-sm" type="button" disabled={marking} onClick={handleMarkAll}>
                Mark all read
              </button>
            ) : null}
          </div>
          <div className="max-h-[420px] overflow-y-auto">
            {isLoading ? (
              <div className="space-y-3 px-5 py-4">
                <div className="skeleton h-16 w-full" />
                <div className="skeleton h-16 w-full" />
                <div className="skeleton h-16 w-full" />
              </div>
            ) : notifications.length ? (
              notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={cn('border-b border-line px-5 py-4 last:border-0', !notification.readAt && 'bg-blue-t')}
                >
                  <div className="flex items-start gap-3">
                    <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', notification.readAt ? 'bg-line-strong' : 'bg-blue')} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">{notification.title}</p>
                      <p className="mt-1 text-[13px] leading-5 text-ink-soft">{notification.body}</p>
                      <p className="mt-2 text-[12px] muted">{formatDate(notification.createdAt, 'dd MMM yyyy HH:mm')}</p>
                    </div>
                    {!notification.readAt ? (
                      <button
                        type="button"
                        className="text-[12px] font-semibold text-blue-d hover:underline"
                        disabled={marking}
                        onClick={() => handleMarkRead(notification)}
                      >
                        Mark read
                      </button>
                    ) : null}
                  </div>
                </div>
              ))
            ) : (
              <p className="px-5 py-8 text-center text-sm muted">No notifications yet.</p>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
