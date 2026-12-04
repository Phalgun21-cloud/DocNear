import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useScroll, useSpring, useTransform } from 'motion/react';
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  CalendarCheck,
  CalendarClock,
  BarChart3,
  Check,
  KeyRound,
  Lock,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Stethoscope,
  UserCheck,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useSpecializations } from '../hooks/useSpecializations';
import { usePageTitle } from '../hooks/usePageTitle';
import { addDays, formatTime, todayInTimeZone } from '../lib/dates';
import { formatCurrency } from '../lib/format';
import { PATIENT_FAQ } from '../lib/faq';
import type { DirectoryDoctor, Slot } from '../types';
import { Avatar, Badge, ButtonLink } from '../components/ui';
import { CountUp, LiveDot } from '../components/fx';
import { Accordion } from '../components/Accordion';

interface NextSlot {
  doctor: DirectoryDoctor;
  date: string;
  time: string;
  dayOffset: number;
}

function useNextSlots(doctors: DirectoryDoctor[], count = 4) {
  const [slots, setSlots] = useState<NextSlot[] | null>(null);
  useEffect(() => {
    if (!doctors.length) return;
    let active = true;
    Promise.all(
      doctors
        .filter((d) => d.is_available)
        .slice(0, 6)
        .map(async (doctor) => {
          const today = todayInTimeZone(doctor.timezone);
          for (let i = 0; i < 5; i++) {
            const date = addDays(today, i);
            const { data } = await supabase.rpc('get_available_slots', { p_doctor_id: doctor.id, p_date: date });
            const open = ((data ?? []) as Slot[]).find((s) => s.is_available);
            if (open) return { doctor, date, time: open.slot_time, dayOffset: i } as NextSlot;
          }
          return null;
        }),
    ).then((rows) => {
      if (active) setSlots((rows.filter(Boolean) as NextSlot[]).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, count));
    });
    return () => {
      active = false;
    };
  }, [doctors, count]);
  return slots;
}

const dayLabel = (s: NextSlot) =>
  s.dayOffset === 0 ? 'Today' : s.dayOffset === 1 ? 'Tomorrow' : new Date(`${s.date}T00:00:00Z`).toLocaleDateString(undefined, { weekday: 'short', timeZone: 'UTC' });

const fadeUp = {
  initial: { opacity: 0, y: 14 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.45, ease: 'easeOut' as const },
};

