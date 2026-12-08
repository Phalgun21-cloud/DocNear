import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  CalendarClock,
  CalendarDays,
  ChevronsLeft,
  ChevronsRight,
  ChevronsUpDown,
  Clock,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Sparkles,
  Stethoscope,
  Sun,
  UserPlus,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useUI } from '../../contexts/UIContext';
import { supabase } from '../../lib/supabase';
import { browserTimeZone, formatDate, formatTime, todayInTimeZone } from '../../lib/dates';
import { cn } from '../../lib/styles';
import { modKey } from '../../lib/platform';
import type { AppointmentStatus } from '../../types';
import { Avatar, ButtonLink, Dropdown, IconButton, MenuItem, StatusBadge } from '../ui';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

function navFor(userType: 'patient' | 'doctor' | null): { section: string; items: NavItem[] }[] {
  if (userType === 'doctor') {
    return [
      {
        section: 'Practice',
        items: [
          { to: '/doctor', label: 'Overview', icon: LayoutDashboard, end: true },
          { to: '/doctor/appointments', label: 'Appointments', icon: CalendarDays },
          { to: '/doctor/schedule', label: 'Working hours', icon: Clock },
        ],
      },
      { section: 'Account', items: [{ to: '/doctor/profile', label: 'Settings', icon: Settings }] },
    ];
  }
  if (userType === 'patient') {
    return [
      {
        section: 'Care',
        items: [
          { to: '/patient', label: 'Overview', icon: LayoutDashboard, end: true },
          { to: '/doctors', label: 'Find doctors', icon: Stethoscope },
          { to: '/patient/appointments', label: 'Appointments', icon: CalendarDays },
        ],
      },
      { section: 'Account', items: [{ to: '/patient/profile', label: 'Settings', icon: Settings }] },
    ];
  }
  return [
    {
      section: 'Explore',
      items: [
        { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
        { to: '/doctors', label: 'Find doctors', icon: Stethoscope },
      ],
    },
    {
      section: 'Account',
      items: [
        { to: '/login', label: 'Sign in', icon: LogIn },
        { to: '/signup', label: 'Create account', icon: UserPlus },
      ],
    },
  ];
}

export function Logo({ compact, light }: { compact?: boolean; light?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2 rounded-md" aria-label="DocNear home">
      <span className="bg-brand flex h-7 w-7 items-center justify-center rounded-[8px] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2),0_6px_14px_-6px_rgb(37_99_235/0.8)]">
        <svg viewBox="0 0 48 20" className="h-3 w-6" aria-hidden>
          <path d="M2 11h8l3-7 5 13 4-9 2 3h22" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      {!compact && <span className={cn('font-display text-[16px] font-bold tracking-tight', light ? 'text-white' : 'text-fg')}>DocNear</span>}
    </Link>
  );
}

/** Live counts shown as badges next to nav items. */
function useNavCounts(): Record<string, number> {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [counts, setCounts] = useState<Record<string, number>>({});
  useEffect(() => {
    if (!user) return;
    let active = true;
    const run = async () => {
      if (user.userType === 'doctor') {
        const { count } = await supabase.from('appointments').select('id', { count: 'exact', head: true }).eq('doctor_id', user.id).eq('status', 'pending');
        if (active) setCounts({ '/doctor/appointments': count ?? 0 });
      } else {
        const { count } = await supabase
          .from('appointments')
          .select('id', { count: 'exact', head: true })
          .eq('patient_id', user.id)
          .in('status', ['pending', 'confirmed'])
          .gte('appointment_date', todayInTimeZone(browserTimeZone()));
        if (active) setCounts({ '/patient/appointments': count ?? 0 });
      }
    };
    void run();
    const t = setInterval(() => void run(), 60_000);
    return () => {
      active = false;
      clearInterval(t);
    };
  }, [user, pathname]);
  return counts;
}

function SidebarContent({ onNavigate, collapsed = false }: { onNavigate?: () => void; collapsed?: boolean }) {
  const { user, loading, signOut } = useAuth();
  const { toggleTheme, theme, setAssistantOpen, toggleSidebar } = useUI();
  const navigate = useNavigate();
  const counts = useNavCounts();
  const groups = navFor(loading ? null : user?.userType ?? null);
  const cta = user?.userType === 'doctor' ? { to: '/doctor/appointments', label: 'Review requests', icon: CalendarClock } : user ? { to: '/doctors', label: 'Find a doctor', icon: Search } : null;

  const handleSignOut = async () => {
    onNavigate?.();
    await signOut();
  };

  const label = (text: string) => (
    <AnimatePresence initial={false}>
      {!collapsed && (
        <motion.span initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -6 }} transition={{ duration: 0.16 }} className="truncate">
          {text}
        </motion.span>
      )}
    </AnimatePresence>
  );

  let itemIndex = 0;

  return (
    <div className="flex h-full flex-col">
      <div className={cn('flex h-16 shrink-0 items-center', collapsed ? 'justify-center px-2' : 'justify-between pl-5 pr-3')}>
        <Logo compact={collapsed} />
        {!collapsed && onNavigate === undefined && (
          <IconButton label="Collapse sidebar" onClick={toggleSidebar} className="h-7 w-7 text-faint hover:text-fg">
            <ChevronsLeft className="h-4 w-4" />
          </IconButton>
        )}
      </div>

      {cta && (
        <div className={cn('pb-2', collapsed ? 'px-2' : 'px-4')}>
          <NavLink
            to={cta.to}
            onClick={onNavigate}
            title={collapsed ? cta.label : undefined}
            className={cn('group relative flex h-10 items-center gap-2 overflow-hidden rounded-xl bg-accent text-[13.5px] font-semibold text-accent-fg shadow-[0_10px_20px_-12px_rgb(37_99_235/0.9)] transition-transform hover:-translate-y-0.5', collapsed ? 'justify-center' : 'px-3.5')}
          >
            <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" aria-hidden />
            <cta.icon className="relative h-4 w-4 shrink-0" />
            {!collapsed && <span className="relative truncate">{cta.label}</span>}
          </NavLink>
        </div>
      )}

      <nav className={cn('flex-1 space-y-5 overflow-y-auto py-3 no-scrollbar', collapsed ? 'px-2' : 'px-3')} aria-label="Main">
        {groups.map((g) => (
          <div key={g.section}>
            {collapsed ? <div className="mx-auto mb-2 h-px w-6 bg-line" /> : <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-faint">{g.section}</p>}
            <ul className="space-y-0.5">
              {g.items.map((item) => {
                const i = itemIndex++;
                const count = counts[item.to] ?? 0;
                return (
                  <motion.li key={item.to} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3, delay: 0.04 * i, ease: [0.22, 1, 0.36, 1] }}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={onNavigate}
                      title={collapsed ? item.label : undefined}
                      aria-label={collapsed ? item.label : undefined}
                      className={cn('group relative flex h-10 items-center gap-3 rounded-xl text-[13.5px] font-medium', collapsed ? 'justify-center' : 'px-2')}
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && <motion.span layoutId="sidebar-active" className="absolute inset-0 rounded-xl bg-accent-soft ring-1 ring-accent/15" transition={{ type: 'spring', stiffness: 520, damping: 40 }} />}
                          {!isActive && <span className="absolute inset-0 rounded-xl transition-colors group-hover:bg-subtle" />}
                          <span className={cn('relative flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-all duration-200', isActive ? 'bg-accent text-accent-fg shadow-sm' : 'text-muted group-hover:scale-110 group-hover:text-fg')}>
                            <item.icon className="h-4 w-4" strokeWidth={isActive ? 2.2 : 1.9} />
                          </span>
                          <span className={cn('relative min-w-0 flex-1', isActive ? 'font-semibold text-accent-text' : 'text-fg-2 group-hover:text-fg')}>{label(item.label)}</span>
                          <AnimatePresence>
                            {count > 0 && (
                              <motion.span
                                key={count}
                                initial={{ scale: 0.4, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.4, opacity: 0 }}
                                transition={{ type: 'spring', stiffness: 600, damping: 22 }}
                                className={cn(
                                  'relative flex min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold tabular-nums text-white',
                                  item.to.startsWith('/doctor') ? 'bg-amber-500' : 'bg-indigo-500',
                                  collapsed ? 'absolute -right-0.5 -top-0.5 h-4 min-w-4 px-1 text-[10px]' : 'h-5',
                                )}
                              >
                                {count}
                              </motion.span>
                            )}
                          </AnimatePresence>
                        </>
                      )}
                    </NavLink>
                  </motion.li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className={cn('shrink-0 space-y-2', collapsed ? 'p-2' : 'p-3')}>
        {collapsed ? (
          <>
            <IconButton label="Health assistant" onClick={() => setAssistantOpen(true)} className="mx-auto flex h-10 w-10 text-indigo-500">
              <Sparkles className="h-4 w-4" />
            </IconButton>
            {onNavigate === undefined && (
              <IconButton label="Expand sidebar" onClick={toggleSidebar} className="mx-auto flex text-faint hover:text-fg">
                <ChevronsRight className="h-4 w-4" />
              </IconButton>
            )}
          </>
        ) : (
          <button
            onClick={() => {
              onNavigate?.();
              setAssistantOpen(true);
            }}
            className="group flex w-full items-center gap-3 rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-sky-50 p-3 text-left transition-shadow hover:shadow-md dark:border-indigo-400/15 dark:from-indigo-500/10 dark:to-sky-500/5"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-500 text-white transition-transform group-hover:rotate-12">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold text-fg">Health assistant</span>
              <span className="block text-[11.5px] text-muted">Ask anything · {modKey()} J</span>
            </span>
          </button>
        )}

        {user ? (
          <Dropdown
            align="left"
            side="top"
            width="w-[216px]"
            trigger={(open) => (
              <button title={collapsed ? user.profile.full_name : undefined} className={cn('flex w-full items-center gap-2.5 rounded-xl p-2 text-left transition-colors hover:bg-subtle', open && 'bg-subtle', collapsed && 'justify-center')}>
                <span className="relative">
                  <Avatar name={user.profile.full_name} size="sm" />
                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-panel bg-emerald-500" aria-hidden />
                </span>
                {!collapsed && (
                  <>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold text-fg">
                        {user.userType === 'doctor' ? 'Dr. ' : ''}
                        {user.profile.full_name}
                      </span>
                      <span className="block truncate text-xs capitalize text-muted">{user.userType} account</span>
                    </span>
                    <ChevronsUpDown className="h-4 w-4 text-faint" />
                  </>
                )}
              </button>
            )}
          >
            {(close) => (
              <div>
                <div className="border-b border-line px-2.5 pb-2 pt-1.5">
                  <p className="truncate text-[13px] font-medium text-fg">{user.profile.full_name}</p>
                  <p className="truncate text-xs text-muted">{user.email}</p>
                </div>
                <div className="pt-1">
                  <MenuItem
                    icon={<Settings className="h-4 w-4" />}
                    onClick={() => {
                      close();
                      onNavigate?.();
                      navigate(user.userType === 'doctor' ? '/doctor/profile' : '/patient/profile');
                    }}
                  >
                    Settings
                  </MenuItem>
                  <MenuItem icon={theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />} onClick={toggleTheme}>
                    {theme === 'dark' ? 'Light theme' : 'Dark theme'}
                  </MenuItem>
                  <div className="my-1 h-px bg-line" />
                  <MenuItem icon={<LogOut className="h-4 w-4" />} danger onClick={() => void handleSignOut()}>
                    Sign out
                  </MenuItem>
                </div>
              </div>
            )}
          </Dropdown>
        ) : (
          !loading &&
          !collapsed && (
            <div className="rounded-xl border border-line bg-subtle/60 p-3">
              <p className="text-[13px] font-semibold text-fg">Ready to book?</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">A free account lets you request times and track confirmations.</p>
              <ButtonLink to="/signup" onClick={onNavigate} size="sm" className="mt-3 w-full">
                Create account
              </ButtonLink>
            </div>
          )
        )}
      </div>
    </div>
  );
}

/** Fixed sidebar; collapses to an icon rail (remembered per browser). */
export function Sidebar() {
  const { sidebarCollapsed } = useUI();
  return (
    <motion.aside
      initial={false}
      animate={{ width: sidebarCollapsed ? 64 : 240 }}
      transition={{ type: 'spring', stiffness: 420, damping: 42 }}
      className="fixed inset-y-0 left-0 z-40 hidden overflow-hidden border-r border-line bg-panel lg:block"
    >
      <SidebarContent collapsed={sidebarCollapsed} />
    </motion.aside>
  );
}

interface Notice {
  id: string;
  title: string;
  meta: string;
  status: AppointmentStatus;
}

function Notifications() {
  const { user } = useAuth();
  const [items, setItems] = useState<Notice[] | null>(null);
  const [count, setCount] = useState(0);

  const load = async () => {
    if (!user) return;
    if (user.userType === 'doctor') {
      const { data } = await supabase
        .from('appointments')
        .select('id, appointment_date, appointment_time, status, patients(profiles(full_name))')
        .eq('doctor_id', user.id)
        .eq('status', 'pending')
        .order('appointment_date')
        .limit(8);
      const rows = (data ?? []) as unknown as { id: string; appointment_date: string; appointment_time: string; status: AppointmentStatus; patients: { profiles: { full_name: string } | null } | null }[];
      setItems(rows.map((r) => ({ id: r.id, title: `${r.patients?.profiles?.full_name ?? 'Patient'} requested a visit`, meta: `${formatDate(r.appointment_date)} · ${formatTime(r.appointment_time)}`, status: r.status })));
      setCount(rows.length);
    } else {
      const { data } = await supabase
        .from('appointments')
        .select('id, appointment_date, appointment_time, status, doctors(profiles(full_name))')
        .eq('patient_id', user.id)
        .in('status', ['pending', 'confirmed'])
        .order('appointment_date')
        .limit(8);
      const rows = (data ?? []) as unknown as { id: string; appointment_date: string; appointment_time: string; status: AppointmentStatus; doctors: { profiles: { full_name: string } | null } | null }[];
      setItems(rows.map((r) => ({ id: r.id, title: `Dr. ${r.doctors?.profiles?.full_name ?? ''}`, meta: `${formatDate(r.appointment_date)} · ${formatTime(r.appointment_time)}`, status: r.status })));
      setCount(rows.filter((r) => r.status === 'confirmed').length);
    }
  };

  useEffect(() => {
    void load();
    const t = setInterval(() => void load(), 60_000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  if (!user) return null;
  const target = user.userType === 'doctor' ? '/doctor/appointments' : '/patient/appointments';

  return (
    <Dropdown
      width="w-80"
      trigger={() => (
        <IconButton label="Notifications" onClick={() => void load()} className="relative">
          <Bell className="h-4 w-4" />
          {count > 0 && <span className="absolute right-1 top-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-accent px-0.5 text-[9px] font-semibold text-accent-fg">{count}</span>}
        </IconButton>
      )}
    >
      {(close) => (
        <div>
          <div className="flex items-center justify-between px-2.5 py-2">
            <p className="text-[13px] font-semibold text-fg">{user.userType === 'doctor' ? 'Pending requests' : 'Upcoming visits'}</p>
            <Link to={target} onClick={close} className="text-xs font-medium text-accent-text hover:underline">
              View all
            </Link>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {items === null ? (
              <div className="space-y-2 p-2.5">
                <div className="skeleton h-10" />
                <div className="skeleton h-10" />
              </div>
            ) : items.length === 0 ? (
              <p className="px-2.5 py-6 text-center text-[13px] text-muted">You&apos;re all caught up.</p>
            ) : (
              items.map((n) => (
                <Link key={n.id} to={target} onClick={close} className="flex items-start gap-2.5 rounded-md px-2.5 py-2 transition-colors hover:bg-subtle">
                  <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium text-fg">{n.title}</span>
                    <span className="block text-xs text-muted">{n.meta}</span>
                  </span>
                  <StatusBadge status={n.status} />
                </Link>
              ))
            )}
          </div>
        </div>
      )}
    </Dropdown>
  );
}

export function Topbar() {
  const { user, loading } = useAuth();
  const { setPaletteOpen, toggleTheme, theme, setAssistantOpen } = useUI();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => setMobileOpen(false), [location.pathname]);

  return (
    <>
      <header className="chrome sticky top-0 z-30 flex h-14 items-center gap-2 border-b px-4 sm:px-6">
        <IconButton label="Open navigation" onClick={() => setMobileOpen(true)} className="lg:hidden">
          <Menu className="h-4 w-4" />
        </IconButton>
        <div className="lg:hidden">
          <Logo compact />
        </div>

        <button
          onClick={() => setPaletteOpen(true)}
          className="ml-1 flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md border border-line bg-canvas px-2.5 text-[13px] text-faint transition-colors hover:border-line-strong hover:text-muted sm:max-w-sm"
        >
          <Search className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">Search doctors, pages, actions…</span>
          <span className="ml-auto hidden items-center gap-0.5 sm:flex">
            <span className="kbd">{modKey()}</span>
            <span className="kbd">K</span>
          </span>
        </button>

        <div className="ml-auto flex items-center gap-1">
          <button
            onClick={() => setAssistantOpen(true)}
            className="hidden h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium text-fg-2 transition-colors hover:bg-subtle hover:text-fg sm:flex"
          >
            <Sparkles className="h-4 w-4 text-muted" strokeWidth={1.9} /> Assistant
          </button>
          <IconButton label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} onClick={toggleTheme}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={theme} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.15 }}>
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </motion.span>
            </AnimatePresence>
          </IconButton>
          {user && <Notifications />}
          {!loading && !user && (
            <div className="ml-1 hidden items-center gap-1 sm:flex">
              <ButtonLink to="/login" variant="ghost" size="sm">
                Sign in
              </ButtonLink>
              <ButtonLink to="/signup" size="sm">
                Get started
              </ButtonLink>
            </div>
          )}
        </div>
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-[60] lg:hidden">
            <motion.div className="absolute inset-0 bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobileOpen(false)} />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 420, damping: 40 }}
              className="absolute inset-y-0 left-0 w-72 border-r border-line bg-panel shadow-pop"
            >
              <IconButton label="Close navigation" onClick={() => setMobileOpen(false)} className="absolute right-3 top-4 z-10">
                <X className="h-4 w-4" />
              </IconButton>
              <SidebarContent onNavigate={() => setMobileOpen(false)} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
