'use client';

import type { ReactNode } from 'react';
import { Field } from './ui';

type MoneyFieldProps = {
  label: string;
  value: string;
  hint: string;
  error?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
};

export function MoneyField({ label, value, hint, error, disabled, onChange }: MoneyFieldProps) {
  return (
    <Field label={label} hint={hint} error={error}>
      <div className="relative">
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm muted">$</span>
        <input
          className={`input pl-8 tabular ${error ? 'input-error' : ''}`}
          value={value}
          disabled={disabled}
          inputMode="decimal"
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
    </Field>
  );
}

type SwitchRowProps = {
  label: ReactNode;
  hint?: ReactNode;
  checked: boolean;
  disabled?: boolean;
  children?: ReactNode;
  onChange: (checked: boolean) => void;
};

export function SwitchRow({ label, hint, checked, disabled, children, onChange }: SwitchRowProps) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line py-4 last:border-b-0">
      <div className="min-w-0">
        <div className="text-[15px] font-semibold">{label}</div>
        {hint ? <div className="mt-1 text-[13px] muted">{hint}</div> : null}
        {children}
      </div>
      <button
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 ${
          checked ? 'bg-blue' : 'bg-[#d6dbe3]'
        }`}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={typeof label === 'string' ? label : undefined}
        disabled={disabled}
        onClick={() => onChange(!checked)}
      >
        <span
          className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all duration-200 ${
            checked ? 'left-6' : 'left-1'
          }`}
        />
      </button>
    </div>
  );
}
