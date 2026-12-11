import { useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { profileApi } from '../api/endpoints';
import type { Preferences } from '../api/types';
import { PreferencePicker } from '../components/PreferencePicker';
import { useToast } from '../components/Toast';

const ROLE_LABEL = { user: 'Ticket buyer', owner: 'Event host', admin: 'Administrator' } as const;

/** Account details and the likes/dislikes that drive "Picked for you". */
export function ProfilePage() {
  const { token, user, updateUser } = useAuth();
  const toast = useToast();
  const [preferences, setPreferences] = useState<Preferences>(user?.preferences ?? { likes: [], dislikes: [] });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const profile = await profileApi.updatePreferences(token, preferences);
      updateUser({ preferences: profile.preferences });
      toast('Preferences saved');
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Profile</h1>
      <section className="mt-8 rounded-3xl bg-white p-6 shadow-[0_1px_0_#d9cfbc]">
        <p className="text-xl font-bold">{user.name}</p>
        <p className="text-ink-soft">{user.email}</p>
        <p className="mt-3 inline-block rounded-full bg-ink/5 px-3 py-1 text-xs font-bold uppercase tracking-wide">
          {ROLE_LABEL[user.role]}
        </p>
      </section>

      <section className="mt-6 rounded-3xl bg-white p-6 shadow-[0_1px_0_#d9cfbc]">
        <h2 className="text-lg font-extrabold">What you're into</h2>
        <p className="mb-4 mt-1 text-sm text-ink-soft">Likes shape "Picked for you"; dislikes are kept out of it. Search always shows everything.</p>
        <PreferencePicker value={preferences} onChange={setPreferences} />
        <button type="button" className="btn-primary mt-6" onClick={save} disabled={saving}>
          {saving ? 'Saving…' : 'Save preferences'}
        </button>
      </section>
    </div>
  );
}
