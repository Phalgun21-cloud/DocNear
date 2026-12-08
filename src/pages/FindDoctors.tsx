import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, ChevronRight, ExternalLink, LayoutGrid, List, LocateFixed, Search, SearchX, Star, X, Stethoscope as StethoscopeIcon } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatDistance, getCurrentPosition, type LatLng } from '../lib/geo';
import { rankDoctors, sanitizeSearch, type SortKey } from '../lib/search';
import { formatCurrency } from '../lib/format';
import { useSpecializations } from '../hooks/useSpecializations';
import { useDoctorProfile } from '../hooks/useDoctorProfile';
import { useToast } from '../contexts/ToastContext';
import type { DirectoryDoctor } from '../types';
import { DoctorCard, DoctorCardSkeleton } from '../components/DoctorCard';
import { Alert, Avatar, Badge, Button, Card, Drawer, EmptyState, Spinner } from '../components/ui';
import { PageHeader, Segmented, SortHeader, Switch } from '../components/fx';
import { BookingPanel } from '../components/doctor/BookingPanel';
import { DoctorDetailsSections, DoctorFacts, DoctorHeader } from '../components/doctor/DoctorProfileView';
import { cn } from '../lib/styles';
import { usePageTitle } from '../hooks/usePageTitle';

type Col = 'rating' | 'experience' | 'fee' | 'distance' | 'recommended';

function sortToCol(sort: SortKey): { key: Col; dir: 'asc' | 'desc' } {
  switch (sort) {
    case 'fee_low':
      return { key: 'fee', dir: 'asc' };
    case 'fee_high':
      return { key: 'fee', dir: 'desc' };
    case 'rating':
      return { key: 'rating', dir: 'desc' };
    case 'experience':
      return { key: 'experience', dir: 'desc' };
    case 'distance':
      return { key: 'distance', dir: 'asc' };
    default:
      return { key: 'recommended', dir: 'desc' };
  }
}

