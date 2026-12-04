import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, CalendarDays, Clock, CornerDownLeft, LayoutDashboard, LogIn, LogOut, Moon, Search, Settings, Sparkles, Stethoscope, Sun, UserPlus, type LucideIcon } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { sanitizeSearch } from '../lib/search';
import { useAuth } from '../contexts/AuthContext';
import { useUI } from '../contexts/UIContext';
import { useSpecializations } from '../hooks/useSpecializations';
import { cn } from '../lib/styles';
import { Avatar } from './ui';

interface Command {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon?: LucideIcon;
  avatar?: string;
  run: () => void;
}

export function CommandPalette() {
  const { paletteOpen, setPaletteOpen, toggleTheme, theme, setAssistantOpen } = useUI();
  const { user, signOut } = useAuth();
  const { specializations } = useSpecializations();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [doctors, setDoctors] = useState<{ id: string; full_name: string; specialization: string | null; city: string | null }[]>([]);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const close = () => setPaletteOpen(false);
  const go = (to: string) => {
    close();
    navigate(to);
  };

  useEffect(() => {
    if (!paletteOpen) return;
    setQuery('');
    setActive(0);
    const t = setTimeout(() => inputRef.current?.focus(), 30);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPaletteOpen(false);
    document.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      document.removeEventListener('keydown', onKey);
    };
  }, [paletteOpen, setPaletteOpen]);

  // Live doctor search
  useEffect(() => {
    if (!paletteOpen) return;
    const term = sanitizeSearch(query);
    let active = true;
    const t = setTimeout(async () => {
      let req = supabase.from('doctor_directory').select('id, full_name, specialization, city').order('avg_rating', { ascending: false }).limit(6);
      if (term) req = req.or(['full_name', 'specialization', 'city'].map((c) => `${c}.ilike.*${term}*`).join(','));
      const { data } = await req;
      if (active) setDoctors(data ?? []);
    }, 150);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [query, paletteOpen]);

  const commands = useMemo<Command[]>(() => {
    const pages: Command[] =
      user?.userType === 'doctor'
        ? [
            { id: 'p-ov', group: 'Go to', label: 'Overview', icon: LayoutDashboard, run: () => go('/doctor') },
            { id: 'p-ap', group: 'Go to', label: 'Appointments', icon: CalendarDays, run: () => go('/doctor/appointments') },
            { id: 'p-hr', group: 'Go to', label: 'Working hours', icon: Clock, run: () => go('/doctor/schedule') },
            { id: 'p-st', group: 'Go to', label: 'Settings', icon: Settings, run: () => go('/doctor/profile') },
          ]
        : user?.userType === 'patient'
          ? [
              { id: 'p-ov', group: 'Go to', label: 'Overview', icon: LayoutDashboard, run: () => go('/patient') },
              { id: 'p-fd', group: 'Go to', label: 'Find doctors', icon: Stethoscope, run: () => go('/doctors') },
              { id: 'p-ap', group: 'Go to', label: 'Appointments', icon: CalendarDays, run: () => go('/patient/appointments') },
              { id: 'p-st', group: 'Go to', label: 'Settings', icon: Settings, run: () => go('/patient/profile') },
            ]
          : [
              { id: 'p-ov', group: 'Go to', label: 'Overview', icon: LayoutDashboard, run: () => go('/') },
              { id: 'p-fd', group: 'Go to', label: 'Find doctors', icon: Stethoscope, run: () => go('/doctors') },
              { id: 'p-in', group: 'Go to', label: 'Sign in', icon: LogIn, run: () => go('/login') },
              { id: 'p-up', group: 'Go to', label: 'Create account', icon: UserPlus, run: () => go('/signup') },
            ];

    const specs: Command[] = specializations.map((s) => ({ id: `s-${s.id}`, group: 'Specialties', label: s.name, icon: Stethoscope, run: () => go(`/doctors?spec=${s.id}`) }));
    const docs: Command[] = doctors.map((d) => ({
      id: `d-${d.id}`,
      group: 'Doctors',
      label: `Dr. ${d.full_name}`,
      hint: [d.specialization, d.city].filter(Boolean).join(' · '),
      avatar: d.full_name,
      run: () => go(`/doctors/${d.id}`),
    }));
    const actions: Command[] = [
      { id: 'a-ai', group: 'Actions', label: 'Ask the health assistant', icon: Sparkles, run: () => (close(), setAssistantOpen(true)) },
      { id: 'a-th', group: 'Actions', label: theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme', icon: theme === 'dark' ? Sun : Moon, run: () => (close(), toggleTheme()) },
      ...(user ? [{ id: 'a-so', group: 'Actions', label: 'Sign out', icon: LogOut, run: () => (close(), void signOut()) } as Command] : []),
    ];

    const q = query.trim().toLowerCase();
    const filter = (c: Command) => !q || c.label.toLowerCase().includes(q);
    return [...docs, ...pages.filter(filter), ...specs.filter((c) => q && filter(c)).slice(0, 4), ...actions.filter(filter)];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, specializations, doctors, query, theme]);

  useEffect(() => setActive(0), [query]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const onKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, commands.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      commands[active]?.run();
    }
  };

  let lastGroup = '';

  return (
    <AnimatePresence>
      {paletteOpen && (
        <div className="fixed inset-0 z-[75] flex items-start justify-center px-4 pt-[12vh]">
          <motion.div className="absolute inset-0 bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }} onClick={close} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.14, ease: 'easeOut' }}
            className="relative w-full max-w-xl overflow-hidden rounded-xl border border-line bg-panel shadow-pop"
          >
            <div className="flex items-center gap-2.5 border-b border-line px-4">
              <Search className="h-4 w-4 text-faint" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Search doctors, specialties, pages…"
                className="h-12 flex-1 bg-transparent text-[14px] text-fg outline-none placeholder:text-faint focus-visible:!shadow-none"
                aria-label="Search"
                role="combobox"
                aria-expanded="true"
                aria-controls="palette-list"
                aria-activedescendant={commands[active] ? `cmd-${commands[active].id}` : undefined}
              />
              <span className="kbd">Esc</span>
            </div>
            <div ref={listRef} id="palette-list" role="listbox" className="max-h-[360px] overflow-y-auto p-1.5">
              {commands.length === 0 && <p className="px-3 py-8 text-center text-[13px] text-muted">No results for “{query}”.</p>}
              {commands.map((c, i) => {
                const header = c.group !== lastGroup ? c.group : null;
                lastGroup = c.group;
                return (
                  <div key={c.id}>
                    {header && <p className="px-2.5 pb-1 pt-2.5 text-[11px] font-medium uppercase tracking-wider text-faint">{header}</p>}
                    <button
                      id={`cmd-${c.id}`}
                      role="option"
                      aria-selected={i === active}
                      data-index={i}
                      onMouseMove={() => setActive(i)}
                      onClick={c.run}
                      className={cn('flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left text-[13.5px]', i === active ? 'bg-subtle text-fg' : 'text-fg-2')}
                    >
                      {c.avatar ? <Avatar name={c.avatar} size="xs" /> : c.icon ? <c.icon className="h-4 w-4 text-muted" /> : null}
                      <span className="min-w-0 flex-1 truncate">
                        {c.label}
                        {c.hint && <span className="ml-2 text-xs text-muted">{c.hint}</span>}
                      </span>
                      {i === active && (c.avatar ? <ArrowRight className="h-3.5 w-3.5 text-muted" /> : <CornerDownLeft className="h-3.5 w-3.5 text-muted" />)}
                    </button>
                  </div>
                );
              })}
            </div>
            <div className="flex items-center gap-4 border-t border-line bg-subtle/50 px-4 py-2 text-[11px] text-muted">
              <span className="flex items-center gap-1">
                <span className="kbd">↑</span>
                <span className="kbd">↓</span> navigate
              </span>
              <span className="flex items-center gap-1">
                <span className="kbd">↵</span> open
              </span>
              <span className="ml-auto">DocNear</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
