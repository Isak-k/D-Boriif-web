import { useEffect, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ShieldIcon, EyeIcon, EyeOffIcon, WarningIcon } from '@/components/ui/icons';
import { describeError } from '@/lib/errors';

export function LoginPage() {
  const { user, admin, initializing, signIn, signOut } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation() as { state?: { from?: string; unauthorized?: boolean } };
  const from = location.state?.from ?? '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const denied = Boolean(user) && !admin.isAdmin && !initializing;

  // Redirect as soon as a *verified* administrator session exists.
  useEffect(() => {
    if (user && admin.isAdmin) {
      navigate(from, { replace: true });
    }
  }, [user, admin, from, navigate]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setFormError(null);

    if (!email.trim() || !password) {
      setFormError('Enter your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await signIn(email.trim(), password);
      // Authorization is verified by AuthContext; the effect above redirects.
      toast.success('Signed in.');
    } catch (error) {
      const message = describeError(error);
      setFormError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeniedSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      toast.error(describeError(error));
    }
  };

  return (
    <div className="relative z-10 flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-500 text-xl font-black text-white shadow-panel">
            B
          </div>
          <h1 className="text-xl font-bold text-white">Boriif Tech Content Manager</h1>
          <p className="mt-1 text-sm text-slate-400">Administrator sign in</p>
        </div>

        <div className="panel p-6">
          {denied ? (
            <div className="space-y-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger-500/15 text-danger-400">
                <WarningIcon className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">Access denied</h2>
                <p className="mt-1 text-sm text-slate-400">
                  This account is not an authorized Boriif Tech administrator.
                </p>
              </div>
              <Button variant="secondary" fullWidth onClick={handleDeniedSignOut}>
                Sign in with another account
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <Input
                label="Email"
                type="email"
                autoComplete="username"
                placeholder="admin@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={submitting}
              />
              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={submitting}
                rightSlot={
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    className="rounded p-1 text-slate-400 transition hover:text-white"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOffIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
                  </button>
                }
              />

              {formError && (
                <div className="rounded-lg border border-danger-500/40 bg-danger-500/10 px-3 py-2 text-sm text-danger-400">
                  {formError}
                </div>
              )}

              <Button type="submit" fullWidth loading={submitting} disabled={initializing}>
                {submitting ? 'Signing in…' : 'Sign in'}
              </Button>
            </form>
          )}
        </div>

        <p className="mt-5 flex items-center justify-center gap-2 text-center text-xs text-slate-500">
          <ShieldIcon className="h-4 w-4 text-ink-600" />
          Only authorized Boriif Tech administrators can access this dashboard.
        </p>
      </div>
    </div>
  );
}
