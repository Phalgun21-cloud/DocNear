import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Activity, BarChart3, CalendarCheck2, CalendarDays, Check, CheckCircle2, ChevronRight, Clock, Coffee, Eye, History, Inbox, ListChecks, Sparkles, UserCog, Wallet, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { useDoctorAppointments } from '../../hooks/useDoctorAppointments';
import { addDays, formatDate, formatTime, isPastInTimeZone, nowTimeInTimeZone, relativeDay } from '../../lib/dates';
import { friendlyError } from '../../lib/errors';
import { cn, TONES } from '../../lib/styles';
import { patientMeta } from '../../lib/appointments';
import type { DoctorAppointment } from '../../types';
import { Alert, Avatar, Button, ButtonLink, PageLoader, StatusBadge } from '../../components/ui';
import { BarChart, Segmented, Switch } from '../../components/fx';
import { DashGreeting, Panel, PanelLink, SoftEmpty, StackedBar, StatTile } from '../../components/dashboard';
import { acceptanceRate, dailySeries, monthLabel, monthlySeries, shiftMonth, shortDate, showUpRate, statusCounts } from '../../lib/analytics';
import { formatCurrency } from '../../lib/format';
import { DoctorAppointmentDrawer } from '../../components/appointments/DoctorAppointmentDrawer';
import { usePageTitle } from '../../hooks/usePageTitle';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

const statusBar: Record<string, string> = { pending: 'bg-amber-500', confirmed: 'bg-indigo-500', completed: 'bg-teal-500' };

