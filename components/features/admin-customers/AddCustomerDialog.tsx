'use client';

import { useState } from 'react';
import { useAppDispatch } from '@/src/app/hooks';
import { showToast } from '@/src/features/ui/uiSlice';
import { useCreateCustomerMutation } from '@/src/features/customers/api';
import { Dropdown, Field, Modal } from './ui';

const ACCOUNT_OPTIONS = [
  { value: 'SAVINGS', label: 'Savings' },
  { value: 'CURRENT', label: 'Current' },
  { value: 'BUSINESS', label: 'Business' }
];

export function AddCustomerDialog({ open, onClose, onAdded }: { open: boolean; onClose: () => void; onAdded: () => void }) {
  const dispatch = useAppDispatch();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [accountType, setAccountType] = useState('SAVINGS');
  const [errors, setErrors] = useState<{ name?: string; email?: string; phone?: string; nationalId?: string }>({});
  const [createCustomer, { isLoading }] = useCreateCustomerMutation();

  const close = () => {
    setName('');
    setEmail('');
    setPhone('');
    setNationalId('');
    setAccountType('SAVINGS');
    setErrors({});
    onClose();
  };

  const submit = async () => {
    const next: typeof errors = {};
    if (!name.trim()) next.name = 'Enter the customer’s full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Enter a valid email address.';
    if (!/^[+\d][\d\s()-]{6,}$/.test(phone.trim())) next.phone = 'Enter a valid phone number.';
    if (nationalId.trim().length < 5) next.nationalId = 'Enter a valid national ID.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    try {
      await createCustomer({
        name: name.trim(),
        email: email.trim(),
        firstAccountType: accountType,
        phone: phone.trim(),
        nationalId: nationalId.trim()
      }).unwrap();
      dispatch(showToast('Customer added and sent for verification'));
      close();
      onAdded();
    } catch (error) {
      const detail = error as { data?: { error?: { fieldErrors?: Record<string, string> } } };
      if (detail.data?.error?.fieldErrors) {
        setErrors(detail.data.error.fieldErrors as typeof errors);
      } else {
        dispatch(showToast('Something went wrong. Nothing was changed.', 'error'));
      }
    }
  };

  return (
    <Modal open={open} onClose={close} title="Add a new customer">
      <p className="mt-3 text-sm muted">The new customer is sent for verification before they can use the account.</p>
      <div className="mt-5 space-y-4">
        <Field label="Full name" error={errors.name}>
          <input className={`input ${errors.name ? 'input-error' : ''}`} value={name} onChange={(event) => setName(event.target.value)} />
        </Field>
        <Field label="Email" error={errors.email}>
          <input className={`input ${errors.email ? 'input-error' : ''}`} type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
        </Field>
        <Field label="Phone" error={errors.phone}>
          <input className={`input ${errors.phone ? 'input-error' : ''}`} type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} />
        </Field>
        <Field label="National ID" error={errors.nationalId}>
          <input className={`input ${errors.nationalId ? 'input-error' : ''}`} value={nationalId} onChange={(event) => setNationalId(event.target.value)} />
        </Field>
        <Field label="First account type">
          <Dropdown value={accountType} onChange={setAccountType} options={ACCOUNT_OPTIONS} ariaLabel="First account type" />
        </Field>
      </div>
      <div className="mt-6 flex justify-end gap-3">
        <button className="btn btn-ghost" type="button" onClick={close}>Cancel</button>
        <button className="btn btn-primary" type="button" disabled={isLoading} onClick={submit}>
          {isLoading ? 'Adding…' : 'Add customer'}
        </button>
      </div>
    </Modal>
  );
}
