'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { Field } from '@/components/ui/Field';
import { useRegisterMutation } from '@/src/features/auth/api';
import { ROLE_HOME } from '@/src/lib/constants';
import type { ApiErrorBody } from '@/src/lib/types';
import { cn } from '@/src/lib/utils';

type FieldErrors = Record<string, string>;

function internalCallbackUrl(value: string | null) {
  const fallback = ROLE_HOME.CUSTOMER;
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return fallback;
  const url = new URL(value, window.location.origin);
  if (url.origin !== window.location.origin) return fallback;
  return `${url.pathname}${url.search}${url.hash}`;
}

function errorDetails(error: unknown): { message: string; fieldErrors: FieldErrors } {
  const data = (error as FetchBaseQueryError | undefined)?.data as ApiErrorBody | undefined;
  if (data?.error) {
    return {
      message: data.error.message || 'Check the highlighted fields.',
      fieldErrors: data.error.fieldErrors ?? {}
    };
  }
  return { message: 'Something went wrong. Please try again.', fieldErrors: {} };
}

export default function RegisterPage() {
  const router = useRouter();
  const [register, { isLoading }] = useRegisterMutation();
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [callbackUrl, setCallbackUrl] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setCallbackUrl(params.get('callbackUrl'));
  }, []);

  const busy = isLoading || submitting;

  function clearFieldError(key: string) {
    setFieldErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    setFieldErrors({});
    setFormError('');
    setSubmitting(true);

    try {
      await register({
        email,
        username,
        password,
        confirmPassword
      }).unwrap();

      const result = await signIn('credentials', {
        redirect: false,
        email: email.trim().toLowerCase(),
        password,
        role: 'CUSTOMER'
      });

      if (!result?.ok || result.error) {
        setFormError('Your account was created, but automatic sign-in failed. Please sign in.');
        return;
      }

      router.replace(internalCallbackUrl(callbackUrl));
      router.refresh();
    } catch (error) {
      const details = errorDetails(error);
      setFieldErrors(details.fieldErrors);
      setFormError(details.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-[100svh] flex-col bg-white min-[860px]:grid min-[860px]:grid-cols-2">
      <section
        className="relative flex min-h-[260px] flex-col justify-center px-6 pb-8 pt-[64px] min-[860px]:min-h-full min-[860px]:rounded-br-panel min-[860px]:px-[clamp(26px,4vw,64px)] min-[860px]:pb-12 min-[860px]:pt-12"
        style={{
          background: 'radial-gradient(at 70% 50%, rgba(28,105,212,.52) 0%, rgba(30,35,44,0) 68%), var(--bg)'
        }}
      >
        <p className="absolute left-6 top-8 text-[20px] font-bold tracking-[-.01em] text-white min-[860px]:left-[clamp(26px,4vw,64px)] min-[860px]:top-12">
          <span aria-hidden="true" className="mr-2 inline-block h-3 w-3 rounded-full bg-blue-light" />
          Meridian
        </p>
        <div className="reveal" style={{ animationDelay: '.05s' }}>
          <h1 className="max-w-[490px] text-[32px] font-bold leading-[1.12] tracking-[-.025em] text-white min-[860px]:text-[clamp(32px,3.6vw,50px)]">
            Your account starts here
          </h1>
          <p className="reveal mt-4 max-w-[430px] text-[18px] text-white" style={{ animationDelay: '.17s' }}>
            Enter your email and username, choose a password, and start banking in minutes.
          </p>
          <ul className="mt-7 hidden gap-3.5 text-[15px] text-white min-[860px]:grid">
            {[
              'Your account details are completed automatically',
              'Identity review can follow after you sign in',
              'Your password is hashed on the server'
            ].map((bullet, index) => (
              <li
                key={bullet}
                className="reveal relative pl-7"
                style={{ animationDelay: `${0.29 + index * 0.1}s` }}
              >
                <span aria-hidden="true" className="absolute left-0 top-[7px] h-3 w-3 rounded-full bg-blue-light" />
                {bullet}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="relative flex flex-1 items-center justify-center px-6 py-10 min-[860px]:px-8">
        <div className="reveal w-full max-w-[400px]">
          <form onSubmit={handleSubmit} noValidate>
            <h2 className="text-[28px] font-bold">Create your account</h2>
            <p className="mt-1.5 text-[15px] text-muted">Enter your details and choose a password.</p>
            <div className="mt-6 space-y-4">
              <Field label="Email" error={fieldErrors.email}>
                <input
                  type="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    clearFieldError('email');
                  }}
                  placeholder="you@example.com"
                  autoComplete="username"
                  aria-invalid={Boolean(fieldErrors.email)}
                  className={cn('input', fieldErrors.email && 'input-error')}
                />
              </Field>
              <Field label="Username" error={fieldErrors.username}>
                <input
                  type="text"
                  value={username}
                  onChange={(event) => {
                    setUsername(event.target.value);
                    clearFieldError('username');
                  }}
                  placeholder="Choose a username"
                  autoComplete="nickname"
                  aria-invalid={Boolean(fieldErrors.username)}
                  className={cn('input', fieldErrors.username && 'input-error')}
                />
              </Field>
              <Field label="Password" error={fieldErrors.password} hint="At least 8 characters.">
                <div className="relative">
                  <input
                    type={showPasswords ? 'text' : 'password'}
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      clearFieldError('password');
                    }}
                    placeholder="Create a password"
                    autoComplete="new-password"
                    aria-invalid={Boolean(fieldErrors.password)}
                    className={cn('input pr-24', fieldErrors.password && 'input-error')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords((current) => !current)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[13px] font-semibold text-blue"
                  >
                    {showPasswords ? 'Hide' : 'Show'}
                  </button>
                </div>
              </Field>
              <Field label="Re-enter password" error={fieldErrors.confirmPassword}>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value);
                    clearFieldError('confirmPassword');
                  }}
                  placeholder="Repeat your password"
                  autoComplete="new-password"
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  className={cn('input', fieldErrors.confirmPassword && 'input-error')}
                />
              </Field>
            </div>
            {formError ? (
              <div
                role="alert"
                className="mt-4 rounded-option bg-[#fbe6e6] px-4 py-3 text-[13px] text-[#a42a2a]"
                style={{ animation: 'fadeIn .3s var(--ease) both' }}
              >
                {formError}
              </div>
            ) : null}
            <button
              type="submit"
              disabled={busy}
              className="btn btn-primary mt-4 w-full py-[15px] text-[15px]"
            >
              {busy ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          <div className="mt-7 border-t border-line pt-6 text-center">
            <p className="text-[14px] text-muted">
              Already have an account?{' '}
              <Link href="/login" className="font-semibold text-blue transition-colors hover:text-blue-d">
                Sign in
              </Link>
            </p>
          </div>
        </div>

        <Link
          href="/"
          className="fixed right-5 z-10 text-[15px] font-semibold text-white transition-colors hover:text-muted-d min-[860px]:hidden"
          style={{ top: 'calc(env(safe-area-inset-top, 0px) + 20px)' }}
        >
          Back to homepage
        </Link>
        <Link
          href="/"
          className="absolute right-6 top-6 hidden text-[15px] font-semibold text-muted transition-colors hover:text-ink min-[860px]:block"
        >
          Back to homepage
        </Link>
      </section>
    </main>
  );
}
