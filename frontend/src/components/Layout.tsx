import { motion } from 'motion/react';
import { CalendarDays, LayoutDashboard, LogOut, Megaphone, Shield, Ticket, Wallet, type LucideIcon } from 'lucide-react';
import { Suspense } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { useWaitlist } from '../waitlist/WaitlistContext';
import { useWallet } from '../wallet/WalletContext';
import type { Role } from '../api/types';
import { formatPrice, pluralize } from '../lib/format';
import { SPRING_LAYOUT } from '../lib/motion';
import { play } from '../lib/sounds';
import { AnimatedNumber } from './ui/AnimatedNumber';
import { SeatOfferBanner } from './SeatOfferBanner';
import { useToast } from './Toast';
import { LoadingRows } from './States';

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

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Roles that see this item; everyone when omitted. */
  roles?: Role[];
}

const NAV: NavItem[] = [
  { to: '/', label: 'Events', icon: CalendarDays },
  { to: '/bookings', label: 'My bookings', icon: Ticket },
  { to: '/stubs', label: 'Stub Wall', icon: LayoutDashboard },
  { to: '/host', label: 'Host', roles: ['owner'], icon: Megaphone },
  { to: '/admin', label: 'Admin', roles: ['admin'], icon: Shield },
];

/** Is `path` the section this nav item leads to? */
const isActive = (to: string, path: string) => (to === '/' ? path === '/' : path.startsWith(to));

/** App shell for signed-in pages: navigation, seat-offer banner and page outlet. */
export function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const waitlist = useWaitlist();
  const wallet = useWallet();
  const toast = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const items = NAV.filter((item) => !item.roles || (user && item.roles.includes(user.role)));

  const claim = async (entry: { id: number; tickets: number; event: { name: string } }) => {
    try {
      await waitlist.claim(entry.id);
      wallet.refresh();
      play('paid');
      toast(`Claimed ${pluralize(entry.tickets, 'seat')} for ${entry.event.name}`);
      navigate('/bookings');
    } catch (err) {
      play('buzz');
      toast((err as Error).message, 'error');
    }
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-line/60 bg-paper/80 backdrop-blur-md">
        <nav className="mx-auto flex max-w-6xl items-center gap-1 px-4 py-3 sm:gap-2" aria-label="Main">
          <NavLink to="/" aria-label="stubs home" className="mr-auto">
            <Logo />
          </NavLink>
          <div className="hidden items-center gap-1 md:flex">
            {items.map((item) => {
              const active = isActive(item.to, pathname);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={`relative whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold transition-colors ${
                    active ? 'text-paper' : 'text-ink-soft hover:text-ink'
                  }`}
                >
                  {active && (
                    <motion.span layoutId="nav-pill" transition={SPRING_LAYOUT} className="absolute inset-0 rounded-full bg-ink" />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </NavLink>
              );
            })}
          </div>
          <NavLink
            to="/wallet"
            aria-label={`Wallet balance ${wallet.balance === null ? '' : formatPrice(wallet.balance)}`}
            className="ml-1 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-ink px-3 py-1.5 text-sm font-bold text-paper transition hover:bg-coral active:scale-95"
          >
            <Wallet aria-hidden className="h-4 w-4" />
            {wallet.balance === null ? '…' : <AnimatedNumber value={wallet.balance} format={formatPrice} />}
          </NavLink>
          <NavLink to="/profile" className="hidden items-center gap-2 rounded-full px-2 py-1 transition hover:bg-ink/5 lg:flex">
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
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-2 text-sm font-semibold text-ink-soft transition hover:text-coral-deep sm:px-3"
          >
            <LogOut aria-hidden className="h-4 w-4 sm:hidden" />
            <span className="max-sm:sr-only">Log out</span>
          </button>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 md:pb-24">
        <div className="mb-6 empty:hidden">
          <SeatOfferBanner entries={waitlist.entries} onClaim={claim} />
        </div>
        {/* Keyed by path so each page fades in on navigation. */}
        <div key={pathname} className="t-reveal">
          <Suspense fallback={<LoadingRows />}>
            <Outlet />
          </Suspense>
        </div>
      </main>

      {/* Phone navigation: a bottom tab bar keeps every section one thumb-tap away. */}
      <nav aria-label="Main mobile" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
        <div className="mx-auto flex max-w-md">
          {items.map((item) => {
            const active = isActive(item.to, pathname);
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={`relative flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold transition-colors ${active ? 'text-coral-deep' : 'text-ink-soft'}`}
              >
                {active && (
                  <motion.span layoutId="tab-indicator" transition={SPRING_LAYOUT} className="absolute inset-x-5 top-0 h-0.5 rounded-full bg-coral" />
                )}
                <motion.span animate={{ y: active ? -1 : 0, scale: active ? 1.08 : 1 }} transition={SPRING_LAYOUT}>
                  <Icon aria-hidden className="h-5 w-5" strokeWidth={active ? 2.4 : 2} />
                </motion.span>
                {item.label}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
