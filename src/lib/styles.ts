export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'soft';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-accent-fg shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_1px_2px_rgb(16_24_40/0.12)] hover:bg-accent/[0.92]',
  secondary: 'bg-panel text-fg border border-line shadow-xs hover:bg-subtle hover:border-line-strong',
  ghost: 'text-fg-2 hover:bg-subtle hover:text-fg',
  danger: 'bg-danger text-white shadow-xs hover:bg-danger/90',
  success: 'bg-success text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_1px_2px_rgb(16_24_40/0.12)] hover:bg-success/90',
  soft: 'bg-accent-soft text-accent-text hover:bg-accent/15',
};

const sizes: Record<ButtonSize, string> = {
  xs: 'h-7 px-2.5 text-xs gap-1.5 rounded-md',
  sm: 'h-8 px-3 text-[13px] gap-1.5 rounded-md',
  md: 'h-9 px-3.5 text-[13.5px] gap-2 rounded-md',
  lg: 'h-10 px-4 text-sm gap-2 rounded-lg',
};

/** Button look, reusable on <Link> so we never nest a <button> inside an <a>. */
export function buttonStyles(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', className?: string): string {
  return cn(
    'relative inline-flex select-none items-center justify-center whitespace-nowrap font-medium',
    'transition-[background-color,border-color,color,box-shadow,transform] duration-150 active:scale-[0.98]',
    'disabled:pointer-events-none disabled:opacity-50',
    variants[variant],
    sizes[size],
    className,
  );
}

/** Stable, muted monogram colour per name (works in light and dark). */
const AVATAR_TONES = [
  'bg-blue-500/10 text-blue-700 dark:text-blue-300',
  'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  'bg-slate-500/10 text-slate-700 dark:text-slate-300',
  'bg-sky-500/10 text-sky-700 dark:text-sky-300',
  'bg-teal-500/10 text-teal-700 dark:text-teal-300',
  'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
];

export function toneFor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return AVATAR_TONES[h % AVATAR_TONES.length];
}

/** Slowly panning multi-colour gradient fill (pair with `animate-gradient-pan`). */
export const panningGradient = {
  backgroundImage: 'linear-gradient(120deg, rgb(29 78 216), rgb(14 116 220), rgb(8 145 178), rgb(5 150 105), rgb(29 78 216))',
  backgroundSize: '300% 300%',
} as const;

/** Light-on-gradient button styles for use inside DashboardHero. */
export const heroButton = {
  primary: 'inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-[13.5px] font-semibold text-blue-700 shadow-lg transition-transform hover:-translate-y-0.5',
  ghost: 'inline-flex h-10 items-center gap-2 rounded-xl px-4 text-[13.5px] font-semibold text-white ring-1 ring-white/30 transition-colors hover:bg-white/10',
} as const;
