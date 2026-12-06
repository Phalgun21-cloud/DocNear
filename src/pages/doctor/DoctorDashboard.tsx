import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, CalendarDays, Check, CheckCircle2, ChevronRight, Clock, Inbox, Wallet, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { useDoctorAppointments } from '../../hooks/useDoctorAppointments';
import { addDays, formatDate, formatTime, isPastInTimeZone } from '../../lib/dates';
import { friendlyError } from '../../lib/errors';
import { heroButton } from '../../lib/styles';
import { patientMeta } from '../../lib/appointments';
import { Alert, Avatar, Button, ButtonLink, Card, CardHeader, EmptyState, PageLoader } from '../../components/ui';
import { Segmented, Switch } from '../../components/fx';
import { DashboardHero } from '../../components/DashboardHero';
import { AreaChart, ChartLegend, Donut, KpiCard, ProgressRing, TrendBadge } from '../../components/charts';
import { acceptanceRate, dailySeries, monthLabel, monthlySeries, shiftMonth, shortDate, showUpRate, statusCounts } from '../../lib/analytics';
import { formatCurrency } from '../../lib/format';
import { DoctorAppointmentDrawer } from '../../components/appointments/DoctorAppointmentDrawer';
import { WelcomeBanner } from '../../components/WelcomeBanner';
import { usePageTitle } from '../../hooks/usePageTitle';

