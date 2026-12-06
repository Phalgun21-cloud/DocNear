import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useScroll, useSpring } from 'motion/react';
import {
  Activity,
  ArrowRight,
  Baby,
  BadgeCheck,
  BellRing,
  Bone,
  Brain,
  CalendarCheck2,
  CalendarDays,
  Check,
  Clock3,
  Droplet,
  Ear,
  Eye,
  Flower2,
  HeartPulse,
  KeyRound,
  Lock,
  MapPin,
  MessageCircleHeart,
  Search,
  ShieldCheck,
  Smile,
  Sparkles,
  Stethoscope,
  UserRoundSearch,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useSpecializations } from '../hooks/useSpecializations';
import { usePageTitle } from '../hooks/usePageTitle';
import { useUI } from '../contexts/UIContext';
import { PATIENT_FAQ } from '../lib/faq';
import { PHOTOS, type Photo } from '../lib/media';
import { ButtonLink } from '../components/ui';
import { Accordion } from '../components/Accordion';
import { Aurora, FloatingSymbols, GridBeams, Heartbeat, ParallaxOrbs, Particles, PulseRings, SpotlightArea } from '../components/backgrounds';
import { cn, panningGradient } from '../lib/styles';

/* ================================================================ helpers */

const ease = [0.22, 1, 0.36, 1] as const;
const reveal = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.7, ease },
};
const stagger = (i: number) => ({ ...reveal, transition: { ...reveal.transition, delay: i * 0.08 } });

/** Shown when specialties can't be loaded, so the page never sits on placeholders. */
const FALLBACK_SPECIALTIES: { name: string; description: string }[] = [
  { name: 'General Physician', description: 'Primary care for common illnesses, check-ups and referrals' },
  { name: 'Cardiologist', description: 'Heart and blood vessel conditions' },
  { name: 'Dermatologist', description: 'Skin, hair and nail conditions' },
  { name: 'Pediatrician', description: 'Medical care for infants, children and teens' },
  { name: 'Orthopedic', description: 'Bones, joints, ligaments and muscles' },
  { name: 'Gynecologist', description: 'Women’s reproductive health' },
  { name: 'Neurologist', description: 'Brain, spine and nervous system disorders' },
  { name: 'Dentist', description: 'Teeth, gums and oral health' },
];

const SPECIALTY_ICONS: Record<string, LucideIcon> = {
  'General Physician': Stethoscope,
  Cardiologist: HeartPulse,
  Dermatologist: Sparkles,
  Pediatrician: Baby,
  Orthopedic: Bone,
  Gynecologist: Flower2,
  Neurologist: Brain,
  Psychiatrist: MessageCircleHeart,
  Dentist: Smile,
  Ophthalmologist: Eye,
  'ENT Specialist': Ear,
  Endocrinologist: Droplet,
};

function Img({ photo, w, h, className, priority }: { photo: Photo; w: number; h: number; className?: string; priority?: boolean }) {
  return (
    <img
      src={photo.src(w, h)}
      srcSet={`${photo.src(w, h)} 1x, ${photo.src(w * 2, h * 2)} 2x`}
      alt={photo.alt}
      width={w}
      height={h}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      {...(priority ? { fetchpriority: 'high' } : {})}
      onLoad={(e) => e.currentTarget.classList.add('opacity-100')}
      className={cn('h-full w-full object-cover opacity-0 transition-opacity duration-700', className)}
    />
  );
}

/** Two layered, slowly drifting waves used as section dividers. */
function Waves({ className, front = 'rgb(var(--canvas))', back }: { className?: string; front?: string; back?: string }) {
  const d = 'M0 40 C 120 10, 240 10, 360 40 S 600 70, 720 40 S 960 10, 1080 40 S 1320 70, 1440 40 V80 H0 Z';
  return (
    <div className={cn('pointer-events-none absolute inset-x-0 h-20 overflow-hidden', className)} aria-hidden>
      <svg className="absolute bottom-0 h-full w-[200%] animate-wave-slow" viewBox="0 0 2880 80" preserveAspectRatio="none">
        <path d={d} fill={back ?? front} opacity={0.45} />
        <path d={d} transform="translate(1440 0)" fill={back ?? front} opacity={0.45} />
      </svg>
      <svg className="absolute bottom-0 h-[70%] w-[200%] animate-wave" viewBox="0 0 2880 80" preserveAspectRatio="none">
        <path d={d} fill={front} />
        <path d={d} transform="translate(1440 0)" fill={front} />
      </svg>
    </div>
  );
}

function Eyebrow({ children, light }: { children: ReactNode; light?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2 rounded-full px-3 py-1 text-[12px] font-semibold', light ? 'bg-white/10 text-white ring-1 ring-white/20' : 'bg-accent-soft text-accent-text ring-1 ring-accent/15')}>
      <span className={cn('h-1.5 w-1.5 rounded-full', light ? 'bg-emerald-300' : 'bg-accent-2')} />
      {children}
    </span>
  );
}

