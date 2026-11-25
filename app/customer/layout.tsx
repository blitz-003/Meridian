import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: {
    default: 'Overview · Meridian',
    template: '%s · Meridian'
  }
};

export default function CustomerLayout({ children }: { children: ReactNode }) {
  return children;
}
