import { useMemo, useState, type FormEvent } from 'react';
import { ExternalLink, LocateFixed, Settings as SettingsIcon } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { useSpecializations } from '../../hooks/useSpecializations';
import { browserTimeZone } from '../../lib/dates';
import { env } from '../../lib/env';
import { friendlyError } from '../../lib/errors';
import { getCurrentPosition, mapsUrl } from '../../lib/geo';
import { hasErrors, validateIntegerRange, validateMoney, validateName, validatePhone, type Errors } from '../../lib/validation';
import { ChangePasswordCard } from '../../components/ChangePasswordCard';
import { DeleteAccountSection } from '../../components/DeleteAccountSection';
import { Button, ButtonLink, InputField, SelectField, TextareaField } from '../../components/ui';
import { FormSection, PageHeader } from '../../components/fx';
import { usePageTitle } from '../../hooks/usePageTitle';

function supportedTimeZones(): string[] {
  try {
    const intl = Intl as unknown as { supportedValuesOf?: (k: string) => string[] };
    const list = intl.supportedValuesOf?.('timeZone');
    if (list?.length) return list.includes('UTC') ? list : ['UTC', ...list];
  } catch {
    /* ignore */
  }
  return ['UTC', browserTimeZone()];
}

export default function DoctorProfile() {
  usePageTitle('Settings');
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const { specializations } = useSpecializations();
  const d = user?.doctor;
  const timezones = useMemo(() => {
    const list = supportedTimeZones();
    return d && !list.includes(d.timezone) ? [d.timezone, ...list] : list;
  }, [d]);

  const [form, setForm] = useState({
    full_name: user?.profile.full_name ?? '',
    phone: user?.profile.phone ?? '',
    specialization_id: d?.specialization_id ?? '',
    qualification: d?.qualification ?? '',
    experience_years: String(d?.experience_years ?? 0),
    consultation_fee: String(d?.consultation_fee ?? 0),
    bio: d?.bio ?? '',
    address: d?.address ?? '',
    city: d?.city ?? '',
    latitude: d?.latitude != null ? String(d.latitude) : '',
    longitude: d?.longitude != null ? String(d.longitude) : '',
    timezone: d?.timezone ?? browserTimeZone(),
  });
  const [errors, setErrors] = useState<Errors<typeof form>>({});
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  if (!user || !d) return null;

  const useMyLocation = async () => {
    setLocating(true);
    try {
      const pos = await getCurrentPosition(15000);
      setForm((f) => ({ ...f, latitude: pos.lat.toFixed(6), longitude: pos.lng.toFixed(6) }));
      toast.success('Location captured. Save to apply.');
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLocating(false);
    }
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const lat = form.latitude.trim();
    const lng = form.longitude.trim();
    const errs: Errors<typeof form> = {
      full_name: validateName(form.full_name),
      phone: validatePhone(form.phone, true),
      specialization_id: form.specialization_id ? undefined : 'Choose your specialization',
      experience_years: validateIntegerRange(form.experience_years, 0, 70, 'Experience'),
      consultation_fee: validateMoney(form.consultation_fee),
      bio: form.bio.length > 2000 ? 'Keep your bio under 2000 characters' : undefined,
      latitude: lat && (Number.isNaN(Number(lat)) || Math.abs(Number(lat)) > 90) ? 'Latitude must be between -90 and 90' : !lat && lng ? 'Enter both coordinates' : undefined,
      longitude: lng && (Number.isNaN(Number(lng)) || Math.abs(Number(lng)) > 180) ? 'Longitude must be between -180 and 180' : lat && !lng ? 'Enter both coordinates' : undefined,
      city: form.city.trim() ? undefined : 'City is required',
    };
    setErrors(errs);
    if (hasErrors(errs)) return;

    setSaving(true);
    try {
      const [p, doc] = await Promise.all([
        supabase.from('profiles').update({ full_name: form.full_name.trim().replace(/^dr\.?\s+/i, ''), phone: form.phone.trim() }).eq('id', user.id),
        supabase
          .from('doctors')
          .update({
            specialization_id: form.specialization_id,
            qualification: form.qualification.trim() || null,
            experience_years: Number(form.experience_years),
            consultation_fee: Number(form.consultation_fee),
            bio: form.bio.trim() || null,
            address: form.address.trim() || null,
            city: form.city.trim(),
            latitude: lat ? Number(lat) : null,
            longitude: lng ? Number(lng) : null,
            timezone: form.timezone,
          })
          .eq('id', user.id),
      ]);
      if (p.error) throw p.error;
      if (doc.error) throw doc.error;
      await refreshUser();
      toast.success('Profile saved.');
    } catch (err) {
      toast.error(friendlyError(err, 'Could not save your profile.'));
    } finally {
      setSaving(false);
    }
  };

  const preview = mapsUrl({ lat: form.latitude ? Number(form.latitude) : null, lng: form.longitude ? Number(form.longitude) : null, address: form.address });

  const sections = [
    { id: 'profile', label: 'Profile' },
    { id: 'practice', label: 'Practice' },
    { id: 'location', label: 'Location' },
    { id: 'security', label: 'Security' },
  ];

  return (
    <div>
      <PageHeader icon={SettingsIcon}
        title="Settings"
        description="Everything here appears on your public profile."
        actions={
          <ButtonLink to={'/doctors/' + user.id} variant="secondary" icon={<ExternalLink className="h-4 w-4" />}>
            View public profile
          </ButtonLink>
        }
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[180px_1fr]">
        <nav className="hidden xl:block" aria-label="Settings sections">
          <ul className="sticky top-20 space-y-0.5">
            {sections.map((s) => (
              <li key={s.id}>
                <a href={'#' + s.id} className="block rounded-md px-2.5 py-1.5 text-[13px] font-medium text-fg-2 transition-colors hover:bg-subtle hover:text-fg">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0 space-y-6">
          <form onSubmit={onSubmit} className="space-y-6" noValidate>
            <div id="profile" className="scroll-mt-20">
              <FormSection title="Profile" description="Your name and contact number. Patients see your phone after you confirm their visit.">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <InputField label="Full name" required value={form.full_name} onChange={(e) => set('full_name', e.target.value)} error={errors.full_name} hint="Shown as “Dr. <name>”" />
                  <InputField label="Phone" type="tel" required value={form.phone} onChange={(e) => set('phone', e.target.value)} error={errors.phone} />
                </div>
                <InputField label="Email" value={user.email} disabled />
              </FormSection>
            </div>

            <div id="practice" className="scroll-mt-20">
              <FormSection title="Practice" description="Specialty, credentials and fee shown in search results.">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <SelectField label="Specialization" required value={form.specialization_id} onChange={(e) => set('specialization_id', e.target.value)} error={errors.specialization_id}>
                    <option value="">Select specialization</option>
                    {specializations.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </SelectField>
                  <InputField label="Qualification" value={form.qualification} onChange={(e) => set('qualification', e.target.value)} placeholder="e.g. MBBS, MD" />
                  <InputField label="Years of experience" required inputMode="numeric" value={form.experience_years} onChange={(e) => set('experience_years', e.target.value)} error={errors.experience_years} />
                  <InputField label={'Consultation fee (' + env.currency + ')'} required inputMode="decimal" value={form.consultation_fee} onChange={(e) => set('consultation_fee', e.target.value)} error={errors.consultation_fee} />
                </div>
                <TextareaField label="Bio" value={form.bio} maxLength={2000} rows={5} onChange={(e) => set('bio', e.target.value)} error={errors.bio} hint={form.bio.length + '/2000 · Your approach, focus areas and languages spoken'} />
              </FormSection>
            </div>

            <div id="location" className="scroll-mt-20">
              <FormSection title="Location" description="Coordinates power “Near me” sorting for patients. Capture them at the clinic or copy them from Google Maps.">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <InputField className="sm:col-span-2" label="Clinic address" value={form.address} maxLength={300} onChange={(e) => set('address', e.target.value)} />
                  <InputField label="City" required value={form.city} onChange={(e) => set('city', e.target.value)} error={errors.city} />
                </div>
                <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-3">
                  <InputField label="Latitude" inputMode="decimal" value={form.latitude} onChange={(e) => set('latitude', e.target.value)} error={errors.latitude} />
                  <InputField label="Longitude" inputMode="decimal" value={form.longitude} onChange={(e) => set('longitude', e.target.value)} error={errors.longitude} />
                  <div className="sm:pt-[26px]">
                    <Button variant="secondary" className="w-full" onClick={useMyLocation} loading={locating} icon={<LocateFixed className="h-4 w-4" />}>
                      Use my location
                    </Button>
                  </div>
                </div>
                {preview && (
                  <a href={preview} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[13px] font-medium text-accent-text hover:underline">
                    Check on map <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                <SelectField label="Timezone" value={form.timezone} onChange={(e) => set('timezone', e.target.value)} hint="Your working hours and appointment times use this timezone.">
                  {timezones.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz.replace(/_/g, ' ')}
                    </option>
                  ))}
                </SelectField>
              </FormSection>
            </div>

            <div className="sticky bottom-4 z-20 flex items-center justify-between gap-4 rounded-lg border border-line bg-panel/95 px-4 py-2.5 shadow-pop backdrop-blur">
              <p className="hidden text-[13px] text-muted sm:block">Changes go live on your public profile immediately.</p>
              <Button type="submit" loading={saving} className="ml-auto">
                Save changes
              </Button>
            </div>
          </form>

          <div id="security" className="scroll-mt-20 space-y-6">
            <ChangePasswordCard />
            <DeleteAccountSection />
          </div>
        </div>
      </div>
    </div>
  );
}
