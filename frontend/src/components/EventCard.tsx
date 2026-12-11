import type { EventItem, WaitlistEntry } from '../api/types';
import { bookingBlockReason, hasStarted } from '../lib/eventStatus';
import { CATEGORY_STYLE, categoryLabel } from '../lib/categories';
import { dateParts, formatPrice, formatTime, pluralize } from '../lib/format';

interface AdminActions {
  onEdit: (event: EventItem) => void;
  onDelete: (event: EventItem) => void;
  onAddSeats: (event: EventItem) => void;
}

export interface WaitlistControls {
  /** The user's current place in this event's line, if any. */
  entry?: WaitlistEntry;
  onJoin: (event: EventItem) => void;
  onLeave: (event: EventItem) => void;
  onClaim: (entry: WaitlistEntry) => void;
}

interface EventCardProps {
  event: EventItem;
  now: Date;
  onBook: (event: EventItem) => void;
  /** Present only for admins. */
  admin?: AdminActions;
  /** Seat Relay actions; omitted where the waitlist isn't available. */
  waitlist?: WaitlistControls;
}

/** An event rendered as a tear-off ticket: details on the left, stub with price and Book on the right. */
export function EventCard({ event, now, onBook, admin, waitlist }: EventCardProps) {
  const blockReason = bookingBlockReason(event, now);
  const started = hasStarted(event, now);
  const style = CATEGORY_STYLE[event.category];
  const { day, month, weekday } = dateParts(event.startsAt);
  const lowStock = !blockReason && event.seatsAvailable <= 10;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-3xl bg-white shadow-[0_1px_0_#d9cfbc,0_12px_30px_-18px_rgba(27,26,23,0.45)] transition hover:-translate-y-0.5 sm:flex-row">
      <div className={`h-1.5 w-full sm:h-auto sm:w-1.5 ${style.band}`} aria-hidden />

      <div className="flex flex-1 gap-4 p-5">
        <div className="flex w-14 shrink-0 flex-col items-center rounded-2xl bg-paper py-2 text-center">
          <span className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">{month}</span>
          <span className="text-2xl font-extrabold leading-none">{day}</span>
          <span className="mt-0.5 text-[11px] text-ink-soft">{weekday}</span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${style.chip}`}>
              <span aria-hidden>{style.glyph} </span>
              {categoryLabel(event.category)}
            </span>
            <span className="font-mono text-[11px] font-bold tracking-wide text-ink-soft">{event.code}</span>
          </div>
          <h3 className="truncate text-lg font-bold leading-tight">{event.name}</h3>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-soft">
            <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" fill="currentColor" aria-hidden>
              <path d="M10 2a6 6 0 0 0-6 6c0 4.5 6 10 6 10s6-5.5 6-10a6 6 0 0 0-6-6zm0 8a2 2 0 1 1 0-4 2 2 0 0 1 0 4z" />
            </svg>
            <span className="truncate">{event.venue}</span>
            <span aria-hidden>·</span>
            <span className="shrink-0">{formatTime(event.startsAt)}</span>
          </p>
          <p className={`mt-3 text-xs font-semibold ${blockReason ? 'text-ink-soft' : lowStock ? 'text-coral-deep' : 'text-mint'}`}>
            {event.seatsAvailable > 0 ? `${pluralize(event.seatsAvailable, 'seat')} left` : 'No seats left'}
          </p>

          {admin && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {[
                ['Edit', admin.onEdit],
                ['Add seats', admin.onAddSeats],
                ['Delete', admin.onDelete],
              ].map(([label, handler]) => (
                <button
                  key={label as string}
                  type="button"
                  onClick={() => (handler as AdminActions['onEdit'])(event)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                    label === 'Delete'
                      ? 'border-coral/30 text-coral-deep hover:bg-coral/10'
                      : 'border-ink/15 hover:border-ink/40'
                  }`}
                >
                  {label as string}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Stub: dashed tear line with notches, then price and action. */}
      <div className="relative flex items-center justify-between gap-3 border-t-2 border-dashed border-line px-5 py-4 sm:w-40 sm:flex-col sm:items-stretch sm:justify-center sm:border-l-2 sm:border-t-0">
        <span aria-hidden className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-paper sm:-left-3 sm:-top-3" />
        <span aria-hidden className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-paper sm:-bottom-3 sm:-left-3 sm:right-auto sm:top-auto" />
        <div className="sm:text-center">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-ink-soft">Per ticket</span>
          <span className="text-xl font-extrabold">{formatPrice(event.ticketPrice)}</span>
        </div>
        <button
          type="button"
          className="btn-primary shrink-0 whitespace-nowrap"
          disabled={blockReason !== null}
          onClick={() => onBook(event)}
        >
          {blockReason ?? 'Book tickets'}
        </button>
        {waitlist && !started && <WaitlistControl event={event} controls={waitlist} />}
      </div>
    </article>
  );
}

/** Join / leave / claim controls for the Seat Relay line, shown under the Book button. */
function WaitlistControl({ event, controls }: { event: EventItem; controls: WaitlistControls }) {
  const { entry, onJoin, onLeave, onClaim } = controls;

  if (entry?.status === 'offered') {
    return (
      <button type="button" className="btn-accent shrink-0 whitespace-nowrap !px-3 text-xs sm:mt-2" onClick={() => onClaim(entry)}>
        Claim {entry.tickets} held seat{entry.tickets === 1 ? '' : 's'}
      </button>
    );
  }
  if (entry?.status === 'waiting') {
    return (
      <div className="text-xs sm:mt-2 sm:text-center">
        <span className="block font-bold text-plum">#{entry.position} in line</span>
        <button type="button" className="font-semibold text-ink-soft underline-offset-2 hover:underline" onClick={() => onLeave(event)}>
          Leave line
        </button>
      </div>
    );
  }
  if (event.seatsAvailable === 0) {
    return (
      <button type="button" className="btn-ghost shrink-0 whitespace-nowrap !px-3 !py-2 text-xs sm:mt-2" onClick={() => onJoin(event)}>
        Join waitlist
      </button>
    );
  }
  return null;
}
