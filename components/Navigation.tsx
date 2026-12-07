'use client';

import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ChevronDown, Menu, Settings } from 'lucide-react';
import { Button } from './ui/button';
import { FeedbackPanel } from './FeedbackPanel';
import { ThemeToggle } from './ThemeToggle';
import {
  canAccessModule,
  isSuperAdminRole,
  type AppModule,
  type UserRole,
} from '@/lib/roles';
import { text } from '@/src/constants/text';

type PageKey =
  | 'dashboard'
  | 'drivers'
  | 'trucks'
  | 'assignments'
  | 'trips'
  | 'summary'
  | 'gross-profit'
  | 'running-balance'
  | 'tolls'
  | 'configurations'
  | 'retention'
  | 'settings'
  | 'detention'
  | 'driver-comms'
  | 'culture-survey';

interface NavigationProps {
  currentPage: PageKey;
}

/** Gross Profit dropdown — labels match the product menu mockup. */
const GP_CHILDREN: { href: string; label: string; key: PageKey }[] = [
  { href: '/gross-profit', label: 'Gross Profit table', key: 'gross-profit' },
  {
    href: '/gross-profit/running-balance',
    label: text.runningBalance.nav,
    key: 'running-balance',
  },
  { href: '/admin/tolls', label: 'Toll Transactions', key: 'tolls' },
  { href: '/admin/summary', label: 'Summary', key: 'summary' },
  { href: '/admin/configurations', label: 'Configurations', key: 'configurations' },
];

const GP_CHILD_KEYS = new Set(GP_CHILDREN.map((c) => c.key));

type RetentionNavItem = {
  href: string;
  label: string;
  view: string | null;
};

const RETENTION_CHILDREN: RetentionNavItem[] = [
  { href: '/retention', label: 'Overview', view: null },
  { href: '/retention?view=responses', label: 'Responses', view: 'responses' },
  { href: '/retention?view=referrals', label: 'Referrals', view: 'referrals' },
  { href: '/retention?view=at-risk', label: 'At Risk', view: 'at-risk' },
  { href: '/retention?view=reasons', label: 'Summary', view: 'reasons' },
  {
    href: '/retention?view=configure',
    label: 'Configuration',
    view: 'configure',
  },
];

const DETENTION_CHILDREN: { href: string; label: string; match: string }[] = [
  { href: '/detention', label: 'Board', match: '/detention' },
  { href: '/detention/summary', label: 'Summary', match: '/detention/summary' },
  {
    href: '/detention/compliance',
    label: 'Compliance',
    match: '/detention/compliance',
  },
];

const CULTURE_CHILDREN: { href: string; label: string; match: string }[] = [
  { href: '/culture', label: 'Overview', match: '/culture' },
  { href: '/culture/surveys', label: 'Surveys', match: '/culture/surveys' },
  { href: '/culture/positions', label: 'Positions', match: '/culture/positions' },
  {
    href: '/culture/invitations',
    label: 'Invitations',
    match: '/culture/invitations',
  },
  {
    href: '/culture/org-charts',
    label: 'Org charts',
    match: '/culture/org-charts',
  },
  { href: '/culture/users', label: 'Users', match: '/culture/users' },
];

const DRIVER_COMMS_CHILDREN: { href: string; label: string; match: string }[] =
  [
    { href: '/driver-comms', label: 'Inbox', match: '/driver-comms' },
    {
      href: '/driver-comms/broadcast',
      label: 'Broadcast',
      match: '/driver-comms/broadcast',
    },
    {
      href: '/driver-comms/campaigns',
      label: 'Campaigns',
      match: '/driver-comms/campaigns',
    },
  ];

function linkClass(active: boolean, withIcon = false) {
  return `${withIcon ? 'flex items-center gap-2' : 'block'} px-3 py-2 rounded-md text-sm font-medium transition ${
    active
      ? 'bg-muted text-foreground'
      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
  }`;
}

function roleBadge(role: UserRole): string {
  if (isSuperAdminRole(role)) return 'Super Admin';
  if (role === 'staff') return 'Staff';
  return 'Admin';
}

