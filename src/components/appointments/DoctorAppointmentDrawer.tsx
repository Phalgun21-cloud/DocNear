import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, CheckCircle2, Mail, Phone, X, XCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../contexts/ToastContext';
import { formatDate, formatTime, isPastInTimeZone } from '../../lib/dates';
import { patientMeta } from '../../lib/appointments';
import { friendlyError } from '../../lib/errors';
import { cn } from '../../lib/styles';
import type { DoctorAppointment } from '../../types';
import { Alert, Avatar, Button, Drawer, Modal, StatusBadge, TextareaField } from '../ui';
import { DetailRow } from './PatientAppointmentDrawer';

export function DoctorAppointmentDrawer({
  appointment,
  today,
  tz,
  busy,
  onRespond,
  onClose,
  onChanged,
}: {
  appointment: DoctorAppointment | null;
  today: string;
  tz: string;
  busy: boolean;
  onRespond: (id: string, accept: boolean) => Promise<boolean>;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [completeOpen, setCompleteOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const a = appointment;
  const name = a?.patients?.profiles?.full_name ?? 'Patient';
  const passed = a ? isPastInTimeZone(a.appointment_date, a.appointment_time, tz) : false;
  const canComplete = a ? a.status === 'confirmed' && a.appointment_date <= today : false;

  return (
    <>
      <Drawer
        open={Boolean(a)}
        onClose={onClose}
        title={name}
        subtitle={a ? `${formatDate(a.appointment_date)} · ${formatTime(a.appointment_time)}` : undefined}
        footer={
          a && (
            <>
              {a.status === 'pending' && (
                <>
                  <Button variant="secondary" size="sm" disabled={busy} onClick={async () => (await onRespond(a.id, false)) && onClose()} icon={<X className="h-3.5 w-3.5" />}>
                    Decline
                  </Button>
                  {!passed && (
                    <Button size="sm" loading={busy} onClick={async () => (await onRespond(a.id, true)) && onClose()} icon={<Check className="h-3.5 w-3.5" />}>
                      Accept
                    </Button>
                  )}
                </>
              )}
              {a.status === 'confirmed' && (
                <>
                  <Button variant="secondary" size="sm" onClick={() => setCancelOpen(true)} icon={<XCircle className="h-3.5 w-3.5" />}>
                    Cancel
                  </Button>
                  <Button size="sm" disabled={!canComplete} title={canComplete ? undefined : 'Available on the day of the visit'} onClick={() => setCompleteOpen(true)} icon={<CheckCircle2 className="h-3.5 w-3.5" />}>
                    Complete visit
                  </Button>
                </>
              )}
            </>
          )
        }
      >
        {a && (
          <div className="space-y-5 p-5">
            <div className="flex items-center gap-3">
              <Avatar name={name} size="lg" />
              <div className="min-w-0">
                <p className="truncate text-[15px] font-semibold text-fg">{name}</p>
                <p className="text-[13px] text-muted">{patientMeta(a, today) || 'Patient'}</p>
                <div className="mt-1.5">
                  <StatusBadge status={a.status} />
                </div>
              </div>
            </div>

            {a.status === 'pending' && passed && <Alert tone="warning">The requested time has passed. Decline the request to clear it.</Alert>}
            {a.status === 'confirmed' && !canComplete && <Alert tone="info">You can complete this visit on the day of the appointment, using the patient&apos;s visit code.</Alert>}

            <dl className="divide-y divide-line rounded-lg border border-line px-4">
              <DetailRow label="Date">{formatDate(a.appointment_date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</DetailRow>
              <DetailRow label="Time">{formatTime(a.appointment_time)}</DetailRow>
              <DetailRow label="Reason">{a.symptoms || <span className="text-muted">Not provided</span>}</DetailRow>
              {a.patients?.profiles?.phone && (
                <DetailRow label="Phone">
                  <a href={`tel:${a.patients.profiles.phone}`} className="inline-flex items-center gap-1.5 text-accent-text hover:underline">
                    <Phone className="h-3.5 w-3.5" /> {a.patients.profiles.phone}
                  </a>
                </DetailRow>
              )}
              {a.patients?.profiles?.email && (
                <DetailRow label="Email">
                  <a href={`mailto:${a.patients.profiles.email}`} className="inline-flex items-center gap-1.5 break-all text-accent-text hover:underline">
                    <Mail className="h-3.5 w-3.5 shrink-0" /> {a.patients.profiles.email}
                  </a>
                </DetailRow>
              )}
              <DetailRow label="Requested">{new Date(a.created_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</DetailRow>
            </dl>

            {a.status === 'completed' && a.doctor_notes && (
              <section>
                <h3 className="mb-1.5 text-[13px] font-semibold text-fg">Your notes</h3>
                <p className="rounded-lg bg-subtle px-4 py-3 text-[13px] leading-relaxed text-fg-2">{a.doctor_notes}</p>
              </section>
            )}
            {a.status === 'cancelled' && (
              <Alert tone="info">
                Cancelled by {a.cancelled_by === 'doctor' ? 'you' : 'the patient'}
                {a.cancel_reason ? `: “${a.cancel_reason}”` : '.'}
              </Alert>
            )}
          </div>
        )}
      </Drawer>

      <CompleteModal
        open={completeOpen}
        appointment={a}
        onClose={() => setCompleteOpen(false)}
        onDone={() => {
          setCompleteOpen(false);
          onChanged();
          onClose();
        }}
      />
      <DoctorCancelModal
        open={cancelOpen}
        appointment={a}
        onClose={() => setCancelOpen(false)}
        onDone={() => {
          setCancelOpen(false);
          onChanged();
          onClose();
        }}
      />
    </>
  );
}

function CodeInput({ value, onChange, invalid }: { value: string; onChange: (v: string) => void; invalid: boolean }) {
  const digits = value.padEnd(6, ' ').split('').slice(0, 6);
  return (
    <motion.label animate={invalid ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }} transition={{ duration: 0.35 }} className="relative block cursor-text">
      <input
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
        className="peer absolute inset-0 h-full w-full opacity-0"
        aria-label="Visit code"
        data-autofocus
      />
      <span className="flex justify-center gap-1.5" aria-hidden>
        {digits.map((d, i) => {
          const filled = d.trim() !== '';
          const active = i === Math.min(value.length, 5);
          return (
            <span
              key={i}
              className={cn(
                'flex h-12 w-10 items-center justify-center rounded-md border bg-panel font-mono text-xl font-semibold tabular-nums transition-colors',
                i === 2 && 'mr-2',
                invalid ? 'border-danger' : filled ? 'border-line-strong text-fg' : 'border-line',
                active && !invalid && 'peer-focus:border-accent peer-focus:shadow-focus',
              )}
            >
              <AnimatePresence mode="popLayout">
                {filled && (
                  <motion.span key={d + i} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }}>
                    {d}
                  </motion.span>
                )}
              </AnimatePresence>
            </span>
          );
        })}
      </span>
    </motion.label>
  );
}

function CompleteModal({ open, appointment, onClose, onDone }: { open: boolean; appointment: DoctorAppointment | null; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [otp, setOtp] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState(0);

  useEffect(() => {
    if (open) {
      setOtp('');
      setNotes('');
      setError(null);
    }
  }, [open]);

  const fail = (msg: string) => {
    setError(msg);
    setShake((n) => n + 1);
  };

  const submit = async () => {
    if (!appointment) return;
    if (!/^\d{6}$/.test(otp)) {
      fail('Enter the 6-digit code from the patient.');
      return;
    }
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase.rpc('complete_appointment', { p_appointment_id: appointment.id, p_otp: otp, p_notes: notes.trim() || null });
    setLoading(false);
    if (err) {
      fail(friendlyError(err));
      return;
    }
    const result = data as { ok: boolean; attempts_left?: number } | null;
    if (!result?.ok) {
      fail(result?.attempts_left ? `Incorrect code. ${result.attempts_left} attempt${result.attempts_left === 1 ? '' : 's'} left.` : 'Incorrect code. No attempts left for this appointment.');
      return;
    }
    toast.success('Visit marked as completed.');
    onDone();
  };

  return (
    <Modal
      open={open}
      onClose={() => !loading && onClose()}
      title="Complete visit"
      description={`Ask ${appointment?.patients?.profiles?.full_name ?? 'the patient'} for the 6-digit visit code shown in their app.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={submit} loading={loading}>
            Verify and complete
          </Button>
        </>
      }
    >
      <div key={shake} className="py-2">
        <CodeInput
          value={otp}
          onChange={(v) => {
            setOtp(v);
            if (error) setError(null);
          }}
          invalid={Boolean(error) && shake > 0}
        />
      </div>
      {error && (
        <p role="alert" className="mt-2 text-center text-[13px] text-danger-text">
          {error}
        </p>
      )}
      <TextareaField className="mt-4" label="Visit notes for the patient (optional)" value={notes} maxLength={2000} onChange={(e) => setNotes(e.target.value)} placeholder="Summary, advice, follow-up…" />
    </Modal>
  );
}

function DoctorCancelModal({ open, appointment, onClose, onDone }: { open: boolean; appointment: DoctorAppointment | null; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setReason('');
      setError(null);
    }
  }, [open]);

  const submit = async () => {
    if (!appointment) return;
    if (!reason.trim()) {
      setError('Please give the patient a short reason.');
      return;
    }
    setLoading(true);
    setError(null);
    const { error: err } = await supabase.rpc('cancel_appointment', { p_appointment_id: appointment.id, p_reason: reason.trim() });
    setLoading(false);
    if (err) setError(friendlyError(err));
    else {
      toast.success('Appointment cancelled. The patient has been notified.');
      onDone();
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !loading && onClose()}
      size="sm"
      title="Cancel appointment"
      description="The patient will see your reason."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Keep appointment
          </Button>
          <Button variant="danger" onClick={submit} loading={loading}>
            Cancel appointment
          </Button>
        </>
      }
    >
      {error && (
        <div className="mb-3">
          <Alert>{error}</Alert>
        </div>
      )}
      <TextareaField label="Reason" required value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Emergency at the hospital, please rebook" />
    </Modal>
  );
}
