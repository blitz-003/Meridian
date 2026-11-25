'use client';

import { useEffect, useState } from 'react';

export type StaffTab = 'transactions' | 'loans' | 'customers';

export const STAFF_TAB_EVENT = 'meridian:staff-tab';
export const STAFF_REGISTER_EVENT = 'meridian:staff-register';

export function dispatchStaffTab(tab: StaffTab) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<StaffTab>(STAFF_TAB_EVENT, { detail: tab }));
}

export function dispatchRegisterCustomer() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(STAFF_REGISTER_EVENT));
}

export function useStaffTab(initial: StaffTab = 'transactions') {
  const [tab, setTabState] = useState<StaffTab>(initial);

  useEffect(() => {
    const handle = (event: Event) => {
      const detail = (event as CustomEvent<StaffTab>).detail;
      if (detail === 'transactions' || detail === 'loans' || detail === 'customers') {
        setTabState(detail);
      }
    };
    window.addEventListener(STAFF_TAB_EVENT, handle);
    return () => window.removeEventListener(STAFF_TAB_EVENT, handle);
  }, []);

  const setTab = (next: StaffTab) => {
    setTabState(next);
    dispatchStaffTab(next);
  };

  return { tab, setTab };
}

export function useRegisterCustomerSignal() {
  const [signal, setSignal] = useState(0);

  useEffect(() => {
    const handle = () => setSignal((value) => value + 1);
    window.addEventListener(STAFF_REGISTER_EVENT, handle);
    return () => window.removeEventListener(STAFF_REGISTER_EVENT, handle);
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
