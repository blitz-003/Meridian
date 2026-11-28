'use client';

import { useEffect, useState } from 'react';

interface TwoFactorDialogProps {
  open: boolean;
  busy?: boolean;
  previewCode?: string;
  error?: string;
  title?: string;
  description?: string;
  onClose: () => void;
  onConfirm: (code: string) => void;
}

export function TwoFactorDialog({
  open,
  busy = false,
  previewCode,
  error,
  title = 'Verify it’s you',
  description = 'Enter the 6-digit code we emailed to complete this action.',
  onClose,
  onConfirm
}: TwoFactorDialogProps) {
  const [code, setCode] = useState('');

  useEffect(() => {
    if (open) setCode('');
  }, [open]);

  if (!open) return null;

  const invalid = !/^\d{6}$/.test(code);

  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={onClose}>
      <div className="dialog" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(event) => event.stopPropagation()}>
        <h2 className="text-[22px] font-bold">{title}</h2>
        <p className="mt-2 text-sm muted">{description}</p>
        {previewCode ? (
          <p className="mt-4 rounded-option bg-blue-tint px-4 py-3 text-sm text-blue-d">
            Development preview code: <span className="font-bold tabular">{previewCode}</span>
          </p>
        ) : null}
        <div className="mt-5">
          <label className="stat-label mb-2" htmlFor="two-factor-code">Verification code</label>
          <input
            id="two-factor-code"
            className="input text-center text-[22px] tracking-[.4em] tabular"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="000000"
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
          />
          {error ? <p className="field-error">{error}</p> : null}
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <button className="btn btn-ghost" type="button" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" type="button" disabled={busy || invalid} onClick={() => onConfirm(code)}>
            {busy ? 'Verifying…' : 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
}
