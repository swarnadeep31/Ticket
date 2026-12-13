import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useAuth } from '../auth/AuthContext';

/** Redirects to /login (remembering where the user was going) when signed out. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  // New accounts choose their interests before anything else.
  if (user.onboarded === false && location.pathname !== '/welcome') return <Navigate to="/welcome" replace />;
  return children;
}

/** Keeps signed-in users away from the login and register pages. */
export function GuestOnly({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  return user ? <Navigate to="/" replace /> : children;
}

/** Admin-only pages; everyone else is sent back to the events dashboard. */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { isAdmin } = useAuth();
  return isAdmin ? children : <Navigate to="/" replace />;
}

/** Pages for event hosts (owners) and admins. */
export function RequireHost({ children }: { children: ReactNode }) {
  const { isHost } = useAuth();
  return isHost ? children : <Navigate to="/" replace />;
}
