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
      <div className="relative min-h-screen bg-canvas">
        <div className="bg-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" aria-hidden />
        <header className="relative flex h-14 items-center justify-between px-5 sm:px-8">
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
        <main className="relative flex justify-center px-4 pb-16 pt-6 sm:pt-12">
          <Suspense fallback={<Spinner className="py-24" />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </MotionConfig>
  );
}

export function AuthShell({ title, subtitle, children, wide }: { title: string; subtitle?: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, ease: 'easeOut' }} className={wide ? 'w-full max-w-2xl' : 'w-full max-w-[400px]'}>
      <div className="mb-6 text-center">
        <h1 className="text-xl font-semibold tracking-tight text-fg">{title}</h1>
        {subtitle && <p className="mt-1.5 text-[13.5px] text-muted">{subtitle}</p>}
      </div>
      <div className="panel p-6 shadow-pop sm:p-7">{children}</div>
      <p className="mt-6 text-center text-xs text-faint">By continuing you agree to use DocNear for booking only. It does not provide medical advice.</p>
    </motion.div>
  );
}
