import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { eventsApi } from '../api/endpoints';
import type { EventItem } from '../api/types';
import { CATEGORY_STYLE } from '../lib/categories';
import { CategoryIcon } from './ui/CategoryIcon';
import { trackSpotlight } from './ui/Spotlight';
import { dateParts, formatPrice } from '../lib/format';

/** A horizontal row of upcoming events matching the user's liked categories. */
export function PickedForYou({ onSelect }: { onSelect: (event: EventItem) => void }) {
  const { token, user } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const hasLikes = (user?.preferences?.likes.length ?? 0) > 0;

  useEffect(() => {
    eventsApi.forYou(token).then(setEvents, () => setEvents([]));
  }, [token, user?.preferences]);

  if (events.length === 0) return null;

  return (
    <section aria-label="Picked for you" className="mb-8">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="text-xl font-extrabold">Picked for you</h2>
        <Link to="/profile" className="text-sm font-semibold text-ink-soft underline-offset-4 hover:underline">
          {hasLikes ? 'Edit preferences' : 'Tell us what you like'}
        </Link>
      </div>
      <ul className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
        {events.slice(0, 8).map((event, i) => {
          const { day, month } = dateParts(event.startsAt);
          const style = CATEGORY_STYLE[event.category];
          return (
            <li key={event.id} className="t-rise w-56 shrink-0" style={{ '--i': i } as React.CSSProperties}>
              <button
                type="button"
                onClick={() => onSelect(event)}
                onPointerMove={trackSpotlight}
                className="spotlight flex h-full w-full flex-col rounded-[20px] bg-white p-4 text-left shadow-soft transition duration-300 hover:-translate-y-1 active:scale-[0.98]"
              >
                <span className={`mb-3 flex h-8 w-8 items-center justify-center rounded-full ${style.chip}`}>
                  <CategoryIcon category={event.category} className="h-4 w-4" />
                </span>
                <span className="text-xs font-semibold text-ink-soft">
                  {month} {day}
                </span>
                <span className="mt-1 line-clamp-2 font-bold leading-tight">{event.name}</span>
                <span className="mt-auto pt-3 text-sm text-ink-soft">{formatPrice(event.ticketPrice)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
