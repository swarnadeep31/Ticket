import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import type { Booking } from '../api/types';
import { CATEGORY_STYLE, categoryLabel } from '../lib/categories';
import { buildIcs, downloadIcs } from '../lib/calendar';
import { formatDateTime, formatPrice, pluralize } from '../lib/format';
import { Modal } from './Modal';
import { TiltCard } from './ui/TiltCard';
import { CategoryIcon } from './ui/CategoryIcon';
import { CalendarPlus } from 'lucide-react';

/** The digital ticket: QR code and human-readable code to show at the door. */
export function TicketDialog({ booking, onClose }: { booking: Booking; onClose: () => void }) {
  const [qrSrc, setQrSrc] = useState<string | null>(null);
  const style = CATEGORY_STYLE[booking.event.category];
  const cancelled = booking.status === 'cancelled';

  useEffect(() => {
    let active = true;
    QRCode.toString(booking.ticketCode, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#1b1a17', light: '#ffffff' } })
      .then((svg) => active && setQrSrc(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`))
      .catch(() => active && setQrSrc(null));
    return () => {
      active = false;
    };
  }, [booking.ticketCode]);

  const addToCalendar = () =>
    downloadIcs(
      `${booking.event.code.toLowerCase()}.ics`,
      buildIcs({
        uid: `booking-${booking.id}@stubs`,
        title: booking.event.name,
        location: booking.event.venue,
        startsAt: booking.event.startsAt,
        description: `${pluralize(booking.tickets, 'ticket')} · Ticket code ${booking.ticketCode}`,
      }),
    );

  return (
    <Modal title="Your ticket" onClose={onClose}>
      <TiltCard>
      <div className="overflow-hidden rounded-3xl bg-white shadow-soft">
        <div className={`h-2 ${style.band}`} aria-hidden />
        <div className="p-5">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${style.chip}`}>
            <CategoryIcon category={booking.event.category} className="mr-1 inline h-3 w-3 align-[-1px]" />
            {categoryLabel(booking.event.category)}
          </span>
          <h3 className="mt-2 text-xl font-extrabold leading-tight">{booking.event.name}</h3>
          <p className="mt-1 text-sm text-ink-soft">{booking.event.venue}</p>
          <p className="text-sm text-ink-soft">{formatDateTime(booking.event.startsAt)}</p>
        </div>

        <div className="relative border-t-2 border-dashed border-line px-5 pb-6 pt-5 text-center">
          <span aria-hidden className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-paper" />
          <span aria-hidden className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-paper" />
          <div className={`relative mx-auto w-48 ${cancelled ? 'opacity-25' : ''}`}>
            {qrSrc ? (
              <img src={qrSrc} alt={`QR code for ticket ${booking.ticketCode}`} className="h-48 w-48" />
            ) : (
              <div className="h-48 w-48 animate-pulse rounded-xl bg-paper-deep" aria-hidden />
            )}
          </div>
          {cancelled && (
            <p className="absolute left-1/2 top-16 -translate-x-1/2 -rotate-12 rounded-lg border-4 border-coral px-4 py-1 text-3xl font-extrabold uppercase tracking-widest text-coral">
              Void
            </p>
          )}
          <p className="mt-3 font-mono text-xl font-bold tracking-[0.2em]">{booking.ticketCode}</p>
          <p className="mt-1 text-sm text-ink-soft">
            {pluralize(booking.tickets, 'ticket')} · {formatPrice(booking.totalPrice)}
          </p>
          {booking.checkedInAt && (
            <p className="mt-3 inline-block rounded-full bg-mint/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-mint">
              Admitted {new Date(booking.checkedInAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
            </p>
          )}
        </div>
      </div>

      </TiltCard>

      <p className="mt-4 text-center text-xs text-ink-soft">Show this code at the door. Each ticket can only be scanned once.</p>
      {!cancelled && (
        <button type="button" className="btn-ghost mt-4 w-full" onClick={addToCalendar}>
          <CalendarPlus aria-hidden className="h-4 w-4" /> Add to calendar
        </button>
      )}
    </Modal>
  );
}
