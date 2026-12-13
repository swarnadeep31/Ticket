import { useState, type CSSProperties } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { profileApi } from '../api/endpoints';
import type { Preferences } from '../api/types';
import { Logo } from '../components/Layout';
import { PreferencePicker } from '../components/PreferencePicker';
import { Button } from '../components/ui/Button';
import { play } from '../lib/sounds';

const rise = (i: number) => ({ '--i': i }) as CSSProperties;

/**
 * The step between creating an account and the dashboard: pick the kinds of
 * events you like and dislike (or skip). Either way onboarding is complete
 * and the page won't show again.
 */
export function OnboardingPage() {
  const { token, user, updateUser } = useAuth();
  const navigate = useNavigate();
  const [preferences, setPreferences] = useState<Preferences>(user?.preferences ?? { likes: [], dislikes: [] });
  const [busy, setBusy] = useState<'save' | 'skip' | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (user?.onboarded !== false) return <Navigate to="/" replace />;

  const finish = async (choice: Preferences, mode: 'save' | 'skip') => {
    setBusy(mode);
    setError(null);
    try {
      const profile = await profileApi.updatePreferences(token, choice);
      if (mode === 'save') play('paid');
      updateUser({ preferences: profile.preferences, onboarded: true });
      navigate('/', { replace: true });
    } catch (err) {
      setError((err as Error).message);
      setBusy(null);
    }
  };

  const picked = preferences.likes.length + preferences.dislikes.length;

  return (
    <div className="flex min-h-screen flex-col px-4 py-8">
      <div className="mx-auto w-full max-w-2xl">
        <Logo />
      </div>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center py-10">
        <p className="t-rise text-sm font-semibold text-coral-deep" style={rise(0)}>
          Welcome, {user.name.split(' ')[0]}!
        </p>
        <h1 className="t-rise mt-1 text-4xl font-extrabold tracking-tight sm:text-5xl" style={rise(1)}>
          What are you into?
        </h1>
        <p className="t-rise mt-3 max-w-lg text-ink-soft" style={rise(2)}>
          Pick the kinds of events you love and we'll put them first on your home screen. Not your thing? Mark it and
          we'll keep it out of your picks. You can change this any time in your profile.
        </p>

        <section className="t-rise mt-8 rounded-[28px] bg-white p-6 shadow-soft" style={rise(3)}>
          <PreferencePicker value={preferences} onChange={setPreferences} />
        </section>

        {error && (
          <p role="alert" className="t-shake mt-4 rounded-xl bg-coral/10 px-3 py-2 text-sm text-coral-deep">
            {error}
          </p>
        )}

        <div className="t-rise mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between" style={rise(4)}>
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => finish({ likes: [], dislikes: [] }, 'skip')}
            className="text-sm font-semibold text-ink-soft underline-offset-4 transition hover:text-ink hover:underline disabled:opacity-50"
          >
            Skip for now
          </button>
          <Button
            magnetic
            className="py-3 text-base sm:min-w-56"
            loading={busy === 'save'}
            disabled={busy === 'skip'}
            icon={<ArrowRight aria-hidden className="h-4 w-4" />}
            onClick={() => finish(preferences, 'save')}
          >
            {picked > 0 ? `Continue with ${picked} picked` : 'Continue'}
          </Button>
        </div>
      </main>
    </div>
  );
}