export default function DoctorDashboard() {
  usePageTitle('Overview');
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const { appointments, requests, upcoming, history, todays, today, tz, loading, error, reload, respond, busyId } = useDoctorAppointments();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [toggling, setToggling] = useState(false);
  const [day, setDay] = useState<string | null>(null);
  const [range, setRange] = useState<'next' | 'past'>('next');
  const selected = appointments.find((a) => a.id === selectedId) ?? null;
  const fee = Number(user?.doctor?.consultation_fee ?? 0);
  const activeDay = day ?? today;

  const stats = useMemo(() => {
    const month = today.slice(0, 7);
    const isDone = (a: { status: string }) => a.status === 'completed';
    const completed = monthlySeries(appointments, (a) => a.appointment_date, month, 6, isDone);
    const days = range === 'next' ? Array.from({ length: 14 }, (_, i) => addDays(today, i)) : Array.from({ length: 30 }, (_, i) => addDays(today, i - 30));
    const series =
      range === 'next'
        ? [
            { name: 'Confirmed', className: 'bg-indigo-500', values: dailySeries(appointments, (a) => a.appointment_date, today, 14, (a) => a.status === 'confirmed' || a.status === 'completed') },
            { name: 'Pending', className: 'bg-amber-400', values: dailySeries(appointments, (a) => a.appointment_date, today, 14, (a) => a.status === 'pending') },
          ]
        : [
            { name: 'Completed', className: 'bg-teal-500', values: dailySeries(appointments, (a) => a.appointment_date, days[0], 30, isDone) },
            { name: 'Cancelled / declined', className: 'bg-rose-400', values: dailySeries(appointments, (a) => a.appointment_date, days[0], 30, (a) => a.status === 'cancelled' || a.status === 'rejected') },
          ];
    return {
      thisMonth: completed.values[5],
      lastMonth: completed.values[4],
      newThisWeek: dailySeries(appointments, (a) => a.created_at, addDays(today, -6), 7).reduce((x, y) => x + y, 0),
      chart: days.map((d, i) => ({ label: range === 'next' && i === 0 ? 'Today' : shortDate(d), sub: formatDate(d, { year: undefined }), values: series.map((s) => s.values[i]) })),
      series,
      counts: statusCounts(appointments),
      acceptance: acceptanceRate(appointments),
      showUp: showUpRate(appointments, today),
      prevMonthLabel: monthLabel(shiftMonth(month, -1)),
    };
  }, [appointments, today, range]);

  const week = useMemo(() => {
    const active = appointments.filter((a) => a.status === 'pending' || a.status === 'confirmed' || a.status === 'completed');
    return Array.from({ length: 7 }, (_, i) => addDays(today, i)).map((date) => {
      const items = active.filter((a) => a.appointment_date === date).sort((x, y) => x.appointment_time.localeCompare(y.appointment_time));
      return { date, items, confirmed: items.filter((a) => a.status !== 'pending').length, pending: items.filter((a) => a.status === 'pending').length };
    });
  }, [appointments, today]);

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

  const nowTime = nowTimeInTimeZone(tz);
  const nextToday = todays.find((a) => !isPastInTimeZone(a.appointment_date, a.appointment_time, tz));
  const sortedRequests = [...requests].sort((x, y) => (x.appointment_date + x.appointment_time).localeCompare(y.appointment_date + y.appointment_time));
  const weekConfirmed = upcoming.filter((a) => a.appointment_date >= today && a.appointment_date <= addDays(today, 6)).length;
  const checklist = [
    { done: Boolean(doctor.bio), label: 'Short bio' },
    { done: Boolean(doctor.address), label: 'Clinic address' },
    { done: doctor.latitude != null, label: 'Map location' },
    { done: Boolean(doctor.qualification), label: 'Qualifications' },
  ];
  const done = checklist.filter((c) => c.done).length;
  const dayData = week.find((w) => w.date === activeDay) ?? week[0];
  const lastName = user.profile.full_name.split(' ').slice(-1)[0];

  return (
    <div className="space-y-6">
      <DashGreeting
        eyebrow={formatDate(today, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
        title={`${greeting()}, Dr. ${lastName}`}
        subtitle={
          requests.length
            ? `${requests.length} ${requests.length === 1 ? 'patient is' : 'patients are'} waiting for your reply, and ${todays.length || 'no'} ${todays.length === 1 ? 'visit is' : 'visits are'} booked for today.`
            : `You're all caught up on requests. ${todays.length ? `${todays.length} ${todays.length === 1 ? 'visit' : 'visits'} today.` : 'No visits booked for today.'}`
        }
        actions={
          <>
            <label className={cn('inline-flex h-9 cursor-pointer items-center gap-2.5 rounded-md border px-3 text-[13px] font-medium transition-colors', doctor.is_available ? 'border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-400/20 dark:bg-teal-500/10 dark:text-teal-300' : 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-400/20 dark:bg-amber-500/10 dark:text-amber-300')}>
              <Switch checked={doctor.is_available} disabled={toggling} onChange={(v) => void toggleAvailability(v)} label="Accepting new bookings" />
              {doctor.is_available ? 'Accepting bookings' : 'Bookings paused'}
            </label>
            <ButtonLink to="/doctor/schedule" variant="secondary" icon={<Clock className="h-4 w-4" />}>
              Working hours
            </ButtonLink>
            <ButtonLink to="/doctor/appointments" icon={<CalendarDays className="h-4 w-4" />}>
              Appointments
            </ButtonLink>
          </>
        }
      />

      {error && <Alert>{error}</Alert>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatTile index={0} tone="amber" icon={Inbox} label="Pending requests" value={requests.length} hint={`${stats.newThisWeek} new in the last 7 days`} />
        <StatTile index={1} tone="indigo" icon={CalendarCheck2} label="Visits today" value={todays.length} hint={nextToday ? `Next at ${formatTime(nextToday.appointment_time)}` : `${weekConfirmed} confirmed this week`} />
        <StatTile
          index={2}
          tone="teal"
          icon={CheckCircle2}
          label="Completed this month"
          value={stats.thisMonth}
          progress={stats.lastMonth ? (stats.thisMonth / stats.lastMonth) * 100 : stats.thisMonth ? 100 : 0}
          hint={`${stats.lastMonth} in ${stats.prevMonthLabel}`}
        />
        <StatTile index={3} tone="violet" icon={Wallet} label="Earned this month" value={stats.thisMonth * fee} prefix={formatCurrency(0).replace(/[\d.,\s]/g, '')} hint={`${formatCurrency(fee)} per visit`} />
      </div>

      {/* Requests + week */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Panel
          className="xl:col-span-7"
          title="Booking requests"
          subtitle="Patients are notified as soon as you reply"
          icon={Inbox}
          tone="amber"
          delay={0.1}
          action={requests.length > 0 && <PanelLink to="/doctor/appointments">All requests</PanelLink>}
        >
          {sortedRequests.length === 0 ? (
            <SoftEmpty icon={Sparkles} tone="amber" title="You're all caught up">
              {doctor.is_available ? 'New requests appear here in real time.' : 'Bookings are paused. Switch them on to receive requests.'}
            </SoftEmpty>
          ) : (
            <ul className="divide-y divide-line">
              <AnimatePresence initial={false}>
                {sortedRequests.slice(0, 5).map((a) => (
                  <motion.li key={a.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: 30, transition: { duration: 0.2 } }}>
                    <RequestRow appt={a} today={today} tz={tz} busy={busyId === a.id} onRespond={respond} onOpen={setSelectedId} />
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </Panel>

        <Panel className="xl:col-span-5" title="This week" subtitle="Select a day to see its bookings" icon={CalendarDays} tone="indigo" delay={0.15}>
          <div className="grid grid-cols-7 gap-1 border-b border-line p-2.5" role="tablist" aria-label="Days this week">
            {week.map((w) => {
              const active = w.date === activeDay;
              return (
                <button key={w.date} role="tab" aria-selected={active} onClick={() => setDay(w.date)} className={cn('relative flex flex-col items-center rounded-xl py-2 transition-colors', active ? 'text-white' : 'text-fg-2 hover:bg-subtle')}>
                  {active && <motion.span layoutId="week-day" className="absolute inset-0 rounded-xl bg-indigo-500 shadow-[0_8px_18px_-8px_rgb(99_102_241/0.9)]" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
                  <span className={cn('relative text-[10.5px] font-semibold uppercase', active ? 'text-white/80' : 'text-faint')}>{w.date === today ? 'Today' : formatDate(w.date, { weekday: 'short', month: undefined, day: undefined, year: undefined })}</span>
                  <span className="relative font-display text-[17px] font-bold tabular-nums">{Number(w.date.slice(8, 10))}</span>
                  <span className="relative mt-0.5 flex h-1.5 gap-0.5">
                    {w.confirmed > 0 && <span className={cn('h-1.5 w-1.5 rounded-full', active ? 'bg-white' : 'bg-indigo-500')} />}
                    {w.pending > 0 && <span className={cn('h-1.5 w-1.5 rounded-full', active ? 'bg-amber-200' : 'bg-amber-500')} />}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="px-3 py-3">
            <p className="mb-1.5 flex justify-between px-2 text-[12px] font-medium text-muted">
              <span>{formatDate(dayData.date, { weekday: 'long', month: 'long', day: 'numeric', year: undefined })}</span>
              <span>
                {dayData.items.length} {dayData.items.length === 1 ? 'booking' : 'bookings'}
              </span>
            </p>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={dayData.date} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}>
                {dayData.items.length === 0 ? (
                  <div className="flex flex-col items-center py-8 text-center">
                    <Coffee className="h-6 w-6 text-faint" />
                    <p className="mt-2 text-[13px] font-medium text-fg">A free day</p>
                    <p className="text-[12.5px] text-muted">Nothing booked yet.</p>
                  </div>
                ) : (
                  <ol className="space-y-1">
                    {dayData.items.map((a, i) => {
                      const isToday = a.appointment_date === today;
                      const past = isToday && a.appointment_time.slice(0, 5) <= nowTime;
                      const showNow = isToday && !past && (i === 0 || dayData.items[i - 1].appointment_time.slice(0, 5) <= nowTime);
                      return (
                        <li key={a.id}>
                          {showNow && (
                            <div className="my-1 flex items-center gap-2 px-2 text-[10.5px] font-semibold uppercase tracking-wider text-rose-500">
                              <span className="h-1.5 w-1.5 rounded-full bg-rose-500" /> Now <span className="h-px flex-1 bg-rose-500/40" />
                            </div>
                          )}
                          <button onClick={() => setSelectedId(a.id)} className={cn('group flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-subtle', past && 'opacity-55')}>
                            <span className="w-[62px] shrink-0 text-right text-[12.5px] font-semibold tabular-nums text-fg">{formatTime(a.appointment_time)}</span>
                            <span className={cn('h-9 w-1 shrink-0 rounded-full', statusBar[a.status])} aria-hidden />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[13.5px] font-medium text-fg">{a.patients?.profiles?.full_name ?? 'Patient'}</span>
                              <span className="block truncate text-[12px] text-muted">{a.symptoms || 'No reason given'}</span>
                            </span>
                            {a.status === 'pending' ? <StatusBadge status="pending" /> : <ChevronRight className="h-4 w-4 shrink-0 text-faint transition-transform group-hover:translate-x-0.5" />}
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </Panel>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Panel
          className="xl:col-span-7"
          title={range === 'next' ? 'Bookings ahead' : 'Visit outcomes'}
          subtitle={range === 'next' ? 'Confirmed and pending per day, next 14 days' : 'Completed vs cancelled per day, last 30 days'}
          icon={BarChart3}
          tone="indigo"
          delay={0.2}
          bodyClassName="px-5 pb-4 pt-5"
          action={
            <Segmented
              id="dash-range"
              label="Chart range"
              value={range}
              onChange={setRange}
              options={[
                { value: 'next', label: '14 days ahead' },
                { value: 'past', label: 'Last 30 days' },
              ]}
            />
          }
        >
          <BarChart key={range} height={200} data={stats.chart} series={stats.series} />
        </Panel>

        <Panel className="xl:col-span-5" title="Practice performance" subtitle={`${appointments.length} appointments to date`} icon={Activity} tone="teal" delay={0.25} bodyClassName="space-y-5 p-5">
          <StackedBar
            items={[
              { label: 'Completed', value: stats.counts.completed, tone: 'teal' },
              { label: 'Confirmed', value: stats.counts.confirmed, tone: 'indigo' },
              { label: 'Pending', value: stats.counts.pending, tone: 'amber' },
              { label: 'Cancelled', value: stats.counts.cancelled, tone: 'slate' },
              { label: 'Declined', value: stats.counts.rejected, tone: 'rose' },
            ]}
          />
          <div className="grid grid-cols-2 gap-3 border-t border-line pt-4">
            {[
              { t: 'Acceptance rate', s: 'Requests you accepted', v: stats.acceptance, tone: 'indigo' as const },
              { t: 'Show-up rate', s: 'Patients who attended', v: stats.showUp, tone: 'teal' as const },
            ].map((m) => (
              <div key={m.t} className={cn('rounded-xl border p-3', TONES[m.tone].soft, TONES[m.tone].border)}>
                <p className="text-[12.5px] font-medium text-fg-2">{m.t}</p>
                <p className="mt-1 font-display text-[24px] font-bold leading-none text-fg">{m.v == null ? '–' : `${Math.round(m.v)}%`}</p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/70 dark:bg-white/10">
                  <div className={cn('h-full rounded-full transition-[width] duration-700', TONES[m.tone].solid)} style={{ width: `${m.v ?? 0}%` }} />
                </div>
                <p className="mt-1.5 text-[11.5px] text-muted">{m.s}</p>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      {/* History + profile */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Panel className="xl:col-span-7" title="Recent activity" subtitle="Latest finished, cancelled and declined appointments" icon={History} tone="sky" delay={0.3} action={history.length > 0 && <PanelLink to="/doctor/appointments">History</PanelLink>}>
          {history.length === 0 ? (
            <SoftEmpty icon={History} tone="sky" title="No history yet">
              Completed and cancelled visits appear here.
            </SoftEmpty>
          ) : (
            <ul className="divide-y divide-line">
              {history.slice(0, 5).map((a) => (
                <li key={a.id}>
                  <button onClick={() => setSelectedId(a.id)} className="flex w-full items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-subtle/60">
                    <Avatar name={a.patients?.profiles?.full_name ?? 'Patient'} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-semibold text-fg">{a.patients?.profiles?.full_name ?? 'Patient'}</span>
                      <span className="block truncate text-[12px] text-muted">{a.doctor_notes || a.symptoms || 'No notes'}</span>
                    </span>
                    <span className="hidden shrink-0 text-right text-[12px] text-muted sm:block">{formatDate(a.appointment_date, { year: undefined })}</span>
                    <StatusBadge status={a.status} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel className="xl:col-span-5" title="Practice profile" subtitle={`${done} of ${checklist.length} sections complete`} icon={UserCog} tone="violet" delay={0.35} bodyClassName="p-5">
          <div className="h-2 overflow-hidden rounded-full bg-subtle">
            <div className="h-full rounded-full bg-violet-500 transition-[width] duration-700" style={{ width: `${(done / checklist.length) * 100}%` }} />
          </div>
          <ul className="mt-4 grid grid-cols-2 gap-2">
            {checklist.map((c) => (
              <li key={c.label} className={cn('flex items-center gap-2 rounded-lg px-2.5 py-2 text-[12.5px]', c.done ? 'text-fg-2' : 'bg-subtle/70 text-muted')}>
                <span className={cn('flex h-4 w-4 shrink-0 items-center justify-center rounded-full', c.done ? 'bg-teal-500 text-white' : 'border border-line-strong')}>{c.done && <Check className="h-2.5 w-2.5" strokeWidth={3} />}</span>
                {c.label}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[12.5px] text-muted">{done < checklist.length ? 'Complete profiles rank higher and earn patients’ trust.' : 'Your profile is complete. Patients can see everything they need.'}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <ButtonLink to="/doctor/profile" size="sm" icon={<ListChecks className="h-3.5 w-3.5" />}>
              Edit profile
            </ButtonLink>
            <ButtonLink to={`/doctors/${user.id}`} size="sm" variant="secondary" icon={<Eye className="h-3.5 w-3.5" />}>
              View as patient
            </ButtonLink>
          </div>
        </Panel>
      </div>

      <DoctorAppointmentDrawer appointment={selected} today={today} tz={tz} busy={busyId === selectedId} onRespond={respond} onClose={() => setSelectedId(null)} onChanged={() => void reload()} />
    </div>
  );
}

function RequestRow({ appt: a, today, tz, busy, onRespond, onOpen }: { appt: DoctorAppointment; today: string; tz: string; busy: boolean; onRespond: (id: string, accept: boolean) => Promise<boolean>; onOpen: (id: string) => void }) {
  const passed = isPastInTimeZone(a.appointment_date, a.appointment_time, tz);
  const name = a.patients?.profiles?.full_name ?? 'Patient';
  return (
    <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
      <button onClick={() => onOpen(a.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <Avatar name={name} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-2">
            <span className="truncate text-[14px] font-semibold text-fg hover:text-accent-text">{name}</span>
            <span className="truncate text-[12px] text-muted">{patientMeta(a, today)}</span>
          </span>
          <span className="block truncate text-[12.5px] text-fg-2">{a.symptoms || 'No reason given'}</span>
          <span className={cn('mt-0.5 block text-[12px] tabular-nums', passed ? 'font-medium text-rose-600 dark:text-rose-400' : 'text-muted')}>
            {passed ? 'Requested time has passed' : `${formatDate(a.appointment_date, { year: undefined })} · ${formatTime(a.appointment_time)} · ${relativeDay(a.appointment_date, today)}`}
          </span>
        </span>
      </button>
      <div className="flex shrink-0 gap-1.5 pl-[52px] sm:pl-0">
        <Button size="sm" variant="secondary" disabled={busy} onClick={() => void onRespond(a.id, false)} icon={<X className="h-3.5 w-3.5" />}>
          Decline
        </Button>
        {!passed && (
          <Button size="sm" variant="success" loading={busy} onClick={() => void onRespond(a.id, true)} icon={<Check className="h-3.5 w-3.5" />}>
            Accept
          </Button>
        )}
      </div>
    </div>
  );
}

