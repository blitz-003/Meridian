'use client';

import { useCallback, useEffect, useState } from 'react';

export type ApprovalTab = 'loans' | 'requests' | 'flagged';

export type ApprovalCounts = {
  loans: number;
  requests: number;
  flagged: number;
  approvedThisMonth: number;
};

export const APPROVAL_TAB_EVENT = 'meridian:approval-tab';
export const APPROVAL_EXPORT_EVENT = 'meridian:approval-export';
export const APPROVAL_COUNTS_EVENT = 'meridian:approval-counts';

export const APPROVAL_TABS: Array<{ key: ApprovalTab; label: string }> = [
  { key: 'loans', label: 'Loans' },
  { key: 'requests', label: 'Deposits and withdrawals' },
  { key: 'flagged', label: 'Flagged' }
];

export function parseApprovalTab(value: string | null | undefined): ApprovalTab | null {
  if (value === 'loans' || value === 'requests' || value === 'flagged') return value;
  return null;
}

export function dispatchApprovalTab(tab: ApprovalTab) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<ApprovalTab>(APPROVAL_TAB_EVENT, { detail: tab }));
}

export function dispatchApprovalExport() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(APPROVAL_EXPORT_EVENT));
}

export function dispatchApprovalCounts(counts: ApprovalCounts) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<ApprovalCounts>(APPROVAL_COUNTS_EVENT, { detail: counts }));
}

export function useApprovalTabSignal(initial: ApprovalTab = 'loans') {
  const [tab, setTabState] = useState<ApprovalTab>(initial);

  useEffect(() => {
    const handle = (event: Event) => {
      const detail = parseApprovalTab((event as CustomEvent<ApprovalTab>).detail);
      if (detail) setTabState(detail);
    };
    window.addEventListener(APPROVAL_TAB_EVENT, handle);
    return () => window.removeEventListener(APPROVAL_TAB_EVENT, handle);
  }, []);

  const setTab = useCallback((next: ApprovalTab) => {
    setTabState(next);
    dispatchApprovalTab(next);
  }, []);

  return { tab, setTab };
}

export function useApprovalExportSignal() {
  const [signal, setSignal] = useState(0);

  useEffect(() => {
    const handle = () => setSignal((value) => value + 1);
    window.addEventListener(APPROVAL_EXPORT_EVENT, handle);
    return () => window.removeEventListener(APPROVAL_EXPORT_EVENT, handle);
  }, []);

  return signal;
}

export function useApprovalCountsSignal() {
  const [signal, setSignal] = useState<ApprovalCounts & { received: boolean }>({
    loans: 0,
    requests: 0,
    flagged: 0,
    approvedThisMonth: 0,
    received: false
  });

  useEffect(() => {
    const handle = (event: Event) => {
      const detail = (event as CustomEvent<ApprovalCounts>).detail;
      if (detail && typeof detail === 'object') {
        setSignal({ ...detail, received: true });
      }
    };
    window.addEventListener(APPROVAL_COUNTS_EVENT, handle);
    return () => window.removeEventListener(APPROVAL_COUNTS_EVENT, handle);
  }, []);

  return signal;
}

export const APPROVALS_TAB_EVENT = APPROVAL_TAB_EVENT;
export const APPROVALS_EXPORT_EVENT = APPROVAL_EXPORT_EVENT;
export const APPROVALS_COUNTS_EVENT = APPROVAL_COUNTS_EVENT;
export const dispatchApprovalsTab = dispatchApprovalTab;
export const dispatchApprovalsExport = dispatchApprovalExport;
export const dispatchApprovalsCounts = dispatchApprovalCounts;
