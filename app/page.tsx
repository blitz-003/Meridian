'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { MiniBarChart } from '@/components/ui/MiniBarChart';
import { cn } from '@/src/lib/utils';

const navLinks = [
  { label: 'Products', href: '#products' },
  { label: 'Payments', href: '#payments' },
  { label: 'Growth', href: '#growth' },
  { label: 'Pricing', href: '#pricing' }
];

const products = [
  {
    title: 'Business accounts',
    body: 'Multi-currency accounts with sub-accounts for teams, projects and taxes.',
    link: 'Explore accounts'
  },
  {
    title: 'Payments',
    body: 'Pay suppliers and get paid by clients with clear fees and live exchange rates.',
    link: 'Explore payments'
  },
  {
    title: 'Cards and spend',
    body: 'Physical and virtual cards with limits, receipts and approvals built in.',
    link: 'Explore cards'
  }
];

const showcase = [
  {
    caption: '01 · Global Batch Payments',
    badge: 'Step 01 · Global Transfers',
    heading: 'Pay anyone, anywhere, without the surprise fees',
    lead: 'See the exact cost and live FX rate before you send, then upload a batch of international supplier invoices and settle them in a single click.',
    bullets: [
      'Send payments in 40+ currencies at transparent mid-market rates',
      'Upload CSV or PDF invoices and pay dozens of vendors at once'
    ]
  },
  {
    caption: '02 · Smart Team Approvals',
    badge: 'Step 02 · Spend Controls',
    heading: 'Set custom approval rules by amount and department',
    lead: 'Keep every outgoing transfer safe with role-based permissions, dual-signoff thresholds, and instant mobile notifications for finance leads.',
    bullets: [
      'Require multi-level sign-off on high-value wire transfers',
      'Assign dedicated virtual cards with automatic monthly caps'
    ]
  },
  {
    caption: '03 · Automated Bookkeeping',
    badge: 'Step 03 · Live Reconciliation',
    heading: 'Sync every transaction directly with your accounting stack',
    lead: 'Eliminate manual month-end data entry. Every receipt, tax code, and settlement status flows automatically into Xero, QuickBooks, or NetSuite.',
    bullets: [
      'Real-time two-way ledger sync with zero duplicate entries',
      'Instant audit-ready PDF statements and payment proofs'
    ]
  }
];

const plans = [
  {
    name: 'Starter',
    price: '$0',
    description: 'For new and small businesses.',
    bullets: ['One business account', 'Two team cards', 'Domestic payments'],
    button: 'Get started',
    featured: false
  },
  {
    name: 'Growth',
    price: '$29',
    description: 'For teams that pay across borders.',
    bullets: ['Multi-currency accounts', 'Unlimited virtual cards', 'Batch payments and approvals'],
    button: 'Choose Growth',
    featured: true
  },
  {
    name: 'Scale',
    price: '$99',
    description: 'For finance teams with custom needs.',
    bullets: ['Dedicated account manager', 'Custom approval flows', 'API access'],
    button: 'Talk to us',
    featured: false
  }
];

const footerColumns = [
  { title: 'Products', links: ['Accounts', 'Payments', 'Cards'] },
  { title: 'Company', links: ['About', 'Careers', 'Pricing'] },
  { title: 'Support', links: ['Help centre', 'Security', 'Contact us'] }
];

function useInView<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.14 }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return { ref, visible };
}

const illustrationPalettes = [
  { bg: 'linear-gradient(150deg,#e8f1fb 0%,#b9d3ef 48%,#7aa6d9 100%)', glow: '#ffffff', accent: '#1c69d4' },
  { bg: 'linear-gradient(150deg,#e5eef9 0%,#a9c6e8 52%,#5f8fca 100%)', glow: '#dcecff', accent: '#2a7ae8' },
  { bg: 'linear-gradient(150deg,#edf2f8 0%,#c3d5ea 48%,#88a9cf 100%)', glow: '#f6fbff', accent: '#154f9f' }
];

