import { Settings as SettingsIcon } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { friendlyError } from '../../lib/errors';
import { hasErrors, validateName, validatePhone, type Errors } from '../../lib/validation';
import { ChangePasswordCard } from '../../components/ChangePasswordCard';
import { DeleteAccountSection } from '../../components/DeleteAccountSection';
import { Avatar, Button, InputField, SelectField } from '../../components/ui';
import { FormSection, PageHeader } from '../../components/fx';
import { usePageTitle } from '../../hooks/usePageTitle';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export default function PatientProfile() {
  usePageTitle('Settings');
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({
    full_name: user?.profile.full_name ?? '',
    phone: user?.profile.phone ?? '',
    date_of_birth: user?.patient?.date_of_birth ?? '',
    gender: user?.patient?.gender ?? '',
    blood_group: user?.patient?.blood_group ?? '',
    address: user?.patient?.address ?? '',
  });
  const [errors, setErrors] = useState<Errors<typeof form>>({});
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const today = new Date().toISOString().slice(0, 10);

  if (!user) return null;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const errs: Errors<typeof form> = {
      full_name: validateName(form.full_name),
      phone: validatePhone(form.phone),
      date_of_birth: form.date_of_birth && (form.date_of_birth > today || form.date_of_birth < '1900-01-01') ? 'Enter a valid date of birth' : undefined,
      address: form.address.length > 300 ? 'Address is too long' : undefined,
    };
    setErrors(errs);
    if (hasErrors(errs)) return;

    setSaving(true);
    try {
      const [p, pt] = await Promise.all([
        supabase.from('profiles').update({ full_name: form.full_name.trim(), phone: form.phone.trim() || null }).eq('id', user.id),
        supabase
          .from('patients')
          .update({
            date_of_birth: form.date_of_birth || null,
            gender: form.gender || null,
            blood_group: form.blood_group || null,
            address: form.address.trim() || null,
          })
          .eq('id', user.id),
      ]);
      if (p.error) throw p.error;
      if (pt.error) throw pt.error;
      await refreshUser();
      toast.success('Profile saved.');
    } catch (err) {
      toast.error(friendlyError(err, 'Could not save your profile.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader icon={SettingsIcon} title="Settings" description="Manage your personal details and account security." />

      <div className="flex items-center gap-4 rounded-lg border border-line bg-panel p-4 shadow-xs">
        <Avatar name={user.profile.full_name} size="lg" />
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold text-fg">{user.profile.full_name}</p>
          <p className="truncate text-[13px] text-muted">{user.email}</p>
        </div>
        <span className="ml-auto rounded-md bg-subtle px-2 py-1 text-xs font-medium text-muted">Patient</span>
      </div>

      <form onSubmit={onSubmit} noValidate>
        <FormSection
          title="Personal information"
          description="Doctors you book with can see these details. Keeping them current makes visits smoother."
          footer={
            <Button type="submit" loading={saving}>
              Save changes
            </Button>
          }
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InputField label="Full name" required value={form.full_name} onChange={(e) => set('full_name', e.target.value)} error={errors.full_name} />
            <InputField label="Email" value={user.email} disabled hint="Contact support to change your email." />
            <InputField label="Phone" type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} error={errors.phone} />
            <InputField label="Date of birth" type="date" max={today} value={form.date_of_birth} onChange={(e) => set('date_of_birth', e.target.value)} error={errors.date_of_birth} />
            <SelectField label="Gender" value={form.gender} onChange={(e) => set('gender', e.target.value)}>
              <option value="">Prefer not to say</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="other">Other</option>
            </SelectField>
            <SelectField label="Blood group" value={form.blood_group} onChange={(e) => set('blood_group', e.target.value)}>
              <option value="">Unknown</option>
              {BLOOD_GROUPS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </SelectField>
          </div>
          <InputField label="Address" value={form.address} maxLength={300} onChange={(e) => set('address', e.target.value)} error={errors.address} />
        </FormSection>
      </form>

      <ChangePasswordCard />
      <DeleteAccountSection />
    </div>
  );
}
