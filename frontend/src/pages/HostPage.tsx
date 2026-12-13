import { useCallback, useEffect, useState } from 'react';
import { Button } from '../components/ui/Button';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { eventsApi, hostApi } from '../api/endpoints';
import type { EventItem, EventWithStats } from '../api/types';
import { AddSeatsDialog } from '../components/AddSeatsDialog';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EventFormDialog } from '../components/EventFormDialog';
import { EmptyState, ErrorBanner, LoadingRows } from '../components/States';
import { Banknote, CalendarDays, Pencil, Plus, ScanLine, Ticket, Trash2 } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { StatWidget } from '../components/ui/StatWidget';
import { CategoryIcon } from '../components/ui/CategoryIcon';
import { useToast } from '../components/Toast';
import { CATEGORY_STYLE } from '../lib/categories';
import { formatDateTime, formatPrice, pluralize } from '../lib/format';

type Dialog =
  | { kind: 'create' }
  | { kind: 'edit'; event: EventItem }
  | { kind: 'seats'; event: EventItem }
  | { kind: 'delete'; event: EventItem }
  | null;

/** A host's own events, past and upcoming, with sales and quick management. */
export function HostPage() {
  const { token } = useAuth();
  const toast = useToast();
  const [events, setEvents] = useState<EventWithStats[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const close = useCallback(() => setDialog(null), []);

  const load = useCallback(async () => {
    setError(null);
    try {
      setEvents(await hostApi.events(token));
    } catch (err) {
      setError((err as Error).message);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const now = Date.now();
  const totals = (events ?? []).reduce((t, e) => ({ tickets: t.tickets + e.ticketsSold, revenue: t.revenue + e.revenue }), { tickets: 0, revenue: 0 });

  return (
    <>
      <PageHeader
        title="Your events"
        subtitle={
          events && events.length > 0
            ? `${pluralize(events.length, 'event')} · ${pluralize(totals.tickets, 'ticket')} sold · ${formatPrice(totals.revenue)} in sales`
            : undefined
        }
        actions={
          <>
            <Link to="/door" className="btn-ghost active:scale-95">
              <ScanLine aria-hidden className="h-4 w-4" /> Door
            </Link>
            <Button type="button" variant="accent" className="active:scale-95" onClick={() => setDialog({ kind: 'create' })}>
              <Plus aria-hidden className="h-4 w-4" /> New event
            </Button>
          </>
        }
      />

      {events && events.length > 0 && (
        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatWidget index={0} id="host-events" label="Events" value={events.length} icon={<CalendarDays className="h-5 w-5" />} />
          <StatWidget index={1} id="host-tickets" label="Tickets sold" value={totals.tickets} icon={<Ticket className="h-5 w-5" />} />
          <StatWidget index={2} id="host-revenue" label="Sales" value={totals.revenue} format={formatPrice} icon={<Banknote className="h-5 w-5" />} />
        </div>
      )}

      {error && <ErrorBanner message={error} onRetry={load} />}
      {!error && events === null && <LoadingRows />}
      {events?.length === 0 && <EmptyState title="No events yet">Create your first event and it will show up here.</EmptyState>}
      {events && events.length > 0 && (
        <ul aria-label="Your events" className="space-y-3">
          {events.map((event, i) => {
            const past = new Date(event.startsAt).getTime() <= now;
            return (
              <li
                key={event.id}
                style={{ '--i': i } as React.CSSProperties}
                className={`t-rise flex flex-col gap-4 rounded-[20px] bg-white p-5 shadow-soft transition duration-300 hover:-translate-y-0.5 md:flex-row md:items-center ${past ? 'opacity-70' : ''}`}
              >
                <span aria-hidden className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full max-md:hidden ${CATEGORY_STYLE[event.category].chip}`}>
                  <CategoryIcon category={event.category} className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-[11px] font-bold text-ink-soft">{event.code}{past && ' · ENDED'}</p>
                  <p className="truncate text-lg font-bold">{event.name}</p>
                  <p className="text-sm text-ink-soft">{event.venue} · {formatDateTime(event.startsAt)}</p>
                </div>
                <dl className="grid grid-cols-3 gap-4 text-sm md:w-80">
                  <div>
                    <dt className="sr-only">Tickets sold</dt>
                    <dd className="font-bold">{event.ticketsSold} sold</dd>
                    <dd className="text-xs text-ink-soft">{event.seatsAvailable} left</dd>
                  </div>
                  <div>
                    <dt className="sr-only">Revenue</dt>
                    <dd className="font-bold">{formatPrice(event.revenue)}</dd>
                    <dd className="text-xs text-ink-soft">revenue</dd>
                  </div>
                  <div>
                    <dt className="sr-only">Checked in</dt>
                    <dd className="font-bold">{event.ticketsCheckedIn}</dd>
                    <dd className="text-xs text-ink-soft">checked in</dd>
                  </div>
                </dl>
                {!past && (
                  <div className="flex flex-wrap gap-1.5">
                    <button type="button" className="btn-ghost !px-3 !py-1.5 text-xs active:scale-95" onClick={() => setDialog({ kind: 'edit', event })}><Pencil aria-hidden className="h-3 w-3" />Edit</button>
                    <button type="button" className="btn-ghost !px-3 !py-1.5 text-xs active:scale-95" onClick={() => setDialog({ kind: 'seats', event })}><Plus aria-hidden className="h-3 w-3" />Add seats</button>
                    <button type="button" className="btn-ghost !px-3 !py-1.5 text-xs text-coral-deep active:scale-95" onClick={() => setDialog({ kind: 'delete', event })}><Trash2 aria-hidden className="h-3 w-3" />Delete</button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {(dialog?.kind === 'create' || dialog?.kind === 'edit') && (
        <EventFormDialog
          event={dialog.kind === 'edit' ? dialog.event : undefined}
          onClose={close}
          onSubmit={async ({ seatsAvailable, ...details }) => {
            if (dialog.kind === 'edit') await eventsApi.update(token, dialog.event.id, details);
            else await eventsApi.create(token, { ...details, seatsAvailable });
            toast(dialog.kind === 'edit' ? 'Event updated' : 'Event created');
            await load();
          }}
        />
      )}
      {dialog?.kind === 'seats' && (
        <AddSeatsDialog
          event={dialog.event}
          onClose={close}
          onSubmit={async (seats) => {
            await eventsApi.addSeats(token, dialog.event.id, seats);
            toast(`Added ${pluralize(seats, 'seat')}`);
            await load();
          }}
        />
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title="Delete event?"
          message={`"${dialog.event.name}" will be removed and every ticket holder refunded to their wallet.`}
          confirmLabel="Delete event"
          onClose={close}
          onConfirm={async () => {
            await eventsApi.remove(token, dialog.event.id);
            toast('Event deleted and ticket holders refunded');
            await load();
          }}
        />
      )}
    </>
  );
}
