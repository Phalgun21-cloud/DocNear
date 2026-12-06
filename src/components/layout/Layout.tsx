import { Component, Suspense, useEffect, type ErrorInfo, type ReactNode } from 'react';
import { Navigate, Outlet, useLocation, useOutlet } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Database, FileQuestion, RefreshCw, Stethoscope, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { homePathFor, postAuthTarget } from '../../lib/routes';
import type { UserType } from '../../types';
import { Button, ButtonLink, PageLoader } from '../ui';
import { Sidebar, Topbar } from './Navbar';
import { AIChatbot } from '../AIChatbot';
import { CommandPalette } from '../CommandPalette';
import { PublicLayout } from './PublicLayout';
import { usePageTitle } from '../../hooks/usePageTitle';
import { useUI } from '../../contexts/UIContext';
import { cn } from '../../lib/styles';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

function AnimatedOutlet() {
  const location = useLocation();
  const outlet = useOutlet();
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, transition: { duration: 0.08 } }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
      >
        <Suspense fallback={<PageLoader />}>{outlet}</Suspense>
      </motion.div>
    </AnimatePresence>
  );
}

export function AppLayout() {
  const { sidebarCollapsed } = useUI();
  return (
    <MotionConfig reducedMotion="user">
      <ScrollToTop />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[90] focus:rounded-md focus:bg-accent focus:px-3 focus:py-2 focus:text-accent-fg">
        Skip to content
      </a>
      <Sidebar />
      <div className={cn('relative flex min-h-screen flex-col transition-[padding] duration-300 ease-out', sidebarCollapsed ? 'lg:pl-16' : 'lg:pl-60')}>
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] overflow-hidden [mask-image:linear-gradient(to_bottom,black,transparent)]" aria-hidden>
          <div className="mesh absolute inset-0" />
          <div className="dot-grid absolute inset-0 opacity-40" />
        </div>
        <Topbar />
        <main id="main" className="relative mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <AnimatedOutlet />
        </main>
        <footer className="mx-auto flex w-full max-w-6xl flex-col gap-1 border-t border-line px-4 py-5 text-xs text-muted sm:flex-row sm:justify-between sm:px-6 lg:px-8">
          <span>© {new Date().getFullYear()} DocNear. Arranges appointments; does not provide medical advice.</span>
          <span>For urgent care, call your local emergency number.</span>
        </footer>
      </div>
      <CommandPalette />
      <AIChatbot />
    </MotionConfig>
  );
}

/** Public layout for guests, app shell for signed-in users (e.g. the doctor directory). */
export function AdaptiveLayout() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <PageLoader />
      </div>
    );
  }
  return user ? <AppLayout /> : <PublicLayout />;
}

/** Landing for guests; signed-in users go straight to their dashboard. */
export function HomeGate({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (user) return <Navigate to={homePathFor(user)} replace />;
  return <>{children}</>;
}

/** Only lets signed-in users of the given role through. */
export function RequireRole({ role }: { role: UserType }) {
  const { user, loading, signedOut } = useAuth();
  const location = useLocation();

  if (loading) return <PageLoader />;
  if (!user) {
    // A deliberate sign-out (or account deletion) goes home, not to the login page.
    if (signedOut) return <Navigate to="/" replace />;
    // During a page-exit animation this guard can still be mounted after the URL moved on.
    const inSection = location.pathname === `/${role}` || location.pathname.startsWith(`/${role}/`);
    if (!inSection) return null;
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  if (user.userType !== role) return <Navigate to={homePathFor(user)} replace />;
  return <Outlet />;
}

/** Any signed-in user; guests are sent to sign in and brought back afterwards. */
export function RequireAuth() {
  const { user, loading, signedOut } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (!user) {
    if (signedOut) return <Navigate to="/" replace />;
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  return <Outlet />;
}

/** Sends signed-in users away from login/sign-up pages. */
export function GuestOnly() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (user) return <Navigate to={postAuthTarget(user, new URLSearchParams(location.search).get('next'))} replace />;
  return <Outlet />;
}

interface BoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, BoundaryState> {
  state: BoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled UI error', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
        <div className="panel w-full max-w-sm p-6 text-center">
          <span className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-danger-soft text-danger-text">
            <AlertTriangle className="h-5 w-5" />
          </span>
          <h1 className="text-base font-semibold text-fg">Something went wrong</h1>
          <p className="mt-1 text-[13px] text-muted">An unexpected error occurred. Reloading usually fixes it.</p>
          <Button className="mt-5 w-full" icon={<RefreshCw className="h-4 w-4" />} onClick={() => window.location.assign('/')}>
            Reload DocNear
          </Button>
        </div>
      </div>
    );
  }
}

export function ConfigMissing() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
      <div className="panel w-full max-w-lg p-6">
        <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
          <Database className="h-5 w-5" />
        </span>
        <h1 className="text-base font-semibold text-fg">Connect DocNear to Supabase</h1>
        <p className="mt-1 text-[13px] text-muted">
          The app is missing its Supabase settings. Create a <code className="rounded bg-subtle px-1 font-mono text-xs">.env</code> file (see{' '}
          <code className="rounded bg-subtle px-1 font-mono text-xs">.env.example</code>) with:
        </p>
        <pre className="mt-4 overflow-x-auto rounded-md border border-line bg-subtle p-4 font-mono text-xs leading-relaxed text-fg">
{`VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon or publishable key>`}
        </pre>
        <p className="mt-4 text-[13px] text-muted">Then restart the dev server, or redeploy with these environment variables set.</p>
      </div>
    </div>
  );
}

export function NotFound() {
  usePageTitle('Page not found');
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="text-center">
        <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-panel text-muted shadow-xs">
          <FileQuestion className="h-6 w-6" />
        </span>
        <p className="font-mono text-xs text-muted">404</p>
        <h1 className="mt-1 text-xl font-semibold text-fg">Page not found</h1>
        <p className="mt-1 text-[13px] text-muted">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
        <div className="mt-5 flex justify-center gap-2">
          <ButtonLink to="/" variant="secondary">
            Go to overview
          </ButtonLink>
          <ButtonLink to="/doctors" icon={<Stethoscope className="h-4 w-4" />}>
            Find doctors
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
