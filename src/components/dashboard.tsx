import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { ArrowRight, type LucideIcon } from 'lucide-react';
import { CountUp } from './fx';
import { cn, TONES, type Tone } from '../lib/styles';

const ease = [0.22, 1, 0.36, 1] as const;

/** Plain page heading for dashboards: greeting, one line of context, actions. */
export function DashGreeting({ eyebrow, title, subtitle, actions }: { eyebrow?: ReactNode; title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <motion.header initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease }} className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="text-[12.5px] font-medium text-muted">{eyebrow}</p>}
        <h1 className="mt-1 font-display text-[24px] font-bold tracking-tight text-fg sm:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-[14px] text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </motion.header>
  );
}

/** One headline number in its own colour shade. */
export function StatTile({ label, value, icon: Icon, tone, prefix, suffix, hint, progress, index = 0 }: { label: string; value: number; icon: LucideIcon; tone: Tone; prefix?: string; suffix?: string; hint?: ReactNode; progress?: number; index?: number }) {
  const t = TONES[tone];
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.05 + index * 0.06, ease }}
      className={cn('group relative overflow-hidden rounded-2xl border p-4 transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-24px_rgb(16_24_40/0.5)] sm:p-5', t.soft, t.border)}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-fg-2">{label}</p>
        <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-sm transition-transform duration-300 group-hover:scale-110', t.solid)}>
          <Icon className="h-[18px] w-[18px]" />
        </span>
      </div>
      <p className="mt-1 font-display text-[30px] font-bold leading-none tracking-tight text-fg">
        {prefix && <span className="mr-0.5 text-[20px] text-muted">{prefix}</span>}
        <CountUp value={value} suffix={suffix} />
      </p>
      {progress !== undefined && (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/70 dark:bg-white/10">
          <motion.div className={cn('h-full rounded-full', t.solid)} initial={{ width: 0 }} animate={{ width: `${Math.max(0, Math.min(100, progress))}%` }} transition={{ duration: 0.9, delay: 0.2, ease }} />
        </div>
      )}
      {hint && <p className="mt-2 truncate text-[12.5px] text-muted">{hint}</p>}
    </motion.div>
  );
}

/** Card with a clear title row. */
export function Panel({ title, subtitle, action, icon: Icon, tone = 'indigo', children, className, bodyClassName, delay = 0 }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode; icon?: LucideIcon; tone?: Tone; children: ReactNode; className?: string; bodyClassName?: string; delay?: number }) {
  return (
    <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay, ease }} className={cn('panel flex min-w-0 flex-col', className)}>
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
        <div className="flex min-w-0 items-center gap-3">
          {Icon && (
            <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', TONES[tone].soft, TONES[tone].text)}>
              <Icon className="h-4 w-4" />
            </span>
          )}
          <div className="min-w-0">
            <h2 className="truncate text-[14.5px] font-semibold text-fg">{title}</h2>
            {subtitle && <p className="truncate text-[12.5px] text-muted">{subtitle}</p>}
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      <div className={cn('flex-1', bodyClassName)}>{children}</div>
    </motion.section>
  );
}

/** Horizontal stacked bar with a readable legend underneath. */
export function StackedBar({ items, total: totalOverride }: { items: { label: string; value: number; tone: Tone }[]; total?: number }) {
  const total = totalOverride ?? items.reduce((n, i) => n + i.value, 0);
  return (
    <div>
      <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-subtle">
        {total > 0 &&
          items
            .filter((i) => i.value > 0)
            .map((i, idx) => (
              <motion.div key={i.label} className={cn('h-full first:rounded-l-full last:rounded-r-full', TONES[i.tone].solid)} initial={{ width: 0 }} animate={{ width: `${(i.value / total) * 100}%` }} transition={{ duration: 0.8, delay: 0.1 + idx * 0.08, ease }} title={`${i.label}: ${i.value}`} />
            ))}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5">
        {items.map((i) => (
          <li key={i.label} className="flex items-center gap-2 text-[13px]">
            <span className={cn('h-2.5 w-2.5 shrink-0 rounded-[4px]', TONES[i.tone].solid)} />
            <span className="min-w-0 flex-1 truncate text-fg-2">{i.label}</span>
            <span className="font-semibold tabular-nums text-fg">{i.value}</span>
            <span className="w-9 text-right text-[12px] tabular-nums text-faint">{total ? Math.round((i.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Simple vertical bars with value labels (months, weeks). */
export function ColumnChart({ labels, values, tone = 'indigo', height = 160, highlightLast = true }: { labels: string[]; values: number[]; tone?: Tone; height?: number; highlightLast?: boolean }) {
  const max = Math.max(1, ...values);
  return (
    <div className="flex items-end gap-2 sm:gap-3" style={{ height }}>
      {values.map((v, i) => {
        const last = highlightLast && i === values.length - 1;
        return (
          <div key={labels[i] + i} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
            <span className={cn('text-[12px] font-semibold tabular-nums transition-colors', v ? 'text-fg' : 'text-faint')}>{v}</span>
            <div className="flex w-full max-w-[44px] flex-1 items-end">
              <motion.div
                className={cn('w-full rounded-t-lg transition-opacity group-hover:opacity-100', last ? TONES[tone].solid : cn(TONES[tone].solid, 'opacity-55'))}
                initial={{ height: 0 }}
                animate={{ height: v ? `${(v / max) * 100}%` : '4px' }}
                transition={{ duration: 0.7, delay: 0.1 + i * 0.05, ease }}
              />
            </div>
            <span className={cn('text-[11.5px]', last ? 'font-semibold text-fg' : 'text-muted')}>{labels[i]}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Soft, friendly empty state for dashboard blocks. */
export function SoftEmpty({ icon: Icon, title, children, action, tone = 'indigo' }: { icon: LucideIcon; title: string; children?: ReactNode; action?: ReactNode; tone?: Tone }) {
  return (
    <div className="flex flex-col items-center px-6 py-9 text-center">
      <span className={cn('mb-3 flex h-12 w-12 items-center justify-center rounded-2xl', TONES[tone].soft, TONES[tone].text)}>
        <Icon className="h-5 w-5" />
      </span>
      <h3 className="text-[14px] font-semibold text-fg">{title}</h3>
      {children && <p className="mt-1 max-w-xs text-[13px] leading-relaxed text-muted">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Small "View all →" style link button used in panel headers. */
export function PanelLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="group inline-flex items-center gap-1 rounded-md px-2 py-1 text-[12.5px] font-medium text-accent-text transition-colors hover:bg-accent-soft">
      {children}
      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}
