'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/src/lib/utils';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
  width?: number | string;
  className?: string;
}

export function Modal({ open, onClose, title, children, footer, wide, width, className }: ModalProps) {
  const [mounted, setMounted] = useState(false);
  const titleText = typeof title === 'string' ? title : 'Dialog';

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
    <div
      className="dialog-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titleText}
        className={cn('dialog relative max-h-[calc(100vh-32px)] overflow-y-auto', className)}
        style={{ maxWidth: width ?? (wide ? 720 : 440) }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-6 top-6 text-2xl leading-none text-muted transition-colors hover:text-ink"
        >
          ×
        </button>
        <h2 className="pr-8 text-[22px] font-bold">{title}</h2>
        <div className="mt-5">{children}</div>
        {footer ? <div className="mt-7 flex flex-wrap justify-end gap-2">{footer}</div> : null}
      </div>
    </div>,
    document.body
  );
}

export default Modal;