function SectionHeading({ eyebrow, title, text, center }: { eyebrow: string; title: string; text?: string; center?: boolean }) {
  return (
    <motion.div {...fadeUp} className={center ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
      <p className="text-[13px] font-semibold text-accent-text">{eyebrow}</p>
      <h2 className="mt-2 text-2xl font-semibold tracking-tight text-fg sm:text-3xl">{title}</h2>
      {text && <p className="mt-3 text-[15px] leading-relaxed text-muted">{text}</p>}
    </motion.div>
  );
}

export default function Landing() {
  usePageTitle(null);
  const navigate = useNavigate();
  const { specializations } = useSpecializations();
  const [query, setQuery] = useState('');
  const [doctors, setDoctors] = useState<DirectoryDoctor[]>([]);

  useEffect(() => {
    supabase
      .from('doctor_directory')
      .select('*')
      .order('avg_rating', { ascending: false })
      .order('review_count', { ascending: false })
      .limit(200)
      .then(({ data }) => setDoctors((data ?? []) as DirectoryDoctor[]));
  }, []);

  const nextSlots = useNextSlots(doctors);
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress: heroProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const previewY = useTransform(heroProgress, [0, 1], [0, -60]);
  const blobY = useTransform(heroProgress, [0, 1], [0, 120]);
  const stepsRef = useRef<HTMLOListElement>(null);
  const { scrollYProgress: stepsProgress } = useScroll({ target: stepsRef, offset: ['start 85%', 'end 55%'] });
  const stepsLine = useSpring(stepsProgress, { stiffness: 120, damping: 30 });
  const featured = useMemo(() => doctors.filter((d) => d.is_available).slice(0, 4), [doctors]);
  const stats = useMemo(() => {
    const reviewed = doctors.filter((d) => d.review_count > 0);
    const total = reviewed.reduce((n, d) => n + d.review_count, 0);
    const avg = total ? reviewed.reduce((n, d) => n + Number(d.avg_rating) * d.review_count, 0) / total : 0;
    return { doctors: doctors.length, accepting: doctors.filter((d) => d.is_available).length, avg };
  }, [doctors]);
  const specCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const d of doctors) if (d.specialization_id) m.set(d.specialization_id, (m.get(d.specialization_id) ?? 0) + 1);
    return m;
  }, [doctors]);

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/doctors?q=${encodeURIComponent(q)}` : '/doctors');
  };

  return (
    <div>
      {/* ------------------------------------------------------------ Hero */}
      <section ref={heroRef} className="relative overflow-hidden border-b border-line/70">
        <div className="dot-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" aria-hidden />
        <motion.div style={{ y: blobY }} className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="absolute -top-24 left-[8%] h-[380px] w-[380px] animate-float rounded-full bg-accent/20 blur-3xl" />
          <div className="absolute right-[6%] top-10 h-[320px] w-[320px] animate-float rounded-full bg-accent-2/20 blur-3xl [animation-delay:-3s]" />
        </motion.div>
        <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 pb-20 pt-14 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:px-8 lg:pt-20">
          <div>
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
              <span className="inline-flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-1 text-xs font-medium text-fg-2 shadow-xs">
                <LiveDot /> {stats.accepting ? `${stats.accepting} doctors taking bookings now` : 'Live availability'}
              </span>
            </motion.div>
            <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.05 }} className="mt-5 text-4xl font-semibold tracking-tight text-fg sm:text-5xl lg:text-[56px] lg:leading-[1.05]">
              Book trusted doctors near you, <span className="text-gradient">in minutes.</span>
            </motion.h1>
            <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }} className="mt-4 max-w-xl text-[16px] leading-relaxed text-muted">
              See real open slots, request a time that suits you, and get confirmed by the doctor. No phone calls, no waiting on hold.
            </motion.p>

            <motion.form onSubmit={onSearch} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.15 }} className="glass mt-7 flex max-w-xl flex-col gap-2 rounded-2xl p-2 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
                <label htmlFor="landing-search" className="sr-only">
                  Search doctors
                </label>
                <input
                  id="landing-search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Specialty, doctor or city"
                  className="h-11 w-full rounded-lg bg-transparent pl-9 pr-3 text-[15px] text-fg outline-none placeholder:text-faint focus-visible:!shadow-none"
                />
              </div>
              <button type="submit" className="group inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-gradient px-5 text-sm font-semibold text-white shadow-[0_10px_24px_-12px_rgb(var(--accent)/0.9)] transition hover:brightness-110 active:scale-[0.98]">
                Find doctors <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>
            </motion.form>

            <div className="mt-4 flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs text-muted">Popular:</span>
              {specializations.slice(0, 5).map((s) => (
                <Link key={s.id} to={`/doctors?spec=${s.id}`} className="rounded-md border border-line bg-panel px-2 py-1 text-xs text-fg-2 transition-colors hover:border-accent/40 hover:text-accent-text">
                  {s.name}
                </Link>
              ))}
            </div>

            <dl className="mt-10 grid max-w-md grid-cols-3 gap-6">
              {[
                { k: 'Doctors', v: stats.doctors ? <CountUp value={stats.doctors} /> : '—' },
                { k: 'Specialties', v: specializations.length ? <CountUp value={specializations.length} /> : '—' },
                { k: 'Avg. rating', v: stats.avg ? <CountUp value={stats.avg} decimals={1} /> : '—' },
              ].map((s) => (
                <div key={s.k}>
                  <dt className="text-xs text-muted">{s.k}</dt>
                  <dd className="mt-0.5 text-2xl font-semibold tabular-nums text-fg">{s.v}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Product preview with live data */}
          <motion.div style={{ y: previewY }} initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, delay: 0.15 }} className="relative">
            <div className="absolute -inset-4 rounded-[28px] bg-brand-gradient opacity-[0.12] blur-2xl" aria-hidden />
            <div className="relative overflow-hidden rounded-2xl border border-line bg-panel shadow-pop">
              <div className="flex items-center gap-1.5 border-b border-line bg-subtle/60 px-4 py-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
                <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
                <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
                <span className="ml-3 text-xs text-muted">Soonest availability</span>
                <span className="ml-auto flex items-center gap-1.5 text-xs text-success-text">
                  <LiveDot /> Live
                </span>
              </div>
              <ul className="divide-y divide-line">
                {nextSlots === null
                  ? Array.from({ length: 4 }, (_, i) => (
                      <li key={i} className="flex items-center gap-3 px-4 py-3">
                        <div className="skeleton h-9 w-9 rounded-full" />
                        <div className="flex-1 space-y-1.5">
                          <div className="skeleton h-3 w-1/2" />
                          <div className="skeleton h-2.5 w-1/3" />
                        </div>
                      </li>
                    ))
                  : nextSlots.map((s, i) => (
                      <motion.li key={s.doctor.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.08 }}>
                        <Link to={`/doctors?d=${s.doctor.id}`} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-subtle/60">
                          <Avatar name={s.doctor.full_name} size="sm" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13.5px] font-medium text-fg">Dr. {s.doctor.full_name}</p>
                            <p className="truncate text-xs text-muted">
                              {s.doctor.specialization} · {formatCurrency(s.doctor.consultation_fee)}
                            </p>
                          </div>
                          <Badge tone={s.dayOffset === 0 ? 'success' : 'neutral'}>
                            {dayLabel(s)} {formatTime(s.time)}
                          </Badge>
                        </Link>
                      </motion.li>
                    ))}
                {nextSlots?.length === 0 && <li className="px-4 py-8 text-center text-[13px] text-muted">No open slots in the next few days.</li>}
              </ul>
              <Link to="/doctors" className="flex items-center justify-center gap-1.5 border-t border-line px-4 py-2.5 text-[13px] font-medium text-accent-text hover:bg-subtle/60">
                Browse all doctors <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="glass absolute -right-3 -top-12 hidden animate-float rounded-xl p-3 sm:block">
              <p className="flex items-center gap-1.5 text-xs font-medium text-fg">
                <KeyRound className="h-3.5 w-3.5 text-accent-text" /> Visit code issued
              </p>
              <p className="mt-0.5 text-[11px] text-muted">Shown only to the patient after confirmation</p>
            </div>
            <div className="glass absolute -bottom-6 -left-6 hidden animate-float items-center gap-2.5 rounded-xl p-3 [animation-delay:-2.5s] md:flex">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-success-soft text-success-text">
                <Check className="h-4 w-4" strokeWidth={3} />
              </span>
              <span>
                <span className="block text-xs font-semibold text-fg">Appointment confirmed</span>
                <span className="block text-[11px] text-muted">Patients are notified instantly</span>
              </span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ---------------------------------------------------- Specialty marquee */}
      {specializations.length > 0 && (
        <div className="relative overflow-hidden border-b border-line/70 bg-panel/50 py-4 backdrop-blur-sm [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
          <div className="flex w-max animate-marquee gap-3 hover:[animation-play-state:paused]">
            {[...specializations, ...specializations].map((sp, i) => (
              <Link
                key={`${sp.id}-${i}`}
                to={`/doctors?spec=${sp.id}`}
                tabIndex={i >= specializations.length ? -1 : undefined}
                aria-hidden={i >= specializations.length || undefined}
                className="flex items-center gap-2 rounded-full border border-line bg-panel px-3.5 py-1.5 text-[13px] font-medium text-fg-2 shadow-xs transition-colors hover:border-accent/40 hover:text-accent-text"
              >
                <span className={i % 2 ? 'h-1.5 w-1.5 rounded-full bg-accent-2' : 'h-1.5 w-1.5 rounded-full bg-accent'} />
                {sp.name}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- How it works */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
        <SectionHeading center eyebrow="How it works" title="From search to visit in four steps" text="Built around real availability, so what you book is what you get." />
        <ol ref={stepsRef} className="relative mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <span className="absolute left-[12%] right-[12%] top-[38px] hidden h-px bg-line lg:block" aria-hidden />
          <motion.span style={{ scaleX: stepsLine }} className="absolute left-[12%] right-[12%] top-[38px] hidden h-0.5 origin-left rounded-full bg-brand-gradient lg:block" aria-hidden />
          {[
            { icon: Search, t: 'Find the right doctor', d: 'Filter by specialty, rating, fee or distance from you.' },
            { icon: CalendarCheck, t: 'Request an open slot', d: 'Pick from the doctor’s real hours. Slots can’t be double-booked.' },
            { icon: Bell, t: 'Get confirmed', d: 'The doctor accepts and your dashboard updates instantly.' },
            { icon: KeyRound, t: 'Check in with your code', d: 'Share your private 6-digit code at the clinic.' },
          ].map((s, i) => (
            <motion.li key={s.t} {...fadeUp} transition={{ ...fadeUp.transition, delay: i * 0.06 }} className="panel card-hover relative p-5">
              <span className="absolute right-4 top-4 text-xs font-medium tabular-nums text-faint">0{i + 1}</span>
              <span className={`relative flex h-9 w-9 items-center justify-center rounded-lg text-white shadow-xs ${i % 2 ? 'bg-accent-2' : 'bg-accent'}`}>
                <s.icon className="h-4 w-4" />
              </span>
              <p className="mt-4 text-[14px] font-semibold text-fg">{s.t}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-muted">{s.d}</p>
            </motion.li>
          ))}
        </ol>
      </section>

      {/* ---------------------------------------------------- Patient features */}
      <section className="border-y border-line bg-panel">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
          <SectionHeading eyebrow="For patients" title="Everything you need to see a doctor, nothing you don’t" />
          <div className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: CalendarClock, t: 'Real availability', d: 'Open slots come straight from each doctor’s published hours and live bookings.' },
              { icon: MapPin, t: 'Doctors near you', d: 'Share your location to sort doctors by distance, with map links to every clinic.' },
              { icon: Bell, t: 'Live updates', d: 'Confirmations, declines and cancellations appear the moment they happen.' },
              { icon: KeyRound, t: 'Verified visits', d: 'A private visit code confirms the appointment and unlocks honest reviews.' },
              { icon: Star, t: 'Reviews from real visits', d: 'Only patients who completed a visit can review, so ratings mean something.' },
              { icon: Sparkles, t: 'Health assistant', d: 'Not sure who to see? Ask the assistant for general guidance on specialties.' },
            ].map((f, i) => (
              <div key={f.t} className="group relative bg-panel p-6 transition-colors hover:bg-subtle/40">
                <span className={`flex h-9 w-9 items-center justify-center rounded-lg transition-transform duration-300 group-hover:scale-110 ${i % 2 ? 'bg-success-soft text-success-text' : 'bg-accent-soft text-accent-text'}`}>
                  <f.icon className="h-[18px] w-[18px]" />
                </span>
                <p className="mt-3 text-[14px] font-semibold text-fg">{f.t}</p>
                <p className="mt-1 text-[13px] leading-relaxed text-muted">{f.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------- Specialties + doctors */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow="Specialties" title="Browse by area of care" />
          <ButtonLink to="/doctors" variant="secondary">
            View all doctors
          </ButtonLink>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {specializations.map((s) => (
            <Link key={s.id} to={`/doctors?spec=${s.id}`} className="card-hover group flex items-center justify-between rounded-xl border border-line bg-panel px-4 py-3 shadow-xs">
              <span className="min-w-0">
                <span className="block truncate text-[13.5px] font-medium text-fg group-hover:text-accent-text">{s.name}</span>
                <span className="block text-xs text-muted">
                  {specCounts.get(s.id) ?? 0} {specCounts.get(s.id) === 1 ? 'doctor' : 'doctors'}
                </span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-accent-text" />
            </Link>
          ))}
        </div>

        {featured.length > 0 && (
          <div className="mt-14">
            <h3 className="text-[15px] font-semibold text-fg">Highly rated and taking bookings</h3>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {featured.map((d) => (
                <Link key={d.id} to={`/doctors?d=${d.id}`} className="card-hover group rounded-xl border border-line bg-panel p-4 shadow-xs">
                  <div className="flex items-center gap-3">
                    <Avatar name={d.full_name} />
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-semibold text-fg group-hover:text-accent-text">Dr. {d.full_name}</p>
                      <p className="truncate text-xs text-muted">{d.specialization}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-[13px]">
                    <span className="flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {d.review_count > 0 ? <span className="font-medium tabular-nums text-fg">{Number(d.avg_rating).toFixed(1)}</span> : <span className="text-muted">New</span>}
                    </span>
                    <span className="font-semibold tabular-nums text-fg">{formatCurrency(d.consultation_fee)}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* ---------------------------------------------------- For doctors */}
      <section id="for-doctors" className="scroll-mt-20 border-y border-line bg-panel">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <SectionHeading eyebrow="For doctors" title="Run your bookings from one calm dashboard" text="Publish your hours once. DocNear turns them into bookable slots, routes requests to you, and verifies every visit." />
            <ul className="mt-6 space-y-3">
              {[
                'Accept or decline requests in one click; patients are notified instantly',
                'Today’s agenda, a 14-day bookings chart and a full appointments table',
                'Weekly working hours, appointment length and an availability switch',
                'Visit completion with the patient’s code, plus notes they can read',
              ].map((t) => (
                <li key={t} className="flex items-start gap-2.5 text-[14px] text-fg-2">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success-soft text-success-text">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-2">
              <ButtonLink to="/signup/doctor" icon={<Stethoscope className="h-4 w-4" />}>
                List your practice
              </ButtonLink>
              <ButtonLink to="/login" variant="secondary">
                Doctor sign in
              </ButtonLink>
            </div>
          </div>
          <motion.div {...fadeUp} className="grid grid-cols-2 gap-3">
            {[
              { icon: UserCheck, t: 'Requests', d: 'Inline accept / decline' },
              { icon: BarChart3, t: 'Insights', d: 'Bookings per day' },
              { icon: CalendarClock, t: 'Hours', d: 'Weekly schedule editor' },
              { icon: BadgeCheck, t: 'Verification', d: 'Code-checked visits' },
            ].map((c) => (
              <div key={c.t} className="rounded-lg border border-line bg-canvas p-5">
                <span className="flex h-9 w-9 items-center justify-center rounded-md bg-accent text-accent-fg">
                  <c.icon className="h-4 w-4" />
                </span>
                <p className="mt-4 text-[14px] font-semibold text-fg">{c.t}</p>
                <p className="mt-0.5 text-[13px] text-muted">{c.d}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ---------------------------------------------------- Trust */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
        <SectionHeading center eyebrow="Privacy & safety" title="Built to protect patient information" />
        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            { icon: Lock, t: 'Your data stays yours', d: 'Every record is locked to its owner at the database level. Doctors only see patients who booked with them.' },
            { icon: ShieldCheck, t: 'Rules enforced on the server', d: 'Bookings, cancellations and visit completion are validated server-side. The app can’t bypass them.' },
            { icon: KeyRound, t: 'Private visit codes', d: 'Codes are visible only to the patient and lock after five wrong attempts.' },
          ].map((f, i) => (
            <motion.div key={f.t} {...fadeUp} transition={{ ...fadeUp.transition, delay: i * 0.06 }} className="rounded-lg border border-line bg-panel p-6 shadow-xs">
              <f.icon className="h-5 w-5 text-accent-text" />
              <p className="mt-3 text-[14px] font-semibold text-fg">{f.t}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-muted">{f.d}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ---------------------------------------------------- FAQ */}
      <section className="border-t border-line bg-panel">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.4fr] lg:px-8">
          <div>
            <SectionHeading eyebrow="FAQ" title="Questions, answered" text="Can’t find what you’re looking for?" />
            <Link to="/help" className="mt-3 inline-flex items-center gap-1 text-[14px] font-medium text-accent-text hover:underline">
              Visit the help centre <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <Accordion items={PATIENT_FAQ} />
        </div>
      </section>

      {/* ---------------------------------------------------- CTA */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-xl bg-accent px-6 py-12 text-center text-accent-fg sm:px-12">
          <div className="pointer-events-none absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_20%_20%,white,transparent_40%),radial-gradient(circle_at_80%_80%,white,transparent_35%)]" aria-hidden />
          <h2 className="relative text-2xl font-semibold tracking-tight sm:text-3xl">Your next appointment is a few clicks away</h2>
          <p className="relative mx-auto mt-3 max-w-xl text-[15px] text-accent-fg/80">Create a free account to book, track and review your visits.</p>
          <div className="relative mt-7 flex flex-wrap justify-center gap-2">
            <Link to="/signup/patient" className="inline-flex h-10 items-center rounded-lg bg-white px-5 text-sm font-semibold text-accent transition hover:bg-white/90">
              Create free account
            </Link>
            <Link to="/doctors" className="inline-flex h-10 items-center rounded-lg border border-white/30 px-5 text-sm font-semibold text-white transition hover:bg-white/10">
              Browse doctors
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
