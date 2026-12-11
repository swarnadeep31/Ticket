import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { eventsApi, hostApi } from '../api/endpoints';
import type { EventItem, EventWithStats } from '../api/types';
import { AddSeatsDialog } from '../components/AddSeatsDialog';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EventFormDialog } from '../components/EventFormDialog';
import { EmptyState, ErrorBanner, LoadingGrid } from '../components/States';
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
      <section className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Your events</h1>
          {events && events.length > 0 && (
            <p className="mt-2 text-ink-soft">
              {`${pluralize(events.length, 'event')} · ${pluralize(totals.tickets, 'ticket')} sold · ${formatPrice(totals.revenue)} in sales`}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <Link to="/door" className="btn-ghost">📷 Door</Link>
          <button type="button" className="btn-accent" onClick={() => setDialog({ kind: 'create' })}>
            <span aria-hidden>+</span> New event
          </button>
        </div>
      </section>

      {error && <ErrorBanner message={error} onRetry={load} />}
      {!error && events === null && <LoadingGrid />}
      {events?.length === 0 && <EmptyState title="No events yet">Create your first event and it will show up here.</EmptyState>}
      {events && events.length > 0 && (
        <ul className="space-y-3">
          {events.map((event) => {
            const past = new Date(event.startsAt).getTime() <= now;
            return (
              <li key={event.id} className={`flex flex-col gap-4 rounded-3xl bg-white p-5 shadow-[0_1px_0_#d9cfbc] md:flex-row md:items-center ${past ? 'opacity-70' : ''}`}>
                <span aria-hidden className={`h-12 w-1.5 shrink-0 rounded-full max-md:hidden ${CATEGORY_STYLE[event.category].band}`} />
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
                    <button type="button" className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => setDialog({ kind: 'edit', event })}>Edit</button>
                    <button type="button" className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => setDialog({ kind: 'seats', event })}>Add seats</button>
                    <button type="button" className="btn-ghost !px-3 !py-1.5 text-xs text-coral-deep" onClick={() => setDialog({ kind: 'delete', event })}>Delete</button>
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
