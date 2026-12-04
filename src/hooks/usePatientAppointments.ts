import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useRealtimeAppointments } from './useRealtimeAppointments';
import type { AppointmentStatus, PatientAppointment } from '../types';

const SELECT = `
  *,
  doctors (
    id, address, city, timezone, consultation_fee, latitude, longitude,
    profiles ( full_name, phone ),
    specializations ( name )
  ),
  appointment_otps ( otp ),
  reviews ( id, rating )
`;

export const UPCOMING_STATUSES: AppointmentStatus[] = ['pending', 'confirmed'];

export function usePatientAppointments() {
  const { user } = useAuth();
  const toast = useToast();
  const [appointments, setAppointments] = useState<PatientAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const current = useRef<PatientAppointment[]>([]);

  const reload = useCallback(async () => {
    if (!user) return;
    const { data, error: err } = await supabase
      .from('appointments')
      .select(SELECT)
      .eq('patient_id', user.id)
      .order('appointment_date', { ascending: false })
      .order('appointment_time', { ascending: false });
    if (err) setError('Could not load your appointments.');
    else {
      setError(null);
      const rows = (data ?? []) as unknown as PatientAppointment[];
      current.current = rows;
      setAppointments(rows);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useRealtimeAppointments('patient_id', user?.id, (payload) => {
    if (payload.eventType === 'UPDATE') {
      const before = current.current.find((a) => a.id === payload.new.id);
      if (before && before.status !== payload.new.status) {
        const name = before.doctors?.profiles?.full_name ?? 'your doctor';
        if (payload.new.status === 'confirmed') toast.success(`Dr. ${name} confirmed your appointment.`);
        if (payload.new.status === 'rejected') toast.error(`Dr. ${name} couldn't take this appointment.`);
        if (payload.new.status === 'cancelled' && payload.new.cancelled_by === 'doctor') toast.error(`Dr. ${name} cancelled your appointment.`);
        if (payload.new.status === 'completed') toast.success('Visit completed. You can now leave a review.');
      }
    }
    void reload();
  });

  const { upcoming, past } = useMemo(() => {
    const up = appointments
      .filter((a) => UPCOMING_STATUSES.includes(a.status))
      .sort((a, b) => (a.appointment_date + a.appointment_time).localeCompare(b.appointment_date + b.appointment_time));
    const pa = appointments.filter((a) => !UPCOMING_STATUSES.includes(a.status));
    return { upcoming: up, past: pa };
  }, [appointments]);

  return { appointments, upcoming, past, loading, error, reload };
}
