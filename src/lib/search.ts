import type { DirectoryDoctor } from '../types';
import { distanceKm, type LatLng } from './geo';

export type SortKey = 'recommended' | 'distance' | 'rating' | 'fee_low' | 'fee_high' | 'experience';

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'distance', label: 'Nearest first' },
  { value: 'rating', label: 'Highest rated' },
  { value: 'experience', label: 'Most experienced' },
  { value: 'fee_low', label: 'Fee: low to high' },
  { value: 'fee_high', label: 'Fee: high to low' },
];

/** Strip characters that have meaning in PostgREST filter syntax. */
export function sanitizeSearch(q: string): string {
  return q.replace(/[,()%*\\:"']/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
}

export interface RankedDoctor {
  doctor: DirectoryDoctor;
  distance: number | null;
}

export function rankDoctors(doctors: DirectoryDoctor[], sort: SortKey, origin: LatLng | null): RankedDoctor[] {
  const ranked = doctors.map((doctor) => ({
    doctor,
    distance:
      origin && doctor.latitude != null && doctor.longitude != null
        ? distanceKm(origin, { lat: doctor.latitude, lng: doctor.longitude })
        : null,
  }));

  const byAvailability = (a: RankedDoctor, b: RankedDoctor) => Number(b.doctor.is_available) - Number(a.doctor.is_available);
  const rating = (d: DirectoryDoctor) => Number(d.avg_rating) * Math.min(1, d.review_count / 3);

  const comparators: Record<SortKey, (a: RankedDoctor, b: RankedDoctor) => number> = {
    recommended: (a, b) =>
      byAvailability(a, b) ||
      (a.distance != null && b.distance != null ? a.distance - b.distance : 0) ||
      rating(b.doctor) - rating(a.doctor) ||
      b.doctor.experience_years - a.doctor.experience_years,
    distance: (a, b) => {
      if (a.distance == null && b.distance == null) return 0;
      if (a.distance == null) return 1;
      if (b.distance == null) return -1;
      return a.distance - b.distance;
    },
    rating: (a, b) => Number(b.doctor.avg_rating) - Number(a.doctor.avg_rating) || b.doctor.review_count - a.doctor.review_count,
    experience: (a, b) => b.doctor.experience_years - a.doctor.experience_years,
    fee_low: (a, b) => Number(a.doctor.consultation_fee) - Number(b.doctor.consultation_fee),
    fee_high: (a, b) => Number(b.doctor.consultation_fee) - Number(a.doctor.consultation_fee),
  };

  return ranked.sort(comparators[sort]);
}
