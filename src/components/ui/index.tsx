import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type RefObject,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, CheckCircle2, ChevronDown, Eye, EyeOff, Info, Loader2, Star, AlertTriangle, X } from 'lucide-react';
import type { AppointmentStatus } from '../../types';
import { initials } from '../../lib/format';
import { buttonStyles, cn, toneFor, type ButtonSize, type ButtonVariant } from '../../lib/styles';

/* --------------------------------- Button -------------------------------- */
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading, icon, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button ref={ref} type={type} disabled={disabled || loading} aria-busy={loading || undefined} className={buttonStyles(variant, size, className)} {...rest}>
      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
});

export function ButtonLink({ variant = 'primary', size = 'md', icon, className, children, ...rest }: LinkProps & { variant?: ButtonVariant; size?: ButtonSize; icon?: ReactNode }) {
  return (
    <Link className={buttonStyles(variant, size, className)} {...rest}>
      {icon}
      {children}
    </Link>
  );
}

export function IconButton({ label, children, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn('inline-flex h-8 w-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-subtle hover:text-fg', className)}
      {...rest}
    >
      {children}
    </button>
  );
}

/* ---------------------------------- Field --------------------------------- */
interface FieldProps {
  label: string;
  error?: string;
  hint?: ReactNode;
  required?: boolean;
  children: (id: string, describedBy: string | undefined) => ReactNode;
  className?: string;
}

export function Field({ label, error, hint, required, children, className }: FieldProps) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="label">
        {label}
        {required && (
          <span className="ml-0.5 text-danger" aria-hidden>
            *
          </span>
        )}
      </label>
      {children(id, describedBy)}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 flex items-center gap-1 text-xs text-danger-text">
          <AlertCircle className="h-3 w-3" /> {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

type InputFieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; hint?: ReactNode; icon?: ReactNode };

export function InputField({ label, error, hint, required, className, icon, type, ...rest }: InputFieldProps) {
  const [reveal, setReveal] = useState(false);
  const isPassword = type === 'password';
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className}>
      {(id, describedBy) => (
        <div className="group/input relative">
          {icon && <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-faint transition-colors group-focus-within/input:text-accent">{icon}</span>}
          <input
            id={id}
            type={isPassword && reveal ? 'text' : type}
            aria-invalid={Boolean(error)}
            aria-describedby={describedBy}
            required={required}
            className={cn('input', icon ? 'pl-9' : undefined, isPassword && 'pr-10', error && 'input-error')}
            {...rest}
          />
          {isPassword && (
            <button
              type="button"
              onClick={() => setReveal((r) => !r)}
              aria-label={reveal ? 'Hide password' : 'Show password'}
              aria-pressed={reveal}
              className="absolute inset-y-0 right-1 my-auto flex h-8 w-8 items-center justify-center rounded-md text-faint transition-colors hover:bg-subtle hover:text-fg"
            >
              {reveal ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          )}
        </div>
      )}
    </Field>
  );
}

type SelectFieldProps = SelectHTMLAttributes<HTMLSelectElement> & { label: string; error?: string; hint?: ReactNode };

export function SelectField({ label, error, hint, required, className, children, ...rest }: SelectFieldProps) {
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className}>
      {(id, describedBy) => (
        <div className="relative">
          <select id={id} aria-invalid={Boolean(error)} aria-describedby={describedBy} required={required} className={cn('input cursor-pointer appearance-none pr-8', error && 'input-error')} {...rest}>
            {children}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
        </div>
      )}
    </Field>
  );
}

type TextareaFieldProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; error?: string; hint?: ReactNode };

export function TextareaField({ label, error, hint, required, className, ...rest }: TextareaFieldProps) {
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className}>
      {(id, describedBy) => (
        <textarea id={id} aria-invalid={Boolean(error)} aria-describedby={describedBy} required={required} className={cn('input min-h-[88px] resize-y', error && 'input-error')} {...rest} />
      )}
    </Field>
  );
}

