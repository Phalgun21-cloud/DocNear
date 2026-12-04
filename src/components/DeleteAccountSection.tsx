import { useState } from 'react';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { Alert, Button, InputField, Modal } from './ui';

async function errorMessage(err: unknown): Promise<string> {
  if (err instanceof FunctionsHttpError) {
    try {
      const body = await err.context.json();
      if (body?.error) return String(body.error);
    } catch {
      /* ignore */
    }
  }
  return 'Could not delete your account. Please try again.';
}

/** "Danger zone" for Settings: permanently deletes the signed-in account. */
export function DeleteAccountSection() {
  const { user, signOut } = useAuth();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    if (loading) return;
    setOpen(false);
    setConfirmText('');
    setError(null);
  };

  const remove = async () => {
    setLoading(true);
    setError(null);
    const { error: err } = await supabase.functions.invoke('delete-account', { body: {} });
    setLoading(false);
    if (err) {
      setError(await errorMessage(err));
      return;
    }
    setOpen(false);
    await signOut();
    toast.success('Your account has been deleted.');
  };

  return (
    <section className="rounded-lg border border-danger/30 bg-panel shadow-xs">
      <div className="grid grid-cols-1 gap-6 p-5 md:grid-cols-[220px_1fr]">
        <div>
          <h2 className="text-sm font-semibold text-danger-text">Delete account</h2>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">Permanently remove your account and data.</p>
        </div>
        <div className="min-w-0 space-y-3">
          <p className="text-[13.5px] text-fg-2">
            This deletes your profile, {user?.userType === 'doctor' ? 'practice listing, working hours, appointments and reviews' : 'appointments and reviews'}. It can’t be undone. Cancel any pending or confirmed appointments first.
          </p>
          <Button variant="danger" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => setOpen(true)}>
            Delete my account
          </Button>
        </div>
      </div>

      <Modal
        open={open}
        onClose={close}
        size="sm"
        title="Delete your account?"
        description="This permanently deletes your account and all associated data."
        footer={
          <>
            <Button variant="secondary" onClick={close} disabled={loading}>
              Keep account
            </Button>
            <Button variant="danger" onClick={remove} loading={loading} disabled={confirmText !== 'DELETE'}>
              Delete permanently
            </Button>
          </>
        }
      >
        {error && (
          <div className="mb-3">
            <Alert>{error}</Alert>
          </div>
        )}
        <InputField label="Type DELETE to confirm" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} autoComplete="off" placeholder="DELETE" />
      </Modal>
    </section>
  );
}
