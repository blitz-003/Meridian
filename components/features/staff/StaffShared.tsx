'use client';

import { useState, type ReactNode } from 'react';
import { Dropdown, Field, Modal, SkeletonBlock, StatusBadge } from './ui';
import { useDebouncedValue } from './navigation';

export { useDebouncedValue };

export function statusTone(status: string) {
  const value = status.toUpperCase();
  if (['COMPLETED', 'ACTIVE', 'VERIFIED', 'APPROVED', 'PAID'].includes(value)) return 'success';
  if (['PENDING', 'UNDER_REVIEW', 'NEEDS_VERIFICATION', 'UPCOMING'].includes(value)) return 'pending';
  if (['FAILED', 'REJECTED', 'BLOCKED', 'FLAGGED', 'OVERDUE'].includes(value)) return 'danger';
  return 'neutral';
}

export function StatusPill({ status, label }: { status: string; label?: string }) {
  return (
    <StatusBadge status={status} tone={statusTone(status)} label={label}>
      {label}
    </StatusBadge>
  );
}

export function InfoRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="info-row">
      <span className="info-label">{label}</span>
      <span className="info-value">{value}</span>
    </div>
  );
}

export function LoadingRows({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3 p-6">
      {Array.from({ length: rows }).map((_, index) => (
        <SkeletonBlock key={index} className="h-12 w-full" />
      ))}
    </div>
  );
}

export function Pagination({
  page,
  totalPages,
  total,
  pageSize,
  onChange
}: {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  onChange: (page: number) => void;
}) {
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  return (
    <div className="flex flex-col gap-3 border-t border-line px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-[13px] muted">
        Showing {start}–{end} of {total.toLocaleString()}
      </p>
      <div className="flex items-center gap-2">
        <button className="btn btn-ghost btn-sm" type="button" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          Previous
        </button>
        <button
          className="btn btn-ghost btn-sm"
          type="button"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  tone = 'primary',
  busy = false,
  disabled = false,
  children,
  onConfirm,
  onClose
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  tone?: 'primary' | 'danger';
  busy?: boolean;
  disabled?: boolean;
  children?: ReactNode;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="mt-3 text-sm muted">{description}</p>
      {children}
      <div className="mt-6 flex justify-end gap-3">
        <button className="btn btn-ghost" type="button" onClick={onClose}>
          Cancel
        </button>
        <button
          className={`btn ${tone === 'danger' ? 'btn-danger' : 'btn-primary'}`}
          type="button"
          disabled={busy || disabled}
          onClick={onConfirm}
        >
          {busy ? 'Working…' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

const FLAG_REASONS = [
  { value: 'LARGE_TRANSACTION', label: 'Unusually large amount' },
  { value: 'RAPID_TRANSFERS', label: 'Repeated payments' },
  { value: 'NEW_RECIPIENT', label: 'Unfamiliar recipient' },
  { value: 'OTHER', label: 'Other' }
];

export function FlagDialog({
  open,
  title = 'Flag for admin',
  description = 'The admin will see this item in the approvals queue.',
  busy = false,
  onClose,
  onConfirm
}: {
  open: boolean;
  title?: string;
  description?: string;
  busy?: boolean;
  onClose: () => void;
  onConfirm: (reason: string, note: string) => void;
}) {
  const [reason, setReason] = useState('LARGE_TRANSACTION');
  const [note, setNote] = useState('');
  const invalid = reason === 'OTHER' && note.trim().length === 0;

  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="mt-3 text-sm muted">{description}</p>
      <div className="mt-5 space-y-4">
        <Field label="Reason">
          <Dropdown value={reason} onChange={setReason} options={FLAG_REASONS} ariaLabel="Reason" />
        </Field>
        <Field label="Note" error={invalid ? 'Add a note when the reason is Other.' : undefined}>
          <textarea className="input min-h-[100px] resize-y" value={note} onChange={(event) => setNote(event.target.value)} />
        </Field>
      </div>
      <div className="mt-6 flex justify-end gap-3">
        <button className="btn btn-ghost" type="button" onClick={onClose}>
          Cancel
        </button>
        <button className="btn btn-primary" type="button" disabled={busy || invalid} onClick={() => onConfirm(reason, note)}>
          {busy ? 'Flagging…' : 'Flag transaction'}
        </button>
      </div>
    </Modal>
  );
}

