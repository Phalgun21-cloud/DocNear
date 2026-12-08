import { useMemo, useState } from 'react';
import { Check, ChevronRight, Inbox, Search, X, CalendarDays as CalendarDaysIcon } from 'lucide-react';
import { useDoctorAppointments } from '../../hooks/useDoctorAppointments';
import { formatDate, formatTime, isPastInTimeZone } from '../../lib/dates';
import { patientMeta } from '../../lib/appointments';
import { cn } from '../../lib/styles';
import { Alert, Avatar, Badge, Button, Card, EmptyState, PageLoader, StatusBadge } from '../../components/ui';
import { PageHeader, Tabs } from '../../components/fx';
import { DoctorAppointmentDrawer } from '../../components/appointments/DoctorAppointmentDrawer';
import { usePageTitle } from '../../hooks/usePageTitle';

type Tab = 'requests' | 'upcoming' | 'history' | 'all';

export default function DoctorAppointments() {
  usePageTitle('Appointments');
  const { appointments, requests, upcoming, history, today, tz, loading, error, reload, respond, busyId } = useDoctorAppointments();
  const [tab, setTab] = useState<Tab>('requests');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = appointments.find((a) => a.id === selectedId) ?? null;

  const rows = useMemo(() => {
    const base = tab === 'requests' ? requests : tab === 'upcoming' ? upcoming : tab === 'history' ? history : appointments;
    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter((a) => [a.patients?.profiles?.full_name, a.patients?.profiles?.email, a.symptoms].some((v) => v?.toLowerCase().includes(q)));
  }, [tab, requests, upcoming, history, appointments, query]);

  if (loading) return <PageLoader />;

  return (
    <div>
      <PageHeader icon={CalendarDaysIcon} title="Appointments" description="Requests, confirmed visits and history. Select a row for details, visit completion and cancellation." />
      {error && (
        <div className="mb-4">
          <Alert>{error}</Alert>
        </div>
      )}

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 px-4 pt-2 sm:flex-row sm:items-center sm:justify-between">
          <Tabs
            id="doctor-appointments"
            value={tab}
            onChange={setTab}
            className="border-b-0"
            tabs={[
              { value: 'requests', label: 'Requests', count: requests.length },
              { value: 'upcoming', label: 'Confirmed', count: upcoming.length },
              { value: 'history', label: 'History', count: history.length },
              { value: 'all', label: 'All', count: appointments.length },
            ]}
          />
          <div className="relative pb-2 sm:w-64 sm:pb-0">
            <Search className="pointer-events-none absolute left-3 top-[18px] h-4 w-4 -translate-y-1/2 text-faint sm:top-1/2" />
            <label htmlFor="doc-appt-search" className="sr-only">
              Filter appointments
            </label>
            <input id="doc-appt-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter by patient or reason" className="input h-8 pl-9 text-[13px]" />
          </div>
        </div>
        <div className="overflow-x-auto border-t border-line">
          <table className="w-full min-w-[680px]">
            <thead>
              <tr>
                <th className="th">Patient</th>
                <th className="th">Date & time</th>
                <th className="th hidden lg:table-cell">Reason</th>
                <th className="th">Status</th>
                <th className="th text-right">Actions</th>
                <th className="th w-8" aria-label="Open" />
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <EmptyState compact icon={<Inbox className="h-5 w-5" />} title={query ? 'No matching appointments' : tab === 'requests' ? 'No pending requests' : 'Nothing here yet'} />
                  </td>
                </tr>
              ) : (
                rows.map((a) => {
                  const passed = isPastInTimeZone(a.appointment_date, a.appointment_time, tz);
                  const isToday = a.appointment_date === today && a.status === 'confirmed';
                  return (
                    <tr
                      key={a.id}
                      tabIndex={0}
                      onClick={() => setSelectedId(a.id)}
                      onKeyDown={(e) => e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setSelectedId(a.id))}
                      className={cn('group cursor-pointer outline-none transition-colors hover:bg-subtle/70 focus-visible:bg-subtle', selectedId === a.id && 'bg-accent-soft/50', (a.status === 'cancelled' || a.status === 'rejected') && 'opacity-70')}
                    >
                      <td className="td">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={a.patients?.profiles?.full_name ?? 'Patient'} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-fg">{a.patients?.profiles?.full_name}</p>
                            <p className="truncate text-xs text-muted">{patientMeta(a, today) || 'Patient'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="td">
                        <p className="flex items-center gap-1.5 text-fg">
                          {formatDate(a.appointment_date)}
                          {isToday && <Badge tone="accent">Today</Badge>}
                        </p>
                        <p className="text-xs tabular-nums text-muted">{formatTime(a.appointment_time)}</p>
                      </td>
                      <td className="td hidden max-w-[240px] truncate text-muted lg:table-cell">{a.symptoms || '—'}</td>
                      <td className="td">
                        <StatusBadge status={a.status} />
                      </td>
                      <td className="td" onClick={(e) => e.stopPropagation()}>
                        <div className="flex justify-end gap-1.5">
                          {a.status === 'pending' ? (
                            <>
                              <Button size="xs" variant="secondary" disabled={busyId === a.id} onClick={() => void respond(a.id, false)} icon={<X className="h-3.5 w-3.5" />}>
                                Decline
                              </Button>
                              {!passed && (
                                <Button size="xs" loading={busyId === a.id} onClick={() => void respond(a.id, true)} icon={<Check className="h-3.5 w-3.5" />}>
                                  Accept
                                </Button>
                              )}
                            </>
                          ) : a.status === 'confirmed' ? (
                            <Button size="xs" variant="secondary" onClick={() => setSelectedId(a.id)}>
                              {a.appointment_date <= today ? 'Complete visit' : 'Manage'}
                            </Button>
                          ) : (
                            <span className="text-xs text-faint">—</span>
                          )}
                        </div>
                      </td>
                      <td className="td pr-3 text-faint">
                        <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:text-fg" />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <DoctorAppointmentDrawer appointment={selected} today={today} tz={tz} busy={busyId === selectedId} onRespond={respond} onClose={() => setSelectedId(null)} onChanged={() => void reload()} />
    </div>
  );
}