function SectionTitle({ eyebrow, title, lead, center, light }: { eyebrow: string; title: ReactNode; lead?: ReactNode; center?: boolean; light?: boolean }) {
  return (
    <motion.div {...reveal} className={cn('max-w-2xl', center && 'mx-auto text-center')}>
      <Eyebrow light={light}>{eyebrow}</Eyebrow>
      <h2 className={cn('display mt-4 text-[32px] leading-[1.12] sm:text-[42px]', light && 'text-white')}>{title}</h2>
      {lead && <p className={cn('mt-4 text-[16.5px] leading-[1.7]', light ? 'text-white/70' : 'text-muted')}>{lead}</p>}
    </motion.div>
  );
}

function FloatCard({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('absolute rounded-2xl border border-line bg-panel/95 p-3.5 shadow-[0_20px_45px_-20px_rgb(16_24_40/0.35)] backdrop-blur', className)}>{children}</div>;
}

/* ================================================================== hero */

function Hero() {
  const navigate = useNavigate();
  const { specializations } = useSpecializations();
  const [spec, setSpec] = useState('');
  const [where, setWhere] = useState('');

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (spec) p.set('spec', spec);
    if (where.trim()) p.set('q', where.trim());
    navigate(`/doctors${p.toString() ? `?${p}` : ''}`);
  };

  return (
    <SpotlightArea className="mesh noise relative -mt-16 overflow-hidden pt-16" size={640}>
      <Aurora />
      <GridBeams />
      <FloatingSymbols />
      <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-14 px-4 pb-36 pt-12 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:px-8 lg:pb-44 lg:pt-16">
        <div>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease }}>
            <Eyebrow>Free for patients · Confirmed by real doctors</Eyebrow>
          </motion.div>
          <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.05, ease }} className="display mt-6 text-[42px] leading-[1.05] sm:text-[56px] lg:text-[60px]">
            Find the right doctor. <span className="text-brand">Book with confidence.</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.12, ease }} className="mt-6 max-w-xl text-[17px] leading-[1.7] text-muted">
            Search by specialty or location, compare verified profiles and request a time from the doctor’s own calendar. You get a confirmation, not a call-back.
          </motion.p>

          <motion.form
            onSubmit={onSearch}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2, ease }}
            className="mt-8 grid max-w-xl grid-cols-1 gap-2 rounded-2xl border border-line bg-panel p-2 shadow-[0_24px_50px_-28px_rgb(29_78_216/0.45)] sm:grid-cols-[1.1fr_1fr_auto]"
          >
            <label className="group relative flex items-center rounded-xl px-3 transition-colors focus-within:bg-subtle hover:bg-subtle/70">
              <Stethoscope className="h-4 w-4 shrink-0 text-accent" />
              <span className="sr-only">Specialty</span>
              <select value={spec} onChange={(e) => setSpec(e.target.value)} className="h-12 w-full cursor-pointer appearance-none bg-transparent pl-2.5 text-[14.5px] text-fg outline-none focus-visible:!shadow-none">
                <option value="">Any specialty</option>
                {specializations.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="relative flex items-center rounded-xl px-3 transition-colors focus-within:bg-subtle hover:bg-subtle/70 sm:border-l sm:border-line">
              <MapPin className="h-4 w-4 shrink-0 text-accent-2" />
              <span className="sr-only">City, area or doctor name</span>
              <input value={where} onChange={(e) => setWhere(e.target.value)} placeholder="City or doctor name" className="h-12 w-full bg-transparent pl-2.5 text-[14.5px] text-fg outline-none placeholder:text-faint focus-visible:!shadow-none" />
            </label>
            <button type="submit" className="bg-brand group inline-flex h-12 items-center justify-center gap-2 rounded-xl px-6 text-[14.5px] font-semibold text-white shadow-[0_10px_24px_-12px_rgb(29_78_216/0.8)] transition-[transform,filter] hover:brightness-110 active:scale-[0.98]">
              <Search className="h-4 w-4" />
              Search
            </button>
          </motion.form>

          <motion.ul initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.35 }} className="mt-7 flex flex-wrap gap-x-6 gap-y-3 text-[13.5px] text-fg-2">
            {[
              { icon: BadgeCheck, t: 'Verified profiles' },
              { icon: Clock3, t: 'Live availability' },
              { icon: Lock, t: 'Private by design' },
            ].map((x) => (
              <li key={x.t} className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-success-soft text-success-text">
                  <x.icon className="h-3.5 w-3.5" />
                </span>
                {x.t}
              </li>
            ))}
          </motion.ul>
        </div>

        {/* Visual */}
        <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9, delay: 0.1, ease }} className="relative mx-auto w-full max-w-[460px]">
          <div className="absolute -inset-6 animate-spin-slow rounded-full border-2 border-dashed border-accent/20" aria-hidden />
          <div className="bg-brand absolute -right-4 -top-4 h-40 w-40 rounded-[40px] opacity-90" aria-hidden />
          <div className="absolute -bottom-6 -left-6 h-32 w-32 rounded-full bg-accent-2/20" aria-hidden />
          <div className="relative aspect-[4/5] overflow-hidden rounded-[36px] border-[6px] border-panel bg-gradient-to-br from-accent-soft to-success-soft shadow-[0_40px_80px_-40px_rgb(16_24_40/0.55)]">
            <Img photo={PHOTOS.hero} w={460} h={575} priority />
          </div>

          <FloatCard className="-left-4 top-10 animate-float sm:-left-12">
            <div className="flex items-center gap-3">
              <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-success-soft text-success-text">
                <span className="absolute inset-0 animate-pulse-ring rounded-full bg-success/30" />
                <Check className="relative h-4 w-4" strokeWidth={3} />
              </span>
              <div>
                <p className="text-[13px] font-semibold text-fg">Appointment confirmed</p>
                <p className="text-[11.5px] text-muted">Thursday · 10:30 AM</p>
              </div>
            </div>
          </FloatCard>

          <FloatCard className="-right-2 bottom-24 animate-float-slow [animation-delay:-3s] sm:-right-10">
            <p className="flex items-center gap-1.5 text-[11.5px] font-medium text-muted">
              <CalendarDays className="h-3.5 w-3.5 text-accent" /> Open this week
            </p>
            <div className="mt-2 grid grid-cols-3 gap-1">
              {['9:00', '10:30', '2:15'].map((t, i) => (
                <span key={t} className={cn('rounded-md px-2 py-1 text-center text-[11.5px] font-semibold tabular-nums', i === 1 ? 'bg-accent text-white' : 'bg-subtle text-fg-2')}>
                  {t}
                </span>
              ))}
            </div>
          </FloatCard>

          <FloatCard className="-bottom-5 left-8 animate-float [animation-delay:-1.5s]">
            <p className="text-[11px] font-medium text-muted">Your visit code</p>
            <p className="mt-0.5 font-mono text-[17px] font-semibold tracking-[0.25em] text-fg">482 915</p>
          </FloatCard>
        </motion.div>
      </div>
      <Waves className="bottom-0" />
    </SpotlightArea>
  );
}

