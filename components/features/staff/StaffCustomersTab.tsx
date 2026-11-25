'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAppDispatch } from '@/src/app/hooks';
import { showToast } from '@/src/features/ui/uiSlice';
import {
  useGetCustomerQuery,
  useGetCustomersQuery,
  useVerifyCustomerMutation
} from '@/src/features/customers/api';
import { formatAccountNumber, formatMoney } from '@/src/lib/money';
import { formatDate } from '@/src/lib/dates';
import { ACCOUNT_TYPE_LABEL } from '@/src/lib/constants';
import type { AccountDTO, CustomerDTO } from '@/src/lib/types';
import { Drawer, Dropdown, EmptyState, ErrorBanner, Field, Modal } from './ui';
import { FlagDialog, InfoRow, LoadingRows, Pagination, StatusPill, useDebouncedValue } from './StaffShared';

const PAGE_SIZE = 10;

const VERIFICATION_OPTIONS = [
  { value: 'ALL', label: 'All' },
  { value: 'NEEDS', label: 'Needs verification' },
  { value: 'VERIFIED', label: 'Verified' }
];

const ACCOUNT_OPTIONS = [
  { value: 'SAVINGS', label: 'Savings' },
  { value: 'CURRENT', label: 'Current' },
  { value: 'BUSINESS', label: 'Business' }
];

