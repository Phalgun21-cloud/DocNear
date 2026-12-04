import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, KeyRound, Phone, RotateCcw, Star, XCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../contexts/ToastContext';
import { formatDate, formatTime, isPastInTimeZone } from '../../lib/dates';
import { friendlyError } from '../../lib/errors';
import { formatCurrency } from '../../lib/format';
import { mapsUrl } from '../../lib/geo';
import type { PatientAppointment } from '../../types';
import { Alert, Avatar, Button, ButtonLink, Drawer, Modal, StarInput, StatusBadge, TextareaField } from '../ui';
import { OtpDigits } from '../fx';

export function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[120px_1fr] gap-3 py-2.5 text-[13px]">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 text-fg">{children}</dd>
    </div>
  );
}

export function PatientAppointmentDrawer({ appointment, onClose, onChanged }: { appointment: PatientAppointment | null; onClose: () => void; onChanged: () => void }) {
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const a = appointment;
  const doctorName = a?.doctors?.profiles?.full_name ?? 'Doctor';
  const isUpcoming = a ? a.status === 'pending' || a.status === 'confirmed' : false;
  const passed = a && isUpcoming ? isPastInTimeZone(a.appointment_date, a.appointment_time, a.doctors?.timezone ?? 'UTC') : false;
  const where = a ? [a.doctors?.address, a.doctors?.city].filter(Boolean).join(', ') : '';
  const map = a ? mapsUrl({ lat: a.doctors?.latitude, lng: a.doctors?.longitude, address: where }) : null;

  return (
    <>
      <Drawer
        open={Boolean(a)}
        onClose={onClose}
        title={`Appointment with Dr. ${doctorName}`}
        subtitle={a ? `${formatDate(a.appointment_date)} · ${formatTime(a.appointment_time)}` : undefined}
        footer={
          a && (
            <>
              <ButtonLink to={`/doctors/${a.doctor_id}`} variant="ghost" size="sm" icon={<ExternalLink className="h-3.5 w-3.5" />}>
                Doctor profile
              </ButtonLink>
              {isUpcoming && (
                <Button variant="secondary" size="sm" onClick={() => setCancelOpen(true)} icon={<XCircle className="h-3.5 w-3.5" />}>
                  Cancel appointment
                </Button>
              )}
              {a.status === 'completed' && !a.reviews && (
                <Button size="sm" onClick={() => setReviewOpen(true)} icon={<Star className="h-3.5 w-3.5" />}>
                  Leave a review
                </Button>
              )}
              {(a.status === 'cancelled' || a.status === 'rejected') && (
                <ButtonLink to={`/doctors/${a.doctor_id}`} size="sm" icon={<RotateCcw className="h-3.5 w-3.5" />}>
                  Book again
                </ButtonLink>
              )}
            </>
          )
        }
      >
        {a && (
          <div className="space-y-5 p-5">
            <div className="flex items-center gap-3">
              <Avatar name={doctorName} size="lg" />
              <div className="min-w-0">
                <Link to={`/doctors/${a.doctor_id}`} className="block truncate text-[15px] font-semibold text-fg hover:text-accent-text">
                  Dr. {doctorName}
                </Link>
                <p className="text-[13px] text-muted">{a.doctors?.specializations?.name}</p>
                <div className="mt-1.5">
                  <StatusBadge status={a.status} />
                </div>
              </div>
            </div>

            {a.status === 'pending' && !passed && <Alert tone="warning">Waiting for the doctor to confirm. You&apos;ll get a notification as soon as they do.</Alert>}
            {passed && <Alert tone="info">This appointment time has passed.</Alert>}

            {a.status === 'confirmed' && a.appointment_otps?.otp && (
              <div className="rounded-lg border border-accent/25 bg-accent-soft/50 p-4">
                <p className="flex items-center gap-1.5 text-[13px] font-medium text-accent-text">
                  <KeyRound className="h-4 w-4" /> Visit code
                </p>
                <div className="mt-2.5">
                  <OtpDigits code={a.appointment_otps.otp} />
                </div>
                <p className="mt-2.5 text-xs text-muted">Share this code with the doctor at your visit. It confirms the appointment took place.</p>
              </div>
            )}

            <dl className="divide-y divide-line rounded-lg border border-line px-4">
              <DetailRow label="Date">{formatDate(a.appointment_date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</DetailRow>
              <DetailRow label="Time">{formatTime(a.appointment_time)}</DetailRow>
              {where && (
                <DetailRow label="Location">
                  {where}
                  {map && (
                    <a href={map} target="_blank" rel="noopener noreferrer" className="ml-2 text-accent-text hover:underline">
                      Map
                    </a>
                  )}
                </DetailRow>
              )}
              {a.status === 'confirmed' && a.doctors?.profiles?.phone && (
                <DetailRow label="Clinic phone">
                  <a href={`tel:${a.doctors.profiles.phone}`} className="inline-flex items-center gap-1.5 text-accent-text hover:underline">
                    <Phone className="h-3.5 w-3.5" /> {a.doctors.profiles.phone}
                  </a>
                </DetailRow>
              )}
              <DetailRow label="Fee">{a.doctors ? formatCurrency(a.doctors.consultation_fee) : '—'}</DetailRow>
              <DetailRow label="Reason">{a.symptoms || <span className="text-muted">Not provided</span>}</DetailRow>
              <DetailRow label="Requested">{new Date(a.created_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</DetailRow>
            </dl>

            {a.status === 'completed' && a.doctor_notes && (
              <section>
                <h3 className="mb-1.5 text-[13px] font-semibold text-fg">Doctor&apos;s notes</h3>
                <p className="rounded-lg bg-subtle px-4 py-3 text-[13px] leading-relaxed text-fg-2">{a.doctor_notes}</p>
              </section>
            )}
            {a.status === 'completed' && a.reviews && (
              <p className="flex items-center gap-1.5 text-[13px] text-muted">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> You rated this visit {a.reviews.rating}/5.
              </p>
            )}
            {a.status === 'cancelled' && (
              <Alert tone="info">
                Cancelled by {a.cancelled_by === 'doctor' ? 'the doctor' : 'you'}
                {a.cancel_reason ? `: “${a.cancel_reason}”` : '.'}
              </Alert>
            )}
            {a.status === 'rejected' && <Alert tone="info">The doctor couldn&apos;t take this time. Try booking another slot.</Alert>}
          </div>
        )}
      </Drawer>

      <CancelModal
        open={cancelOpen}
        appointment={a}
        onClose={() => setCancelOpen(false)}
        onDone={() => {
          setCancelOpen(false);
          onChanged();
          onClose();
        }}
      />
      <ReviewModal
        open={reviewOpen}
        appointment={a}
        onClose={() => setReviewOpen(false)}
        onDone={() => {
          setReviewOpen(false);
          onChanged();
          onClose();
        }}
      />
    </>
  );
}

function CancelModal({ open, appointment, onClose, onDone }: { open: boolean; appointment: PatientAppointment | null; onClose: () => void; onDone: () => void }) {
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
    setLoading(true);
    setError(null);
    const { error: err } = await supabase.rpc('cancel_appointment', { p_appointment_id: appointment.id, p_reason: reason.trim() || null });
    setLoading(false);
    if (err) setError(friendlyError(err));
    else {
      toast.success('Appointment cancelled.');
      onDone();
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !loading && onClose()}
      size="sm"
      title="Cancel appointment?"
      description={appointment ? `Dr. ${appointment.doctors?.profiles?.full_name} · ${formatDate(appointment.appointment_date)} at ${formatTime(appointment.appointment_time)}` : undefined}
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
      <p className="mb-3 text-[13px] text-muted">The time slot will be released for other patients.</p>
      <TextareaField label="Reason (optional)" value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} placeholder="Let the doctor know why" />
    </Modal>
  );
}

function ReviewModal({ open, appointment, onClose, onDone }: { open: boolean; appointment: PatientAppointment | null; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setRating(0);
      setComment('');
      setError(null);
    }
  }, [open]);

  const submit = async () => {
    if (!appointment) return;
    if (rating < 1) {
      setError('Please choose a rating.');
      return;
    }
    setLoading(true);
    setError(null);
    const { error: err } = await supabase.rpc('submit_review', { p_appointment_id: appointment.id, p_rating: rating, p_comment: comment.trim() || null });
    setLoading(false);
    if (err) setError(friendlyError(err));
    else {
      toast.success('Thanks for your review!');
      onDone();
    }
  };

  const labels = ['Select a rating', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

  return (
    <Modal
      open={open}
      onClose={() => !loading && onClose()}
      title={`Review Dr. ${appointment?.doctors?.profiles?.full_name ?? ''}`}
      description="Your first name is shown with your review."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Not now
          </Button>
          <Button onClick={submit} loading={loading}>
            Submit review
          </Button>
        </>
      }
    >
      {error && (
        <div className="mb-3">
          <Alert>{error}</Alert>
        </div>
      )}
      <div className="flex items-center gap-3">
        <StarInput value={rating} onChange={setRating} />
        <span className="text-[13px] font-medium text-muted">{labels[rating]}</span>
      </div>
      <TextareaField className="mt-4" label="Comments (optional)" value={comment} maxLength={1000} onChange={(e) => setComment(e.target.value)} placeholder="What went well? What could be better?" />
    </Modal>
  );
}
