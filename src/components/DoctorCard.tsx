import { forwardRef } from 'react';
import { motion } from 'motion/react';
import { MapPin, Navigation, Star } from 'lucide-react';
import type { DirectoryDoctor } from '../types';
import { formatCurrency } from '../lib/format';
import { formatDistance } from '../lib/geo';
import { Avatar, Badge } from './ui';

interface DoctorCardProps {
  doctor: DirectoryDoctor;
  distanceKm?: number | null;
  index?: number;
  onOpen?: (doctor: DirectoryDoctor) => void;
}

/** Compact grid card. Clicking opens the doctor (slide-over or page). */
export const DoctorCard = forwardRef<HTMLDivElement, DoctorCardProps>(function DoctorCard({ doctor, distanceKm, index = 0, onOpen }, ref) {
  const rating = Number(doctor.avg_rating);
  return (
    <motion.div
      ref={ref}
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.2, delay: Math.min(index, 8) * 0.025 }}
      className="min-w-0"
    >
      <a
        href={`/doctors/${doctor.id}`}
        onClick={(e) => {
          if (onOpen && !e.metaKey && !e.ctrlKey) {
            e.preventDefault();
            onOpen(doctor);
          }
        }}
        className="panel group flex h-full min-w-0 flex-col p-4 transition-[border-color,box-shadow] duration-150 hover:border-line-strong hover:shadow-pop"
      >
        <div className="flex items-start gap-3">
          <Avatar name={doctor.full_name} />
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-[14px] font-semibold text-fg group-hover:text-accent-text">Dr. {doctor.full_name}</h3>
            <p className="truncate text-[13px] text-muted">{doctor.specialization ?? 'General practice'}</p>
          </div>
          {doctor.is_available ? <Badge tone="success">Available</Badge> : <Badge>Away</Badge>}
        </div>

        <div className="mt-3 space-y-1 text-[13px] text-muted">
          <p className="truncate">{[doctor.qualification, `${doctor.experience_years} yrs experience`].filter(Boolean).join(' · ')}</p>
          {(doctor.address || doctor.city) && (
            <p className="flex min-w-0 items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{[doctor.address, doctor.city].filter(Boolean).join(', ')}</span>
            </p>
          )}
          {distanceKm != null && (
            <p className="flex items-center gap-1.5 text-accent-text">
              <Navigation className="h-3.5 w-3.5" />
              {formatDistance(distanceKm)} away
            </p>
          )}
        </div>

        <div className="min-h-3 flex-1" />
        <div className="flex items-center justify-between border-t border-line pt-3 text-[13px]">
          <span className="flex items-center gap-1">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {doctor.review_count > 0 ? (
              <>
                <span className="font-medium tabular-nums text-fg">{rating.toFixed(1)}</span>
                <span className="text-muted">({doctor.review_count})</span>
              </>
            ) : (
              <span className="text-muted">New</span>
            )}
          </span>
          <span className="font-semibold tabular-nums text-fg">{formatCurrency(doctor.consultation_fee)}</span>
        </div>
      </a>
    </motion.div>
  );
});

export function DoctorCardSkeleton() {
  return (
    <div className="panel p-4">
      <div className="flex gap-3">
        <div className="skeleton h-10 w-10 rounded-full" />
        <div className="flex-1 space-y-2">
          <div className="skeleton h-3.5 w-2/3" />
          <div className="skeleton h-3 w-1/3" />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <div className="skeleton h-3 w-3/4" />
        <div className="skeleton h-3 w-1/2" />
      </div>
      <div className="mt-4 skeleton h-4 w-full" />
    </div>
  );
}