/* ============================================================ highlights */

function Highlights() {
  const { specializations } = useSpecializations();
  const items = [
    { icon: Users, v: 'Free', t: 'for patients, always' },
    { icon: Stethoscope, v: specializations.length ? `${specializations.length}` : '12', t: 'medical specialties' },
    { icon: CalendarCheck2, v: 'Real-time', t: 'availability from clinics' },
    { icon: ShieldCheck, v: 'Private', t: 'records, by design' },
  ];
  return (
    <div className="relative z-10 mx-auto -mt-20 max-w-5xl px-4 sm:px-6 lg:px-8">
      <motion.div {...reveal} className="grid grid-cols-2 overflow-hidden rounded-3xl border border-line bg-panel shadow-[0_30px_60px_-36px_rgb(16_24_40/0.4)] lg:grid-cols-4">
        {items.map((x, i) => (
          <div key={x.t} className={cn('group flex items-center gap-3.5 p-5 transition-colors hover:bg-subtle/60 sm:p-6', i % 2 === 0 && 'border-r border-line', i < 2 && 'border-b border-line lg:border-b-0', i === 1 && 'lg:border-r')}>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
              <x.icon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="whitespace-nowrap font-display text-[16px] font-bold tracking-tight text-fg sm:text-[19px]">{x.v}</p>
              <p className="text-[12.5px] leading-snug text-muted">{x.t}</p>
            </div>
          </div>
        ))}
      </motion.div>
    </div>
  );
}

/* ============================================================ how to find */

const STEPS = [
  { icon: UserRoundSearch, t: 'Tell us what you need', d: 'Search by specialty, a doctor’s name or your city. Not sure who to see? Ask the health assistant.', tip: 'Tip: use “Near me” to sort by distance' },
  { icon: BadgeCheck, t: 'Compare verified profiles', d: 'Qualifications, experience, consultation fee, clinic address and reviews from completed visits.', tip: 'Fees are always shown upfront' },
  { icon: CalendarCheck2, t: 'Pick a time that’s truly open', d: 'Choose a slot from the doctor’s live calendar and add a short note. The time is held for you instantly.', tip: 'No double bookings, ever' },
  { icon: KeyRound, t: 'Get confirmed and visit', d: 'The doctor confirms, you receive a private visit code, and you show it at the clinic.', tip: 'Leave a review afterwards' },
];

