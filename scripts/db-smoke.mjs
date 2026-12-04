// End-to-end smoke test for the DocNear database: auth trigger, booking rules,
// RLS isolation, OTP completion and reviews.
//
// Usage:
//   npm run test:db                      # local stack (reads `supabase status`)
//   npm run test:db:remote               # reads .env.smoke.local (see .env.smoke.example)
// Creates throwaway users named smoke.*@example.com and deletes them afterwards.
// Use a dev/staging project, never production.
import { execSync } from 'node:child_process';
import { createClient } from '@supabase/supabase-js';

function loadEnv() {
  if (process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return {
      url: process.env.SUPABASE_URL,
      anon: process.env.SUPABASE_ANON_KEY,
      service: process.env.SUPABASE_SERVICE_ROLE_KEY,
    };
  }
  const raw = execSync('npx supabase status -o json', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const s = JSON.parse(raw.slice(raw.indexOf('{')));
  return { url: s.API_URL, anon: s.ANON_KEY ?? s.PUBLISHABLE_KEY, service: s.SERVICE_ROLE_KEY ?? s.SECRET_KEY };
}

const env = loadEnv();
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const client = () => createClient(env.url, env.anon, opts);
const admin = createClient(env.url, env.service, opts);

let passed = 0;
let failed = 0;
async function check(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    failed++;
    console.log(`  ✗ ${name}\n      ${err.message}`);
  }
}
function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

const DOCTOR_ID = '11111111-1111-4111-8111-000000000001'; // Sarah Johnson (seed)
const DOCTOR2_ID = '11111111-1111-4111-8111-000000000002';
const stamp = Date.now();
const patientEmail = `smoke.patient.${stamp}@example.com`;
const otherEmail = `smoke.other.${stamp}@example.com`;
const doctorEmail = `smoke.doctor.${stamp}@example.com`;
const PASSWORD = 'smokeTest123';

console.log(`\nDocNear DB smoke test against ${env.url}\n`);

// ---------------------------------------------------------------- public data
const anon = client();
await check('anon can read specializations', async () => {
  const { data, error } = await anon.from('specializations').select('id,name');
  assert(!error && data.length >= 10, `got ${error?.message ?? data.length}`);
});
await check('anon can read doctor_directory without e-mail/phone', async () => {
  const { data, error } = await anon.from('doctor_directory').select('*').eq('id', DOCTOR_ID).single();
  assert(!error, error?.message);
  assert(data.full_name === 'Sarah Johnson', 'wrong doctor');
  assert(!('email' in data) && !('phone' in data), 'directory leaks contact details');
  assert(Number(data.review_count) >= 1, 'seed reviews missing');
});
await check('anon cannot read profiles or appointments', async () => {
  const p = await anon.from('profiles').select('*');
  const a = await anon.from('appointments').select('*');
  assert(p.error || p.data.length === 0, 'profiles readable by anon');
  assert(a.error || a.data.length === 0, 'appointments readable by anon');
});
await check('anon cannot book', async () => {
  const { error } = await anon.rpc('book_appointment', { p_doctor_id: DOCTOR_ID, p_date: '2099-01-01', p_time: '10:00' });
  assert(error, 'anon booking was allowed');
});

// --------------------------------------------------------------------- sign-up
const patient = client();
const other = client();
const newDoctor = client();
let patientId;

// Users are created through the admin API (works whether or not "Confirm
// email" is enabled) and then sign in normally; the auth trigger still runs.
async function createAndSignIn(sb, email, metadata) {
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, user_metadata: metadata });
  if (error) throw error;
  const signIn = await sb.auth.signInWithPassword({ email, password: PASSWORD });
  if (signIn.error) throw signIn.error;
  return data.user.id;
}

await check('patient account gets profile + patient row via trigger', async () => {
  patientId = await createAndSignIn(patient, patientEmail, {
    user_type: 'patient', full_name: 'Smoke Patient', phone: '+1 555 000 1111', date_of_birth: '1990-05-05', gender: 'female',
  });
  const { data: prof } = await patient.from('profiles').select('*').eq('id', patientId).single();
  assert(prof?.user_type === 'patient' && prof.full_name === 'Smoke Patient', 'profile not created');
  const { data: pt } = await patient.from('patients').select('*').eq('id', patientId).single();
  assert(pt?.date_of_birth === '1990-05-05' && pt.gender === 'female', 'patient row wrong');
});

