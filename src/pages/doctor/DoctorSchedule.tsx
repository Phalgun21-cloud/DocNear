import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Copy, Globe, Clock as ClockIcon } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { WEEKDAYS } from '../../lib/dates';
import { friendlyError } from '../../lib/errors';
import type { Schedule } from '../../types';
import { Alert, Button, Card, CardHeader, PageLoader, SelectField } from '../../components/ui';
import { cn } from '../../lib/styles';
import { PageHeader, Switch } from '../../components/fx';
import { usePageTitle } from '../../hooks/usePageTitle';

interface DayState {
  enabled: boolean;
  start: string;
  end: string;
}

const SLOT_OPTIONS = [10, 15, 20, 30, 45, 60];
// Display order Monday..Sunday, stored as Postgres dow (0 = Sunday).
const ORDER = [1, 2, 3, 4, 5, 6, 0];

function toHHMM(t: string) {
  return t.slice(0, 5);
}

export default function DoctorSchedule() {
  usePageTitle('Working hours');
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [days, setDays] = useState<Record<number, DayState>>({});
  const [slot, setSlot] = useState(user?.doctor?.slot_duration_minutes ?? 30);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    supabase
      .from('doctor_schedules')
      .select('*')
      .eq('doctor_id', user.id)
      .then(({ data, error: err }) => {
        if (err) setError('Could not load your schedule.');
        const rows = (data ?? []) as Schedule[];
        const next: Record<number, DayState> = {};
        for (let d = 0; d < 7; d++) {
          const row = rows.find((r) => r.day_of_week === d);
          next[d] = row ? { enabled: true, start: toHHMM(row.start_time), end: toHHMM(row.end_time) } : { enabled: false, start: '09:00', end: '17:00' };
        }
        setDays(next);
        setLoading(false);
      });
  }, [user]);

  if (!user?.doctor || loading) return <PageLoader />;

  const setDay = (d: number, patch: Partial<DayState>) => setDays((prev) => ({ ...prev, [d]: { ...prev[d], ...patch } }));

  const invalidDays = ORDER.filter((d) => {
    const day = days[d];
    if (!day?.enabled) return false;
    if (day.end <= day.start) return true;
    const [sh, sm] = day.start.split(':').map(Number);
    const [eh, em] = day.end.split(':').map(Number);
    return eh * 60 + em - (sh * 60 + sm) < slot;
  });

  const save = async () => {
    if (invalidDays.length) {
      setError(`Check the hours for ${invalidDays.map((d) => WEEKDAYS[d]).join(', ')}: the end must be at least one slot after the start.`);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const enabled = ORDER.filter((d) => days[d].enabled);
      const disabled = ORDER.filter((d) => !days[d].enabled);

      if (enabled.length) {
        const { error: upErr } = await supabase.from('doctor_schedules').upsert(
          enabled.map((d) => ({ doctor_id: user.id, day_of_week: d, start_time: days[d].start, end_time: days[d].end })),
          { onConflict: 'doctor_id,day_of_week' },
        );
        if (upErr) throw upErr;
      }
      if (disabled.length) {
        const { error: delErr } = await supabase.from('doctor_schedules').delete().eq('doctor_id', user.id).in('day_of_week', disabled);
        if (delErr) throw delErr;
      }
      if (slot !== user.doctor?.slot_duration_minutes) {
        const { error: slotErr } = await supabase.from('doctors').update({ slot_duration_minutes: slot }).eq('id', user.id);
        if (slotErr) throw slotErr;
        await refreshUser();
      }
      toast.success('Schedule saved.');
    } catch (err) {
      setError(friendlyError(err, 'Could not save your schedule.'));
    } finally {
      setSaving(false);
    }
  };

  const copyMondayToWeekdays = () => {
    const mon = days[1];
    setDays((prev) => {
      const next = { ...prev };
      for (const d of [2, 3, 4, 5]) next[d] = { ...mon };
      return next;
    });
  };

  const minutes = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  };
  const openDays = ORDER.filter((d) => days[d]?.enabled && !invalidDays.includes(d));
  const weeklyHours = openDays.reduce((n, d) => n + (minutes(days[d].end) - minutes(days[d].start)) / 60, 0);
  const weeklySlots = openDays.reduce((n, d) => n + Math.floor((minutes(days[d].end) - minutes(days[d].start)) / slot), 0);
  // Preview bar spans 6:00–22:00
  const pct = (t: string) => Math.min(100, Math.max(0, ((minutes(t) - 360) / (16 * 60)) * 100));

  return (
    <div className="space-y-6">
      <PageHeader icon={ClockIcon}
        title="Working hours"
        description={
          <span className="inline-flex items-center gap-1.5">
            <Globe className="h-3.5 w-3.5" /> All times in {user.doctor.timezone.replace(/_/g, ' ')}. Change the timezone in Settings.
          </span>
        }
        actions={
          <Button onClick={save} loading={saving}>
            Save changes
          </Button>
        }
      />

      {error && <Alert>{error}</Alert>}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_300px]">
        <Card className="min-w-0 overflow-hidden">
          <CardHeader
            title="Weekly schedule"
            description="Patients can book any open slot inside these hours."
            actions={
              <Button variant="ghost" size="sm" onClick={copyMondayToWeekdays} disabled={!days[1]?.enabled} icon={<Copy className="h-3.5 w-3.5" />}>
                Copy Monday to weekdays
              </Button>
            }
          />
          <ul className="divide-y divide-line">
            {ORDER.map((d) => {
              const day = days[d];
              const invalid = invalidDays.includes(d);
              const left = pct(day.start);
              const width = Math.max(0, pct(day.end) - left);
              return (
                <li key={d} className="grid grid-cols-1 items-center gap-3 px-5 py-3 sm:grid-cols-[150px_1fr_160px]">
                  <div className="flex items-center gap-3">
                    <Switch checked={day.enabled} onChange={(v) => setDay(d, { enabled: v })} label={WEEKDAYS[d] + ' open'} />
                    <span className={day.enabled ? 'text-[13.5px] font-medium text-fg' : 'text-[13.5px] text-muted'}>{WEEKDAYS[d]}</span>
                  </div>
                  {day.enabled ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="sr-only" htmlFor={'start-' + d}>
                        {WEEKDAYS[d]} start
                      </label>
                      <input id={'start-' + d} type="time" step={300} value={day.start} onChange={(e) => setDay(d, { start: e.target.value })} className={cn('input h-8 w-[120px] tabular-nums', invalid && 'input-error')} />
                      <span className="text-muted">–</span>
                      <label className="sr-only" htmlFor={'end-' + d}>
                        {WEEKDAYS[d]} end
                      </label>
                      <input id={'end-' + d} type="time" step={300} value={day.end} onChange={(e) => setDay(d, { end: e.target.value })} className={cn('input h-8 w-[120px] tabular-nums', invalid && 'input-error')} />
                      {invalid && <span className="text-xs text-danger-text">End must be at least one slot after start</span>}
                    </div>
                  ) : (
                    <span className="text-[13px] text-faint">Unavailable</span>
                  )}
                  <div className="relative hidden h-1.5 rounded-full bg-subtle sm:block" aria-hidden>
                    <motion.span
                      className="absolute inset-y-0 rounded-full bg-accent"
                      initial={false}
                      animate={{ left: left + '%', width: (day.enabled && !invalid ? width : 0) + '%', opacity: day.enabled && !invalid ? 1 : 0 }}
                      transition={{ duration: 0.3, ease: 'easeOut' }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="border-t border-line bg-subtle/40 px-5 py-2.5 text-xs text-muted">Changing hours never affects appointments that are already booked.</p>
        </Card>

        <div className="min-w-0 space-y-6">
          <Card className="p-5">
            <SelectField label="Appointment length" value={String(slot)} onChange={(e) => setSlot(Number(e.target.value))} hint="Each booking uses one slot.">
              {SLOT_OPTIONS.map((m) => (
                <option key={m} value={m}>
                  {m} minutes
                </option>
              ))}
            </SelectField>
          </Card>
          <Card>
            <CardHeader title="Summary" />
            <dl className="divide-y divide-line px-5 text-[13px]">
              <div className="flex justify-between py-2.5">
                <dt className="text-muted">Open days</dt>
                <dd className="font-medium tabular-nums text-fg">{openDays.length}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-muted">Hours per week</dt>
                <dd className="font-medium tabular-nums text-fg">{Number.isInteger(weeklyHours) ? weeklyHours : weeklyHours.toFixed(1)}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-muted">Bookable slots per week</dt>
                <dd className="font-medium tabular-nums text-fg">{weeklySlots}</dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}
