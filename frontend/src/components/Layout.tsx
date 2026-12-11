import { NavLink, Outlet, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext';

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
      <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden>
        <path fill="#ff5a36" d="M4 8a2 2 0 0 1 2-2h20a2 2 0 0 1 2 2v4a4 4 0 0 0 0 8v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-4a4 4 0 0 0 0-8z" />
        <path stroke="#fff" strokeWidth="2" strokeDasharray="2 2" d="M20 8v16" />
      </svg>
      <span className={compact ? 'hidden sm:inline' : undefined}>stubs</span>
    </span>
  );
}

/** App shell for signed-in pages: top navigation and page outlet. */
export function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const link = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap rounded-full px-3 py-2 text-sm font-semibold transition sm:px-3.5 ${isActive ? 'bg-ink text-paper' : 'hover:bg-ink/5'}`;

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/85 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl items-center gap-1 px-4 py-3 sm:gap-4">
          <NavLink to="/" aria-label="stubs home" className="mr-auto">
            <Logo compact />
          </NavLink>
          <NavLink to="/" end className={link}>
            Events
          </NavLink>
          <NavLink to="/bookings" className={link}>
            My bookings
          </NavLink>
          <div className="ml-1 hidden items-center gap-2 border-l border-line pl-4 sm:flex">
            <span className="text-sm text-ink-soft">{user?.name}</span>
            {isAdmin && <span className="rounded-full bg-plum px-2 py-0.5 text-[11px] font-bold uppercase text-white">Admin</span>}
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="whitespace-nowrap rounded-full px-2 py-2 text-sm font-semibold text-ink-soft hover:text-coral-deep sm:px-3"
          >
            Log out
          </button>
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-8">
        <Outlet />
      </main>
    </div>
  );
}
