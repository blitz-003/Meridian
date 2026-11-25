'use client';

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useAppDispatch, useAppSelector } from '@/src/app/hooks';
import { clearToast } from '@/src/features/ui/uiSlice';

export function ToastHost() {
  const toast = useAppSelector((state) => state.ui.toast);
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => dispatch(clearToast()), 2600);
    return () => window.clearTimeout(timer);
  }, [toast, dispatch]);

  if (typeof document === 'undefined' || !toast) return null;

  return createPortal(
    <div className="toast flex items-center gap-2" role="status" key={toast.id}>
      <span
        aria-hidden="true"
        className={`h-2 w-2 rounded-full ${
          toast.tone === 'error' ? 'bg-[#ffb4b4]' : toast.tone === 'info' ? 'bg-blue-light' : 'bg-[#7bd7a3]'
        }`}
      />
      {toast.message}
    </div>,
    document.body
  );
}

export default ToastHost;
