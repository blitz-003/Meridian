'use client';

import { useState, type ReactNode } from 'react';
import type { CustomerDTO } from '@/src/lib/types';
import { Modal, StatusBadge } from './ui';

export function initials(name: string) {
  return name
    .split(' ')
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function customerStatus(customer: CustomerDTO) {
  if (customer.verificationStatus !== 'VERIFIED') return 'UNDER_REVIEW';
  return customer.status;
}

export function customerStatusLabel(customer: CustomerDTO) {
  const status = customerStatus(customer);
  if (status === 'UNDER_REVIEW') return 'Under review';
  if (status === 'ACTIVE') return 'Active';
  if (status === 'BLOCKED') return 'Blocked';
  return 'Inactive';
}

export function statusTone(status: string) {
  const value = status.toUpperCase();
  if (value === 'ACTIVE' || value === 'VERIFIED') return 'success';
  if (value === 'UNDER_REVIEW' || value === 'PENDING') return 'pending';
  if (value === 'BLOCKED') return 'danger';
  return 'neutral';
}

export function StatusPill({ status, label }: { status: string; label?: string }) {
  return (
    <StatusBadge status={status} tone={statusTone(status)} label={label}>
      {label}
    </StatusBadge>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  tone = 'primary',
  busy = false,
  onConfirm,
  onClose
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  tone?: 'primary' | 'danger';
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="mt-3 text-sm muted">{description}</p>
      <div className="mt-6 flex justify-end gap-3">
        <button className="btn btn-ghost" type="button" onClick={onClose}>Cancel</button>
        <button
          className={`btn ${tone === 'danger' ? 'btn-danger' : 'btn-primary'}`}
          type="button"
          disabled={busy}
          onClick={onConfirm}
        >
          {busy ? 'Working…' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function useLocalState<T>(initial: T) {
  const [value, setValue] = useState<T>(initial);
  return [value, setValue] as const;
}

export type DrawerTab = 'OVERVIEW' | 'ACCOUNTS' | 'TRANSACTIONS';

export function TabButton({
  active,
  children,
  onClick
}: {
  active: boolean;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${active ? 'bg-blue-tint text-blue-dark' : 'muted hover:bg-canvas'}`}
      type="button"
      onClick={onClick}
    >
      {children}
    </button>
  );
}
