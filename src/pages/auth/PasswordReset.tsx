import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, MailCheck } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { friendlyError } from '../../lib/errors';
import { homePathFor } from '../../lib/routes';
import { validateEmail, validatePassword } from '../../lib/validation';
import { Alert, Button, InputField, PageLoader } from '../../components/ui';
import { AuthShell } from './AuthShell';
import { usePageTitle } from '../../hooks/usePageTitle';

export function ForgotPassword() {
  usePageTitle('Forgot password');
  const { sendPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string>();
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const err = validateEmail(email);
    setFieldError(err);
    if (err) return;
    setLoading(true);
    setError(null);
    try {
      await sendPasswordReset(email);
      setSent(true);
    } catch (err2) {
      setError(friendlyError(err2));
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <AuthShell title="Check your email">
        <div className="text-center">
          <MailCheck className="mx-auto h-12 w-12 text-accent-text" />
          <p className="mt-4 text-sm text-muted">
            If an account exists for <span className="font-medium text-fg">{email}</span>, you will receive a link to
            reset your password shortly.
          </p>
          <Link to="/login" className="mt-6 inline-block text-sm font-medium text-accent-text hover:underline">
            Back to sign in
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell eyebrow="Account recovery" title="Reset your password" subtitle="Enter your email and we will send you a reset link.">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {error && <Alert>{error}</Alert>}
        <InputField label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={fieldError} icon={<Mail className="h-4 w-4" />} />
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Send reset link
        </Button>
        <p className="text-center text-sm">
          <Link to="/login" className="font-medium text-accent-text hover:underline">
            Back to sign in
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}

export function ResetPassword() {
  usePageTitle('Reset password');
  const { session, loading: authLoading, updatePassword, user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [waited, setWaited] = useState(false);

  // The recovery link signs the user in asynchronously; give it a moment.
  useEffect(() => {
    const t = setTimeout(() => setWaited(true), 2500);
    return () => clearTimeout(t);
  }, []);

  if (authLoading || (!session && !waited)) return <PageLoader />;

  if (!session) {
    return (
      <AuthShell title="Link expired">
        <p className="text-sm text-muted">This password reset link is invalid or has expired. Please request a new one.</p>
        <Link to="/forgot-password" className="mt-6 inline-block">
          <span className="text-sm font-medium text-accent-text hover:underline">Request a new link</span>
        </Link>
      </AuthShell>
    );
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const errs = { password: validatePassword(password), confirm: confirm !== password ? 'Passwords do not match' : undefined };
    setErrors(errs);
    if (errs.password || errs.confirm) return;
    setLoading(true);
    setError(null);
    try {
      await updatePassword(password);
      toast.success('Your password has been updated.');
      navigate(homePathFor(user), { replace: true });
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Choose a new password">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {error && <Alert>{error}</Alert>}
        <InputField label="New password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} hint="8+ characters with a letter and a number" />
        <InputField label="Confirm new password" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={errors.confirm} />
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Update password
        </Button>
      </form>
    </AuthShell>
  );
}