function HowItWorks() {
  const { setAssistantOpen } = useUI();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 80%', 'end 60%'] });
  const draw = useSpring(scrollYProgress, { stiffness: 90, damping: 26 });

  return (
    <section id="how-it-works" className="relative scroll-mt-16 overflow-hidden py-24 lg:py-32">
      <Aurora intensity={0.45} />
      <ParallaxOrbs />
      <div className="dot-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_50%,black,transparent)]" aria-hidden />
      <Heartbeat className="top-[62%] hidden lg:block" opacity={0.22} />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionTitle center eyebrow="How it works" title={<>How to find and book a doctor <span className="text-brand">in four steps</span></>} lead="From the first search to the visit itself, every step is clear, quick and on your terms." />

        <div ref={ref} className="relative mt-16">
          {/* Flow line (desktop) */}
          <svg className="absolute left-0 right-0 top-8 hidden h-24 w-full lg:block" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden>
            <path d="M125 30 C 220 -10, 300 90, 375 50 S 540 -10, 625 40 S 790 100, 875 30" fill="none" stroke="rgb(var(--line-strong))" strokeWidth="2" strokeDasharray="6 8" vectorEffect="non-scaling-stroke" />
            <motion.path d="M125 30 C 220 -10, 300 90, 375 50 S 540 -10, 625 40 S 790 100, 875 30" fill="none" stroke="url(#flow)" strokeWidth="3" strokeLinecap="round" style={{ pathLength: draw }} vectorEffect="non-scaling-stroke" />
            <defs>
              <linearGradient id="flow" x1="0" x2="1">
                <stop offset="0%" stopColor="rgb(var(--accent))" />
                <stop offset="100%" stopColor="rgb(var(--accent-2))" />
              </linearGradient>
            </defs>
          </svg>

          <ol className="relative grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <motion.li key={s.t} {...stagger(i)} className={cn('group relative', i % 2 === 1 && 'lg:mt-14')}>
                <div className="lift relative h-full overflow-hidden rounded-3xl border border-line bg-panel p-6">
                  <span className="pointer-events-none absolute -right-3 -top-6 font-display text-[96px] font-extrabold leading-none text-subtle transition-colors duration-300 group-hover:text-accent-soft" aria-hidden>
                    {i + 1}
                  </span>
                  <span className="bg-brand relative flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-[0_12px_24px_-12px_rgb(29_78_216/0.8)] transition-transform duration-300 group-hover:scale-105">
                    <s.icon className="h-6 w-6" />
                  </span>
                  <h3 className="relative mt-6 font-display text-[18px] font-bold tracking-tight text-fg">{s.t}</h3>
                  <p className="relative mt-2 text-[14.5px] leading-[1.65] text-muted">{s.d}</p>
                  <p className="relative mt-5 inline-flex items-center gap-1.5 rounded-full bg-success-soft px-2.5 py-1 text-[11.5px] font-medium text-success-text">
                    <Check className="h-3 w-3" strokeWidth={3} /> {s.tip}
                  </p>
                </div>
              </motion.li>
            ))}
          </ol>
        </div>

        <motion.div {...reveal} className="mt-14 flex flex-wrap items-center justify-center gap-3">
          <ButtonLink to="/doctors" size="lg" icon={<Search className="h-4 w-4" />}>
            Start your search
          </ButtonLink>
          <button onClick={() => setAssistantOpen(true)} className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-panel px-4 text-sm font-medium text-fg transition-colors hover:border-line-strong hover:bg-subtle">
            <Sparkles className="h-4 w-4 text-accent" /> Not sure? Ask the assistant
          </button>
        </motion.div>
      </div>
    </section>
  );
}

/* ============================================================ specialties */

function Specialties() {
  const { specializations, loading } = useSpecializations();
  const tiles: { key: string; name: string; description: string | null; to: string }[] = specializations.length
    ? specializations.map((s) => ({ key: s.id, name: s.name, description: s.description, to: `/doctors?spec=${s.id}` }))
    : loading
      ? []
      : FALLBACK_SPECIALTIES.map((s) => ({ key: s.name, name: s.name, description: s.description, to: `/doctors?q=${encodeURIComponent(s.name)}` }));
  return (
    <SpotlightArea className="relative overflow-hidden border-y border-line bg-panel py-24 lg:py-32" color="rgb(var(--accent-2) / 0.10)" size={700}>
      <GridBeams mask="linear-gradient(to bottom, black, transparent 75%)" />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionTitle eyebrow="Specialties" title="Care for every part of life" lead="Start with the kind of care you need. Each specialty opens a filtered list you can sort by fee, rating or distance." />
          <ButtonLink to="/doctors" variant="secondary" icon={<ArrowRight className="h-4 w-4" />} className="flex-row-reverse">
            All specialties
          </ButtonLink>
        </div>
        <div className="mt-12 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {loading && !tiles.length
            ? Array.from({ length: 8 }, (_, i) => <div key={i} className="skeleton h-40 rounded-2xl" />)
            : tiles.map((s, i) => {
                const Icon = SPECIALTY_ICONS[s.name] ?? Activity;
                return (
                  <motion.div key={s.key} {...stagger(i % 4)}>
                    <Link to={s.to} className="lift group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-canvas p-5 hover:border-accent/30">
                      <span className="bg-brand absolute inset-x-0 top-0 h-1 origin-left scale-x-0 transition-transform duration-500 group-hover:scale-x-100" aria-hidden />
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-panel text-accent shadow-xs ring-1 ring-line transition-all duration-300 group-hover:bg-accent group-hover:text-white group-hover:ring-accent">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="mt-4 font-display text-[15.5px] font-bold tracking-tight text-fg">{s.name}</span>
                      <span className="mt-1 line-clamp-2 text-[13px] leading-snug text-muted">{s.description}</span>
                      <span className="mt-auto inline-flex items-center gap-1 pt-4 text-[12.5px] font-semibold text-accent-text opacity-0 transition-all duration-300 group-hover:translate-x-1 group-hover:opacity-100">
                        Find doctors <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </Link>
                  </motion.div>
                );
              })}
        </div>
      </div>
    </SpotlightArea>
  );
}

