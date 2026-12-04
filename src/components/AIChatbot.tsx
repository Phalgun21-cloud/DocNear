import { useEffect, useRef, useState, type FormEvent } from 'react';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUp, RotateCcw, Sparkles, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { cn } from '../lib/styles';
import { useUI } from '../contexts/UIContext';
import { IconButton } from './ui';

type Message = { role: 'user' | 'assistant'; content: string };

const GREETING: Message = {
  role: 'assistant',
  content: "Hi, I'm the DocNear assistant. I can share general health information, help you choose the right kind of doctor, or explain how booking works.",
};

const SUGGESTIONS = ['Which specialist should I see for back pain?', 'How does booking work?', 'What is the visit code for?'];

async function extractError(error: unknown): Promise<string> {
  if (error instanceof FunctionsHttpError) {
    try {
      const body = await error.context.json();
      if (body?.error) return String(body.error);
    } catch {
      /* ignore */
    }
  }
  return 'The assistant is unavailable right now. Please try again later.';
}

/** Right-hand assistant panel (⌘J). */
export function AIChatbot() {
  const { assistantOpen: open, setAssistantOpen: setOpen } = useUI();
  const [messages, setMessages] = useState<Message[]>([GREETING]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending, open]);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 200);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, setOpen]);

  const send = async (text: string) => {
    const content = text.trim();
    if (!content || sending) return;
    if (content.length > 2000) {
      setMessages((m) => [...m, { role: 'assistant', content: 'Please keep messages under 2000 characters.' }]);
      return;
    }
    const next = [...messages, { role: 'user' as const, content }];
    setMessages(next);
    setInput('');
    setSending(true);
    try {
      const history = next.filter((m) => m !== GREETING).slice(-20);
      const { data, error } = await supabase.functions.invoke<{ reply?: string; error?: string }>('ai-chat', { body: { messages: history } });
      if (error) throw error;
      const reply = data?.reply?.trim() || data?.error || 'Sorry, I could not answer that.';
      setMessages((m) => [...m, { role: 'assistant', content: reply }]);
    } catch (err) {
      const msg = await extractError(err);
      setMessages((m) => [...m, { role: 'assistant', content: msg }]);
    } finally {
      setSending(false);
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void send(input);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.section
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', stiffness: 420, damping: 40 }}
          className="fixed inset-y-0 right-0 z-[60] flex w-full flex-col border-l border-line bg-panel shadow-pop sm:w-[400px]"
          aria-label="Health assistant"
        >
          <header className="flex h-14 items-center justify-between border-b border-line px-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-accent-soft text-accent-text">
                <Sparkles className="h-4 w-4" />
              </span>
              <div className="leading-tight">
                <h2 className="text-[13.5px] font-semibold text-fg">Health assistant</h2>
                <p className="text-[11px] text-muted">General information, not a diagnosis</p>
              </div>
            </div>
            <div className="flex items-center gap-0.5">
              <IconButton label="New conversation" onClick={() => setMessages([GREETING])}>
                <RotateCcw className="h-4 w-4" />
              </IconButton>
              <IconButton label="Close assistant" onClick={() => setOpen(false)}>
                <X className="h-4 w-4" />
              </IconButton>
            </div>
          </header>

          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5" aria-live="polite">
            {messages.map((m, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className={cn('flex gap-2.5', m.role === 'user' && 'justify-end')}>
                {m.role === 'assistant' && (
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-text">
                    <Sparkles className="h-3 w-3" />
                  </span>
                )}
                <div className={cn('max-w-[85%] whitespace-pre-wrap break-words rounded-lg px-3 py-2 text-[13.5px] leading-relaxed', m.role === 'user' ? 'bg-accent text-accent-fg' : 'bg-subtle text-fg')}>
                  {m.content}
                </div>
              </motion.div>
            ))}

            {messages.length === 1 && !sending && (
              <div className="space-y-1.5 pl-8">
                <p className="text-xs font-medium text-muted">Try asking</p>
                {SUGGESTIONS.map((s) => (
                  <button key={s} onClick={() => void send(s)} className="block w-full rounded-md border border-line px-3 py-2 text-left text-[13px] text-fg-2 transition-colors hover:border-accent/40 hover:bg-accent-soft hover:text-accent-text">
                    {s}
                  </button>
                ))}
              </div>
            )}

            {sending && (
              <div className="flex gap-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent-soft text-accent-text">
                  <Sparkles className="h-3 w-3" />
                </span>
                <div className="flex items-center gap-1 rounded-lg bg-subtle px-3 py-3" aria-label="Assistant is typing">
                  {[0, 1, 2].map((d) => (
                    <motion.span key={d} className="h-1.5 w-1.5 rounded-full bg-muted" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity, delay: d * 0.15 }} />
                  ))}
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form onSubmit={onSubmit} className="border-t border-line p-3">
            <div className="flex items-end gap-2 rounded-lg border border-line bg-canvas p-1.5 transition focus-within:border-accent focus-within:shadow-focus">
              <label htmlFor="chat-input" className="sr-only">
                Message
              </label>
              <textarea
                id="chat-input"
                ref={inputRef}
                rows={1}
                value={input}
                maxLength={2000}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void send(input);
                  }
                }}
                placeholder="Ask a health question…"
                className="max-h-28 min-h-[36px] flex-1 resize-none bg-transparent px-2 py-1.5 text-[13.5px] text-fg outline-none placeholder:text-faint"
              />
              <button type="submit" disabled={!input.trim() || sending} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-accent text-accent-fg transition disabled:opacity-40" aria-label="Send message">
                <ArrowUp className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-center text-[11px] text-faint">In an emergency, call your local emergency number.</p>
          </form>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
