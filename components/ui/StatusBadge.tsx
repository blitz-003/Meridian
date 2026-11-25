import type { ReactNode } from 'react';
import { cn } from '@/src/lib/utils';

interface StatusBadgeProps {
  status?: string;
  label?: ReactNode;
  children?: ReactNode;
  className?: string;
  tone?: string;
}

const tones: Record<string, string> = {
  COMPLETED: 'badge-success',
  PAID: 'badge-success',
  CLEARED: 'badge-success',
  VERIFIED: 'badge-success',
  ACTIVE: 'badge-success',
  APPROVED: 'badge-success',
  CLEAR: 'badge-success',
  PENDING: 'badge-pending',
  UNDER_REVIEW: 'badge-pending',
  NEEDS_VERIFICATION: 'badge-pending',
  PENDING_VERIFICATION: 'badge-pending',
  UPCOMING: 'badge-pending',
  FROZEN: 'badge-pending',
  FAILED: 'badge-danger',
  REJECTED: 'badge-danger',
  BLOCKED: 'badge-danger',
  FLAGGED: 'badge-danger',
  OVERDUE: 'badge-danger',
  DECLINED: 'badge-danger',
  REVERSED: 'badge-neutral',
  INACTIVE: 'badge-neutral',
  SCHEDULED: 'badge-neutral',
  OPEN: 'badge-info'
};

const labels: Record<string, string> = {
  UNDER_REVIEW: 'Under review',
  NEEDS_VERIFICATION: 'Needs verification',
  PENDING_VERIFICATION: 'Needs verification',
  FUND_TRANSFER: 'Fund transfer',
  LOAN_DISBURSEMENT: 'Loan disbursement',
  LOAN_REPAYMENT: 'Loan repayment',
  AUTOMATIC: 'Automatic rule',
  STAFF: 'Staff'
};

export function StatusBadge({ status, label, children, className, tone }: StatusBadgeProps) {
  const key = String(status ?? '')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_');
  const fallbackLabel =
    labels[key] ??
    key
      .split('_')
      .filter(Boolean)
      .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
      .join(' ');

  return (
    <span
      className={cn(
        'badge whitespace-nowrap',
        tone ? `badge-${tone}` : (tones[key] ?? 'badge-neutral'),
        className
      )}
    >
      {label ?? children ?? fallbackLabel}
    </span>
  );
}

export default StatusBadge;
