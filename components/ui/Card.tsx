import type { ReactNode } from 'react';
import { cn } from '@/src/lib/utils';

interface CardProps {
  children: ReactNode;
  className?: string;
  id?: string;
}

export function Card({ children, className, id }: CardProps) {
  return (
    <section id={id} className={cn('surface scroll-mt-28 p-6', className)}>
      {children}
    </section>
  );
}

export default Card;
export { StatCard } from './StatCard';