/* ============================================================ feature rows */

function FeatureRow({ photo, flip, eyebrow, title, lead, points, link, overlay }: { photo: Photo; flip?: boolean; eyebrow: string; title: ReactNode; lead: string; points: string[]; link: { to: string; label: string }; overlay: ReactNode }) {
  return (
    <div className="grid grid-cols-1 items-center gap-14 lg:grid-cols-2 lg:gap-20">
      <motion.div {...reveal} className={cn('relative', flip && 'lg:order-2')}>
        <div className={cn('absolute -inset-4 rounded-[40px] opacity-70', flip ? 'rotate-3 bg-accent-2/10' : '-rotate-3 bg-accent/10')} aria-hidden />
        <div className="group relative aspect-[5/4] overflow-hidden rounded-[32px] bg-gradient-to-br from-accent-soft to-success-soft shadow-[0_40px_80px_-44px_rgb(16_24_40/0.6)]">
          <Img photo={photo} w={640} h={512} className="transition-transform duration-700 ease-out group-hover:scale-105" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" aria-hidden />
        </div>
        {overlay}
      </motion.div>
      <div className={cn(flip && 'lg:order-1')}>
        <SectionTitle eyebrow={eyebrow} title={title} lead={lead} />
        <motion.ul {...stagger(1)} className="mt-8 space-y-4">
          {points.map((p) => (
            <li key={p} className="flex items-start gap-3 text-[15px] leading-[1.6] text-fg-2">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-success-soft text-success-text">
                <Check className="h-3.5 w-3.5" strokeWidth={3} />
              </span>
              {p}
            </li>
          ))}
        </motion.ul>
        <motion.div {...stagger(2)}>
          <Link to={link.to} className="group mt-8 inline-flex items-center gap-2 text-[15px] font-semibold text-accent-text">
            {link.label}
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-soft transition-all group-hover:translate-x-1 group-hover:bg-accent group-hover:text-white">
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        </motion.div>
      </div>
    </div>
  );
}

function Features() {
  return (
    <section className="relative overflow-hidden py-24 lg:py-32">
      <ParallaxOrbs />
      <div className="relative mx-auto max-w-6xl space-y-28 px-4 sm:px-6 lg:space-y-36 lg:px-8">
        <FeatureRow
          photo={PHOTOS.consultation}
          eyebrow="Real availability"
          title={<>No more phone tag with <span className="text-brand">the front desk</span></>}
          lead="Every open time on DocNear comes straight from the practice’s own working hours and live bookings. What you see is what you can book, day or night."
          points={['Browse open times for the next few weeks at a glance', 'Your request holds the slot so nobody else can take it', 'Fees, address and qualifications listed on every profile']}
          link={{ to: '/doctors', label: 'Browse open times' }}
          overlay={
            <FloatCard className="-bottom-8 right-4 w-56 animate-float sm:-right-6">
              <p className="text-[11.5px] font-medium text-muted">Thursday · 30-min visits</p>
              <div className="mt-2 grid grid-cols-3 gap-1">
                {['9:00', '9:30', '10:00', '10:30', '11:00', '11:30'].map((t, i) => (
                  <span key={t} className={cn('rounded-md py-1 text-center text-[11px] font-semibold tabular-nums', i === 4 ? 'bg-accent text-white' : i === 1 || i === 2 ? 'bg-subtle text-faint line-through' : 'border border-line text-fg-2')}>
                    {t}
                  </span>
                ))}
              </div>
            </FloatCard>
          }
        />
        <FeatureRow
          flip
          photo={PHOTOS.family}
          eyebrow="Peace of mind"
          title={<>Stay in the loop, <span className="text-brand">every step of the way</span></>}
          lead="Your dashboard updates the moment the practice responds, so you always know whether your visit is pending, confirmed or done."
          points={['Instant updates when your doctor confirms or reschedules', 'A private six-digit visit code to check in at the clinic', 'Your full visit history and notes from your doctor in one place']}
          link={{ to: '/signup/patient', label: 'Create your free account' }}
          overlay={
            <FloatCard className="-bottom-8 left-4 w-64 animate-float-slow sm:-left-6">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                  <BellRing className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[12.5px] font-semibold text-fg">Your visit is confirmed</p>
                  <p className="text-[11.5px] leading-snug text-muted">Monday at 9:30 AM. Your visit code is ready in Appointments.</p>
                </div>
              </div>
            </FloatCard>
          }
        />
      </div>
    </section>
  );
}

