'use client';

import { useEffect, useState } from 'react';
import { useAppDispatch } from '@/src/app/hooks';
import { showToast } from '@/src/features/ui/uiSlice';
import { useRequestTwoFactorChallengeMutation } from '@/src/features/two-factor/api';
import { TwoFactorDialog } from '@/components/features/two-factor/TwoFactorDialog';
import {
  useGetCustomerQuery,
  useUpdateCustomerStatusMutation
} from '@/src/features/customers/api';
import {
  useCreateAccountMutation,
  useUpdateAccountLimitsMutation
} from '@/src/features/accounts/api';
import { formatAccountNumber, formatMoney, parseMoneyToCents } from '@/src/lib/money';
import { formatDate } from '@/src/lib/dates';
import { ACCOUNT_TYPE_LABEL, TRANSACTION_TYPE_LABEL } from '@/src/lib/constants';
import { Drawer, Dropdown, EmptyState, ErrorBanner, Field, Modal, SkeletonBlock, StatusBadge } from './ui';
import {
  ConfirmDialog,
  customerStatus,
  customerStatusLabel,
  initials,
  StatusPill,
  TabButton,
  type DrawerTab
} from './AdminShared';

const ACCOUNT_OPTIONS = [
  { value: 'SAVINGS', label: 'Savings' },
  { value: 'CURRENT', label: 'Current' },
  { value: 'BUSINESS', label: 'Business' }
];

type StatusAction = 'BLOCK' | 'UNBLOCK' | 'DEACTIVATE' | 'ACTIVATE';

const ACTION_COPY: Record<StatusAction, { title: string; description: string; confirm: string; status: 'ACTIVE' | 'INACTIVE' | 'BLOCKED'; toast: string; tone: 'primary' | 'danger' }> = {
  BLOCK: {
    title: 'Block this account?',
    description: 'The customer will not be able to sign in or move money until you unblock it.',
    confirm: 'Block account',
    status: 'BLOCKED',
    toast: 'Account blocked',
    tone: 'danger'
  },
  UNBLOCK: {
    title: 'Unblock this account?',
    description: 'The customer regains access to their accounts.',
    confirm: 'Unblock account',
    status: 'ACTIVE',
    toast: 'Account unblocked',
    tone: 'primary'
  },
  DEACTIVATE: {
    title: 'Deactivate this account?',
    description: 'The account stays on record but cannot be used.',
    confirm: 'Deactivate',
    status: 'INACTIVE',
    toast: 'Account deactivated',
    tone: 'danger'
  },
  ACTIVATE: {
    title: 'Activate this account?',
    description: 'The customer can use their account again.',
    confirm: 'Activate',
    status: 'ACTIVE',
    toast: 'Account activated',
    tone: 'primary'
  }
};

type AccountEdit = { frozen: boolean; daily: string; per: string; error?: string };