/* --------------------------------- Display -------------------------------- */
export function Spinner({ className, label = 'Loading' }: { className?: string; label?: string }) {
  return (
    <div role="status" className={cn('flex items-center justify-center text-muted', className)}>
      <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function PageLoader() {
  return (
    <div role="status" className="space-y-4 p-1">
      <span className="sr-only">Loading</span>
      <div className="skeleton h-7 w-56" />
      <div className="skeleton h-4 w-80" />
      <div className="grid grid-cols-1 gap-4 pt-4 sm:grid-cols-3">
        <div className="skeleton h-24" />
        <div className="skeleton h-24" />
        <div className="skeleton h-24" />
      </div>
      <div className="skeleton h-64" />
    </div>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('panel', className)}>{children}</div>;
}

export function CardHeader({ title, description, actions, className }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5', className)}>
      <div className="min-w-0">
        <h2 className="text-sm font-semibold text-fg">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ icon, title, description, action, compact }: { icon: ReactNode; title: string; description?: string; action?: ReactNode; compact?: boolean }) {
  return (
    <div className={cn('flex flex-col items-center px-6 text-center', compact ? 'py-10' : 'py-16')}>
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-subtle text-muted">{icon}</div>
      <h3 className="text-sm font-semibold text-fg">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-[13px] text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Alert({ tone = 'error', children }: { tone?: 'error' | 'info' | 'success' | 'warning'; children: ReactNode }) {
  const tones = {
    error: { cls: 'border-danger/25 bg-danger-soft text-danger-text', icon: <AlertCircle className="h-4 w-4" /> },
    info: { cls: 'border-info/25 bg-info-soft text-info-text', icon: <Info className="h-4 w-4" /> },
    success: { cls: 'border-success/25 bg-success-soft text-success-text', icon: <CheckCircle2 className="h-4 w-4" /> },
    warning: { cls: 'border-warning/25 bg-warning-soft text-warning-text', icon: <AlertTriangle className="h-4 w-4" /> },
  }[tone];
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={cn('flex gap-2.5 rounded-md border px-3 py-2.5 text-[13px] leading-relaxed', tones.cls)}>
      <span className="mt-0.5 shrink-0">{tones.icon}</span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

const statusStyles: Record<AppointmentStatus, { cls: string; dot: string; label: string }> = {
  pending: { cls: 'bg-warning-soft text-warning-text', dot: 'bg-warning', label: 'Pending' },
  confirmed: { cls: 'bg-success-soft text-success-text', dot: 'bg-success', label: 'Confirmed' },
  completed: { cls: 'bg-info-soft text-info-text', dot: 'bg-info', label: 'Completed' },
  cancelled: { cls: 'bg-subtle text-muted', dot: 'bg-faint', label: 'Cancelled' },
  rejected: { cls: 'bg-danger-soft text-danger-text', dot: 'bg-danger', label: 'Declined' },
};

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  const s = statusStyles[status];
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium', s.cls)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', s.dot)} />
      {s.label}
    </span>
  );
}

export function Badge({ children, tone = 'neutral', className }: { children: ReactNode; tone?: 'neutral' | 'accent' | 'success' | 'warning' | 'danger'; className?: string }) {
  const tones = {
    neutral: 'bg-subtle text-fg-2 border-line',
    accent: 'bg-accent-soft text-accent-text border-accent/20',
    success: 'bg-success-soft text-success-text border-success/20',
    warning: 'bg-warning-soft text-warning-text border-warning/20',
    danger: 'bg-danger-soft text-danger-text border-danger/20',
  }[tone];
  return <span className={cn('inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs font-medium', tones, className)}>{children}</span>;
}

export function Avatar({ name, size = 'md', className }: { name: string; size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'; className?: string }) {
  const s = { xs: 'h-6 w-6 text-[10px]', sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-14 w-14 text-lg', xl: 'h-20 w-20 text-2xl' }[size];
  return (
    <div className={cn('flex shrink-0 items-center justify-center rounded-full font-semibold', toneFor(name), s, className)} aria-hidden>
      {initials(name)}
    </div>
  );
}

export function Stars({ value, size = 'sm' }: { value: number; size?: 'sm' | 'md' }) {
  const px = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={cn(px, i <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'fill-line text-line')} aria-hidden />
      ))}
    </span>
  );
}

export function StarInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div className="flex gap-1" role="radiogroup" aria-label="Rating" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((i) => (
        <motion.button
          key={i}
          type="button"
          role="radio"
          aria-checked={value === i}
          aria-label={`${i} star${i > 1 ? 's' : ''}`}
          onClick={() => onChange(i)}
          onMouseEnter={() => setHover(i)}
          whileTap={{ scale: 0.85 }}
          className="rounded p-0.5"
        >
          <Star className={cn('h-7 w-7 transition-colors duration-100', i <= shown ? 'fill-amber-400 text-amber-400' : 'fill-transparent text-line-strong')} strokeWidth={1.5} />
        </motion.button>
      ))}
    </div>
  );
}

