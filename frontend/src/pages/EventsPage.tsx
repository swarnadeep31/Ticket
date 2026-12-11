import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { eventsApi } from '../api/endpoints';
import type { EventFilters as Filters, EventItem } from '../api/types';
import { EventCard } from '../components/EventCard';
import { EventFilters } from '../components/EventFilters';
import { BookingDialog } from '../components/BookingDialog';
import { EventFormDialog } from '../components/EventFormDialog';
import { AddSeatsDialog } from '../components/AddSeatsDialog';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { WaitlistDialog } from '../components/WaitlistDialog';
import { useWaitlist } from '../waitlist/WaitlistContext';
import { EmptyState, ErrorBanner, LoadingGrid } from '../components/States';
import { useToast } from '../components/Toast';
import { useDebounced } from '../hooks/useDebounced';
import { useNow } from '../hooks/useNow';
import { pluralize } from '../lib/format';

/** Which dialog is open, and for which event. */
type DialogState =
  | { kind: 'book'; event: EventItem }
  | { kind: 'create' }
  | { kind: 'edit'; event: EventItem }
  | { kind: 'delete'; event: EventItem }
  | { kind: 'seats'; event: EventItem }
  | { kind: 'waitlist'; event: EventItem }
  | null;

/** Dashboard of upcoming events with search, booking and (for admins) management. */
export function EventsPage() {
  const { token, user, isAdmin } = useAuth();
  const toast = useToast();
  const now = useNow();
  const [filters, setFilters] = useState<Filters>({});
  const debouncedFilters = useDebounced(filters, 300);
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<DialogState>(null);
  const waitlist = useWaitlist();

  const load = useCallback(async () => {
    setError(null);
    try {
      setEvents(await eventsApi.search(token, debouncedFilters));
    } catch (err) {
      setError((err as Error).message);
    }
  }, [token, debouncedFilters]);

  useEffect(() => {
    load();
  }, [load]);

  const close = useCallback(() => setDialog(null), []);
  const replaceEvent = (updated: EventItem) =>
    setEvents((list) => list?.map((e) => (e.id === updated.id ? updated : e)) ?? null);

  const runWaitlistAction = async (action: () => Promise<unknown>, success: string) => {
    try {
      await action();
      toast(success);
      await load();
    } catch (err) {
      toast((err as Error).message, 'error');
    }
  };

  const waitlistControls = (event: EventItem) => ({
    entry: waitlist.entries.find((e) => e.eventId === event.id),
    onJoin: (e: EventItem) => setDialog({ kind: 'waitlist', event: e }),
    onLeave: (e: EventItem) => runWaitlistAction(() => waitlist.leave(e.id), `Left the line for ${e.name}`),
    onClaim: (entry: { id: number; tickets: number }) =>
      runWaitlistAction(() => waitlist.claim(entry.id), `Claimed ${pluralize(entry.tickets, 'seat')} for ${event.name} 🎉`),
  });

  const adminActions = isAdmin
    ? {
        onEdit: (event: EventItem) => setDialog({ kind: 'edit', event }),
        onDelete: (event: EventItem) => setDialog({ kind: 'delete', event }),
        onAddSeats: (event: EventItem) => setDialog({ kind: 'seats', event }),
      }
    : undefined;

  return (
    <>
      <section className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-coral-deep">Hey {user?.name?.split(' ')[0]} 👋</p>
          <h1 className="mt-1 text-4xl font-extrabold tracking-tight sm:text-5xl">What's on</h1>
          <p className="mt-2 text-ink-soft">
            {events ? `${pluralize(events.length, 'upcoming event')} waiting for you.` : 'Finding upcoming events…'}
          </p>
        </div>
        {isAdmin && (
          <button type="button" className="btn-accent self-start sm:self-auto" onClick={() => setDialog({ kind: 'create' })}>
            <span aria-hidden className="text-lg leading-none">+</span> New event
          </button>
        )}
      </section>

      <EventFilters value={filters} onChange={setFilters} />

      <div className="mt-8">
        {error && <ErrorBanner message={error} onRetry={load} />}
        {!error && events === null && <LoadingGrid />}
        {!error && events?.length === 0 && (
          <EmptyState title="No events match">Try loosening your filters, or check back soon.</EmptyState>
        )}
        {events && events.length > 0 && (
          <div className="grid gap-5 xl:grid-cols-2">
            {events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                now={now}
                onBook={(e) => setDialog({ kind: 'book', event: e })}
                admin={adminActions}
                waitlist={waitlistControls(event)}
              />
            ))}
          </div>
        )}
      </div>

      {dialog?.kind === 'book' && (
        <BookingDialog
          event={dialog.event}
          onClose={close}
          onNeedMoreSeats={
            waitlist.entries.some((e) => e.eventId === dialog.event.id)
              ? undefined
              : () => setDialog({ kind: 'waitlist', event: dialog.event })
          }
          onConfirm={async (tickets) => {
            const booking = await eventsApi.book(token, dialog.event.id, tickets);
            replaceEvent({ ...dialog.event, seatsAvailable: dialog.event.seatsAvailable - booking.tickets });
            toast(`Booked ${pluralize(booking.tickets, 'ticket')} for ${dialog.event.name} 🎉`);
            close();
          }}
        />
      )}
      {dialog?.kind === 'waitlist' && (
        <WaitlistDialog
          event={dialog.event}
          onClose={close}
          onConfirm={async (tickets) => {
            const entry = await waitlist.join(dialog.event.id, tickets);
            toast(`You're #${entry.position} in line for ${dialog.event.name}`);
            close();
          }}
        />
      )}
      {(dialog?.kind === 'create' || dialog?.kind === 'edit') && (
        <EventFormDialog
          event={dialog.kind === 'edit' ? dialog.event : undefined}
          onClose={close}
          onSubmit={async ({ seatsAvailable, ...details }) => {
            if (dialog.kind === 'edit') {
              await eventsApi.update(token, dialog.event.id, details);
              toast('Event updated');
            } else {
              await eventsApi.create(token, { ...details, seatsAvailable });
              toast('Event created');
            }
            await load();
          }}
        />
      )}
      {dialog?.kind === 'seats' && (
        <AddSeatsDialog
          event={dialog.event}
          onClose={close}
          onSubmit={async (seats) => {
            replaceEvent(await eventsApi.addSeats(token, dialog.event.id, seats));
            toast(`Added ${pluralize(seats, 'seat')}`);
          }}
        />
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title="Delete event?"
          message={`"${dialog.event.name}" and all of its bookings will be permanently removed.`}
          confirmLabel="Delete event"
          onClose={close}
          onConfirm={async () => {
            await eventsApi.remove(token, dialog.event.id);
            setEvents((list) => list?.filter((e) => e.id !== dialog.event.id) ?? null);
            toast('Event deleted');
          }}
        />
      )}
    </>
  );
}
