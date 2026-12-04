import type { Appointment, AppointmentStatus } from '../types';
import { addDays } from './dates';

/** Pure aggregation helpers for the dashboards (unit-tested in lib.test.ts). */

type Appt = Pick<Appointment, 'appointment_date' | 'appointment_time' | 'status' | 'created_at'>;

/** 'YYYY-MM' shifted by n months. */
export function shiftMonth(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString(undefined, { month: 'short', timeZone: 'UTC' });
}

/** Count of items per day for `days` days starting at `start` (inclusive). */
export function dailySeries<T>(items: T[], dateOf: (t: T) => string, start: string, days: number, filter: (t: T) => boolean = () => true): number[] {
  const index = new Map<string, number>();
  for (let i = 0; i < days; i++) index.set(addDays(start, i), i);
  const out = new Array<number>(days).fill(0);
  for (const it of items) {
    if (!filter(it)) continue;
    const i = index.get(dateOf(it).slice(0, 10));
    if (i !== undefined) out[i]++;
  }
  return out;
}

/** Count of items per month for the `count` months ending at `endMonth`. */
export function monthlySeries<T>(items: T[], dateOf: (t: T) => string, endMonth: string, count: number, filter: (t: T) => boolean = () => true): { months: string[]; values: number[] } {
  const months = Array.from({ length: count }, (_, i) => shiftMonth(endMonth, i - count + 1));
  const values = months.map((m) => items.filter((it) => filter(it) && dateOf(it).slice(0, 7) === m).length);
  return { months, values };
}

export function statusCounts(items: Pick<Appointment, 'status'>[]): Record<AppointmentStatus, number> {
  const out: Record<AppointmentStatus, number> = { pending: 0, confirmed: 0, completed: 0, cancelled: 0, rejected: 0 };
  for (const a of items) out[a.status]++;
  return out;
}

/**
 * Show-up rate: of confirmed visits whose day has passed, the share that was
 * completed with the visit code. Null when there is nothing to measure yet.
 */
export function showUpRate(items: Appt[], today: string): number | null {
  const due = items.filter((a) => a.appointment_date < today && (a.status === 'completed' || a.status === 'confirmed'));
  if (due.length === 0) return null;
  return Math.round((due.filter((a) => a.status === 'completed').length / due.length) * 100);
}

/** Acceptance rate: accepted (confirmed/completed) out of requests the doctor answered. */
export function acceptanceRate(items: Pick<Appointment, 'status'>[]): number | null {
  const accepted = items.filter((a) => a.status === 'confirmed' || a.status === 'completed').length;
  const rejected = items.filter((a) => a.status === 'rejected').length;
  const answered = accepted + rejected;
  return answered === 0 ? null : Math.round((accepted / answered) * 100);
}

/** Compact axis label for a 'YYYY-MM-DD' date, e.g. "Dec 6". */
export function shortDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
}
