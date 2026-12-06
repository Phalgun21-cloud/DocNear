import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { safeNext } from '../../lib/routes';
import { ChevronRight, MailCheck, Stethoscope, UserRound } from 'lucide-react';
import { useAuth, type SignupData } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { useSpecializations } from '../../hooks/useSpecializations';
import { browserTimeZone } from '../../lib/dates';
import { friendlyError } from '../../lib/errors';
import { env } from '../../lib/env';
import {
  hasErrors,
  validateEmail,
  validateIntegerRange,
  validateMoney,
  validateName,
  validatePassword,
  validatePhone,
  type Errors,
} from '../../lib/validation';
import { Alert, Button, InputField, SelectField } from '../../components/ui';
import { AuthShell } from './AuthShell';
import { usePageTitle } from '../../hooks/usePageTitle';

export function SignupChooser() {
  usePageTitle('Create account');
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const suffix = next ? `?next=${encodeURIComponent(next)}` : '';
  const options = [
    { to: `/signup/patient${suffix}`, icon: UserRound, title: "I'm a patient", text: 'Find verified doctors and book appointments.', tone: 'from-blue-600 to-sky-500', badge: 'Free forever' },
    { to: '/signup/doctor', icon: Stethoscope, title: "I'm a doctor", text: 'List your practice and manage appointment requests.', tone: 'from-teal-600 to-emerald-500', badge: 'Free listing' },
  ];
  return (
    <AuthShell
      eyebrow="Get started"
      title="Create your account"
      subtitle={
        <>
          Already registered?{' '}
          <Link to={`/login${suffix}`} className="font-medium text-accent-text hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <p className="mb-4 text-[13.5px] font-medium text-fg-2">How will you use DocNear?</p>
      <div className="space-y-3">
        {options.map((o) => (
          <Link
            key={o.to}
            to={o.to}
            className="group relative flex items-center gap-4 overflow-hidden rounded-xl border border-line bg-canvas/60 p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-accent/40 hover:bg-panel hover:shadow-[0_16px_32px_-20px_rgb(29_78_216/0.45)]"
          >
            <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105 ${o.tone}`}>
              <o.icon className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2">
                <span className="text-[15px] font-semibold text-fg">{o.title}</span>
                <span className="rounded-full bg-success-soft px-2 py-0.5 text-[10.5px] font-semibold text-success-text">{o.badge}</span>
              </span>
              <span className="mt-0.5 block text-[13px] text-muted">{o.text}</span>
            </span>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-subtle text-muted transition-all group-hover:translate-x-0.5 group-hover:bg-accent group-hover:text-white">
              <ChevronRight className="h-4 w-4" />
            </span>
          </Link>
        ))}
      </div>
    </AuthShell>
  );
}

function CheckEmail({ email }: { email: string }) {
  return (
    <AuthShell title="Check your inbox">
      <div className="text-center">
        <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
          <MailCheck className="h-5 w-5" />
        </span>
        <p className="mt-4 text-[13.5px] text-muted">
          We sent a confirmation link to <span className="font-medium text-fg">{email}</span>. Open it to activate
          your account, then sign in.
        </p>
        <Link to="/login" className="mt-6 inline-block text-sm font-medium text-accent-text hover:underline">
          Go to sign in
        </Link>
      </div>
    </AuthShell>
  );
}

interface BaseForm {
  full_name: string;
  email: string;
  phone: string;
  password: string;
  confirm: string;
}

function validateBase(f: BaseForm, phoneRequired: boolean): Errors<BaseForm> {
  return {
    full_name: validateName(f.full_name),
    email: validateEmail(f.email),
    phone: validatePhone(f.phone, phoneRequired),
    password: validatePassword(f.password),
    confirm: f.confirm !== f.password ? 'Passwords do not match' : undefined,
  };
}

function useSignupSubmit() {
  const { signUp } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmEmail, setConfirmEmail] = useState<string | null>(null);

  const submit = async (email: string, password: string, data: SignupData, home: string) => {
    setLoading(true);
    setError(null);
    try {
      const { needsConfirmation } = await signUp(email, password, data);
      if (needsConfirmation) {
        setConfirmEmail(email);
      } else {
        toast.success('Your account is ready. Welcome to DocNear!');
        navigate(home, { replace: true });
      }
    } catch (err) {
      setError(friendlyError(err, 'Could not create your account. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return { submit, loading, error, confirmEmail };
}

function BaseFields({
  form,
  errors,
  set,
  phoneRequired,
}: {
  form: BaseForm;
  errors: Errors<BaseForm>;
  set: (k: keyof BaseForm, v: string) => void;
  phoneRequired: boolean;
}) {
  return (
    <>
      <InputField label="Full name" required autoComplete="name" value={form.full_name} onChange={(e) => set('full_name', e.target.value)} error={errors.full_name} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <InputField label="Email" type="email" required autoComplete="email" value={form.email} onChange={(e) => set('email', e.target.value)} error={errors.email} />
        <InputField label="Phone" type="tel" required={phoneRequired} autoComplete="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} error={errors.phone} placeholder="+1 555 123 4567" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <InputField label="Password" type="password" required autoComplete="new-password" value={form.password} onChange={(e) => set('password', e.target.value)} error={errors.password} hint="8+ characters with a letter and a number" />
        <InputField label="Confirm password" type="password" required autoComplete="new-password" value={form.confirm} onChange={(e) => set('confirm', e.target.value)} error={errors.confirm} />
      </div>
    </>
  );
}

export function PatientSignup() {
  usePageTitle('Patient sign up');
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const afterSignup = next && next.startsWith('/doctors') ? next : '/patient';
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', password: '', confirm: '', date_of_birth: '', gender: '' });
  const [errors, setErrors] = useState<Errors<typeof form>>({});
  const { submit, loading, error, confirmEmail } = useSignupSubmit();
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const today = new Date().toISOString().slice(0, 10);

  if (confirmEmail) return <CheckEmail email={confirmEmail} />;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const errs: Errors<typeof form> = {
      ...validateBase(form, false),
      date_of_birth: form.date_of_birth && (form.date_of_birth > today || form.date_of_birth < '1900-01-01') ? 'Enter a valid date of birth' : undefined,
    };
    setErrors(errs);
    if (hasErrors(errs)) return;
    void submit(
      form.email,
      form.password,
      {
        user_type: 'patient',
        full_name: form.full_name.trim(),
        phone: form.phone.trim() || undefined,
        date_of_birth: form.date_of_birth || undefined,
        gender: form.gender || undefined,
      },
      afterSignup,
    );
  };

  return (
    <AuthShell
      eyebrow="For patients · Free"
      title="Create a patient account"
      subtitle={
        <>
          Are you a doctor?{' '}
          <Link to="/signup/doctor" className="font-medium text-accent-text hover:underline">
            Register your practice
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {error && <Alert>{error}</Alert>}
        <BaseFields form={form} errors={errors} set={set} phoneRequired={false} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <InputField label="Date of birth" type="date" max={today} min="1900-01-01" value={form.date_of_birth} onChange={(e) => set('date_of_birth', e.target.value)} error={errors.date_of_birth} />
          <SelectField label="Gender" value={form.gender} onChange={(e) => set('gender', e.target.value)}>
            <option value="">Prefer not to say</option>
            <option value="female">Female</option>
            <option value="male">Male</option>
            <option value="other">Other</option>
          </SelectField>
        </div>
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Create account
        </Button>
        <p className="text-center text-xs text-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-accent-text hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}

export function DoctorSignup() {
  usePageTitle('Doctor sign up');
  const { specializations, loading: specsLoading } = useSpecializations();
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    confirm: '',
    specialization_id: '',
    qualification: '',
    experience_years: '',
    consultation_fee: '',
    address: '',
    city: '',
  });
  const [errors, setErrors] = useState<Errors<typeof form>>({});
  const { submit, loading, error, confirmEmail } = useSignupSubmit();
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  if (confirmEmail) return <CheckEmail email={confirmEmail} />;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const errs: Errors<typeof form> = {
      ...validateBase(form, true),
      specialization_id: form.specialization_id ? undefined : 'Choose your specialization',
      qualification: form.qualification.trim() ? undefined : 'Qualification is required',
      experience_years: validateIntegerRange(form.experience_years, 0, 70, 'Experience'),
      consultation_fee: validateMoney(form.consultation_fee),
      city: form.city.trim() ? undefined : 'City is required',
    };
    setErrors(errs);
    if (hasErrors(errs)) return;
    void submit(
      form.email,
      form.password,
      {
        user_type: 'doctor',
        full_name: form.full_name.trim().replace(/^dr\.?\s+/i, ''),
        phone: form.phone.trim(),
        specialization_id: form.specialization_id,
        qualification: form.qualification.trim(),
        experience_years: form.experience_years.trim(),
        consultation_fee: form.consultation_fee.trim(),
        address: form.address.trim() || undefined,
        city: form.city.trim(),
        timezone: browserTimeZone(),
      },
      '/doctor',
    );
  };

  return (
    <AuthShell
      wide
      eyebrow="Doctor · Practice listing"
      title="Register as a doctor"
      subtitle={
        <>
          Looking for care?{' '}
          <Link to="/signup/patient" className="font-medium text-accent-text hover:underline">
            Sign up as a patient
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {error && <Alert>{error}</Alert>}
        <BaseFields form={form} errors={errors} set={set} phoneRequired />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SelectField label="Specialization" required value={form.specialization_id} onChange={(e) => set('specialization_id', e.target.value)} error={errors.specialization_id} disabled={specsLoading}>
            <option value="">{specsLoading ? 'Loading…' : 'Select specialization'}</option>
            {specializations.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </SelectField>
          <InputField label="Qualification" required value={form.qualification} onChange={(e) => set('qualification', e.target.value)} error={errors.qualification} placeholder="e.g. MBBS, MD" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <InputField label="Years of experience" required inputMode="numeric" value={form.experience_years} onChange={(e) => set('experience_years', e.target.value)} error={errors.experience_years} />
          <InputField label={`Consultation fee (${env.currency})`} required inputMode="decimal" value={form.consultation_fee} onChange={(e) => set('consultation_fee', e.target.value)} error={errors.consultation_fee} />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <InputField className="sm:col-span-2" label="Clinic address" value={form.address} onChange={(e) => set('address', e.target.value)} placeholder="Street, area" />
          <InputField label="City" required value={form.city} onChange={(e) => set('city', e.target.value)} error={errors.city} />
        </div>
        <p className="text-xs text-muted">
          Your default hours are Monday to Friday, 9:00 to 17:00 ({browserTimeZone()}). You can change them, and pin your
          clinic on the map, from your dashboard.
        </p>
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Create doctor account
        </Button>
      </form>
    </AuthShell>
  );
}
