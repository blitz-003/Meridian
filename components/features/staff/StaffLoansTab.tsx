'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/src/app/hooks';
import { showToast } from '@/src/features/ui/uiSlice';
import {
  useAddLoanNoteMutation,
  useForwardLoanMutation,
  useGetLoanQuery,
  useGetLoansQuery
} from '@/src/features/loans/api';
import { formatAccountNumber, formatMoney } from '@/src/lib/money';
import { formatDate } from '@/src/lib/dates';
import { Drawer, Dropdown, EmptyState, ErrorBanner, Field, Modal, ProgressBar } from './ui';
import { ConfirmDialog, InfoRow, LoadingRows, Pagination, StatusPill, useDebouncedValue } from './StaffShared';

const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'UNDER_REVIEW', label: 'Under review' },
  { value: 'ALL', label: 'All statuses' }
];

function initials(name: string) {
  return name
    .split(' ')
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function StaffLoansTab() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search);
  const [status, setStatus] = useState('PENDING');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [verification, setVerification] = useState({ identity: false, income: false, address: false });
  const [note, setNote] = useState('');
  const [forwardOpen, setForwardOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [infoMessage, setInfoMessage] = useState('');

  const queryArgs = useMemo(
    () => ({
      page,
      pageSize: PAGE_SIZE,
      search: debouncedSearch || undefined,
      status: status === 'ALL' ? undefined : status
    }),
    [page, debouncedSearch, status]
  );

  const { data, isLoading, isError, refetch, isFetching } = useGetLoansQuery(queryArgs as never);
  const [addNote, { isLoading: addingNote }] = useAddLoanNoteMutation();
  const [forwardLoan, { isLoading: forwarding }] = useForwardLoanMutation();

  const selectedRow = data?.items.find((item) => item.id === selectedId) ?? null;
  const { data: detail } = useGetLoanQuery(selectedId ?? '', { skip: !selectedId });
  const loan = detail ?? selectedRow;
  const isOwn = Boolean(loan?.customerName && loan.customerName === user?.name);
  const filtersActive = Boolean(search || status !== 'PENDING');

  useEffect(() => {
    setVerification({ identity: false, income: false, address: false });
    setNote('');
  }, [selectedId]);

  const clearFilters = () => {
    setSearch('');
    setStatus('PENDING');
    setPage(1);
  };

  const saveNote = async () => {
    if (!loan || note.trim().length === 0) return;
    try {
      await addNote({ id: loan.id, note: note.trim() }).unwrap();
      setNote('');
      dispatch(showToast('Internal note added'));
      refetch();
    } catch {
      dispatch(showToast('Something went wrong. Nothing was changed.', 'error'));
    }
  };

  const confirmForward = async () => {
    if (!loan) return;
    try {
      await forwardLoan({ id: loan.id, verification, message: '' }).unwrap();
      setForwardOpen(false);
      setSelectedId(null);
      dispatch(showToast('Forwarded to the admin'));
      refetch();
    } catch {
      dispatch(showToast('Something went wrong. Nothing was changed.', 'error'));
    }
  };

  const submitInfoRequest = () => {
    if (infoMessage.trim().length === 0) return;
    setInfoOpen(false);
    setInfoMessage('');
    dispatch(showToast('More information requested from the applicant'));
  };

  const ratio = loan && loan.monthlyIncomeCents > 0 ? Math.min(100, Math.round((loan.monthlyPaymentCents / loan.monthlyIncomeCents) * 100)) : 0;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 border-b border-line p-6">
        <input
          className="input min-w-[220px] flex-1"
          placeholder="Search by applicant"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
        />
        <div className="w-[190px]">
          <Dropdown value={status} onChange={(value) => { setStatus(value); setPage(1); }} options={STATUS_OPTIONS} ariaLabel="Status" />
        </div>
        {filtersActive ? (
          <button className="btn btn-ghost btn-sm" type="button" onClick={clearFilters}>
            Clear filters
          </button>
        ) : null}
      </div>

      {isError ? (
        <div className="p-6">
          <ErrorBanner message="We couldn’t load applications" onRetry={() => refetch()} />
        </div>
      ) : isLoading ? (
        <LoadingRows rows={5} />
      ) : (data?.items ?? []).length === 0 ? (
        <div className="p-8">
          <EmptyState
            title="No applications to review."
            message={filtersActive ? 'No applications match these filters.' : undefined}
            action={filtersActive ? <button className="btn btn-ghost btn-sm" onClick={clearFilters}>Clear filters</button> : undefined}
          />
        </div>
      ) : (
        <div className={`table-wrap transition-opacity duration-200 ${isFetching ? 'opacity-60' : 'opacity-100'}`}>
          <table className="table">
            <thead>
              <tr>
                <th>Applicant</th>
                <th>Type</th>
                <th className="text-right">Amount</th>
                <th>Duration</th>
                <th>Applied</th>
                <th>Status</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {(data?.items ?? []).map((item) => (
                <tr key={item.id}>
                  <td>
                    <span className="row-marker" />
                    <span className="flex items-center gap-3">
                      <span className="avatar">{initials(item.customerName)}</span>
                      <span>
                        <span className="block font-semibold text-ink">{item.customerName}</span>
                        <span className="block text-[13px] muted tabular">{formatAccountNumber(item.accountNumber)}</span>
                      </span>
                    </span>
                  </td>
                  <td>{item.type}</td>
                  <td className="text-right tabular font-semibold">{formatMoney(item.requestedAmountCents)}</td>
                  <td className="tabular">{item.months} months</td>
                  <td className="tabular">{formatDate(item.createdAt)}</td>
                  <td><StatusPill status={item.status} /></td>
                  <td className="text-right">
                    <button className="btn btn-ghost btn-sm" type="button" onClick={() => setSelectedId(item.id)}>
                      Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!isLoading && !isError ? (
        <Pagination
          page={data?.page ?? page}
          pageSize={data?.pageSize ?? PAGE_SIZE}
          total={data?.total ?? 0}
          totalPages={data?.totalPages ?? 1}
          onChange={setPage}
        />
      ) : null}

      <Drawer open={Boolean(selectedId)} onClose={() => setSelectedId(null)} title="Loan review">
        {loan ? (
          <div>
            <div>
              <p className="text-[13px] muted">{loan.type} loan</p>
              <h2 className="mt-1 text-[22px] font-bold">{loan.customerName}</h2>
              <div className="mt-2"><StatusPill status={loan.status} /></div>
            </div>

            <div className="mt-6">
              <h3 className="text-sm font-bold">Customer summary</h3>
              <div className="mt-3">
                <InfoRow label="Monthly income" value={formatMoney(loan.monthlyIncomeCents)} />
                <InfoRow label="Employment status" value={loan.employmentStatus} />
                <InfoRow label="Account age" value={`${formatAccountNumber(loan.accountNumber)}`} />
                <InfoRow label="Existing loans" value="See customer record" />
                <InfoRow label="Average balance" value={formatMoney(loan.approvedAmountCents ?? 0)} />
              </div>
              <div className="mt-4">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="muted">Estimated payment vs income</span>
                  <span className="font-semibold tabular">{ratio}%</span>
                </div>
                <div className="mt-2"><ProgressBar value={ratio} /></div>
              </div>
            </div>

            <div className="mt-6 rounded-2xl bg-canvas p-4 text-sm text-ink-soft">{loan.description}</div>

            <div className="mt-6">
              <h3 className="text-sm font-bold">Verification</h3>
              <div className="mt-3 space-y-3">
                {[
                  { key: 'identity' as const, label: 'Identity verified' },
                  { key: 'income' as const, label: 'Income documents seen' },
                  { key: 'address' as const, label: 'Address confirmed' }
                ].map((item) => (
                  <label key={item.key} className="flex items-center gap-3 text-sm">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-blue"
                      checked={verification[item.key]}
                      disabled={isOwn}
                      onChange={(event) => setVerification((current) => ({ ...current, [item.key]: event.target.checked }))}
                    />
                    {item.label}
                  </label>
                ))}
              </div>
            </div>

            <div className="mt-6">
              <h3 className="text-sm font-bold">Internal notes</h3>
              <p className="mt-1 text-[13px] muted">Only bank staff can see these notes.</p>
              <div className="mt-3 space-y-2">
                {(loan.notes ?? []).length === 0 ? (
                  <p className="text-sm muted">No internal notes yet.</p>
                ) : (
                  loan.notes.map((item) => (
                    <div key={item.id} className="rounded-option bg-canvas p-3 text-sm">
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="font-semibold">{item.authorName}</span>
                        <span className="muted">{formatDate(item.createdAt)}</span>
                      </div>
                      <p className="mt-2 text-ink-soft">{item.body}</p>
                    </div>
                  ))
                )}
              </div>
              <div className="mt-4">
                <Field label="Add an internal note">
                  <textarea
                    className="input min-h-[90px] resize-y"
                    value={note}
                    disabled={isOwn}
                    onChange={(event) => setNote(event.target.value)}
                  />
                </Field>
                <button className="btn btn-ghost btn-sm mt-3" type="button" disabled={isOwn || addingNote || note.trim().length === 0} onClick={saveNote}>
                  {addingNote ? 'Adding…' : 'Add note'}
                </button>
              </div>
            </div>

            {isOwn ? (
              <p className="mt-6 rounded-2xl bg-[#fdf2dc] p-3 text-[13px] text-[#8a5a00]">
                This is your own application. Another staff member must handle it.
              </p>
            ) : null}

            <div className="mt-6 flex flex-wrap gap-3">
              <button className="btn btn-primary" type="button" disabled={isOwn} onClick={() => setForwardOpen(true)}>
                Forward to admin
              </button>
              <button className="btn btn-ghost" type="button" disabled={isOwn} onClick={() => setInfoOpen(true)}>
                Request more info
              </button>
            </div>
            <p className="mt-4 text-[13px] muted">Decisions are made by an admin. Staff can’t approve or reject loans.</p>
          </div>
        ) : (
          <LoadingRows rows={4} />
        )}
      </Drawer>

      <ConfirmDialog
        open={forwardOpen}
        title="Forward this application to the admin?"
        description="The application moves to Under review and the admin can make the decision."
        confirmLabel="Forward application"
        busy={forwarding}
        onClose={() => setForwardOpen(false)}
        onConfirm={confirmForward}
      />

      <Modal open={infoOpen} onClose={() => setInfoOpen(false)} title="Request more information">
        <p className="mt-3 text-sm muted">Send a short message to the applicant. They will be notified.</p>
        <div className="mt-5">
          <Field label="Message">
            <textarea
              className="input min-h-[110px] resize-y"
              value={infoMessage}
              onChange={(event) => setInfoMessage(event.target.value)}
            />
          </Field>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <button className="btn btn-ghost" type="button" onClick={() => setInfoOpen(false)}>Cancel</button>
          <button className="btn btn-primary" type="button" disabled={infoMessage.trim().length === 0} onClick={submitInfoRequest}>
            Send request
          </button>
        </div>
      </Modal>
    </div>
  );
}
