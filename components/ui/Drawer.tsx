'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/src/lib/utils';

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  className?: string;
}

export function Drawer({ open, onClose, title, children, footer, className }: DrawerProps) {
  const [mounted, setMounted] = useState(false);
  const titleText = typeof title === 'string' ? title : 'Details';

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open || !mounted) return null;

  return createPortal(
    <>
      <div
        className="drawer-backdrop"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      />
      <aside className={cn('drawer', className)} role="dialog" aria-modal="true" aria-label={titleText}>
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-[22px] font-bold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="btn btn-ghost btn-sm shrink-0"
            aria-label="Close"
          >
            Close
          </button>
        </div>
        <div className="mt-6">{children}</div>
        {footer ? <div className="mt-6 flex flex-wrap gap-2">{footer}</div> : null}
      </aside>
    </>,
    document.body
  );
}

export default Drawer;