function Illustration({ variant }: { variant: 0 | 1 | 2 }) {
  const palette = illustrationPalettes[variant];

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: palette.bg }} aria-hidden="true">
      <div
        className="absolute -right-16 -top-20 h-72 w-72 rounded-full opacity-60 blur-2xl"
        style={{ background: palette.glow }}
      />
      <svg viewBox="0 0 640 520" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
        <rect x="0" y="0" width="640" height="520" fill="rgba(255,255,255,.16)" />
        <rect x="36" y="42" width="170" height="180" rx="14" fill="rgba(255,255,255,.42)" />
        <rect x="58" y="66" width="126" height="132" rx="8" fill="rgba(255,255,255,.26)" />
        <path d="M58 198h126" stroke="rgba(255,255,255,.55)" strokeWidth="4" />
        <rect x="430" y="34" width="180" height="132" rx="16" fill="rgba(255,255,255,.38)" />
        <rect x="452" y="56" width="136" height="12" rx="6" fill="rgba(255,255,255,.7)" />
        <rect x="452" y="82" width="96" height="12" rx="6" fill="rgba(255,255,255,.5)" />
        <rect x="452" y="108" width="116" height="12" rx="6" fill="rgba(255,255,255,.6)" />
        {variant === 0 ? (
          <>
            <ellipse cx="330" cy="480" rx="210" ry="70" fill="rgba(30,35,44,.14)" />
            <path d="M222 520c4-104 48-158 108-158s104 54 108 158Z" fill="#263247" />
            <path d="M292 372h76l16 148H276Z" fill="#f4f7fb" />
            <circle cx="330" cy="286" r="62" fill="#dfae91" />
            <path d="M268 278c2-58 28-86 64-86 38 0 62 30 62 82-18-24-44-34-72-34-22 0-40 10-54 38Z" fill="#293445" />
            <path d="M300 300q14 12 28 0" stroke="#8c5b4a" strokeWidth="4" fill="none" strokeLinecap="round" />
            <rect x="210" y="430" width="242" height="70" rx="10" fill="#1e232c" />
            <rect x="226" y="442" width="210" height="44" rx="6" fill="#d9e8f8" />
            <path d="M300 400h60l24 32h-108Z" fill="#c8d9eb" />
          </>
        ) : null}
        {variant === 1 ? (
          <>
            <rect x="136" y="176" width="368" height="224" rx="16" fill="#ffffff" opacity=".88" />
            <rect x="158" y="200" width="128" height="14" rx="7" fill={palette.accent} opacity=".55" />
            <rect x="158" y="234" width="324" height="10" rx="5" fill="#d8e4f1" />
            <rect x="158" y="258" width="268" height="10" rx="5" fill="#e6eef7" />
            <rect x="158" y="296" width="54" height="70" rx="6" fill={palette.accent} opacity=".85" />
            <rect x="222" y="270" width="54" height="96" rx="6" fill={palette.accent} opacity=".55" />
            <rect x="286" y="244" width="54" height="122" rx="6" fill={palette.accent} opacity=".7" />
            <rect x="350" y="286" width="54" height="80" rx="6" fill={palette.accent} opacity=".4" />
            <circle cx="442" cy="330" r="34" fill={palette.accent} opacity=".18" />
          </>
        ) : null}
        {variant === 2 ? (
          <>
            <rect x="118" y="170" width="404" height="232" rx="16" fill="#1e232c" opacity=".9" />
            <rect x="140" y="192" width="360" height="188" rx="8" fill="#eaf2fb" />
            <rect x="162" y="214" width="148" height="14" rx="7" fill={palette.accent} opacity=".6" />
            <rect x="162" y="248" width="316" height="10" rx="5" fill="#cfdeee" />
            <rect x="162" y="272" width="246" height="10" rx="5" fill="#dce8f4" />
            <rect x="162" y="296" width="286" height="10" rx="5" fill="#dce8f4" />
            <rect x="162" y="328" width="120" height="28" rx="14" fill={palette.accent} opacity=".85" />
            <path d="M270 402h100l30 42H240Z" fill="#c5d7ea" />
          </>
        ) : null}
      </svg>
    </div>
  );
}

