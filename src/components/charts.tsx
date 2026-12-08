import { useId, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { cn } from '../lib/styles';
import { CountUp } from './fx';

/**
 * Dependency-free SVG chart kit. Colours come from CSS variables so every
 * chart follows the light/dark theme. Series colours: blue (accent) for
 * volume, green (accent-2) for outcomes, sky (info) for secondary.
 */

export type ChartTone = 'accent' | 'accent-2' | 'info' | 'warning' | 'danger' | 'muted';
const toneVar: Record<ChartTone, string> = {
  accent: 'var(--accent)',
  'accent-2': 'var(--accent-2)',
  info: 'var(--info)',
  warning: 'var(--warning)',
  danger: 'var(--danger)',
  muted: 'var(--line-strong)',
};
const rgb = (tone: ChartTone, a = 1) => `rgb(${toneVar[tone]} / ${a})`;

/** Monotone cubic path through points (no overshoot, so counts never dip below 0). */
function smoothPath(pts: [number, number][]): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M${pts[0][0]},${pts[0][1]}`;
  const n = pts.length;
  const dx: number[] = [];
  const m: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = pts[i + 1][0] - pts[i][0];
    m[i] = (pts[i + 1][1] - pts[i][1]) / (dx[i] || 1);
  }
  const t: number[] = [m[0]];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
  t[n - 1] = m[n - 2];
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += ` C${pts[i][0] + h},${pts[i][1] + t[i] * h} ${pts[i + 1][0] - h},${pts[i + 1][1] - t[i + 1] * h} ${pts[i + 1][0]},${pts[i + 1][1]}`;
  }
  return d;
}

/* -------------------------------- Sparkline ------------------------------- */
export function Sparkline({ values, tone = 'accent', height = 32, className }: { values: number[]; tone?: ChartTone; height?: number; className?: string }) {
  const id = useId().replace(/:/g, '');
  const w = 120;
  const max = Math.max(1, ...values);
  const pts: [number, number][] = values.map((v, i) => [values.length === 1 ? w / 2 : (i / (values.length - 1)) * w, height - 2 - (v / max) * (height - 4)]);
  const line = smoothPath(pts);
  return (
    <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" className={cn('w-full overflow-visible', className)} style={{ height }} aria-hidden>
      <defs>
        <linearGradient id={`sp-${id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={rgb(tone, 0.28)} />
          <stop offset="100%" stopColor={rgb(tone, 0)} />
        </linearGradient>
      </defs>
      {pts.length > 1 && <path d={`${line} L${w},${height} L0,${height} Z`} fill={`url(#sp-${id})`} />}
      <motion.path d={line} fill="none" stroke={rgb(tone)} strokeWidth={1.75} strokeLinecap="round" vectorEffect="non-scaling-stroke" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, ease: 'easeOut' }} />
    </svg>
  );
}

/* ------------------------------- Trend badge ------------------------------ */
export function TrendBadge({ current, previous, suffix = 'vs last period', invert = false }: { current: number; previous: number; suffix?: string; invert?: boolean }) {
  const delta = previous === 0 ? (current === 0 ? 0 : 100) : Math.round(((current - previous) / previous) * 100);
  const good = invert ? delta < 0 : delta > 0;
  const Icon = delta === 0 ? Minus : delta > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted">
      <span className={cn('inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-semibold tabular-nums', delta === 0 ? 'bg-subtle text-muted' : good ? 'bg-success-soft text-success-text' : 'bg-danger-soft text-danger-text')}>
        <Icon className="h-3 w-3" />
        {Math.abs(delta)}%
      </span>
      {suffix}
    </span>
  );
}

/* --------------------------------- KPI card -------------------------------- */
export function KpiCard({
  label,
  value,
  icon,
  tone = 'accent',
  prefix,
  suffix,
  decimals = 0,
  spark,
  footer,
  index = 0,
}: {
  label: string;
  value: number;
  icon?: ReactNode;
  tone?: ChartTone;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  spark?: number[];
  footer?: ReactNode;
  index?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: index * 0.06, ease: [0.22, 1, 0.36, 1] }}
      className="group relative overflow-hidden rounded-2xl border border-line bg-panel p-5 shadow-[0_1px_2px_rgb(16_24_40/0.04),0_12px_28px_-20px_rgb(16_24_40/0.25)] transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-[0_1px_2px_rgb(16_24_40/0.04),0_22px_40px_-24px_rgb(16_24_40/0.4)]"
    >
      <span className="absolute inset-x-0 top-0 h-[3px]" style={{ background: `linear-gradient(90deg, ${rgb(tone)}, ${rgb(tone, 0.2)})` }} aria-hidden />
      <span className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full opacity-60 blur-2xl transition-opacity duration-500 group-hover:opacity-100" style={{ background: rgb(tone, 0.14) }} aria-hidden />
      <div className="relative flex items-center justify-between gap-2">
        <p className="text-[13px] font-medium text-muted">{label}</p>
        {icon && (
          <span className="flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-md transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105" style={{ background: `linear-gradient(135deg, ${rgb(tone)}, ${rgb(tone, 0.7)})` }}>
            {icon}
          </span>
        )}
      </div>
      <div className="relative mt-3 flex items-end justify-between gap-3">
        <p className="font-display text-[28px] font-bold leading-none tracking-tight text-fg">
          {prefix && <span className="mr-0.5 text-lg font-semibold text-muted">{prefix}</span>}
          <CountUp value={value} decimals={decimals} suffix={suffix} />
        </p>
        {spark && spark.length > 1 && (
          <div className="w-24 shrink-0">
            <Sparkline values={spark} tone={tone} height={32} />
          </div>
        )}
      </div>
      {footer && <div className="relative mt-3">{footer}</div>}
    </motion.div>
  );
}

