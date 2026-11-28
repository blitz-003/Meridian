'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/src/app/hooks';
import { showToast } from '@/src/features/ui/uiSlice';
import type { UpdateSettingsInput } from '@/src/features/settings/api';
import { useRequestTwoFactorChallengeMutation } from '@/src/features/two-factor/api';
import { TwoFactorDialog } from '@/components/features/two-factor/TwoFactorDialog';
import { formatDate } from '@/src/lib/dates';
import { formatMoney, parseMoneyToCents } from '@/src/lib/money';
import type { AuditLogDTO, BankSettingsDTO } from '@/src/lib/types';
import { unwrapSettings, useBankSettings, useUpdateBankSettings } from './api';
import { MoneyField, SwitchRow } from './controls';
import {
  changeLabels,
  lockoutOptions,
  moneyFields,
  ruleMeta,
  sessionTimeoutOptions,
  staffCanDo,
  staffCannotDo,
  type MoneyKey,
  type RuleKey
} from './constants';
import { dispatchSettingsDirty, useSettingsAnchorSignal, useSettingsSaveSignal } from './navigation';
import { Card, Dropdown, ErrorBanner, Modal, PageHeader, SkeletonBlock, StatusBadge } from './ui';

type MoneyText = Record<MoneyKey, string>;
type RuleText = Record<RuleKey, string>;
type ChangeItem = { key: string; from: string; to: string };
type Errors = Partial<Record<MoneyKey, string>>;

type RuleFlagCounts = Partial<Record<string, number>>;

const emptyMoneyText = (): MoneyText => ({
  dailyTransferLimitCents: '0.00',
  maximumSingleTransactionCents: '0.00',
  minimumBalanceCents: '0.00',
  transferFeeCents: '0.00',
  staffApprovalLimitCents: '0.00',
  twoFactorTransferThresholdCents: '0.00'
});

const emptyRuleText = (): RuleText => ({
  LARGE_TRANSACTION: '0.00',
  RAPID_TRANSFERS: '0',
  NEW_RECIPIENT: '0.00',
  FAILED_PIN: '0'
});

function cloneSettings(value: BankSettingsDTO): BankSettingsDTO {
  return {
    ...value,
    rules: value.rules.map((rule) => ({ ...rule })),
    activityLog: [...(value.activityLog ?? [])]
  };
}

function toMoneyText(value: BankSettingsDTO): MoneyText {
  return {
    dailyTransferLimitCents: (value.dailyTransferLimitCents / 100).toFixed(2),
    maximumSingleTransactionCents: (value.maximumSingleTransactionCents / 100).toFixed(2),
    minimumBalanceCents: (value.minimumBalanceCents / 100).toFixed(2),
    transferFeeCents: (value.transferFeeCents / 100).toFixed(2),
    staffApprovalLimitCents: (value.staffApprovalLimitCents / 100).toFixed(2),
    twoFactorTransferThresholdCents: ((value.twoFactorTransferThresholdCents ?? 0) / 100).toFixed(2)
  };
}

function toRuleText(value: BankSettingsDTO): RuleText {
  const result = emptyRuleText();
  for (const meta of ruleMeta) {
    const rule = value.rules.find((item) => item.key === meta.key);
    if (!rule) continue;
    result[meta.key] = meta.unit === 'money' ? (rule.threshold / 100).toFixed(2) : String(rule.threshold);
  }
  return result;
}

function editableSnapshot(value: BankSettingsDTO) {
  return {
    dailyTransferLimitCents: value.dailyTransferLimitCents,
    maximumSingleTransactionCents: value.maximumSingleTransactionCents,
    minimumBalanceCents: value.minimumBalanceCents,
    transferFeeCents: value.transferFeeCents,
    staffApprovalLimitCents: value.staffApprovalLimitCents,
    twoFactorTransferThresholdCents: value.twoFactorTransferThresholdCents ?? 0,
    requirePin: value.requirePin,
    requireTwoFactor: value.requireTwoFactor,
    sessionTimeoutMinutes: value.sessionTimeoutMinutes,
    failedLoginLockCount: value.failedLoginLockCount,
    rules: value.rules.map((rule) => ({ key: rule.key, enabled: rule.enabled, threshold: rule.threshold }))
  };
}