export default function HomePage() {
  const router = useRouter();
  const zoneRef = useRef<HTMLDivElement>(null);
  const stepRefs = useRef<Array<HTMLElement | null>>([]);
  const [fanProgress, setFanProgress] = useState(0);
  const [activeStep, setActiveStep] = useState(0);
  const [staticLayout, setStaticLayout] = useState(false);
  const [email, setEmail] = useState('');
  const growth = useInView<HTMLElement>();
  const pricing = useInView<HTMLElement>();
  const security = useInView<HTMLElement>();
  const footer = useInView<HTMLElement>();

  useEffect(() => {
    const compact = window.matchMedia('(max-width: 859px)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setStaticLayout(compact.matches || reduced.matches);
    update();
    compact.addEventListener('change', update);
    reduced.addEventListener('change', update);
    return () => {
      compact.removeEventListener('change', update);
      reduced.removeEventListener('change', update);
    };
  }, []);

  useEffect(() => {
    if (staticLayout) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const zone = zoneRef.current;
      if (!zone) return;
      const rect = zone.getBoundingClientRect();
      const distance = Math.max(1, rect.height - window.innerHeight);
      setFanProgress(Math.min(1, Math.max(0, -rect.top / distance)));
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [staticLayout]);

  useEffect(() => {
    if (staticLayout) return;
    const update = () => {
      const middle = window.innerHeight / 2;
      let best = 0;
      let distance = Number.POSITIVE_INFINITY;
      stepRefs.current.forEach((element, index) => {
        if (!element) return;
        const rect = element.getBoundingClientRect();
        const current = Math.abs(rect.top + rect.height / 2 - middle);
        if (current < distance) {
          distance = current;
          best = index;
        }
      });
      setActiveStep(best);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [staticLayout]);

  const eased = fanProgress * fanProgress * (3 - 2 * fanProgress);

  return (
    <div className="overflow-x-hidden bg-white">
      <div
        className="navwrap fixed left-0 right-0 z-50 flex justify-center px-3 pt-3"
        style={{ top: 'calc(env(safe-area-inset-top, 0px) + 8px)' }}
      >
        <nav
          className="glass-nav flex w-full items-center gap-1.5 py-2 pl-6 pr-2"
          style={{ width: 'min(calc(100% - 24px), 880px)' }}
          aria-label="Main navigation"
        >
          <Link href="/" className="shrink-0 text-[20px] font-bold tracking-[-.01em] text-ink">
            <span aria-hidden="true" className="mr-2 inline-block h-3 w-3 rounded-full bg-blue" />
            Meridian
          </Link>
          <div className="mx-auto hidden items-center gap-1 min-[860px]:flex">
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="rounded-full px-4 py-2.5 text-[15px] font-semibold text-muted transition-colors duration-200 hover:bg-black/5 hover:text-ink"
              >
                {link.label}
              </Link>
            ))}
          </div>
          <Link href="/login" className="btn btn-primary ml-auto shrink-0 px-6 py-2.5 text-sm">
            Open account
          </Link>
        </nav>
      </div>

      <section className="grid min-h-[640px] grid-cols-1 bg-white min-[860px]:h-[100svh] min-[860px]:grid-cols-2">
        <div
          className="flex flex-col justify-center px-6 pb-[52px] pt-[112px] text-white min-[860px]:rounded-br-panel min-[860px]:px-[clamp(26px,4vw,56px)] min-[860px]:pb-12 min-[860px]:pt-24"
          style={{
            background: 'radial-gradient(at 70% 50%, rgba(28,105,212,.52) 0%, rgba(30,35,44,0) 68%), var(--bg)'
          }}
        >
          <h1
            className="reveal max-w-[490px] text-[clamp(32px,3.6vw,50px)] font-bold leading-[1.12] tracking-[-.025em] text-white"
            style={{ animationDelay: '.05s' }}
          >
            Business banking that keeps up with your cash flow
          </h1>
          <p
            className="reveal mt-4 max-w-[430px] text-[18px] text-muted-d"
            style={{ animationDelay: '.17s' }}
          >
            Open an account online, pay suppliers anywhere, and see every balance in one place.
          </p>
          <div className="reveal mt-7 flex flex-wrap gap-3" style={{ animationDelay: '.29s' }}>
            <Link href="/login" className="btn btn-primary">
              Open an account
            </Link>
            <Link href="#pricing" className="btn btn-white">
              See pricing
            </Link>
          </div>
        </div>
        <div className="flex items-center justify-center overflow-visible bg-white px-4 pb-8 pt-4 min-[860px]:justify-end min-[860px]:pb-4 min-[860px]:pr-3.5 min-[860px]:pt-[76px]">
          <div
            className="relative aspect-[4/3.6] w-full max-w-[460px] overflow-hidden rounded-panel bg-blue-t shadow-card min-[860px]:mr-[-10%] min-[860px]:h-[min(580px,86svh)] min-[860px]:w-[calc(min(610px,98%)*1.1)] min-[860px]:max-w-none min-[860px]:aspect-auto min-[860px]:translate-x-[-10%]"
          >
            <Illustration variant={0} />
            <div className="absolute left-5 top-5 inline-flex items-center gap-3 rounded-full bg-white/90 px-[18px] py-2.5 text-sm font-semibold text-ink backdrop-blur-md">
              <span aria-hidden="true" className="h-3 w-3 rounded-full bg-blue" />
              Your dedicated account manager
            </div>
          </div>
        </div>
      </section>

      {staticLayout ? (
        <section id="products" className="scroll-mt-24 bg-white px-4 py-20">
          <div className="mx-auto max-w-[1160px]">
            <div className="text-center">
              <h2 className="text-[clamp(30px,4.4vw,44px)] font-bold tracking-[-.02em]">
                Everything your business needs to move money
              </h2>
              <p className="lead mx-auto mt-3.5 max-w-[540px] text-[18px] text-muted">
                Three products, one login. Keep scrolling to lay them out.
              </p>
            </div>
            <div className="mx-auto mt-10 flex max-w-[340px] flex-col gap-4">
              {products.map((product) => (
                <div
                  key={product.title}
                  className="dark-card min-h-[280px]"
                  style={{
                    background: 'radial-gradient(at 70% 40%, rgba(28,105,212,.4) 0%, rgba(30,35,44,0) 68%), var(--bg)'
                  }}
                >
                  <div className="h-1.5 w-9 rounded-full bg-blue-light" />
                  <h3 className="mt-8 text-xl font-bold text-white">{product.title}</h3>
                  <p className="mt-2.5 text-[15px] text-muted-d">{product.body}</p>
                  <Link href="/login" className="mt-[18px] inline-block text-[15px] font-semibold text-blue-light">
                    {product.link}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : (
        <div ref={zoneRef} className="relative h-[260vh] bg-white">
          <div className="sticky top-0 flex h-[100svh] min-h-[640px] items-stretch overflow-hidden px-4 py-4">
            <div
              className="relative w-full overflow-hidden rounded-panel bg-white"
              style={{ background: 'radial-gradient(at 50% 100%, rgba(28,105,212,.08) 0%, rgba(255,255,255,0) 62%)' }}
            >
              <div
                className="absolute left-1/2 z-10 w-[min(680px,92%)] -translate-x-1/2 text-center"
                style={{ top: 'clamp(88px,14vh,130px)' }}
              >
                <h2 className="text-[clamp(30px,4.4vw,44px)] font-bold tracking-[-.02em]">
                  Everything your business needs to move money
                </h2>
                <p className="lead mx-auto mt-3.5 text-[18px] text-muted">
                  Three products, one login. Keep scrolling to lay them out.
                </p>
              </div>
              {products.map((product, index) => {
                const offset = index - 1;
                const foldedX = offset * 34;
                const spreadX = offset * 376;
                const x = foldedX + (spreadX - foldedX) * eased;
                const rotation = offset * 7 * (1 - eased);
                const depth = (index === 1 ? 0 : 14) * (1 - eased);
                return (
                  <div
                    key={product.title}
                    className="dark-card absolute left-1/2 h-[280px] w-[min(340px,72vw)] p-[30px]"
                    style={{
                      top: '66%',
                      zIndex: index + 1,
                      background:
                        'radial-gradient(at 70% 40%, rgba(28,105,212,.4) 0%, rgba(30,35,44,0) 68%), var(--bg)',
                      transform: `translate(-50%, -50%) translateX(${x}px) translateY(${depth}px) rotate(${rotation}deg)`
                    }}
                  >
                    <div className="h-1.5 w-9 rounded-full bg-blue-light" />
                    <h3 className="mt-8 text-xl font-bold text-white">{product.title}</h3>
                    <p className="mt-2.5 text-[15px] text-muted-d">{product.body}</p>
                    <Link href="/login" className="mt-[18px] inline-block text-[15px] font-semibold text-blue-light">
                      {product.link}
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <section id="payments" className="scroll-mt-24 bg-white px-6 py-[68px] min-[860px]:py-24">
        <div className="mx-auto grid max-w-[1160px] grid-cols-1 gap-10 min-[860px]:grid-cols-[1.38fr_.82fr] min-[860px]:gap-14">
          <div
            className={cn(
              'relative h-[420px] w-full max-w-[672px] overflow-hidden rounded-panel border border-line bg-canvas shadow-card min-[860px]:h-[610px]',
              !staticLayout && 'min-[860px]:sticky min-[860px]:top-24'
            )}
          >
            {showcase.map((item, index) => (
              <div
                key={item.caption}
                className="absolute inset-0"
                style={{
                  opacity: activeStep === index ? 1 : 0,
                  transform: `scale(${activeStep === index ? 1 : 1.04})`,
                  transition: 'opacity .65s var(--ease), transform .75s var(--ease)'
                }}
              >
                <Illustration variant={index as 0 | 1 | 2} />
              </div>
            ))}
            <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between gap-4 rounded-option border border-line bg-white/90 px-[18px] py-3 backdrop-blur-md">
              <span className="text-[13px] font-semibold text-ink">{showcase[activeStep].caption}</span>
              <div className="flex items-center gap-1.5" aria-hidden="true">
                {showcase.map((item, index) => (
                  <span
                    key={item.caption}
                    className="h-2 rounded-full bg-ink-muted transition-all duration-500 ease-brand"
                    style={{
                      width: activeStep === index ? 24 : 8,
                      backgroundColor: activeStep === index ? 'var(--blue)' : 'var(--muted)'
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
          <div>
            {showcase.map((item, index) => (
              <div
                key={item.badge}
                ref={(element) => {
                  stepRefs.current[index] = element;
                }}
                className="flex min-h-[280px] flex-col justify-center py-7 min-[860px]:min-h-[76vh] min-[860px]:py-10"
                style={{ opacity: staticLayout || activeStep === index ? 1 : 0.35, transition: 'opacity .45s var(--ease)' }}
              >
                <span className="inline-flex w-fit rounded-full bg-blue-t px-[14px] py-1.5 text-[13px] font-semibold text-blue-d">
                  {item.badge}
                </span>
                <h2 className="mt-5 text-[clamp(28px,3.2vw,40px)] font-bold leading-[1.14] tracking-[-.02em]">
                  {item.heading}
                </h2>
                <p className="mt-4 text-[18px] text-muted">{item.lead}</p>
                <ul className="mt-6 grid gap-3.5 text-[15px] text-ink-soft">
                  {item.bullets.map((bullet) => (
                    <li key={bullet} className="relative pl-7">
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-[7px] h-3 w-3 rounded-full bg-blue"
                      />
                      {bullet}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="growth"
        ref={growth.ref}
        className="relative mx-4 overflow-hidden rounded-panel px-6 py-[68px] min-[860px]:mx-6 min-[860px]:py-[104px]"
        style={{
          background: 'radial-gradient(at 75% 50%, rgba(28,105,212,.46) 0%, rgba(30,35,44,0) 62%), var(--bg)'
        }}
      >
        <div className="relative z-10 mx-auto grid max-w-[1160px] grid-cols-1 items-center gap-10 min-[860px]:grid-cols-2 min-[860px]:gap-16">
          <div
            className="rounded-[20px] bg-white p-7 shadow-overlay"
            style={{
              opacity: growth.visible ? 1 : 0,
              transform: growth.visible ? 'translateX(0)' : 'translateX(-48px)',
              filter: growth.visible ? 'blur(0)' : 'blur(6px)',
              transition: 'opacity .8s var(--ease), transform .8s var(--ease), filter .8s var(--ease)'
            }}
          >
            <p className="text-sm text-muted">Expected cash in 90 days</p>
            <p className="mt-2 text-[40px] font-bold leading-none tracking-tight text-ink tabular">
              $164,900<span className="ml-0.5 text-xl font-medium text-muted">.00</span>
            </p>
            <span className="mt-3 inline-block rounded-full bg-blue-t px-3 py-1 text-xs font-semibold text-blue-d">
              +$36,450 vs today
            </span>
            <div className="mt-6">
              <MiniBarChart
                height={150}
                data={[38, 46, 52, 60, 66, 74, 82, 92].map((value, index) => ({
                  label: `W${index + 1}`,
                  value
                }))}
              />
            </div>
            <div className="mt-5 border-t border-line pt-1">
              <div className="flex items-center justify-between gap-4 py-3 text-sm">
                <span className="text-muted">Invoices due to you</span>
                <span className="font-semibold text-[#1f7a45] tabular">+$42,300.00</span>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-line py-3 text-sm">
                <span className="text-muted">Bills due from you</span>
                <span className="font-semibold text-ink tabular">−$18,950.00</span>
              </div>
            </div>
          </div>
          <div
            style={{
              opacity: growth.visible ? 1 : 0,
              transform: growth.visible ? 'translateY(0)' : 'translateY(24px)',
              filter: growth.visible ? 'blur(0)' : 'blur(12px)',
              transition: 'opacity .9s var(--ease) .12s, transform .9s var(--ease) .12s, filter .9s var(--ease) .12s'
            }}
          >
            <h2 className="max-w-[520px] text-[clamp(30px,4vw,46px)] font-bold leading-[1.12] tracking-[-.02em] text-white">
              Know where your money will be before it moves
            </h2>
            <p className="mt-5 max-w-[500px] text-[18px] text-muted-d">
              Forecast cash weeks ahead and set aside tax and savings automatically, so growth never catches you short.
            </p>
            <ul className="mt-7 grid gap-3.5 text-[15px] text-muted-d">
              {['Automatic pots for tax, payroll and savings', 'Alerts when a balance will run low', 'One-click reports for your accountant'].map(
                (bullet) => (
                  <li key={bullet} className="relative pl-7">
                    <span aria-hidden="true" className="absolute left-0 top-[7px] h-3 w-3 rounded-full bg-blue-light" />
                    {bullet}
                  </li>
                )
              )}
            </ul>
            <Link href="/login" className="btn btn-primary mt-9">
              See how it works
            </Link>
          </div>
        </div>
      </section>

      <section
        id="pricing"
        ref={pricing.ref}
        className="mx-4 mt-20 rounded-panel bg-canvas px-6 py-[68px] min-[860px]:mx-6 min-[860px]:mt-24 min-[860px]:py-24"
      >
        <div className="mx-auto max-w-[1160px]">
          <div className="text-center">
            <h2 className="text-[clamp(30px,4.4vw,44px)] font-bold tracking-[-.02em]">
              Simple pricing that scales with you
            </h2>
            <p className="lead mx-auto mt-3.5 text-[18px] text-muted">
              No setup fees. Change plans whenever your business changes.
            </p>
          </div>
          <div className="mt-12 grid grid-cols-1 gap-4 min-[860px]:grid-cols-3">
            {plans.map((plan, index) => (
              <div
                key={plan.name}
                className="flex flex-col rounded-[20px] bg-white p-8 shadow-card"
                style={{
                  border: plan.featured ? '2px solid var(--blue)' : '1px solid var(--line)',
                  opacity: pricing.visible ? 1 : 0,
                  transform: pricing.visible ? 'translateY(0) scale(1)' : 'translateY(32px) scale(.97)',
                  filter: pricing.visible ? 'blur(0)' : 'blur(6px)',
                  transition: `opacity .8s var(--ease) ${index * 0.1}s, transform .8s var(--ease) ${index * 0.1}s, filter .8s var(--ease) ${index * 0.1}s`
                }}
              >
                <h3 className="text-xl font-bold">{plan.name}</h3>
                <p className="mt-5 text-[44px] font-bold leading-none tracking-tight text-ink tabular">
                  {plan.price}<span className="ml-1 text-[15px] font-normal text-muted"> / month</span>
                </p>
                <p className="mt-3 text-[15px] text-muted">{plan.description}</p>
                <ul className="mb-[30px] mt-[22px] grid flex-1 content-start gap-2.5 text-[15px] text-muted">
                  {plan.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
                <Link href="/login" className="btn btn-primary mt-auto w-full">
                  {plan.button}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="security"
        ref={security.ref}
        className="relative mx-4 mt-20 overflow-hidden rounded-panel px-6 py-[68px] text-center min-[860px]:mx-6 min-[860px]:mt-24 min-[860px]:py-[120px]"
        style={{
          background: 'radial-gradient(at 50% 50%, rgba(28,105,212,.42) 0%, rgba(30,35,44,0) 68%), var(--bg)'
        }}
      >
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,.5) 1px, transparent 1px)',
            backgroundSize: '18px 18px',
            opacity: security.visible ? 0 : 0.35,
            transition: 'opacity .95s var(--ease)'
          }}
          aria-hidden="true"
        />
        <div
          className="relative z-10 mx-auto max-w-[760px]"
          style={{
            opacity: security.visible ? 1 : 0,
            transform: security.visible ? 'translate(0,0) scale(1)' : 'translate(28px,-24px) scale(.95)',
            filter: security.visible ? 'blur(0)' : 'blur(16px)',
            transition: 'opacity .95s var(--ease), transform .95s var(--ease), filter .95s var(--ease)'
          }}
        >
          <h2 className="text-[clamp(30px,4.4vw,44px)] font-bold tracking-[-.02em] text-white">
            Bank with a team that protects your money
          </h2>
          <p className="mx-auto mt-4 max-w-[600px] text-[18px] text-muted-d">
            Two-step sign-in, payment approvals and real-time alerts come on every plan.
          </p>
          <form
            className="mx-auto mt-8 flex max-w-[520px] items-center gap-2 rounded-full bg-white py-2 pl-7 pr-2 shadow-card"
            onSubmit={(event) => {
              event.preventDefault();
              router.push('/login');
            }}
          >
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Work email"
              aria-label="Work email"
              className="min-w-0 flex-1 border-none bg-transparent text-[16px] text-ink outline-none placeholder:text-muted"
            />
            <button type="submit" className="btn btn-primary px-[26px] py-3 text-sm">
              Get started
            </button>
          </form>
        </div>
      </section>

      <footer ref={footer.ref} className="mt-20 border-t border-line bg-white px-6 pb-10 pt-14 text-sm text-muted">
        <div className="mx-auto max-w-[1160px]">
          <div className="grid grid-cols-2 gap-8 min-[860px]:grid-cols-[1.4fr_1fr_1fr_1fr]">
            <div
              style={{
                opacity: footer.visible ? 1 : 0,
                transform: footer.visible ? 'translateY(0)' : 'translateY(18px)',
                filter: footer.visible ? 'blur(0)' : 'blur(6px)',
                transition: 'opacity .8s var(--ease), transform .8s var(--ease), filter .8s var(--ease)'
              }}
            >
              <p className="text-[20px] font-bold tracking-[-.01em] text-ink">
                <span aria-hidden="true" className="mr-2 inline-block h-3 w-3 rounded-full bg-blue" />
                Meridian
              </p>
              <p className="mt-2.5 max-w-[260px]">Business banking for growing companies.</p>
            </div>
            {footerColumns.map((column, index) => (
              <div
                key={column.title}
                style={{
                  opacity: footer.visible ? 1 : 0,
                  transform: footer.visible ? 'translateY(0)' : 'translateY(18px)',
                  filter: footer.visible ? 'blur(0)' : 'blur(6px)',
                  transition: `opacity .8s var(--ease) ${(index + 1) * 0.06}s, transform .8s var(--ease) ${(index + 1) * 0.06}s, filter .8s var(--ease) ${(index + 1) * 0.06}s`
                }}
              >
                <p className="text-sm font-bold text-ink">{column.title}</p>
                <ul className="mt-2 grid gap-1">
                  {column.links.map((link) => (
                    <li key={link}>
                      <Link href="#products" className="block py-1 transition-colors hover:text-ink hover:underline">
                        {link}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p
            className="mt-10 border-t border-line pt-6 text-[13px]"
            style={{
              opacity: footer.visible ? 1 : 0,
              transition: 'opacity .8s var(--ease) .3s'
            }}
          >
            © 2026 Meridian. All rights reserved. Privacy · Terms
          </p>
        </div>
      </footer>
    </div>
  );
}
