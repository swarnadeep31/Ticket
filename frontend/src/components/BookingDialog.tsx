import { useState, type FormEvent } from 'react';
import { Button } from './ui/Button';
import { Minus, Plus, Wallet } from 'lucide-react';
import type { Booking, EventItem } from '../api/types';
import { formatDateTime, formatPrice, pluralize } from '../lib/format';
import { play } from '../lib/sounds';
import { Modal } from './Modal';
import { SlideToPay } from './ui/SlideToPay';
import { SuccessCheck } from './ui/SuccessCheck';

interface BookingDialogProps {
  event: EventItem;
  /** Books and pays; may resolve with the booking to show its ticket code. */
  onConfirm: (tickets: number) => Promise<Booking | void>;
  onClose: () => void;
  /** Offered on the success screen. */
  onViewTickets?: () => void;
  /** Offered when the party may be bigger than the seats left (Seat Relay). */
  onNeedMoreSeats?: () => void;
  /** Bookings are paid from the wallet; when known, totals above it are blocked. */
  walletBalance?: number | null;
  onAddMoney?: () => void;
}

/** Lets the user choose how many tickets to book, within 1..seatsAvailable. */
export function BookingDialog({ event, onConfirm, onClose, onViewTickets, onNeedMoreSeats, walletBalance, onAddMoney }: BookingDialogProps) {
  const max = event.seatsAvailable;
  const [raw, setRaw] = useState('1');
  const [serverError, setServerError] = useState<string | null>(null);
  const [booked, setBooked] = useState<{ tickets: number; booking: Booking | null } | null>(null);

  const count = Number(raw);
  const valid = raw.trim() !== '' && Number.isInteger(count) && count >= 1 && count <= max;
  const total = valid ? count * event.ticketPrice : 0;
  const canAfford = walletBalance == null || total <= walletBalance + 1e-9;
  const step = (delta: number) => setRaw(String(Math.min(max, Math.max(1, (valid ? count : 1) + delta))));

  /** Pays; rethrows on failure so the slider springs back. */
  const pay = async () => {
    if (!valid || !canAfford) return;
    setServerError(null);
    try {
      const booking = await onConfirm(count);
      play('paid');
      setBooked({ tickets: count, booking: booking ?? null });
    } catch (err) {
      setServerError((err as Error).message);
      play('buzz');
      throw err;
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    pay().catch(() => {});
  };

  if (booked) {
    return (
      <Modal title="You're going!" onClose={onClose}>
        <div className="flex flex-col items-center py-2 text-center">
          <SuccessCheck size={72} className="text-mint" />
          <p className="mt-4 text-lg font-bold">
            {pluralize(booked.tickets, 'ticket')} for {event.name}
          </p>
          <p className="text-sm text-ink-soft">{formatDateTime(event.startsAt)}</p>
          {booked.booking && (
            <p className="mt-3 rounded-full bg-white px-4 py-1.5 font-mono text-sm font-bold tracking-widest shadow-soft">
              {booked.booking.ticketCode}
            </p>
          )}
          <div className="mt-6 flex w-full flex-col gap-2 sm:flex-row">
            {onViewTickets && (
              <Button type="button" variant="ghost" className="flex-1" onClick={onViewTickets}>
                View my tickets
              </Button>
            )}
            <Button type="button" variant="primary" className="flex-1" onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title={event.name} subtitle={`${event.venue} · ${formatDateTime(event.startsAt)}`} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <label htmlFor="ticket-count" className="label">
          Number of tickets
        </label>
        <div className="flex items-center gap-3">
          <button type="button" aria-label="Remove a ticket" className="btn-ghost h-12 w-12 !p-0 active:scale-90" onClick={() => step(-1)} disabled={!valid || count <= 1}>
            <Minus aria-hidden className="h-5 w-5" />
          </button>
          <input
            id="ticket-count"
            type="number"
            inputMode="numeric"
            min={1}
            max={max}
            step={1}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            aria-invalid={!valid}
            aria-describedby="ticket-help"
            className="field h-12 w-24 text-center text-lg font-bold"
          />
          <button type="button" aria-label="Add a ticket" className="btn-ghost h-12 w-12 !p-0 active:scale-90" onClick={() => step(1)} disabled={valid && count >= max}>
            <Plus aria-hidden className="h-5 w-5" />
          </button>
          <span id="ticket-help" className="text-sm text-ink-soft">
            {max} available
          </span>
        </div>

        {onNeedMoreSeats && (
          <button type="button" onClick={onNeedMoreSeats} className="mt-2 text-xs font-semibold text-plum underline-offset-2 hover:underline">
            Need more than {max}? Join the waitlist
          </button>
        )}

        {!valid && (
          <p role="alert" className="mt-3 text-sm font-medium text-coral-deep">
            Choose between 1 and {max} tickets.
          </p>
        )}
        {valid && !canAfford && (
          <div role="alert" className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-coral/10 px-3 py-2 text-sm text-coral-deep">
            <span>Not enough in your wallet for {count} tickets.</span>
            {onAddMoney && (
              <button type="button" className="font-bold underline" onClick={onAddMoney}>
                Add money
              </button>
            )}
          </div>
        )}
        {valid && canAfford && serverError && (
          <p role="alert" className="mt-3 rounded-xl bg-coral/10 px-3 py-2 text-sm text-coral-deep">
            {serverError}
          </p>
        )}

        <div className="mt-6 flex items-end justify-between rounded-[20px] bg-white p-4 shadow-soft">
          <div className="text-sm text-ink-soft">
            {valid ? count : '–'} × {formatPrice(event.ticketPrice)}
          </div>
          <div className="text-right">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-ink-soft">Total</span>
            {/* Re-keyed on change so the new total cross-fades in (Transitions.dev number change). */}
            <span key={total} data-testid="booking-total" className="t-reveal block text-2xl font-extrabold tabular-nums">
              {formatPrice(total)}
            </span>
          </div>
        </div>

        <div className="mt-5">
          <SlideToPay
            label={`Slide to pay ${formatPrice(total)}`}
            ariaLabel="Confirm booking"
            disabled={!valid || !canAfford}
            onConfirm={pay}
          />
        </div>
        {walletBalance != null && (
          <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-ink-soft">
            <Wallet aria-hidden className="h-3.5 w-3.5" />
            Paid from your wallet · balance {formatPrice(walletBalance)}
          </p>
        )}
      </form>
    </Modal>
  );
}
