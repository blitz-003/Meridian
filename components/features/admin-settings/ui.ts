'use client';

import type { ComponentType, ReactNode } from 'react';
import { Card as CardBase } from '@/components/ui/Card';
import { StatCard as StatCardBase } from '@/components/ui/Card';
import { StatusBadge as StatusBadgeBase } from '@/components/ui/StatusBadge';
import { Modal as ModalBase } from '@/components/ui/Modal';
import { Drawer as DrawerBase } from '@/components/ui/Drawer';
import { Dropdown as DropdownBase } from '@/components/ui/Dropdown';
import { Skeleton as SkeletonBase } from '@/components/ui/Skeleton';
import { SkeletonBlock as SkeletonBlockBase } from '@/components/ui/Skeleton';
import { EmptyState as EmptyStateBase } from '@/components/ui/EmptyState';
import { ErrorBanner as ErrorBannerBase } from '@/components/ui/ErrorBanner';
import { ProgressBar as ProgressBarBase } from '@/components/ui/ProgressBar';
import { SegmentedBar as SegmentedBarBase } from '@/components/ui/SegmentedBar';
import { MiniBarChart as MiniBarChartBase } from '@/components/ui/MiniBarChart';
import { PageHeader as PageHeaderBase } from '@/components/ui/PageHeader';
import { Field as FieldBase } from '@/components/ui/Field';

type CardProps = { className?: string; children?: ReactNode };

export const Card = CardBase as unknown as ComponentType<CardProps>;

export const StatCard = StatCardBase as unknown as ComponentType<{
  label: string;
  value: ReactNode;
  caption?: string;
  className?: string;
  onClick?: () => void;
  href?: string;
}>;

export const StatusBadge = StatusBadgeBase as unknown as ComponentType<{
  status?: string;
  tone?: string;
  label?: string;
  children?: ReactNode;
  className?: string;
}>;

export const Modal = ModalBase as unknown as ComponentType<{
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  className?: string;
  width?: number | string;
}>;

export const Drawer = DrawerBase as unknown as ComponentType<{
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children?: ReactNode;
  className?: string;
}>;

export type DropdownOption = { value: string; label: string };

export const Dropdown = DropdownBase as unknown as ComponentType<{
  value?: string;
  onChange: (value: string) => void;
  options: DropdownOption[];
  placeholder?: string;
  label?: string;
  ariaLabel?: string;
  className?: string;
}>;

export const Skeleton = SkeletonBase as unknown as ComponentType<{ className?: string }>;

export const SkeletonBlock = SkeletonBlockBase as unknown as ComponentType<{
  className?: string;
  width?: number | string;
  height?: number | string;
}>;

export const EmptyState = EmptyStateBase as unknown as ComponentType<{
  title?: string;
  description?: string;
  message?: string;
  action?: ReactNode;
  children?: ReactNode;
}>;

export const ErrorBanner = ErrorBannerBase as unknown as ComponentType<{
  title?: string;
  message?: string;
  onRetry?: () => void;
  children?: ReactNode;
}>;

export const ProgressBar = ProgressBarBase as unknown as ComponentType<{
  value: number;
  color?: string;
  label?: string;
  className?: string;
}>;

export const SegmentedBar = SegmentedBarBase as unknown as ComponentType<{
  items: Array<{ label: string; value: number; color?: string }>;
  className?: string;
}>;

export const MiniBarChart = MiniBarChartBase as unknown as ComponentType<{
  data: Array<{ label: string; value: number; color?: string }>;
  height?: number;
  formatValue?: (value: number) => string;
  className?: string;
}>;

export const PageHeader = PageHeaderBase as unknown as ComponentType<{
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}>;

export const Field = FieldBase as unknown as ComponentType<{
  label: string;
  children: ReactNode;
  error?: string;
  hint?: string;
  className?: string;
}>;
