'use client';

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@/src/app/hooks';
import { showToast } from '@/src/features/ui/uiSlice';
import { useGetApprovalStatsQuery } from '@/src/features/stats/api';
import { useRequestTwoFactorChallengeMutation } from '@/src/features/two-factor/api';
import { TwoFactorDialog } from '@/components/features/two-factor/TwoFactorDialog';
import type { FlagDTO, LoanDTO, MoneyRequestDTO } from '@/src/lib/types';
import {
  useApprovalsData,
  useLoanDecisionMutation,
  useRequestDecisionMutation
} from './api';
import {
  initialFlagFilters,
  initialLoanFilters,
  initialRequestFilters,
  isOpenLoan,
  normalizeType,
  type FlagFilters,
  type LoanFilters,
  type RequestFilters
} from './constants';
import { downloadCsv } from './csv';
import FlagSection from './FlagSection';
import type { FlagAction } from './FlagDrawer';
import LoanSection from './LoanSection';
import RequestSection from './RequestSection';
import {
  dispatchApprovalCounts,
  parseApprovalTab,
  useApprovalExportSignal,
  useApprovalTabSignal
} from './navigation';
import { Card, ErrorBanner, PageHeader, StatCard } from './ui';

type Decision = 'APPROVE' | 'REJECT';

type LoanOverrides = Record<string, Partial<LoanDTO>>;
type RequestOverrides = Record<string, Partial<MoneyRequestDTO>>;
type FlagOverrides = Record<string, Partial<FlagDTO>>;

function Reveal({ index, children }: { index: number; children: ReactNode }) {
  return (
    <div className="reveal" style={{ animationDelay: `${index * 0.1}s` }}>
      {children}
    </div>
  );
}