export default function DoctorDashboard() {
  usePageTitle('Overview');
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const { appointments, requests, todays, today, tz, loading, error, reload, respond, busyId } = useDoctorAppointments();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [toggling, setToggling] = useState(false);
  const selected = appointments.find((a) => a.id === selectedId) ?? null;

  const [range, setRange] = useState<'next' | 'past'>('next');
  const fee = Number(user?.doctor?.consultation_fee ?? 0);

  const stats = useMemo(() => {
    const month = today.slice(0, 7);
    const isDone = (a: { status: string }) => a.status === 'completed';
    const completed = monthlySeries(appointments, (a) => a.appointment_date, month, 6, isDone);
    const thisMonth = completed.values[5];
    const lastMonth = completed.values[4];
    const weekStart = addDays(today, -6);
    const newRequests = dailySeries(appointments, (a) => a.created_at, weekStart, 7);
    const prevWeekRequests = dailySeries(appointments, (a) => a.created_at, addDays(today, -13), 7).reduce((x, y) => x + y, 0);
    const nextDays = Array.from({ length: 14 }, (_, i) => addDays(today, i));
    const pastDays = Array.from({ length: 30 }, (_, i) => addDays(today, i - 30));
    const outlook =
      range === 'next'
        ? {
            labels: nextDays.map((d, i) => (i === 0 ? 'Today' : shortDate(d))),
            series: [
              { name: 'Booked', tone: 'accent' as const, values: dailySeries(appointments, (a) => a.appointment_date, today, 14, (a) => a.status === 'confirmed' || a.status === 'completed') },
              { name: 'Pending', tone: 'warning' as const, values: dailySeries(appointments, (a) => a.appointment_date, today, 14, (a) => a.status === 'pending') },
            ],
          }
        : {
            labels: pastDays.map(shortDate),
            series: [
              { name: 'Completed', tone: 'accent-2' as const, values: dailySeries(appointments, (a) => a.appointment_date, pastDays[0], 30, isDone) },
              { name: 'Cancelled / declined', tone: 'danger' as const, values: dailySeries(appointments, (a) => a.appointment_date, pastDays[0], 30, (a) => a.status === 'cancelled' || a.status === 'rejected') },
            ],
          };
    return {
      completed,
      thisMonth,
      lastMonth,
      newRequests,
      weekRequests: newRequests.reduce((x, y) => x + y, 0),
      prevWeekRequests,
      outlook,
      counts: statusCounts(appointments),
      acceptance: acceptanceRate(appointments),
      showUp: showUpRate(appointments, today),
      prevMonthLabel: monthLabel(shiftMonth(month, -1)),
    };
  }, [appointments, today, range]);

  const doctor = user?.doctor;
  if (!user || !doctor || loading) return <PageLoader />;

  const toggleAvailability = async (next: boolean) => {
    setToggling(true);
    const { error: err } = await supabase.from('doctors').update({ is_available: next }).eq('id', user.id);
    if (err) toast.error(friendlyError(err));
    else {
      await refreshUser();
      toast.success(next ? 'You are accepting new bookings.' : 'New bookings are paused.');
    }
    setToggling(false);
  };

  const nextToday = todays.find((a) => !isPastInTimeZone(a.appointment_date, a.appointment_time, tz));
  const checklist = [
    { done: Boolean(doctor.bio), label: 'Add a short bio' },
    { done: Boolean(doctor.address), label: 'Add your clinic address' },
    { done: doctor.latitude != null, label: 'Pin your location for “Near me”' },
    { done: Boolean(doctor.qualification), label: 'List your qualifications' },
  ];
  const remaining = checklist.filter((c) => !c.done);

  return (
    <div className="space-y-6">
      <DashboardHero
        eyebrow={
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
            {formatDate(today, { weekday: 'long', month: 'long', day: 'numeric', year: undefined })}
          </>
        }
        title={`Good day, Dr. ${user.profile.full_name.split(' ').slice(-1)[0]}`}
        description={
          requests.length
            ? `${requests.length} ${requests.length === 1 ? 'request is' : 'requests are'} waiting for you, and ${todays.length} ${todays.length === 1 ? 'visit is' : 'visits are'} on today’s agenda.`
            : `You’re all caught up. ${todays.length ? `${todays.length} ${todays.length === 1 ? 'visit is' : 'visits are'} on today’s agenda.` : 'No visits on today’s agenda yet.'}`
        }
        actions={
          <>
            <label className="inline-flex h-10 cursor-pointer items-center gap-2.5 rounded-xl bg-white/15 px-3.5 text-[13px] font-semibold ring-1 ring-white/25 backdrop-blur">
              <Switch checked={doctor.is_available} disabled={toggling} onChange={(v) => void toggleAvailability(v)} label="Accepting new bookings" />
              {doctor.is_available ? 'Accepting bookings' : 'Bookings paused'}
            </label>
            <Link to="/doctor/appointments" className={heroButton.primary}>
              <CalendarDays className="h-4 w-4" /> Appointments
            </Link>
            <Link to="/doctor/schedule" className={heroButton.ghost}>
              <Clock className="h-4 w-4" /> Working hours
            </Link>
          </>
        }
        aside={
          <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/20 backdrop-blur-md">
            <p className="text-[11.5px] font-semibold uppercase tracking-wider text-white/60">Next up today</p>
            {nextToday ? (
              <button onClick={() => setSelectedId(nextToday.id)} className="mt-2 flex w-full items-center gap-3 text-left">
                <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-white text-blue-700">
                  <span className="text-[13px] font-bold leading-none tabular-nums">{formatTime(nextToday.appointment_time).split(' ')[0]}</span>
                  <span className="text-[9px] font-semibold uppercase">{formatTime(nextToday.appointment_time).split(' ')[1] ?? ''}</span>
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-semibold">{nextToday.patients?.profiles?.full_name ?? 'Patient'}</span>
                  <span className="block truncate text-[12px] text-white/70">{nextToday.symptoms || 'No reason given'}</span>
                </span>
              </button>
            ) : (
              <p className="mt-2 text-[13.5px] text-white/80">Nothing else scheduled for today.</p>
            )}
            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-white/15 pt-3">
              <div>
                <p className="font-display text-[22px] font-bold tabular-nums">{requests.length}</p>
                <p className="text-[11.5px] text-white/65">Waiting</p>
              </div>
              <div>
                <p className="font-display text-[22px] font-bold tabular-nums">{todays.length}</p>
                <p className="text-[11.5px] text-white/65">Today</p>
              </div>
            </div>
          </div>
        }
      />

      {error && <Alert>{error}</Alert>}

      <WelcomeBanner
        storageKey={`docnear-welcome-doctor-${user.id}`}
        show={remaining.length > 0}
        title="Welcome to DocNear — let’s get your practice ready"
        description="You’re already listed with default hours (Mon–Fri, 9:00–17:00). A complete profile ranks better and earns patients’ trust."
        steps={
          <div className="flex flex-wrap gap-2">
            <ButtonLink to="/doctor/profile" size="sm">
              Complete your profile
            </ButtonLink>
            <ButtonLink to="/doctor/schedule" size="sm" variant="secondary">
              Review working hours
            </ButtonLink>
            <ButtonLink to={`/doctors/${user.id}`} size="sm" variant="ghost">
              Preview public profile
            </ButtonLink>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          index={0}
          label="Pending requests"
          value={requests.length}
          tone={requests.length ? 'warning' : 'accent'}
          icon={<Inbox className="h-4 w-4" />}
          spark={stats.newRequests}
          footer={<TrendBadge current={stats.weekRequests} previous={stats.prevWeekRequests} suffix={`${stats.weekRequests} new this week`} />}
        />
        <KpiCard
          index={1}
          label="Today's visits"
          value={todays.length}
          tone="info"
          icon={<CalendarCheck className="h-4 w-4" />}
          footer={<span className="text-xs text-muted">{nextToday ? `Next at ${formatTime(nextToday.appointment_time)} · ${nextToday.patients?.profiles?.full_name ?? 'Patient'}` : todays.length ? 'All of today’s visits are done' : 'Nothing scheduled today'}</span>}
        />
        <KpiCard
          index={2}
          label="Completed this month"
          value={stats.thisMonth}
          tone="accent-2"
          icon={<CheckCircle2 className="h-4 w-4" />}
          spark={stats.completed.values}
          footer={<TrendBadge current={stats.thisMonth} previous={stats.lastMonth} suffix={`vs ${stats.prevMonthLabel}`} />}
        />
        <KpiCard
          index={3}
          label="Est. earnings this month"
          value={stats.thisMonth * fee}
          tone="accent"
          icon={<Wallet className="h-4 w-4" />}
          prefix={formatCurrency(0).replace(/[\d.,\s]/g, '')}
          footer={<TrendBadge current={stats.thisMonth * fee} previous={stats.lastMonth * fee} suffix={`at ${formatCurrency(fee)} per visit`} />}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_340px]">
        <Card className="min-w-0">
          <CardHeader
            title={range === 'next' ? 'Bookings outlook' : 'Visit outcomes'}
            description={range === 'next' ? 'Booked and pending appointments for the next 14 days' : 'Completed vs cancelled or declined over the last 30 days'}
            actions={
              <Segmented
                id="dash-range"
                label="Chart range"
                value={range}
                onChange={setRange}
                options={[
                  { value: 'next', label: 'Next 14 days' },
                  { value: 'past', label: 'Last 30 days' },
                ]}
              />
            }
          />
          <div className="px-3 pb-3 pt-4 sm:px-5">
            <div className="mb-2 px-1">
              <ChartLegend items={stats.outlook.series} />
            </div>
            <AreaChart key={range} labels={stats.outlook.labels} series={stats.outlook.series} />
          </div>
        </Card>

        <Card className="min-w-0">
          <CardHeader title="Practice health" description="All-time appointment mix" />
          <div className="space-y-5 p-5">
            <Donut
              size={132}
              data={[
                { name: 'Completed', value: stats.counts.completed, tone: 'accent-2' },
                { name: 'Confirmed', value: stats.counts.confirmed, tone: 'accent' },
                { name: 'Pending', value: stats.counts.pending, tone: 'warning' },
                { name: 'Cancelled', value: stats.counts.cancelled, tone: 'muted' },
                { name: 'Declined', value: stats.counts.rejected, tone: 'danger' },
              ]}
            />
            <div className="grid grid-cols-2 gap-3 border-t border-line pt-4">
              <div className="flex items-center gap-3">
                <ProgressRing value={stats.acceptance ?? 0} size={52} thickness={6} label={stats.acceptance == null ? '—' : undefined} />
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-fg">Acceptance</p>
                  <p className="text-xs text-muted">of answered</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <ProgressRing value={stats.showUp ?? 0} size={52} thickness={6} label={stats.showUp == null ? '—' : undefined} />
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-fg">Show-up</p>
                  <p className="text-xs text-muted">past visits</p>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_340px]">
        <Card className="min-w-0 overflow-hidden">
          <CardHeader
            title="Pending requests"
            description="Respond quickly. Patients are notified instantly."
            actions={
              <ButtonLink to="/doctor/appointments" variant="ghost" size="sm">
                View all
              </ButtonLink>
            }
          />
          {requests.length === 0 ? (
            <EmptyState compact icon={<Inbox className="h-5 w-5" />} title="No pending requests" description={doctor.is_available ? 'New requests appear here in real time.' : 'Bookings are paused. Turn them on to receive requests.'} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px]">
                <thead>
                  <tr>
                    <th className="th">Patient</th>
                    <th className="th">Requested time</th>
                    <th className="th hidden lg:table-cell">Reason</th>
                    <th className="th text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.slice(0, 6).map((a) => {
                    const passed = isPastInTimeZone(a.appointment_date, a.appointment_time, tz);
                    return (
                      <tr key={a.id} className="transition-colors hover:bg-subtle/60">
                        <td className="td">
                          <button onClick={() => setSelectedId(a.id)} className="flex items-center gap-2.5 text-left">
                            <Avatar name={a.patients?.profiles?.full_name ?? 'Patient'} size="sm" />
                            <span className="min-w-0">
                              <span className="block truncate font-medium text-fg hover:text-accent-text">{a.patients?.profiles?.full_name}</span>
                              <span className="block truncate text-xs text-muted">{patientMeta(a, today) || 'Patient'}</span>
                            </span>
                          </button>
                        </td>
                        <td className="td">
                          <p className="text-fg">{formatDate(a.appointment_date)}</p>
                          <p className={`text-xs tabular-nums ${passed ? 'text-danger-text' : 'text-muted'}`}>{passed ? 'Time passed' : formatTime(a.appointment_time)}</p>
                        </td>
                        <td className="td hidden max-w-[220px] truncate text-muted lg:table-cell">{a.symptoms || '—'}</td>
                        <td className="td">
                          <div className="flex justify-end gap-1.5">
                            <Button size="xs" variant="secondary" disabled={busyId === a.id} onClick={() => void respond(a.id, false)} icon={<X className="h-3.5 w-3.5" />}>
                              Decline
                            </Button>
                            {!passed && (
                              <Button size="xs" loading={busyId === a.id} onClick={() => void respond(a.id, true)} icon={<Check className="h-3.5 w-3.5" />}>
                                Accept
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="min-w-0 space-y-6">
        <Card className="min-w-0">
          <CardHeader
            title="Today's agenda"
            actions={
              <ButtonLink to="/doctor/schedule" variant="ghost" size="sm" icon={<Clock className="h-3.5 w-3.5" />}>
                Hours
              </ButtonLink>
            }
          />
          {todays.length === 0 ? (
            <p className="px-5 py-8 text-center text-[13px] text-muted">No confirmed visits today.</p>
          ) : (
            <ol className="relative space-y-0 px-5 py-3">
              {todays.map((a, i) => {
                const past = isPastInTimeZone(a.appointment_date, a.appointment_time, tz);
                return (
                  <li key={a.id} className="relative flex gap-3 pb-4 last:pb-1">
                    {i < todays.length - 1 && <span className="absolute left-[27px] top-6 h-full w-px bg-line" aria-hidden />}
                    <span className={`w-[52px] shrink-0 pt-0.5 text-right text-xs tabular-nums ${past ? 'text-faint' : 'font-medium text-fg'}`}>{formatTime(a.appointment_time)}</span>
                    <button onClick={() => setSelectedId(a.id)} className="min-w-0 flex-1 rounded-md border border-line px-3 py-2 text-left transition-colors hover:bg-subtle">
                      <p className="truncate text-[13px] font-medium text-fg">{a.patients?.profiles?.full_name}</p>
                      <p className="truncate text-xs text-muted">{a.symptoms || 'No reason given'}</p>
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
        </Card>
        <Card className="min-w-0">
          <CardHeader title="Profile strength" description={remaining.length ? `${checklist.length - remaining.length} of ${checklist.length} complete` : 'Your profile is complete'} />
          <div className="p-5">
            <div className="h-1.5 overflow-hidden rounded-full bg-subtle">
              <div className="h-full rounded-full bg-accent transition-all duration-700" style={{ width: `${((checklist.length - remaining.length) / checklist.length) * 100}%` }} />
            </div>
            <ul className="mt-4 space-y-2">
              {checklist.map((c) => (
                <li key={c.label} className="flex items-center gap-2 text-[13px]">
                  <span className={`flex h-4 w-4 items-center justify-center rounded-full ${c.done ? 'bg-success text-white' : 'border border-line-strong'}`}>{c.done && <Check className="h-2.5 w-2.5" strokeWidth={3} />}</span>
                  <span className={c.done ? 'text-muted line-through' : 'text-fg'}>{c.label}</span>
                </li>
              ))}
            </ul>
            {remaining.length > 0 && (
              <Link to="/doctor/profile" className="mt-4 inline-flex items-center gap-1 text-[13px] font-medium text-accent-text hover:underline">
                Complete profile <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </Card>
        </div>
      </div>

      <DoctorAppointmentDrawer appointment={selected} today={today} tz={tz} busy={busyId === selectedId} onRespond={respond} onClose={() => setSelectedId(null)} onChanged={() => void reload()} />
    </div>
  );
}
