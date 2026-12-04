import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { DirectoryDoctor, DoctorReview, Schedule } from '../types';

export function useDoctorProfile(doctorId: string | null | undefined) {
  const [doctor, setDoctor] = useState<DirectoryDoctor | null>(null);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [reviews, setReviews] = useState<DoctorReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    if (!doctorId || !/^[0-9a-f-]{36}$/i.test(doctorId)) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    Promise.all([
      supabase.from('doctor_directory').select('*').eq('id', doctorId).maybeSingle<DirectoryDoctor>(),
      supabase.from('doctor_schedules').select('*').eq('doctor_id', doctorId).order('day_of_week'),
      supabase.from('doctor_reviews').select('*').eq('doctor_id', doctorId).order('created_at', { ascending: false }).limit(20),
    ]).then(([d, s, r]) => {
      if (!active) return;
      if (d.error || !d.data) {
        setNotFound(true);
        setDoctor(null);
      } else {
        setDoctor(d.data);
        setSchedules((s.data ?? []) as Schedule[]);
        setReviews((r.data ?? []) as DoctorReview[]);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [doctorId]);

  return { doctor, schedules, reviews, loading, notFound };
}
