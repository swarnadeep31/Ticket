import type { EventItem, WaitlistEntry } from '../api/types';
import { bookingBlockReason, hasStarted } from '../lib/eventStatus';
import { CATEGORY_STYLE, categoryLabel } from '../lib/categories';
import { Clock, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { CategoryIcon } from './ui/CategoryIcon';
import { Button } from './ui/Button';
import { trackSpotlight } from './ui/Spotlight';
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
  /** Position in a list, used to stagger the entrance. */
  index?: number;
}

/** An event rendered as a tear-off ticket: details on the left, stub with price and Book on the right. */
export function EventCard({ event, now, onBook, admin, waitlist, index = 0 }: EventCardProps) {
  const blockReason = bookingBlockReason(event, now);
  const started = hasStarted(event, now);
  const style = CATEGORY_STYLE[event.category];
  const { day, month, weekday } = dateParts(event.startsAt);
  const lowStock = !blockReason && event.seatsAvailable <= 10;

  return (
    <article
      onPointerMove={trackSpotlight}
      className="spotlight t-rise group relative flex flex-col overflow-hidden rounded-[20px] bg-white shadow-soft transition-[translate,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_0_0_1px_rgba(217,207,188,0.6),0_22px_45px_-20px_rgba(27,26,23,0.35)] sm:flex-row"
      style={{ '--i': index } as React.CSSProperties}
    >
      <div className="flex flex-1 gap-4 p-5">
        <div className="flex w-14 shrink-0 flex-col items-center rounded-2xl bg-paper py-2 text-center">
          <span className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">{month}</span>
          <span className="text-2xl font-extrabold leading-none">{day}</span>
          <span className="mt-0.5 text-[11px] text-ink-soft">{weekday}</span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${style.chip}`}>
              <CategoryIcon category={event.category} className="h-3 w-3" />
              {categoryLabel(event.category)}
            </span>
            <span className="font-mono text-[11px] font-bold tracking-wide text-ink-soft">{event.code}</span>
          </div>
          <h3 className="truncate text-lg font-bold leading-tight">{event.name}</h3>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-soft">
            <MapPin aria-hidden className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{event.venue}</span>
            <Clock aria-hidden className="ml-1 h-3.5 w-3.5 shrink-0" />
            <span className="shrink-0">{formatTime(event.startsAt)}</span>
          </p>
          <p className={`mt-3 text-xs font-semibold ${blockReason ? 'text-ink-soft' : lowStock ? 'text-coral-deep' : 'text-mint'}`}>
            {event.seatsAvailable > 0 ? `${pluralize(event.seatsAvailable, 'seat')} left` : 'No seats left'}
          </p>

          {admin && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(
                [
                  ['Edit', Pencil, admin.onEdit],
                  ['Add seats', Plus, admin.onAddSeats],
                  ['Delete', Trash2, admin.onDelete],
                ] as const
              ).map(([label, Icon, handler]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => handler(event)}
                  className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition active:scale-95 ${
                    label === 'Delete'
                      ? 'border-coral/30 text-coral-deep hover:bg-coral/10'
                      : 'border-ink/15 hover:border-ink/40'
                  }`}
                >
                  <Icon aria-hidden className="h-3 w-3" />
                  {label}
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
        <Button className="shrink-0 whitespace-nowrap" disabled={blockReason !== null} onClick={() => onBook(event)}>
          {blockReason ?? 'Book tickets'}
        </Button>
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