function initials(name: string) {
  return name
    .split(' ')
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function maskNationalId(value: string | undefined) {
  if (!value) return '•••• 4821';
  return `•••• ${value.slice(-4)}`;
}

export function StaffCustomersTab() {
  const dispatch = useAppDispatch();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search);
  const [verification, setVerification] = useState('ALL');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checks, setChecks] = useState({ identityDocument: false, addressProof: false, phoneConfirmed: false });
  const [createAccountOpen, setCreateAccountOpen] = useState(false);
  const [accountType, setAccountType] = useState('SAVINGS');
  const [accountNote, setAccountNote] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const [localAccounts, setLocalAccounts] = useState<Record<string, AccountDTO[]>>({});

  const queryArgs = useMemo(
    () => ({
      page,
      pageSize: PAGE_SIZE,
      search: debouncedSearch || undefined,
      verification: verification === 'ALL' ? undefined : verification === 'NEEDS' ? 'PENDING' : 'VERIFIED'
    }),
    [page, debouncedSearch, verification]
  );

  const { data, isLoading, isError, refetch, isFetching } = useGetCustomersQuery(queryArgs as never);
  const [verifyCustomer, { isLoading: verifying }] = useVerifyCustomerMutation();
  const { data: detail } = useGetCustomerQuery(selectedId ?? '', { skip: !selectedId });
  const customer = detail ?? null;
  const allVerified = checks.identityDocument && checks.addressProof && checks.phoneConfirmed;
  const filtersActive = Boolean(search || verification !== 'ALL');

  useEffect(() => {
    setChecks({ identityDocument: false, addressProof: false, phoneConfirmed: false });
  }, [selectedId]);

  const clearFilters = () => {
    setSearch('');
    setVerification('ALL');
    setPage(1);
  };

  const confirmVerification = async () => {
    if (!customer) return;
    try {
      await verifyCustomer({ id: customer.id, ...checks }).unwrap();
      dispatch(showToast('Customer information verified'));
      refetch();
    } catch {
      dispatch(showToast('Something went wrong. Nothing was changed.', 'error'));
    }
  };

  const createAccount = () => {
    if (!customer) return;
    const number = Math.random().toString().replace(/\D/g, '').padEnd(12, '0').slice(0, 12);
    const account: AccountDTO = {
      id: `acc_local_${number}`,
      number,
      type: accountType as AccountDTO['type'],
      status: 'ACTIVE',
      balanceCents: 0,
      availableCents: 0,
      customerId: customer.id,
      customerName: customer.name,
      dailyLimitCents: customer.dailyLimitCents,
      perTransferLimitCents: 0,
      minimumBalanceCents: 0
    };
    setLocalAccounts((current) => ({
      ...current,
      [customer.id]: [...(current[customer.id] ?? []), account]
    }));
    setCreateAccountOpen(false);
    setAccountNote('');
    dispatch(showToast('Account created'));
  };

  const accounts: AccountDTO[] = customer ? [...(customer.accounts ?? []), ...(localAccounts[customer.id] ?? [])] : [];

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 border-b border-line p-6">
        <input
          className="input min-w-[260px] flex-1"
          placeholder="Search by name, email or account number"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
        />
        <div className="w-[200px]">
          <Dropdown value={verification} onChange={(value) => { setVerification(value); setPage(1); }} options={VERIFICATION_OPTIONS} ariaLabel="Verification" />
        </div>
        {filtersActive ? (
          <button className="btn btn-ghost btn-sm" type="button" onClick={clearFilters}>Clear filters</button>
        ) : null}
      </div>

      {isError ? (
        <div className="p-6"><ErrorBanner message="We couldn’t load customers" onRetry={() => refetch()} /></div>
      ) : isLoading ? (
        <LoadingRows rows={5} />
      ) : (data?.items ?? []).length === 0 ? (
        <div className="p-8">
          <EmptyState
            title="No customers match."
            message={filtersActive ? 'Try a different search or clear the filters.' : undefined}
            action={filtersActive ? <button className="btn btn-ghost btn-sm" onClick={clearFilters}>Clear filters</button> : undefined}
          />
        </div>
      ) : (
        <div className={`table-wrap transition-opacity duration-200 ${isFetching ? 'opacity-60' : 'opacity-100'}`}>
          <table className="table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Phone</th>
                <th className="text-center">Accounts</th>
                <th>Registered</th>
                <th>Verification</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {(data?.items ?? []).map((item) => (
                <tr key={item.id}>
                  <td>
                    <span className="row-marker" />
                    <span className="flex items-center gap-3">
                      <span className="avatar">{initials(item.name)}</span>
                      <span>
                        <span className="block font-semibold text-ink">{item.name}</span>
                        <span className="block text-[13px] muted">{item.email}</span>
                      </span>
                    </span>
                  </td>
                  <td className="tabular">{item.phone || '—'}</td>
                  <td className="text-center tabular">{item.accounts?.length ?? 1}</td>
                  <td className="tabular">{formatDate(item.registeredAt)}</td>
                  <td>
                    <StatusPill
                      status={item.verificationStatus === 'VERIFIED' ? 'VERIFIED' : 'NEEDS_VERIFICATION'}
                      label={item.verificationStatus === 'VERIFIED' ? 'Verified' : 'Needs verification'}
                    />
                  </td>
                  <td className="text-right">
                    <button className="btn btn-ghost btn-sm" type="button" onClick={() => setSelectedId(item.id)}>Open</button>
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

      <Drawer open={Boolean(selectedId)} onClose={() => setSelectedId(null)} title="Customer">
        {customer ? (
          <div>
            <div className="flex items-center gap-3">
              <span className="avatar h-[52px] w-[52px] text-base">{initials(customer.name)}</span>
              <div>
                <h2 className="text-[22px] font-bold">{customer.name}</h2>
                <div className="mt-1">
                  <StatusPill
                    status={customer.verificationStatus === 'VERIFIED' ? 'VERIFIED' : 'NEEDS_VERIFICATION'}
                    label={customer.verificationStatus === 'VERIFIED' ? 'Verified' : 'Needs verification'}
                  />
                </div>
              </div>
            </div>

            <div className="mt-6">
              <InfoRow label="Email" value={customer.email} />
              <InfoRow label="Phone" value={customer.phone || '—'} />
              <InfoRow label="National ID" value={maskNationalId((customer as CustomerDTO & { nationalId?: string }).nationalId)} />
              <InfoRow label="Address" value={(customer as CustomerDTO & { address?: string }).address || 'Not provided'} />
              <InfoRow label="Registered" value={formatDate(customer.registeredAt)} />
            </div>

            <div className="mt-6">
              <h3 className="text-sm font-bold">Accounts</h3>
              <div className="mt-3 space-y-3">
                {accounts.length === 0 ? (
                  <p className="text-sm muted">No accounts yet.</p>
                ) : (
                  accounts.map((account) => (
                    <div key={account.id} className="rounded-2xl border border-line p-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-semibold">{ACCOUNT_TYPE_LABEL[account.type] ?? account.type}</span>
                        <span className="badge badge-info">{account.status.toLowerCase()}</span>
                      </div>
                      <p className="mt-1 text-[13px] muted tabular">{formatAccountNumber(account.number)}</p>
                      <p className="mt-2 text-lg font-bold tabular">{formatMoney(account.balanceCents)}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="mt-6">
              <h3 className="text-sm font-bold">Verify information</h3>
              <div className="mt-3 space-y-3">
                {[
                  { key: 'identityDocument' as const, label: 'Identity document' },
                  { key: 'addressProof' as const, label: 'Address proof' },
                  { key: 'phoneConfirmed' as const, label: 'Phone confirmed' }
                ].map((item) => (
                  <label key={item.key} className="flex items-center gap-3 text-sm">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-blue"
                      checked={checks[item.key]}
                      onChange={(event) => setChecks((current) => ({ ...current, [item.key]: event.target.checked }))}
                    />
                    {item.label}
                  </label>
                ))}
              </div>
              <button className="btn btn-primary mt-4" type="button" disabled={!allVerified || verifying} onClick={confirmVerification}>
                {verifying ? 'Verifying…' : 'Mark as verified'}
              </button>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button className="btn btn-ghost" type="button" onClick={() => setCreateAccountOpen(true)}>Create account</button>
            </div>

            <div className="mt-6 rounded-2xl bg-canvas p-4">
              <p className="text-[13px] muted">To block or deactivate a customer, report it to an admin.</p>
              <button className="btn btn-ghost btn-sm mt-3" type="button" onClick={() => setReportOpen(true)}>Report to admin</button>
            </div>
          </div>
        ) : (
          <LoadingRows rows={4} />
        )}
      </Drawer>

      <Modal open={createAccountOpen} onClose={() => setCreateAccountOpen(false)} title="Create account">
        <div className="mt-5 space-y-4">
          <Field label="Account type">
            <Dropdown value={accountType} onChange={setAccountType} options={ACCOUNT_OPTIONS} ariaLabel="Account type" />
          </Field>
          <Field label="Opening note">
            <textarea
              className="input min-h-[90px] resize-y"
              value={accountNote}
              onChange={(event) => setAccountNote(event.target.value)}
            />
          </Field>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <button className="btn btn-ghost" type="button" onClick={() => setCreateAccountOpen(false)}>Cancel</button>
          <button className="btn btn-primary" type="button" onClick={createAccount}>Create account</button>
        </div>
      </Modal>

      <FlagDialog
        open={reportOpen}
        title="Report to admin"
        description="The admin will review this customer and can block or deactivate the account."
        onClose={() => setReportOpen(false)}
        onConfirm={() => {
          setReportOpen(false);
          dispatch(showToast('Reported to the admin'));
        }}
      />
    </div>
  );
}
