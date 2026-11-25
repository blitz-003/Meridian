'use client';

import { useEffect, useState } from 'react';

export type SettingsAnchor = 'limits' | 'suspicious activity' | 'security' | 'activity log';

export const SETTINGS_SAVE_EVENT = 'meridian:settings-save';
export const SETTINGS_DIRTY_EVENT = 'meridian:settings-dirty';
export const SETTINGS_ANCHOR_EVENT = 'meridian:settings-anchor';

export const SETTINGS_ANCHORS: Array<{ key: SettingsAnchor; label: string }> = [
  { key: 'limits', label: 'Limits' },
  { key: 'suspicious activity', label: 'Suspicious activity' },
  { key: 'security', label: 'Security' },
  { key: 'activity log', label: 'Activity log' }
];

export function dispatchSettingsSave() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(SETTINGS_SAVE_EVENT));
}

export function dispatchSettingsDirty(dirty: boolean) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<boolean>(SETTINGS_DIRTY_EVENT, { detail: dirty }));
}

export function dispatchSettingsAnchor(anchor: SettingsAnchor) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<SettingsAnchor>(SETTINGS_ANCHOR_EVENT, { detail: anchor }));
}

export function useSettingsSaveSignal() {
  const [signal, setSignal] = useState(0);

  useEffect(() => {
    const handle = () => setSignal((value) => value + 1);
    window.addEventListener(SETTINGS_SAVE_EVENT, handle);
    return () => window.removeEventListener(SETTINGS_SAVE_EVENT, handle);
  }, []);

  return signal;
}

export function useSettingsDirtySignal() {
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    const handle = (event: Event) => {
      setDirty(Boolean((event as CustomEvent<boolean>).detail));
    };
    window.addEventListener(SETTINGS_DIRTY_EVENT, handle);
    return () => window.removeEventListener(SETTINGS_DIRTY_EVENT, handle);
  }, []);

  return dirty;
}

export function useSettingsAnchorSignal() {
  const [signal, setSignal] = useState<{ anchor: SettingsAnchor | null; id: number }>({ anchor: null, id: 0 });

  useEffect(() => {
    const handle = (event: Event) => {
      const anchor = (event as CustomEvent<SettingsAnchor>).detail;
      setSignal((current) => ({ anchor, id: current.id + 1 }));
    };
    window.addEventListener(SETTINGS_ANCHOR_EVENT, handle);
    return () => window.removeEventListener(SETTINGS_ANCHOR_EVENT, handle);
  }, []);

  return signal;
}

export const SETTINGS_SAVE_CHANGES_EVENT = SETTINGS_SAVE_EVENT;
export const dispatchSettingsSaveChanges = dispatchSettingsSave;
