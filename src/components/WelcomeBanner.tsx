import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Sparkles, X } from 'lucide-react';
import { IconButton } from './ui';

function readDismissed(key: string): boolean {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

/** First-run guidance card, dismissible per user (remembered in this browser). */
export function WelcomeBanner({ storageKey, title, description, steps, show = true }: { storageKey: string; title: string; description: string; steps: ReactNode; show?: boolean }) {
  const [dismissed, setDismissed] = useState(() => readDismissed(storageKey));
  const dismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(storageKey, '1');
    } catch {
      /* ignore */
    }
  };

  return (
    <AnimatePresence initial={false}>
      {show && !dismissed && (
        <motion.section
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="overflow-hidden"
          aria-label="Getting started"
        >
          <div className="relative rounded-lg border border-accent/25 bg-accent-soft/60 p-5">
            <IconButton label="Dismiss" onClick={dismiss} className="absolute right-2 top-2">
              <X className="h-4 w-4" />
            </IconButton>
            <div className="flex items-start gap-3 pr-8">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-accent text-accent-fg">
                <Sparkles className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <h2 className="text-[14px] font-semibold text-fg">{title}</h2>
                <p className="mt-0.5 text-[13px] text-muted">{description}</p>
                <div className="mt-4">{steps}</div>
              </div>
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
