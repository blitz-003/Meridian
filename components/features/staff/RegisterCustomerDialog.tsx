'use client';

import { useEffect, useState } from 'react';
import { useAppDispatch } from '@/src/app/hooks';
import { showToast } from '@/src/features/ui/uiSlice';
import { useCreateCustomerMutation } from '@/src/features/customers/api';
import { formatAccountNumber } from '@/src/lib/money';
import type { AccountDTO } from '@/src/lib/types';
import { Dropdown, Field, Modal } from './ui';

const ACCOUNT_OPTIONS = [
  { value: 'SAVINGS', label: 'Savings' },
  { value: 'CURRENT', label: 'Current' },
  { value: 'BUSINESS', label: 'Business' }
];

type FormState = {
  name: string;
  email: string;
  phone: string;
  nationalId: string;
  firstAccountType: string;
  note: string;
};

const EMPTY_FORM: FormState = {
  name: '',
  email: '',
  phone: '',
  nationalId: '',
  firstAccountType: 'SAVINGS',
  note: ''
};

type Errors = Partial<Record<keyof FormState, string>>;

export function RegisterCustomerDialog({ signal }: { signal: number }) {
  const dispatch = useAppDispatch();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<Errors>({});
  const [success, setSuccess] = useState<{ name: string; account: string; pin: string } | null>(null);
  const [createCustomer, { isLoading }] = useCreateCustomerMutation();

  useEffect(() => {
    if (signal > 0) setOpen(true);
  }, [signal]);

  const close = () => {
    setOpen(false);
    setForm(EMPTY_FORM);
    setErrors({});
    setSuccess(null);
  };

  const validate = () => {
    const next: Errors = {};
    if (!form.name.trim()) next.name = 'Enter the customer’s full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'Enter a valid email address.';
    if (form.phone.replace(/\D/g, '').length < 8) next.phone = 'Enter a valid phone number.';
    if (!form.nationalId.trim()) next.nationalId = 'Enter the national ID number.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async () => {
    if (!validate()) return;
    try {
      const result = (await createCustomer({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        nationalId: form.nationalId.trim(),
        firstAccountType: form.firstAccountType,
        note: form.note || undefined
      }).unwrap()) as unknown as Record<string, unknown>;

      const account = (result.account ?? result.customerAccount) as AccountDTO | undefined;
      setSuccess({
        name: form.name.trim(),
        account: account?.number ?? (result.accountNumber as string) ?? '',
        pin: String(result.temporaryPin ?? result.temporaryPIN ?? result.pin ?? '')
      });
      dispatch(showToast('Customer registered'));
    } catch (error) {
      const detail = error as { data?: { error?: { fieldErrors?: Record<string, string>; message?: string } } };
      const fieldErrors = detail.data?.error?.fieldErrors;
      if (fieldErrors) setErrors(fieldErrors as Errors);
      if (fieldErrors?.email) setErrors((current) => ({ ...current, email: 'This email is already registered.' }));
      if (!fieldErrors) dispatch(showToast('Something went wrong. Nothing was changed.', 'error'));
    }
  };

  const copyPin = async () => {
    if (!success?.pin) return;
    try {
      await navigator.clipboard.writeText(success.pin);
      dispatch(showToast('Temporary PIN copied'));
    } catch {
      dispatch(showToast('Couldn’t copy the PIN.', 'error'));
    }
  };

  return (
    <Modal open={open} onClose={close} title={success ? undefined : 'Register a new customer'} className="max-w-[480px]">
      {success ? (
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-tint text-2xl font-bold text-blue-dark">✓</div>
          <h2 className="mt-4 text-[22px] font-bold">Customer registered</h2>
          <p className="mt-1 muted">{success.name}</p>
          <div className="mt-6 rounded-2xl bg-canvas p-5 text-left">
            <p className="text-[13px] muted">New account number</p>
            <p className="mt-1 text-lg font-bold tabular">{formatAccountNumber(success.account)}</p>
            <p className="mt-4 text-[13px] muted">Temporary PIN</p>
            <div className="mt-1 flex items-center justify-between gap-3">
              <span className="text-[28px] font-bold tracking-wide tabular">{success.pin}</span>
              <button className="btn btn-ghost btn-sm" type="button" onClick={copyPin}>Copy</button>
            </div>
          </div>
          <p className="mt-4 text-[13px] muted">
            Share it with the customer in person. They’ll be asked to change it when they first sign in.
          </p>
          <button className="btn btn-primary mt-6 w-full" type="button" onClick={close}>Done</button>
        </div>
      ) : (
        <div>
          <p className="mt-3 text-sm muted">A temporary PIN is created for the customer.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field label="Full name" error={errors.name}>
                <input className={`input ${errors.name ? 'input-error' : ''}`} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
              </Field>
            </div>
            <Field label="Email" error={errors.email}>
              <input className={`input ${errors.email ? 'input-error' : ''}`} type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
            </Field>
            <Field label="Phone" error={errors.phone}>
              <input className={`input ${errors.phone ? 'input-error' : ''}`} value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
            </Field>
            <Field label="National ID number" error={errors.nationalId}>
              <input className={`input ${errors.nationalId ? 'input-error' : ''}`} value={form.nationalId} onChange={(event) => setForm({ ...form, nationalId: event.target.value })} />
            </Field>
            <Field label="First account type">
              <Dropdown value={form.firstAccountType} onChange={(value) => setForm({ ...form, firstAccountType: value })} options={ACCOUNT_OPTIONS} ariaLabel="First account type" />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Opening note (optional)">
                <textarea className="input min-h-[90px] resize-y" value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} />
              </Field>
            </div>
          </div>
          <div className="mt-6 flex justify-end gap-3">
            <button className="btn btn-ghost" type="button" onClick={close}>Cancel</button>
            <button className="btn btn-primary" type="button" disabled={isLoading} onClick={submit}>
              {isLoading ? 'Registering…' : 'Register customer'}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
