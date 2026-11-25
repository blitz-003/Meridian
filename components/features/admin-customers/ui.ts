'use client';

import { createElement, type ComponentType, type ReactNode } from 'react';
import { Card as CardBase } from '@/components/ui/Card';
import { StatCard as StatCardBase } from '@/components/ui/Card';
import { StatusBadge as StatusBadgeBase } from '@/components/ui/StatusBadge';
import { Modal as ModalBase } from '@/components/ui/Modal';
import { Drawer as DrawerBase } from '@/components/ui/Drawer';
import { Dropdown as DropdownBase } from '@/components/ui/Dropdown';
import { Skeleton as SkeletonBase, SkeletonBlock as SkeletonBlockBase } from '@/components/ui/Skeleton';
import { EmptyState as EmptyStateBase } from '@/components/ui/EmptyState';
import { ErrorBanner as ErrorBannerBase } from '@/components/ui/ErrorBanner';
import { ProgressBar as ProgressBarBase } from '@/components/ui/ProgressBar';
import { SegmentedBar as SegmentedBarBase } from '@/components/ui/SegmentedBar';
import { MiniBarChart as MiniBarChartBase } from '@/components/ui/MiniBarChart';
import { PageHeader as PageHeaderBase } from '@/components/ui/PageHeader';
import { Field as FieldBase } from '@/components/ui/Field';

type CardProps = { className?: string; children?: ReactNode; id?: string };
type BadgeProps = { status?: string; tone?: string; label?: string; children?: ReactNode; className?: string };
type DropdownOption = { value: string; label: string };
type FieldProps = { label: string; children: ReactNode; error?: string; hint?: string; className?: string };

export const Card = CardBase as ComponentType<CardProps>;

export function StatCard({
  label,
  value,
  caption = '',
  onClick,

  href
}: {
  label: string;
  value: ReactNode;
  caption?: string;
  className?: string;
  onClick?: () => void;
  href?: string;
}) {
  return createElement(StatCardBase as ComponentType<{ label: string; value: ReactNode; caption: string; href?: string; onClick?: () => void }>, {
    label,
    value,
    caption,
    href,
    onClick
  });
}

export function StatusBadge({ status, tone, label, children }: BadgeProps) {
  const key = status ?? tone ?? label ?? (typeof children === 'string' ? children : '');
  return createElement(StatusBadgeBase as ComponentType<{ status: string }>, { status: key });
}

export function Modal({
  open,
  onClose,
  title,
  children,
  footer
}: {

  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  className?: string;
  width?: number | string;
}) {
  return createElement(
    ModalBase as ComponentType<{ open: boolean; onClose: () => void; title: string; children?: ReactNode; footer?: ReactNode; wide?: boolean }>,
    {
      open,
      onClose,
      title: typeof title === 'string' ? title : 'Details',
      footer
    },
    children ?? null
  );

}

export function Drawer({
  open,
  onClose,
  title,
  children
}: {

  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return createElement(
    DrawerBase as ComponentType<{ open: boolean; onClose: () => void; title: string; children?: ReactNode }>,
    {
      open,
      onClose,
      title: typeof title === 'string' ? title : 'Details'
    },
    children ?? null
  );

}

export const Dropdown = DropdownBase as ComponentType<{
  value?: string;
  onChange: (value: string) => void;
  options: DropdownOption[];
  placeholder?: string;
  label?: string;
  ariaLabel?: string;
  className?: string;
}>;

export const Skeleton = SkeletonBase as ComponentType<{ className?: string }>;

export function SkeletonBlock({
  className,
  lines
}: {
  className?: string;
  width?: number | string;
  height?: number | string;
  lines?: number;
}) {
  if (className) {
    return createElement(SkeletonBase as ComponentType<{ className?: string }>, { className });
  }
  return createElement(SkeletonBlockBase as ComponentType<{ lines?: number }>, { lines });
}

export function EmptyState({
  title,
  message,
  description,
  action,
  children
}: {
  title?: string;
  description?: string;
  message?: string;
  action?: ReactNode;
  children?: ReactNode;
}) {
  return createElement(EmptyStateBase as ComponentType<{ message: string; action?: ReactNode }>, {
    message: message ?? title ?? description ?? '',
    action: action ?? children ?? undefined
  });
}

export const ErrorBanner = ErrorBannerBase as ComponentType<{
  title?: string;
  message?: string;
  onRetry?: () => void;
  children?: ReactNode;
}>;

export const ProgressBar = ProgressBarBase as ComponentType<{
  value: number;
  color?: string;
  label?: string;
  className?: string;
}>;

export function SegmentedBar({
  items
}: {

  items: Array<{ label: string; value: number; color?: string }>;
  className?: string;
}) {
  const palette = ['#1c69d4', '#6aa5ee', '#b9d3f4', '#dfe7f2'];
  return createElement(SegmentedBarBase as ComponentType<{ items: Array<{ label: string; value: number; color: string }> }>, {
    items: items.map((item, index) => ({ label: item.label, value: item.value, color: item.color ?? palette[index % palette.length] }))
  });
}

export function MiniBarChart({
  data,
  height
}: {

  data: Array<{ label: string; value: number; color?: string }>;
  height?: number;
  formatValue?: (value: number) => string;
  className?: string;
}) {
  return createElement(MiniBarChartBase as ComponentType<{ data: Array<{ label: string; value: number; highlightLast?: boolean }>; height?: number }>, {
    data: data.map((item, index) => ({
      label: item.label,
      value: item.value,
      highlightLast: index === data.length - 1
    })),
    height
  });
}

export function PageHeader({
  title,
  description,
  action,
  control
}: {

  title: string;
  description?: string;
  action?: ReactNode;
  control?: ReactNode;
  className?: string;
}) {
  return createElement(PageHeaderBase as ComponentType<{ title: string; description: string; control?: ReactNode }>, {
    title,
    description: description ?? '',
    control: control ?? action
  });
}

export const Field = FieldBase as ComponentType<FieldProps>;

