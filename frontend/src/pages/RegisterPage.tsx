import { useState, type FormEvent } from 'react';
import { Button } from '../components/ui/Button';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { AuthShell } from './AuthShell';
import { PreferencePicker } from '../components/PreferencePicker';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import type { Preferences } from '../api/types';
import { Megaphone, Ticket } from 'lucide-react';

export function RegisterPage() {
  const { register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [role, setRole] = useState<'user' | 'owner'>('user');
  const [preferences, setPreferences] = useState<Preferences>({ likes: [], dislikes: [] });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));

  /** Google sign-up uses the role and likes already chosen on this form. */
  const signUpWithGoogle = async (credential: string) => {
    setBusy(true);
    setError(null);
    try {
      await loginWithGoogle(credential, { role, preferences });
      navigate('/', { replace: true });
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (form.password.length < 8) return setError('Password must be at least 8 characters.');
    setBusy(true);
    setError(null);
    try {
      await register({ ...form, role, preferences });
      navigate('/', { replace: true });
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Get your stubs"
      subtitle={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-coral-deep underline-offset-4 hover:underline">Log in</Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-5">
        <fieldset>
          <legend className="label">I want to</legend>
          <div className="grid grid-cols-2 gap-2">
            {([
              ['user', Ticket, "I'm here for tickets"],
              ['owner', Megaphone, 'I host events'],
            ] as const).map(([value, Icon, text]) => (
              <label
                key={value}
                className={`flex cursor-pointer flex-col gap-1.5 rounded-2xl border-2 p-3 text-sm font-semibold transition active:scale-[0.98] ${
                  role === value ? 'border-ink bg-white shadow-soft' : 'border-line hover:border-ink/40'
                }`}
              >
                <input type="radio" name="role" value={value} checked={role === value} onChange={() => setRole(value)} className="sr-only" />
                <Icon aria-hidden className={`h-5 w-5 transition-colors ${role === value ? 'text-coral' : 'text-ink-soft'}`} />
                {text}
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor="name" className="label">Name</label>
          <input id="name" autoComplete="name" required className="field" value={form.name} onChange={set('name')} />
        </div>
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" type="email" autoComplete="email" required className="field" value={form.email} onChange={set('email')} />
        </div>
        <div>
          <label htmlFor="password" className="label">Password</label>
          <input id="password" type="password" autoComplete="new-password" required minLength={8} className="field" value={form.password} onChange={set('password')} />
          <p className="mt-1.5 text-xs text-ink-soft">At least 8 characters.</p>
        </div>
        <div>
          <span className="label">What are you into?</span>
          <PreferencePicker value={preferences} onChange={setPreferences} />
        </div>
        {error && (
          <p role="alert" className="rounded-xl bg-coral/10 px-3 py-2 text-sm text-coral-deep">{error}</p>
        )}
        <Button type="submit" variant="primary" className="w-full py-3 text-base" disabled={busy} magnetic>
          {busy ? 'Creating account…' : 'Create account'}
        </Button>
      </form>
      <GoogleSignInButton text="signup_with" onCredential={signUpWithGoogle} />
    </AuthShell>
  );
}
