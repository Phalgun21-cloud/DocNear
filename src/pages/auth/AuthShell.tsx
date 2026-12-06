import { Suspense, useEffect, useState, type ReactNode } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ArrowLeft, BadgeCheck, BellRing, CalendarCheck2, Check, KeyRound, Lock, Moon, ShieldCheck, Sun, UserRoundSearch } from 'lucide-react';
import { useUI } from '../../contexts/UIContext';
import { Logo } from '../../components/layout/Navbar';
import { IconButton, Spinner } from '../../components/ui';
import { Aurora, GridBeams, Heartbeat, Particles } from '../../components/backgrounds';
import { cn } from '../../lib/styles';

const ease = [0.22, 1, 0.36, 1] as const;

/* ------------------------------------------------------------ showcase */

const MOMENTS = [
  {
    icon: UserRoundSearch,
    kicker: 'Find',
    title: 'Verified doctors, compared side by side',
    body: 'Filter by specialty, fee, rating and distance once you’re signed in.',
    card: (
      <div className="space-y-2">
        {[
          { n: 'Cardiology', f: '$150', r: '4.9' },
          { n: 'Dermatology', f: '$120', r: '4.8' },
          { n: 'Pediatrics', f: '$100', r: 'New' },
        ].map((d, i) => (
          <div key={d.n} className={cn('flex items-center gap-3 rounded-xl px-3 py-2.5', i === 0 ? 'bg-white text-slate-900' : 'bg-white/10 text-white')}>
            <span className={cn('flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-bold', i === 0 ? 'bg-blue-100 text-blue-700' : 'bg-white/15')}>{d.n.slice(0, 2)}</span>
            <span className="flex-1 text-[13px] font-semibold">{d.n}</span>
            <span className={cn('text-[12px]', i === 0 ? 'text-slate-500' : 'text-white/60')}>★ {d.r}</span>
            <span className="text-[12.5px] font-semibold tabular-nums">{d.f}</span>
          </div>
        ))}
      </div>
    ),
  },
  {
    icon: CalendarCheck2,
    kicker: 'Book',
    title: 'Real open times from the clinic’s calendar',
    body: 'Request a slot and it’s held for you while the doctor confirms.',
    card: (
      <div>
        <p className="text-[12px] font-medium text-white/70">Thursday · 30-minute visits</p>
        <div className="mt-2.5 grid grid-cols-3 gap-1.5">
          {['9:00', '9:30', '10:00', '10:30', '11:00', '11:30'].map((t, i) => (
            <span key={t} className={cn('rounded-lg py-2 text-center text-[12.5px] font-semibold tabular-nums', i === 4 ? 'bg-white text-blue-700 shadow-lg' : i === 1 || i === 2 ? 'bg-white/5 text-white/30 line-through' : 'bg-white/10 text-white')}>
              {t}
            </span>
          ))}
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-[12px] text-emerald-200">
          <BellRing className="h-3.5 w-3.5" /> Request sent for 11:00, awaiting doctor
        </p>
      </div>
    ),
  },
  {
    icon: KeyRound,
    kicker: 'Visit',
    title: 'Confirmed, with a private visit code',
    body: 'Show your code at the clinic. Your doctor closes the visit with it.',
    card: (
      <div>
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-semibold text-white">Thu, 11:00 AM</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-2 py-0.5 text-[11.5px] font-semibold text-emerald-200">
            <Check className="h-3 w-3" strokeWidth={3} /> Confirmed
          </span>
        </div>
        <p className="mt-3 text-[11.5px] text-white/60">Visit code</p>
        <div className="mt-1.5 flex gap-1.5">
          {'482915'.split('').map((d, i) => (
            <span key={i} className={cn('flex h-10 w-8 items-center justify-center rounded-lg bg-white/10 font-mono text-[18px] font-semibold text-white ring-1 ring-white/15', i === 2 && 'mr-2')}>
              {d}
            </span>
          ))}
        </div>
      </div>
    ),
  },
];

