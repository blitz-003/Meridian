'use client';

import { useState } from 'react';
import { useAppDispatch } from '@/src/app/hooks';
import { showToast } from '@/src/features/ui/uiSlice';
import { useRequestTwoFactorChallengeMutation } from '@/src/features/two-factor/api';
import { TwoFactorDialog } from '@/components/features/two-factor/TwoFactorDialog';
import { formatDate } from '@/src/lib/dates';
import { formatAccountNumber, formatMoney } from '@/src/lib/money';
import { TRANSACTION_TYPE_LABEL } from '@/src/lib/constants';
import type { AccountDTO, FlagDTO, TransactionDTO } from '@/src/lib/types';
import { useClearFlagMutationAction, useFlagDetail, useReverseTransactionMutationAction } from './api';
import { flagReasonLabel } from './constants';
import { Drawer, Modal, SkeletonBlock, StatusBadge } from './ui';

export type FlagAction = 'clear' | 'reverse' | 'freeze';

type Props = {
  flagId: string | null;
  fallback?: FlagDTO | null;
  allFlags: FlagDTO[];
  accounts: AccountDTO[];
  onClose: () => void;
  onAction: (flag: FlagDTO, action: FlagAction) => void;
};

type HistoryCarrier = FlagDTO & {
  customerHistory?: TransactionDTO[];
  recentTransactions?: TransactionDTO[];
  history?: TransactionDTO[];
};

