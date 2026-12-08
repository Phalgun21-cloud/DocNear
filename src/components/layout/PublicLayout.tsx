import { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useOutlet } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useUI } from '../../contexts/UIContext';
import { cn } from '../../lib/styles';
import { ButtonLink, IconButton, PageLoader } from '../ui';
import { Logo } from './Navbar';
import { CommandPalette } from '../CommandPalette';
import { AIChatbot } from '../AIChatbot';

const NAV = [
  { to: '/#about', label: 'About' },
  { to: '/#how-it-works', label: 'How it works' },
  { to: '/#for-doctors', label: 'For practices' },
  { to: '/help', label: 'Help' },
];

function PublicHeader() {
  const { theme, toggleTheme } = useUI();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => setOpen(false), [location.pathname, location.hash]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="sticky top-0 z-40 px-3 pt-3 sm:px-4">
      <motion.header
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          'mx-auto rounded-2xl border bg-panel/85 backdrop-blur-xl transition-[max-width,box-shadow,border-color] duration-300 ease-out',
          scrolled || open ? 'max-w-5xl border-line shadow-[0_18px_40px_-22px_rgb(16_24_40/0.45)]' : 'max-w-6xl border-line/70 shadow-[0_8px_24px_-18px_rgb(16_24_40/0.35)]',
        )}
      >
        <div className="flex h-14 items-center gap-6 pl-4 pr-2.5 sm:pl-5">
          <Logo />
          <nav className="hidden items-center gap-0.5 md:flex" aria-label="Main">
            {NAV.map((n) =>
              n.to.includes('#') ? (
                <Link key={n.to} to={n.to} className="rounded-lg px-3 py-1.5 text-[13.5px] font-medium text-fg-2 transition-colors hover:bg-subtle hover:text-fg">
                  {n.label}
                </Link>
              ) : (
                <NavLink key={n.to} to={n.to} className={({ isActive }) => cn('rounded-lg px-3 py-1.5 text-[13.5px] font-medium transition-colors hover:bg-subtle hover:text-fg', isActive ? 'bg-subtle text-fg' : 'text-fg-2')}>
                  {n.label}
                </NavLink>
              ),
            )}
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            <IconButton label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} onClick={toggleTheme}>
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </IconButton>
            <ButtonLink to="/login" variant="ghost" size="sm" className="hidden sm:inline-flex">
              Sign in
            </ButtonLink>
            <ButtonLink to="/signup" size="sm" className="hidden rounded-lg sm:inline-flex">
              Create account
            </ButtonLink>
            <IconButton label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen((o) => !o)} className="md:hidden">
              {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </IconButton>
          </div>
        </div>
        <AnimatePresence>
          {open && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-line md:hidden">
              <nav className="space-y-1 p-3" aria-label="Mobile">
                {NAV.map((n) => (
                  <Link key={n.to} to={n.to} className="block rounded-lg px-3 py-2 text-[14px] font-medium text-fg-2 hover:bg-subtle hover:text-fg">
                    {n.label}
                  </Link>
                ))}
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <ButtonLink to="/login" variant="secondary">
                    Sign in
                  </ButtonLink>
                  <ButtonLink to="/signup">Create account</ButtonLink>
                </div>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.header>
    </div>
  );
}

function PublicFooter() {
  const cols = [
    {
      title: 'Patients',
      links: [
        { to: '/#how-it-works', label: 'How it works' },
        { to: '/signup/patient', label: 'Create account' },
        { to: '/login', label: 'Sign in' },
      ],
    },
    {
      title: 'Practices',
      links: [
        { to: '/signup/doctor', label: 'List your practice' },
        { to: '/#for-doctors', label: 'Tools for practices' },
        { to: '/login', label: 'Doctor sign in' },
      ],
    },
    {
      title: 'Support',
      links: [
        { to: '/help', label: 'Help centre' },
        { to: '/#faq', label: 'Common questions' },
        { to: '/privacy', label: 'Privacy' },
        { to: '/terms', label: 'Terms' },
      ],
    },
  ];
  return (
    <footer className="border-t border-line bg-panel">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)] lg:px-8">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-[13px] leading-relaxed text-muted">Appointment booking for patients and independent practices. Real hours, real confirmations, no phone queues.</p>
          <p className="mt-5 max-w-xs border-l-2 border-warning/60 pl-3 text-xs leading-relaxed text-muted">
            <span className="font-medium text-fg-2">Not for emergencies.</span> If you need urgent care, call your local emergency number.
          </p>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-faint">{c.title}</p>
            <ul className="mt-4 space-y-2.5">
              {c.links.map((l) => (
                <li key={l.label}>
                  <Link to={l.to} className="text-[13px] text-muted transition-colors hover:text-fg">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4 text-xs text-faint sm:flex-row sm:justify-between sm:px-6 lg:px-8">
          <span>© {new Date().getFullYear()} DocNear</span>
          <span>DocNear arranges appointments. It does not provide medical advice, diagnosis or treatment.</span>
        </div>
      </div>
    </footer>
  );
}

function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const t = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
      return () => clearTimeout(t);
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname, hash]);
  return null;
}

/** Marketing layout for guests. `contained` wraps pages in the standard content width. */
export function PublicLayout({ contained = true }: { contained?: boolean }) {
  const location = useLocation();
  const outlet = useOutlet();
  return (
    <MotionConfig reducedMotion="user">
      <ScrollManager />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[90] focus:rounded-md focus:bg-accent focus:px-3 focus:py-2 focus:text-accent-fg">
        Skip to content
      </a>
      <div className="relative isolate flex min-h-screen flex-col bg-canvas">
        <PublicHeader />
        <main id="main" className={cn('flex-1', contained && 'mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8')}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={location.pathname} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.08 } }} transition={{ duration: 0.18 }}>
              <Suspense fallback={<PageLoader />}>{outlet}</Suspense>
            </motion.div>
          </AnimatePresence>
        </main>
        <PublicFooter />
      </div>
      <CommandPalette />
      <AIChatbot />
    </MotionConfig>
  );
}
