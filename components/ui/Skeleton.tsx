import { cn } from '@/src/lib/utils';

interface SkeletonProps {
  className?: string;
  width?: number | string;
  height?: number | string;
}

interface SkeletonBlockProps extends SkeletonProps {
  lines?: number;
  count?: number;
}

function sizeStyle(width: number | string | undefined, height: number | string | undefined) {
  return {
    width: typeof width === 'number' ? `${width}px` : width,
    height: typeof height === 'number' ? `${height}px` : height
  };
}

export function Skeleton({ className, width, height }: SkeletonProps) {
  return <div className={cn('skeleton h-4 w-full', className)} style={sizeStyle(width, height)} aria-hidden="true" />;
}

export function SkeletonBlock({ lines = 3, count, className, width, height }: SkeletonBlockProps) {
  const total = Math.max(1, count ?? lines ?? 3);

  return (
    <div className={cn('space-y-3', className)} aria-hidden="true">
      {Array.from({ length: total }).map((_, index) => (
        <Skeleton
          key={index}
          width={width}
          height={height}
          className={index === total - 1 ? 'w-2/3' : 'w-full'}
        />
      ))}
    </div>
  );
}

export default Skeleton;