await check('doctor account gets doctor row and default schedule', async () => {
  const { data: specs } = await anon.from('specializations').select('id').eq('name', 'Dentist').single();
  const id = await createAndSignIn(newDoctor, doctorEmail, {
    user_type: 'doctor', full_name: 'Smoke Doctor', phone: '+1 555 000 2222', specialization_id: specs.id,
    qualification: 'DDS', experience_years: '7', consultation_fee: '55.5', city: 'Testville', timezone: 'Asia/Kolkata',
  });
  const { data: doc } = await newDoctor.from('doctors').select('*').eq('id', id).single();
  assert(doc.experience_years === 7 && Number(doc.consultation_fee) === 55.5 && doc.timezone === 'Asia/Kolkata', 'doctor row wrong');
  const { data: sched } = await newDoctor.from('doctor_schedules').select('*').eq('doctor_id', id);
  assert(sched.length === 5, `expected 5 schedule rows, got ${sched.length}`);
});

await check('garbage sign-up metadata is defaulted safely', async () => {
  const otherId = await createAndSignIn(other, otherEmail, { user_type: 'admin', full_name: '', date_of_birth: '3000-99-99', gender: 'robot' });
  const { data: prof } = await other.from('profiles').select('user_type, full_name').eq('id', otherId).single();
  assert(prof.user_type === 'patient', 'user_type not defaulted to patient');
  assert(prof.full_name.length > 0, 'name fallback missing');
});

// ------------------------------------------------------------ column privileges
await check('users cannot change their own user_type or email', async () => {
  const r1 = await patient.from('profiles').update({ user_type: 'doctor' }).eq('id', patientId);
  const r2 = await patient.from('profiles').update({ email: 'x@y.z' }).eq('id', patientId);
  assert(r1.error && r2.error, 'restricted columns were updatable');
  const ok = await patient.from('profiles').update({ phone: '+1 555 999 0000' }).eq('id', patientId);
  assert(!ok.error, ok.error?.message);
});
await check('patients cannot insert appointments directly', async () => {
  const { error } = await patient.from('appointments').insert({ patient_id: patientId, doctor_id: DOCTOR_ID, appointment_date: '2099-01-01', appointment_time: '10:00' });
  assert(error, 'direct insert allowed');
});
await check('patients cannot edit another doctor', async () => {
  const { data } = await patient.from('doctors').update({ consultation_fee: 1 }).eq('id', DOCTOR_ID).select();
  assert(!data || data.length === 0, 'patient changed a doctor row');
});

// --------------------------------------------------------------------- booking
async function firstOpenSlot(doctorId, skipDates = []) {
  for (let i = 1; i <= 21; i++) {
    const d = new Date(Date.now() + i * 86400000).toISOString().slice(0, 10);
    if (skipDates.includes(d)) continue;
    const { data, error } = await anon.rpc('get_available_slots', { p_doctor_id: doctorId, p_date: d });
    if (error) throw error;
    const open = (data ?? []).filter((s) => s.is_available);
    if (open.length >= 2) return { date: d, slots: open };
  }
  throw new Error('no open slots found');
}

let appt;
let slot;
await check('patient books an open slot', async () => {
  slot = await firstOpenSlot(DOCTOR_ID);
  const { data, error } = await patient.rpc('book_appointment', {
    p_doctor_id: DOCTOR_ID, p_date: slot.date, p_time: slot.slots[0].slot_time, p_symptoms: 'Smoke test',
  });
  assert(!error, error?.message);
  appt = data;
});
await check('booked slot is no longer available', async () => {
  const { data } = await anon.rpc('get_available_slots', { p_doctor_id: DOCTOR_ID, p_date: slot.date });
  const s = data.find((x) => x.slot_time === slot.slots[0].slot_time);
  assert(s && s.is_available === false, 'slot still shows available');
});
await check('double booking the same slot is rejected', async () => {
  const { error } = await other.rpc('book_appointment', { p_doctor_id: DOCTOR_ID, p_date: slot.date, p_time: slot.slots[0].slot_time });
  assert(error && /taken|already/i.test(error.message), `expected slot taken, got ${error?.message}`);
});
await check('same patient cannot book the same doctor twice in a day', async () => {
  const { error } = await patient.rpc('book_appointment', { p_doctor_id: DOCTOR_ID, p_date: slot.date, p_time: slot.slots[1].slot_time });
  assert(error && /already have an appointment/i.test(error.message), error?.message ?? 'allowed');
});
await check('off-grid, past and far-future times are rejected', async () => {
  const offGrid = await other.rpc('book_appointment', { p_doctor_id: DOCTOR_ID, p_date: slot.date, p_time: '10:07' });
  assert(offGrid.error, 'off-grid time accepted');
  const past = await other.rpc('book_appointment', { p_doctor_id: DOCTOR_ID, p_date: '2020-01-06', p_time: '10:00' });
  assert(past.error, 'past date accepted');
  const far = await other.rpc('book_appointment', { p_doctor_id: DOCTOR_ID, p_date: '2099-01-05', p_time: '10:00' });
  assert(far.error, 'far-future date accepted');
});
await check('doctors cannot book appointments', async () => {
  const s2 = await firstOpenSlot(DOCTOR2_ID);
  const { error } = await newDoctor.rpc('book_appointment', { p_doctor_id: DOCTOR2_ID, p_date: s2.date, p_time: s2.slots[0].slot_time });
  assert(error && /patient/i.test(error.message), error?.message ?? 'allowed');
});

