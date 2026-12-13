import { inTransaction, type Database } from '../db/database.js';
import { NotFoundError, ValidationError } from '../errors.js';
import { fromCents } from '../money.js';
import type { BookingRepository } from '../repositories/bookingRepository.js';
import type { EventRepository, EventWithStats } from '../repositories/eventRepository.js';
import type { Actor, Role, UserRepository } from '../repositories/userRepository.js';
import type { WaitlistRepository } from '../repositories/waitlistRepository.js';
import type { WalletRepository } from '../repositories/walletRepository.js';
import { toPublic } from './authService.js';
import type { SeatReleaseHandler, WaitlistService } from './waitlistService.js';

export interface SiteOverview {
  users: { total: number } & Record<Role, number>;
  events: { total: number; upcoming: number; past: number };
  bookings: { confirmed: number; cancelled: number };
  ticketsSold: number;
  revenue: number;
  /** Demo money currently held across all wallets. */
  walletBalances: number;
}

export interface AdminUserRow {
  id: number;
  name: string;
  email: string;
  role: Role;
  walletBalance: number;
  /** Confirmed bookings. */
  bookings: number;
  eventsHosted: number;
  createdAt: string;
}

export interface AdminBookingRow {
  id: number;
  ticketCode: string;
  tickets: number;
  totalPrice: number;
  status: 'confirmed' | 'cancelled';
  bookedAt: string;
  checkedInAt: string | null;
  user: { id: number; name: string; email: string };
  event: { id: number; code: string; name: string; startsAt: string };
}

/**
 * The site owner's view: everything, read-only, plus a few powerful
 * controls (roles and account removal). Event edits and deletions reuse the
 * normal event endpoints, where admins may act on any event.
 */
export class AdminService {
  constructor(
    private readonly db: Database,
    private readonly users: UserRepository,
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly waitlistEntries: WaitlistRepository,
    private readonly wallets: WalletRepository,
    private readonly waitlist: WaitlistService & SeatReleaseHandler,
    private readonly now: () => Date,
  ) {}

  async overview(): Promise<SiteOverview> {
    const accounts = await this.users.listDocuments();
    const byRole = { user: 0, owner: 0, admin: 0 } as Record<Role, number>;
    for (const account of accounts) byRole[account.role] += 1;
    const events = await this.events.counts(this.now());
    const bookings = await this.bookings.totals();

    return {
      users: { total: accounts.length, ...byRole },
      events: { total: events.total, upcoming: events.upcoming, past: events.total - events.upcoming },
      bookings: { confirmed: bookings.confirmed, cancelled: bookings.cancelled },
      ticketsSold: bookings.tickets,
      revenue: fromCents(bookings.revenueCents),
      walletBalances: fromCents(await this.wallets.totalBalanceCents()),
    };
  }

  async listUsers(): Promise<AdminUserRow[]> {
    const accounts = await this.users.listDocuments();
    const bookings = await this.bookings.confirmedCountByUser();
    const hosted = new Map<number, number>();
    for (const event of await this.events.listWithStats()) {
      if (event.ownerId !== null) hosted.set(event.ownerId, (hosted.get(event.ownerId) ?? 0) + 1);
    }
    return accounts.map((u) => ({
      id: u._id,
      name: u.name,
      email: u.email,
      role: u.role,
      walletBalance: fromCents(u.walletBalanceCents),
      bookings: bookings.get(u._id) ?? 0,
      eventsHosted: hosted.get(u._id) ?? 0,
      createdAt: u.createdAt,
    }));
  }

  listEvents(): Promise<EventWithStats[]> {
    return this.events.listWithStats();
  }

  async listBookings(limit = 200): Promise<AdminBookingRow[]> {
    const docs = await this.bookings.listRecentDocuments(limit);
    const events = await this.events.findByIds([...new Set(docs.map((d) => d.eventId))]);
    const people = new Map((await this.users.listDocuments()).map((u) => [u._id, u]));
    return docs
      .filter((d) => events.has(d.eventId) && people.has(d.userId))
      .map((d) => {
        const event = events.get(d.eventId)!;
        const user = people.get(d.userId)!;
        return {
          id: d._id,
          ticketCode: d.ticketCode,
          tickets: d.tickets,
          totalPrice: fromCents(d.totalPriceCents),
          status: d.status,
          bookedAt: d.bookedAt,
          checkedInAt: d.checkedInAt,
          user: { id: user._id, name: user.name, email: user.email },
          event: { id: event.id, code: event.code, name: event.name, startsAt: event.startsAt },
        };
      });
  }

  async changeRole(actor: Actor, userId: number, role: Role) {
    if (userId === actor.id) throw new ValidationError('You cannot change your own role');
    await this.requireUser(userId);
    await this.users.setRole(userId, role);
    return toPublic(await this.requireUser(userId));
  }

  /**
   * Removes an account. Their upcoming confirmed bookings are cancelled and
   * any seats held for them are released, so the seats go back to the
   * waitlist or public pool. Events they hosted remain, without an owner.
   */
  deleteUser(actor: Actor, userId: number): Promise<void> {
    if (userId === actor.id) return Promise.reject(new ValidationError('You cannot delete your own account'));
    return inTransaction(this.db, async () => {
      await this.requireUser(userId);
      const now = this.now();
      for (const entry of await this.waitlistEntries.listActiveByUser(userId, now)) {
        await this.waitlist.leave(userId, entry.eventId);
      }
      for (const booking of await this.bookings.listByUser(userId)) {
        if (booking.status !== 'confirmed' || new Date(booking.event.startsAt) <= now) continue;
        await this.bookings.markCancelled(booking.id, now.toISOString());
        await this.events.adjustSeats(booking.eventId, booking.tickets);
        await this.waitlist.allocate(booking.eventId);
      }
      await this.users.delete(userId);
    });
  }

  private async requireUser(userId: number) {
    const user = await this.users.findById(userId);
    if (!user) throw new NotFoundError(`User ${userId} not found`);
    return user;
  }
}
