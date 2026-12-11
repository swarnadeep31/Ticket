import { inTransaction, type Database } from '../db/database.js';
import { NotFoundError, ValidationError } from '../errors.js';
import { fromCents } from '../money.js';
import type { BookingRepository } from '../repositories/bookingRepository.js';
import type { EventRepository, EventWithStats } from '../repositories/eventRepository.js';
import type { Actor, Role, UserRepository } from '../repositories/userRepository.js';
import type { WaitlistRepository } from '../repositories/waitlistRepository.js';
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
    private readonly waitlist: WaitlistService & SeatReleaseHandler,
    private readonly now: () => Date,
  ) {}

  overview(): SiteOverview {
    const one = <T>(sql: string, ...params: string[]) => this.db.prepare(sql).get(...params) as T;
    const roles = this.db.prepare('SELECT role, COUNT(*) AS n FROM users GROUP BY role').all() as unknown as {
      role: Role;
      n: number;
    }[];
    const byRole = { user: 0, owner: 0, admin: 0 } as Record<Role, number>;
    for (const { role, n } of roles) byRole[role] = n;

    const now = this.now().toISOString();
    const events = one<{ total: number; upcoming: number }>(
      'SELECT COUNT(*) AS total, COALESCE(SUM(starts_at > ?), 0) AS upcoming FROM events',
      now,
    );
    const bookings = one<{ confirmed: number; cancelled: number; tickets: number; revenue: number }>(
      `SELECT COALESCE(SUM(status = 'confirmed'), 0) AS confirmed,
              COALESCE(SUM(status = 'cancelled'), 0) AS cancelled,
              COALESCE(SUM(CASE WHEN status = 'confirmed' THEN tickets END), 0) AS tickets,
              COALESCE(SUM(CASE WHEN status = 'confirmed' THEN total_price_cents END), 0) AS revenue
       FROM bookings`,
    );
    const wallets = one<{ cents: number }>('SELECT COALESCE(SUM(wallet_balance_cents), 0) AS cents FROM users');

    return {
      users: { total: byRole.user + byRole.owner + byRole.admin, ...byRole },
      events: { total: events.total, upcoming: events.upcoming, past: events.total - events.upcoming },
      bookings: { confirmed: bookings.confirmed, cancelled: bookings.cancelled },
      ticketsSold: bookings.tickets,
      revenue: fromCents(bookings.revenue),
      walletBalances: fromCents(wallets.cents),
    };
  }

  listUsers(): AdminUserRow[] {
    const rows = this.db
      .prepare(
        `SELECT u.id, u.name, u.email, u.role, u.created_at, u.wallet_balance_cents,
                (SELECT COUNT(*) FROM bookings b WHERE b.user_id = u.id AND b.status = 'confirmed') AS bookings,
                (SELECT COUNT(*) FROM events e WHERE e.owner_id = u.id) AS events_hosted
         FROM users u ORDER BY u.id`,
      )
      .all() as unknown as {
      id: number;
      name: string;
      email: string;
      role: Role;
      created_at: string;
      wallet_balance_cents: number;
      bookings: number;
      events_hosted: number;
    }[];
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      email: r.email,
      role: r.role,
      walletBalance: fromCents(r.wallet_balance_cents),
      bookings: r.bookings,
      eventsHosted: r.events_hosted,
      createdAt: r.created_at,
    }));
  }

  listEvents(): EventWithStats[] {
    return this.events.listWithStats();
  }

  listBookings(limit = 200): AdminBookingRow[] {
    const rows = this.db
      .prepare(
        `SELECT b.id, b.ticket_code, b.tickets, b.total_price_cents, b.status, b.booked_at, b.checked_in_at,
                u.id AS user_id, u.name AS user_name, u.email AS user_email,
                e.id AS event_id, e.code AS event_code, e.name AS event_name, e.starts_at AS event_starts_at
         FROM bookings b JOIN users u ON u.id = b.user_id JOIN events e ON e.id = b.event_id
         ORDER BY b.booked_at DESC, b.id DESC LIMIT ?`,
      )
      .all(limit) as unknown as Record<string, never>[];
    return rows.map((r) => ({
      id: r.id,
      ticketCode: r.ticket_code,
      tickets: r.tickets,
      totalPrice: fromCents(r.total_price_cents),
      status: r.status,
      bookedAt: r.booked_at,
      checkedInAt: r.checked_in_at,
      user: { id: r.user_id, name: r.user_name, email: r.user_email },
      event: { id: r.event_id, code: r.event_code, name: r.event_name, startsAt: r.event_starts_at },
    }));
  }

  changeRole(actor: Actor, userId: number, role: Role) {
    if (userId === actor.id) throw new ValidationError('You cannot change your own role');
    this.requireUser(userId);
    this.db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, userId);
    return toPublic(this.requireUser(userId));
  }

  /**
   * Removes an account. Their upcoming confirmed bookings are cancelled and
   * any seats held for them are released, so the seats go back to the
   * waitlist or public pool. Events they hosted remain, without an owner.
   */
  deleteUser(actor: Actor, userId: number): void {
    if (userId === actor.id) throw new ValidationError('You cannot delete your own account');
    inTransaction(this.db, () => {
      this.requireUser(userId);
      const now = this.now();
      for (const entry of this.waitlistEntries.listActiveByUser(userId, now)) {
        this.waitlist.leave(userId, entry.eventId);
      }
      for (const booking of this.bookings.listByUser(userId)) {
        if (booking.status !== 'confirmed' || new Date(booking.event.startsAt) <= now) continue;
        this.bookings.markCancelled(booking.id, now.toISOString());
        this.events.adjustSeats(booking.eventId, booking.tickets);
        this.waitlist.allocate(booking.eventId);
      }
      this.db.prepare('DELETE FROM users WHERE id = ?').run(userId);
    });
  }

  private requireUser(userId: number) {
    const user = this.users.findById(userId);
    if (!user) throw new NotFoundError(`User ${userId} not found`);
    return user;
  }
}
