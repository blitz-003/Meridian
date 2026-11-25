import type { ReactNode } from 'react';
import { cn } from '@/src/lib/utils';

interface PageHeaderProps {
  title: string;
  description?: string;
  control?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function PageHeader({ title, description, control, action, className }: PageHeaderProps) {
  const content = control ?? action;

  return (
    <div className={cn('mb-8 flex flex-wrap items-start justify-between gap-4', className)}>
      <div>
        <h1 className="text-[32px] font-bold leading-[1.12] tracking-tight">{title}</h1>
        {description ? <p className="mt-1.5 text-[17px] text-muted">{description}</p> : null}
      </div>
      {content ? <div className="shrink-0">{content}</div> : null}
    </div>
  );
}

export default PageHeader;