export default function ApprovalWorkspace() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const { tab, setTab } = useApprovalTabSignal('loans');
  const searchParams = useSearchParams();
  const exportSignal = useApprovalExportSignal();
  const data = useApprovalsData(tab);
  const { data: approvalStats } = useGetApprovalStatsQuery();
  const loanDecision = useLoanDecisionMutation();
  const requestDecision = useRequestDecisionMutation();
  const [requestChallenge] = useRequestTwoFactorChallengeMutation();
  const [twoFactorOpen, setTwoFactorOpen] = useState(false);
  const [pendingLoanDecision, setPendingLoanDecision] = useState<{ loan: LoanDTO; decision: Decision; reason?: string } | null>(null);
  const [challengeId, setChallengeId] = useState('');
  const [previewCode, setPreviewCode] = useState('');
  const [twoFactorError, setTwoFactorError] = useState('');

  useEffect(() => {
    const tabParam = parseApprovalTab(searchParams.get('tab'));
    if (tabParam) setTab(tabParam);
  }, [searchParams, setTab]);

  const [loanFilters, setLoanFilters] = useState<LoanFilters>(initialLoanFilters);
  const [requestFilters, setRequestFilters] = useState<RequestFilters>(initialRequestFilters);
  const [flagFilters, setFlagFilters] = useState<FlagFilters>(initialFlagFilters);
  const [loanOverrides, setLoanOverrides] = useState<LoanOverrides>({});
  const [requestOverrides, setRequestOverrides] = useState<RequestOverrides>({});
  const [flagOverrides, setFlagOverrides] = useState<FlagOverrides>({});

  const loans = useMemo(
    () => data.loans.map((loan) => ({ ...loan, ...loanOverrides[loan.id] })),
    [data.loans, loanOverrides]
  );
  const requests = useMemo(
    () => data.requests.map((request) => ({ ...request, ...requestOverrides[request.id] })),
    [data.requests, requestOverrides]
  );
  const flags = useMemo(
    () => data.flags.map((flag) => ({ ...flag, ...flagOverrides[flag.id] })),
    [data.flags, flagOverrides]
  );

  const filteredLoans = useMemo(() => {
    const search = loanFilters.search.trim().toLowerCase();
    return loans.filter((loan) => {
      const matchesSearch = !search || loan.customerName.toLowerCase().includes(search);
      const matchesStatus =
        loanFilters.status === 'ALL' ||
        (loanFilters.status === 'OPEN' ? isOpenLoan(loan.status) : loan.status === loanFilters.status);
      const matchesType = loanFilters.type === 'ALL' || normalizeType(loan.type) === loanFilters.type;
      return matchesSearch && matchesStatus && matchesType;
    });
  }, [loans, loanFilters]);

  const filteredRequests = useMemo(() => {
    const search = requestFilters.search.trim().toLowerCase();
    return requests.filter((request) => {
      const matchesSearch = !search || request.customerName.toLowerCase().includes(search);
      const matchesType = requestFilters.type === 'ALL' || request.type === requestFilters.type;
      const matchesStatus = requestFilters.status === 'ALL' || request.status === requestFilters.status;
      return matchesSearch && matchesType && matchesStatus;
    });
  }, [requests, requestFilters]);

  const filteredFlags = useMemo(() => {
    const search = flagFilters.search.trim().toLowerCase();
    return flags.filter((flag) => {
      const matchesSearch = !search || flag.transaction.id.toLowerCase().includes(search);
      const matchesReason = flagFilters.reason === 'ALL' || flag.reason === flagFilters.reason;
      const matchesSource =
        flagFilters.source === 'ANY' ||
        (flagFilters.source === 'STAFF' ? flag.source === 'STAFF' : flag.source === 'AUTOMATIC');
      return matchesSearch && matchesReason && matchesSource;
    });
  }, [flags, flagFilters]);

  const counts = useMemo(
    () => ({
      loans: approvalStats?.pendingLoans ?? loans.filter((loan) => isOpenLoan(loan.status)).length,
      requests: approvalStats?.pendingRequests ?? requests.filter((request) => request.status === 'PENDING').length,
      flagged: approvalStats?.flagged ?? flags.filter((flag) => flag.status === 'OPEN').length,
      approvedThisMonth: approvalStats?.approvedThisMonth ?? 0
    }),
    [approvalStats, loans, requests, flags]
  );

  useEffect(() => {
    dispatchApprovalCounts(counts);
  }, [counts]);

  const refetchApprovals = data.refetch;
  const retry = useCallback(() => {
    void refetchApprovals?.();
  }, [refetchApprovals]);

  const exportCurrent = useCallback(() => {
    if (tab === 'loans') {
      downloadCsv(
        'approvals-loans.csv',
        ['Applicant', 'Type', 'Amount', 'Duration', 'Applied', 'Staff note', 'Status'],
        filteredLoans.map((loan) => [
          loan.customerName,
          loan.type,
          (loan.requestedAmountCents / 100).toFixed(2),
          `${loan.months} months`,
          loan.createdAt,
          loan.notes?.[loan.notes.length - 1]?.body ?? (loan as LoanDTO & { staffNote?: string }).staffNote ?? '',
          loan.status
        ])
      );
    } else if (tab === 'requests') {
      downloadCsv(
        'approvals-requests.csv',
        ['Request', 'Customer', 'Type', 'Account', 'Amount', 'Requested', 'Note', 'Status'],
        filteredRequests.map((request) => [
          request.reference,
          request.customerName,
          request.type,
          request.accountNumber,
          (request.amountCents / 100).toFixed(2),
          request.requestDate,
          request.description ?? '',
          request.status
        ])
      );
    } else {
      downloadCsv(
        'approvals-flagged.csv',
        ['Transaction ID', 'Customer', 'Reason', 'Flagged by', 'Amount', 'Date', 'Status'],
        filteredFlags.map((flag) => [
          flag.transaction.id,
          flag.transaction.customerName ?? '',
          flag.reason,
          flag.flaggedBy ?? flag.source,
          (flag.transaction.amountCents / 100).toFixed(2),
          flag.transaction.createdAt,
          flag.status
        ])
      );
    }
  }, [tab, filteredLoans, filteredRequests, filteredFlags]);

  useEffect(() => {
    if (exportSignal > 0) exportCurrent();
  }, [exportSignal, exportCurrent]);

  const applyLoanDecision = async (
    loan: LoanDTO,
    decision: Decision,
    reason?: string,
    twoFactor?: { challengeId: string; code: string }
  ) => {
    try {
      await loanDecision.trigger({ id: loan.id, decision, reason, twoFactor }).unwrap();
      setLoanOverrides((current) => ({
        ...current,
        [loan.id]: {
          status: decision === 'APPROVE' ? 'ACTIVE' : 'REJECTED',
          rejectionReason: decision === 'REJECT' ? reason ?? null : null,
          decidedAt: new Date().toISOString(),
          decidedByUserId: user?.id ?? null
        }
      }));
      setTwoFactorOpen(false);
      setPendingLoanDecision(null);
      setTwoFactorError('');
      dispatch(showToast(decision === 'APPROVE' ? 'Loan approved. Customer notified.' : 'Application rejected. Customer notified.'));
      retry();
    } catch (error) {
      const detail = error as { data?: { error?: { message?: string } } };
      setTwoFactorError(detail?.data?.error?.message ?? '');
      dispatch(showToast('Something went wrong. Nothing was changed.', 'error'));
    }
  };

  const handleLoanDecided = async (loan: LoanDTO, decision: Decision, reason?: string) => {
    const payload = { loanId: loan.id, decision };
    try {
      const challenge = await requestChallenge({ action: 'LOAN_DECISION', payload }).unwrap();
      if (!challenge.required) {
        await applyLoanDecision(loan, decision, reason);
        return;
      }
      setChallengeId(challenge.challengeId ?? '');
      setPreviewCode(challenge.previewCode ?? '');
      setTwoFactorError('');
      setPendingLoanDecision({ loan, decision, reason });
      setTwoFactorOpen(true);
    } catch {
      dispatch(showToast('Could not start verification. Nothing was changed.', 'error'));
    }
  };

  const confirmLoanTwoFactor = async (code: string) => {
    if (!pendingLoanDecision || !challengeId) return;
    await applyLoanDecision(pendingLoanDecision.loan, pendingLoanDecision.decision, pendingLoanDecision.reason, { challengeId, code });
  };

  const handleRequestDecided = async (request: MoneyRequestDTO, decision: Decision, reason?: string) => {
    try {
      await requestDecision
        .trigger({ id: request.id, decision, reason })
        .unwrap();
      setRequestOverrides((current) => ({
        ...current,
        [request.id]: {
          status: decision === 'APPROVE' ? 'APPROVED' : 'REJECTED',
          decisionReason: reason ?? null,
          decidedByUserId: user?.id ?? null
        }
      }));
      dispatch(
        showToast(
          decision === 'APPROVE'
            ? `${request.type === 'DEPOSIT' ? 'Deposit' : 'Withdrawal'} approved. Balance updated.`
            : 'Request rejected. Customer notified.'
        )
      );
      retry();
    } catch {
      dispatch(showToast('Something went wrong. Nothing was changed.', 'error'));
    }
  };

  const handleFlagAction = (flag: FlagDTO, action: FlagAction) => {
    if (action === 'clear') {
      setFlagOverrides((current) => ({ ...current, [flag.id]: { status: 'CLEARED' } }));
      dispatch(showToast('Flag cleared'));
    } else if (action === 'reverse') {
      setFlagOverrides((current) => ({ ...current, [flag.id]: { status: 'OPEN' } }));
      dispatch(showToast('Transaction reversed'));
    } else {
      dispatch(showToast('Account frozen'));
    }
    retry();
  };

  const showing = tab === 'loans' ? filteredLoans : tab === 'requests' ? filteredRequests : filteredFlags;

  return (
    <div className="mx-auto w-full max-w-[1160px] space-y-4 p-4 sm:p-0">
      <PageHeader title="Approvals" description="Decide on loans, money requests and flagged activity." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Reveal index={0}><StatCard label="Pending loans" value={counts.loans} caption="Need a decision" /></Reveal>
        <Reveal index={1}><StatCard label="Pending requests" value={counts.requests} caption="Deposits and withdrawals" /></Reveal>
        <Reveal index={2}><StatCard label="Flagged" value={counts.flagged} caption="Need review" /></Reveal>
        <Reveal index={3}><StatCard label="Approved this month" value={counts.approvedThisMonth} caption="Loans and requests" /></Reveal>
      </div>

      <Card className="surface p-6">
        {data.isError ? (
          <div className="mb-5">
            <ErrorBanner message="We couldn’t load approvals" onRetry={retry} />
          </div>
        ) : null}

        <div key={tab} className="reveal">
          {tab === 'loans' ? (
            <LoanSection
              loans={filteredLoans}
              filters={loanFilters}
              busy={loanDecision.isLoading}
              isLoading={data.isLoading}
              isError={data.isError}
              onFiltersChange={setLoanFilters}
              onRetry={retry}
              onDecided={handleLoanDecided}
            />
          ) : tab === 'requests' ? (
            <RequestSection
              requests={filteredRequests}
              filters={requestFilters}
              accounts={data.accounts}
              busy={requestDecision.isLoading}
              isLoading={data.isLoading}
              isError={data.isError}
              onFiltersChange={setRequestFilters}
              onRetry={retry}
              onDecided={handleRequestDecided}
            />
          ) : (
            <FlagSection
              flags={filteredFlags}
              allFlags={flags}
              filters={flagFilters}
              accounts={data.accounts}
              isLoading={data.isLoading}
              isError={data.isError}
              onFiltersChange={setFlagFilters}
              onRetry={retry}
              onAction={handleFlagAction}
            />
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-[13px] muted">
          <span>
            Showing {showing.length} of {data.raw ? counts[tab === 'requests' ? 'requests' : tab === 'flagged' ? 'flagged' : 'loans'] : 0}
          </span>
          <span>Decisions apply right away.</span>
        </div>
      </Card>

      <TwoFactorDialog
        open={twoFactorOpen}
        busy={loanDecision.isLoading}
        previewCode={previewCode}
        error={twoFactorError}
        title="Verify loan decision"
        description="Enter the 6-digit code emailed to you before making this decision."
        onClose={() => {
          setTwoFactorOpen(false);
          setPendingLoanDecision(null);
          setTwoFactorError('');
        }}
        onConfirm={confirmLoanTwoFactor}
      />
    </div>
  );
}
