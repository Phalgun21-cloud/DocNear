import { ExternalLink, MapPin } from 'lucide-react';
import { dayOfWeek, formatDate, formatTime, todayInTimeZone, WEEKDAYS } from '../../lib/dates';
import { formatCurrency, pluralize } from '../../lib/format';
import { mapsUrl } from '../../lib/geo';
import { cn } from '../../lib/styles';
import type { DirectoryDoctor, DoctorReview, Schedule } from '../../types';
import { Avatar, Badge, Stars } from '../ui';

export function DoctorHeader({ doctor }: { doctor: DirectoryDoctor }) {
  return (
    <div className="flex items-start gap-4">
      <Avatar name={doctor.full_name} size="lg" />
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-lg font-semibold tracking-tight text-fg">Dr. {doctor.full_name}</h1>
          {doctor.is_available ? <Badge tone="success">Accepting patients</Badge> : <Badge>Not accepting</Badge>}
        </div>
        <p className="mt-0.5 text-[13.5px] text-muted">
          {[doctor.specialization ?? 'General practice', doctor.qualification].filter(Boolean).join(' · ')}
        </p>
        <div className="mt-1.5 flex items-center gap-1.5 text-[13px]">
          {doctor.review_count > 0 ? (
            <>
              <Stars value={Number(doctor.avg_rating)} />
              <span className="font-medium text-fg">{Number(doctor.avg_rating).toFixed(1)}</span>
              <span className="text-muted">({pluralize(doctor.review_count, 'review')})</span>
            </>
          ) : (
            <span className="text-muted">No reviews yet</span>
          )}
        </div>
      </div>
    </div>
  );
}

export function DoctorFacts({ doctor }: { doctor: DirectoryDoctor }) {
  const facts = [
    { k: 'Experience', v: `${doctor.experience_years} years` },
    { k: 'Consultation fee', v: formatCurrency(doctor.consultation_fee) },
    { k: 'Visit length', v: `${doctor.slot_duration_minutes} min` },
  ];
  return (
    <dl className="grid grid-cols-3 divide-x divide-line rounded-lg border border-line">
      {facts.map((f) => (
        <div key={f.k} className="px-3 py-2.5">
          <dt className="text-xs text-muted">{f.k}</dt>
          <dd className="mt-0.5 text-[14px] font-semibold tabular-nums text-fg">{f.v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function DoctorDetailsSections({ doctor, schedules, reviews }: { doctor: DirectoryDoctor; schedules: Schedule[]; reviews: DoctorReview[] }) {
  const location = [doctor.address, doctor.city].filter(Boolean).join(', ');
  const mapLink = mapsUrl({ lat: doctor.latitude, lng: doctor.longitude, address: location });
  const todayDow = dayOfWeek(todayInTimeZone(doctor.timezone));

  return (
    <div className="space-y-6">
      {doctor.bio && (
        <section>
          <h3 className="mb-1.5 text-[13px] font-semibold text-fg">About</h3>
          <p className="whitespace-pre-line text-[13.5px] leading-relaxed text-fg-2">{doctor.bio}</p>
        </section>
      )}

      {location && (
        <section>
          <h3 className="mb-1.5 text-[13px] font-semibold text-fg">Location</h3>
          <div className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2.5">
            <span className="flex min-w-0 items-center gap-2 text-[13.5px] text-fg-2">
              <MapPin className="h-4 w-4 shrink-0 text-muted" />
              <span className="truncate">{location}</span>
            </span>
            {mapLink && (
              <a href={mapLink} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-1 text-[13px] font-medium text-accent-text hover:underline">
                Map <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </section>
      )}

      <section>
        <div className="mb-1.5 flex items-baseline justify-between">
          <h3 className="text-[13px] font-semibold text-fg">Working hours</h3>
          <span className="text-xs text-muted">{doctor.timezone.replace(/_/g, ' ')}</span>
        </div>
        <div className="overflow-hidden rounded-lg border border-line">
          {[1, 2, 3, 4, 5, 6, 0].map((i) => {
            const s = schedules.find((x) => x.day_of_week === i);
            const today = i === todayDow;
            return (
              <div key={i} className={cn('flex items-center justify-between border-b border-line px-3 py-2 text-[13px] last:border-b-0', today && 'bg-accent-soft/60')}>
                <span className={cn(today ? 'font-medium text-fg' : 'text-fg-2')}>
                  {WEEKDAYS[i]}
                  {today && <span className="ml-2 text-xs font-medium text-accent-text">Today</span>}
                </span>
                <span className={cn('tabular-nums', s ? 'text-fg' : 'text-faint')}>{s ? `${formatTime(s.start_time)} – ${formatTime(s.end_time)}` : 'Closed'}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <div className="mb-1.5 flex items-baseline justify-between">
          <h3 className="text-[13px] font-semibold text-fg">Patient reviews</h3>
          <span className="text-xs text-muted">{reviews.length}</span>
        </div>
        {reviews.length === 0 ? (
          <p className="rounded-lg border border-dashed border-line px-3 py-5 text-center text-[13px] text-muted">No reviews yet. Reviews appear after completed visits.</p>
        ) : (
          <ul className="space-y-2">
            {reviews.map((r) => (
              <li key={r.id} className="rounded-lg border border-line px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-[13px] font-medium text-fg">
                    <Avatar name={r.reviewer_name} size="xs" />
                    {r.reviewer_name}
                  </span>
                  <span className="flex items-center gap-2">
                    <Stars value={r.rating} />
                    <span className="text-xs text-muted">{formatDate(r.created_at.slice(0, 10), { weekday: undefined })}</span>
                  </span>
                </div>
                {r.comment && <p className="mt-1.5 text-[13px] leading-relaxed text-fg-2">{r.comment}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
