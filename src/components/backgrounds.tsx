import { useCallback, useRef, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { Activity, HeartPulse, Pill, Plus, ShieldPlus, Stethoscope, type LucideIcon } from 'lucide-react';
import { cn } from '../lib/styles';

/**
 * Decorative, GPU-friendly background layers for marketing sections.
 * All are aria-hidden, pointer-events-none and only animate transform/opacity,
 * so they stay smooth and respect prefers-reduced-motion (see index.css).
 */

const layer = 'pointer-events-none absolute inset-0 overflow-hidden';

/* --------------------------------------------------------------- aurora */
export function Aurora({ className, intensity = 1, dark }: { className?: string; intensity?: number; dark?: boolean }) {
  const o = (v: number) => ({ opacity: v * intensity });
  return (
    <div className={cn(layer, className)} aria-hidden>
      <div className="absolute -left-[10%] -top-[20%] h-[70%] w-[55%] animate-aurora-1 rounded-full blur-[90px] will-change-transform" style={{ ...o(dark ? 0.5 : 0.48), background: 'radial-gradient(circle, rgb(37 99 235), transparent 65%)' }} />
      <div className="absolute -right-[10%] top-[-10%] h-[60%] w-[50%] animate-aurora-2 rounded-full blur-[90px] will-change-transform" style={{ ...o(dark ? 0.4 : 0.4), background: 'radial-gradient(circle, rgb(14 165 233), transparent 65%)' }} />
      <div className="absolute bottom-[-25%] left-[25%] h-[70%] w-[55%] animate-aurora-3 rounded-full blur-[100px] will-change-transform" style={{ ...o(dark ? 0.35 : 0.38), background: 'radial-gradient(circle, rgb(16 185 129), transparent 65%)' }} />
      <div className="absolute right-[15%] top-[35%] h-[40%] w-[30%] animate-aurora-2 rounded-full blur-[80px] [animation-delay:-12s] will-change-transform" style={{ ...o(dark ? 0.3 : 0.24), background: 'radial-gradient(circle, rgb(99 102 241), transparent 65%)' }} />
    </div>
  );
}

/* ------------------------------------------------------------ spotlight */
/** Wrap a section; a soft glow follows the pointer across it. */
export function SpotlightArea({ children, className, color = 'rgb(var(--accent) / 0.14)', size = 560, as: Tag = 'section', ...rest }: { children: ReactNode; className?: string; color?: string; size?: number; as?: 'section' | 'div'; id?: string }) {
  const ref = useRef<HTMLElement>(null);
  const onMove = useCallback((e: ReactPointerEvent<HTMLElement>) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`);
    el.style.setProperty('--my', `${e.clientY - r.top}px`);
    el.style.setProperty('--spot', '1');
  }, []);
  const onLeave = useCallback(() => ref.current?.style.setProperty('--spot', '0'), []);
  return (
    <Tag ref={ref as never} onPointerMove={onMove} onPointerLeave={onLeave} className={cn('group/spot relative', className)} {...rest}>
      <div
        className={cn(layer, 'z-0 transition-opacity duration-500')}
        style={{ opacity: 'var(--spot, 0)', background: `radial-gradient(${size}px circle at var(--mx, 50%) var(--my, 50%), ${color}, transparent 45%)` } as CSSProperties}
        aria-hidden
      />
      {children}
    </Tag>
  );
}

/* ------------------------------------------------------- grid + beams */
export function GridBeams({ className, light, mask = 'radial-gradient(ellipse 80% 70% at 50% 40%, black, transparent)' }: { className?: string; light?: boolean; mask?: string }) {
  const beamColor = light ? 'rgb(110 231 183)' : 'rgb(var(--accent))';
  const vertical = [12, 30, 52, 70, 88];
  const horizontal = [22, 58, 84];
  return (
    <div className={cn(layer, className)} style={{ maskImage: mask, WebkitMaskImage: mask }} aria-hidden>
      <div className={cn('absolute inset-0', light ? 'grid-lines-light' : 'grid-lines')} />
      {vertical.map((x, i) => (
        <span
          key={`v${x}`}
          className="absolute top-0 h-[12%] w-px animate-beam"
          style={{ left: `${x}%`, animationDelay: `${i * -1.6}s`, animationDuration: `${6 + (i % 3) * 2}s`, background: `linear-gradient(to bottom, transparent, ${beamColor})` }}
        />
      ))}
      {horizontal.map((y, i) => (
        <span
          key={`h${y}`}
          className="absolute left-0 h-px w-[8%] animate-beam-x"
          style={{ top: `${y}%`, animationDelay: `${i * -3}s`, animationDuration: `${9 + i * 2}s`, background: `linear-gradient(to right, transparent, ${light ? 'rgb(147 197 253)' : 'rgb(var(--accent-2))'})` }}
        />
      ))}
    </div>
  );
}

/* --------------------------------------------------- floating symbols */
const SYMBOLS: { icon: LucideIcon; x: number; y: number; s: number; d: number; dur: number }[] = [
  { icon: Plus, x: 6, y: 18, s: 22, d: 0, dur: 11 },
  { icon: HeartPulse, x: 14, y: 72, s: 26, d: -3, dur: 14 },
  { icon: Pill, x: 28, y: 8, s: 18, d: -6, dur: 12 },
  { icon: Plus, x: 44, y: 86, s: 16, d: -2, dur: 10 },
  { icon: Stethoscope, x: 58, y: 12, s: 22, d: -8, dur: 15 },
  { icon: Activity, x: 70, y: 78, s: 24, d: -5, dur: 13 },
  { icon: Plus, x: 82, y: 30, s: 20, d: -9, dur: 12 },
  { icon: ShieldPlus, x: 92, y: 64, s: 22, d: -4, dur: 16 },
  { icon: Plus, x: 36, y: 46, s: 12, d: -7, dur: 9 },
  { icon: HeartPulse, x: 88, y: 8, s: 16, d: -1, dur: 11 },
];

export function FloatingSymbols({ className, light }: { className?: string; light?: boolean }) {
  return (
    <div className={cn(layer, className)} aria-hidden>
      {SYMBOLS.map((m, i) => (
        <m.icon
          key={i}
          className={cn('absolute animate-drift', light ? 'text-white/15' : 'text-accent/[0.3]')}
          style={{ left: `${m.x}%`, top: `${m.y}%`, width: m.s, height: m.s, animationDelay: `${m.d}s`, animationDuration: `${m.dur}s` }}
          strokeWidth={1.75}
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------ heartbeat */
const ECG = 'M0 50 H120 L135 50 L145 20 L158 82 L170 38 L180 50 H330 L345 50 L355 28 L368 78 L380 42 L390 50 H560 L575 50 L585 14 L598 88 L610 34 L620 50 H800';

export function Heartbeat({ className, color = 'rgb(var(--accent))', opacity = 0.35 }: { className?: string; color?: string; opacity?: number }) {
  return (
    <div className={cn(layer, className)} aria-hidden>
      <svg className="absolute inset-x-0 top-1/2 h-24 w-full -translate-y-1/2" viewBox="0 0 800 100" preserveAspectRatio="none">
        <path d={ECG} fill="none" stroke={color} strokeOpacity={opacity * 0.35} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        <path d={ECG} fill="none" stroke={color} strokeOpacity={opacity * 2} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" pathLength={1} strokeDasharray="0.18 0.82" className="animate-ecg" style={{ filter: `drop-shadow(0 0 6px ${color})` }} />
      </svg>
    </div>
  );
}

/* ------------------------------------------------------------ particles */
const STARS = Array.from({ length: 42 }, (_, i) => ({ x: (i * 37.7) % 100, y: (i * 53.3) % 100, s: 1 + ((i * 7) % 3), d: -((i * 1.3) % 4), dur: 3 + ((i * 0.7) % 3) }));

export function Particles({ className, color = 'white' }: { className?: string; color?: string }) {
  return (
    <div className={cn(layer, className)} aria-hidden>
      {STARS.map((p, i) => (
        <span key={i} className="absolute animate-twinkle rounded-full" style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.s, height: p.s, background: color, animationDelay: `${p.d}s`, animationDuration: `${p.dur}s` }} />
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- rings */
export function PulseRings({ className, color = 'rgb(var(--accent) / 0.25)' }: { className?: string; color?: string }) {
  return (
    <div className={cn('pointer-events-none absolute', className)} aria-hidden>
      {[0, 1, 2].map((i) => (
        <span key={i} className="absolute inset-0 animate-pulse-ring rounded-full border-2" style={{ borderColor: color, animationDelay: `${i * 0.8}s`, animationDuration: '3.2s' }} />
      ))}
    </div>
  );
}

/* ------------------------------------------------------ parallax orbs */
export function ParallaxOrbs({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y1 = useTransform(scrollYProgress, [0, 1], [-120, 160]);
  const y2 = useTransform(scrollYProgress, [0, 1], [140, -140]);
  const y3 = useTransform(scrollYProgress, [0, 1], [-60, 100]);
  return (
    <div ref={ref} className={cn(layer, className)} aria-hidden>
      <motion.div style={{ y: y1 }} className="absolute -left-24 top-[10%] h-80 w-80 rounded-full bg-accent/[0.12] blur-3xl" />
      <motion.div style={{ y: y2 }} className="absolute -right-24 top-[40%] h-96 w-96 rounded-full bg-accent-2/[0.12] blur-3xl" />
      <motion.div style={{ y: y3 }} className="absolute left-[40%] top-[70%] h-72 w-72 rounded-full bg-sky-400/[0.10] blur-3xl" />
      <motion.svg style={{ y: y2 }} className="absolute left-[6%] top-[55%] h-40 w-40 text-accent/20" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="48" fill="none" stroke="currentColor" strokeDasharray="3 6" />
      </motion.svg>
      <motion.svg style={{ y: y1 }} className="absolute right-[8%] top-[8%] h-28 w-28 text-accent-2/25" viewBox="0 0 100 100">
        <rect x="4" y="4" width="92" height="92" rx="24" fill="none" stroke="currentColor" strokeDasharray="3 6" />
      </motion.svg>
    </div>
  );
}
