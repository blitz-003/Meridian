'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import { useAppDispatch, useAppSelector } from '@/src/app/hooks';
import { setSidebarOpen } from '@/src/features/ui/uiSlice';
import { cn } from '@/src/lib/utils';
import { ToastHost } from '@/components/ui/ToastHost';
import { NotificationBell } from './NotificationBell';
import { ThemeToggle } from './ThemeToggle';

export interface ShellLink {
  label: string;
  href: string;
  current?: boolean;
  onClick?: () => void;
}

export interface ShellPageLink {
  label: string;
  href?: string;
  onClick?: () => void;
  active?: boolean;
  current?: boolean;
}

interface DashboardShellProps {
  links: ShellLink[];
  current: string;
  pageLinks?: ShellPageLink[];
  pageLinksLabel?: string;
  action?: ReactNode;
  children: ReactNode;
}

const roleLabels: Record<string, string> = {
  CUSTOMER: 'Customer',
  STAFF: 'Bank staff',
  ADMIN: 'Administrator'
};

function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className={cn('inline-flex items-center text-[20px] font-bold tracking-[-.01em]', light ? 'text-white' : 'text-ink')}>
      <span aria-hidden="true" className="mr-2 h-3 w-3 rounded-full bg-blue-light" />
      Meridian
    </span>
  );
}

interface SidebarContentProps {
  links: ShellLink[];
  current: string;
  pageLinks?: ShellPageLink[];
  pageLinksLabel?: string;
  name: string;
  role: string;
  onSignOut: () => void;
  onNavigate: () => void;
}