// --------------------------------------------------------------- isolation/OTP
const doctor = client();
await check('seed doctor can sign in', async () => {
  const { error } = await doctor.auth.signInWithPassword({ email: 'sarah.johnson@docnear.com', password: 'demo1234' });
  assert(!error, error?.message);
});
await check('patient sees their OTP; doctor does not', async () => {
  const { data: mine } = await patient.from('appointment_otps').select('otp').eq('appointment_id', appt).single();
  assert(/^\d{6}$/.test(mine?.otp ?? ''), 'patient cannot read OTP');
  const { data: theirs } = await doctor.from('appointment_otps').select('otp').eq('appointment_id', appt);
  assert(!theirs || theirs.length === 0, 'doctor can read OTP');
});
await check('other patients cannot see the appointment', async () => {
  const { data } = await other.from('appointments').select('id').eq('id', appt);
  assert(data.length === 0, 'appointment leaked');
});
await check('doctor sees the request with patient profile', async () => {
  const { data, error } = await doctor.from('appointments').select('*, patients(date_of_birth, profiles(full_name, phone))').eq('id', appt).single();
  assert(!error, error?.message);
  assert(data.patients?.profiles?.full_name === 'Smoke Patient', 'patient profile not visible to doctor');
});
await check('other doctors cannot accept it', async () => {
  const { error } = await newDoctor.rpc('respond_to_appointment', { p_appointment_id: appt, p_accept: true });
  assert(error, 'foreign doctor accepted');
});
await check('patient cannot accept their own request', async () => {
  const { error } = await patient.rpc('respond_to_appointment', { p_appointment_id: appt, p_accept: true });
  assert(error, 'patient accepted');
});
await check('doctor accepts', async () => {
  const { error } = await doctor.rpc('respond_to_appointment', { p_appointment_id: appt, p_accept: true });
  assert(!error, error?.message);
  const { data } = await patient.from('appointments').select('status').eq('id', appt).single();
  assert(data.status === 'confirmed', `status ${data.status}`);
});
await check('cannot complete a future appointment', async () => {
  const { error } = await doctor.rpc('complete_appointment', { p_appointment_id: appt, p_otp: '000000' });
  assert(error && /future/i.test(error.message), error?.message ?? 'allowed');
});

// Move the visit to yesterday (as if the day had arrived) to test completion.
await admin.from('appointments').update({ appointment_date: new Date(Date.now() - 86400000).toISOString().slice(0, 10) }).eq('id', appt);
const { data: otpRow } = await patient.from('appointment_otps').select('otp').eq('appointment_id', appt).single();
const wrong = otpRow.otp === '000000' ? '111111' : '000000';

await check('wrong OTP is refused and the attempt is counted', async () => {
  const { data, error } = await doctor.rpc('complete_appointment', { p_appointment_id: appt, p_otp: wrong });
  assert(!error && data.ok === false && data.attempts_left === 4, JSON.stringify(error ?? data));
  const { data: row } = await admin.from('appointment_otps').select('attempts').eq('appointment_id', appt).single();
  assert(row.attempts === 1, `attempts=${row.attempts}`);
});
await check('patient cannot review before completion', async () => {
  const { error } = await patient.rpc('submit_review', { p_appointment_id: appt, p_rating: 5 });
  assert(error, 'review allowed early');
});
await check('correct OTP completes the visit with notes', async () => {
  const { data, error } = await doctor.rpc('complete_appointment', { p_appointment_id: appt, p_otp: otpRow.otp, p_notes: 'All good' });
  assert(!error && data.ok === true, JSON.stringify(error ?? data));
  const { data: a } = await patient.from('appointments').select('status, otp_verified, doctor_notes').eq('id', appt).single();
  assert(a.status === 'completed' && a.otp_verified && a.doctor_notes === 'All good', JSON.stringify(a));
});
await check('patient reviews once; rating shows in directory', async () => {
  const before = await anon.from('doctor_directory').select('review_count').eq('id', DOCTOR_ID).single();
  const r1 = await patient.rpc('submit_review', { p_appointment_id: appt, p_rating: 4, p_comment: 'Nice' });
  assert(!r1.error, r1.error?.message);
  const r2 = await patient.rpc('submit_review', { p_appointment_id: appt, p_rating: 1 });
  assert(r2.error, 'second review allowed');
  const after = await anon.from('doctor_directory').select('review_count').eq('id', DOCTOR_ID).single();
  assert(after.data.review_count === before.data.review_count + 1, 'review count not updated');
  const { data: rev } = await anon.from('doctor_reviews').select('reviewer_name').eq('doctor_id', DOCTOR_ID).eq('reviewer_name', 'Smoke').limit(1);
  assert(rev.length === 1, 'reviewer first name not shown');
});