function NavigationInner({ currentPage }: NavigationProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const onRetention = pathname.startsWith('/retention');
  const onSettings = pathname.startsWith('/settings');
  const retentionView = searchParams.get('view');

  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<UserRole>('admin');
  const [modules, setModules] = useState<AppModule[]>([
    'dashboard',
    'gross-profit',
    'retention',
  ]);
  const [gpOpen, setGpOpen] = useState(() => GP_CHILD_KEYS.has(currentPage));
  const [retentionOpen, setRetentionOpen] = useState(
    () => currentPage === 'retention' || onRetention
  );
  const [detentionOpen, setDetentionOpen] = useState(
    () => currentPage === 'detention' || pathname.startsWith('/detention')
  );
  const [driverCommsOpen, setDriverCommsOpen] = useState(
    () =>
      currentPage === 'driver-comms' || pathname.startsWith('/driver-comms')
  );
  const [cultureOpen, setCultureOpen] = useState(
    () =>
      currentPage === 'culture-survey' || pathname.startsWith('/culture')
  );

  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        if (cancelled || !json?.user) return;
        const nextRole = (json.user.role || 'admin') as UserRole;
        setRole(nextRole);
        if (Array.isArray(json.user.modules) && json.user.modules.length) {
          setModules(json.user.modules as AppModule[]);
        }
      })
      .catch(() => {
        /* keep defaults until proven otherwise */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const showDashboard = canAccessModule(modules, 'dashboard');
  const showGp = canAccessModule(modules, 'gross-profit');
  const showRetention = canAccessModule(modules, 'retention');
  const showDetention = canAccessModule(modules, 'detention');
  const showDriverComms = canAccessModule(modules, 'driver-comms');
  const showCultureSurvey = canAccessModule(modules, 'culture-survey');
  const onDetention = pathname.startsWith('/detention');
  const onCulture = pathname.startsWith('/culture');
  const onDriverComms = pathname.startsWith('/driver-comms');

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  };

  const retentionSectionActive = currentPage === 'retention' || onRetention;

  return (
    <>
      <div className="md:hidden fixed top-0 inset-x-0 z-30 h-14 bg-card border-b border-border flex items-center justify-between px-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="XXII Century" className="h-7 w-auto" />
        <button
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle navigation"
          className="p-2 -mr-2 text-foreground"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {open && (
        <div
          className="md:hidden fixed inset-0 z-30 bg-black/40"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-60 bg-card border-r border-border flex flex-col transition-transform duration-200 md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-4 py-4 border-b border-border">
          <Link
            href="/dashboard"
            onClick={() => setOpen(false)}
            aria-label="XXII Century"
            className="block"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="XXII Century" className="w-full h-auto" />
          </Link>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {showDashboard && (
            <Link
              href="/dashboard"
              onClick={() => setOpen(false)}
              className={linkClass(
                currentPage === 'dashboard' &&
                  !onSettings &&
                  !onRetention &&
                  !onDetention &&
                  !onCulture
              )}
            >
              Dashboard
            </Link>
          )}

          {showGp && (
            <div>
              <button
                type="button"
                onClick={() => setGpOpen((v) => !v)}
                aria-expanded={gpOpen}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition ${
                  GP_CHILD_KEYS.has(currentPage)
                    ? 'bg-muted/60 text-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
              >
                Gross Profit
                <ChevronDown
                  className={`w-4 h-4 shrink-0 transition-transform ${gpOpen ? 'rotate-180' : ''}`}
                />
              </button>
              {gpOpen && (
                <div className="mt-1 ml-2 pl-2 border-l border-border space-y-1">
                  {GP_CHILDREN.map((item) => (
                    <Link
                      key={item.key}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className={linkClass(currentPage === item.key)}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {showRetention && (
            <div>
              <button
                type="button"
                onClick={() => setRetentionOpen((v) => !v)}
                aria-expanded={retentionOpen}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition ${
                  retentionSectionActive
                    ? 'bg-muted/60 text-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
              >
                Retention
                <ChevronDown
                  className={`w-4 h-4 shrink-0 transition-transform ${
                    retentionOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {retentionOpen && (
                <div className="mt-1 ml-2 pl-2 border-l border-border space-y-1">
                  {RETENTION_CHILDREN.map((item) => {
                    const active =
                      onRetention &&
                      (item.view == null
                        ? !retentionView
                        : retentionView === item.view);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className={linkClass(active)}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {showDetention && (
            <div>
              <button
                type="button"
                onClick={() => setDetentionOpen((v) => !v)}
                aria-expanded={detentionOpen}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition ${
                  onDetention
                    ? 'bg-muted/60 text-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
              >
                Detention
                <ChevronDown
                  className={`w-4 h-4 shrink-0 transition-transform ${
                    detentionOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {detentionOpen && (
                <div className="mt-1 ml-2 pl-2 border-l border-border space-y-1">
                  {DETENTION_CHILDREN.map((item) => {
                    const active =
                      item.match === '/detention'
                        ? pathname === '/detention'
                        : pathname.startsWith(item.match);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className={linkClass(active)}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {showCultureSurvey && (
            <div>
              <button
                type="button"
                onClick={() => setCultureOpen((v) => !v)}
                aria-expanded={cultureOpen}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition ${
                  onCulture
                    ? 'bg-muted/60 text-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
              >
                Culture / Hiring
                <ChevronDown
                  className={`w-4 h-4 shrink-0 transition-transform ${
                    cultureOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {cultureOpen && (
                <div className="mt-1 ml-2 pl-2 border-l border-border space-y-1">
                  {CULTURE_CHILDREN.map((item) => {
                    const active =
                      item.match === '/culture'
                        ? pathname === '/culture'
                        : pathname.startsWith(item.match);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className={linkClass(active)}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {showDriverComms && (
            <div>
              <button
                type="button"
                onClick={() => setDriverCommsOpen((v) => !v)}
                aria-expanded={driverCommsOpen}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition ${
                  onDriverComms
                    ? 'bg-muted/60 text-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
              >
                Driver Comms
                <ChevronDown
                  className={`w-4 h-4 shrink-0 transition-transform ${
                    driverCommsOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {driverCommsOpen && (
                <div className="mt-1 ml-2 pl-2 border-l border-border space-y-1">
                  {DRIVER_COMMS_CHILDREN.map((item) => {
                    const active =
                      item.match === '/driver-comms'
                        ? pathname === '/driver-comms'
                        : pathname.startsWith(item.match);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className={linkClass(active)}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </nav>

        <div className="p-3 border-t border-border space-y-2">
          <div className="px-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            {roleBadge(role)}
          </div>
          <Link
            href="/settings"
            onClick={() => setOpen(false)}
            className={linkClass(onSettings || currentPage === 'settings', true)}
          >
            <Settings className="w-4 h-4 shrink-0" aria-hidden />
            <span>Settings</span>
          </Link>
          <FeedbackPanel modules={modules} />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button
              onClick={handleLogout}
              variant="outline"
              className="flex-1 text-foreground"
            >
              Logout
            </Button>
          </div>
        </div>
      </aside>
    </>
  );
}

/** Suspense boundary required for useSearchParams in App Router. */
export function Navigation({ currentPage }: NavigationProps) {
  return (
    <Suspense fallback={null}>
      <NavigationInner currentPage={currentPage} />
    </Suspense>
  );
}