/* ============================================================== assistant */

function AssistantCallout() {
  const { setAssistantOpen } = useUI();
  const chat = [
    { me: true, t: 'I’ve had an itchy rash on my arm for two weeks. Who should I see?' },
    { me: false, t: 'A dermatologist is a good place to start for a rash that hasn’t cleared up. If it spreads quickly or you have trouble breathing, seek urgent care.' },
  ];
  return (
    <section className="px-4 pb-24 sm:px-6 lg:px-8 lg:pb-32">
      <motion.div {...reveal} style={panningGradient} className="noise relative mx-auto max-w-6xl animate-gradient-pan overflow-hidden rounded-[36px] px-6 py-14 sm:px-12 lg:py-16">
        <div className="pattern-plus-light pointer-events-none absolute inset-0 opacity-60" aria-hidden />
        <Particles />
        <FloatingSymbols light />
        <svg className="pointer-events-none absolute -right-20 -top-20 h-[420px] w-[420px] text-white/10" viewBox="0 0 200 200" aria-hidden>
          {[90, 70, 50, 30].map((r) => (
            <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="currentColor" strokeWidth="1" />
          ))}
        </svg>
        <div className="relative grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
          <div>
            <Eyebrow light>Health assistant</Eyebrow>
            <h2 className="display mt-4 text-[32px] leading-[1.12] text-white sm:text-[40px]">Not sure which doctor you need?</h2>
            <p className="mt-4 max-w-md text-[16px] leading-[1.7] text-white/75">Describe how you feel in your own words and the assistant suggests the right type of specialist. It offers general guidance only and never a diagnosis.</p>
            <button onClick={() => setAssistantOpen(true)} className="mt-8 inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-[14.5px] font-semibold text-accent shadow-lg transition-transform hover:-translate-y-0.5 active:translate-y-0">
              <Sparkles className="h-4 w-4" /> Ask the assistant
            </button>
          </div>
          <div className="space-y-3">
            {chat.map((m, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 14, scale: 0.97 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.3 + i * 0.6, ease }}
                className={cn('max-w-[88%] rounded-2xl px-4 py-3 text-[14px] leading-relaxed', m.me ? 'ml-auto rounded-br-md bg-white text-fg' : 'rounded-bl-md bg-white/15 text-white ring-1 ring-white/20 backdrop-blur')}
              >
                {!m.me && (
                  <span className="mb-1 flex items-center gap-1.5 text-[11.5px] font-semibold text-white/80">
                    <Sparkles className="h-3 w-3" /> DocNear assistant
                  </span>
                )}
                {m.t}
              </motion.div>
            ))}
            <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: 1.6 }} className="flex justify-end">
              <Link to="/doctors" className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-[12.5px] font-medium text-white ring-1 ring-white/25 transition-colors hover:bg-white/25">
                See dermatologists <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </motion.div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}

/* ============================================================== old vs new */

