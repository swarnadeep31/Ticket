import type { ReactNode } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { useWaitlist } from '../waitlist/WaitlistContext';
import { useWallet } from '../wallet/WalletContext';
import type { Role } from '../api/types';
import { formatPrice, pluralize } from '../lib/format';
import { SeatOfferBanner } from './SeatOfferBanner';
import { useToast } from './Toast';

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

const icon = (d: string) => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  /** Roles that see this item; everyone when omitted. */
  roles?: Role[];
}

const NAV: NavItem[] = [
  { to: '/', label: 'Events', icon: icon('M3 9h18M7 3v4m10-4v4M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z') },
  { to: '/bookings', label: 'My bookings', icon: icon('M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4zm11-2v14') },
  { to: '/stubs', label: 'Stub Wall', icon: icon('M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z') },
  { to: '/host', label: 'Host', roles: ['owner'], icon: icon('M12 3v3m0 12v3M5 12H2m20 0h-3M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z') },
  { to: '/admin', label: 'Admin', roles: ['admin'], icon: icon('M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z') },
];

/** App shell for signed-in pages: navigation, seat-offer banner and page outlet. */
export function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const waitlist = useWaitlist();
  const wallet = useWallet();
  const toast = useToast();
  const navigate = useNavigate();
  const items = NAV.filter((item) => !item.roles || (user && item.roles.includes(user.role)));

  const claim = async (entry: { id: number; tickets: number; event: { name: string } }) => {
    try {
      await waitlist.claim(entry.id);
      wallet.refresh();
      toast(`Claimed ${pluralize(entry.tickets, 'seat')} for ${entry.event.name} 🎉`);
      navigate('/bookings');
    } catch (err) {
      toast((err as Error).message, 'error');
    }
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/85 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl items-center gap-1 px-4 py-3 sm:gap-2" aria-label="Main">
          <NavLink to="/" aria-label="stubs home" className="mr-auto">
            <Logo />
          </NavLink>
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `hidden whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold transition md:inline-block ${
                  isActive ? 'bg-ink text-paper' : 'hover:bg-ink/5'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <NavLink
            to="/wallet"
            aria-label={`Wallet balance ${wallet.balance === null ? '' : formatPrice(wallet.balance)}`}
            className="ml-1 whitespace-nowrap rounded-full bg-ink px-3 py-1.5 text-sm font-bold text-paper hover:bg-coral"
          >
            💳 {wallet.balance === null ? '…' : formatPrice(wallet.balance)}
          </NavLink>
          <NavLink to="/profile" className="hidden items-center gap-2 rounded-full px-2 py-1 hover:bg-ink/5 lg:flex">
            <span className="text-sm text-ink-soft">{user?.name}</span>
            {isAdmin && <span className="rounded-full bg-plum px-2 py-0.5 text-[11px] font-bold uppercase text-white">Admin</span>}
            {user?.role === 'owner' && <span className="rounded-full bg-mint px-2 py-0.5 text-[11px] font-bold uppercase text-white">Host</span>}
          </NavLink>
          <NavLink to="/profile" aria-label="Profile" className="flex h-8 w-8 items-center justify-center rounded-full bg-paper-deep text-sm font-bold lg:hidden">
            {user?.name?.charAt(0).toUpperCase()}
          </NavLink>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="whitespace-nowrap rounded-full px-3 py-2 text-sm font-semibold text-ink-soft hover:text-coral-deep"
          >
            Log out
          </button>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 md:pb-24">
        <div className="mb-6 empty:hidden">
          <SeatOfferBanner entries={waitlist.entries} onClaim={claim} />
        </div>
        <Outlet />
      </main>

      {/* Phone navigation: a bottom tab bar keeps every section one thumb-tap away. */}
      <nav aria-label="Main mobile" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-md">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold ${isActive ? 'text-coral-deep' : 'text-ink-soft'}`
              }
            >
              {item.icon}
              {item.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
