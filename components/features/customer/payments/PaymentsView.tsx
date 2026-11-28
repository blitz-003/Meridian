'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { parseMoneyToCents, formatAccountNumber, formatMoney } from '@/src/lib/money';
import { formatDate } from '@/src/lib/dates';
import { ACCOUNT_TYPE_LABEL } from '@/src/lib/constants';
import type { MoneyRequestDTO, TransactionDTO } from '@/src/lib/types';
import { useAppDispatch } from '@/src/app/hooks';
import { showToast } from '@/src/features/ui/uiSlice';
import { useRequestTwoFactorChallengeMutation } from '@/src/features/two-factor/api';
import { TwoFactorDialog } from '@/components/features/two-factor/TwoFactorDialog';
import {
  accountOptionLabel,
  isAccountUsable,
  parseApiError,
  todayInputValue,
  unwrapRequest,
  unwrapTransaction,
  useCustomerAccounts,
  useCustomerRequestMutation,
  useCustomerRequests,
  useCustomerTransferMutation,
  useCustomerTransactions,
  type RequestPayload,
  type TransferPayload
} from '@/components/features/customer/shared/api';
import {
  accountDisplay,
  accountTitle,
  CUSTOMER_LINKS,
  DEMO_RECIPIENTS,
  findAccount,
  sumCents
} from '@/components/features/customer/shared/data';
import {
  Card,
  CustomerDropdown,
  CustomerShell,
  StatCard,
  DarkCard,
  ErrorMessage,
  FormError,
  InfoLine,
  Modal,
  PageSection,
  ProgressMeter,
  SkeletonLine,
  SkeletonPanel,
  StatGrid,
  StatusBadge,
  TogglePair
} from '@/components/features/customer/shared/ui';

type Tab = 'transfer' | 'deposit' | 'withdraw';
type Mode = 'own' | 'customer';

function isToday(value: string) {
  const date = new Date(value);
  const now = new Date();
  return date.toDateString() === now.toDateString();
}

function LoadingStat() {
  return (
    <div className="stat-card">
      <SkeletonLine className="h-3 w-24" />
      <SkeletonLine className="mt-4 h-8 w-32" />
      <SkeletonLine className="mt-3 h-3 w-28" />
    </div>
  );
}

