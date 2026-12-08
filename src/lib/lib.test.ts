import { describe, expect, it } from 'vitest';
import { addDays, ageFromDob, dayOfWeek, daysBetween, formatTime, isPastInTimeZone, nextDates, relativeDay, todayInTimeZone } from './dates';
import { distanceKm, formatDistance, mapsUrl } from './geo';
import { rankDoctors, sanitizeSearch } from './search';
import { validateEmail, validateIntegerRange, validateMoney, validateName, validatePassword, validatePhone } from './validation';
import { friendlyError } from './errors';
import { homePathFor, postAuthTarget, safeNext } from './routes';
import { acceptanceRate, dailySeries, monthlySeries, shiftMonth, showUpRate, statusCounts } from './analytics';
import type { DirectoryDoctor } from '../types';

describe('dates', () => {
  it('adds days across month and year boundaries', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('computes Postgres-style day of week', () => {
    expect(dayOfWeek('2026-11-29')).toBe(0); // Sunday
    expect(dayOfWeek('2026-11-30')).toBe(1); // Monday
    expect(dayOfWeek('2026-12-05')).toBe(6); // Saturday
  });

  it('lists consecutive dates', () => {
    expect(nextDates('2026-12-30', 3)).toEqual(['2026-12-30', '2026-12-31', '2027-01-01']);
  });

  it('resolves "today" in the doctor timezone, not the browser', () => {
    const instant = new Date('2026-11-27T02:00:00Z');
    expect(todayInTimeZone('America/New_York', instant)).toBe('2026-11-26');
    expect(todayInTimeZone('Asia/Kolkata', instant)).toBe('2026-11-27');
  });

  it('detects past slots in the doctor timezone', () => {
    const instant = new Date('2026-11-27T15:00:00Z'); // 10:00 in New York
    expect(isPastInTimeZone('2026-11-27', '09:30:00', 'America/New_York', instant)).toBe(true);
    expect(isPastInTimeZone('2026-11-27', '10:30:00', 'America/New_York', instant)).toBe(false);
    expect(isPastInTimeZone('2026-11-26', '23:00:00', 'America/New_York', instant)).toBe(true);
    expect(isPastInTimeZone('2026-11-28', '08:00:00', 'America/New_York', instant)).toBe(false);
  });

  it('computes age with birthday edge cases', () => {
    expect(ageFromDob('2000-11-27', '2026-11-27')).toBe(26);
    expect(ageFromDob('2000-11-28', '2026-11-27')).toBe(25);
    expect(ageFromDob(null)).toBeNull();
    expect(ageFromDob('garbage')).toBeNull();
  });

  it('formats times', () => {
    expect(formatTime('14:30:00')).toMatch(/2:30|14:30/);
    expect(formatTime('bad')).toBe('bad');
  });
});

describe('geo', () => {
  it('computes haversine distance', () => {
    const nyc = { lat: 40.7128, lng: -74.006 };
    const la = { lat: 34.0522, lng: -118.2437 };
    expect(distanceKm(nyc, la)).toBeGreaterThan(3900);
    expect(distanceKm(nyc, la)).toBeLessThan(3970);
    expect(distanceKm(nyc, nyc)).toBe(0);
  });

  it('formats distance', () => {
    expect(formatDistance(0.25)).toBe('250 m');
    expect(formatDistance(3.456)).toBe('3.5 km');
    expect(formatDistance(42.4)).toBe('42 km');
  });

  it('builds map links', () => {
    expect(mapsUrl({ lat: 1, lng: 2 })).toContain('query=1,2');
    expect(mapsUrl({ address: 'A & B' })).toContain('A%20%26%20B');
    expect(mapsUrl({})).toBeNull();
  });
});

const doc = (over: Partial<DirectoryDoctor>): DirectoryDoctor => ({
  id: Math.random().toString(),
  full_name: 'Test',
  specialization_id: null,
  specialization: 'GP',
  qualification: null,
  bio: null,
  experience_years: 5,
  consultation_fee: 100,
  is_available: true,
  address: null,
  city: null,
  latitude: null,
  longitude: null,
  timezone: 'UTC',
  slot_duration_minutes: 30,
  avg_rating: 0,
  review_count: 0,
  created_at: '',
  ...over,
});

describe('search', () => {
  it('strips PostgREST control characters', () => {
    expect(sanitizeSearch('  Dr. (Smith), 50%* ')).toBe('Dr. Smith 50');
  });

  it('sorts by distance with unknown locations last', () => {
    const near = doc({ full_name: 'near', latitude: 40.71, longitude: -74.0 });
    const far = doc({ full_name: 'far', latitude: 41.5, longitude: -74.0 });
    const unknown = doc({ full_name: 'unknown' });
    const ranked = rankDoctors([unknown, far, near], 'distance', { lat: 40.7, lng: -74.0 });
    expect(ranked.map((r) => r.doctor.full_name)).toEqual(['near', 'far', 'unknown']);
    expect(ranked[2].distance).toBeNull();
  });

  it('puts available doctors first in recommended order', () => {
    const off = doc({ full_name: 'off', is_available: false, experience_years: 30 });
    const on = doc({ full_name: 'on', is_available: true, experience_years: 1 });
    expect(rankDoctors([off, on], 'recommended', null)[0].doctor.full_name).toBe('on');
  });

  it('sorts by fee both ways', () => {
    const a = doc({ full_name: 'a', consultation_fee: 50 });
    const b = doc({ full_name: 'b', consultation_fee: 150 });
    expect(rankDoctors([b, a], 'fee_low', null)[0].doctor.full_name).toBe('a');
    expect(rankDoctors([a, b], 'fee_high', null)[0].doctor.full_name).toBe('b');
  });
});

describe('validation', () => {
  it('validates email', () => {
    expect(validateEmail('')).toBeDefined();
    expect(validateEmail('nope')).toBeDefined();
    expect(validateEmail('a@b.co')).toBeUndefined();
  });

  it('validates password strength', () => {
    expect(validatePassword('short1')).toBeDefined();
    expect(validatePassword('longpassword')).toBeDefined();
    expect(validatePassword('12345678')).toBeDefined();
    expect(validatePassword('demo1234')).toBeUndefined();
  });

  it('validates names, phones, numbers and money', () => {
    expect(validateName(' ')).toBeDefined();
    expect(validateName('Al')).toBeUndefined();
    expect(validatePhone('')).toBeUndefined();
    expect(validatePhone('', true)).toBeDefined();
    expect(validatePhone('+1 (555) 010-0001')).toBeUndefined();
    expect(validatePhone('abc')).toBeDefined();
    expect(validateIntegerRange('71', 0, 70, 'Experience')).toBeDefined();
    expect(validateIntegerRange('7.5', 0, 70, 'Experience')).toBeDefined();
    expect(validateIntegerRange('7', 0, 70, 'Experience')).toBeUndefined();
    expect(validateMoney('99.999')).toBeDefined();
    expect(validateMoney('99.99')).toBeUndefined();
  });
});

describe('errors', () => {
  it('maps auth errors to friendly text', () => {
    expect(friendlyError({ message: 'Invalid login credentials' })).toBe('Incorrect email or password.');
    expect(friendlyError(new TypeError('Failed to fetch'))).toMatch(/internet/);
  });

  it('passes through our database messages but hides internals', () => {
    expect(friendlyError({ code: 'P0001', message: 'That time has already passed' })).toBe('That time has already passed');
    expect(friendlyError({ code: '42P01', message: 'relation "secret" does not exist' })).toBe('Something went wrong. Please try again.');
  });
});

describe('routes', () => {
  it('routes users to their home', () => {
    expect(homePathFor(null)).toBe('/');
    expect(homePathFor({ userType: 'doctor' })).toBe('/doctor');
    expect(homePathFor({ userType: 'patient' })).toBe('/patient');
  });

  it('rejects open redirects', () => {
    expect(safeNext('/doctors/1')).toBe('/doctors/1');
    expect(safeNext('https://evil.com')).toBeNull();
    expect(safeNext('//evil.com')).toBeNull();
    expect(safeNext('/\\evil.com')).toBeNull();
    expect(safeNext(null)).toBeNull();
  });
});

describe('postAuthTarget', () => {
  const patient = { userType: 'patient' as const };
  const doctor = { userType: 'doctor' as const };
  it('returns to the doctor being booked', () => {
    expect(postAuthTarget(patient, '/doctors/abc')).toBe('/doctors/abc');
    expect(postAuthTarget(patient, '/doctors?d=abc')).toBe('/doctors?d=abc');
  });
  it('allows the user’s own portal only', () => {
    expect(postAuthTarget(patient, '/patient/appointments')).toBe('/patient/appointments');
    expect(postAuthTarget(patient, '/doctor/schedule')).toBe('/patient');
    expect(postAuthTarget(doctor, '/doctor/schedule')).toBe('/doctor/schedule');
    expect(postAuthTarget(doctor, '/patient')).toBe('/doctor');
  });
  it('falls back to the dashboard for missing or unsafe targets', () => {
    expect(postAuthTarget(patient, null)).toBe('/patient');
    expect(postAuthTarget(doctor, 'https://evil.com')).toBe('/doctor');
    expect(postAuthTarget(patient, '/help')).toBe('/patient');
  });
});

describe('analytics', () => {
  const a = (appointment_date: string, status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'rejected', created_at = `${appointment_date}T10:00:00Z`) => ({ appointment_date, appointment_time: '10:00', status, created_at });
  const items = [a('2026-11-30', 'completed'), a('2026-12-01', 'confirmed'), a('2026-12-01', 'pending'), a('2026-12-03', 'rejected'), a('2026-10-15', 'completed')];

  it('shifts months across years', () => {
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
  });
  it('buckets per day and per month', () => {
    expect(dailySeries(items, (x) => x.appointment_date, '2026-11-30', 4)).toEqual([1, 2, 0, 1]);
    expect(dailySeries(items, (x) => x.created_at, '2026-12-01', 2, (x) => x.status === 'pending')).toEqual([1, 0]);
    expect(monthlySeries(items, (x) => x.appointment_date, '2026-12', 3)).toEqual({ months: ['2026-10', '2026-11', '2026-12'], values: [1, 1, 3] });
  });
  it('computes rates and counts', () => {
    expect(statusCounts(items)).toEqual({ pending: 1, confirmed: 1, completed: 2, cancelled: 0, rejected: 1 });
    expect(showUpRate(items, '2026-12-04')).toBe(67);
    expect(showUpRate([], '2026-12-04')).toBeNull();
    expect(acceptanceRate(items)).toBe(75);
  });
});

describe('relativeDay', () => {
  it('describes dates relative to today, across month ends', () => {
    expect(relativeDay('2026-12-07', '2026-12-07')).toBe('Today');
    expect(relativeDay('2026-12-08', '2026-12-07')).toBe('Tomorrow');
    expect(relativeDay('2026-12-06', '2026-12-07')).toBe('Yesterday');
    expect(relativeDay('2027-01-02', '2026-12-30')).toBe('In 3 days');
    expect(relativeDay('2026-11-30', '2026-12-05')).toBe('5 days ago');
    expect(daysBetween('2026-03-01', '2026-03-31')).toBe(30);
  });
});
