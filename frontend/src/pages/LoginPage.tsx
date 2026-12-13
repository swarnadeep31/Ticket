import { useState, type FormEvent } from 'react';
import { Button } from '../components/ui/Button';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { AuthShell } from './AuthShell';
import { play } from '../lib/sounds';
import { GoogleSignInButton } from '../components/GoogleSignInButton';

export function LoginPage() {
  const { login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Bumped on each failure so the form re-runs its shake animation.
  const [attempt, setAttempt] = useState(0);

  const finish = () => {
    const from = (location.state as { from?: string } | null)?.from;
    navigate(from ?? '/', { replace: true });
  };

  const fail = (err: unknown) => {
    setError((err as Error).message);
    setAttempt((n) => n + 1);
    play('buzz');
    setBusy(false);
  };

  const signInWithGoogle = async (credential: string) => {
    setBusy(true);
    setError(null);
    try {
      await loginWithGoogle(credential);
      finish();
    } catch (err) {
      fail(err);
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email, password);
      finish();
    } catch (err) {
      fail(err);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle={
        <>
          New here?{' '}
          <Link to="/register" className="font-semibold text-coral-deep underline-offset-4 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form key={attempt} onSubmit={submit} className={`space-y-5 ${attempt > 0 ? 't-shake' : ''}`}>
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" type="email" autoComplete="email" required className="field" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label htmlFor="password" className="label">Password</label>
          <input id="password" type="password" autoComplete="current-password" required className="field" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && (
          <p role="alert" className="rounded-xl bg-coral/10 px-3 py-2 text-sm text-coral-deep">{error}</p>
        )}
        <Button type="submit" variant="primary" className="w-full py-3 text-base" disabled={busy} magnetic>
          {busy ? 'Logging in…' : 'Log in'}
        </Button>
      </form>
      <GoogleSignInButton text="signin_with" onCredential={signInWithGoogle} />
    </AuthShell>
  );
}
