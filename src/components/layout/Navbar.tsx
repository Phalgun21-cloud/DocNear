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
import { formatDate, formatTime } from '../../lib/dates';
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

export function Logo({ compact }: { compact?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2 rounded-md" aria-label="DocNear home">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-gradient text-white shadow-[0_6px_14px_-6px_rgb(var(--accent)/0.7)]">
        <svg viewBox="0 0 48 20" className="h-3.5 w-7" aria-hidden>
          <path d="M2 11h8l3-7 5 13 4-9 2 3h22" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      {!compact && <span className="text-[15px] font-semibold tracking-tight text-fg">DocNear</span>}
    </Link>
  );
}

function SidebarContent({ onNavigate, collapsed = false }: { onNavigate?: () => void; collapsed?: boolean }) {
  const { user, loading, signOut } = useAuth();
  const { toggleTheme, theme, setAssistantOpen, toggleSidebar } = useUI();
  const navigate = useNavigate();
  const groups = navFor(loading ? null : user?.userType ?? null);

  const handleSignOut = async () => {
    onNavigate?.();
    await signOut();
  };

  const label = (text: string) => (
    <AnimatePresence initial={false}>
      {!collapsed && (
        <motion.span initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -4 }} transition={{ duration: 0.15 }} className="relative truncate">
          {text}
        </motion.span>
      )}
    </AnimatePresence>
  );

  return (
    <div className="flex h-full flex-col">
      <div className={cn('flex h-16 items-center', collapsed ? 'justify-center px-2' : 'justify-between px-4')}>
        <Logo compact={collapsed} />
        {!collapsed && onNavigate === undefined && (
          <IconButton label="Collapse sidebar" onClick={toggleSidebar} className="h-7 w-7">
            <ChevronsLeft className="h-4 w-4" />
          </IconButton>
        )}
      </div>

      <nav className={cn('flex-1 space-y-5 overflow-y-auto py-2 no-scrollbar', collapsed ? 'px-2' : 'px-3')} aria-label="Main">
        {groups.map((g) => (
          <div key={g.section}>
            {collapsed ? <div className="mx-auto mb-2 h-px w-6 bg-line" /> : <p className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-faint">{g.section}</p>}
            <ul className="space-y-1">
              {g.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    title={collapsed ? item.label : undefined}
                    aria-label={collapsed ? item.label : undefined}
                    className={cn('group relative flex h-9 items-center gap-3 rounded-lg text-[13.5px] font-medium', collapsed ? 'justify-center' : 'px-2.5')}
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <motion.span layoutId="sidebar-active" className="absolute inset-0 rounded-lg bg-accent-soft ring-1 ring-accent/15" transition={{ type: 'spring', stiffness: 500, damping: 40 }}>
                            <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-r-full bg-brand-gradient" />
                          </motion.span>
                        )}
                        {!isActive && <span className="absolute inset-0 rounded-lg transition-colors group-hover:bg-subtle" />}
                        <item.icon className={cn('relative h-[18px] w-[18px] shrink-0 transition-colors', isActive ? 'text-accent' : 'text-muted group-hover:text-fg')} />
                        <span className={cn('relative min-w-0', isActive ? 'text-accent-text' : 'text-fg-2 group-hover:text-fg')}>{label(item.label)}</span>
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div>
          {collapsed ? <div className="mx-auto mb-2 h-px w-6 bg-line" /> : <p className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-faint">Tools</p>}
          <button
            onClick={() => {
              onNavigate?.();
              setAssistantOpen(true);
            }}
            title={collapsed ? 'Health assistant' : undefined}
            aria-label="Health assistant"
            className={cn('group relative flex h-9 w-full items-center gap-3 rounded-lg text-[13.5px] font-medium text-fg-2 transition-colors hover:bg-subtle hover:text-fg', collapsed ? 'justify-center' : 'px-2.5')}
          >
            <span className="relative flex h-[18px] w-[18px] items-center justify-center rounded-md bg-brand-gradient text-white">
              <Sparkles className="h-3 w-3" />
            </span>
            {label('Health assistant')}
            {!collapsed && <span className="kbd ml-auto">{modKey()} J</span>}
          </button>
        </div>
      </nav>

      {collapsed && onNavigate === undefined && (
        <div className="flex justify-center pb-2">
          <IconButton label="Expand sidebar" onClick={toggleSidebar}>
            <ChevronsRight className="h-4 w-4" />
          </IconButton>
        </div>
      )}

      <div className={cn('border-t border-line', collapsed ? 'p-2' : 'p-3')}>
        {user ? (
          <Dropdown
            align="left"
            side="top"
            width="w-[216px]"
            trigger={(open) => (
              <button
                title={collapsed ? user.profile.full_name : undefined}
                className={cn('flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left transition-colors hover:bg-subtle', open && 'bg-subtle', collapsed && 'justify-center')}
              >
                <span className="relative">
                  <Avatar name={user.profile.full_name} size="sm" />
                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-panel bg-success" aria-hidden />
                </span>
                {!collapsed && (
                  <>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-fg">
                        {user.userType === 'doctor' ? 'Dr. ' : ''}
                        {user.profile.full_name}
                      </span>
                      <span className="block truncate text-xs capitalize text-muted">{user.userType}</span>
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
            <div className="relative overflow-hidden rounded-xl bg-brand-gradient p-3 text-white">
              <p className="text-[13px] font-semibold">Book in under a minute</p>
              <p className="mt-0.5 text-xs text-white/80">Create a free account to request appointments.</p>
              <Link to="/signup" onClick={onNavigate} className="mt-3 flex h-8 items-center justify-center rounded-md bg-white text-[13px] font-semibold text-accent transition hover:bg-white/90">
                Get started
              </Link>
            </div>
          )
        )}
      </div>
    </div>
  );
}

/** Floating glass sidebar; collapses to an icon rail (remembered per browser). */
export function Sidebar() {
  const { sidebarCollapsed } = useUI();
  return (
    <motion.aside
      initial={false}
      animate={{ width: sidebarCollapsed ? 72 : 248 }}
      transition={{ type: 'spring', stiffness: 400, damping: 40 }}
      className="glass fixed bottom-3 left-3 top-3 z-40 hidden overflow-hidden rounded-2xl lg:block"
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
      <header className="glass sticky top-2 z-30 mx-2 mt-2 flex h-14 items-center gap-2 rounded-xl px-3 sm:top-3 sm:mx-3 sm:mt-3 sm:px-4 lg:ml-0">
        <IconButton label="Open navigation" onClick={() => setMobileOpen(true)} className="lg:hidden">
          <Menu className="h-4 w-4" />
        </IconButton>
        <div className="lg:hidden">
          <Logo compact />
        </div>

        <button
          onClick={() => setPaletteOpen(true)}
          className="ml-1 flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg border border-line bg-canvas/70 px-3 text-[13px] text-faint transition-colors hover:border-line-strong hover:text-muted sm:max-w-sm"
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
            <span className="flex h-5 w-5 items-center justify-center rounded-md bg-brand-gradient text-white"><Sparkles className="h-3 w-3" /></span> Ask AI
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
              <IconButton label="Close navigation" onClick={() => setMobileOpen(false)} className="absolute right-3 top-3 z-10">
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
