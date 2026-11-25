'use client';

import type { ReactNode } from 'react';
import { DashboardShell, type ShellLink, type ShellPageLink } from '@/components/layout/DashboardShell';
import { Card } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { Drawer } from '@/components/ui/Drawer';
import { Dropdown } from '@/components/ui/Dropdown';
import { Skeleton, SkeletonBlock } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SegmentedBar } from '@/components/ui/SegmentedBar';
import { MiniBarChart } from '@/components/ui/MiniBarChart';
import { PageHeader } from '@/components/ui/PageHeader';
import { Field } from '@/components/ui/Field';

export type { DropdownOption } from '@/components/ui/Dropdown';
export type CustomerLink = ShellLink;
export type CustomerPageLink = ShellPageLink;

export function CustomerShell(props: {
  links: CustomerLink[];
  current: string;
  pageLinks?: CustomerPageLink[];
  action?: ReactNode;
  children: ReactNode;
}) {
  return <DashboardShell {...props} />;
}

export { Card, StatCard, StatusBadge, Modal, Drawer };

export const CustomerDropdown = Dropdown;
export const SkeletonLine = Skeleton;

export function SkeletonPanel({ lines = 4, className = '' }: { lines?: number; className?: string }) {
  return (
    <div className={className}>
      <SkeletonBlock lines={lines} />
    </div>
  );
}

export function EmptyMessage({ message, action }: { message: string; action?: ReactNode }) {
  return <EmptyState message={message} action={action} />;
}

export function ErrorMessage({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return <ErrorBanner message={message} onRetry={onRetry} />;
}

export function ProgressMeter({ value, className = '' }: { value: number; className?: string }) {
  return <ProgressBar value={value} className={className} />;
}

export function SegmentedMeter({ segments }: { segments: Array<{ label: string; value: number; color: string }> }) {
  return <SegmentedBar items={segments} />;
}

export function ChartPreview({
  data,
  height = 180
}: {
  data: Array<{ label: string; value: number; highlightLast?: boolean }>;
  height?: number;
}) {
  return <MiniBarChart data={data} height={height} />;
}

export function CustomerPageHeader({
  title,
  description,
  control
}: {
  title: string;
  description: string;
  control?: ReactNode;
}) {
  return <PageHeader title={title} description={description} control={control} />;
}

export function FormField({
  label,
  error,
  hint,
  children
}: {
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return <Field label={label} error={error} hint={hint}>{children}</Field>;
}

export function PageSection({
  id,
  title,
  caption,
  action,
  children,
  className = ''
}: {
  id?: string;
  title: string;
  caption?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card id={id} className={`p-6 ${className}`}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-bold">{title}</h2>
          {caption ? <p className="mt-1 text-[13px] text-ink-muted">{caption}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </Card>
  );
}

export function InfoLine({
  label,
  value,
  valueClassName = ''
}: {
  label: string;
  value: ReactNode;
  valueClassName?: string;
}) {
  return (
    <div className="info-row">
      <span className="info-label">{label}</span>
      <span className={`info-value ${valueClassName}`}>{value}</span>
    </div>
  );
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="field-error">{message}</p>;
}

export function TogglePair<T extends string>({
  value,
  options,
  onChange
}: {
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
}) {
  return (
    <div className="inline-flex w-full gap-1 rounded-full border border-line bg-canvas p-1 sm:w-auto">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={`flex-1 rounded-full px-5 py-2 text-sm font-semibold transition-all duration-200 ease-brand sm:flex-none ${
            value === option.value ? 'bg-white text-blue-dark shadow-sm' : 'text-ink-muted hover:bg-white/60'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function StatGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">{children}</div>;
}

export function DarkCard({
  label,
  value,
  caption,
  children
}: {
  label: string;
  value: string;
  caption?: string;
  children?: ReactNode;
}) {
  return (
    <div className="dark-card">
      <p className="text-[13px] text-muted-d">{label}</p>
      <p className="tabular mt-1.5 text-[34px] font-bold leading-tight text-white sm:text-[40px]">{value}</p>
      {caption ? <p className="mt-1 text-[13px] text-muted-d">{caption}</p> : null}
      {children}
    </div>
  );
}

export function StatusText({ status }: { status: string }) {
  return <StatusBadge status={status} />;
}
