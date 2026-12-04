export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'soft';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-accent-fg border border-black/5 shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_6px_16px_-8px_rgb(var(--accent)/0.7)] hover:bg-accent/90 hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_10px_22px_-10px_rgb(var(--accent)/0.8)]',
  secondary: 'bg-panel text-fg border border-line shadow-xs hover:bg-subtle hover:border-line-strong',
  ghost: 'text-fg-2 hover:bg-subtle hover:text-fg',
  danger: 'bg-danger text-white shadow-xs hover:bg-danger/90',
  success: 'bg-success text-white shadow-[0_6px_16px_-8px_rgb(var(--success)/0.7)] hover:bg-success/90',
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
  'bg-indigo-500/15 text-indigo-500',
  'bg-emerald-500/15 text-emerald-600',
  'bg-amber-500/15 text-amber-600',
  'bg-sky-500/15 text-sky-600',
  'bg-rose-500/15 text-rose-500',
  'bg-violet-500/15 text-violet-500',
  'bg-teal-500/15 text-teal-600',
];

export function toneFor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return AVATAR_TONES[h % AVATAR_TONES.length];
}
