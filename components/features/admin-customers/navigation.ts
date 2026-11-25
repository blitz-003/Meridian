'use client';

import { useEffect, useState } from 'react';

export type CustomerQuickFilter = 'ALL' | 'ACTIVE' | 'UNDER_REVIEW' | 'BLOCKED';

export const CUSTOMER_FILTER_EVENT = 'meridian:admin-customer-filter';
export const CUSTOMER_EXPORT_EVENT = 'meridian:admin-customer-export';

export const CUSTOMER_QUICK_FILTERS: CustomerQuickFilter[] = ['ALL', 'ACTIVE', 'UNDER_REVIEW', 'BLOCKED'];

export const CUSTOMER_FILTER_TO_STATUS: Record<CustomerQuickFilter, string> = {
  ALL: 'ALL',
  ACTIVE: 'ACTIVE',
  UNDER_REVIEW: 'UNDER_REVIEW',
  BLOCKED: 'BLOCKED'
};

export function parseCustomerQuickFilter(value: string | null | undefined): CustomerQuickFilter {
  if (value === 'ACTIVE' || value === 'UNDER_REVIEW' || value === 'BLOCKED') return value;
  return 'ALL';
}

export function dispatchCustomerFilter(filter: CustomerQuickFilter) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<CustomerQuickFilter>(CUSTOMER_FILTER_EVENT, { detail: filter }));
}

export function dispatchCustomerExport() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(CUSTOMER_EXPORT_EVENT));
}

export function useCustomerFilterSignal() {
  const [signal, setSignal] = useState<{ filter: CustomerQuickFilter; id: number }>({
    filter: 'ALL',
    id: 0
  });

  useEffect(() => {
    const handle = (event: Event) => {
      const filter = (event as CustomEvent<CustomerQuickFilter>).detail;
      setSignal((current) => ({ filter, id: current.id + 1 }));
    };
    window.addEventListener(CUSTOMER_FILTER_EVENT, handle);
    return () => window.removeEventListener(CUSTOMER_FILTER_EVENT, handle);
  }, []);

  return signal;
}

export function useCustomerExportSignal() {
  const [signal, setSignal] = useState(0);

  useEffect(() => {
    const handle = () => setSignal((value) => value + 1);
    window.addEventListener(CUSTOMER_EXPORT_EVENT, handle);
    return () => window.removeEventListener(CUSTOMER_EXPORT_EVENT, handle);
  }, []);

  return signal;
}

export function useDebouncedValue<T>(value: T, delay = 250) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
