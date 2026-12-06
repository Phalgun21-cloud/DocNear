import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Lock, Mail } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { friendlyError } from "../../lib/errors";
import { postAuthTarget } from "../../lib/routes";
import { validateEmail } from "../../lib/validation";
import { Alert, Button, InputField } from "../../components/ui";
import { env } from "../../lib/env";
import { AuthShell } from "./AuthShell";
import { usePageTitle } from "../../hooks/usePageTitle";

export default function Login() {
  usePageTitle("Sign in");
  const { signIn } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const errs = {
      email: validateEmail(email),
      password: password ? undefined : "Password is required",
    };
    setFieldErrors(errs);
    if (errs.email || errs.password) return;

    setLoading(true);
    setError(null);
    try {
      const user = await signIn(email, password);
      toast.success(`Welcome back, ${user.profile.full_name.split(" ")[0]}!`);
      navigate(postAuthTarget(user, params.get("next")), { replace: true });
    } catch (err) {
      setError(friendlyError(err, "Could not sign you in. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Sign in to DocNear"
      subtitle={
        <>
          New here?{" "}
          <Link
            to={
              params.get("next")
                ? `/signup?next=${encodeURIComponent(params.get("next") ?? "")}`
                : "/signup"
            }
            className="font-medium text-accent-text hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {error && <Alert>{error}</Alert>}
        <InputField
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={fieldErrors.email}
          icon={<Mail className="h-4 w-4" />}
          placeholder="you@example.com"
        />
        <InputField
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fieldErrors.password}
          icon={<Lock className="h-4 w-4" />}
          placeholder="••••••••"
        />
        <div className="-mt-1 flex justify-end">
          <Link
            to="/forgot-password"
            className="text-[13px] font-medium text-accent-text hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Sign in
        </Button>
      </form>
      {env.showDemoAccounts && (
        <div className="mt-6 border-t border-line pt-5">
          <p className="mb-2 text-xs font-medium text-muted">
            Demo accounts · password demo1234
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {[
              { role: "Patient", email: "patient@docnear.com" },
              { role: "Doctor", email: "sarah.johnson@docnear.com" },
            ].map((d) => (
              <button
                key={d.email}
                type="button"
                onClick={() => {
                  setEmail(d.email);
                  setFieldErrors({});
                }}
                className="rounded-md border border-line px-3 py-2 text-left transition-colors hover:border-accent/40 hover:bg-accent-soft"
              >
                <span className="block text-xs font-medium text-fg">
                  {d.role}
                </span>
                <span className="block truncate text-xs text-muted">
                  {d.email}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </AuthShell>
  );
}
