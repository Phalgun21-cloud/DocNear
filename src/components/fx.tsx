import { useEffect, useRef, useState, type ReactNode } from 'react';
import { animate, motion, useInView, useReducedMotion } from 'motion/react';
import { ArrowDown, ArrowUp, ChevronsUpDown, type LucideIcon } from 'lucide-react';
import { cn } from '../lib/styles';

/* -------------------------------- Count up -------------------------------- */
export function CountUp({ value, decimals = 0, className, suffix = '' }: { value: number; decimals?: number; className?: string; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(reduce ? value : 0);
  // The number currently on screen, so an interrupted animation resumes from it.
  const shown = useRef(reduce ? value : 0);

  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      shown.current = value;
      setDisplay(value);
      return;
    }
    const from = shown.current;
    if (from === value) {
      setDisplay(value);
      return;
    }
    const controls = animate(from, value, {
      duration: from === 0 ? 0.8 : 0.4,
      ease: 'easeOut',
      onUpdate: (v) => {
        shown.current = v;
        setDisplay(v);
      },
    });
    return () => controls.stop();
  }, [inView, value, reduce]);

  return (
    <span ref={ref} className={cn('tabular-nums', className)}>
      {display.toFixed(decimals)}
      {suffix}
    </span>
  );
}

/* ---------------------------------- Tabs ---------------------------------- */
export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  id,
  className,
}: {
  tabs: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (v: T) => void;
  id: string;
  className?: string;
}) {
  return (
    <div role="tablist" className={cn('flex gap-1 overflow-x-auto border-b border-line no-scrollbar', className)}>
      {tabs.map((t) => {
        const active = t.value === value;
        return (
          <button
            key={t.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.value)}
            className={cn('relative flex h-10 items-center gap-2 whitespace-nowrap px-3 text-[13px] font-medium transition-colors', active ? 'text-fg' : 'text-muted hover:text-fg')}
          >
            {t.label}
            {t.count !== undefined && (
              <span className={cn('rounded-full px-1.5 text-[11px] tabular-nums', active ? 'bg-accent-soft text-accent-text' : 'bg-subtle text-muted')}>{t.count}</span>
            )}
            {active && <motion.span layoutId={`tab-${id}`} className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-accent" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />}
          </button>
        );
      })}
    </div>
  );
}

