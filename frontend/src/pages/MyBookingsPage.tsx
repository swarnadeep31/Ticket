import { useCallback, useEffect, useState } from 'react';
import { Button } from '../components/ui/Button';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { bookingsApi } from '../api/endpoints';
import type { Booking } from '../api/types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { TicketDialog } from '../components/TicketDialog';
import { useWaitlist } from '../waitlist/WaitlistContext';
import { useWallet } from '../wallet/WalletContext';
import type { WaitlistEntry } from '../api/types';
import { EmptyState, ErrorBanner, LoadingRows } from '../components/States';
import { PageHeader } from '../components/ui/PageHeader';
import { trackSpotlight } from '../components/ui/Spotlight';
import { CategoryIcon } from '../components/ui/CategoryIcon';
import { Hourglass, Repeat, ScanLine } from 'lucide-react';
import { useToast } from '../components/Toast';
import { CATEGORY_STYLE } from '../lib/categories';
import { formatDateTime, formatPrice, pluralize } from '../lib/format';

/** The signed-in user's bookings, newest first, with cancellation where allowed. */
export function MyBookingsPage() {
  const { token } = useAuth();
  const toast = useToast();
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toCancel, setToCancel] = useState<Booking | null>(null);
  const [ticket, setTicket] = useState<Booking | null>(null);
  const waitlist = useWaitlist();
  const wallet = useWallet();

  const load = useCallback(async () => {
    setError(null);
    try {
      setBookings(await bookingsApi.mine(token));
    } catch (err) {
      setError((err as Error).message);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const cancel = async (booking: Booking) => {
    const updated = await bookingsApi.cancel(token, booking.id);
    setBookings((list) => list?.map((b) => (b.id === updated.id ? updated : b)) ?? null);
    wallet.refresh();
    toast(`Booking cancelled. ${formatPrice(updated.totalPrice)} refunded to your wallet.`);
  };

  return (
    <>
      <PageHeader title="My bookings" subtitle="Your tickets, ready for the door." />

      {waitlist.entries.length > 0 && (
        <section className="mt-8" aria-label="Seat Relay">
          <h2 className="label">In line · Seat Relay</h2>
          <div className="space-y-3">
            {waitlist.entries.map((entry) => (
              <WaitlistRow
                key={entry.id}
                entry={entry}
                onLeave={() => waitlist.leave(entry.eventId).then(() => toast('Left the line'), (e: Error) => toast(e.message, 'error'))}
                onClaim={() =>
                  waitlist.claim(entry.id).then(
                    () => {
                      toast('Seats claimed. Enjoy the show!');
                      load();
                      wallet.refresh();
                    },
                    (e: Error) => toast(e.message, 'error'),
                  )
                }
              />
            ))}
          </div>
        </section>
      )}

      <div className="mt-8">
        {error && <ErrorBanner message={error} onRetry={load} />}
        {!error && bookings === null && <LoadingRows />}
        {bookings?.length === 0 && (
          <EmptyState title="No bookings yet">
            <Link to="/" className="font-semibold text-coral-deep underline-offset-4 hover:underline">
              Browse upcoming events
            </Link>
          </EmptyState>
        )}
        {bookings && bookings.length > 0 && (
          <div className="space-y-4">
            {bookings.map((booking, i) => (
              <BookingRow
                key={booking.id}
                index={i}
                booking={booking}
                onCancel={() => setToCancel(booking)}
                onShowTicket={() => setTicket(booking)}
              />
            ))}
          </div>
        )}
      </div>

      {ticket && <TicketDialog booking={ticket} onClose={() => setTicket(null)} />}
      {toCancel && (
        <ConfirmDialog
          title="Cancel this booking?"
          message={`Your ${pluralize(toCancel.tickets, 'ticket')} for ${toCancel.event.name} will be released. This can't be undone.`}
          confirmLabel="Yes, cancel"
          cancelLabel="Keep booking"
          onConfirm={() => cancel(toCancel)}
          onClose={() => setToCancel(null)}
        />
      )}
    </>
  );
}

function WaitlistRow({ entry, onLeave, onClaim }: { entry: WaitlistEntry; onLeave: () => void; onClaim: () => void }) {
  const offered = entry.status === 'offered';
  return (
    <article className={`t-rise flex flex-col gap-3 rounded-[20px] p-4 sm:flex-row sm:items-center ${offered ? 'bg-ink text-paper shadow-soft' : 'border-2 border-dashed border-line'}`}>
      <span aria-hidden className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${offered ? 'bg-coral/20 text-coral' : 'bg-paper-deep text-ink-soft'}`}>
        {offered ? <Repeat className="h-5 w-5" /> : <Hourglass className="h-5 w-5" />}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="font-bold">{entry.event.name}</h3>
        <p className={`text-sm ${offered ? 'text-paper/75' : 'text-ink-soft'}`}>
          {offered ? `${pluralize(entry.tickets, 'seat')} held for you` : `#${entry.position} in line for ${pluralize(entry.tickets, 'seat')}`} ·{' '}
          {formatDateTime(entry.event.startsAt)}
        </p>
      </div>
      {offered ? (
        <Button type="button" variant="accent" onClick={onClaim}>Claim seats</Button>
      ) : (
        <button type="button" className="btn-ghost" onClick={onLeave}>Leave line</button>
      )}
    </article>
  );
}

function BookingRow({
  booking,
  onCancel,
  onShowTicket,
  index,
}: {
  booking: Booking;
  onCancel: () => void;
  onShowTicket: () => void;
  index: number;
}) {
  const cancelled = booking.status === 'cancelled';
  const style = CATEGORY_STYLE[booking.event.category];

  return (
    <article
      onPointerMove={trackSpotlight}
      className={`spotlight t-rise flex flex-col gap-4 rounded-[20px] bg-white p-5 shadow-soft transition duration-300 hover:-translate-y-0.5 sm:flex-row sm:items-center ${cancelled ? 'opacity-70' : ''}`}
      style={{ '--i': index } as React.CSSProperties}
    >
      <span aria-hidden className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${style.chip}`}>
        <CategoryIcon category={booking.event.category} className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className={`text-lg font-bold ${cancelled ? 'line-through decoration-2' : ''}`}>{booking.event.name}</h2>
          <span
            data-status={booking.status}
            className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide ${
              cancelled ? 'bg-ink/10 text-ink-soft' : 'bg-mint/15 text-mint'
            }`}
          >
            {cancelled ? 'Cancelled' : 'Confirmed'}
          </span>
        </div>
        <p className="mt-1 text-sm text-ink-soft">
          {booking.event.venue} · {formatDateTime(booking.event.startsAt)}
        </p>
        <p className="mt-1 font-mono text-xs text-ink-soft">
          {booking.ticketCode} · booked {new Date(booking.bookedAt).toLocaleDateString()}
          {booking.checkedInAt && (
            <span className="ml-2 inline-flex items-center gap-1 font-sans font-bold text-mint">
              <ScanLine aria-hidden className="h-3 w-3" /> Admitted
            </span>
          )}
        </p>
      </div>
      <div className="flex items-center justify-between gap-4 border-t border-dashed border-line pt-4 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
        <div className="sm:text-right">
          <p className="text-sm text-ink-soft">{pluralize(booking.tickets, 'ticket')}</p>
          <p className="text-xl font-extrabold">{formatPrice(booking.totalPrice)}</p>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          {!cancelled && (
            <Button type="button" variant="primary" onClick={onShowTicket}>
              View ticket
            </Button>
          )}
          {booking.cancellable ? (
            <button type="button" className="btn-ghost text-coral-deep" onClick={onCancel}>
              Cancel booking
            </button>
          ) : (
            !cancelled && !booking.checkedInAt && <span className="self-center text-xs font-semibold text-ink-soft">Event started</span>
          )}
        </div>
      </div>
    </article>
  );
}
