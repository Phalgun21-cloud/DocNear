import { useMemo, useState } from 'react';
import { CalendarX2, ChevronRight, Search, CalendarDays as CalendarDaysIcon } from 'lucide-react';
import { usePatientAppointments } from '../../hooks/usePatientAppointments';
import { formatDate, formatTime } from '../../lib/dates';
import { formatCurrency } from '../../lib/format';
import { cn } from '../../lib/styles';
import { Alert, Avatar, ButtonLink, Card, EmptyState, PageLoader, StatusBadge } from '../../components/ui';
import { OtpDigits, PageHeader, Tabs } from '../../components/fx';
import { PatientAppointmentDrawer } from '../../components/appointments/PatientAppointmentDrawer';
import { usePageTitle } from '../../hooks/usePageTitle';

type Tab = 'upcoming' | 'past' | 'all';

export default function PatientAppointments() {
  usePageTitle('Appointments');
  const { appointments, upcoming, past, loading, error, reload } = usePatientAppointments();
  const [tab, setTab] = useState<Tab>('upcoming');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = appointments.find((a) => a.id === selectedId) ?? null;

  const rows = useMemo(() => {
    const base = tab === 'upcoming' ? upcoming : tab === 'past' ? past : appointments;
    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter((a) => [a.doctors?.profiles?.full_name, a.doctors?.specializations?.name, a.symptoms].some((v) => v?.toLowerCase().includes(q)));
  }, [tab, upcoming, past, appointments, query]);

  if (loading) return <PageLoader />;

  return (
    <div>
      <PageHeader icon={CalendarDaysIcon}
        title="Appointments"
        description="All your visits in one place. Select an appointment for details and actions."
        actions={
          <ButtonLink to="/doctors" icon={<Search className="h-4 w-4" />}>
            Book appointment
          </ButtonLink>
        }
      />
      {error && (
        <div className="mb-4">
          <Alert>{error}</Alert>
        </div>
      )}

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 px-4 pt-2 sm:flex-row sm:items-center sm:justify-between">
          <Tabs
            id="patient-appointments"
            value={tab}
            onChange={setTab}
            className="border-b-0"
            tabs={[
              { value: 'upcoming', label: 'Upcoming', count: upcoming.length },
              { value: 'past', label: 'Past', count: past.length },
              { value: 'all', label: 'All', count: appointments.length },
            ]}
          />
          <div className="relative pb-2 sm:w-64 sm:pb-0">
            <Search className="pointer-events-none absolute left-3 top-[18px] h-4 w-4 -translate-y-1/2 text-faint sm:top-1/2" />
            <label htmlFor="appt-search" className="sr-only">
              Filter appointments
            </label>
            <input id="appt-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter by doctor or reason" className="input h-8 pl-9 text-[13px]" />
          </div>
        </div>
        <div className="overflow-x-auto border-t border-line">
          <table className="w-full min-w-[620px]">
            <thead>
              <tr>
                <th className="th">Doctor</th>
                <th className="th">Date & time</th>
                <th className="th hidden lg:table-cell">Reason</th>
                <th className="th">Status</th>
                <th className="th hidden md:table-cell">Visit code</th>
                <th className="th hidden sm:table-cell">Fee</th>
                <th className="th w-8" aria-label="Open" />
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <EmptyState
                      compact
                      icon={<CalendarX2 className="h-5 w-5" />}
                      title={query ? 'No matching appointments' : tab === 'upcoming' ? 'No upcoming appointments' : 'No appointments yet'}
                      description={tab === 'upcoming' && !query ? 'Find a doctor and request an open slot.' : undefined}
                      action={
                        tab === 'upcoming' && !query ? (
                          <ButtonLink to="/doctors" size="sm">
                            Find a doctor
                          </ButtonLink>
                        ) : undefined
                      }
                    />
                  </td>
                </tr>
              ) : (
                rows.map((a) => (
                  <tr
                    key={a.id}
                    tabIndex={0}
                    onClick={() => setSelectedId(a.id)}
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setSelectedId(a.id))}
                    className={cn('group cursor-pointer outline-none transition-colors hover:bg-subtle/70 focus-visible:bg-subtle', selectedId === a.id && 'bg-accent-soft/50', (a.status === 'cancelled' || a.status === 'rejected') && 'opacity-70')}
                  >
                    <td className="td">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={a.doctors?.profiles?.full_name ?? 'Doctor'} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-fg">Dr. {a.doctors?.profiles?.full_name}</p>
                          <p className="truncate text-xs text-muted">{a.doctors?.specializations?.name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="td">
                      <p className="text-fg">{formatDate(a.appointment_date)}</p>
                      <p className="text-xs tabular-nums text-muted">{formatTime(a.appointment_time)}</p>
                    </td>
                    <td className="td hidden max-w-[220px] truncate text-muted lg:table-cell">{a.symptoms || '—'}</td>
                    <td className="td">
                      <StatusBadge status={a.status} />
                    </td>
                    <td className="td hidden md:table-cell">{a.status === 'confirmed' && a.appointment_otps?.otp ? <OtpDigits code={a.appointment_otps.otp} size="sm" /> : <span className="text-faint">—</span>}</td>
                    <td className="td hidden tabular-nums text-fg-2 sm:table-cell">{a.doctors ? formatCurrency(a.doctors.consultation_fee) : '—'}</td>
                    <td className="td pr-3 text-faint">
                      <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:text-fg" />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <PatientAppointmentDrawer appointment={selected} onClose={() => setSelectedId(null)} onChanged={() => void reload()} />
    </div>
  );
}
