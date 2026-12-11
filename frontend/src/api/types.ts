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
  event: Pick<EventItem, 'id' | 'code' | 'name' | 'venue' | 'category' | 'startsAt'>;
}