export default function FlagDrawer({ flagId, fallback, allFlags, accounts, onClose, onAction }: Props) {
  const dispatch = useAppDispatch();
  const { flag: detail, isLoading } = useFlagDetail(flagId ?? undefined);
  const clearFlag = useClearFlagMutationAction();
  const reverseTransaction = useReverseTransactionMutationAction();
  const [confirm, setConfirm] = useState<FlagAction | null>(null);
  const [working, setWorking] = useState(false);
  const [requestChallenge] = useRequestTwoFactorChallengeMutation();
  const [twoFactorOpen, setTwoFactorOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<FlagAction | null>(null);
  const [challengeId, setChallengeId] = useState('');
  const [previewCode, setPreviewCode] = useState('');
  const [twoFactorError, setTwoFactorError] = useState('');

  const flag = (detail ?? fallback) as FlagDTO | null;
  const open = Boolean(flagId && flag);
  const extras = flag as HistoryCarrier | null;
  const history = extras?.customerHistory ??
    extras?.recentTransactions ??
    extras?.history ??
    allFlags
      .filter((item) => item.transaction.customerName === flag?.transaction.customerName && item.id !== flag?.id)
      .slice(0, 3)
      .map((item) => item.transaction);

  const performAction = async (action: FlagAction, twoFactor?: { challengeId: string; code: string }) => {
    if (!flag) return;
    if (action === 'clear') {
      await clearFlag.trigger({ id: flag.id }).unwrap();
    } else if (action === 'reverse') {
      await reverseTransaction.trigger({ id: flag.id, transactionId: flag.transactionId, twoFactor }).unwrap();
    } else {
      const accountId = flag.transaction.fromAccountId ?? flag.transaction.toAccountId;
      if (!accountId) throw new Error('Account unavailable');
      const account = accounts.find((item) => item.id === accountId);
      const response = await fetch(`/api/accounts/${accountId}/limits`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dailyLimitCents: account?.dailyLimitCents ?? 0,
          perTransferLimitCents: account?.perTransferLimitCents ?? 0,
          frozen: true,
          twoFactor
        })
      });
      if (!response.ok) throw new Error('Freeze failed');
    }
    onAction(flag, action);
    setConfirm(null);
    setTwoFactorOpen(false);
    setPendingAction(null);
    setTwoFactorError('');
    onClose();
  };

  const confirmAction = async () => {
    if (!flag || !confirm) return;
    setWorking(true);
    try {
      if (confirm === 'clear') {
        await performAction('clear');
        return;
      }
      const accountId = flag.transaction.fromAccountId ?? flag.transaction.toAccountId;
      if (confirm === 'freeze' && !accountId) throw new Error('Account unavailable');
      const account = accounts.find((item) => item.id === accountId);
      const payload = confirm === 'reverse'
        ? { transactionId: flag.transactionId }
        : {
            accountId,
            dailyLimitCents: account?.dailyLimitCents ?? 0,
            perTransferLimitCents: account?.perTransferLimitCents ?? 0,
            frozen: true
          };
      const challenge = await requestChallenge({
        action: confirm === 'reverse' ? 'TRANSACTION_REVERSAL' : 'ACCOUNT_LIMITS',
        payload
      }).unwrap();
      if (!challenge.required) {
        await performAction(confirm);
        return;
      }
      setChallengeId(challenge.challengeId ?? '');
      setPreviewCode(challenge.previewCode ?? '');
      setTwoFactorError('');
      setPendingAction(confirm);
      setConfirm(null);
      setTwoFactorOpen(true);
    } catch {
      dispatch(showToast('Could not start verification. Nothing was changed.', 'error'));
    } finally {
      setWorking(false);
    }
  };

  const confirmTwoFactor = async (code: string) => {
    if (!pendingAction || !challengeId) return;
    setWorking(true);
    try {
      await performAction(pendingAction, { challengeId, code });
    } catch (error) {
      const detail = error as { data?: { error?: { message?: string } } };
      setTwoFactorError(detail?.data?.error?.message ?? '');
      dispatch(showToast('Something went wrong. Nothing was changed.', 'error'));
    } finally {
      setWorking(false);
    }
  };

  const titles: Record<FlagAction, string> = {
    clear: 'Clear this flag?',
    reverse: 'Reverse this transaction?',
    freeze: 'Freeze this account?'
  };
  const descriptions: Record<FlagAction, string> = {
    clear: 'The transaction is treated as normal.',
    reverse: 'The money goes back to the sender. The original record stays in the history with the status Reversed.',
    freeze: 'Money can’t leave or enter it until you unfreeze it.'
  };

  return (
    <>
      <Drawer open={open} onClose={onClose} title="Flag review">
        {!flag || isLoading ? (
          <div className="space-y-4">
            <SkeletonBlock className="skeleton h-8 w-2/3" />
            <SkeletonBlock className="skeleton h-[480px] w-full" />
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold">{flag.transaction.customerName ?? 'Customer'}</h2>
                <p className="mt-1 text-sm muted">{flagReasonLabel[flag.reason] ?? flag.reason}</p>
              </div>
              <StatusBadge status={flag.status === 'CLEARED' ? 'COMPLETED' : 'PENDING'} label={flag.status} />
            </div>

            <section>
              <h3 className="mb-3 text-[15px] font-bold">Transaction</h3>
              <div className="info-row">
                <span className="info-label">Transaction ID</span>
                <span className="info-value">{flag.transaction.id}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Type</span>
                <span className="info-value">{TRANSACTION_TYPE_LABEL[flag.transaction.type] ?? flag.transaction.type}</span>
              </div>
              <div className="info-row">
                <span className="info-label">From</span>
                <span className="info-value">
                  {flag.transaction.fromAccountNumber ? formatAccountNumber(flag.transaction.fromAccountNumber) : '—'}
                </span>
              </div>
              <div className="info-row">
                <span className="info-label">To</span>
                <span className="info-value">
                  {flag.transaction.toAccountNumber ? formatAccountNumber(flag.transaction.toAccountNumber) : '—'}
                </span>
              </div>
              <div className="info-row">
                <span className="info-label">Amount</span>
                <span className="info-value">{formatMoney(flag.transaction.amountCents)}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Date</span>
                <span className="info-value">{formatDate(flag.transaction.createdAt, 'dd MMM yyyy, HH:mm')}</span>
              </div>
              <p className="mt-3 text-sm text-ink-soft">{flag.transaction.description}</p>
            </section>

            <section>
              <h3 className="mb-3 text-[15px] font-bold">Flag</h3>
              <div className="info-row">
                <span className="info-label">Reason</span>
                <span className="info-value">{flagReasonLabel[flag.reason] ?? flag.reason}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Flagged by</span>
                <span className="info-value">{flag.flaggedBy ?? (flag.source === 'AUTOMATIC' ? 'Automatic rule' : 'Staff')}</span>
              </div>
              <div className="mt-4 rounded-card bg-canvas p-4 text-sm text-ink-soft">
                {flag.note || 'No note was added with this flag.'}
              </div>
            </section>

            <section>
              <h3 className="mb-3 text-[15px] font-bold">Customer’s recent history</h3>
              {history.length ? (
                <div className="space-y-2">
                  {history.slice(0, 3).map((transaction) => (
                    <div key={transaction.id} className="flex items-center justify-between gap-3 text-sm">
                      <span className="min-w-0">
                        <span className="block truncate">{transaction.description}</span>
                        <span className="block text-[13px] muted">{formatDate(transaction.createdAt)}</span>
                      </span>
                      <span className="font-semibold tabular">{formatMoney(transaction.amountCents)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm muted">No recent activity.</p>
              )}
            </section>

            {flag.status === 'OPEN' ? (
              <section className="space-y-3 border-t border-line pt-5">
                <button className="btn btn-primary w-full" type="button" onClick={() => setConfirm('clear')}>
                  Clear flag
                </button>
                <button className="btn btn-ghost w-full" type="button" onClick={() => setConfirm('reverse')}>
                  Reverse transaction
                </button>
                <button className="btn btn-danger w-full" type="button" onClick={() => setConfirm('freeze')}>
                  Freeze account
                </button>
              </section>
            ) : (
              <p className="border-t border-line pt-5 text-sm muted">This flag has already been cleared.</p>
            )}
          </div>
        )}
      </Drawer>

      <Modal open={Boolean(confirm)} onClose={() => setConfirm(null)} title={confirm ? titles[confirm] : ''}>
        <div>
          <p className="text-sm text-ink-soft">{confirm ? descriptions[confirm] : ''}</p>
          <div className="mt-6 flex justify-end gap-3">
            <button className="btn btn-ghost" type="button" onClick={() => setConfirm(null)}>
              Cancel
            </button>
            <button
              className={confirm === 'freeze' ? 'btn btn-danger' : 'btn btn-primary'}
              type="button"
              disabled={working}
              onClick={confirmAction}
            >
              Confirm
            </button>
          </div>
        </div>
      </Modal>

      <TwoFactorDialog
        open={twoFactorOpen}
        busy={working}
        previewCode={previewCode}
        error={twoFactorError}
        title="Verify high-risk action"
        description="Enter the 6-digit code emailed to you before continuing."
        onClose={() => {
          setTwoFactorOpen(false);
          setPendingAction(null);
          setTwoFactorError('');
        }}
        onConfirm={confirmTwoFactor}
      />
    </>
  );
}
