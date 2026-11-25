import type { ReactNode } from 'react';
import { cn } from '@/src/lib/utils';

interface FieldProps {
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}

export function Field({ label, error, hint, children, className }: FieldProps) {
  return (
    <div className={className}>
      <span className="mb-1.5 block text-[13px] font-semibold text-ink-soft">{label}</span>
      {children}
      {hint ? <span className="mt-1.5 block text-[13px] text-muted">{hint}</span> : null}
      {error ? <span className="field-error block">{error}</span> : null}
    </div>
  );
}

export default Field;
