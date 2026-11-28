'use client';

import { SessionProvider } from 'next-auth/react';
import { Provider } from 'react-redux';
import type { ReactNode } from 'react';
import { store } from '@/src/app/store';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <SessionProvider refetchOnWindowFocus={false}>
      <Provider store={store}>{children}</Provider>
    </SessionProvider>
  );
}
