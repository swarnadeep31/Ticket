/** Shapes returned by the backend API. */

export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'comedy', 'festival', 'other'] as const;
export type Category = (typeof CATEGORIES)[number];

export type Role = 'user' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface Session {
  token: string;
  user: User;
}

export interface EventItem {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: Category;
  /** ISO-8601 UTC timestamp. */
  startsAt: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export type EventInput = Omit<EventItem, 'id'>;
export type EventUpdate = Partial<Omit<EventItem, 'id' | 'seatsAvailable'>>;

export interface EventFilters {
  name?: string;
  venue?: string;
  category?: Category | '';
  from?: string;
  to?: string;
  minPrice?: string;
  maxPrice?: string;
}

export type BookingStatus = 'confirmed' | 'cancelled';

export interface Booking {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  cancellable: boolean;
  /** Printed on the digital ticket and scanned at the door, e.g. STB-7KQ2-M9XD. */
  ticketCode: string;
  checkedInAt: string | null;
  event: EventSummary;
}

export type EventSummary = Pick<EventItem, 'id' | 'code' | 'name' | 'venue' | 'category' | 'startsAt'>;

export type WaitlistStatus = 'waiting' | 'offered' | 'claimed' | 'expired' | 'left';

/** A place in an event's Seat Relay line. */
export interface WaitlistEntry {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  status: WaitlistStatus;
  joinedAt: string;
  offeredAt: string | null;
  /** When held seats are passed on if not claimed. */
  offerExpiresAt: string | null;
  bookingId: number | null;
  /** Place in line while waiting; null once seats are offered. */
  position: number | null;
  event: EventSummary & Pick<EventItem, 'ticketPrice'>;
}

export interface CheckInResult {
  booking: Booking;
  holder: { name: string; email: string };
}

export interface Attendance {
  eventId: number;
  bookings: number;
  checkedInBookings: number;
  ticketsBooked: number;
  ticketsCheckedIn: number;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  earned: boolean;
  progress: { current: number; target: number };
}

export interface Stub {
  bookingId: number;
  ticketCode: string;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  checkedInAt: string | null;
  event: EventSummary;
}

export interface StubWall {
  stubs: Stub[];
  stats: {
    eventsAttended: number;
    ticketsTotal: number;
    totalSpent: number;
    venuesVisited: number;
    categoriesExplored: number;
    favouriteCategory: Category | null;
    upcoming: number;
  };
  badges: Badge[];
}
