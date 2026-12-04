import { ageFromDob } from './dates';
import { capitalize } from './format';
import type { DoctorAppointment } from '../types';

/** "34 yrs · Female · Blood O+" */
export function patientMeta(a: DoctorAppointment, today: string): string {
  const age = ageFromDob(a.patients?.date_of_birth ?? null, today);
  return [age != null ? `${age} yrs` : null, a.patients?.gender ? capitalize(a.patients.gender) : null, a.patients?.blood_group ? `Blood ${a.patients.blood_group}` : null]
    .filter(Boolean)
    .join(' · ');
}
