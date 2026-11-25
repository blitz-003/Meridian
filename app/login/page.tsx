'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn, useSession } from 'next-auth/react';
import { Dropdown } from '@/components/ui/Dropdown';
import { Field } from '@/components/ui/Field';
import { DEMO_CREDENTIALS, ROLE_HOME } from '@/src/lib/constants';
import type { Role } from '@/src/lib/types';
import { cn } from '@/src/lib/utils';

const roleOptions = DEMO_CREDENTIALS.map((credential) => ({ value: credential.role, label: credential.label }));
const roleLabels: Record<Role, string> = {
  CUSTOMER: 'Customer',
  STAFF: 'Bank staff',
  ADMIN: 'Admin'
};

function safeDestination(value: string | null, role: Role) {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
    return ROLE_HOME[role] || ROLE_HOME.CUSTOMER;
  }
  return value;
}

export default function LoginPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [role, setRole] = useState<Role>('CUSTOMER');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [failures, setFailures] = useState(0);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [pulse, setPulse] = useState(false);
  const [callbackUrl, setCallbackUrl] = useState<string | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setCallbackUrl(params.get('callbackUrl'));
  }, []);

  useEffect(() => {
    if (status !== 'authenticated') return;
    const sessionRole = (session?.user as unknown as { role?: Role } | undefined)?.role ?? 'CUSTOMER';
    router.replace(safeDestination(callbackUrl, sessionRole));
  }, [status, session, callbackUrl, router]);

  useEffect(() => {
    if (!lockedUntil) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [lockedUntil]);

  const locked = lockedUntil !== null && now < lockedUntil;
  const secondsLeft = lockedUntil ? Math.max(0, Math.ceil((lockedUntil - now) / 1000)) : 0;

  function fillDemo(credential: (typeof DEMO_CREDENTIALS)[number]) {
    setRole(credential.role);
    setEmail(credential.email);
    setPassword(credential.password);
    setFieldErrors({});
    setFormError('');
    setPulse(true);
    window.setTimeout(() => setPulse(false), 750);
    window.requestAnimationFrame(() => emailRef.current?.focus());
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (signingIn || locked) return;

    const nextErrors: { email?: string; password?: string } = {};
    if (!email.trim()) nextErrors.email = 'Enter your email address.';
    if (!password) nextErrors.password = 'Enter your password.';
    setFieldErrors(nextErrors);
    if (nextErrors.email || nextErrors.password) return;

    setFormError('');

    const matchedDemo = DEMO_CREDENTIALS.find(
      (credential) => credential.email.toLowerCase() === email.trim().toLowerCase()
    );
    if (matchedDemo && matchedDemo.role !== role) {
      const nextFailures = failures + 1;
      if (nextFailures >= 5) setLockedUntil(Date.now() + 5 * 60 * 1000);
      setFailures(nextFailures);
      setFormError(`This account isn’t a ${roleLabels[role]} account.`);
      return;
    }

    setSigningIn(true);

    try {
      const result = await signIn('credentials', {
        redirect: false,
        email: email.trim(),
        password,
        role
      });

      if (result?.ok && !result.error) {
        router.push(safeDestination(callbackUrl, role));
        router.refresh();
        return;
      }

      const code = String(result?.error ?? '').toUpperCase();
      const nextFailures = failures + 1;
      let message = 'Email or password is incorrect.';
      let lock = false;

      if (code.includes('ROLE') || code.includes('MISMATCH')) {
        message = `This account isn’t a ${roleLabels[role]} account.`;
      } else if (
        code.includes('INACTIVE') ||
        code.includes('BLOCKED') ||
        code.includes('NOT_ACTIVE') ||
        code.includes('DEACTIVATED')
      ) {
        message = 'Your account isn’t active. Please contact the bank.';
      } else if (code.includes('LOCK') || code.includes('TOO_MANY') || code.includes('RATE_LIMIT')) {
        message = 'Too many attempts. Try again in 5 minutes.';
        lock = true;
      }

      if (nextFailures >= 5 || lock) {
        setLockedUntil(Date.now() + 5 * 60 * 1000);
        message = 'Too many attempts. Try again in 5 minutes.';
      }
      setFailures(nextFailures);
      setFormError(message);
    } catch {
      setFormError('Something went wrong. Please try again.');
    } finally {
      setSigningIn(false);
    }
  }

  const pulseStyle = pulse
    ? { borderColor: 'var(--blue)', boxShadow: '0 0 0 2px var(--blue-l)' }
    : undefined;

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
            Welcome back to your money
          </h1>
          <p className="reveal mt-4 max-w-[430px] text-[18px] text-white" style={{ animationDelay: '.17s' }}>
            Check balances, send transfers and track loans from one secure place.
          </p>
          <ul className="mt-7 hidden gap-3.5 text-[15px] text-white min-[860px]:grid">
            {['Two-step confirmation on sensitive actions', 'Instant alerts when money moves', 'Every action checked on the server'].map(
              (bullet, index) => (
                <li
                  key={bullet}
                  className="reveal relative pl-7"
                  style={{ animationDelay: `${0.29 + index * 0.1}s` }}
                >
                  <span aria-hidden="true" className="absolute left-0 top-[7px] h-3 w-3 rounded-full bg-blue-light" />
                  {bullet}
                </li>
              )
            )}
          </ul>
        </div>
      </section>

      <section className="relative flex flex-1 items-center justify-center px-6 py-10 min-[860px]:px-8">
        <div className="reveal w-full max-w-[400px]">
          <form onSubmit={handleSubmit} noValidate>
            <h2 className="text-[28px] font-bold">Sign in</h2>
            <p className="mt-1.5 text-[15px] text-muted">Choose your role and enter your details.</p>
            <div className="mt-6 space-y-4">
              <Field label="Sign in as">
                <Dropdown
                  value={role}
                  onChange={(value) => setRole(value as Role)}
                  options={roleOptions}
                  placeholder="Choose your role"
                />
              </Field>
              <Field label="Email" error={fieldErrors.email}>
                <input
                  ref={emailRef}
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@company.com"
                  autoComplete="username"
                  aria-invalid={Boolean(fieldErrors.email)}
                  className={cn('input', fieldErrors.email && 'input-error')}
                  style={pulseStyle}
                />
              </Field>
              <Field label="Password" error={fieldErrors.password}>
                <div className="relative">
                  <input
                    ref={passwordRef}
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    aria-invalid={Boolean(fieldErrors.password)}
                    className={cn('input pr-24', fieldErrors.password && 'input-error')}
                    style={pulseStyle}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[13px] font-semibold text-blue"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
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
              disabled={signingIn || locked}
              className="btn btn-primary mt-4 w-full py-[15px] text-[15px]"
            >
              {signingIn ? 'Signing in…' : locked ? `Try again in ${secondsLeft}s` : 'Sign in'}
            </button>
          </form>

          <p className="mt-5 text-center text-[14px] text-muted">
            New to Meridian?{' '}
            <Link href="/register" className="font-semibold text-blue transition-colors hover:underline">
              Create account
            </Link>
          </p>

          <div className="mt-7 border-t border-line pt-6 text-center">
            <p className="text-[13px] font-semibold text-muted">Demo credentials</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {DEMO_CREDENTIALS.map((credential) => (
                <button
                  key={credential.role}
                  type="button"
                  onClick={() => fillDemo(credential)}
                  className="btn btn-ghost btn-sm"
                >
                  {credential.label}
                </button>
              ))}
            </div>
            <div className="mt-4 space-y-1 text-[13px] text-muted">
              {DEMO_CREDENTIALS.map((credential) => (
                <p key={credential.role}>
                  {credential.label} – {credential.email}
                </p>
              ))}
              <p>Password for all demo accounts: Demo@1234</p>
            </div>
          </div>
        </div>

        <Link
          href="/"
          className="fixed right-5 z-10 text-[15px] font-semibold text-white transition-colors hover:text-white min-[860px]:hidden"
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