/* -------------------------------- Area chart ------------------------------- */
export interface AreaSeries {
  name: string;
  tone: ChartTone;
  values: number[];
}

/** Smooth multi-series area chart with crosshair tooltip. */
export function AreaChart({ labels, series, height = 220, formatValue = (v: number) => String(v) }: { labels: string[]; series: AreaSeries[]; height?: number; formatValue?: (v: number) => string }) {
  const id = useId().replace(/:/g, '');
  const ref = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const W = 600;
  const H = height;
  const pad = { t: 12, b: 26, l: 30, r: 8 };
  const n = labels.length;
  const rawMax = Math.max(1, ...series.flatMap((s) => s.values));
  const step = rawMax <= 4 ? 1 : Math.ceil(rawMax / 4);
  const max = step * Math.max(1, Math.ceil(rawMax / step));
  const ticks = Array.from({ length: max / step + 1 }, (_, i) => i * step);
  const x = (i: number) => pad.l + (n <= 1 ? (W - pad.l - pad.r) / 2 : (i / (n - 1)) * (W - pad.l - pad.r));
  const y = (v: number) => pad.t + (1 - v / max) * (H - pad.t - pad.b);

  const paths = useMemo(
    () =>
      series.map((s) => {
        const pts = s.values.map((v, i) => [x(i), y(v)] as [number, number]);
        const line = smoothPath(pts);
        return { ...s, line, area: `${line} L${x(n - 1)},${y(0)} L${x(0)},${y(0)} Z` };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [series, max, n],
  );

  const onMove = (e: ReactPointerEvent) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r || n === 0) return;
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.round(((px - pad.l) / (W - pad.l - pad.r)) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  };

  const labelEvery = n > 10 ? Math.ceil(n / 7) : 1;

  return (
    <div ref={ref} className="relative select-none" onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible" style={{ height: H }} preserveAspectRatio="none" role="img" aria-label={`Chart of ${series.map((s) => s.name).join(' and ')}`}>
        <defs>
          {series.map((s, si) => (
            <linearGradient key={s.name} id={`ar-${id}-${si}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={rgb(s.tone, 0.26)} />
              <stop offset="100%" stopColor={rgb(s.tone, 0)} />
            </linearGradient>
          ))}
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="rgb(var(--line))" strokeDasharray={t === 0 ? undefined : '3 4'} vectorEffect="non-scaling-stroke" />
          </g>
        ))}
        {paths.map((p, si) => (
          <g key={p.name}>
            <motion.path d={p.area} fill={`url(#ar-${id}-${si})`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.2 }} />
            <motion.path d={p.line} fill="none" stroke={rgb(p.tone)} strokeWidth={2} strokeLinecap="round" vectorEffect="non-scaling-stroke" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1, ease: 'easeOut' }} />
          </g>
        ))}
        {hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={y(0)} stroke="rgb(var(--line-strong))" vectorEffect="non-scaling-stroke" />
            {series.map((s) => (
              <circle key={s.name} cx={x(hover)} cy={y(s.values[hover] ?? 0)} r={4} fill="rgb(var(--panel))" stroke={rgb(s.tone)} strokeWidth={2} vectorEffect="non-scaling-stroke" />
            ))}
          </g>
        )}
      </svg>
      {ticks.map((t) => (
        <span key={t} className="pointer-events-none absolute -translate-y-1/2 text-right text-[10px] tabular-nums text-faint" style={{ top: y(t), left: 0, width: `${((pad.l - 8) / W) * 100}%` }}>
          {t}
        </span>
      ))}
      {labels.map((l, i) =>
        i % labelEvery === 0 ? (
          <span key={i} className={cn('pointer-events-none absolute -translate-x-1/2 whitespace-nowrap text-[10px]', hover === i ? 'text-fg' : 'text-faint')} style={{ top: H - 16, left: `${(x(i) / W) * 100}%` }}>
            {l}
          </span>
        ) : null,
      )}
      {hover !== null && (
        <div
          className="pointer-events-none absolute top-0 z-10 min-w-[128px] -translate-x-1/2 rounded-lg border border-line bg-panel/95 px-2.5 py-2 text-xs shadow-pop backdrop-blur"
          style={{ left: `${Math.min(88, Math.max(12, (x(hover) / W) * 100))}%` }}
        >
          <p className="mb-1 font-medium text-fg">{labels[hover]}</p>
          {series.map((s) => (
            <p key={s.name} className="flex items-center justify-between gap-3 text-muted">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: rgb(s.tone) }} />
                {s.name}
              </span>
              <span className="font-semibold tabular-nums text-fg">{formatValue(s.values[hover] ?? 0)}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

export function ChartLegend({ items }: { items: { name: string; tone: ChartTone }[] }) {
  return (
    <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
      {items.map((i) => (
        <span key={i.name} className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ background: rgb(i.tone) }} />
          {i.name}
        </span>
      ))}
    </div>
  );
}

/* ---------------------------------- Donut ---------------------------------- */
export interface DonutSlice {
  name: string;
  value: number;
  tone: ChartTone;
}

export function Donut({ data, size = 148, thickness = 16, centerLabel = 'Total', layout = 'column' }: { data: DonutSlice[]; size?: number; thickness?: number; centerLabel?: string; layout?: 'column' | 'row' }) {
  const [hover, setHover] = useState<number | null>(null);
  const total = data.reduce((a, d) => a + d.value, 0);
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const gap = total > 0 && data.filter((d) => d.value > 0).length > 1 ? 3 : 0;
  let offset = 0;
  const shown = hover !== null ? data[hover] : null;

  return (
    <div className={cn('flex items-center gap-5', layout === 'row' ? 'flex-row' : 'flex-col')}>
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox={`0 0 ${size} ${size}`} className="-rotate-90" style={{ width: size, height: size }} role="img" aria-label="Status breakdown">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(var(--subtle))" strokeWidth={thickness} />
          {total > 0 &&
            data.map((d, i) => {
              const len = (d.value / total) * c;
              const dash = Math.max(0, len - gap);
              const el = (
                <motion.circle
                  key={d.name}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke={rgb(d.tone)}
                  strokeWidth={hover === i ? thickness + 4 : thickness}
                  strokeLinecap="butt"
                  strokeDashoffset={-offset}
                  initial={{ strokeDasharray: `0 ${c}` }}
                  animate={{ strokeDasharray: `${dash} ${c - dash}` }}
                  transition={{ duration: 0.8, delay: i * 0.08, ease: 'easeOut' }}
                  onPointerEnter={() => setHover(i)}
                  onPointerLeave={() => setHover(null)}
                  className="cursor-pointer transition-[stroke-width] duration-150"
                />
              );
              offset += len;
              return d.value > 0 ? el : null;
            })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className={cn('font-display font-bold tabular-nums tracking-tight text-fg', size < 120 ? 'text-xl' : 'text-2xl')}>{shown ? shown.value : <CountUp value={total} />}</span>
          <span className="text-[11px] text-muted">{shown ? shown.name : centerLabel}</span>
        </div>
      </div>
      <ul className="w-full min-w-0 space-y-1.5">
        {data.map((d, i) => (
          <li key={d.name} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)} className={cn('flex items-center gap-2 rounded-md px-2 py-1 text-[13px] transition-colors', hover === i && 'bg-subtle')}>
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: rgb(d.tone) }} />
            <span className="flex-1 truncate text-fg-2">{d.name}</span>
            <span className="tabular-nums font-medium text-fg">{d.value}</span>
            <span className="w-9 text-right text-xs tabular-nums text-faint">{total ? Math.round((d.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------- Progress ring ----------------------------- */
export function ProgressRing({ value, size = 64, thickness = 7, label }: { value: number; size?: number; thickness?: number; label?: ReactNode }) {
  const id = useId().replace(/:/g, '');
  const v = Math.max(0, Math.min(100, value));
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="-rotate-90" style={{ width: size, height: size }} aria-hidden>
        <defs>
          <linearGradient id={`pr-${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={rgb('accent')} />
            <stop offset="100%" stopColor={rgb('accent-2')} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(var(--subtle))" strokeWidth={thickness} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={rgb('accent')}
          strokeWidth={thickness}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c - (v / 100) * c }}
          transition={{ duration: 1, ease: 'easeOut' }}
        />
      </svg>
      <div className={cn('absolute inset-0 flex items-center justify-center font-semibold tabular-nums text-fg', size < 60 ? 'text-[11px]' : 'text-[13px]')}>{label ?? `${Math.round(v)}%`}</div>
    </div>
  );
}

/* ------------------------------ Meter (bar row) ---------------------------- */
export function Meter({ label, value, max, tone = 'accent', right }: { label: string; value: number; max: number; tone?: ChartTone; right?: ReactNode }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[13px]">
        <span className="truncate text-fg-2">{label}</span>
        <span className="tabular-nums text-muted">{right ?? value}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-subtle">
        <motion.div className="h-full rounded-full" style={{ background: rgb(tone) }} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, ease: 'easeOut' }} />
      </div>
    </div>
  );
}
