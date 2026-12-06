import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { FloatingSymbols, Heartbeat, Particles } from './backgrounds';
import { cn, panningGradient } from '../lib/styles';

/**
 * Gradient welcome banner at the top of each dashboard. Holds the greeting,
 * a short status line, primary actions and an optional highlight panel.
 */
export function DashboardHero({ eyebrow, title, description, actions, aside, className }: { eyebrow?: ReactNode; title: ReactNode; description?: ReactNode; actions?: ReactNode; aside?: ReactNode; className?: string }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      style={panningGradient}
      className={cn('noise relative animate-gradient-pan overflow-hidden rounded-3xl px-6 py-7 text-white shadow-[0_30px_60px_-36px_rgb(29_78_216/0.8)] sm:px-8 sm:py-8', className)}
    >
      <div className="pattern-plus-light pointer-events-none absolute inset-0 opacity-50" aria-hidden />
      <Particles />
      <FloatingSymbols light className="opacity-70" />
      <Heartbeat className="top-[72%]" color="white" opacity={0.18} />
      <svg className="pointer-events-none absolute -right-16 -top-24 h-80 w-80 text-white/10" viewBox="0 0 200 200" aria-hidden>
        {[90, 70, 50].map((r) => (
          <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="currentColor" strokeWidth="1" />
        ))}
      </svg>
      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          {eyebrow && <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[12px] font-semibold text-white ring-1 ring-white/20 backdrop-blur">{eyebrow}</p>}
          <h1 className="mt-3 font-display text-[26px] font-bold leading-tight tracking-tight sm:text-[30px]">{title}</h1>
          {description && <div className="mt-2 max-w-xl text-[14.5px] leading-relaxed text-white/80">{description}</div>}
          {actions && <div className="mt-5 flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
        {aside && <div className="w-full shrink-0 lg:w-[320px]">{aside}</div>}
      </div>
    </motion.section>
  );
}
