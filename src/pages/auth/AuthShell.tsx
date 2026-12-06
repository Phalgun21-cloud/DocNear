import { Suspense, type ReactNode } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { MotionConfig, motion } from 'motion/react';
import { Moon, Sun } from 'lucide-react';
import { useUI } from '../../contexts/UIContext';
import { Logo } from '../../components/layout/Navbar';
import { IconButton, Spinner } from '../../components/ui';

/** Chrome-free layout for sign-in / sign-up / password screens. */
export function AuthLayout() {
  const { theme, toggleTheme } = useUI();
  return (
    <MotionConfig reducedMotion="user">
      <div className="grid min-h-screen bg-canvas lg:grid-cols-[1fr_minmax(380px,34%)]">
        <div className="flex min-w-0 flex-col">
          <header className="flex h-16 items-center justify-between px-5 sm:px-8">
            <Logo />
            <div className="flex items-center gap-1">
              <Link to="/doctors" className="hidden rounded-md px-2.5 py-1.5 text-[13px] font-medium text-fg-2 transition-colors hover:bg-subtle hover:text-fg sm:block">
                Browse doctors
              </Link>
              <IconButton label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} onClick={toggleTheme}>
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </IconButton>
            </div>
          </header>
          <main className="flex flex-1 justify-center px-4 pb-16 pt-6 sm:pt-14">
            <Suspense fallback={<Spinner className="py-24" />}>
              <Outlet />
            </Suspense>
          </main>
        </div>

        <aside className="hidden border-l border-line bg-panel lg:flex lg:flex-col lg:justify-between lg:p-12">
          <p className="eyebrow">DocNear</p>
          <div>
            <p className="display text-[32px] leading-[1.15]">
              Care, arranged <span className="text-brand">properly.</span>
            </p>
            <dl className="mt-10 space-y-6">
              {[
                { t: 'Real availability', d: 'Every time you see comes from the practice’s own calendar.' },
                { t: 'Confirmed by the doctor', d: 'Requests are approved by a person, and you are told straight away.' },
                { t: 'Private by default', d: 'Only you and your doctor can see your appointment.' },
              ].map((f) => (
                <div key={f.t} className="border-t border-line pt-4">
                  <dt className="text-[14px] font-medium text-fg">{f.t}</dt>
                  <dd className="mt-1 text-[13.5px] leading-relaxed text-muted">{f.d}</dd>
                </div>
              ))}
            </dl>
          </div>
          <p className="text-[12px] leading-relaxed text-faint">DocNear arranges appointments and does not provide medical advice. In an emergency, call your local emergency number.</p>
        </aside>
      </div>
    </MotionConfig>
  );
}

export function AuthShell({ title, subtitle, children, wide }: { title: string; subtitle?: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} className={wide ? 'w-full max-w-2xl' : 'w-full max-w-[400px]'}>
      <div className="mb-7">
        <h1 className="display text-[28px] leading-[1.2]">{title}</h1>
        {subtitle && <p className="mt-2 text-[14px] text-muted">{subtitle}</p>}
      </div>
      <div className="panel p-6 shadow-raised sm:p-7">{children}</div>
      <p className="mt-6 text-xs leading-relaxed text-faint">By continuing you agree to the DocNear terms of use. DocNear is for arranging appointments, not for medical advice.</p>
    </motion.div>
  );
}