export default function PaymentsView() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [tab, setTab] = useState<Tab>('transfer');
  const [fromId, setFromId] = useState('');
  const [mode, setMode] = useState<Mode>('own');
  const [toId, setToId] = useState('');
  const [recipientInput, setRecipientInput] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [description, setDescription] = useState('');
  const [pin, setPin] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [reviewOpen, setReviewOpen] = useState(false);
  const [success, setSuccess] = useState<{ transaction: TransactionDTO; toLabel: string } | null>(null);
  const [extraRequests, setExtraRequests] = useState<MoneyRequestDTO[]>([]);
  const [requestAccountId, setRequestAccountId] = useState('');
  const [requestAmount, setRequestAmount] = useState('');
  const [requestDate, setRequestDate] = useState(todayInputValue);
  const [requestDescription, setRequestDescription] = useState('');
  const [requestErrors, setRequestErrors] = useState<Record<string, string>>({});
  const [twoFactorOpen, setTwoFactorOpen] = useState(false);
  const [pendingTransfer, setPendingTransfer] = useState<TransferPayload | null>(null);
  const [challengeId, setChallengeId] = useState('');
  const [previewCode, setPreviewCode] = useState('');
  const [twoFactorError, setTwoFactorError] = useState('');

  const accountsResult = useCustomerAccounts();
  const requestsResult = useCustomerRequests({ pageSize: 100 });
  const transactionsResult = useCustomerTransactions({ pageSize: 100 });
  const transferMutation = useCustomerTransferMutation();
  const requestMutation = useCustomerRequestMutation();
  const [requestChallenge] = useRequestTwoFactorChallengeMutation();

  const accounts = accountsResult.accounts;
  const usableAccounts = accounts.filter(isAccountUsable);
  const requests = [...extraRequests, ...requestsResult.requests].slice(0, 4);
  const pendingCount = requestsResult.pendingCount + extraRequests.filter((item) => item.status === 'PENDING').length;
  const fromAccount = findAccount(accounts, fromId);
  const requestAccount = findAccount(accounts, requestAccountId);
  const allFrozen = accounts.length > 0 && usableAccounts.length === 0;
  const frozen = allFrozen || Boolean(fromAccount && !isAccountUsable(fromAccount));
  const loading = accountsResult.isLoading || requestsResult.isLoading;
  const failed = accountsResult.isError || requestsResult.isError;

  const recipientDigits = recipientInput.replace(/\D/g, '');
  const recipient = recipientDigits.length === 12 ? DEMO_RECIPIENTS.find((item) => item.number === recipientDigits) : undefined;
  const recipientHint =
    recipientDigits.length === 12 ? (recipient ? `Recipient: ${recipient.name}` : 'No account found with this number.') : null;

  const sentToday = useMemo(
    () =>
      sumCents(
        transactionsResult.rows
          .filter((item) => item.direction === 'OUT' && item.status === 'COMPLETED' && isToday(item.createdAt))
          .map((item) => item.amountCents)
      ),
    [transactionsResult.rows]
  );

  const sentTodayFromAccount = useMemo(
    () =>
      sumCents(
        transactionsResult.rows
          .filter(
            (item) =>
              item.direction === 'OUT' &&
              item.status === 'COMPLETED' &&
              item.fromAccountId === fromId &&
              isToday(item.createdAt)
          )
          .map((item) => item.amountCents)
      ),
    [transactionsResult.rows, fromId]
  );

  const dailyLimit = fromAccount?.dailyLimitCents ?? 0;
  const dailyUsed = Math.min(dailyLimit, sentTodayFromAccount);
  const dailyLeft = Math.max(0, dailyLimit - dailyUsed);
  const totalBalance = sumCents(accounts.map((account) => account.balanceCents));

  useEffect(() => {
    const syncTab = () => {
      const hash = window.location.hash.replace('#', '');
      if (hash === 'deposit' || hash === 'withdraw') setTab(hash);
      else if (hash === 'transfer') setTab('transfer');
    };
    syncTab();
    window.addEventListener('hashchange', syncTab);
    return () => window.removeEventListener('hashchange', syncTab);
  }, []);

  useEffect(() => {
    if (fromId || !usableAccounts.length) return;
    setFromId(usableAccounts[0].id);
  }, [usableAccounts, fromId]);

  useEffect(() => {
    if (requestAccountId || !usableAccounts.length) return;
    setRequestAccountId(usableAccounts[0].id);
  }, [usableAccounts, requestAccountId]);

  const toOptions = accounts
    .filter((account) => account.id !== fromId)
    .map((account) => ({ value: account.id, label: accountOptionLabel(account) }));

  const retry = () => {
    accountsResult.refetch?.();
    requestsResult.refetch?.();
    transactionsResult.refetch?.();
  };

  const resetTransfer = () => {
    setMode('own');
    setToId('');
    setRecipientInput('');
    setAmountInput('');
    setDescription('');
    setPin('');
    setErrors({});
    setSuccess(null);
    setReviewOpen(false);
  };

  const targetLabel = () => {
    if (mode === 'own') return accountDisplay(findAccount(accounts, toId));
    return recipient ? `${recipient.name} · ${formatAccountNumber(recipient.number)}` : formatAccountNumber(recipientDigits);
  };

  const validateTransfer = () => {
    const next: Record<string, string> = {};
    if (mode === 'own') {
      if (!toId) next.to = 'Choose an account to send to.';
      else if (toId === fromId) next.to = 'You can’t send money to the same account.';
    } else {
      if (recipientDigits.length !== 12) next.recipient = 'Enter the 12 digit account number.';
      else if (!recipient) next.recipient = 'No account found with this number.';
    }

    const amountCents = parseMoneyToCents(amountInput);
    if (amountCents <= 0) next.amount = 'Enter an amount greater than $0.00.';
    else if (fromAccount && amountCents > fromAccount.perTransferLimitCents)
      next.amount = `The limit per transfer is ${formatMoney(fromAccount.perTransferLimitCents)}.`;
    else if (fromAccount && amountCents > Math.max(0, fromAccount.availableCents - fromAccount.minimumBalanceCents))
      next.amount = `Not enough available balance. You can send up to ${formatMoney(
        Math.max(0, fromAccount.availableCents - fromAccount.minimumBalanceCents)
      )}.`;
    else if (fromAccount && amountCents > dailyLeft)
      next.amount = `This passes your daily limit. You have ${formatMoney(dailyLeft)} left today.`;

    if (!/^\d{4}$/.test(pin)) next.pin = 'Enter your 4 digit PIN.';
    else if (pin !== '1234') next.pin = 'That PIN is incorrect.';
    if (frozen) next.from = 'This account is frozen. You can’t send money from it.';

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const completeTransfer = async (payload: TransferPayload) => {
    try {
      const result = await transferMutation.trigger(payload).unwrap();
      const transaction = unwrapTransaction(result) ?? ({
        id: 'TXN-PENDING',
        reference: '',
        type: 'FUND_TRANSFER',
        status: 'COMPLETED',
        amountCents: payload.amountCents,
        feeCents: 0,
        description: payload.description,
        createdAt: new Date().toISOString(),
        fromAccountId: payload.fromAccountId,
        fromAccountNumber: fromAccount?.number ?? '',
        toAccountId: payload.toAccountId,
        toAccountNumber: payload.recipientAccountNumber,
        direction: 'OUT',
        failureReason: null,
        reversedAt: null
      } satisfies TransactionDTO);
      setSuccess({ transaction, toLabel: targetLabel() });
      setReviewOpen(false);
      setTwoFactorOpen(false);
      setPendingTransfer(null);
      setTwoFactorError('');
      dispatch(showToast('Transfer completed'));
      accountsResult.refetch?.();
      transactionsResult.refetch?.();
      requestsResult.refetch?.();
    } catch (error) {
      const parsed = parseApiError(error);
      setReviewOpen(false);
      setTwoFactorError(parsed.message);
      const fieldErrors: Record<string, string> = {};
      Object.entries(parsed.fieldErrors).forEach(([key, value]) => {
        const normalized = key.includes('pin') ? 'pin' : key.includes('recipient') ? 'recipient' : key.includes('amount') ? 'amount' : key;
        fieldErrors[normalized] = value;
      });
      setErrors((current) => ({ ...current, ...fieldErrors }));
      dispatch(showToast('Something went wrong. Nothing was sent.', 'error'));
    }
  };

  const sendTransfer = async () => {
    if (!fromAccount) return;
    const amountCents = parseMoneyToCents(amountInput);
    const payload: TransferPayload = {
      fromAccountId: fromAccount.id,
      mode: mode === 'own' ? 'OWN_ACCOUNT' : 'OTHER_ACCOUNT',
      toAccountId: mode === 'own' ? toId : null,
      recipientAccountNumber: mode === 'customer' ? recipientDigits : null,
      amountCents,
      description,
      pin
    };
    try {
      const challenge = await requestChallenge({ action: 'TRANSFER', payload: { amountCents } }).unwrap();
      if (!challenge.required) {
        await completeTransfer(payload);
        return;
      }
      setChallengeId(challenge.challengeId ?? '');
      setPreviewCode(challenge.previewCode ?? '');
      setTwoFactorError('');
      setPendingTransfer(payload);
      setTwoFactorOpen(true);
    } catch {
      dispatch(showToast('Could not start verification. Nothing was sent.', 'error'));
    }
  };

  const confirmTwoFactor = async (code: string) => {
    if (!pendingTransfer || !challengeId) return;
    await completeTransfer({ ...pendingTransfer, twoFactor: { challengeId, code } });
  };

  const submitRequest = async () => {
    const account = requestAccount;
    const amountCents = parseMoneyToCents(requestAmount);
    const next: Record<string, string> = {};
    if (amountCents <= 0) next.amount = 'Enter an amount greater than $0.00.';
    if (tab === 'withdraw' && account) {
      const cap = Math.max(0, account.availableCents - account.minimumBalanceCents);
      if (amountCents > cap) next.amount = `You can request up to ${formatMoney(cap)} from this account.`;
    }
    setRequestErrors(next);
    if (Object.keys(next).length || !account) return;

    const payload: RequestPayload = {
      type: tab === 'deposit' ? 'DEPOSIT' : 'WITHDRAWAL',
      accountId: account.id,
      amountCents,
      requestDate,
      description: requestDescription
    };
    try {
      const created = unwrapRequest(await requestMutation.trigger(payload).unwrap());
      const fallback: MoneyRequestDTO = {
        id: `REQ-${Date.now()}`,
        reference: `REQ-${Date.now()}`,
        type: payload.type,
        status: 'PENDING',
        customerId: account.customerId,
        customerName: account.customerName,
        accountId: account.id,
        accountNumber: account.number,
        accountType: account.type,
        amountCents,
        requestDate,
        description: requestDescription,
        decidedByUserId: null,
        decisionReason: null,
        createdAt: new Date().toISOString()
      };
      setExtraRequests((current) => [created ?? fallback, ...current].slice(0, 10));
      setRequestAmount('');
      setRequestDescription('');
      setRequestErrors({});
      dispatch(showToast(`${tab === 'deposit' ? 'Deposit' : 'Withdrawal'} request submitted for approval`));
      requestsResult.refetch?.();
    } catch (error) {
      const parsed = parseApiError(error);
      setRequestErrors(parsed.fieldErrors);
      dispatch(showToast('Something went wrong. Nothing was sent.', 'error'));
    }
  };

  const pageLinks = [
    { label: 'Transfer', onClick: () => setTab('transfer'), active: tab === 'transfer' },
    { label: 'Deposit', onClick: () => setTab('deposit'), active: tab === 'deposit' },
    { label: 'Withdraw', onClick: () => setTab('withdraw'), active: tab === 'withdraw' }
  ];

  return (
    <CustomerShell
      links={CUSTOMER_LINKS}
      current="/customer/payments"
      pageLinks={pageLinks}
      action={
        <button type="button" className="btn btn-primary" onClick={() => router.push('/customer/transactions')}>
          History
        </button>
      }
    >
      <div className="mb-8">
        <h1 className="text-[32px] font-bold leading-tight tracking-tight">Payments</h1>
        <p className="mt-1 text-[17px] text-ink-muted">Send money, or request a deposit or withdrawal.</p>
      </div>

      {frozen ? (
        <div className="mb-4 rounded-option bg-[#fdf2dc] px-4 py-3 text-[14px] text-[#8a5a00]">
          This account is frozen. You can see your balance but can’t send money. Contact the bank for help.
        </div>
      ) : null}

      {failed ? (
        <div className="mb-4">
          <ErrorMessage message="We couldn’t load your payments" onRetry={retry} />
        </div>
      ) : null}

      <StatGrid>
        {loading ? (
          <>
            <LoadingStat /><LoadingStat /><LoadingStat /><LoadingStat />
          </>
        ) : (
          <>
            <StatCard label="Total balance" value={formatMoney(totalBalance)} caption="All accounts" />
            <StatCard label="Sent today" value={formatMoney(sentToday)} caption="Transfers out" />
            <StatCard label="Daily limit left" value={formatMoney(dailyLeft)} caption="Resets at midnight" />
            <StatCard label="Pending requests" value={String(pendingCount)} caption="Awaiting approval" />
          </>
        )}
      </StatGrid>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[1.5fr_1fr]">
        <Card className="p-6">
          {success ? (
            <div className="animate-[cardReveal_.6s_var(--ease)_both] py-4 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-tint text-[26px] font-bold text-blue-dark">
                ✓
              </div>
              <h2 className="mt-4 text-[22px] font-bold">Transfer completed</h2>
              <p className="mt-2 text-ink-muted">
                {formatMoney(Math.abs(success.transaction.amountCents))} is on its way to {success.toLabel}.
              </p>
              <div className="mx-auto mt-6 max-w-md text-left">
                <InfoLine label="Transaction ID" value={success.transaction.id} />
                <InfoLine label="From" value={formatAccountNumber(success.transaction.fromAccountNumber ?? '')} />
                <InfoLine label="To" value={success.toLabel} />
                <InfoLine label="Date" value={formatDate(success.transaction.createdAt)} />
                <InfoLine label="Status" value={<StatusBadge status={success.transaction.status} />} />
              </div>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button type="button" className="btn btn-primary" onClick={resetTransfer}>New transfer</button>
                <button type="button" className="btn btn-ghost" onClick={() => router.push('/customer/transactions')}>
                  View transactions
                </button>
              </div>
            </div>
          ) : tab === 'transfer' ? (
            <div className="animate-[cardReveal_.6s_var(--ease)_both]">
              <h2 className="text-[22px] font-bold">Transfer money</h2>
              <p className="mt-1.5 text-[15px] text-ink-muted">
                Move money between your accounts or send it to another Meridian customer.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-4">
                <div>
                  <label className="mb-1.5 block text-[13px] font-semibold text-ink-soft">From account</label>
                  <CustomerDropdown
                    value={fromId}
                    onChange={(value) => {
                      const account = findAccount(accounts, value);
                      if (account && !isAccountUsable(account)) return;
                      setFromId(value);
                      setToId('');
                    }}
                    options={accounts.map((account) => ({ value: account.id, label: accountOptionLabel(account, true) }))}
                    className="w-full"
                  />
                  <FormError message={errors.from} />
                </div>

                <div>
                  <TogglePair<Mode>
                    value={mode}
                    onChange={(value) => {
                      setMode(value);
                      setErrors({});
                    }}
                    options={[
                      { value: 'own', label: 'My accounts' },
                      { value: 'customer', label: 'Another customer' }
                    ]}
                  />
                </div>

                {mode === 'own' ? (
                  <div>
                    <label className="mb-1.5 block text-[13px] font-semibold text-ink-soft">To account</label>
                    <CustomerDropdown
                      value={toId}
                      onChange={setToId}
                      options={toOptions}
                      placeholder="Choose an account"
                      className="w-full"
                    />
                    <FormError message={errors.to} />
                  </div>
                ) : (
                  <div>
                    <label className="mb-1.5 block text-[13px] font-semibold text-ink-soft">Recipient account number</label>
                    <input
                      className={`input ${errors.recipient ? 'input-error' : ''}`}
                      inputMode="numeric"
                      placeholder="12 digit account number"
                      value={recipientInput}
                      onChange={(event) => setRecipientInput(event.target.value.replace(/[^\d\s]/g, '').slice(0, 14))}
                    />
                    {recipientHint ? <p className="mt-1.5 text-[13px] text-ink-muted">{recipientHint}</p> : null}
                    <FormError message={errors.recipient} />
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-[13px] font-semibold text-ink-soft">Amount</label>
                  <input
                    className={`input tabular ${errors.amount ? 'input-error' : ''}`}
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={amountInput}
                    onChange={(event) => setAmountInput(event.target.value)}
                  />
                  <FormError message={errors.amount} />
                </div>

                <div>
                  <label className="mb-1.5 block text-[13px] font-semibold text-ink-soft">Description</label>
                  <input
                    className="input"
                    maxLength={60}
                    placeholder="What is this for?"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[13px] font-semibold text-ink-soft">Transaction PIN</label>
                  <input
                    className={`input tabular ${errors.pin ? 'input-error' : ''}`}
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="4 digits"
                    value={pin}
                    onChange={(event) => setPin(event.target.value.replace(/\D/g, ''))}
                  />
                  <p className="mt-1.5 text-[13px] text-ink-muted">Demo PIN: 1234</p>
                  <FormError message={errors.pin} />
                </div>
              </div>

              <button
                type="button"
                className="btn btn-primary mt-4 px-7"
                disabled={allFrozen}
                onClick={() => {
                  if (validateTransfer()) setReviewOpen(true);
                }}
              >
                Review transfer
              </button>
            </div>
          ) : (
            <div className="animate-[cardReveal_.6s_var(--ease)_both]">
              <h2 className="text-[22px] font-bold">{tab === 'deposit' ? 'Request a deposit' : 'Request a withdrawal'}</h2>
              <p className="mt-1.5 text-[15px] text-ink-muted">
                {tab === 'deposit'
                  ? 'A staff member or admin approves deposits before your balance changes.'
                  : 'Withdrawals stay pending until a staff member or admin approves them.'}
              </p>
              <div className="mt-6 grid grid-cols-1 gap-4">
                <div>
                  <label className="mb-1.5 block text-[13px] font-semibold text-ink-soft">Account</label>
                  <CustomerDropdown
                    value={requestAccountId}
                    onChange={setRequestAccountId}
                    options={usableAccounts.map((account) => ({ value: account.id, label: accountOptionLabel(account, true) }))}
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[13px] font-semibold text-ink-soft">Amount</label>
                  <input
                    className={`input tabular ${requestErrors.amount ? 'input-error' : ''}`}
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={requestAmount}
                    onChange={(event) => setRequestAmount(event.target.value)}
                  />
                  <FormError message={requestErrors.amount} />
                </div>
                <div>
                  <label className="mb-1.5 block text-[13px] font-semibold text-ink-soft">Request date</label>
                  <input
                    className="input"
                    type="date"
                    value={requestDate}
                    onChange={(event) => setRequestDate(event.target.value)}
                  />
                  <FormError message={requestErrors.requestDate} />
                </div>
                <div>
                  <label className="mb-1.5 block text-[13px] font-semibold text-ink-soft">Description</label>
                  <input
                    className="input"
                    placeholder="Optional note for the approver"
                    value={requestDescription}
                    onChange={(event) => setRequestDescription(event.target.value)}
                  />
                  <FormError message={requestErrors.description} />
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary mt-4 px-7"
                disabled={requestMutation.isLoading || !requestAccount}
                onClick={submitRequest}
              >
                {requestMutation.isLoading ? 'Submitting…' : 'Submit request'}
              </button>
            </div>
          )}
        </Card>

        <div className="flex flex-col gap-4">
          {loading ? (
            <SkeletonPanel lines={5} className="p-6" />
          ) : (
            <DarkCard
              label="Available to send"
              value={formatMoney(fromAccount?.balanceCents ?? 0)}
              caption={fromAccount ? accountTitle(fromAccount) : 'No account selected'}
            >
              <div className="mt-5 border-t border-white/15 pt-3">
                <div className="divider-row border-0 p-0">
                  <span className="text-[13px] text-muted-d">Account</span>
                  <span className="tabular text-sm font-semibold text-white">
                    {fromAccount ? formatAccountNumber(fromAccount.number) : '—'}
                  </span>
                </div>
              </div>
            </DarkCard>
          )}

          <PageSection title="Limits and fees">
            {loading ? (
              <SkeletonPanel lines={4} />
            ) : (
              <>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-ink-muted">Daily limit</span>
                  <span className="tabular font-semibold">{formatMoney(dailyLimit)}</span>
                </div>
                <div className="mt-2">
                  <ProgressMeter value={dailyLimit > 0 ? Math.min(100, (dailyUsed / dailyLimit) * 100) : 0} />
                </div>
                <div className="mt-3">
                  <InfoLine label="Per transfer" value={formatMoney(fromAccount?.perTransferLimitCents ?? 0)} />
                  <InfoLine label="Fee" value={formatMoney(0)} />
                  <InfoLine label="Minimum balance" value={formatMoney(fromAccount?.minimumBalanceCents ?? 0)} />
                </div>
              </>
            )}
          </PageSection>

          <PageSection title="My requests">
            {loading ? (
              <SkeletonPanel lines={3} />
            ) : requests.length ? (
              <div>
                {requests.map((request) => (
                  <div key={request.id} className="info-row items-center">
                    <div>
                      <p className="font-semibold text-ink">
                        {request.type === 'DEPOSIT' ? 'Deposit' : 'Withdrawal'} {formatMoney(request.amountCents)}
                      </p>
                      <p className="mt-0.5 text-[13px] text-ink-muted">
                        {ACCOUNT_TYPE_LABEL[request.accountType] ?? request.accountType} · {formatDate(request.requestDate)}
                      </p>
                    </div>
                    <StatusBadge status={request.status} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-3 text-center text-ink-muted">No requests yet.</p>
            )}
          </PageSection>
        </div>
      </div>

      <Modal
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        title="Confirm transfer"
        footer={
          <div className="flex justify-end gap-3">
            <button type="button" className="btn btn-ghost" onClick={() => setReviewOpen(false)}>Cancel</button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={transferMutation.isLoading}
              onClick={sendTransfer}
            >
              {transferMutation.isLoading ? 'Sending…' : 'Send money'}
            </button>
          </div>
        }
      >
        <p className="text-ink-muted">Check the details. A completed transfer can’t be undone.</p>
        <div className="mt-5">
          <InfoLine label="From" value={accountDisplay(fromAccount)} />
          <InfoLine label="To" value={targetLabel()} />
          <InfoLine label="Amount" value={formatMoney(parseMoneyToCents(amountInput))} />
          <InfoLine label="Fee" value={formatMoney(0)} />
          <InfoLine label="Total" value={formatMoney(parseMoneyToCents(amountInput))} />
        </div>
      </Modal>

      <TwoFactorDialog
        open={twoFactorOpen}
        busy={transferMutation.isLoading}
        previewCode={previewCode}
        error={twoFactorError}
        onClose={() => {
          setTwoFactorOpen(false);
          setPendingTransfer(null);
          setTwoFactorError('');
        }}
        onConfirm={confirmTwoFactor}
      />
    </CustomerShell>
  );
}