function Showcase() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % MOMENTS.length), 5000);
    return () => clearInterval(t);
  }, []);
  const m = MOMENTS[i];
  return (
    <div className="relative">
      <div className="mb-6 flex gap-2" role="tablist" aria-label="DocNear highlights">
        {MOMENTS.map((x, idx) => (
          <button
            key={x.kicker}
            role="tab"
            aria-selected={idx === i}
            onClick={() => setI(idx)}
            className={cn('relative overflow-hidden rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors', idx === i ? 'bg-white/15 text-white' : 'text-white/55 hover:text-white')}
          >
            {idx === i && <motion.span key={`bar-${i}`} className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-emerald-300" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 5, ease: 'linear' }} />}
            {idx + 1}. {x.kicker}
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={i} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.45, ease }}>
          <h2 className="font-display text-[28px] font-bold leading-[1.15] tracking-tight text-white xl:text-[32px]">{m.title}</h2>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/65">{m.body}</p>
          <div className="mt-7 max-w-sm rounded-2xl bg-white/[0.07] p-4 ring-1 ring-white/15 backdrop-blur-md">
            <div className="mb-3 flex items-center gap-2 text-[12px] font-semibold text-white/70">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/15">
                <m.icon className="h-3.5 w-3.5 text-white" />
              </span>
              DocNear
            </div>
            {m.card}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function BrandPanel() {
  return (
    <aside className="noise relative hidden overflow-hidden bg-[#081331] lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-14">
      <Aurora dark intensity={0.9} />
      <GridBeams light mask="radial-gradient(ellipse 85% 75% at 50% 45%, black, transparent)" />
      <Particles />
      <Heartbeat className="top-[78%]" color="rgb(52 211 153)" opacity={0.3} />
      <div className="absolute -right-24 top-1/4 h-72 w-72 animate-spin-slow rounded-full border border-dashed border-white/10" aria-hidden />

      <Link to="/" className="relative flex w-fit items-center gap-2.5" aria-label="DocNear home">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20 backdrop-blur">
          <svg viewBox="0 0 48 20" className="h-3.5 w-7 text-white" aria-hidden>
            <path d="M2 11h8l3-7 5 13 4-9 2 3h22" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <span className="font-display text-[18px] font-bold tracking-tight text-white">DocNear</span>
      </Link>

      <div className="relative py-10">
        <Showcase />
      </div>

      <ul className="relative grid grid-cols-3 gap-4 border-t border-white/10 pt-6">
        {[
          { icon: ShieldCheck, t: 'Private by design' },
          { icon: Lock, t: 'Secure sign-in' },
          { icon: BadgeCheck, t: 'Verified doctors' },
        ].map((x) => (
          <li key={x.t} className="flex items-center gap-2 text-[12.5px] font-medium text-white/70">
            <x.icon className="h-4 w-4 shrink-0 text-emerald-300" /> {x.t}
          </li>
        ))}
      </ul>
    </aside>
  );
}

/* --------------------------------------------------------------- layout */

/** Split-screen layout for sign-in / sign-up / password screens. */
export function AuthLayout() {
  const { theme, toggleTheme } = useUI();
  return (
    <MotionConfig reducedMotion="user">
      <div className="grid min-h-screen bg-canvas lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <BrandPanel />
        <div className="mesh relative flex min-w-0 flex-col overflow-hidden">
          <div className="pattern-plus pointer-events-none absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,black,transparent)]" aria-hidden />
          <header className="relative flex h-16 items-center justify-between px-5 sm:px-8">
            <div className="lg:hidden">
              <Logo />
            </div>
            <Link to="/" className="hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-muted transition-colors hover:bg-subtle hover:text-fg lg:inline-flex">
              <ArrowLeft className="h-4 w-4" /> Back to home
            </Link>
            <IconButton label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} onClick={toggleTheme}>
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </IconButton>
          </header>
          <main className="relative flex flex-1 items-start justify-center px-4 pb-16 pt-4 sm:items-center sm:pt-0">
            <Suspense fallback={<Spinner className="py-24" />}>
              <Outlet />
            </Suspense>
          </main>
          <p className="relative px-6 pb-6 text-center text-[12px] text-faint">
            DocNear arranges appointments and does not provide medical advice.{' '}
            <Link to="/privacy" className="underline-offset-4 hover:underline">
              Privacy
            </Link>{' '}
            ·{' '}
            <Link to="/terms" className="underline-offset-4 hover:underline">
              Terms
            </Link>
          </p>
        </div>
      </div>
    </MotionConfig>
  );
}

export function AuthShell({ title, subtitle, children, wide, eyebrow }: { title: string; subtitle?: ReactNode; children: ReactNode; wide?: boolean; eyebrow?: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease }} className={cn('auth-form w-full', wide ? 'max-w-2xl' : 'max-w-[440px]')}>
      <div className="mb-7">
        {eyebrow && <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1 text-[12px] font-semibold text-accent-text ring-1 ring-accent/15">{eyebrow}</p>}
        <h1 className="display text-[30px] leading-[1.15]">{title}</h1>
        {subtitle && <div className="mt-2 text-[14.5px] text-muted">{subtitle}</div>}
      </div>
      <div className="relative rounded-2xl border border-line bg-panel/90 p-6 shadow-[0_30px_60px_-34px_rgb(16_24_40/0.35)] backdrop-blur sm:p-8">
        <div className="bg-brand absolute inset-x-8 -top-px h-px opacity-70" aria-hidden />
        {children}
      </div>
    </motion.div>
  );
}
