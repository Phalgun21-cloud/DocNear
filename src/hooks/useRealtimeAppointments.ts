import { useEffect, useRef } from 'react';
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { Appointment } from '../types';

/**
 * Calls `onChange` whenever an appointment involving this user changes.
 * RLS is enforced on realtime, so users only receive their own rows.
 */
export function useRealtimeAppointments(
  column: 'patient_id' | 'doctor_id',
  userId: string | undefined,
  onChange: (payload: RealtimePostgresChangesPayload<Appointment>) => void,
) {
  const handler = useRef(onChange);
  useEffect(() => {
    handler.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    // A unique topic per subscription: supabase-js returns an existing channel for
    // a reused topic, so a remount (e.g. React StrictMode) would otherwise get the
    // channel that the previous cleanup just removed.
    const topic = `appointments:${column}:${userId}:${Math.random().toString(36).slice(2)}`;
    const channel = supabase.channel(topic).on<Appointment>(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'appointments', filter: `${column}=eq.${userId}` },
      (payload) => handler.current(payload),
    );

    // Make sure the socket carries the user's JWT (not the anon key) so RLS lets
    // this user's rows through.
    void supabase.realtime
      .setAuth()
      .catch(() => undefined)
      .then(() => {
        if (!cancelled) channel.subscribe();
      });

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [column, userId]);
}
