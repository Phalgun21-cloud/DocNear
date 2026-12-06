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
    <div className="relative flex h-full flex-col">
      <div className="pointer-events-none absolute -left-20 top-24 h-56 w-56 rounded-full bg-blue-500/20 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute -right-24 bottom-20 h-56 w-56 rounded-full bg-emerald-400/10 blur-3xl" aria-hidden />
      <div className={cn('relative flex h-16 items-center border-b border-white/[0.06]', collapsed ? 'justify-center px-2' : 'justify-between pl-4 pr-2.5')}>
        <Logo compact={collapsed} light />
        {!collapsed && onNavigate === undefined && (
          <IconButton label="Collapse sidebar" onClick={toggleSidebar} className="h-7 w-7 text-white/50 hover:bg-white/10 hover:text-white">
            <ChevronsLeft className="h-4 w-4" />
          </IconButton>
        )}
      </div>

      <nav className={cn('relative flex-1 space-y-6 overflow-y-auto py-5 no-scrollbar', collapsed ? 'px-2' : 'px-3')} aria-label="Main">
        {groups.map((g) => (
          <div key={g.section}>
            {collapsed ? <div className="mx-auto mb-2 h-px w-6 bg-white/10" /> : <p className="mb-1.5 px-2.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-white/35">{g.section}</p>}
            <ul className="space-y-px">
              {g.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    title={collapsed ? item.label : undefined}
                    aria-label={collapsed ? item.label : undefined}
                    className={cn('group relative flex h-9 items-center gap-3 rounded-lg text-[13.5px] font-medium', collapsed ? 'justify-center' : 'px-3')}
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <motion.span layoutId="sidebar-active" className="absolute inset-0 rounded-lg bg-gradient-to-r from-blue-500/25 via-blue-500/10 to-transparent shadow-[inset_0_0_0_1px_rgb(96_165_250/0.25)]" transition={{ type: 'spring', stiffness: 500, damping: 40 }}>
                            <span className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-gradient-to-b from-sky-300 to-emerald-300 shadow-[0_0_12px_rgb(125_211_252/0.9)]" />
                          </motion.span>
                        )}
                        {!isActive && <span className="absolute inset-0 rounded-lg transition-colors group-hover:bg-white/[0.06]" />}
                        <item.icon className={cn('relative h-[17px] w-[17px] shrink-0 transition-colors', isActive ? 'text-sky-300' : 'text-white/45 group-hover:text-white/80')} strokeWidth={isActive ? 2.2 : 1.9} />
                        <span className={cn('relative min-w-0', isActive ? 'text-white' : 'text-white/65 group-hover:text-white')}>{label(item.label)}</span>
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div>
          {collapsed ? <div className="mx-auto mb-2 h-px w-6 bg-white/10" /> : <p className="mb-1.5 px-2.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-white/35">Tools</p>}
          <button
            onClick={() => {
              onNavigate?.();
              setAssistantOpen(true);
            }}
            title={collapsed ? 'Health assistant' : undefined}
            aria-label="Health assistant"
            className={cn('group relative flex h-9 w-full items-center gap-3 rounded-lg text-[13.5px] font-medium text-white/65 transition-colors hover:bg-white/[0.06] hover:text-white', collapsed ? 'justify-center' : 'px-3')}
          >
            <span className="bg-brand relative flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-md text-white"><Sparkles className="h-3 w-3" /></span>
            {label('Assistant')}
            {!collapsed && <span className="ml-auto whitespace-nowrap rounded border border-white/10 bg-white/5 px-1 font-mono text-[10.5px] text-white/45">{modKey()} J</span>}
          </button>
        </div>
      </nav>

      {collapsed && onNavigate === undefined && (
        <div className="flex justify-center pb-2">
          <IconButton label="Expand sidebar" onClick={toggleSidebar} className="text-white/50 hover:bg-white/10 hover:text-white">
            <ChevronsRight className="h-4 w-4" />
          </IconButton>
        </div>
      )}

      <div className={cn('relative border-t border-white/[0.06]', collapsed ? 'p-2' : 'p-3')}>
        {user ? (
          <Dropdown
            align="left"
            side="top"
            width="w-[216px]"
            trigger={(open) => (
              <button
                title={collapsed ? user.profile.full_name : undefined}
                className={cn('flex w-full items-center gap-2.5 rounded-xl p-2 text-left transition-colors hover:bg-white/[0.06]', open && 'bg-white/[0.08]', collapsed && 'justify-center')}
              >
                <span className="relative">
                  <Avatar name={user.profile.full_name} size="sm" />
                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#0B1634] bg-emerald-400" aria-hidden />
                </span>
                {!collapsed && (
                  <>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold text-white">
                        {user.userType === 'doctor' ? 'Dr. ' : ''}
                        {user.profile.full_name}
                      </span>
                      <span className="block truncate text-xs capitalize text-white/45">{user.userType}</span>
                    </span>
                    <ChevronsUpDown className="h-4 w-4 text-white/35" />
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
            <div className="rounded-xl bg-white/[0.06] p-3 ring-1 ring-white/10">
              <p className="text-[13px] font-semibold text-white">Ready to book?</p>
              <p className="mt-0.5 text-xs leading-relaxed text-white/55">A free account lets you request times and track confirmations.</p>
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
      className="sidebar-deep fixed inset-y-0 left-0 z-40 hidden overflow-hidden lg:block"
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
              className="sidebar-deep absolute inset-y-0 left-0 w-72 shadow-pop"
            >
              <IconButton label="Close navigation" onClick={() => setMobileOpen(false)} className="absolute right-3 top-4 z-10 text-white/60 hover:bg-white/10 hover:text-white">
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
