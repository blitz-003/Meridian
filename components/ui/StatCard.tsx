import type { ReactNode } from 'react';
import Link from 'next/link';
import { cn } from '@/src/lib/utils';

interface StatCardProps {
  label: string;
  value: ReactNode;
  caption?: string;
  href?: string;
  onClick?: () => void;
  className?: string;
}

export function StatCard({ label, value, caption, href, onClick, className }: StatCardProps) {
  const inner = (
    <>
      <div className="stat-label">
        <span className="stat-dot" aria-hidden="true" />
        {label}
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-caption">{caption}</div>
    </>
  );

  if (href) {
    return (
      <Link href={href} className={cn('stat-card block transition-transform', className)}>
        {inner}
      </Link>
    );
  }

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cn('stat-card block w-full text-left', className)}>
        {inner}
      </button>
    );
  }

  return <div className={cn('stat-card', className)}>{inner}</div>;
}

export default StatCard;