function SidebarContent({
  links,
  current,
  pageLinks,
  pageLinksLabel = 'On this page',
  name,
  role,
  onSignOut,
  onNavigate
}: SidebarContentProps) {
  return (
    <div className="relative z-10 flex h-full flex-col">
      <div className="mb-[22px]">
        <Logo light />
      </div>
      <nav className="flex flex-col gap-1.5" aria-label="Main navigation">
        {links.map((link) => {
          const isCurrent = link.current ?? link.href === current;
          return (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => {
                link.onClick?.();
                onNavigate();
              }}
              className={cn('side-link', isCurrent && 'active')}
              aria-current={isCurrent ? 'page' : undefined}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
      {pageLinks?.length ? (
        <div className="mt-7 border-t border-white/10 pt-5">
          <p className="px-4 text-[13px] font-semibold text-muted-d">{pageLinksLabel}</p>
          <div className="mt-2 flex flex-col gap-1">
            {pageLinks.map((link) => {
              const className = cn('side-link', (link.active || link.current) && 'active');
              if (link.href) {
                  return (
                    <Link
                      key={link.href ?? link.label}
                      href={link.href}
                      onClick={() => {
                        link.onClick?.();
                        onNavigate();
                      }}
                      className={className}
                    >
                      {link.label}
                    </Link>
                  );
              }
              return (
                <button
                  key={link.label}
                  type="button"
                  onClick={() => {
                    link.onClick?.();
                    onNavigate();
                  }}
                  className={className}
                >
                  {link.label}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
      <div className="mt-auto border-t border-white/10 pt-5">
        <p className="px-4 text-sm font-bold text-white">{name}</p>
        <p className="px-4 pb-4 pt-1 text-[13px] text-muted-d">{role}</p>
        <button type="button" onClick={onSignOut} className="btn btn-white w-full">
          Sign out
        </button>
      </div>
    </div>
  );
}

export function DashboardShell({ links, current, pageLinks = [], pageLinksLabel, action, children }: DashboardShellProps) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { data: session } = useSession();
  const sidebarOpen = useAppSelector((state) => state.ui.sidebarOpen);
  const [panelMounted, setPanelMounted] = useState(false);

  const name = session?.user?.name ?? 'Meridian user';
  const rawRole = (session?.user as unknown as { role?: string } | undefined)?.role ?? 'CUSTOMER';
  const role = roleLabels[rawRole] ?? rawRole;

  const closeSidebar = useCallback(() => dispatch(setSidebarOpen(false)), [dispatch]);

  const handleSignOut = useCallback(async () => {
    closeSidebar();
    await signOut({ redirect: false });
    router.push('/login');
  }, [closeSidebar, router]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeSidebar();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [sidebarOpen, closeSidebar]);

  useEffect(() => {
    const query = window.matchMedia('(min-width: 860px)');
    const handleChange = (event: MediaQueryListEvent) => {
      if (event.matches) closeSidebar();
    };
    query.addEventListener('change', handleChange);
    return () => query.removeEventListener('change', handleChange);
  }, [closeSidebar]);

  useEffect(() => {
    if (sidebarOpen) {
      setPanelMounted(true);
      return;
    }
    const timer = window.setTimeout(() => setPanelMounted(false), 500);
    return () => window.clearTimeout(timer);
  }, [sidebarOpen]);

  const renderNavLink = (link: ShellPageLink) => {
    const className = cn(
      'rounded-full px-4 py-2.5 text-sm font-semibold transition-colors duration-200',
      link.active || link.current ? 'bg-blue-t text-blue-d' : 'text-muted hover:bg-[#f1f6fd] hover:text-ink'
    );
    if (link.href) {
      return (
        <Link key={link.href ?? link.label} href={link.href} onClick={link.onClick} className={className}>
          {link.label}
        </Link>
      );
    }
    return (
      <button key={link.label} type="button" onClick={link.onClick} className={className}>
        {link.label}
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-canvas">
      <div className="mx-auto grid max-w-[1476px] gap-5 p-3 min-[860px]:grid-cols-[264px_minmax(0,1fr)] min-[860px]:p-4">
        <aside className="hidden min-[860px]:block">
          <div className="side-panel sticky top-4 flex h-[calc(100vh-32px)] flex-col px-4 py-7">
            <SidebarContent
              links={links}
              current={current}
              pageLinksLabel={pageLinksLabel}
              name={name}
              role={role}
              onSignOut={handleSignOut}
              onNavigate={closeSidebar}
            />
          </div>
        </aside>
        <div className="min-w-0">
          <div className="sticky top-3 z-30 mb-7 w-full">
            <div className="glass-nav flex items-center gap-2 py-2 pl-2 pr-2 min-[860px]:pl-6">
              <button
                type="button"
                onClick={() => dispatch(setSidebarOpen(!sidebarOpen))}
                aria-label={sidebarOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={sidebarOpen}
                className="flex h-10 w-10 shrink-0 flex-col items-center justify-center gap-[5px] rounded-full border border-line bg-white min-[860px]:hidden"
              >
                <span
                  className="block h-[2px] w-[18px] rounded-full bg-ink transition-transform duration-300"
                  style={{ transform: sidebarOpen ? 'translateY(7px) rotate(45deg)' : undefined }}
                />
                <span
                  className="block h-[2px] w-[18px] rounded-full bg-ink transition-opacity duration-300"
                  style={{ opacity: sidebarOpen ? 0 : 1 }}
                />
                <span
                  className="block h-[2px] w-[18px] rounded-full bg-ink transition-transform duration-300"
                  style={{ transform: sidebarOpen ? 'translateY(-7px) rotate(-45deg)' : undefined }}
                />
              </button>
              <Link href="/" className="shrink-0" aria-label="Meridian home">
                <Logo />
              </Link>
              {pageLinks?.length ? (
                <nav className="mx-auto hidden items-center gap-1 min-[860px]:flex" aria-label="On this page">
                  {pageLinks.map(renderNavLink)}
                </nav>
              ) : null}
              <div className="ml-auto flex items-center gap-2">
                <ThemeToggle />
                <NotificationBell />
                {action ? <div className="shrink-0">{action}</div> : null}
              </div>
            </div>
          </div>
          <main className="mx-auto w-full max-w-[1160px] p-4">{children}</main>
        </div>
      </div>

      {panelMounted ? (
        <div className="fixed inset-0 z-40 min-[860px]:hidden">
          <div
            className="absolute inset-0"
            style={{
              background: 'rgba(24,28,36,.55)',
              backdropFilter: 'blur(4px)',
              opacity: sidebarOpen ? 1 : 0,
              transition: 'opacity .4s var(--ease)',
              pointerEvents: sidebarOpen ? 'auto' : 'none'
            }}
            onClick={closeSidebar}
            aria-hidden="true"
          />
          <div
            className="side-panel absolute bottom-3 left-3 top-3 w-[280px] overflow-y-auto px-4 py-7 shadow-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            style={{
              transform: sidebarOpen ? 'translateX(0)' : 'translateX(-115%)',
              transition: 'transform .5s var(--ease)'
            }}
          >
            <SidebarContent
              links={links}
              current={current}
              pageLinks={pageLinks}
              pageLinksLabel={pageLinksLabel}
              name={name}
              role={role}
              onSignOut={handleSignOut}
              onNavigate={closeSidebar}
            />
          </div>
        </div>
      ) : null}
      <ToastHost />
    </div>
  );
}

export default DashboardShell;
