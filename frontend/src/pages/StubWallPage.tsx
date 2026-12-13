import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { meApi } from '../api/endpoints';
import type { Badge, Stub, StubWall } from '../api/types';
import { EmptyState, ErrorBanner, LoadingGrid } from '../components/States';
import { Award, Bird, Drama, Map as MapIcon, ScanLine, Shapes, Sparkles, Ticket, Users, Wallet, type LucideIcon } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { StatWidget } from '../components/ui/StatWidget';
import { CategoryIcon } from '../components/ui/CategoryIcon';
import { CATEGORY_STYLE, categoryLabel } from '../lib/categories';
import { formatPrice, pluralize } from '../lib/format';

const BADGE_ICONS: Record<string, LucideIcon> = {
  'opening-night': Sparkles,
  regular: Ticket,
  'genre-hopper': Shapes,
  'venue-hopper': MapIcon,
  'bring-the-crew': Users,
  'early-bird': Bird,
  'culture-vulture': Drama,
  'scanned-in': ScanLine,
};

/** The user's collection of stubs from events they went to, with stats and badges. */
export function StubWallPage() {
  const { token } = useAuth();
  const [wall, setWall] = useState<StubWall | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    meApi.stubs(token).then(setWall, (err: Error) => setError(err.message));
  }, [token]);

  if (error) return <ErrorBanner message={error} />;
  if (!wall) return <LoadingGrid />;
  const { stats } = wall;

  return (
    <>
      <PageHeader title="Stub Wall" subtitle="Every show you've been to, kept like the stub in your pocket." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatWidget index={0} id="events" label="Events" value={stats.eventsAttended} icon={<Ticket className="h-5 w-5" />} />
        <StatWidget index={1} id="tickets" label="Tickets" value={stats.ticketsTotal} icon={<Award className="h-5 w-5" />} />
        <StatWidget index={2} id="spent" label="Spent" value={stats.totalSpent} format={formatPrice} icon={<Wallet className="h-5 w-5" />} />
        <StatWidget index={3} id="venues" label="Venues" value={stats.venuesVisited} icon={<MapIcon className="h-5 w-5" />} />
      </div>
      {(stats.favouriteCategory || stats.upcoming > 0) && (
        <p className="mt-4 flex flex-wrap gap-2 text-sm">
          {stats.favouriteCategory && (
            <span className={`rounded-full px-3 py-1 font-semibold ${CATEGORY_STYLE[stats.favouriteCategory].chip}`}>
              <CategoryIcon category={stats.favouriteCategory} className="mr-1 inline h-3.5 w-3.5 align-[-2px]" />
              Your thing: {categoryLabel(stats.favouriteCategory)}
            </span>
          )}
          {stats.upcoming > 0 && (
            <Link to="/bookings" className="rounded-full bg-ink/5 px-3 py-1 font-semibold hover:bg-ink/10">
              {pluralize(stats.upcoming, 'show')} coming up →
            </Link>
          )}
        </p>
      )}

      <section className="mt-10">
        <h2 className="text-xl font-extrabold">Badges</h2>
        <ul aria-label="Badges" className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {wall.badges.map((badge, i) => (
            <BadgeTile key={badge.id} badge={badge} index={i} />
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-extrabold">Your stubs</h2>
        {wall.stubs.length === 0 ? (
          <div className="mt-4">
            <EmptyState title="Your wall is empty">
              {stats.upcoming > 0
                ? `Your ${pluralize(stats.upcoming, 'upcoming show')} will land here after the night.`
                : <Link to="/" className="font-semibold text-coral-deep">Find something to see →</Link>}
            </EmptyState>
          </div>
        ) : (
          <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {wall.stubs.map((stub, i) => (
              <StubCard key={stub.bookingId} stub={stub} index={i} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function BadgeTile({ badge, index }: { badge: Badge; index: number }) {
  const Icon = BADGE_ICONS[badge.id] ?? Award;
  const { current, target } = badge.progress;
  return (
    <li
      data-earned={badge.earned}
      style={{ '--i': index } as React.CSSProperties}
      className={`t-rise rounded-[20px] p-4 transition duration-300 hover:-translate-y-0.5 ${badge.earned ? 'bg-ink text-paper shadow-soft' : 'border-2 border-dashed border-line text-ink-soft'}`}
    >
      <span
        aria-hidden
        className={`flex h-11 w-11 items-center justify-center rounded-full ${badge.earned ? 'bg-coral text-white' : 'bg-paper-deep text-ink-soft/60'}`}
      >
        <Icon className="h-5 w-5" />
      </span>
      <p className={`mt-2 font-bold ${badge.earned ? '' : 'text-ink'}`}>{badge.name}</p>
      <p className="text-xs opacity-80">{badge.description}</p>
      {badge.earned ? (
        <p className="mt-2 text-xs font-bold uppercase tracking-wide text-coral">Earned</p>
      ) : (
        <div className="mt-2 flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-paper-deep">
            <div className="h-full rounded-full bg-plum" style={{ width: `${(current / target) * 100}%` }} />
          </div>
          <span className="text-xs font-semibold">{current}/{target}</span>
        </div>
      )}
    </li>
  );
}

/** Deterministic slight tilt per stub so the wall looks pinned by hand. */
const tilt = (id: number) => ((id * 37) % 7) - 3;

function StubCard({ stub, index }: { stub: Stub; index: number }) {
  const style = CATEGORY_STYLE[stub.event.category];
  const date = new Date(stub.event.startsAt);
  return (
    <li className="t-rise" style={{ '--i': index } as React.CSSProperties}>
      <div className="transition duration-300 hover:-translate-y-1 hover:rotate-0" style={{ transform: `rotate(${tilt(stub.bookingId)}deg)` }}>
      <article className="relative flex overflow-hidden rounded-2xl bg-white shadow-[0_10px_25px_-15px_rgba(27,26,23,0.6)]">
        <div className={`flex w-16 shrink-0 flex-col items-center justify-center text-white ${style.band}`}>
          <span className="text-xs font-bold uppercase">{date.toLocaleDateString(undefined, { month: 'short' })}</span>
          <span className="text-2xl font-extrabold leading-none">{date.toLocaleDateString(undefined, { day: '2-digit' })}</span>
          <span className="text-[10px] font-semibold opacity-80">{date.getFullYear()}</span>
        </div>
        <div className="min-w-0 flex-1 border-l-2 border-dashed border-line p-4">
          <p className="flex items-center gap-1 text-xs font-semibold text-ink-soft">
            <CategoryIcon category={stub.event.category} className="h-3 w-3" /> {categoryLabel(stub.event.category)}
          </p>
          <h3 className="truncate text-lg font-extrabold leading-tight">{stub.event.name}</h3>
          <p className="truncate text-sm text-ink-soft">{stub.event.venue}</p>
          <p className="mt-2 font-mono text-[11px] text-ink-soft">
            {stub.ticketCode} · {pluralize(stub.tickets, 'ticket')}
          </p>
        </div>
        {stub.checkedInAt && (
          <span className="absolute right-3 top-3 rotate-12 rounded-md border-2 border-mint px-1.5 text-[10px] font-extrabold uppercase tracking-widest text-mint">
            Scanned
          </span>
        )}
      </article>
      </div>
    </li>
  );
}
