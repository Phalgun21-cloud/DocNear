import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, CalendarClock, CalendarDays, CheckCircle2, ChevronRight, KeyRound, MapPin, Search, Wallet } from 'lucide-react';
import { usePatientAppointments } from '../../hooks/usePatientAppointments';
import { useAuth } from '../../contexts/AuthContext';
import { browserTimeZone, formatDate, formatTime, todayInTimeZone } from '../../lib/dates';
import { monthLabel, monthlySeries, statusCounts } from '../../lib/analytics';
import { formatCurrency } from '../../lib/format';
import type { PatientAppointment } from '../../types';
import { Alert, Avatar, ButtonLink, Card, CardHeader, EmptyState, PageLoader, StatusBadge } from '../../components/ui';
import { OtpDigits } from '../../components/fx';
import { DashboardHero } from '../../components/DashboardHero';
import { heroButton } from '../../lib/styles';
import { AreaChart, ChartLegend, Donut, KpiCard, Meter } from '../../components/charts';
import { PatientAppointmentDrawer } from '../../components/appointments/PatientAppointmentDrawer';
import { WelcomeBanner } from '../../components/WelcomeBanner';
import { usePageTitle } from '../../hooks/usePageTitle';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function PatientDashboard() {
  usePageTitle('Overview');
  const { user } = useAuth();
  const { appointments, upcoming, past, loading, error, reload } = usePatientAppointments();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = appointments.find((a) => a.id === selectedId) ?? null;

  const recentDoctors = useMemo(() => {
    const seen = new Map<string, PatientAppointment>();
    for (const a of past) if (a.status === 'completed' && !seen.has(a.doctor_id)) seen.set(a.doctor_id, a);
    return [...seen.values()].slice(0, 4);
  }, [past]);

  const stats = useMemo(() => {
    const month = todayInTimeZone(browserTimeZone()).slice(0, 7);
    const done = (a: PatientAppointment) => a.status === 'completed';
    const visits = monthlySeries(appointments, (a) => a.appointment_date, month, 6, done);
    const booked = monthlySeries(appointments, (a) => a.appointment_date, month, 6, (a) => a.status !== 'cancelled' && a.status !== 'rejected');
    const completed = appointments.filter(done);
    const spent = completed.reduce((sum, a) => sum + Number(a.doctors?.consultation_fee ?? 0), 0);
    const bySpec = new Map<string, number>();
    for (const a of completed) {
      const name = a.doctors?.specializations?.name ?? 'General';
      bySpec.set(name, (bySpec.get(name) ?? 0) + 1);
    }
    const specialties = [...bySpec.entries()].sort((x, y) => y[1] - x[1]).slice(0, 4);
    return {
      labels: visits.months.map(monthLabel),
      visits: visits.values,
      booked: booked.values,
      spent,
      completed: completed.length,
      doctors: new Set(completed.map((a) => a.doctor_id)).size,
      counts: statusCounts(appointments),
      specialties,
    };
  }, [appointments]);

  if (loading) return <PageLoader />;

  const next = upcoming.find((a) => a.status === 'confirmed');
  const firstName = user?.profile.full_name.split(' ')[0] ?? '';

  return (
    <div className="space-y-6">
      <DashboardHero
        eyebrow={
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> Patient dashboard
          </>
        }
        title={`${greeting()}, ${firstName}`}
        description={
          upcoming.length
            ? `You have ${upcoming.length} upcoming ${upcoming.length === 1 ? 'appointment' : 'appointments'}. We’ll update this page the moment your doctor responds.`
            : 'Find a verified doctor, request an open time and get confirmed, all from here.'
        }
        actions={
          <>
            <Link to="/doctors" className={heroButton.primary}>
              <Search className="h-4 w-4" /> Find a doctor
            </Link>
            <Link to="/patient/appointments" className={heroButton.ghost}>
              <CalendarDays className="h-4 w-4" /> My appointments
            </Link>
          </>
        }
        aside={
          <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/20 backdrop-blur-md">
            <p className="text-[11.5px] font-semibold uppercase tracking-wider text-white/60">Next confirmed visit</p>
            {next ? (
              <button onClick={() => setSelectedId(next.id)} className="mt-2 w-full text-left">
                <span className="block truncate text-[14.5px] font-semibold">Dr. {next.doctors?.profiles?.full_name}</span>
                <span className="block text-[12.5px] text-white/75">
                  {formatDate(next.appointment_date)} · {formatTime(next.appointment_time)}
                </span>
                {next.appointment_otps?.otp && (
                  <span className="mt-3 flex items-center gap-2">
                    <KeyRound className="h-3.5 w-3.5 text-emerald-200" />
                    <span className="font-mono text-[18px] font-semibold tracking-[0.3em]">{next.appointment_otps.otp}</span>
                  </span>
                )}
              </button>
            ) : (
              <p className="mt-2 text-[13.5px] leading-relaxed text-white/80">{upcoming.length ? 'Your visit code appears here once the doctor confirms.' : 'No confirmed visit yet. Book one in a couple of minutes.'}</p>
            )}
          </div>
        }
      />

      {error && <Alert>{error}</Alert>}

      <WelcomeBanner
        storageKey={`docnear-welcome-patient-${user?.id ?? ''}`}
        show={appointments.length === 0}
        title={`Welcome to DocNear, ${firstName}`}
        description="Booking takes about a minute. Here’s how it works:"
        steps={
          <ol className="grid grid-cols-1 gap-2 text-[13px] text-fg-2 sm:grid-cols-3">
            <li className="rounded-md border border-line bg-panel px-3 py-2">
              <span className="font-semibold text-fg">1.</span> Find a doctor by specialty, rating or distance
            </li>
            <li className="rounded-md border border-line bg-panel px-3 py-2">
              <span className="font-semibold text-fg">2.</span> Request an open slot and wait for confirmation
            </li>
            <li className="rounded-md border border-line bg-panel px-3 py-2">
              <span className="font-semibold text-fg">3.</span> Show your 6-digit visit code at the clinic
            </li>
          </ol>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard index={0} label="Upcoming" value={upcoming.length} tone="accent" icon={<CalendarClock className="h-4 w-4" />} footer={<span className="text-xs text-muted">{next ? `Next: ${formatDate(next.appointment_date, { weekday: undefined })} · ${formatTime(next.appointment_time)}` : 'No confirmed visit yet'}</span>} />
        <KpiCard index={1} label="Awaiting confirmation" value={upcoming.filter((a) => a.status === 'pending').length} tone="warning" icon={<CalendarDays className="h-4 w-4" />} footer={<span className="text-xs text-muted">{upcoming.filter((a) => a.status === 'pending').length ? 'Doctors usually reply within a day' : 'Nothing waiting on a doctor'}</span>} />
        <KpiCard index={2} label="Completed visits" value={stats.completed} tone="accent-2" icon={<CheckCircle2 className="h-4 w-4" />} spark={stats.visits} footer={<span className="text-xs text-muted">With {stats.doctors} {stats.doctors === 1 ? 'doctor' : 'doctors'}</span>} />
        <KpiCard index={3} label="Spent on visits" value={stats.spent} tone="info" icon={<Wallet className="h-4 w-4" />} prefix={formatCurrency(0).replace(/[\d.,\s]/g, '')} footer={<span className="text-xs text-muted">Consultation fees, completed visits</span>} />
      </div>

      {appointments.length > 0 && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_360px]">
          <Card className="min-w-0">
            <CardHeader title="Your care over time" description="Appointments per month, last 6 months" />
            <div className="px-3 pb-3 pt-4 sm:px-5">
              <div className="mb-2 px-1">
                <ChartLegend items={[{ name: 'Booked', tone: 'accent' }, { name: 'Completed', tone: 'accent-2' }]} />
              </div>
              <AreaChart
                height={200}
                labels={stats.labels}
                series={[
                  { name: 'Booked', tone: 'accent', values: stats.booked },
                  { name: 'Completed', tone: 'accent-2', values: stats.visits },
                ]}
              />
            </div>
          </Card>
          <Card className="min-w-0">
            <CardHeader title="Care summary" description="All appointments by status" />
            <div className="space-y-5 p-5">
              <Donut
                size={124}
                data={[
                  { name: 'Completed', value: stats.counts.completed, tone: 'accent-2' },
                  { name: 'Confirmed', value: stats.counts.confirmed, tone: 'accent' },
                  { name: 'Pending', value: stats.counts.pending, tone: 'warning' },
                  { name: 'Cancelled / declined', value: stats.counts.cancelled + stats.counts.rejected, tone: 'muted' },
                ]}
              />
              {stats.specialties.length > 0 && (
                <div className="space-y-3 border-t border-line pt-4">
                  <p className="text-xs font-medium uppercase tracking-wider text-faint">Top specialties</p>
                  {stats.specialties.map(([name, n]) => (
                    <Meter key={name} label={name} value={n} max={stats.specialties[0][1]} right={`${n} ${n === 1 ? 'visit' : 'visits'}`} />
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_360px]">
        <Card className="min-w-0 overflow-hidden">
          <CardHeader
            title="Upcoming appointments"
            actions={
              <ButtonLink to="/patient/appointments" variant="ghost" size="sm">
                View all
              </ButtonLink>
            }
          />
          {upcoming.length === 0 ? (
            <EmptyState
              compact
              icon={<CalendarCheck className="h-5 w-5" />}
              title="Nothing scheduled"
              description="Find a doctor and request an open time slot."
              action={
                <ButtonLink to="/doctors" size="sm">
                  Find a doctor
                </ButtonLink>
              }
            />
          ) : (
            <ul className="divide-y divide-line">
              {upcoming.slice(0, 6).map((a) => (
                <li key={a.id}>
                  <button onClick={() => setSelectedId(a.id)} className="group flex w-full items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-subtle/60">
                    <div className="flex w-12 shrink-0 flex-col items-center rounded-md border border-line py-1">
                      <span className="text-[10px] font-medium uppercase text-muted">{formatDate(a.appointment_date, { month: 'short', weekday: undefined, day: undefined, year: undefined })}</span>
                      <span className="text-base font-semibold leading-tight tabular-nums text-fg">{Number(a.appointment_date.slice(8, 10))}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-medium text-fg">Dr. {a.doctors?.profiles?.full_name}</p>
                      <p className="truncate text-xs text-muted">
                        {formatTime(a.appointment_time)} · {a.doctors?.specializations?.name}
                      </p>
                    </div>
                    <StatusBadge status={a.status} />
                    <ChevronRight className="h-4 w-4 shrink-0 text-faint transition-transform group-hover:translate-x-0.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader title="Next visit" />
            {next ? (
              <div className="space-y-4 p-5">
                <div className="flex items-center gap-3">
                  <Avatar name={next.doctors?.profiles?.full_name ?? 'Doctor'} />
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-semibold text-fg">Dr. {next.doctors?.profiles?.full_name}</p>
                    <p className="text-xs text-muted">
                      {formatDate(next.appointment_date)} · {formatTime(next.appointment_time)}
                    </p>
                  </div>
                </div>
                {(next.doctors?.address || next.doctors?.city) && (
                  <p className="flex items-start gap-1.5 text-[13px] text-muted">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    {[next.doctors?.address, next.doctors?.city].filter(Boolean).join(', ')}
                  </p>
                )}
                {next.appointment_otps?.otp && (
                  <div className="relative overflow-hidden rounded-xl border border-accent/20 bg-gradient-to-br from-accent-soft to-success-soft/60 p-3">
                    <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-accent-text">
                      <KeyRound className="h-3.5 w-3.5" /> Visit code
                    </p>
                    <OtpDigits code={next.appointment_otps.otp} />
                  </div>
                )}
                <button onClick={() => setSelectedId(next.id)} className="text-[13px] font-medium text-accent-text hover:underline">
                  View details
                </button>
              </div>
            ) : (
              <p className="px-5 py-6 text-[13px] text-muted">{upcoming.length ? 'Your visit code appears here once the doctor confirms.' : 'No confirmed visit yet.'}</p>
            )}
          </Card>

          <Card>
            <CardHeader title="Book again" description="Doctors you've visited" />
            {recentDoctors.length === 0 ? (
              <p className="px-5 py-6 text-[13px] text-muted">Doctors from completed visits show up here.</p>
            ) : (
              <ul className="divide-y divide-line">
                {recentDoctors.map((a) => (
                  <li key={a.doctor_id} className="flex items-center gap-3 px-5 py-3">
                    <Avatar name={a.doctors?.profiles?.full_name ?? 'Doctor'} size="sm" />
                    <div className="min-w-0 flex-1">
                      <Link to={`/doctors/${a.doctor_id}`} className="block truncate text-[13px] font-medium text-fg hover:text-accent-text">
                        Dr. {a.doctors?.profiles?.full_name}
                      </Link>
                      <p className="text-xs text-muted">Last visit {formatDate(a.appointment_date, { weekday: undefined })}</p>
                    </div>
                    <ButtonLink to={`/doctors/${a.doctor_id}`} size="xs" variant="secondary">
                      Book
                    </ButtonLink>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <PatientAppointmentDrawer appointment={selected} onClose={() => setSelectedId(null)} onChanged={() => void reload()} />
    </div>
  );
}
