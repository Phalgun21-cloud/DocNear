import { useState, type FormEvent } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { friendlyError } from '../lib/errors';
import { validatePassword } from '../lib/validation';
import { Button, InputField } from './ui';
import { FormSection } from './fx';

export function ChangePasswordCard() {
  const { updatePassword } = useAuth();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const errs = { password: validatePassword(password), confirm: confirm !== password ? 'Passwords do not match' : undefined };
    setErrors(errs);
    if (errs.password || errs.confirm) return;
    setLoading(true);
    try {
      await updatePassword(password);
      setPassword('');
      setConfirm('');
      toast.success('Password updated.');
    } catch (err) {
      toast.error(friendlyError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate>
      <FormSection
        title="Password"
        description="Use at least 8 characters with a letter and a number."
        footer={
          <Button type="submit" variant="secondary" loading={loading}>
            Update password
          </Button>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <InputField label="New password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
          <InputField label="Confirm new password" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={errors.confirm} />
        </div>
      </FormSection>
    </form>
  );
}