export function CustomerDrawer({
  customerId,
  onClose
}: {
  customerId: string | null;
  onClose: () => void;
}) {
  const dispatch = useAppDispatch();
  const { data, isLoading, isError, refetch } = useGetCustomerQuery(customerId ?? '', { skip: !customerId });
  const [updateStatus, { isLoading: updating }] = useUpdateCustomerStatusMutation();
  const [createAccountMutation, { isLoading: creatingAccount }] = useCreateAccountMutation();
  const [updateAccountLimits, { isLoading: updatingLimits }] = useUpdateAccountLimitsMutation();
  const [tab, setTab] = useState<DrawerTab>('OVERVIEW');
  const [pendingAction, setPendingAction] = useState<StatusAction | null>(null);
  const [freezeTarget, setFreezeTarget] = useState<string | null>(null);
  const [accountEdits, setAccountEdits] = useState<Record<string, AccountEdit>>({});
  const [createOpen, setCreateOpen] = useState(false);
  const [newAccountType, setNewAccountType] = useState('SAVINGS');
  const [newNote, setNewNote] = useState('');
  const [visibleTransactions, setVisibleTransactions] = useState(8);
  const [requestChallenge] = useRequestTwoFactorChallengeMutation();
  const [twoFactorOpen, setTwoFactorOpen] = useState(false);
  const [pendingLimitUpdate, setPendingLimitUpdate] = useState<{
    id: string;
    dailyLimitCents: number;
    perTransferLimitCents: number;
    frozen: boolean;
    message: string;
    nextFrozen?: boolean;
  } | null>(null);
  const [challengeId, setChallengeId] = useState('');
  const [previewCode, setPreviewCode] = useState('');
  const [twoFactorError, setTwoFactorError] = useState('');

  useEffect(() => {
    setTab('OVERVIEW');
    setVisibleTransactions(8);
    setAccountEdits({});
  }, [customerId]);

  useEffect(() => {
    if (!data) return;
    setAccountEdits((current) => {
      const next = { ...current };
      data.accounts.forEach((account) => {
        if (!next[account.id]) {
          next[account.id] = {
            frozen: account.status === 'FROZEN',
            daily: (account.dailyLimitCents / 100).toFixed(2),
            per: (account.perTransferLimitCents / 100).toFixed(2)
          };
        }
      });
      return next;
    });
  }, [data]);

  const accounts = data?.accounts ?? [];
  const status = data ? customerStatus(data) : '';
  const transactions = data?.recentTransactions ?? [];

  const confirmStatus = async () => {
    if (!data || !pendingAction) return;
    try {
      await updateStatus({ id: data.id, status: ACTION_COPY[pendingAction].status }).unwrap();
      dispatch(showToast(ACTION_COPY[pendingAction].toast));
      setPendingAction(null);
    } catch {
      dispatch(showToast('Something went wrong. Nothing was changed.', 'error'));
    }
  };

  const applyLimitUpdate = async (
    update: NonNullable<typeof pendingLimitUpdate>,
    twoFactor?: { challengeId: string; code: string }
  ) => {
    try {
      await updateAccountLimits({
        id: update.id,
        dailyLimitCents: update.dailyLimitCents,
        perTransferLimitCents: update.perTransferLimitCents,
        frozen: update.frozen,
        twoFactor
      }).unwrap();
      if (update.nextFrozen !== undefined) {
        setAccountEdits((current) => ({
          ...current,
          [update.id]: { ...current[update.id], frozen: update.nextFrozen as boolean }
        }));
        setFreezeTarget(null);
      } else {
        setAccountEdits((current) => ({
          ...current,
          [update.id]: { ...current[update.id], error: undefined }
        }));
      }
      setTwoFactorOpen(false);
      setPendingLimitUpdate(null);
      setTwoFactorError('');
      dispatch(showToast(update.message));
    } catch (error) {
      const detail = error as { data?: { error?: { message?: string } } };
      setTwoFactorError(detail?.data?.error?.message ?? '');
      dispatch(showToast('Something went wrong. Nothing was changed.', 'error'));
    }
  };

  const startLimitUpdate = async (update: NonNullable<typeof pendingLimitUpdate>) => {
    try {
      const challenge = await requestChallenge({
        action: 'ACCOUNT_LIMITS',
        payload: {
          accountId: update.id,
          dailyLimitCents: update.dailyLimitCents,
          perTransferLimitCents: update.perTransferLimitCents,
          frozen: update.frozen
        }
      }).unwrap();
      if (!challenge.required) {
        await applyLimitUpdate(update);
        return;
      }
      setChallengeId(challenge.challengeId ?? '');
      setPreviewCode(challenge.previewCode ?? '');
      setTwoFactorError('');
      setPendingLimitUpdate(update);
      setTwoFactorOpen(true);
    } catch {
      dispatch(showToast('Could not start verification. Nothing was changed.', 'error'));
    }
  };

  const confirmLimitTwoFactor = async (code: string) => {
    if (!pendingLimitUpdate || !challengeId) return;
    await applyLimitUpdate(pendingLimitUpdate, { challengeId, code });
  };

  const confirmFreeze = async () => {
    if (!freezeTarget) return;
    const edit = accountEdits[freezeTarget];
    if (!edit) return;
    const account = accounts.find((item) => item.id === freezeTarget);
    if (!account) return;
    const nextFrozen = !edit.frozen;
    await startLimitUpdate({
      id: freezeTarget,
      dailyLimitCents: account.dailyLimitCents,
      perTransferLimitCents: account.perTransferLimitCents,
      frozen: nextFrozen,
      nextFrozen,
      message: nextFrozen ? 'Account frozen' : 'Account unfrozen'
    });
  };

  const saveLimits = async (account: (typeof accounts)[number]) => {
    const edit = accountEdits[account.id];
    if (!edit) return;
    const daily = parseMoneyToCents(edit.daily);
    const per = parseMoneyToCents(edit.per);
    let error: string | undefined;
    if (daily < 0 || per < 0) error = 'Enter valid limits.';
    else if (per > daily) error = 'The per transaction limit can’t be higher than the daily limit.';
    if (error) {
      setAccountEdits((current) => ({
        ...current,
        [account.id]: { ...current[account.id], error }
      }));
      return;
    }
    await startLimitUpdate({
      id: account.id,
      dailyLimitCents: daily,
      perTransferLimitCents: per,
      frozen: account.status === 'FROZEN' || edit.frozen,
      message: 'Limits saved'
    });
  };

  const createAccount = async () => {
    if (!data) return;
    try {
      const account = await createAccountMutation({
        customerId: data.id,
        type: newAccountType,
        note: newNote.trim() || undefined,
        openingBalanceCents: 0
      }).unwrap();
      setAccountEdits((current) => ({
        ...current,
        [account.id]: {
          frozen: account.status === 'FROZEN',
          daily: (account.dailyLimitCents / 100).toFixed(2),
          per: (account.perTransferLimitCents / 100).toFixed(2)
        }
      }));
      setCreateOpen(false);
      setNewNote('');
      dispatch(showToast('Account created'));
    } catch {
      dispatch(showToast('Something went wrong. Nothing was changed.', 'error'));
    }
  };

  return (
    <Drawer open={Boolean(customerId)} onClose={onClose} title="Customer details">
      {isError ? (
        <ErrorBanner message="We couldn’t load this customer" onRetry={() => refetch()} />
      ) : isLoading || !data ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, index) => <SkeletonBlock key={index} className="h-12 w-full" />)}
        </div>
      ) : (
          <div>
            <div className="flex items-center gap-4">
              <span className="avatar h-[52px] w-[52px] text-base">{initials(data.name)}</span>
              <div>
                <h2 className="text-[22px] font-bold">{data.name}</h2>
                <div className="mt-1"><StatusPill status={status} label={customerStatusLabel(data)} /></div>
              </div>
            </div>

            <div className="mt-6 flex gap-2">
            <TabButton active={tab === 'OVERVIEW'} onClick={() => setTab('OVERVIEW')}>Overview</TabButton>
            <TabButton active={tab === 'ACCOUNTS'} onClick={() => setTab('ACCOUNTS')}>Accounts</TabButton>
            <TabButton active={tab === 'TRANSACTIONS'} onClick={() => setTab('TRANSACTIONS')}>Transactions</TabButton>
          </div>

          {tab === 'OVERVIEW' ? (
            <div className="mt-6">
              <div className="dark-card">
                <p className="text-[13px] text-white/70">Balance</p>
                <p className="mt-2 text-[34px] font-bold tracking-tight tabular">
                  {formatMoney((accounts[0]?.balanceCents ?? 0))}
                </p>
                <div className="mt-3">
                  <div className="divider-row"><span>Account number</span><span className="tabular">{formatAccountNumber(accounts[0]?.number ?? '—')}</span></div>
                  <div className="divider-row border-0"><span>Type</span><span>{ACCOUNT_TYPE_LABEL[accounts[0]?.type ?? 'SAVINGS'] ?? 'Savings'}</span></div>
                </div>
              </div>
              <div className="mt-5">
                <div className="info-row"><span className="info-label">Email</span><span className="info-value">{data.email}</span></div>
                <div className="info-row"><span className="info-label">Customer since</span><span className="info-value tabular">{formatDate(data.registeredAt)}</span></div>
                <div className="info-row"><span className="info-label">Daily limit</span><span className="info-value tabular">{formatMoney(data.dailyLimitCents)}</span></div>
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                {status === 'BLOCKED' ? (
                  <button className="btn btn-primary" type="button" onClick={() => setPendingAction('UNBLOCK')}>Unblock account</button>
                ) : (
                  <button className="btn btn-danger" type="button" onClick={() => setPendingAction('BLOCK')}>Block account</button>
                )}
                {status === 'INACTIVE' ? (
                  <button className="btn btn-ghost" type="button" onClick={() => setPendingAction('ACTIVATE')}>Activate</button>
                ) : (
                  <button className="btn btn-ghost" type="button" onClick={() => setPendingAction('DEACTIVATE')}>Deactivate</button>
                )}
              </div>
            </div>
          ) : null}

          {tab === 'ACCOUNTS' ? (
            <div className="mt-6 space-y-4">
              {accounts.length === 0 ? (
                <EmptyState title="No accounts yet." />
              ) : (
                accounts.map((account) => {
                  const edit = accountEdits[account.id] ?? { frozen: account.status === 'FROZEN', daily: '0', per: '0' };
                  return (
                    <div key={account.id} className="rounded-2xl border border-line p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold">{ACCOUNT_TYPE_LABEL[account.type] ?? account.type}</p>
                          <p className="text-[13px] muted tabular">{formatAccountNumber(account.number)}</p>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <StatusBadge status={edit.frozen ? 'FROZEN' : 'ACTIVE'} label={edit.frozen ? 'Frozen' : 'Active'}>
                            {edit.frozen ? 'Frozen' : 'Active'}
                          </StatusBadge>
                          <label className="flex items-center gap-2 text-[13px] muted">
                            <input
                              type="checkbox"
                              className="h-4 w-4 accent-blue"
                              checked={edit.frozen}
                              onChange={() => setFreezeTarget(account.id)}
                            />
                            Frozen
                          </label>
                        </div>
                      </div>
                      <p className="mt-3 text-lg font-bold tabular">{formatMoney(account.balanceCents)}</p>
                      <div className="mt-4 grid grid-cols-2 gap-3">
                        <Field label="Daily limit">
                          <input
                            className="input"
                            inputMode="decimal"
                            value={edit.daily}
                            onChange={(event) => setAccountEdits((current) => ({
                              ...current,
                              [account.id]: { ...edit, daily: event.target.value }
                            }))}
                          />
                        </Field>
                        <Field label="Per transaction limit">
                          <input
                            className="input"
                            inputMode="decimal"
                            value={edit.per}
                            onChange={(event) => setAccountEdits((current) => ({
                              ...current,
                              [account.id]: { ...edit, per: event.target.value }
                            }))}
                          />
                        </Field>
                      </div>
                      {edit.error ? <p className="field-error">{edit.error}</p> : null}
                      <button className="btn btn-ghost btn-sm mt-4" type="button" disabled={updatingLimits} onClick={() => saveLimits(account)}>Save limits</button>
                    </div>
                  );
                })
              )}
              <button className="btn btn-ghost" type="button" onClick={() => setCreateOpen(true)}>Create account</button>
            </div>
          ) : null}

          {tab === 'TRANSACTIONS' ? (
            <div className="mt-6">
              {transactions.length === 0 ? (
                <EmptyState title="No transactions yet." />
              ) : (
                <div className="space-y-3">
                  {transactions.slice(0, visibleTransactions).map((item) => (
                    <div key={item.id} className="rounded-2xl border border-line p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold tabular">{item.id}</p>
                          <p className="text-[13px] muted">{TRANSACTION_TYPE_LABEL[item.type] ?? item.type}</p>
                          <p className="mt-1 text-[13px] muted">{item.description}</p>
                        </div>
                        <span className="font-semibold tabular">{formatMoney(item.amountCents)}</span>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-3">
                        <span className="text-[13px] muted tabular">{formatDate(item.createdAt)}</span>
                        <StatusBadge status={item.status} label={item.status.toLowerCase()}>
                          {item.status.toLowerCase()}
                        </StatusBadge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {visibleTransactions < transactions.length ? (
                <button className="btn btn-ghost btn-sm mt-4" type="button" onClick={() => setVisibleTransactions((value) => value + 8)}>
                  Show more
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingAction)}
        title={pendingAction ? ACTION_COPY[pendingAction].title : ''}
        description={pendingAction ? ACTION_COPY[pendingAction].description : ''}
        confirmLabel={pendingAction ? ACTION_COPY[pendingAction].confirm : 'Confirm'}
        tone={pendingAction ? ACTION_COPY[pendingAction].tone : 'primary'}
        busy={updating}
        onClose={() => setPendingAction(null)}
        onConfirm={confirmStatus}
      />

      <ConfirmDialog
        open={Boolean(freezeTarget)}
        title={accountEdits[freezeTarget ?? '']?.frozen ? 'Unfreeze this account?' : 'Freeze this account?'}
        description={
          accountEdits[freezeTarget ?? '']?.frozen
            ? 'Money can leave and enter this account again.'
            : 'Money can’t leave or enter this account until you unfreeze it.'
        }
        confirmLabel={accountEdits[freezeTarget ?? '']?.frozen ? 'Unfreeze account' : 'Freeze account'}
        busy={updatingLimits}
        onClose={() => setFreezeTarget(null)}
        onConfirm={confirmFreeze}
      />

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create account">
        <div className="mt-5 space-y-4">
          <Field label="Account type">
            <Dropdown value={newAccountType} onChange={setNewAccountType} options={ACCOUNT_OPTIONS} ariaLabel="Account type" />
          </Field>
          <Field label="Optional note">
            <textarea className="input min-h-[90px] resize-y" value={newNote} onChange={(event) => setNewNote(event.target.value)} />
          </Field>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <button className="btn btn-ghost" type="button" onClick={() => setCreateOpen(false)}>Cancel</button>
          <button className="btn btn-primary" type="button" disabled={creatingAccount} onClick={createAccount}>
            {creatingAccount ? 'Creating…' : 'Create account'}
          </button>
        </div>
      </Modal>

      <TwoFactorDialog
        open={twoFactorOpen}
        busy={updatingLimits}
        previewCode={previewCode}
        error={twoFactorError}
        title="Verify account change"
        description="Enter the 6-digit code emailed to you before changing this account."
        onClose={() => {
          setTwoFactorOpen(false);
          setPendingLimitUpdate(null);
          setTwoFactorError('');
        }}
        onConfirm={confirmLimitTwoFactor}
      />
    </Drawer>
  );
}
