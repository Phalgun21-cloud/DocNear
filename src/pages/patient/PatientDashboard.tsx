import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  CalendarCheck2,
  CalendarClock,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardList,
  HeartPulse,
  History,
  Hourglass,
  KeyRound,
  MapPin,
  Navigation,
  Phone,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  UserRoundCheck,
  Wallet,
} from 'lucide-react';
import { usePatientAppointments } from '../../hooks/usePatientAppointments';
import { useAuth } from '../../contexts/AuthContext';
import { useUI } from '../../contexts/UIContext';
import { browserTimeZone, daysBetween, formatDate, formatTime, relativeDay, todayInTimeZone } from '../../lib/dates';
import { monthLabel, monthlySeries, statusCounts } from '../../lib/analytics';
import { formatCurrency } from '../../lib/format';
import { mapsUrl } from '../../lib/geo';
import { cn, TONES } from '../../lib/styles';
import type { PatientAppointment } from '../../types';
import { Alert, Avatar, ButtonLink, PageLoader, Stars } from '../../components/ui';
import { ColumnChart, DashGreeting, Panel, PanelLink, SoftEmpty, StackedBar, StatTile } from '../../components/dashboard';
import { PatientAppointmentDrawer } from '../../components/appointments/PatientAppointmentDrawer';
import { usePageTitle } from '../../hooks/usePageTitle';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function PatientDashboard() {
  usePageTitle('Overview');
  const { user } = useAuth();
  const { setAssistantOpen } = useUI();
  const { appointments, upcoming, past, loading, error, reload } = usePatientAppointments();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = appointments.find((a) => a.id === selectedId) ?? null;
  const today = todayInTimeZone(browserTimeZone());

  const data = useMemo(() => {
    const month = today.slice(0, 7);
    const isDone = (a: PatientAppointment) => a.status === 'completed';
    const completed = past.filter(isDone);
    const visits = monthlySeries(appointments, (a) => a.appointment_date, month, 6, isDone);
    const bySpec = new Map<string, number>();
    for (const a of completed) bySpec.set(a.doctors?.specializations?.name ?? 'General', (bySpec.get(a.doctors?.specializations?.name ?? 'General') ?? 0) + 1);
    const seen = new Map<string, PatientAppointment>();
    for (const a of completed) if (!seen.has(a.doctor_id)) seen.set(a.doctor_id, a);
    return {
      completed,
      visitLabels: visits.months.map(monthLabel),
      visitValues: visits.values,
      spent: completed.reduce((n, a) => n + Number(a.doctors?.consultation_fee ?? 0), 0),
      doctors: seen.size,
      rebook: [...seen.values()].slice(0, 3),
      toReview: completed.filter((a) => !a.reviews).length,
      counts: statusCounts(appointments),
      specialties: [...bySpec.entries()].sort((x, y) => y[1] - x[1]).slice(0, 4),
    };
  }, [appointments, past, today]);

  if (loading) return <PageLoader />;

  const next = upcoming.find((a) => a.status === 'confirmed');
  const waiting = upcoming.filter((a) => a.status === 'pending');
  const firstName = user?.profile.full_name.split(' ')[0] ?? '';
  const patient = user?.patient;
  const health = [
    { label: 'Phone number', done: Boolean(user?.profile.phone) },
    { label: 'Date of birth', done: Boolean(patient?.date_of_birth) },
    { label: 'Gender', done: Boolean(patient?.gender) },
    { label: 'Blood group', done: Boolean(patient?.blood_group) },
    { label: 'Home address', done: Boolean(patient?.address) },
  ];
  const healthDone = health.filter((h) => h.done).length;

  return (
    <div className="space-y-6">
      <DashGreeting
        eyebrow={formatDate(today, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
        title={`${greeting()}, ${firstName}`}
        subtitle={
          next
            ? `Your next visit is ${relativeDay(next.appointment_date, today).toLowerCase()} at ${formatTime(next.appointment_time)} with Dr. ${next.doctors?.profiles?.full_name ?? ''}.`
            : waiting.length
              ? `${waiting.length} ${waiting.length === 1 ? 'request is' : 'requests are'} waiting for a doctor to confirm.`
              : 'Here is everything about your care in one place.'
        }
        actions={
          <>
            <ButtonLink to="/patient/appointments" variant="secondary" icon={<CalendarDays className="h-4 w-4" />}>
              My appointments
            </ButtonLink>
            <ButtonLink to="/doctors" icon={<Search className="h-4 w-4" />}>
              Find a doctor
            </ButtonLink>
          </>
        }
      />

      {error && <Alert>{error}</Alert>}

      {/* Headline numbers */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatTile index={0} tone="indigo" icon={CalendarCheck2} label="Upcoming visits" value={upcoming.length} hint={next ? `Next ${relativeDay(next.appointment_date, today).toLowerCase()}` : 'Nothing confirmed yet'} />
        <StatTile index={1} tone="amber" icon={Hourglass} label="Awaiting reply" value={waiting.length} hint={waiting.length ? 'Doctors usually reply within a day' : 'No open requests'} />
        <StatTile index={2} tone="teal" icon={CheckCircle2} label="Completed visits" value={data.completed.length} hint={`With ${data.doctors} ${data.doctors === 1 ? 'doctor' : 'doctors'}`} />
        <StatTile index={3} tone="violet" icon={Wallet} label="Total spent" value={data.spent} prefix={formatCurrency(0).replace(/[\d.,\s]/g, '')} hint="Consultation fees paid" />
      </div>

      {/* Next visit + request tracker */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Panel className="xl:col-span-7" title="Next appointment" subtitle="Your next confirmed visit" icon={CalendarClock} tone="indigo" delay={0.1} action={next && <PanelLink to="/patient/appointments">All visits</PanelLink>}>
          {next ? <NextAppointment appt={next} today={today} onOpen={() => setSelectedId(next.id)} /> : (
            <SoftEmpty
              icon={CalendarClock}
              title={waiting.length ? 'Waiting for confirmation' : 'No visit booked'}
              action={
                !waiting.length && (
                  <ButtonLink to="/doctors" size="sm" icon={<Search className="h-3.5 w-3.5" />}>
                    Find a doctor
                  </ButtonLink>
                )
              }
            >
              {waiting.length ? 'Your date, address and visit code appear here as soon as a doctor confirms.' : 'Choose a doctor and request one of their open times.'}
            </SoftEmpty>
          )}
        </Panel>

        <Panel className="xl:col-span-5" title="Request tracker" subtitle="Where each booking stands" icon={ClipboardList} tone="amber" delay={0.15}>
          {upcoming.length === 0 ? (
            <SoftEmpty icon={ClipboardList} tone="amber" title="No active requests">
              New bookings appear here so you can follow them step by step.
            </SoftEmpty>
          ) : (
            <ul className="divide-y divide-line">
              {upcoming.slice(0, 4).map((a) => (
                <li key={a.id}>
                  <button onClick={() => setSelectedId(a.id)} className="w-full px-5 py-3.5 text-left transition-colors hover:bg-subtle/60">
                    <div className="flex items-center justify-between gap-3">
                      <p className="truncate text-[13.5px] font-semibold text-fg">Dr. {a.doctors?.profiles?.full_name}</p>
                      <p className="shrink-0 text-[12px] text-muted">
                        {formatDate(a.appointment_date, { year: undefined })} · {formatTime(a.appointment_time)}
                      </p>
                    </div>
                    <Tracker status={a.status} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Panel
          className="xl:col-span-7"
          title="Visits per month"
          subtitle={`${data.visitValues.reduce((x, y) => x + y, 0)} completed in the last 6 months`}
          icon={BarChart3}
          tone="teal"
          delay={0.2}
          bodyClassName="px-5 pb-5 pt-6"
        >
          <ColumnChart labels={data.visitLabels} values={data.visitValues} tone="teal" height={180} />
        </Panel>

        <Panel className="xl:col-span-5" title="Appointment breakdown" subtitle={`${appointments.length} appointments in total`} icon={Activity} tone="violet" delay={0.25} bodyClassName="space-y-5 p-5">
          <StackedBar
            items={[
              { label: 'Completed', value: data.counts.completed, tone: 'teal' },
              { label: 'Confirmed', value: data.counts.confirmed, tone: 'indigo' },
              { label: 'Pending', value: data.counts.pending, tone: 'amber' },
              { label: 'Cancelled', value: data.counts.cancelled, tone: 'slate' },
              { label: 'Declined', value: data.counts.rejected, tone: 'rose' },
            ]}
          />
          <div className="border-t border-line pt-4">
            <p className="mb-3 text-[12px] font-semibold uppercase tracking-wider text-faint">Specialties visited</p>
            {data.specialties.length === 0 ? (
              <p className="text-[13px] text-muted">Shows up after your first completed visit.</p>
            ) : (
              <ul className="space-y-2.5">
                {data.specialties.map(([name, n]) => (
                  <li key={name}>
                    <div className="mb-1 flex justify-between text-[13px]">
                      <span className="text-fg-2">{name}</span>
                      <span className="font-semibold tabular-nums text-fg">{n}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-subtle">
                      <div className="h-full rounded-full bg-violet-500 transition-[width] duration-700" style={{ width: `${(n / data.specialties[0][1]) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Panel>
      </div>

      {/* History + profile */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Panel
          className="xl:col-span-7"
          title="Recent visits"
          subtitle={data.toReview ? `${data.toReview} ${data.toReview === 1 ? 'visit is' : 'visits are'} waiting for your review` : "Your doctors' notes from past visits"}
          icon={History}
          tone="sky"
          delay={0.3}
          action={data.completed.length > 0 && <PanelLink to="/patient/appointments">History</PanelLink>}
        >
          {data.completed.length === 0 ? (
            <SoftEmpty icon={History} tone="sky" title="No past visits yet">
              After each visit, your doctor's notes are kept here.
            </SoftEmpty>
          ) : (
            <ul className="divide-y divide-line">
              {data.completed.slice(0, 4).map((a) => (
                <li key={a.id}>
                  <button onClick={() => setSelectedId(a.id)} className="flex w-full gap-4 px-5 py-4 text-left transition-colors hover:bg-subtle/60">
                    <span className="flex w-12 shrink-0 flex-col items-center rounded-xl bg-subtle py-1.5">
                      <span className="text-[10.5px] font-semibold uppercase text-muted">{formatDate(a.appointment_date, { month: 'short', weekday: undefined, day: undefined, year: undefined })}</span>
                      <span className="font-display text-[18px] font-bold leading-tight tabular-nums text-fg">{Number(a.appointment_date.slice(8, 10))}</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-[13.5px] font-semibold text-fg">Dr. {a.doctors?.profiles?.full_name}</span>
                        {a.reviews ? (
                          <Stars value={a.reviews.rating} />
                        ) : (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11.5px] font-semibold text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
                            <Star className="h-3 w-3" /> Review
                          </span>
                        )}
                      </span>
                      <span className="block text-[12px] text-muted">{a.doctors?.specializations?.name}</span>
                      {a.doctor_notes && <span className="mt-1.5 line-clamp-2 block rounded-lg bg-subtle/70 px-2.5 py-1.5 text-[12.5px] leading-relaxed text-fg-2">{a.doctor_notes}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="space-y-6 xl:col-span-5">
          <Panel title="Health profile" subtitle={`${healthDone} of ${health.length} details added`} icon={HeartPulse} tone="rose" delay={0.35} bodyClassName="p-5">
            <div className="h-2 overflow-hidden rounded-full bg-subtle">
              <div className="h-full rounded-full bg-rose-500 transition-[width] duration-700" style={{ width: `${(healthDone / health.length) * 100}%` }} />
            </div>
            <ul className="mt-4 grid grid-cols-2 gap-2">
              {health.map((h) => (
                <li key={h.label} className={cn('flex items-center gap-2 rounded-lg px-2.5 py-2 text-[12.5px]', h.done ? 'text-fg-2' : 'bg-subtle/70 text-muted')}>
                  <span className={cn('flex h-4 w-4 shrink-0 items-center justify-center rounded-full', h.done ? 'bg-teal-500 text-white' : 'border border-line-strong')}>{h.done && <Check className="h-2.5 w-2.5" strokeWidth={3} />}</span>
                  {h.label}
                </li>
              ))}
            </ul>
            {healthDone < health.length && (
              <p className="mt-3 text-[12.5px] text-muted">
                Doctors see these details when you book.{' '}
                <Link to="/patient/profile" className="font-semibold text-accent-text hover:underline">
                  Complete profile
                </Link>
              </p>
            )}
          </Panel>

          <Panel title="Book again" subtitle="Doctors you've visited" icon={RotateCcw} tone="teal" delay={0.4}>
            {data.rebook.length === 0 ? (
              <p className="px-5 py-5 text-[13px] text-muted">Doctors from completed visits show up here for one-tap rebooking.</p>
            ) : (
              <ul className="divide-y divide-line">
                {data.rebook.map((a) => (
                  <li key={a.doctor_id} className="flex items-center gap-3 px-5 py-3">
                    <Avatar name={a.doctors?.profiles?.full_name ?? 'Doctor'} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-semibold text-fg">Dr. {a.doctors?.profiles?.full_name}</span>
                      <span className="block truncate text-[12px] text-muted">{a.doctors?.specializations?.name}</span>
                    </span>
                    <ButtonLink to={`/doctors/${a.doctor_id}`} size="xs" variant="soft">
                      Book
                    </ButtonLink>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <button onClick={() => setAssistantOpen(true)} className="group flex w-full items-center gap-3 rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50 to-sky-50 p-4 text-left transition-shadow hover:shadow-md dark:border-indigo-400/15 dark:from-indigo-500/10 dark:to-sky-500/10">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500 text-white">
              <Sparkles className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13.5px] font-semibold text-fg">Not sure who to see?</span>
              <span className="block text-[12.5px] text-muted">Ask the assistant which specialist fits.</span>
            </span>
          </button>
        </div>
      </div>

      <PatientAppointmentDrawer appointment={selected} onClose={() => setSelectedId(null)} onChanged={() => void reload()} />
    </div>
  );
}

function NextAppointment({ appt: a, today, onOpen }: { appt: PatientAppointment; today: string; onOpen: () => void }) {
  const place = [a.doctors?.address, a.doctors?.city].filter(Boolean).join(', ');
  const directions = mapsUrl({ lat: a.doctors?.latitude, lng: a.doctors?.longitude, address: place || null });
  const phone = a.doctors?.profiles?.phone;
  const otp = a.appointment_otps?.otp;
  const days = daysBetween(today, a.appointment_date);
  return (
    <div className="flex flex-col gap-5 p-5 sm:flex-row">
      <div className={cn('flex shrink-0 flex-row items-center gap-4 rounded-2xl p-4 sm:w-36 sm:flex-col sm:justify-center sm:gap-0 sm:text-center', TONES.indigo.soft)}>
        <div>
          <p className={cn('text-[12px] font-semibold uppercase tracking-wider', TONES.indigo.text)}>{formatDate(a.appointment_date, { month: 'short', weekday: undefined, day: undefined, year: undefined })}</p>
          <p className="font-display text-[40px] font-bold leading-none text-fg">{Number(a.appointment_date.slice(8, 10))}</p>
          <p className="mt-1 text-[12.5px] text-muted">{formatDate(a.appointment_date, { weekday: 'long', month: undefined, day: undefined, year: undefined })}</p>
        </div>
        <span className="rounded-full bg-indigo-500 px-2.5 py-0.5 text-[11.5px] font-semibold text-white sm:mt-3">{days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`}</span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-3">
          <Avatar name={a.doctors?.profiles?.full_name ?? 'Doctor'} />
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold text-fg">Dr. {a.doctors?.profiles?.full_name}</p>
            <p className="truncate text-[12.5px] text-muted">{a.doctors?.specializations?.name}</p>
          </div>
        </div>
        <dl className="mt-4 space-y-2 text-[13px]">
          <div className="flex items-center gap-2 text-fg-2">
            <CalendarClock className="h-4 w-4 shrink-0 text-faint" />
            <span>
              <span className="font-semibold text-fg">{formatTime(a.appointment_time)}</span> · {formatCurrency(a.doctors?.consultation_fee ?? 0)} consultation
            </span>
          </div>
          {place && (
            <div className="flex items-start gap-2 text-fg-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-faint" />
              <span>{place}</span>
            </div>
          )}
          {a.symptoms && (
            <div className="flex items-start gap-2 text-fg-2">
              <UserRoundCheck className="mt-0.5 h-4 w-4 shrink-0 text-faint" />
              <span className="line-clamp-1">{a.symptoms}</span>
            </div>
          )}
        </dl>

        {otp && (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-dashed border-indigo-200 bg-indigo-50/60 px-4 py-2.5 dark:border-indigo-400/25 dark:bg-indigo-500/5">
            <span className={cn('inline-flex items-center gap-1.5 text-[12px] font-semibold', TONES.indigo.text)}>
              <KeyRound className="h-3.5 w-3.5" /> Visit code
            </span>
            <span className="font-mono text-[19px] font-bold tracking-[0.3em] text-fg" aria-label={`Visit code ${otp.split('').join(' ')}`}>
              {otp}
            </span>
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          {directions && (
            <a href={directions} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-panel px-3 text-[13px] font-medium text-fg shadow-xs transition-colors hover:bg-subtle">
              <Navigation className="h-3.5 w-3.5" /> Directions
            </a>
          )}
          {phone && (
            <a href={`tel:${phone}`} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-panel px-3 text-[13px] font-medium text-fg shadow-xs transition-colors hover:bg-subtle">
              <Phone className="h-3.5 w-3.5" /> Call clinic
            </a>
          )}
          <button onClick={onOpen} className="inline-flex h-8 items-center gap-1.5 rounded-md bg-accent-soft px-3 text-[13px] font-medium text-accent-text transition-colors hover:bg-accent/15">
            Details & cancel
          </button>
        </div>
      </div>
    </div>
  );
}

const STEPS = ['Requested', 'Confirmed', 'Visit'];

function Tracker({ status }: { status: string }) {
  const reached = status === 'pending' ? 1 : status === 'confirmed' ? 2 : 3;
  return (
    <ol className="mt-2.5 flex items-center gap-2">
      {STEPS.map((s, i) => {
        const done = i < reached;
        const current = i === reached;
        return (
          <li key={s} className="flex flex-1 items-center gap-2">
            <span className="flex min-w-0 flex-col gap-1">
              <span className={cn('h-1.5 w-full min-w-[56px] rounded-full', done ? (status === 'pending' ? 'bg-amber-500' : 'bg-indigo-500') : current ? (status === 'pending' ? 'animate-pulse bg-amber-200 dark:bg-amber-500/30' : 'animate-pulse bg-indigo-200 dark:bg-indigo-500/30') : 'bg-subtle')} />
              <span className={cn('text-[11.5px]', done ? 'font-medium text-fg-2' : current ? (status === 'pending' ? 'font-medium text-amber-600 dark:text-amber-300' : 'font-medium text-indigo-600 dark:text-indigo-300') : 'text-faint')}>
                {current && i === 1 ? 'Awaiting doctor' : s}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