/* ---------------------------- Segmented control --------------------------- */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  id,
  label,
}: {
  options: { value: T; label: ReactNode; title?: string }[];
  value: T;
  onChange: (v: T) => void;
  id: string;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex h-9 items-center gap-0.5 rounded-md border border-line bg-subtle p-0.5">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            role="radio"
            aria-checked={active}
            title={o.title}
            onClick={() => onChange(o.value)}
            className={cn('relative flex h-full items-center gap-1.5 rounded px-2.5 text-[13px] font-medium transition-colors', active ? 'text-fg' : 'text-muted hover:text-fg')}
          >
            {active && <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded bg-panel shadow-xs ring-1 ring-line" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
            <span className="relative flex items-center gap-1.5">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------- Page header ------------------------------ */
export function PageHeader({ title, description, actions, breadcrumb, icon: Icon }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; breadcrumb?: ReactNode; icon?: LucideIcon }) {
  return (
    <motion.header initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 items-center gap-4">
        {Icon && (
          <span className="bg-brand relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2),0_12px_24px_-12px_rgb(37_99_235/0.9)]">
            <Icon className="h-5 w-5" />
          </span>
        )}
        <div className="min-w-0">
          {breadcrumb && <div className="mb-1 text-xs text-muted">{breadcrumb}</div>}
          <h1 className="font-display text-[24px] font-bold tracking-tight text-fg sm:text-[28px]">{title}</h1>
          {description && <p className="mt-0.5 text-[13.5px] text-muted">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </motion.header>
  );
}

/* -------------------------------- Stat card ------------------------------- */
export function StatCard({ label, value, icon, hint, decimals = 0, suffix, tone = 'default' }: { label: string; value: number; icon?: ReactNode; hint?: ReactNode; decimals?: number; suffix?: string; tone?: 'default' | 'accent' | 'warning' }) {
  return (
    <div className="panel p-4">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-medium text-muted">{label}</p>
        {icon && (
          <span className={cn('flex h-7 w-7 items-center justify-center rounded-md', tone === 'accent' ? 'bg-accent-soft text-accent-text' : tone === 'warning' ? 'bg-warning-soft text-warning-text' : 'bg-subtle text-muted')}>
            {icon}
          </span>
        )}
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-fg">
        <CountUp value={value} decimals={decimals} suffix={suffix} />
      </p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

/* -------------------------------- Bar chart ------------------------------- */
export interface BarDatum {
  label: string;
  sub?: string;
  values: number[];
}

/** Small stacked bar chart (SVG, no dependencies). */
export function BarChart({ data, series, height = 180, hideLegend }: { data: BarDatum[]; series: { name: string; className: string }[]; height?: number; hideLegend?: boolean }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.values.reduce((a, b) => a + b, 0)));
  const ticks = Array.from(new Set([0, Math.ceil(max / 2), max]));
  const labelEvery = data.length > 14 ? Math.ceil(data.length / 8) : 1;

  return (
    <div className="relative">
      <div className="flex gap-3">
        <div className="flex flex-col justify-between pb-6 text-right text-[11px] tabular-nums text-faint" style={{ height }}>
          {[...ticks].reverse().map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
        <div className="relative flex-1">
          <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col justify-between pb-6" style={{ height }}>
            {ticks.map((t) => (
              <span key={t} className="border-t border-dashed border-line" />
            ))}
          </div>
          <div className="relative flex items-end gap-1.5 pb-6" style={{ height }}>
            {data.map((d, i) => {
              const total = d.values.reduce((a, b) => a + b, 0);
              return (
                <div key={d.label + i} className="group relative flex h-full flex-1 flex-col items-center justify-end" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                  <div className="flex w-full max-w-[28px] flex-col-reverse overflow-hidden rounded-t-md transition-opacity group-hover:opacity-90" style={{ height: `${(total / max) * 100}%` }}>
                    {d.values.map((v, s) =>
                      v > 0 ? (
                        <motion.div
                          key={s}
                          className={series[s]?.className}
                          initial={{ height: 0 }}
                          animate={{ height: `${(v / Math.max(total, 1)) * 100}%` }}
                          transition={{ duration: 0.5, delay: i * 0.02, ease: 'easeOut' }}
                        />
                      ) : null,
                    )}
                  </div>
                  {total === 0 && <div className="h-1 w-full max-w-[28px] rounded-full bg-subtle" />}
                  {(labelEvery === 1 || i % labelEvery === 0) && (
                    <span className={cn('absolute -bottom-0.5 translate-y-full whitespace-nowrap text-[10.5px] tabular-nums', hover === i ? 'text-fg' : 'text-faint', labelEvery === 1 && i % 2 === 1 && 'hidden sm:block')}>{d.label}</span>
                  )}
                  {hover === i && (
                    <div className="pointer-events-none absolute bottom-full z-10 mb-2 whitespace-nowrap rounded-md border border-line bg-panel px-2.5 py-1.5 text-xs shadow-pop">
                      <p className="font-medium text-fg">{d.sub ?? d.label}</p>
                      {series.map((s, si) => (
                        <p key={s.name} className="mt-0.5 flex items-center gap-1.5 text-muted">
                          <span className={cn('h-2 w-2 rounded-sm', s.className)} /> {s.name}: <span className="tabular-nums text-fg">{d.values[si] ?? 0}</span>
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div className={cn('mt-3 gap-4 pl-8 text-xs text-muted', hideLegend ? 'hidden' : 'flex')}>
        {series.map((s) => (
          <span key={s.name} className="flex items-center gap-1.5">
            <span className={cn('h-2.5 w-2.5 rounded-sm', s.className)} /> {s.name}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------- OTP digits ------------------------------- */
export function OtpDigits({ code, size = 'md' }: { code: string; size?: 'sm' | 'md' }) {
  const box = size === 'sm' ? 'h-7 w-6 text-sm' : 'h-10 w-8 text-lg';
  return (
    <span className="inline-flex gap-1" aria-label={`Visit code ${code.split('').join(' ')}`}>
      {code.split('').map((d, i) => (
        <motion.span
          key={`${i}-${d}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: i * 0.04 }}
          className={cn('flex items-center justify-center rounded-md border border-line bg-subtle font-mono font-semibold tabular-nums text-fg', box, i === 2 && 'mr-1.5')}
          aria-hidden
        >
          {d}
        </motion.span>
      ))}
    </span>
  );
}

/* -------------------------------- Live dot -------------------------------- */
export function LiveDot({ className }: { className?: string }) {
  return (
    <span className={cn('relative inline-flex h-2 w-2', className)} aria-hidden>
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-60" />
      <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
    </span>
  );
}

/* --------------------------------- Switch -------------------------------- */
export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn('relative flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 disabled:opacity-50', checked ? 'justify-end bg-accent' : 'justify-start bg-line-strong')}
    >
      <motion.span layout transition={{ type: 'spring', stiffness: 600, damping: 35 }} className="h-4 w-4 rounded-full bg-white shadow-sm" />
    </button>
  );
}

/* ---------------------------- Sortable header ----------------------------- */
export function SortHeader<K extends string>({ label, sortKey, sort, onSort, className }: { label: string; sortKey: K; sort: { key: K; dir: 'asc' | 'desc' }; onSort: (k: K) => void; className?: string }) {
  const active = sort.key === sortKey;
  return (
    <th className={cn('th', className)} aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button onClick={() => onSort(sortKey)} className={cn('inline-flex items-center gap-1 transition-colors hover:text-fg', active && 'text-fg')}>
        {label}
        {active ? sort.dir === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" /> : <ChevronsUpDown className="h-3 w-3 opacity-50" />}
      </button>
    </th>
  );
}

/* ------------------------------ Section (form) ----------------------------- */
export function FormSection({ title, description, children, footer }: { title: string; description?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <section className="panel">
      <div className="grid grid-cols-1 gap-6 p-5 md:grid-cols-[220px_1fr]">
        <div>
          <h2 className="text-sm font-semibold text-fg">{title}</h2>
          {description && <p className="mt-1 text-[13px] leading-relaxed text-muted">{description}</p>}
        </div>
        <div className="min-w-0 space-y-4">{children}</div>
      </div>
      {footer && <div className="flex items-center justify-end gap-3 border-t border-line bg-subtle/40 px-5 py-3">{footer}</div>}
    </section>
  );
}
