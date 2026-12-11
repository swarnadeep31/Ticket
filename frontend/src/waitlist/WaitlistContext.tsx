import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useAuth } from '../auth/AuthContext';
import { waitlistApi } from '../api/endpoints';
import type { Booking, WaitlistEntry } from '../api/types';

const POLL_MS = 30_000;

interface WaitlistContextValue {
  /** The user's waiting and offered places in line. */
  entries: WaitlistEntry[];
  refresh: () => Promise<void>;
  join: (eventId: number, tickets: number) => Promise<WaitlistEntry>;
  leave: (eventId: number) => Promise<void>;
  claim: (entryId: number) => Promise<Booking>;
}

const WaitlistContext = createContext<WaitlistContextValue | null>(null);

/**
 * Keeps the signed-in user's Seat Relay entries in sync (polling, so a seat
 * offer shows up without a reload) and exposes the waitlist actions.
 */
export function WaitlistProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  const [entries, setEntries] = useState<WaitlistEntry[]>([]);

  const refresh = useCallback(async () => {
    if (!token) return setEntries([]);
    try {
      setEntries(await waitlistApi.mine(token));
    } catch {
      /* non-critical: keep the last known state and try again on the next poll */
    }
  }, [token]);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, POLL_MS);
    return () => clearInterval(id);
  }, [refresh]);

  const value = useMemo<WaitlistContextValue>(
    () => ({
      entries,
      refresh,
      join: async (eventId, tickets) => {
        const entry = await waitlistApi.join(token, eventId, tickets);
        await refresh();
        return entry;
      },
      leave: async (eventId) => {
        await waitlistApi.leave(token, eventId);
        await refresh();
      },
      claim: async (entryId) => {
        const booking = await waitlistApi.claim(token, entryId);
        await refresh();
        return booking;
      },
    }),
    [entries, refresh, token],
  );

  return <WaitlistContext.Provider value={value}>{children}</WaitlistContext.Provider>;
}

export function useWaitlist(): WaitlistContextValue {
  const context = useContext(WaitlistContext);
  if (!context) throw new Error('useWaitlist must be used inside <WaitlistProvider>');
  return context;
}
