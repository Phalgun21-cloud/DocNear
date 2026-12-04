-- =============================================================================
-- DocNear schema
--
-- Design notes
--  * Accounts are created by Supabase Auth. A trigger on auth.users builds the
--    matching profile + patient/doctor row from the sign-up metadata, so sign-up
--    works even when e-mail confirmation is enabled (no client session needed).
--  * Clients never write appointments directly. Every state change goes through
--    a SECURITY DEFINER function that validates ownership, slot rules and status
--    transitions. RLS only grants reads.
--  * The visit OTP lives in its own table that only the patient can read; the
--    doctor must ask the patient for it to mark the visit completed.
--  * Public doctor data is exposed through the `doctor_directory` view, which
--    selects only non-sensitive columns (no e-mail / phone).
-- =============================================================================

create extension if not exists pgcrypto with schema extensions;

-- -----------------------------------------------------------------------------
-- Helpers
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- Tables
-- -----------------------------------------------------------------------------
create table public.specializations (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  description text,
  created_at  timestamptz not null default now()
);

create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  full_name  text not null check (char_length(full_name) between 1 and 120),
  phone      text check (phone is null or char_length(phone) <= 32),
  user_type  text not null check (user_type in ('patient', 'doctor')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.doctors (
  id                    uuid primary key references public.profiles (id) on delete cascade,
  specialization_id     uuid references public.specializations (id) on delete set null,
  qualification         text check (qualification is null or char_length(qualification) <= 200),
  bio                   text check (bio is null or char_length(bio) <= 2000),
  experience_years      integer not null default 0 check (experience_years between 0 and 70),
  consultation_fee      numeric(10, 2) not null default 0 check (consultation_fee >= 0 and consultation_fee <= 100000),
  is_available          boolean not null default true,
  address               text check (address is null or char_length(address) <= 300),
  city                  text check (city is null or char_length(city) <= 100),
  latitude              double precision check (latitude is null or latitude between -90 and 90),
  longitude             double precision check (longitude is null or longitude between -180 and 180),
  timezone              text not null default 'UTC',
  slot_duration_minutes integer not null default 30 check (slot_duration_minutes in (10, 15, 20, 30, 45, 60)),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create table public.patients (
  id            uuid primary key references public.profiles (id) on delete cascade,
  date_of_birth date check (date_of_birth is null or date_of_birth between '1900-01-01' and current_date),
  gender        text check (gender is null or gender in ('male', 'female', 'other')),
  blood_group   text check (blood_group is null or blood_group in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
  address       text check (address is null or char_length(address) <= 300),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- One working window per weekday (0 = Sunday ... 6 = Saturday, like extract(dow)).
create table public.doctor_schedules (
  id          uuid primary key default gen_random_uuid(),
  doctor_id   uuid not null references public.doctors (id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  start_time  time not null,
  end_time    time not null,
  created_at  timestamptz not null default now(),
  constraint doctor_schedules_window check (end_time > start_time),
  constraint doctor_schedules_one_per_day unique (doctor_id, day_of_week)
);

create table public.appointments (
  id               uuid primary key default gen_random_uuid(),
  patient_id       uuid not null references public.patients (id) on delete cascade,
  doctor_id        uuid not null references public.doctors (id) on delete cascade,
  appointment_date date not null,
  appointment_time time not null,
  status           text not null default 'pending'
                   check (status in ('pending', 'confirmed', 'completed', 'cancelled', 'rejected')),
  symptoms         text check (symptoms is null or char_length(symptoms) <= 1000),
  doctor_notes     text check (doctor_notes is null or char_length(doctor_notes) <= 2000),
  cancel_reason    text check (cancel_reason is null or char_length(cancel_reason) <= 500),
  cancelled_by     text check (cancelled_by is null or cancelled_by in ('patient', 'doctor')),
  otp_verified     boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- A slot can only be held by one active (pending/confirmed) appointment.
create unique index appointments_active_slot_uidx
  on public.appointments (doctor_id, appointment_date, appointment_time)
  where status in ('pending', 'confirmed');

create table public.appointment_otps (
  appointment_id uuid primary key references public.appointments (id) on delete cascade,
  otp            text not null check (otp ~ '^[0-9]{6}$'),
  attempts       integer not null default 0,
  created_at     timestamptz not null default now()
);

create table public.reviews (
  id             uuid primary key default gen_random_uuid(),
  appointment_id uuid not null unique references public.appointments (id) on delete cascade,
  doctor_id      uuid not null references public.doctors (id) on delete cascade,
  patient_id     uuid not null references public.patients (id) on delete cascade,
  rating         smallint not null check (rating between 1 and 5),
  comment        text check (comment is null or char_length(comment) <= 1000),
  created_at     timestamptz not null default now()
);

-- Indexes
create index doctors_specialization_idx on public.doctors (specialization_id);
create index doctors_available_idx      on public.doctors (is_available);
create index appointments_patient_idx   on public.appointments (patient_id, appointment_date desc);
create index appointments_doctor_idx    on public.appointments (doctor_id, appointment_date desc);
create index appointments_status_idx    on public.appointments (status);
create index reviews_doctor_idx         on public.reviews (doctor_id, created_at desc);

-- updated_at triggers
create trigger profiles_updated_at     before update on public.profiles     for each row execute function public.set_updated_at();
create trigger doctors_updated_at      before update on public.doctors      for each row execute function public.set_updated_at();
create trigger patients_updated_at     before update on public.patients     for each row execute function public.set_updated_at();
create trigger appointments_updated_at before update on public.appointments for each row execute function public.set_updated_at();

-- Validate doctor timezone names so slot maths never fails at runtime.
create or replace function public.validate_doctor_timezone()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.timezone) then
    raise exception 'Unknown timezone: %', new.timezone using errcode = '22023';
  end if;
  return new;
end;
$$;

create trigger doctors_validate_timezone
  before insert or update of timezone on public.doctors
  for each row execute function public.validate_doctor_timezone();

-- -----------------------------------------------------------------------------
-- Seed data: specializations
-- -----------------------------------------------------------------------------
insert into public.specializations (name, description) values
  ('General Physician', 'Primary care for common illnesses, check-ups and referrals'),
  ('Cardiologist',      'Heart and blood vessel conditions'),
  ('Dermatologist',     'Skin, hair and nail conditions'),
  ('Pediatrician',      'Medical care for infants, children and teens'),
  ('Orthopedic',        'Bones, joints, ligaments and muscles'),
  ('Gynecologist',      'Women''s reproductive health'),
  ('Neurologist',       'Brain, spine and nervous system disorders'),
  ('Psychiatrist',      'Mental health diagnosis and treatment'),
  ('Dentist',           'Teeth, gums and oral health'),
  ('Ophthalmologist',   'Eye care and vision'),
  ('ENT Specialist',    'Ear, nose and throat conditions'),
  ('Endocrinologist',   'Diabetes, thyroid and hormone disorders')
on conflict (name) do nothing;

-- -----------------------------------------------------------------------------
-- New-user trigger
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta        jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_type      text  := meta ->> 'user_type';
  v_name      text  := left(nullif(btrim(meta ->> 'full_name'), ''), 120);
  v_phone     text  := left(nullif(btrim(meta ->> 'phone'), ''), 32);
  v_spec      uuid;
  v_exp       integer := 0;
  v_fee       numeric := 0;
  v_tz        text := coalesce(nullif(meta ->> 'timezone', ''), 'UTC');
  v_dob       date;
  v_gender    text := meta ->> 'gender';
begin
  if v_type is null or v_type not in ('patient', 'doctor') then
    v_type := 'patient';
  end if;

  insert into public.profiles (id, email, full_name, phone, user_type)
  values (new.id, coalesce(new.email, ''), coalesce(v_name, split_part(coalesce(new.email, 'user'), '@', 1)), v_phone, v_type);

  if v_type = 'doctor' then
    select s.id into v_spec
    from public.specializations s
    where s.id::text = meta ->> 'specialization_id';

    if (meta ->> 'experience_years') ~ '^[0-9]{1,2}$' then
      v_exp := least((meta ->> 'experience_years')::integer, 70);
    end if;
    if (meta ->> 'consultation_fee') ~ '^[0-9]{1,6}(\.[0-9]{1,2})?$' then
      v_fee := least((meta ->> 'consultation_fee')::numeric, 100000);
    end if;
    if not exists (select 1 from pg_catalog.pg_timezone_names where name = v_tz) then
      v_tz := 'UTC';
    end if;

    insert into public.doctors (id, specialization_id, qualification, experience_years, consultation_fee, address, city, timezone)
    values (
      new.id,
      v_spec,
      left(nullif(btrim(meta ->> 'qualification'), ''), 200),
      v_exp,
      v_fee,
      left(nullif(btrim(meta ->> 'address'), ''), 300),
      left(nullif(btrim(meta ->> 'city'), ''), 100),
      v_tz
    );

    -- Sensible default schedule: Monday-Friday, 09:00-17:00. Editable later.
    insert into public.doctor_schedules (doctor_id, day_of_week, start_time, end_time)
    select new.id, d, time '09:00', time '17:00' from generate_series(1, 5) as d;
  else
    if (meta ->> 'date_of_birth') ~ '^\d{4}-\d{2}-\d{2}$' then
      begin
        v_dob := (meta ->> 'date_of_birth')::date;
        if v_dob > current_date or v_dob < date '1900-01-01' then
          v_dob := null;
        end if;
      exception when others then
        v_dob := null;
      end;
    end if;
    if v_gender is null or v_gender not in ('male', 'female', 'other') then
      v_gender := null;
    end if;

    insert into public.patients (id, date_of_birth, gender)
    values (new.id, v_dob, v_gender);
  end if;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep profile e-mail in sync if the user changes it through Auth.
create or replace function public.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles set email = coalesce(new.email, '') where id = new.id;
  end if;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row execute function public.handle_user_email_change();

-- -----------------------------------------------------------------------------
-- Row level security
-- -----------------------------------------------------------------------------
alter table public.specializations  enable row level security;
alter table public.profiles         enable row level security;
alter table public.doctors          enable row level security;
alter table public.patients         enable row level security;
alter table public.doctor_schedules enable row level security;
alter table public.appointments     enable row level security;
alter table public.appointment_otps enable row level security;
alter table public.reviews          enable row level security;

-- Reset default privileges on our tables, then grant exactly what is needed.
revoke all on public.specializations, public.profiles, public.doctors, public.patients,
              public.doctor_schedules, public.appointments, public.appointment_otps, public.reviews
  from anon, authenticated;

-- specializations: public read
grant select on public.specializations to anon, authenticated;
create policy "specializations are public"
  on public.specializations for select to anon, authenticated using (true);

-- profiles
grant select on public.profiles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

create policy "users read own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

create policy "signed-in users read doctor profiles"
  on public.profiles for select to authenticated
  using (user_type = 'doctor');

create policy "doctors read their patients' profiles"
  on public.profiles for select to authenticated
  using (exists (
    select 1 from public.appointments a
    where a.patient_id = profiles.id and a.doctor_id = (select auth.uid())
  ));

create policy "users update own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- doctors: public read, owner update (whitelisted columns)
grant select on public.doctors to anon, authenticated;
grant update (specialization_id, qualification, bio, experience_years, consultation_fee, is_available,
              address, city, latitude, longitude, timezone, slot_duration_minutes)
  on public.doctors to authenticated;

create policy "doctors are public"
  on public.doctors for select to anon, authenticated using (true);

create policy "doctors update own row"
  on public.doctors for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- patients
grant select on public.patients to authenticated;
grant update (date_of_birth, gender, blood_group, address) on public.patients to authenticated;

create policy "patients read own row"
  on public.patients for select to authenticated
  using ((select auth.uid()) = id);

create policy "doctors read their patients"
  on public.patients for select to authenticated
  using (exists (
    select 1 from public.appointments a
    where a.patient_id = patients.id and a.doctor_id = (select auth.uid())
  ));

create policy "patients update own row"
  on public.patients for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- doctor_schedules: public read, doctor manages own
grant select on public.doctor_schedules to anon, authenticated;
grant insert, update, delete on public.doctor_schedules to authenticated;

create policy "schedules are public"
  on public.doctor_schedules for select to anon, authenticated using (true);

create policy "doctors insert own schedule"
  on public.doctor_schedules for insert to authenticated
  with check ((select auth.uid()) = doctor_id);

create policy "doctors update own schedule"
  on public.doctor_schedules for update to authenticated
  using ((select auth.uid()) = doctor_id)
  with check ((select auth.uid()) = doctor_id);

create policy "doctors delete own schedule"
  on public.doctor_schedules for delete to authenticated
  using ((select auth.uid()) = doctor_id);

-- appointments: read-only for participants; writes go through functions
grant select on public.appointments to authenticated;

create policy "participants read appointments"
  on public.appointments for select to authenticated
  using ((select auth.uid()) in (patient_id, doctor_id));

-- appointment_otps: only the patient may read
grant select (appointment_id, otp) on public.appointment_otps to authenticated;

create policy "patients read own otp"
  on public.appointment_otps for select to authenticated
  using (exists (
    select 1 from public.appointments a
    where a.id = appointment_otps.appointment_id and a.patient_id = (select auth.uid())
  ));

-- reviews: public read; writes go through submit_review()
grant select on public.reviews to anon, authenticated;
create policy "reviews are public"
  on public.reviews for select to anon, authenticated using (true);

-- -----------------------------------------------------------------------------
-- Public views (definer views exposing only safe columns)
-- -----------------------------------------------------------------------------
create view public.doctor_directory
with (security_barrier = true)
as
select
  d.id,
  p.full_name,
  d.specialization_id,
  s.name                         as specialization,
  d.qualification,
  d.bio,
  d.experience_years,
  d.consultation_fee,
  d.is_available,
  d.address,
  d.city,
  d.latitude,
  d.longitude,
  d.timezone,
  d.slot_duration_minutes,
  coalesce(r.avg_rating, 0)::numeric(3, 2) as avg_rating,
  coalesce(r.review_count, 0)::integer     as review_count,
  d.created_at
from public.doctors d
join public.profiles p on p.id = d.id
left join public.specializations s on s.id = d.specialization_id
left join lateral (
  select avg(rv.rating) as avg_rating, count(*) as review_count
  from public.reviews rv
  where rv.doctor_id = d.id
) r on true;

create view public.doctor_reviews
with (security_barrier = true)
as
select
  rv.id,
  rv.doctor_id,
  rv.rating,
  rv.comment,
  rv.created_at,
  split_part(p.full_name, ' ', 1) as reviewer_name
from public.reviews rv
join public.profiles p on p.id = rv.patient_id;

revoke all on public.doctor_directory, public.doctor_reviews from public, anon, authenticated;
grant select on public.doctor_directory, public.doctor_reviews to anon, authenticated;

-- -----------------------------------------------------------------------------
-- Business logic (RPC)
-- -----------------------------------------------------------------------------

-- Slots for one doctor on one date, with availability flags.
create or replace function public.get_available_slots(p_doctor_id uuid, p_date date)
returns table (slot_time time, is_available boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_doctor   public.doctors%rowtype;
  v_schedule public.doctor_schedules%rowtype;
  v_step     interval;
begin
  select * into v_doctor from public.doctors where id = p_doctor_id;
  if not found then
    return;
  end if;

  select * into v_schedule
  from public.doctor_schedules
  where doctor_id = p_doctor_id and day_of_week = extract(dow from p_date)::smallint;
  if not found then
    return;
  end if;

  v_step := make_interval(mins => v_doctor.slot_duration_minutes);

  return query
  select
    g.t::time as slot_time,
    (
      v_doctor.is_available
      and ((p_date + g.t::time) at time zone v_doctor.timezone) > now()
      and not exists (
        select 1 from public.appointments a
        where a.doctor_id = p_doctor_id
          and a.appointment_date = p_date
          and a.appointment_time = g.t::time
          and a.status in ('pending', 'confirmed')
      )
    ) as is_available
  from generate_series(
    p_date + v_schedule.start_time,
    p_date + v_schedule.end_time - v_step,
    v_step
  ) as g(t)
  order by 1;
end;
$$;

-- Patient books a slot. Returns the new appointment id.
create or replace function public.book_appointment(
  p_doctor_id uuid,
  p_date      date,
  p_time      time,
  p_symptoms  text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid      uuid := auth.uid();
  v_doctor   public.doctors%rowtype;
  v_schedule public.doctor_schedules%rowtype;
  v_today    date;
  v_id       uuid;
  v_symptoms text := nullif(btrim(p_symptoms), '');
begin
  if v_uid is null then
    raise exception 'You must be signed in to book an appointment' using errcode = '28000';
  end if;
  if not exists (select 1 from public.patients where id = v_uid) then
    raise exception 'Only patient accounts can book appointments' using errcode = '42501';
  end if;

  select * into v_doctor from public.doctors where id = p_doctor_id;
  if not found then
    raise exception 'Doctor not found' using errcode = 'P0002';
  end if;
  if not v_doctor.is_available then
    raise exception 'This doctor is not accepting appointments right now' using errcode = 'P0001';
  end if;

  if v_symptoms is not null and char_length(v_symptoms) > 1000 then
    raise exception 'Please keep the reason for visit under 1000 characters' using errcode = '22001';
  end if;

  v_today := (now() at time zone v_doctor.timezone)::date;
  if p_date < v_today or p_date > v_today + 60 then
    raise exception 'Appointments can be booked up to 60 days in advance' using errcode = 'P0001';
  end if;
  if ((p_date + p_time) at time zone v_doctor.timezone) <= now() then
    raise exception 'That time has already passed' using errcode = 'P0001';
  end if;

  select * into v_schedule
  from public.doctor_schedules
  where doctor_id = p_doctor_id and day_of_week = extract(dow from p_date)::smallint;
  if not found
     or p_time < v_schedule.start_time
     or p_time + make_interval(mins => v_doctor.slot_duration_minutes) > v_schedule.end_time
     or (extract(epoch from (p_time - v_schedule.start_time))::integer % (v_doctor.slot_duration_minutes * 60)) <> 0
  then
    raise exception 'The doctor is not available at that time' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.appointments
    where patient_id = v_uid and doctor_id = p_doctor_id and appointment_date = p_date
      and status in ('pending', 'confirmed')
  ) then
    raise exception 'You already have an appointment with this doctor on that day' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.appointments
    where patient_id = v_uid and appointment_date = p_date and appointment_time = p_time
      and status in ('pending', 'confirmed')
  ) then
    raise exception 'You already have another appointment at that time' using errcode = 'P0001';
  end if;

  begin
    insert into public.appointments (patient_id, doctor_id, appointment_date, appointment_time, symptoms)
    values (v_uid, p_doctor_id, p_date, p_time, v_symptoms)
    returning id into v_id;
  exception when unique_violation then
    raise exception 'Sorry, that slot was just taken. Please pick another time.' using errcode = 'P0001';
  end;

  insert into public.appointment_otps (appointment_id, otp)
  values (
    v_id,
    lpad(((('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::bigint) % 1000000)::text, 6, '0')
  );

  return v_id;
end;
$$;

-- Doctor accepts or rejects a pending request.
create or replace function public.respond_to_appointment(p_appointment_id uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_appt public.appointments%rowtype;
  v_tz   text;
begin
  select * into v_appt from public.appointments where id = p_appointment_id for update;
  if not found or v_appt.doctor_id <> auth.uid() then
    raise exception 'Appointment not found' using errcode = 'P0002';
  end if;
  if v_appt.status <> 'pending' then
    raise exception 'Only pending requests can be accepted or rejected' using errcode = 'P0001';
  end if;

  select timezone into v_tz from public.doctors where id = v_appt.doctor_id;
  if p_accept and ((v_appt.appointment_date + v_appt.appointment_time) at time zone v_tz) <= now() then
    raise exception 'This appointment time has already passed' using errcode = 'P0001';
  end if;

  update public.appointments
  set status = case when p_accept then 'confirmed' else 'rejected' end
  where id = p_appointment_id;
end;
$$;

-- Patient or doctor cancels an upcoming appointment.
create or replace function public.cancel_appointment(p_appointment_id uuid, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid  uuid := auth.uid();
  v_appt public.appointments%rowtype;
begin
  select * into v_appt from public.appointments where id = p_appointment_id for update;
  if not found or v_uid is null or v_uid not in (v_appt.patient_id, v_appt.doctor_id) then
    raise exception 'Appointment not found' using errcode = 'P0002';
  end if;
  if v_appt.status not in ('pending', 'confirmed') then
    raise exception 'Only upcoming appointments can be cancelled' using errcode = 'P0001';
  end if;

  update public.appointments
  set status        = 'cancelled',
      cancelled_by  = case when v_uid = v_appt.patient_id then 'patient' else 'doctor' end,
      cancel_reason = left(nullif(btrim(p_reason), ''), 500)
  where id = p_appointment_id;
end;
$$;

-- Doctor completes a confirmed visit using the patient's OTP.
-- Returns {"ok": true} on success or {"ok": false, "attempts_left": n} on a wrong
-- code. A wrong code is *returned*, not raised, so the attempt counter commits.
create or replace function public.complete_appointment(
  p_appointment_id uuid,
  p_otp            text,
  p_notes          text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_appt  public.appointments%rowtype;
  v_otp   public.appointment_otps%rowtype;
  v_tz    text;
begin
  select * into v_appt from public.appointments where id = p_appointment_id for update;
  if not found or v_appt.doctor_id <> auth.uid() then
    raise exception 'Appointment not found' using errcode = 'P0002';
  end if;
  if v_appt.status <> 'confirmed' then
    raise exception 'Only confirmed appointments can be completed' using errcode = 'P0001';
  end if;

  select timezone into v_tz from public.doctors where id = v_appt.doctor_id;
  if v_appt.appointment_date > (now() at time zone v_tz)::date then
    raise exception 'This appointment is scheduled for a future date' using errcode = 'P0001';
  end if;

  select * into v_otp from public.appointment_otps where appointment_id = p_appointment_id for update;
  if not found then
    raise exception 'No verification code exists for this appointment' using errcode = 'P0001';
  end if;
  if v_otp.attempts >= 5 then
    raise exception 'Too many incorrect codes. Ask the patient to rebook.' using errcode = 'P0001';
  end if;

  if v_otp.otp <> btrim(coalesce(p_otp, '')) then
    update public.appointment_otps set attempts = attempts + 1 where appointment_id = p_appointment_id;
    return jsonb_build_object('ok', false, 'attempts_left', greatest(0, 4 - v_otp.attempts));
  end if;

  update public.appointments
  set status       = 'completed',
      otp_verified = true,
      doctor_notes = left(nullif(btrim(p_notes), ''), 2000)
  where id = p_appointment_id;

  return jsonb_build_object('ok', true);
end;
$$;

-- Patient reviews a completed visit (once).
create or replace function public.submit_review(p_appointment_id uuid, p_rating integer, p_comment text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_appt public.appointments%rowtype;
  v_id   uuid;
begin
  select * into v_appt from public.appointments where id = p_appointment_id;
  if not found or v_appt.patient_id <> auth.uid() then
    raise exception 'Appointment not found' using errcode = 'P0002';
  end if;
  if v_appt.status <> 'completed' then
    raise exception 'You can only review completed appointments' using errcode = 'P0001';
  end if;
  if p_rating is null or p_rating not between 1 and 5 then
    raise exception 'Rating must be between 1 and 5' using errcode = '22023';
  end if;

  begin
    insert into public.reviews (appointment_id, doctor_id, patient_id, rating, comment)
    values (p_appointment_id, v_appt.doctor_id, v_appt.patient_id, p_rating, left(nullif(btrim(p_comment), ''), 1000))
    returning id into v_id;
  exception when unique_violation then
    raise exception 'You have already reviewed this appointment' using errcode = 'P0001';
  end;

  return v_id;
end;
$$;

-- Supabase grants EXECUTE on new functions to anon/authenticated through default
-- privileges, so revoke from those roles explicitly, not only from PUBLIC.
revoke execute on function public.get_available_slots(uuid, date)            from public, anon, authenticated;
revoke execute on function public.book_appointment(uuid, date, time, text)   from public, anon, authenticated;
revoke execute on function public.respond_to_appointment(uuid, boolean)      from public, anon, authenticated;
revoke execute on function public.cancel_appointment(uuid, text)             from public, anon, authenticated;
revoke execute on function public.complete_appointment(uuid, text, text)     from public, anon, authenticated;
revoke execute on function public.submit_review(uuid, integer, text)         from public, anon, authenticated;
revoke execute on function public.handle_new_user()                          from public, anon, authenticated;
revoke execute on function public.handle_user_email_change()                 from public, anon, authenticated;
revoke execute on function public.set_updated_at()                           from public, anon, authenticated;
revoke execute on function public.validate_doctor_timezone()                 from public, anon, authenticated;

grant execute on function public.get_available_slots(uuid, date)          to anon, authenticated;
grant execute on function public.book_appointment(uuid, date, time, text) to authenticated;
grant execute on function public.respond_to_appointment(uuid, boolean)    to authenticated;
grant execute on function public.cancel_appointment(uuid, text)           to authenticated;
grant execute on function public.complete_appointment(uuid, text, text)   to authenticated;
grant execute on function public.submit_review(uuid, integer, text)       to authenticated;

-- -----------------------------------------------------------------------------
-- Realtime: dashboards subscribe to appointment changes (RLS still applies).
-- -----------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.appointments;
  end if;
end;
$$;
