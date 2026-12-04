import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { CalendarCheck, CalendarX2, Info } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { browserTimeZone, dayOfWeek, formatDate, formatTime, nextDates, todayInTimeZone } from '../../lib/dates';
import { friendlyError } from '../../lib/errors';
import { formatCurrency } from '../../lib/format';
import { cn } from '../../lib/styles';
import type { DirectoryDoctor, Schedule, Slot } from '../../types';
import { Alert, Avatar, Button, Modal } from '../ui';

const BOOKING_DAYS = 14;

/** Date strip + slot grid + request flow. Used on the doctor page and in the slide-over. */
export function BookingPanel({ doctor, schedules, onBooked }: { doctor: DirectoryDoctor; schedules: Schedule[]; onBooked?: () => void }) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [date, setDate] = useState<string | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [time, setTime] = useState<string | null>(null);
  const [symptoms, setSymptoms] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [booking, setBooking] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  const workingDays = useMemo(() => new Set(schedules.map((s) => s.day_of_week)), [schedules]);
  const dates = useMemo(() => nextDates(todayInTimeZone(doctor.timezone), BOOKING_DAYS), [doctor.timezone]);

  useEffect(() => {
    if (!date && workingDays.size) {
      const first = dates.find((d) => workingDays.has(dayOfWeek(d)));
      if (first) setDate(first);
    }
  }, [dates, workingDays, date]);

  const loadSlots = useCallback(async () => {
    if (!date) return;
    setSlotsLoading(true);
    const { data, error } = await supabase.rpc('get_available_slots', { p_doctor_id: doctor.id, p_date: date });
    setSlotsLoading(false);
    if (error) {
      toast.error('Could not load time slots.');
      setSlots([]);
      return;
    }
    setSlots((data ?? []) as Slot[]);
  }, [date, doctor.id, toast]);

  useEffect(() => {
    setTime(null);
    void loadSlots();
  }, [loadSlots]);

  const available = slots.filter((s) => s.is_available).length;
  const location = [doctor.address, doctor.city].filter(Boolean).join(', ');

  const startBooking = () => {
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(`/doctors/${doctor.id}`)}`);
      return;
    }
    setBookingError(null);
    setConfirmOpen(true);
  };

  const book = async () => {
    if (!date || !time) return;
    setBooking(true);
    setBookingError(null);
    const { error } = await supabase.rpc('book_appointment', { p_doctor_id: doctor.id, p_date: date, p_time: time, p_symptoms: symptoms.trim() || null });
    setBooking(false);
    if (error) {
      setBookingError(friendlyError(error, 'Could not book this appointment.'));
      void loadSlots();
      return;
    }
    setConfirmOpen(false);
    toast.success('Appointment requested. You’ll be notified when the doctor confirms.');
    onBooked?.();
    navigate('/patient/appointments');
  };

  if (!doctor.is_available) {
    return <Alert tone="warning">Dr. {doctor.full_name.split(' ')[0]} isn&apos;t accepting new appointments right now.</Alert>;
  }
  if (schedules.length === 0) {
    return <Alert tone="info">This doctor hasn&apos;t published working hours yet.</Alert>;
  }

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="text-[13px] font-medium text-fg">Date</p>
          <p className="text-xs text-muted">Next {BOOKING_DAYS} days</p>
        </div>
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 no-scrollbar" role="listbox" aria-label="Appointment date">
          {dates.map((d) => {
            const works = workingDays.has(dayOfWeek(d));
            const selected = d === date;
            return (
              <button
                key={d}
                role="option"
                aria-selected={selected}
                disabled={!works}
                onClick={() => setDate(d)}
                className={cn(
                  'relative flex w-[52px] shrink-0 flex-col items-center rounded-md border py-2 transition-colors',
                  selected ? 'border-accent text-accent-fg' : works ? 'border-line bg-panel text-fg hover:border-line-strong' : 'cursor-not-allowed border-transparent bg-subtle/60 text-faint',
                )}
              >
                {selected && <motion.span layoutId={`date-${doctor.id}`} className="absolute inset-0 rounded-md bg-accent" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />}
                <span className={cn('relative text-[10.5px] font-medium uppercase', selected ? 'text-accent-fg/80' : 'text-muted')}>
                  {formatDate(d, { weekday: 'short', month: undefined, day: undefined, year: undefined })}
                </span>
                <span className="relative text-base font-semibold tabular-nums">{Number(d.slice(8, 10))}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="text-[13px] font-medium text-fg">Time</p>
          {!slotsLoading && date && <p className="text-xs text-muted">{available} available</p>}
        </div>
        <div className="min-h-[96px]">
          {slotsLoading ? (
            <div className="grid grid-cols-4 gap-1.5">
              {Array.from({ length: 8 }, (_, i) => (
                <div key={i} className="skeleton h-8" />
              ))}
            </div>
          ) : available === 0 ? (
            <div className="flex items-center gap-2 rounded-md border border-dashed border-line px-3 py-6 text-[13px] text-muted">
              <CalendarX2 className="h-4 w-4" /> {slots.length === 0 ? 'No working hours on this day.' : 'Fully booked. Try another date.'}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
              {slots.map((s) => {
                const selected = time === s.slot_time;
                return (
                  <button
                    key={s.slot_time}
                    disabled={!s.is_available}
                    onClick={() => setTime(s.slot_time)}
                    aria-pressed={selected}
                    className={cn(
                      'relative h-8 rounded-md border text-[12.5px] font-medium tabular-nums transition-colors',
                      selected ? 'border-accent text-accent-fg' : s.is_available ? 'border-line bg-panel text-fg hover:border-accent/50 hover:bg-accent-soft hover:text-accent-text' : 'cursor-not-allowed border-transparent bg-subtle/60 text-faint line-through',
                    )}
                  >
                    {selected && <motion.span layoutId={`slot-${doctor.id}`} className="absolute inset-0 rounded-md bg-accent" transition={{ type: 'spring', stiffness: 600, damping: 40 }} />}
                    <span className="relative">{formatTime(s.slot_time)}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
        {doctor.timezone !== browserTimeZone() && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
            <Info className="h-3 w-3" /> Times are in the clinic&apos;s timezone ({doctor.timezone.replace(/_/g, ' ')}).
          </p>
        )}
      </div>

      <div>
        <label htmlFor={`symptoms-${doctor.id}`} className="label">
          Reason for visit <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea
          id={`symptoms-${doctor.id}`}
          value={symptoms}
          maxLength={1000}
          rows={2}
          onChange={(e) => setSymptoms(e.target.value)}
          placeholder="Briefly describe your symptoms"
          className="input resize-none"
        />
      </div>

      <AnimatePresence>
        {date && time && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="flex items-center justify-between rounded-md bg-subtle px-3 py-2.5 text-[13px]">
              <span className="text-muted">{formatDate(date)}</span>
              <span className="font-semibold tabular-nums text-fg">{formatTime(time)}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {user?.userType === 'doctor' ? (
        <Alert tone="info">You&apos;re signed in as a doctor. Use a patient account to book.</Alert>
      ) : (
        <Button size="lg" className="w-full" disabled={!date || !time} onClick={startBooking} icon={<CalendarCheck className="h-4 w-4" />}>
          {user ? 'Request appointment' : 'Sign in to book'}
        </Button>
      )}
      <p className="text-center text-xs text-muted">{formatCurrency(doctor.consultation_fee)} consultation fee, paid at the clinic</p>

      <Modal
        open={confirmOpen}
        onClose={() => !booking && setConfirmOpen(false)}
        title="Confirm appointment request"
        description="The doctor will review and confirm your request."
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmOpen(false)} disabled={booking}>
              Cancel
            </Button>
            <Button onClick={book} loading={booking}>
              Send request
            </Button>
          </>
        }
      >
        {bookingError && (
          <div className="mb-4">
            <Alert>{bookingError}</Alert>
          </div>
        )}
        <div className="flex items-center gap-3 rounded-md border border-line p-3">
          <Avatar name={doctor.full_name} />
          <div className="min-w-0">
            <p className="truncate text-[13.5px] font-medium text-fg">Dr. {doctor.full_name}</p>
            <p className="text-xs text-muted">{doctor.specialization}</p>
          </div>
        </div>
        <dl className="mt-3 divide-y divide-line text-[13px]">
          {[
            ['Date & time', date && time ? `${formatDate(date)} · ${formatTime(time)}` : ''],
            ['Location', location || '—'],
            ['Fee', formatCurrency(doctor.consultation_fee)],
            ...(symptoms.trim() ? [['Reason', symptoms.trim()]] : []),
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-6 py-2.5">
              <dt className="text-muted">{k}</dt>
              <dd className="text-right font-medium text-fg">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-xs text-muted">Once confirmed, a 6-digit visit code appears in your appointments. Share it with the doctor at your visit.</p>
      </Modal>
    </div>
  );
}
