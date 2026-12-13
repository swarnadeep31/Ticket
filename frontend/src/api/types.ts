/** Shapes returned by the backend API. */

export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'comedy', 'festival', 'other'] as const;
export type Category = (typeof CATEGORIES)[number];

export type Role = 'user' | 'owner' | 'admin';

/** Event categories a user wants to see more or less of. */
export interface Preferences {
  likes: Category[];
  dislikes: Category[];
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  /** Missing on sessions saved before preferences existed. */
  preferences?: Preferences;
  /** False until a new account has chosen (or skipped) its interests. */
  onboarded?: boolean;
}

export interface Profile extends User {
  preferences: Preferences;
  walletBalance: number;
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
  /** The hosting account; null if it was removed. */
  ownerId: number | null;
}

export type EventInput = Omit<EventItem, 'id' | 'ownerId'>;
export type EventUpdate = Partial<Omit<EventItem, 'id' | 'seatsAvailable' | 'ownerId'>>;

/** An event with sales figures, for host and admin dashboards. */
export interface EventWithStats extends EventItem {
  ownerName: string | null;
  ticketsSold: number;
  revenue: number;
  ticketsCheckedIn: number;
}

export interface WalletTransaction {
  id: number;
  type: 'top_up' | 'purchase' | 'refund';
  /** Positive for money in, negative for money out. */
  amount: number;
  balanceAfter: number;
  description: string;
  bookingId: number | null;
  createdAt: string;
}

export interface WalletSummary {
  balance: number;
  transactions: WalletTransaction[];
}

export interface SiteOverview {
  users: { total: number } & Record<Role, number>;
  events: { total: number; upcoming: number; past: number };
  bookings: { confirmed: number; cancelled: number };
  ticketsSold: number;
  revenue: number;
  walletBalances: number;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: Role;
  walletBalance: number;
  bookings: number;
  eventsHosted: number;
  createdAt: string;
}

export interface AdminBooking {
  id: number;
  ticketCode: string;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  checkedInAt: string | null;
  user: { id: number; name: string; email: string };
  event: { id: number; code: string; name: string; startsAt: string };
}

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
