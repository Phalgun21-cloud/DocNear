-- =============================================================================
-- DocNear demo data
--
-- Creates demo accounts (password for all: demo1234) the way Supabase Auth
-- expects them, including auth.identities, so e-mail/password sign-in works.
-- The on_auth_user_created trigger builds the profile/doctor/patient rows from
-- raw_user_meta_data; we then enrich doctors with location and bio.
--
-- Safe to run more than once.
-- Local:  applied automatically by `supabase db reset`
-- Cloud:  `npx supabase db push --include-seed` or paste into the SQL editor
-- =============================================================================

create or replace function pg_temp.create_demo_user(p_id uuid, p_email text, p_meta jsonb)
returns void
language plpgsql
as $$
begin
  if exists (select 1 from auth.users where id = p_id or email = p_email) then
    return;
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000', p_id, 'authenticated', 'authenticated', p_email,
    extensions.crypt('demo1234', extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, p_meta, now(), now(),
    '', '', '', ''
  );

  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    gen_random_uuid(), p_id, p_id::text,
    jsonb_build_object('sub', p_id::text, 'email', p_email, 'email_verified', true),
    'email', now(), now(), now()
  );
end;
$$;

do $$
declare
  spec record;
begin
  -- Doctors ------------------------------------------------------------------
  for spec in
    select * from (values
      ('11111111-1111-4111-8111-000000000001'::uuid, 'sarah.johnson@docnear.com', 'Sarah Johnson',  'Cardiologist',      'MD, FACC',           15, 150, '123 Medical Plaza, Midtown',        'New York', 40.7580, -73.9855, 'Board-certified cardiologist focused on preventive cardiology, hypertension and heart-failure management.'),
      ('11111111-1111-4111-8111-000000000002'::uuid, 'michael.chen@docnear.com',  'Michael Chen',   'Dermatologist',     'MD, FAAD',           10, 120, '456 Health Center, Downtown',       'New York', 40.7489, -73.9680, 'Treats acne, eczema, psoriasis and skin cancer screening. Gentle, evidence-based skincare advice.'),
      ('11111111-1111-4111-8111-000000000003'::uuid, 'emily.davis@docnear.com',   'Emily Davis',    'Pediatrician',      'MD, FAAP',            8, 100, '789 Children''s Clinic, West Side', 'New York', 40.7614, -73.9776, 'Caring for newborns through teens: check-ups, vaccinations, growth and development.'),
      ('11111111-1111-4111-8111-000000000004'::uuid, 'james.wilson@docnear.com',  'James Wilson',   'Orthopedic',        'MD, MS (Ortho)',     12, 180, '321 Orthopedic Clinic, East Side',  'New York', 40.7589, -73.9851, 'Sports injuries, joint pain, fractures and post-operative rehabilitation planning.'),
      ('11111111-1111-4111-8111-000000000005'::uuid, 'lisa.anderson@docnear.com', 'Lisa Anderson',  'General Physician', 'MBBS, MD',           20,  80, '654 Family Care Center, Queens',    'New York', 40.7282, -73.7949, 'Two decades of family medicine. Annual physicals, chronic disease management and referrals.'),
      ('11111111-1111-4111-8111-000000000006'::uuid, 'priya.sharma@docnear.com',  'Priya Sharma',   'Gynecologist',      'MBBS, MS (OBG)',      9, 130, '22 Women''s Health Center, Chelsea', 'New York', 40.7465, -74.0014, 'Women''s health across all life stages, prenatal care and fertility counselling.'),
      ('11111111-1111-4111-8111-000000000007'::uuid, 'david.kim@docnear.com',     'David Kim',      'Neurologist',       'MD, PhD',            14, 200, '88 Neuro Institute, Upper East',    'New York', 40.7736, -73.9566, 'Migraines, epilepsy, sleep disorders and memory concerns.'),
      ('11111111-1111-4111-8111-000000000008'::uuid, 'ana.lopez@docnear.com',     'Ana Lopez',      'Dentist',           'DDS',                 6,  70, '15 Bright Smile Dental, Brooklyn',  'New York', 40.6782, -73.9442, 'General and cosmetic dentistry, cleanings, fillings and whitening.')
    ) as t(id, email, full_name, specialization, qualification, experience, fee, address, city, lat, lng, bio)
  loop
    perform pg_temp.create_demo_user(
      spec.id,
      spec.email,
      jsonb_build_object(
        'user_type', 'doctor',
        'full_name', spec.full_name,
        'phone', '+1 (555) 010-' || lpad(right(spec.id::text, 2), 4, '0'),
        'specialization_id', (select id::text from public.specializations where name = spec.specialization),
        'qualification', spec.qualification,
        'experience_years', spec.experience::text,
        'consultation_fee', spec.fee::text,
        'address', spec.address,
        'city', spec.city,
        'timezone', 'America/New_York'
      )
    );

    update public.doctors
    set latitude  = spec.lat,
        longitude = spec.lng,
        bio       = coalesce(bio, spec.bio)
    where id = spec.id;
  end loop;

  -- Saturday mornings for a couple of doctors.
  insert into public.doctor_schedules (doctor_id, day_of_week, start_time, end_time) values
    ('11111111-1111-4111-8111-000000000003', 6, '09:00', '13:00'),
    ('11111111-1111-4111-8111-000000000005', 6, '10:00', '14:00')
  on conflict (doctor_id, day_of_week) do nothing;

  -- Patients -----------------------------------------------------------------
  perform pg_temp.create_demo_user(
    '22222222-2222-4222-8222-000000000001', 'patient@docnear.com',
    '{"user_type":"patient","full_name":"Alex Morgan","phone":"+1 (555) 020-0001","date_of_birth":"1992-04-18","gender":"other"}'::jsonb
  );
  perform pg_temp.create_demo_user(
    '22222222-2222-4222-8222-000000000002', 'jordan.lee@docnear.com',
    '{"user_type":"patient","full_name":"Jordan Lee","phone":"+1 (555) 020-0002","date_of_birth":"1987-11-02","gender":"male"}'::jsonb
  );

  -- Past completed visits with reviews (so ratings show up) --------------------
  insert into public.appointments (id, patient_id, doctor_id, appointment_date, appointment_time, status, symptoms, otp_verified, doctor_notes)
  values
    ('33333333-3333-4333-8333-000000000001', '22222222-2222-4222-8222-000000000001', '11111111-1111-4111-8111-000000000001', current_date - 30, '10:00', 'completed', 'Occasional chest tightness after exercise', true, 'ECG normal. Advised stress test if symptoms persist.'),
    ('33333333-3333-4333-8333-000000000002', '22222222-2222-4222-8222-000000000002', '11111111-1111-4111-8111-000000000001', current_date - 21, '11:30', 'completed', 'Routine blood pressure review', true, 'BP well controlled. Continue medication.'),
    ('33333333-3333-4333-8333-000000000003', '22222222-2222-4222-8222-000000000001', '11111111-1111-4111-8111-000000000005', current_date - 14, '09:30', 'completed', 'Annual physical', true, 'All good. Repeat in 12 months.'),
    ('33333333-3333-4333-8333-000000000004', '22222222-2222-4222-8222-000000000002', '11111111-1111-4111-8111-000000000002', current_date - 10, '14:00', 'completed', 'Persistent rash on forearm', true, 'Contact dermatitis. Prescribed topical steroid.')
  on conflict (id) do nothing;

  insert into public.reviews (appointment_id, doctor_id, patient_id, rating, comment)
  values
    ('33333333-3333-4333-8333-000000000001', '11111111-1111-4111-8111-000000000001', '22222222-2222-4222-8222-000000000001', 5, 'Very thorough and explained everything clearly.'),
    ('33333333-3333-4333-8333-000000000002', '11111111-1111-4111-8111-000000000001', '22222222-2222-4222-8222-000000000002', 4, 'Great doctor, short wait time.'),
    ('33333333-3333-4333-8333-000000000003', '11111111-1111-4111-8111-000000000005', '22222222-2222-4222-8222-000000000001', 5, 'Friendly and efficient. Highly recommend.'),
    ('33333333-3333-4333-8333-000000000004', '11111111-1111-4111-8111-000000000002', '22222222-2222-4222-8222-000000000002', 4, 'Rash cleared up within a week.')
  on conflict (appointment_id) do nothing;

  -- A third patient and live, upcoming activity so dashboards have something to show
  perform pg_temp.create_demo_user(
    '22222222-2222-4222-8222-000000000003', 'maria.garcia@docnear.com',
    '{"user_type":"patient","full_name":"Maria Garcia","phone":"+1 (555) 020-0003","date_of_birth":"1979-06-25","gender":"female"}'::jsonb
  );

  insert into public.appointments (id, patient_id, doctor_id, appointment_date, appointment_time, status, symptoms, otp_verified, doctor_notes)
  values
    ('33333333-3333-4333-8333-000000000005', '22222222-2222-4222-8222-000000000003', '11111111-1111-4111-8111-000000000001', current_date - 3, '15:00', 'completed', 'Palpitations when lying down', true, 'Holter monitor ordered. Reduce caffeine.'),
    ('33333333-3333-4333-8333-000000000006', '22222222-2222-4222-8222-000000000003', '11111111-1111-4111-8111-000000000002', current_date - 6, '10:00', 'completed', 'Dry patches on both hands', true, 'Mild eczema. Emollient twice daily.'),
    ('33333333-3333-4333-8333-000000000007', '22222222-2222-4222-8222-000000000001', '11111111-1111-4111-8111-000000000001', current_date + 1, '10:30', 'confirmed', 'Follow-up on stress test results', false, null),
    ('33333333-3333-4333-8333-000000000008', '22222222-2222-4222-8222-000000000002', '11111111-1111-4111-8111-000000000001', current_date + 2, '11:00', 'confirmed', 'Blood pressure medication review', false, null),
    ('33333333-3333-4333-8333-000000000009', '22222222-2222-4222-8222-000000000003', '11111111-1111-4111-8111-000000000001', current_date + 2, '09:30', 'pending', 'Shortness of breath when climbing stairs', false, null),
    ('33333333-3333-4333-8333-000000000010', '22222222-2222-4222-8222-000000000002', '11111111-1111-4111-8111-000000000001', current_date + 4, '14:00', 'pending', 'Second opinion on cholesterol results', false, null),
    ('33333333-3333-4333-8333-000000000011', '22222222-2222-4222-8222-000000000001', '11111111-1111-4111-8111-000000000005', current_date + 3, '11:30', 'pending', 'Persistent cough for two weeks', false, null)
  on conflict (id) do nothing;

  insert into public.appointment_otps (appointment_id, otp)
  values
    ('33333333-3333-4333-8333-000000000007', '482915'),
    ('33333333-3333-4333-8333-000000000008', '730264'),
    ('33333333-3333-4333-8333-000000000009', '159307'),
    ('33333333-3333-4333-8333-000000000010', '864521'),
    ('33333333-3333-4333-8333-000000000011', '275148')
  on conflict (appointment_id) do nothing;

  insert into public.reviews (appointment_id, doctor_id, patient_id, rating, comment)
  values
    ('33333333-3333-4333-8333-000000000005', '11111111-1111-4111-8111-000000000001', '22222222-2222-4222-8222-000000000003', 5, 'Took my worries seriously and had a clear plan.'),
    ('33333333-3333-4333-8333-000000000006', '11111111-1111-4111-8111-000000000002', '22222222-2222-4222-8222-000000000003', 5, 'Quick, kind and the cream worked.')
  on conflict (appointment_id) do nothing;
end;
$$;
