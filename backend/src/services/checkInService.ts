import { inTransaction, type Database } from '../db/database.js';
import { ConflictError, NotFoundError, ValidationError } from '../errors.js';
import type { Attendance, BookingRepository } from '../repositories/bookingRepository.js';
import type { EventRepository } from '../repositories/eventRepository.js';
import type { Actor, UserRepository } from '../repositories/userRepository.js';
import { assertCanManageEvent } from './permissions.js';
import { toBookingView, type BookingView } from './bookingService.js';

export const DOORS_OPEN_HOURS_BEFORE = 6;
export const CHECK_IN_CLOSES_HOURS_AFTER = 12;

const HOUR_MS = 3_600_000;

export interface CheckInResult {
  booking: BookingView;
  holder: { name: string; email: string };
}

/** Door check-in: admits each valid ticket exactly once, within the event's check-in window. */
export class CheckInService {
  constructor(
    private readonly db: Database,
    private readonly bookings: BookingRepository,
    private readonly events: EventRepository,
    private readonly users: UserRepository,
    private readonly now: () => Date,
  ) {}

  /** `ticketCode` must already be in canonical form (see normalizeTicketCode). */
  checkIn(ticketCode: string, actor: Actor): Promise<CheckInResult> {
    return inTransaction(this.db, async () => {
      const booking = await this.bookings.findByTicketCode(ticketCode);
      if (!booking) throw new NotFoundError('No ticket matches this code');
      assertCanManageEvent((await this.events.findById(booking.eventId))!, actor);
      if (booking.status === 'cancelled') throw new ValidationError('This booking was cancelled');
      if (booking.checkedInAt) {
        throw new ConflictError(`This ticket was already checked in at ${clockTime(booking.checkedInAt)}`, {
          checkedInAt: booking.checkedInAt,
        });
      }

      const start = new Date(booking.event.startsAt).getTime();
      const now = this.now();
      const opensAt = new Date(start - DOORS_OPEN_HOURS_BEFORE * HOUR_MS);
      if (now < opensAt) {
        throw new ValidationError(`Check-in opens ${DOORS_OPEN_HOURS_BEFORE} hours before the event starts`, {
          opensAt: opensAt.toISOString(),
        });
      }
      if (now.getTime() > start + CHECK_IN_CLOSES_HOURS_AFTER * HOUR_MS) {
        throw new ValidationError('Check-in has closed for this event');
      }

      await this.bookings.markCheckedIn(booking.id, now.toISOString());
      const holder = (await this.users.findById(booking.userId))!;
      return {
        booking: toBookingView((await this.bookings.findById(booking.id))!, now),
        holder: { name: holder.name, email: holder.email },
      };
    });
  }

  async attendance(eventId: number, actor: Actor): Promise<Attendance> {
    const event = await this.events.findById(eventId);
    if (!event) throw new NotFoundError(`Event ${eventId} not found`);
    assertCanManageEvent(event, actor);
    return this.bookings.attendance(eventId);
  }
}

/** HH:MM UTC, for human-readable error messages. */
const clockTime = (iso: string) => `${iso.slice(11, 16)} UTC`;