/* ---------------------------- Overlay helpers ------------------------------ */
function useOverlay(open: boolean, onClose: () => void, panelRef: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    const t = setTimeout(() => {
      panelRef.current?.querySelector<HTMLElement>('[data-autofocus], input, textarea, select, button:not([data-close])')?.focus();
    }, 50);
    return () => {
      clearTimeout(t);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      previouslyFocused?.focus?.();
    };
  }, [open, onClose, panelRef]);
}

/* ---------------------------------- Modal --------------------------------- */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md';
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useOverlay(open, onClose, panelRef);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4">
          <motion.div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 4 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className={cn('relative w-full overflow-hidden rounded-t-xl border border-line bg-panel shadow-pop sm:rounded-xl', size === 'sm' ? 'max-w-md' : 'max-w-lg')}
          >
            <div className="flex items-start justify-between gap-4 px-5 pt-5">
              <div>
                <h2 id={titleId} className="text-[15px] font-semibold text-fg">
                  {title}
                </h2>
                {description && <p className="mt-1 text-[13px] text-muted">{description}</p>}
              </div>
              <IconButton data-close label="Close" onClick={onClose} className="-mr-1.5 -mt-1">
                <X className="h-4 w-4" />
              </IconButton>
            </div>
            <div className="max-h-[65vh] overflow-y-auto px-5 py-4">{children}</div>
            {footer && <div className="flex justify-end gap-2 border-t border-line bg-subtle/50 px-5 py-3">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/* --------------------------------- Drawer --------------------------------- */
export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  width = 'md',
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  width?: 'md' | 'lg';
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useOverlay(open, onClose, panelRef);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[65]">
          <motion.div className="absolute inset-0 bg-black/30" onClick={onClose} aria-hidden initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} />
          <motion.aside
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 420, damping: 40 }}
            className={cn('absolute inset-y-0 right-0 flex w-full flex-col border-l border-line bg-panel shadow-pop', width === 'lg' ? 'sm:max-w-2xl' : 'sm:max-w-lg')}
          >
            <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
              <div className="min-w-0">
                <h2 id={titleId} className="truncate text-[15px] font-semibold text-fg">
                  {title}
                </h2>
                {subtitle && <div className="mt-0.5 text-[13px] text-muted">{subtitle}</div>}
              </div>
              <IconButton data-close label="Close panel" onClick={onClose} className="-mr-1.5">
                <X className="h-4 w-4" />
              </IconButton>
            </header>
            <div className="flex-1 overflow-y-auto">{children}</div>
            {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-line bg-subtle/50 px-5 py-3">{footer}</footer>}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

/* ------------------------------ Dropdown menu ------------------------------ */
export function Dropdown({ trigger, children, align = 'right', width = 'w-56', side = 'bottom' }: { trigger: (open: boolean) => ReactNode; children: (close: () => void) => ReactNode; align?: 'left' | 'right'; width?: string; side?: 'top' | 'bottom' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <div onClick={() => setOpen((o) => !o)}>{trigger(open)}</div>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, scale: 0.96, y: side === 'top' ? 4 : -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: side === 'top' ? 2 : -2 }}
            transition={{ duration: 0.12 }}
            className={cn('absolute z-50 overflow-hidden rounded-lg border border-line bg-panel p-1 shadow-pop', side === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5', width, align === 'right' ? 'right-0 origin-top-right' : 'left-0 origin-top-left')}
          >
            {children(() => setOpen(false))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function MenuItem({ icon, children, onClick, danger, shortcut }: { icon?: ReactNode; children: ReactNode; onClick?: () => void; danger?: boolean; shortcut?: string }) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={cn('flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-[13px] transition-colors', danger ? 'text-danger-text hover:bg-danger-soft' : 'text-fg-2 hover:bg-subtle hover:text-fg')}
    >
      {icon && <span className="text-muted">{icon}</span>}
      <span className="flex-1">{children}</span>
      {shortcut && <span className="kbd">{shortcut}</span>}
    </button>
  );
}