function formatSettingValue(key: string, value: number | boolean, unit?: 'money' | 'count') {
  if (typeof value === 'boolean') return value ? 'On' : 'Off';
  if (key.endsWith('_enabled')) return value ? 'On' : 'Off';
  if (unit === 'money' || moneyFields.some((field) => field.key === key) || key.endsWith('_threshold')) {
    if (unit === 'count' || key === 'RAPID_TRANSFERS_threshold' || key === 'FAILED_PIN_threshold') {
      return String(value);
    }
    return formatMoney(Number(value));
  }
  if (key === 'sessionTimeoutMinutes') return Number(value) === 60 ? '1 hour' : `${value} minutes`;
  if (key === 'failedLoginLockCount') return `${value} attempts`;
  return String(value);
}

function buildChanges(saved: BankSettingsDTO | null, draft: BankSettingsDTO | null): ChangeItem[] {
  if (!saved || !draft) return [];
  const changes: ChangeItem[] = [];
  for (const field of moneyFields) {
    if (saved[field.key] !== draft[field.key]) {
      changes.push({
        key: field.key,
        from: formatMoney(saved[field.key]),
        to: formatMoney(draft[field.key])
      });
    }
  }
  const booleans: Array<['requirePin' | 'requireTwoFactor', string]> = [
    ['requirePin', 'requirePin'],
    ['requireTwoFactor', 'requireTwoFactor']
  ];
  for (const [key, labelKey] of booleans) {
    if (saved[key] !== draft[key]) {
      changes.push({
        key: labelKey,
        from: saved[key] ? 'On' : 'Off',
        to: draft[key] ? 'On' : 'Off'
      });
    }
  }
  if (saved.sessionTimeoutMinutes !== draft.sessionTimeoutMinutes) {
    changes.push({
      key: 'sessionTimeoutMinutes',
      from: formatSettingValue('sessionTimeoutMinutes', saved.sessionTimeoutMinutes),
      to: formatSettingValue('sessionTimeoutMinutes', draft.sessionTimeoutMinutes)
    });
  }
  if (saved.failedLoginLockCount !== draft.failedLoginLockCount) {
    changes.push({
      key: 'failedLoginLockCount',
      from: formatSettingValue('failedLoginLockCount', saved.failedLoginLockCount),
      to: formatSettingValue('failedLoginLockCount', draft.failedLoginLockCount)
    });
  }
  for (const meta of ruleMeta) {
    const before = saved.rules.find((rule) => rule.key === meta.key);
    const after = draft.rules.find((rule) => rule.key === meta.key);
    if (!before || !after) continue;
    if (before.enabled !== after.enabled) {
      changes.push({
        key: `rule_${meta.key}_enabled`,
        from: before.enabled ? 'On' : 'Off',
        to: after.enabled ? 'On' : 'Off'
      });
    }
    if (before.threshold !== after.threshold) {
      changes.push({
        key: `rule_${meta.key}_threshold`,
        from: formatSettingValue(`${meta.key}_threshold`, before.threshold, meta.unit),
        to: formatSettingValue(`${meta.key}_threshold`, after.threshold, meta.unit)
      });
    }
  }
  return changes;
}

function logLine(entry: AuditLogDTO) {
  if (entry.action) return entry.action;
  const entity = entry.entityId ? ` · ${entry.entityId}` : '';
  return `${entry.entityType || 'Settings'} updated${entity}`;
}

