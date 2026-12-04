import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useRealtimeAppointments } from './useRealtimeAppointments';
import { todayInTimeZone } from '../lib/dates';
import { friendlyError } from '../lib/errors';
import type { DoctorAppointment } from '../types';

const SELECT = `
  *,
  patients (
    date_of_birth, gender, blood_group,
    profiles ( full_name, phone, email )
  )
`;

export function useDoctorAppointments() {
  const { user } = useAuth();
  const toast = useToast();
  const tz = user?.doctor?.timezone ?? 'UTC';
  const [appointments, setAppointments] = useState<DoctorAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!user) return;
    const { data, error: err } = await supabase
      .from('appointments')
      .select(SELECT)
      .eq('doctor_id', user.id)
      .order('appointment_date', { ascending: true })
      .order('appointment_time', { ascending: true })
      .limit(500);
    if (err) setError('Could not load appointments.');
    else {
      setError(null);
      setAppointments((data ?? []) as unknown as DoctorAppointment[]);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useRealtimeAppointments('doctor_id', user?.id, (payload) => {
    if (payload.eventType === 'INSERT') toast.toast('New appointment request received.', 'info');
    if (payload.eventType === 'UPDATE' && payload.new.status === 'cancelled' && payload.new.cancelled_by === 'patient') toast.toast('A patient cancelled an appointment.', 'info');
    void reload();
  });

  const respond = useCallback(
    async (id: string, accept: boolean) => {
      setBusyId(id);
      const { error: err } = await supabase.rpc('respond_to_appointment', { p_appointment_id: id, p_accept: accept });
      setBusyId(null);
      if (err) toast.error(friendlyError(err));
      else toast.success(accept ? 'Appointment confirmed.' : 'Request declined.');
      await reload();
      return !err;
    },
    [reload, toast],
  );

  const today = todayInTimeZone(tz);
  const buckets = useMemo(() => {
    const requests = appointments.filter((a) => a.status === 'pending');
    const upcoming = appointments.filter((a) => a.status === 'confirmed');
    const history = appointments
      .filter((a) => a.status !== 'pending' && a.status !== 'confirmed')
      .sort((a, b) => (b.appointment_date + b.appointment_time).localeCompare(a.appointment_date + a.appointment_time));
    const todays = upcoming.filter((a) => a.appointment_date === today);
    return { requests, upcoming, history, todays };
  }, [appointments, today]);

  return { appointments, ...buckets, today, tz, loading, error, reload, respond, busyId };
}