// ---------------------------------------------------------------- cancellation
await check('patient books then cancels; slot is released', async () => {
  const s = await firstOpenSlot(DOCTOR2_ID);
  const { data: id, error } = await patient.rpc('book_appointment', { p_doctor_id: DOCTOR2_ID, p_date: s.date, p_time: s.slots[0].slot_time });
  assert(!error, error?.message);
  const c = await patient.rpc('cancel_appointment', { p_appointment_id: id, p_reason: 'Feeling better' });
  assert(!c.error, c.error?.message);
  const { data: a } = await patient.from('appointments').select('status, cancelled_by, cancel_reason').eq('id', id).single();
  assert(a.status === 'cancelled' && a.cancelled_by === 'patient' && a.cancel_reason === 'Feeling better', JSON.stringify(a));
  const rebook = await other.rpc('book_appointment', { p_doctor_id: DOCTOR2_ID, p_date: s.date, p_time: s.slots[0].slot_time });
  assert(!rebook.error, `slot not released: ${rebook.error?.message}`);
  const again = await patient.rpc('cancel_appointment', { p_appointment_id: id });
  assert(again.error, 'cancelled twice');
});

await check('unavailable doctors cannot be booked', async () => {
  const { data: me } = await newDoctor.auth.getUser();
  await newDoctor.from('doctors').update({ is_available: false }).eq('id', me.user.id);
  const s = await firstOpenSlot(me.user.id).catch(() => null);
  assert(s === null, 'unavailable doctor still shows open slots');
  const d = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const { error } = await patient.rpc('book_appointment', { p_doctor_id: me.user.id, p_date: d, p_time: '10:00' });
  assert(error && /not accepting/i.test(error.message), error?.message ?? 'allowed');
});

await check('doctor schedule is editable only by its owner', async () => {
  const { data: me } = await newDoctor.auth.getUser();
  const ok = await newDoctor.from('doctor_schedules').upsert({ doctor_id: me.user.id, day_of_week: 6, start_time: '10:00', end_time: '12:00' }, { onConflict: 'doctor_id,day_of_week' });
  assert(!ok.error, ok.error?.message);
  const bad = await patient.from('doctor_schedules').insert({ doctor_id: DOCTOR_ID, day_of_week: 0, start_time: '10:00', end_time: '12:00' });
  assert(bad.error, 'patient edited a schedule');
});

// --------------------------------------------------------------- account deletion
async function callDelete(sb) {
  const { data: s } = await sb.auth.getSession();
  const res = await fetch(`${env.url}/functions/v1/delete-account`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${s.session.access_token}`, apikey: env.anon, 'Content-Type': 'application/json' },
    body: '{}',
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
}

await check('delete-account refuses while appointments are open', async () => {
  // `patient` still holds a confirmed booking? Use a fresh user with a pending one.
  const sb = client();
  const email = `smoke.del1.${stamp}@example.com`;
  await createAndSignIn(sb, email, { user_type: 'patient', full_name: 'Smoke Delete One' });
  const s = await firstOpenSlot(DOCTOR2_ID);
  const b = await sb.rpc('book_appointment', { p_doctor_id: DOCTOR2_ID, p_date: s.date, p_time: s.slots[0].slot_time });
  assert(!b.error, b.error?.message);
  const r = await callDelete(sb);
  assert(r.status === 409, `expected 409, got ${r.status} ${JSON.stringify(r.body)}`);
});

await check('delete-account removes the user and their data', async () => {
  const sb = client();
  const email = `smoke.del2.${stamp}@example.com`;
  const id = await createAndSignIn(sb, email, { user_type: 'patient', full_name: 'Smoke Delete Two' });
  const r = await callDelete(sb);
  assert(r.status === 200 && r.body.ok, `got ${r.status} ${JSON.stringify(r.body)}`);
  const { data: u } = await admin.auth.admin.getUserById(id);
  assert(!u?.user, 'auth user still exists');
  const { data: p } = await admin.from('profiles').select('id').eq('id', id);
  assert(p.length === 0, 'profile still exists');
});

await check('delete-account rejects anonymous calls', async () => {
  const res = await fetch(`${env.url}/functions/v1/delete-account`, { method: 'POST', headers: { apikey: env.anon } });
  assert(res.status === 401, `expected 401, got ${res.status}`);
});

// --------------------------------------------------------------------- cleanup
const { data: users } = await admin.auth.admin.listUsers({ perPage: 1000 });
for (const u of users.users.filter((x) => x.email?.startsWith('smoke.'))) {
  await admin.auth.admin.deleteUser(u.id);
}

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
