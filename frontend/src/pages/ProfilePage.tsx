import { useState } from 'react';
import { Button } from '../components/ui/Button';
import { useAuth } from '../auth/AuthContext';
import { profileApi } from '../api/endpoints';
import type { Preferences } from '../api/types';
import { PreferencePicker } from '../components/PreferencePicker';
import { useToast } from '../components/Toast';
import { PageHeader } from '../components/ui/PageHeader';
import { Toggle } from '../components/ui/Toggle';
import { play, setSoundsEnabled, useSoundsEnabled } from '../lib/sounds';

const ROLE_LABEL = { user: 'Ticket buyer', owner: 'Event host', admin: 'Administrator' } as const;

/** Account details and the likes/dislikes that drive "Picked for you". */
export function ProfilePage() {
  const { token, user, updateUser } = useAuth();
  const toast = useToast();
  const [preferences, setPreferences] = useState<Preferences>(user?.preferences ?? { likes: [], dislikes: [] });
  const [saving, setSaving] = useState(false);
  const soundsOn = useSoundsEnabled();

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
      <PageHeader title="Profile" />
      <section className="mt-8 rounded-[20px] bg-white p-6 shadow-soft">
        <p className="text-xl font-bold">{user.name}</p>
        <p className="text-ink-soft">{user.email}</p>
        <p className="mt-3 inline-block rounded-full bg-ink/5 px-3 py-1 text-xs font-bold uppercase tracking-wide">
          {ROLE_LABEL[user.role]}
        </p>
      </section>

      <section className="mt-6 rounded-[20px] bg-white p-6 shadow-soft">
        <h2 className="text-lg font-extrabold">What you're into</h2>
        <p className="mb-4 mt-1 text-sm text-ink-soft">Likes shape "Picked for you"; dislikes are kept out of it. Search always shows everything.</p>
        <PreferencePicker value={preferences} onChange={setPreferences} />
        <Button type="button" variant="primary" className="mt-6" onClick={save} disabled={saving}>
          {saving ? 'Saving…' : 'Save preferences'}
        </Button>
      </section>
      <section className="mt-6 flex items-center justify-between gap-4 rounded-[20px] bg-white p-6 shadow-soft">
        <div>
          <h2 className="text-lg font-extrabold">Interface sounds</h2>
          <p className="mt-1 text-sm text-ink-soft">Soft chimes when you pay, claim seats or scan tickets at the door.</p>
        </div>
        <Toggle
          label="Interface sounds"
          checked={soundsOn}
          onChange={(on) => {
            setSoundsEnabled(on);
            if (on) play('tick');
          }}
        />
      </section>
    </div>
  );
}
