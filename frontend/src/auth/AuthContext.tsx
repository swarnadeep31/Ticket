import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authApi } from '../api/endpoints';
import { setUnauthorizedHandler } from '../api/client';
import type { EventItem, Preferences, Session, User } from '../api/types';

const STORAGE_KEY = 'stubs.session';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAdmin: boolean;
  /** Hosts (event owners) and admins can create and run events. */
  isHost: boolean;
  /** Whether the current user may edit, delete, top up or check in this event. */
  canManage: (event: Pick<EventItem, 'ownerId'>) => boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  /** Signs in (or up) with a Google ID token; role/preferences only apply to new accounts. */
  loginWithGoogle: (credential: string, signUp?: Pick<RegisterInput, 'role' | 'preferences'>) => Promise<void>;
  /** Keeps the stored session in step after the user edits their profile. */
  updateUser: (changes: Partial<User>) => void;
  logout: () => void;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role: 'user' | 'owner';
  preferences: Preferences;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// Storage can be unavailable (private mode, blocked cookies), so every access is guarded.
function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

function writeSession(session: Session | null): void {
  try {
    if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* the session simply won't survive a reload */
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(readSession);

  const save = useCallback((next: Session | null) => {
    writeSession(next);
    setSession(next);
  }, []);

  const logout = useCallback(() => save(null), [save]);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      token: session?.token ?? null,
      isAdmin: session?.user.role === 'admin',
      isHost: session?.user.role === 'owner' || session?.user.role === 'admin',
      canManage: (event) =>
        session?.user.role === 'admin' || (session?.user.role === 'owner' && event.ownerId === session.user.id),
      login: async (email, password) => save(await authApi.login({ email, password })),
      register: async (input) => save(await authApi.register(input)),
      loginWithGoogle: async (credential, signUp) => save(await authApi.google({ credential, ...signUp })),
      updateUser: (changes) => session && save({ ...session, user: { ...session.user, ...changes } }),
      logout,
    }),
    [session, save, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