export default function FindDoctors() {
  const [params, setParams] = useSearchParams();
  const toast = useToast();
  const { specializations } = useSpecializations();

  const q = params.get('q') ?? '';
  const spec = params.get('spec') ?? '';
  const sort = (params.get('sort') as SortKey) || 'recommended';
  const availableOnly = params.get('available') === '1';
  const view = params.get('view') === 'grid' ? 'grid' : 'table';
  const openId = params.get('d');

  const [query, setQuery] = useState(q);
  const [doctors, setDoctors] = useState<DirectoryDoctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [origin, setOrigin] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    setParams(next, { replace: true });
  };

  const clearAll = () => {
    setQuery('');
    const next = new URLSearchParams();
    if (view === 'grid') next.set('view', 'grid');
    setParams(next, { replace: true });
  };

  useEffect(() => {
    const t = setTimeout(() => {
      if (query !== q) update({ q: query.trim() || null });
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    let request = supabase.from('doctor_directory').select('*').limit(200);
    if (spec) request = request.eq('specialization_id', spec);
    if (availableOnly) request = request.eq('is_available', true);
    const term = sanitizeSearch(q);
    if (term) request = request.or(['full_name', 'specialization', 'city', 'address', 'qualification'].map((c) => `${c}.ilike.*${term}*`).join(','));
    request.then(({ data, error: err }) => {
      if (!active) return;
      if (err) setError('Could not load doctors. Please try again.');
      else setDoctors((data ?? []) as DirectoryDoctor[]);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [q, spec, availableOnly]);

  const ranked = useMemo(() => rankDoctors(doctors, sort, origin), [doctors, sort, origin]);
  const col = sortToCol(sort);

  const onSort = (key: Col) => {
    let next: SortKey = 'recommended';
    if (key === 'fee') next = sort === 'fee_low' ? 'fee_high' : 'fee_low';
    else if (key === 'rating') next = sort === 'rating' ? 'recommended' : 'rating';
    else if (key === 'experience') next = sort === 'experience' ? 'recommended' : 'experience';
    else if (key === 'distance') {
      if (!origin) {
        void locate();
        return;
      }
      next = sort === 'distance' ? 'recommended' : 'distance';
    }
    update({ sort: next === 'recommended' ? null : next });
  };

  const locate = async () => {
    setLocating(true);
    try {
      const pos = await getCurrentPosition();
      setOrigin(pos);
      update({ sort: 'distance' });
      toast.success('Sorted by distance from you');
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLocating(false);
    }
  };

  const activeSpec = specializations.find((s) => s.id === spec);
  usePageTitle(activeSpec ? `${activeSpec.name}s` : 'Find doctors');
  const hasFilters = Boolean(q || spec || availableOnly || sort !== 'recommended');
  const open = (d: DirectoryDoctor) => update({ d: d.id });

  return (
    <div>
      <PageHeader icon={StethoscopeIcon}
        title={activeSpec ? `${activeSpec.name}s` : 'Find doctors'}
        description={activeSpec?.description ?? 'Browse every doctor on DocNear. Filter, sort and book an open slot.'}
        actions={
          <Segmented
            id="doctor-view"
            label="View"
            value={view}
            onChange={(v) => update({ view: v === 'grid' ? 'grid' : null })}
            options={[
              { value: 'table', label: <List className="h-4 w-4" />, title: 'Table view' },
              { value: 'grid', label: <LayoutGrid className="h-4 w-4" />, title: 'Grid view' },
            ]}
          />
        }
      />

      {/* Toolbar */}
      <div className="mb-4 flex flex-col gap-2 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
          <label htmlFor="doctor-search" className="sr-only">
            Search doctors
          </label>
          <input id="doctor-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, specialty or area" className="input pl-9" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <label htmlFor="spec-filter" className="sr-only">
              Specialty
            </label>
            <select id="spec-filter" value={spec} onChange={(e) => update({ spec: e.target.value || null })} className="input w-48 cursor-pointer appearance-none pr-8">
              <option value="">All specialties</option>
              {specializations.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
          </div>
          <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-line bg-panel px-3 text-[13px] text-fg-2 shadow-xs">
            <Switch checked={availableOnly} onChange={(v) => update({ available: v ? '1' : null })} label="Only doctors accepting patients" />
            Available
          </label>
          <Button variant="secondary" onClick={locate} loading={locating} icon={<LocateFixed className="h-4 w-4" />}>
            {origin ? 'Near you' : 'Near me'}
          </Button>
          {hasFilters && (
            <Button variant="ghost" onClick={clearAll} icon={<X className="h-4 w-4" />}>
              Reset
            </Button>
          )}
        </div>
      </div>

      <p className="mb-3 text-[13px] text-muted" aria-live="polite">
        {loading ? 'Loading doctors…' : `${ranked.length} ${ranked.length === 1 ? 'doctor' : 'doctors'}`}
        {sort !== 'recommended' && !loading && <span> · sorted by {col.key === 'fee' ? `fee (${col.dir === 'asc' ? 'low to high' : 'high to low'})` : col.key}</span>}
      </p>

      {error ? (
        <Alert>{error}</Alert>
      ) : view === 'grid' ? (
        loading ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <DoctorCardSkeleton key={i} />
            ))}
          </div>
        ) : ranked.length === 0 ? (
          <Card>
            <NoResults onReset={clearAll} />
          </Card>
        ) : (
          <motion.div layout className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {ranked.map(({ doctor, distance }, i) => (
                <DoctorCard key={doctor.id} doctor={doctor} distanceKm={distance} index={i} onOpen={open} />
              ))}
            </AnimatePresence>
          </motion.div>
        )
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse">
              <thead>
                <tr>
                  <th className="th">Doctor</th>
                  <th className="th hidden md:table-cell">Specialty</th>
                  <th className="th hidden xl:table-cell">Location</th>
                  <SortHeader label="Experience" sortKey={'experience' as Col} sort={col} onSort={onSort} className="hidden sm:table-cell" />
                  <SortHeader label="Rating" sortKey={'rating' as Col} sort={col} onSort={onSort} />
                  <SortHeader label="Fee" sortKey={'fee' as Col} sort={col} onSort={onSort} />
                  {origin && <SortHeader label="Distance" sortKey={'distance' as Col} sort={col} onSort={onSort} />}
                  <th className="th">Status</th>
                  <th className="th w-8" aria-label="Open" />
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({ length: 6 }, (_, i) => (
                    <tr key={i}>
                      <td className="td" colSpan={origin ? 9 : 8}>
                        <div className="skeleton h-5" />
                      </td>
                    </tr>
                  ))
                ) : ranked.length === 0 ? (
                  <tr>
                    <td colSpan={origin ? 9 : 8}>
                      <NoResults onReset={clearAll} />
                    </td>
                  </tr>
                ) : (
                  <AnimatePresence initial={false}>
                    {ranked.map(({ doctor: d, distance }, i) => (
                      <motion.tr
                        key={d.id}
                        layout
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18, delay: Math.min(i, 10) * 0.015 }}
                        onClick={() => open(d)}
                        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), open(d))}
                        tabIndex={0}
                        className={cn('group cursor-pointer outline-none transition-colors hover:bg-subtle/70 focus-visible:bg-subtle', openId === d.id && 'bg-accent-soft/50')}
                      >
                        <td className="td">
                          <div className="flex items-center gap-3">
                            <Avatar name={d.full_name} size="sm" />
                            <div className="min-w-0">
                              <p className="truncate font-medium text-fg">Dr. {d.full_name}</p>
                              <p className="truncate text-xs text-muted md:hidden">{d.specialization}</p>
                              <p className="hidden truncate text-xs text-muted md:block">{d.qualification}</p>
                            </div>
                          </div>
                        </td>
                        <td className="td hidden text-fg-2 md:table-cell">{d.specialization ?? '—'}</td>
                        <td className="td hidden max-w-[220px] truncate text-muted xl:table-cell">{[d.address, d.city].filter(Boolean).join(', ') || '—'}</td>
                        <td className="td hidden tabular-nums text-fg-2 sm:table-cell">{d.experience_years} yrs</td>
                        <td className="td">
                          {d.review_count > 0 ? (
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                              <span className="font-medium text-fg">{Number(d.avg_rating).toFixed(1)}</span>
                              <span className="text-xs text-muted">({d.review_count})</span>
                            </span>
                          ) : (
                            <span className="text-xs text-muted">New</span>
                          )}
                        </td>
                        <td className="td font-medium tabular-nums text-fg">{formatCurrency(d.consultation_fee)}</td>
                        {origin && <td className="td tabular-nums text-fg-2">{distance != null ? formatDistance(distance) : '—'}</td>}
                        <td className="td">{d.is_available ? <Badge tone="success">Available</Badge> : <Badge>Away</Badge>}</td>
                        <td className="td pr-3 text-faint">
                          <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:text-fg" />
                        </td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <DoctorDrawer doctorId={openId} onClose={() => update({ d: null })} />
    </div>
  );
}

function NoResults({ onReset }: { onReset: () => void }) {
  return (
    <EmptyState
      icon={<SearchX className="h-5 w-5" />}
      title="No doctors match your filters"
      description="Try a different name or specialty, or reset the filters."
      action={
        <Button variant="secondary" size="sm" onClick={onReset}>
          Reset filters
        </Button>
      }
    />
  );
}

function DoctorDrawer({ doctorId, onClose }: { doctorId: string | null; onClose: () => void }) {
  const { doctor, schedules, reviews, loading } = useDoctorProfile(doctorId);
  return (
    <Drawer
      open={Boolean(doctorId)}
      onClose={onClose}
      width="lg"
      title={doctor ? `Dr. ${doctor.full_name}` : 'Doctor'}
      subtitle={doctor?.specialization ?? undefined}
      footer={
        doctor && (
          <Link to={`/doctors/${doctor.id}`} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-accent-text hover:underline">
            Open full profile <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        )
      }
    >
      {loading || !doctor ? (
        <Spinner className="py-20" />
      ) : (
        <div className="space-y-6 p-5">
          <DoctorHeader doctor={doctor} />
          <DoctorFacts doctor={doctor} />
          <section className="rounded-lg border border-line p-4">
            <h3 className="mb-3 text-[13px] font-semibold text-fg">Book an appointment</h3>
            <BookingPanel doctor={doctor} schedules={schedules} />
          </section>
          <DoctorDetailsSections doctor={doctor} schedules={schedules} reviews={reviews} />
        </div>
      )}
    </Drawer>
  );
}
