import type { ReactNode } from 'react';

interface EmptyStateProps {
  message?: string;
  title?: string;
  description?: string;
  text?: string;
  children?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ message, title, description, text, children, action }: EmptyStateProps) {
  const textToShow = message ?? text ?? description ?? '';

  return (
    <div className="flex min-h-[180px] flex-col items-center justify-center gap-4 px-4 py-10 text-center">
      {title ? <p className="text-[15px] font-semibold text-ink">{title}</p> : null}
      {textToShow ? <p className="text-sm text-muted">{textToShow}</p> : null}
      {children}
      {action}
    </div>
  );
}

export default EmptyState;
