import { cn } from '@/src/lib/utils';

interface ProgressBarProps {
  value?: number;
  className?: string;
  color?: string;
  label?: string;
}

export function ProgressBar({ value = 0, className, color, label }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));

  return (
    <div className={cn('w-full', className)}>
      {label ? <p className="mb-1.5 text-[13px] text-muted">{label}</p> : null}
      <div
        className="h-2.5 w-full overflow-hidden rounded-full bg-blue-t"
        role="progressbar"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full transition-[width] duration-700 ease-brand"
          style={{ width: `${clamped}%`, backgroundColor: color ?? 'var(--blue)' }}
        />
      </div>
    </div>
  );
}

export default ProgressBar;