export default function SettingsWorkspace() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const { settings, isLoading, isError, refetch } = useBankSettings();
  const update = useUpdateBankSettings();
  const saveSignal = useSettingsSaveSignal();
  const anchorSignal = useSettingsAnchorSignal();

  const [draft, setDraft] = useState<BankSettingsDTO | null>(() => (settings ? cloneSettings(settings) : null));
  const [saved, setSaved] = useState<BankSettingsDTO | null>(() => (settings ? cloneSettings(settings) : null));
  const [moneyText, setMoneyText] = useState<MoneyText>(() => (settings ? toMoneyText(settings) : emptyMoneyText()));
  const [ruleText, setRuleText] = useState<RuleText>(() => (settings ? toRuleText(settings) : emptyRuleText()));
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [showAllLog, setShowAllLog] = useState(false);
  const [twoFactorOpen, setTwoFactorOpen] = useState(false);
  const [pendingPatch, setPendingPatch] = useState<UpdateSettingsInput | null>(null);
  const [challengeId, setChallengeId] = useState('');
  const [previewCode, setPreviewCode] = useState('');
  const [twoFactorError, setTwoFactorError] = useState('');
  const [requestChallenge] = useRequestTwoFactorChallengeMutation();

  useEffect(() => {
    if (!settings) return;
    const next = cloneSettings(settings);
    setDraft(next);
    setSaved(cloneSettings(next));
    setMoneyText(toMoneyText(next));
    setRuleText(toRuleText(next));
  }, [settings]);

  const dirty = useMemo(
    () => Boolean(draft && saved && JSON.stringify(editableSnapshot(draft)) !== JSON.stringify(editableSnapshot(saved))),
    [draft, saved]
  );

  const errors = useMemo<Errors>(() => {
    const result: Errors = {};
    if (!draft) return result;
    for (const field of moneyFields) {
      const raw = moneyText[field.key].replace(/[$,]/g, '').trim();
      if (!raw || !/^\d*\.?\d{0,2}$/.test(raw) || parseMoneyToCents(raw) < 0) {
        result[field.key] = 'Enter a number of 0 or more.';
      }
    }
    if (draft.maximumSingleTransactionCents > draft.dailyTransferLimitCents) {
      result.maximumSingleTransactionCents = 'The single-transaction maximum can’t be higher than the daily limit.';
    }
    if (draft.minimumBalanceCents > draft.maximumSingleTransactionCents) {
      result.minimumBalanceCents = 'The minimum balance can’t be higher than the maximum single transaction.';
    }
    return result;
  }, [draft, moneyText]);

  const valid = Object.keys(errors).length === 0;
  const changes = useMemo(() => buildChanges(saved, draft), [saved, draft]);

  useEffect(() => {
    dispatchSettingsDirty(dirty);
  }, [dirty]);

  const openSave = useCallback(() => {
    if (dirty && valid && !update.isLoading) setConfirmOpen(true);
  }, [dirty, valid, update.isLoading]);

  const lastSaveSignal = useRef(0);
  useEffect(() => {
    if (saveSignal > lastSaveSignal.current) {
      lastSaveSignal.current = saveSignal;
      openSave();
    }
  }, [saveSignal, openSave]);

  useEffect(() => {
    if (anchorSignal.id > 0 && anchorSignal.anchor) {
      const id = anchorSignal.anchor.replace(/\s+/g, '-');
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [anchorSignal]);

  const updateMoney = (key: MoneyKey, value: string) => {
    setMoneyText((current) => ({ ...current, [key]: value }));
    setDraft((current) => (current ? { ...current, [key]: parseMoneyToCents(value) } : current));
  };

  const updateRuleEnabled = (key: RuleKey, enabled: boolean) => {
    setDraft((current) =>
      current
        ? { ...current, rules: current.rules.map((rule) => (rule.key === key ? { ...rule, enabled } : rule)) }
        : current
    );
  };

  const updateRuleThreshold = (key: RuleKey, value: string) => {
    setRuleText((current) => ({ ...current, [key]: value }));
    const meta = ruleMeta.find((item) => item.key === key);
    const amount = meta?.unit === 'money' ? parseMoneyToCents(value) : Math.max(0, Math.round(Number(value.replace(/[^0-9]/g, '')) || 0));
    setDraft((current) =>
      current
        ? {
            ...current,
            rules: current.rules.map((rule) => (rule.key === key ? { ...rule, threshold: amount } : rule))
          }
        : current
    );
  };

  const discard = () => {
    if (!saved) return;
    const next = cloneSettings(saved);
    setDraft(next);
    setMoneyText(toMoneyText(next));
    setRuleText(toRuleText(next));
  };

  const persistSettings = async (patch: UpdateSettingsInput) => {
    const base = draft ?? saved;
    if (!base) return;
    try {
      const { twoFactor, ...settingsPatch } = patch;
      const response = await update.trigger({ ...settingsPatch, twoFactor }).unwrap();
      const updated = unwrapSettings(response);
      const merged: BankSettingsDTO = updated
        ? {
            ...base,
            ...updated,
            rules: updated.rules?.length ? updated.rules.map((rule) => ({ ...rule })) : base.rules,
            activityLog: updated.activityLog ?? base.activityLog
          }
        : base;
      const previousIds = new Set((saved?.activityLog ?? []).map((entry) => entry.id));
      const hasNewEntries = merged.activityLog.some((entry) => !previousIds.has(entry.id));
      const timestamp = new Date().toISOString();
      const synthetic: AuditLogDTO[] = hasNewEntries
        ? []
        : changes.map((change, index) => ({
            id: globalThis.crypto?.randomUUID?.() ?? `local-${Date.now()}-${index}`,
            actor: user?.name ?? 'Administrator',
            action: `${changeLabels[change.key] ?? change.key} changed from ${change.from} to ${change.to}`,
            entityType: 'Settings',
            entityId: change.key,
            createdAt: timestamp
          }));
      const next: BankSettingsDTO = { ...merged, activityLog: [...synthetic, ...merged.activityLog] };
      setDraft(cloneSettings(next));
      setSaved(cloneSettings(next));
      setMoneyText(toMoneyText(next));
      setRuleText(toRuleText(next));
      setConfirmOpen(false);
      setTwoFactorOpen(false);
      setPendingPatch(null);
      setTwoFactorError('');
      dispatch(showToast('Settings saved'));
      void refetch?.();
    } catch (error) {
      const detail = error as { data?: { error?: { message?: string } } };
      setTwoFactorError(detail?.data?.error?.message ?? '');
      dispatch(showToast('Something went wrong. Nothing was saved.', 'error'));
    }
  };

  const confirmSave = async () => {
    if (!draft) return;
    const patch: UpdateSettingsInput = {
      dailyTransferLimitCents: draft.dailyTransferLimitCents,
      maximumSingleTransactionCents: draft.maximumSingleTransactionCents,
      minimumBalanceCents: draft.minimumBalanceCents,
      transferFeeCents: draft.transferFeeCents,
      staffApprovalLimitCents: draft.staffApprovalLimitCents,
      twoFactorTransferThresholdCents: draft.twoFactorTransferThresholdCents,
      requirePin: draft.requirePin,
      requireTwoFactor: draft.requireTwoFactor,
      sessionTimeoutMinutes: draft.sessionTimeoutMinutes,
      failedLoginLockCount: draft.failedLoginLockCount,
      rules: draft.rules.map((rule) => ({ ...rule })),
      lastChangedBy: user?.name ?? 'Administrator',
      lastChangedAt: new Date().toISOString()
    };
    try {
      const challenge = await requestChallenge({ action: 'SETTINGS_UPDATE', payload: patch }).unwrap();
      if (!challenge.required) {
        await persistSettings(patch);
        return;
      }
      setChallengeId(challenge.challengeId ?? '');
      setPreviewCode(challenge.previewCode ?? '');
      setTwoFactorError('');
      setPendingPatch(patch);
      setTwoFactorOpen(true);
    } catch {
      dispatch(showToast('Could not start verification. Nothing was saved.', 'error'));
    }
  };

  const confirmSettingsTwoFactor = async (code: string) => {
    if (!pendingPatch || !challengeId) return;
    await persistSettings({ ...pendingPatch, twoFactor: { challengeId, code } });
  };

  const retry = () => {
    void refetch?.();
  };

  if (isError && !settings) {
    return (
      <div className="mx-auto w-full max-w-[1160px] p-4 sm:p-0">
        <PageHeader title="Settings" description="Bank-wide rules. Changes apply to every customer." />
        <Card className="surface mt-4 p-6">
          <ErrorBanner message="We couldn’t load settings" onRetry={retry} />
        </Card>
      </div>
    );
  }

  if (!draft) {
    return (
      <div className="mx-auto w-full max-w-[1160px] space-y-4 p-4 sm:p-0">
        <PageHeader title="Settings" description="Bank-wide rules. Changes apply to every customer." />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-4">
            <Card className="surface space-y-4 p-6">
              {[0, 1, 2, 3, 4].map((item) => (
                <SkeletonBlock key={item} className="skeleton h-16 w-full" />
              ))}
            </Card>
            <Card className="surface space-y-3 p-6">
              {[0, 1, 2, 3].map((item) => (
                <SkeletonBlock key={item} className="skeleton h-14 w-full" />
              ))}
            </Card>
          </div>
          <div className="space-y-4">
            {[0, 1, 2].map((item) => (
              <Card key={item} className="surface space-y-3 p-6">
                <SkeletonBlock className="skeleton h-6 w-1/2" />
                <SkeletonBlock className="skeleton h-12 w-full" />
                <SkeletonBlock className="skeleton h-12 w-full" />
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const flags = ((settings as (BankSettingsDTO & { ruleFlagCounts?: RuleFlagCounts }) | null)?.ruleFlagCounts ?? {}) as RuleFlagCounts;
  const log = draft.activityLog ?? [];
  const visibleLog = showAllLog ? log : log.slice(0, 5);

  const ruleCopy = (key: RuleKey) => {
    if (key === 'LARGE_TRANSACTION') return { prefix: 'Flag any transaction over $', suffix: '.' };
    if (key === 'RAPID_TRANSFERS') return { prefix: 'Flag more than ', suffix: ' transfers within 60 minutes.' };
    if (key === 'NEW_RECIPIENT') {
      return { prefix: 'Flag a first payment to a new recipient over $', suffix: '.' };
    }
    return { prefix: 'Flag after ', suffix: ' wrong PINs in a row.' };
  };

  return (
    <div className="mx-auto w-full max-w-[1160px] space-y-4 p-4 sm:p-0">
      <PageHeader title="Settings" description="Bank-wide rules. Changes apply to every customer." />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <Card className="surface p-6">
            <section id="limits" className="scroll-mt-32">
              <h2 className="section-title">Transaction limits</h2>
              <p className="mt-1 text-sm muted">Applies to all customers unless an account has its own limit.</p>
              <div className="mt-6 space-y-4">
                {moneyFields.map((field) => (
                  <MoneyField
                    key={field.key}
                    label={field.label}
                    hint={field.helper}
                    value={moneyText[field.key]}
                    error={errors[field.key]}
                    onChange={(value) => updateMoney(field.key, value)}
                  />
                ))}
              </div>
              <p className="mt-6 text-[13px] muted">
                Last changed by {saved?.lastChangedBy ?? 'Administrator'} on{' '}
                {saved?.lastChangedAt ? formatDate(saved.lastChangedAt) : '—'}.
              </p>
            </section>
          </Card>

          <Card className="surface p-6">
            <section id="suspicious-activity" className="scroll-mt-32">
              <h2 className="section-title">Suspicious activity</h2>
              <p className="mt-1 text-sm muted">Simple rules that flag unusual payments for review.</p>
              <div className="mt-4">
                {ruleMeta.map((meta) => {
                  const rule = draft.rules.find((item) => item.key === meta.key);
                  if (!rule) return null;
                  const count = flags[meta.countKey] ?? meta.fallbackCount;
                  return (
                    <div key={meta.key} className="flex flex-col gap-3 border-b border-line py-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <button
                          className={`relative mt-1 h-6 w-11 shrink-0 rounded-full transition-colors duration-200 ${
                            rule.enabled ? 'bg-blue' : 'bg-[#d6dbe3]'
                          }`}
                          type="button"
                          role="switch"
                          aria-checked={rule.enabled}
                          aria-label={`${meta.title} rule`}
                          onClick={() => updateRuleEnabled(meta.key, !rule.enabled)}
                        >
                          <span
                            className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-all duration-200 ${
                              rule.enabled ? 'left-6' : 'left-1'
                            }`}
                          />
                        </button>
                        <div className={`min-w-0 transition-opacity ${rule.enabled ? '' : 'opacity-50'}`}>
                          <p className="text-[15px] font-semibold">{meta.title}</p>
                          <p className="mt-1 text-[13px] muted">
                            {ruleCopy(meta.key).prefix}
                            <input
                              className={`input mx-1 inline-block w-24 px-3 py-1 text-center text-[13px] tabular ${
                                rule.enabled ? '' : 'opacity-60'
                              }`}
                              value={ruleText[meta.key]}
                              disabled={!rule.enabled}
                              inputMode={meta.unit === 'money' ? 'decimal' : 'numeric'}
                              aria-label={`${meta.title} threshold`}
                              onChange={(event) => updateRuleThreshold(meta.key, event.target.value)}
                            />
                            {ruleCopy(meta.key).suffix}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 text-[13px] muted">
                        {count} {count === 1 ? 'flag' : 'flags'} this month
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="surface p-6">
            <section id="security" className="scroll-mt-32">
              <h2 className="section-title">Security</h2>
              <div className="mt-4">
                <SwitchRow
                  label="Require transaction PIN on every transfer"
                  checked={draft.requirePin}
                  onChange={(checked) => setDraft((current) => (current ? { ...current, requirePin: checked } : current))}
                />
                <SwitchRow
                  label="Two-factor confirmation for sensitive actions"
                  hint="Large transfers and changes to these settings."
                  checked={draft.requireTwoFactor}
                  onChange={(checked) =>
                    setDraft((current) => (current ? { ...current, requireTwoFactor: checked } : current))
                  }
                />
                <div className="border-b border-line py-4">
                  <p className="mb-2 text-[15px] font-semibold">Session timeout</p>
                  <Dropdown
                    ariaLabel="Session timeout"
                    value={String(draft.sessionTimeoutMinutes)}
                    options={sessionTimeoutOptions}
                    onChange={(value) =>
                      setDraft((current) =>
                        current ? { ...current, sessionTimeoutMinutes: Number(value) } : current
                      )
                    }
                  />
                </div>
                <div className="pt-4">
                  <p className="mb-2 text-[15px] font-semibold">Lock account after failed sign-ins</p>
                  <Dropdown
                    ariaLabel="Lock account after failed sign-ins"
                    value={String(draft.failedLoginLockCount)}
                    options={lockoutOptions}
                    onChange={(value) =>
                      setDraft((current) =>
                        current ? { ...current, failedLoginLockCount: Number(value) } : current
                      )
                    }
                  />
                </div>
              </div>
            </section>
          </Card>

          <Card className="surface p-6">
            <h2 className="section-title">What staff can do</h2>
            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              <div>
                <p className="mb-3 text-[13px] font-semibold muted">Can do</p>
                <ul className="space-y-3 text-sm text-ink-soft">
                  {staffCanDo.map((item) => (
                    <li key={item} className="flex gap-2">
                      <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-blue" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="mb-3 text-[13px] font-semibold muted">Cannot do</p>
                <ul className="space-y-3 text-sm text-ink-soft">
                  {staffCannotDo.map((item) => (
                    <li key={item} className="flex gap-2">
                      <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#b4bcc8]" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Card>

          <Card className="surface p-6">
            <section id="activity-log" className="scroll-mt-32">
              <h2 className="section-title">Activity log</h2>
              <div className="mt-4 space-y-4">
                {visibleLog.length ? (
                  visibleLog.map((entry, index) => (
                    <div key={entry.id} className={index === 0 && changes.length ? 'reveal' : ''}>
                      <p className="text-sm font-semibold text-ink">{logLine(entry)}</p>
                      <p className="mt-1 text-[13px] muted">
                        {entry.actor} ·{' '}
                        {entry.createdAt ? formatDate(entry.createdAt, 'dd MMM yyyy, HH:mm') : '—'}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-sm muted">No changes recorded yet.</p>
                )}
              </div>
              {log.length > 5 ? (
                <button className="btn btn-ghost btn-sm mt-5" type="button" onClick={() => setShowAllLog((value) => !value)}>
                  {showAllLog ? 'Show less' : 'Show more'}
                </button>
              ) : null}
            </section>
          </Card>
        </div>
      </div>

      {dirty ? (
        <div className="reveal glass-nav fixed bottom-6 left-1/2 z-40 flex w-[min(560px,calc(100vw-24px))] -translate-x-1/2 items-center justify-between gap-4 px-4 py-3">
          <span className="flex items-center gap-2 text-sm font-semibold">
            <StatusBadge status="PENDING" label="Unsaved" />
            You have unsaved changes
          </span>
          <span className="flex gap-2">
            <button className="btn btn-ghost btn-sm" type="button" onClick={discard}>
              Discard
            </button>
            <button className="btn btn-primary btn-sm" type="button" disabled={!valid || update.isLoading} onClick={openSave}>
              Save changes
            </button>
          </span>
        </div>
      ) : null}

      <Modal open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Save these changes?">
        <div>
          <div className="max-h-[320px] space-y-3 overflow-y-auto">
            {changes.map((change) => (
              <div key={change.key} className="text-sm">
                <span className="font-semibold">{changeLabels[change.key] ?? change.key}: </span>
                <span className="tabular">{change.from}</span>
                <span className="muted"> → </span>
                <span className="font-semibold tabular">{change.to}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-[13px] text-ink-soft">Limits apply to every customer right away.</p>
          <div className="mt-6 flex justify-end gap-3">
            <button className="btn btn-ghost" type="button" onClick={() => setConfirmOpen(false)}>
              Cancel
            </button>
            <button className="btn btn-primary" type="button" disabled={update.isLoading} onClick={confirmSave}>
              Save changes
            </button>
          </div>
        </div>
      </Modal>

      <TwoFactorDialog
        open={twoFactorOpen}
        busy={update.isLoading}
        previewCode={previewCode}
        error={twoFactorError}
        title="Verify settings change"
        description="Enter the 6-digit code emailed to you before saving these bank-wide changes."
        onClose={() => {
          setTwoFactorOpen(false);
          setPendingPatch(null);
          setTwoFactorError('');
        }}
        onConfirm={confirmSettingsTwoFactor}
      />
    </div>
  );
}
