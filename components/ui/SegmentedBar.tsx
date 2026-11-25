import { cn } from '@/src/lib/utils';

interface SegmentedBarProps {
  items?: Array<{ label?: string; value: number; color?: string }>;
  segments?: Array<{ label?: string; value: number; color?: string }>;
  className?: string;
}

const defaultColors = ['var(--blue)', 'var(--blue-l)', '#b9d5f5', '#dbe2ea'];

export function SegmentedBar({ items, segments, className }: SegmentedBarProps) {
  const entries = items ?? segments ?? [];
  const total = entries.reduce((sum, item) => sum + Math.max(0, item.value), 0);

  return (
    <div
      className={cn('flex h-3.5 w-full gap-[3px]', className)}
      role="img"
      aria-label={entries.map((item, index) => item.label ?? `Segment ${index + 1}`).join(', ')}
    >
      {entries.map((item, index) => (
        <div
          key={`${item.label ?? index}-${index}`}
          title={`${item.label ?? `Segment ${index + 1}`}: ${total ? Math.round((item.value / total) * 100) : 0}%`}
          className="h-full min-w-[3px] rounded-full transition-[width] duration-700 ease-brand"
          style={{
            width: `${total ? (Math.max(0, item.value) / total) * 100 : 0}%`,
            backgroundColor: item.color ?? defaultColors[index % defaultColors.length]
          }}
        />
      ))}
    </div>
  );
}

export default SegmentedBar;