function Comparison() {
  const rows = [
    ['Call during office hours', 'Search and book any time, day or night'],
    ['Wait on hold, then wait for a call-back', 'See open times instantly'],
    ['Not sure if your time is confirmed', 'Get confirmed on your dashboard'],
    ['Find out the fee at the desk', 'Fees shown upfront on every profile'],
    ['Reviews you can’t verify', 'Reviews only from completed visits'],
  ];
  return (
    <section className="relative overflow-hidden bg-panel py-24 lg:py-32">
      <Heartbeat className="bottom-auto h-32" opacity={0.3} />
      <Heartbeat className="top-auto bottom-0 h-40 opacity-60" color="rgb(var(--accent-2))" opacity={0.25} />
      <div className="relative mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <SectionTitle center eyebrow="Why DocNear" title={<>Booking a doctor, <span className="text-brand">reimagined</span></>} lead="The way most people still book appointments hasn’t changed in decades. Here’s what’s different." />
        <motion.div {...reveal} className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-3xl border border-line bg-canvas p-6 sm:p-8">
            <p className="font-display text-[15px] font-bold text-muted">The usual way</p>
            <ul className="mt-5 space-y-4">
              {rows.map(([old]) => (
                <li key={old} className="flex items-center gap-3 text-[14.5px] text-muted">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-danger-soft text-danger-text">
                    <X className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                  {old}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative overflow-hidden rounded-3xl border border-accent/25 bg-accent-soft/60 p-6 sm:p-8">
            <div className="bg-brand absolute -right-16 -top-16 h-40 w-40 rounded-full opacity-20 blur-2xl" aria-hidden />
            <p className="relative font-display text-[15px] font-bold text-accent-text">With DocNear</p>
            <ul className="relative mt-5 space-y-4">
              {rows.map(([, next]) => (
                <li key={next} className="flex items-center gap-3 text-[14.5px] font-medium text-fg">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-success text-white">
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                  {next}
                </li>
              ))}
            </ul>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ============================================================== practices */

function ForPractices() {
  const features = [
    { icon: BellRing, t: 'Requests in real time', d: 'Accept or decline in one click.' },
    { icon: CalendarDays, t: 'Hours you control', d: 'Weekly schedule, slot length, pause anytime.' },
    { icon: Activity, t: 'Practice insights', d: 'Bookings, completion and earnings trends.' },
    { icon: KeyRound, t: 'Verified visits', d: 'Close each visit with the patient’s code.' },
  ];
  return (
    <section id="for-doctors" className="relative scroll-mt-16 overflow-hidden bg-[#0B1734] py-28 text-white lg:py-36">
      <Waves className="top-0 rotate-180" front="rgb(var(--panel))" back="rgb(59 130 246 / 0.55)" />
      <Aurora dark intensity={0.7} />
      <GridBeams light mask="radial-gradient(ellipse 90% 80% at 50% 50%, black, transparent)" />
      <Particles />
      <Heartbeat className="top-[88%]" color="rgb(52 211 153)" opacity={0.35} />
      <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-16 px-4 sm:px-6 lg:grid-cols-[1fr_1.05fr] lg:px-8">
        <div>
          <SectionTitle light eyebrow="For doctors and clinics" title="Run a calmer practice. Let bookings take care of themselves." lead="Publish your hours once. DocNear turns them into bookable times, sends every request to you for approval and confirms each visit with the patient’s code." />
          <div className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {features.map((f, i) => (
              <motion.div key={f.t} {...stagger(i)} className="group rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10 transition-colors hover:bg-white/[0.1]">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-emerald-300 transition-transform duration-300 group-hover:scale-110">
                  <f.icon className="h-5 w-5" />
                </span>
                <p className="mt-3 text-[14.5px] font-semibold">{f.t}</p>
                <p className="mt-0.5 text-[13px] text-white/60">{f.d}</p>
              </motion.div>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link to="/signup/doctor" className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-[14.5px] font-semibold text-[#0B1734] transition-transform hover:-translate-y-0.5">
              List your practice, it’s free <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/login" className="inline-flex h-11 items-center rounded-xl px-5 text-[14.5px] font-semibold text-white ring-1 ring-white/25 transition-colors hover:bg-white/10">
              Doctor sign in
            </Link>
          </div>
        </div>

        <motion.div {...reveal} className="relative">
          <div className="group relative aspect-[4/3] overflow-hidden rounded-[32px] bg-white/5 ring-1 ring-white/15">
            <Img photo={PHOTOS.practice} w={640} h={480} className="transition-transform duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-tr from-[#0B1734]/60 via-transparent to-transparent" aria-hidden />
          </div>
          <div className="absolute -bottom-8 -left-4 w-60 animate-float rounded-2xl bg-white p-4 text-fg shadow-2xl sm:-left-10">
            <p className="text-[11.5px] font-medium text-muted">This month</p>
            <div className="mt-2 flex items-end gap-1.5">
              {[30, 45, 38, 60, 52, 72, 66, 84].map((h, i) => (
                <motion.span key={i} initial={{ height: 0 }} whileInView={{ height: h * 0.5 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: 0.4 + i * 0.06, ease }} className={cn('w-full rounded-sm', i === 7 ? 'bg-blue-600' : 'bg-blue-100')} />
              ))}
            </div>
            <p className="mt-2 text-[12.5px] font-semibold">Completed visits trending up</p>
          </div>
          <div className="absolute -top-6 right-3 animate-float-slow rounded-2xl bg-white p-3.5 text-fg shadow-2xl [animation-delay:-2s] xl:-right-8">
            <p className="text-[11.5px] font-medium text-muted">New request</p>
            <p className="mt-0.5 text-[13px] font-semibold">Mon · 9:30 AM</p>
            <div className="mt-2 flex gap-1.5">
              <span className="rounded-md border border-gray-200 px-2 py-0.5 text-[11px] text-gray-600">Decline</span>
              <span className="rounded-md bg-blue-600 px-2 py-0.5 text-[11px] font-semibold text-white">Accept</span>
            </div>
          </div>
        </motion.div>
      </div>
      <Waves className="bottom-0" />
    </section>
  );
}

/* ================================================================= trust */

function Trust() {
  const points = [
    { icon: Lock, t: 'Only you and your doctor', d: 'Each appointment is visible only to the patient who booked it and the doctor it’s with, enforced by the database itself.' },
    { icon: ShieldCheck, t: 'Checked on the server', d: 'Bookings, cancellations and visit codes are validated server-side. Codes lock after five wrong attempts.' },
    { icon: KeyRound, t: 'You stay in control', d: 'Edit your details or permanently delete your account and history from Settings, whenever you like.' },
  ];
  return (
    <section className="relative overflow-hidden py-24 lg:py-32">
      <ParallaxOrbs />
      <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-14 px-4 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20 lg:px-8">
        <motion.div {...reveal} className="relative">
          <PulseRings className="left-1/2 top-1/2 aspect-square w-[min(100%,28rem)] -translate-x-1/2 -translate-y-1/2" />
          <div className="relative mx-auto aspect-square max-w-md overflow-hidden rounded-full border-8 border-panel bg-gradient-to-br from-accent-soft to-success-soft shadow-[0_40px_80px_-44px_rgb(16_24_40/0.6)]">
            <Img photo={PHOTOS.care} w={520} h={520} />
          </div>
          <div className="absolute left-1/2 top-4 -translate-x-1/2 animate-float rounded-full bg-panel px-4 py-2 text-[13px] font-semibold text-fg shadow-lg ring-1 ring-line sm:left-6 sm:translate-x-0">
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-success" /> Private by design
            </span>
          </div>
        </motion.div>
        <div>
          <SectionTitle eyebrow="Privacy and safety" title={<>Your health information <span className="text-brand">stays yours</span></>} lead="We collect only what’s needed to arrange your visit, and access rules live in the database, not just the app." />
          <div className="mt-10 space-y-4">
            {points.map((p, i) => (
              <motion.div key={p.t} {...stagger(i)} className="group flex gap-4 rounded-2xl border border-line bg-panel p-5 transition-colors hover:border-accent/30">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent transition-colors group-hover:bg-accent group-hover:text-white">
                  <p.icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-display text-[15.5px] font-bold text-fg">{p.t}</p>
                  <p className="mt-1 text-[14px] leading-[1.6] text-muted">{p.d}</p>
                </div>
              </motion.div>
            ))}
          </div>
          <p className="mt-6 text-[13.5px] text-muted">
            Read our{' '}
            <Link to="/privacy" className="font-semibold text-accent-text hover:underline">
              privacy policy
            </Link>{' '}
            and{' '}
            <Link to="/terms" className="font-semibold text-accent-text hover:underline">
              terms of use
            </Link>
            .
          </p>
        </div>
      </div>
    </section>
  );
}

/* =================================================================== faq */

function Faq() {
  return (
    <section id="faq" className="relative scroll-mt-16 overflow-hidden border-t border-line bg-panel py-24 lg:py-32">
      <FloatingSymbols className="opacity-70" />
      <div className="relative mx-auto grid max-w-6xl grid-cols-1 gap-12 px-4 sm:px-6 lg:grid-cols-[0.9fr_1.3fr] lg:gap-20 lg:px-8">
        <div>
          <SectionTitle eyebrow="FAQ" title="Questions before you book?" lead="Here are the answers patients look for most. There’s more in the help centre." />
          <motion.div {...stagger(1)}>
            <Link to="/help" className="group mt-8 inline-flex items-center gap-2 text-[15px] font-semibold text-accent-text">
              Visit the help centre
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-soft transition-all group-hover:translate-x-1 group-hover:bg-accent group-hover:text-white">
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          </motion.div>
        </div>
        <motion.div {...reveal}>
          <Accordion items={PATIENT_FAQ} />
        </motion.div>
      </div>
    </section>
  );
}

/* =============================================================== closing */

function Closing() {
  return (
    <section className="px-4 py-24 sm:px-6 lg:px-8 lg:py-28">
      <motion.div {...reveal} style={panningGradient} className="noise relative mx-auto max-w-6xl animate-gradient-pan overflow-hidden rounded-[36px] px-6 pb-20 pt-16 text-center sm:px-12">
        <div className="pattern-plus-light pointer-events-none absolute inset-0 opacity-60" aria-hidden />
        <Particles />
        <Heartbeat className="top-[30%]" color="white" opacity={0.25} />
        <div className="absolute -left-10 -top-10 h-48 w-48 rounded-full bg-white/10 blur-2xl" aria-hidden />
        <div className="relative">
          <h2 className="display mx-auto max-w-2xl text-[32px] leading-[1.1] text-white sm:text-[46px]">Your health deserves a better way to book.</h2>
          <p className="mx-auto mt-5 max-w-xl text-[16.5px] leading-[1.7] text-white/80">It takes about a minute to create a free account. Find a doctor, request a time and get confirmed, all in one place.</p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link to="/doctors" className="inline-flex h-12 items-center gap-2 rounded-xl bg-white px-6 text-[15px] font-semibold text-accent shadow-lg transition-transform hover:-translate-y-0.5">
              <Search className="h-4 w-4" /> Find a doctor
            </Link>
            <Link to="/signup/patient" className="inline-flex h-12 items-center rounded-xl px-6 text-[15px] font-semibold text-white ring-1 ring-white/40 transition-colors hover:bg-white/10">
              Create free account
            </Link>
          </div>
        </div>
        <Waves className="bottom-0 opacity-30" front="rgb(255 255 255 / 0.5)" />
      </motion.div>
    </section>
  );
}

/* ================================================================== page */

export default function Landing() {
  usePageTitle(null);
  return (
    <div className="overflow-x-clip">
      <Hero />
      <Highlights />
      <HowItWorks />
      <Specialties />
      <Features />
      <AssistantCallout />
      <Comparison />
      <ForPractices />
      <Trust />
      <Faq />
      <Closing />
    </div>
  );
}
