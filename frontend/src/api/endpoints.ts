import { apiRequest } from './client';
import type {
  AdminBooking,
  AdminUser,
  Attendance,
  Booking,
  EventWithStats,
  Preferences,
  Profile,
  Role,
  SiteOverview,
  WalletSummary,
  CheckInResult,
  EventFilters,
  EventInput,
  EventItem,
  EventUpdate,
  Session,
  StubWall,
  WaitlistEntry,
} from './types';

type Token = string | null;

export const authApi = {
  login: (credentials: { email: string; password: string }) =>
    apiRequest<Session>('/api/auth/login', { method: 'POST', body: credentials }),
  /** Which sign-in providers the server has configured (the Google client id is public). */
  providers: () => apiRequest<{ google: { clientId: string } | null }>('/api/auth/providers'),
  google: (input: { credential: string; role?: 'user' | 'owner'; preferences?: Preferences }) =>
    apiRequest<Session>('/api/auth/google', { method: 'POST', body: input }),
  register: (input: { name: string; email: string; password: string; role: 'user' | 'owner'; preferences: Preferences }) =>
    apiRequest<Session>('/api/auth/register', { method: 'POST', body: input }),
};

/** Drops empty filter values so only active filters reach the query string. */
const toQuery = (filters: EventFilters) =>
  new URLSearchParams(
    Object.entries(filters).filter((entry): entry is [string, string] => Boolean(entry[1]?.toString().trim())),
  ).toString();

export const eventsApi = {
  list: (token: Token) => apiRequest<EventItem[]>('/api/events', { token }),
  forYou: (token: Token) => apiRequest<EventItem[]>('/api/events/for-you', { token }),
  search: (token: Token, filters: EventFilters) => {
    const query = toQuery(filters);
    return query
      ? apiRequest<EventItem[]>(`/api/events/search?${query}`, { token })
      : eventsApi.list(token);
  },
  create: (token: Token, input: EventInput) =>
    apiRequest<EventItem>('/api/events', { method: 'POST', body: input, token }),
  update: (token: Token, id: number, changes: EventUpdate) =>
    apiRequest<EventItem>(`/api/events/${id}`, { method: 'PUT', body: changes, token }),
  remove: (token: Token, id: number) => apiRequest<void>(`/api/events/${id}`, { method: 'DELETE', token }),
  addSeats: (token: Token, id: number, seats: number) =>
    apiRequest<EventItem>(`/api/events/${id}/add-seats`, { method: 'POST', body: { seats }, token }),
  book: (token: Token, id: number, tickets: number) =>
    apiRequest<Booking>(`/api/events/${id}/book`, { method: 'POST', body: { tickets }, token }),
};

export const bookingsApi = {
  mine: (token: Token) => apiRequest<Booking[]>('/api/bookings/me', { token }),
  cancel: (token: Token, id: number) => apiRequest<Booking>(`/api/bookings/${id}/cancel`, { method: 'POST', token }),
};

export const waitlistApi = {
  mine: (token: Token) => apiRequest<WaitlistEntry[]>('/api/waitlist/me', { token }),
  join: (token: Token, eventId: number, tickets: number) =>
    apiRequest<WaitlistEntry>(`/api/events/${eventId}/waitlist`, { method: 'POST', body: { tickets }, token }),
  leave: (token: Token, eventId: number) =>
    apiRequest<void>(`/api/events/${eventId}/waitlist`, { method: 'DELETE', token }),
  claim: (token: Token, entryId: number) =>
    apiRequest<Booking>(`/api/waitlist/${entryId}/claim`, { method: 'POST', token }),
};

export const doorApi = {
  checkIn: (token: Token, code: string) =>
    apiRequest<CheckInResult>('/api/check-in', { method: 'POST', body: { code }, token }),
  attendance: (token: Token, eventId: number) => apiRequest<Attendance>(`/api/events/${eventId}/attendance`, { token }),
};

export const meApi = {
  stubs: (token: Token) => apiRequest<StubWall>('/api/me/stubs', { token }),
};

export const walletApi = {
  summary: (token: Token) => apiRequest<WalletSummary>('/api/wallet', { token }),
  topUp: (token: Token, amount: number) =>
    apiRequest<{ balance: number }>('/api/wallet/top-up', { method: 'POST', body: { amount }, token }),
};

export const profileApi = {
  me: (token: Token) => apiRequest<Profile>('/api/me', { token }),
  updatePreferences: (token: Token, preferences: Preferences) =>
    apiRequest<Profile>('/api/me/preferences', { method: 'PUT', body: preferences, token }),
};

export const hostApi = {
  events: (token: Token) => apiRequest<EventWithStats[]>('/api/host/events', { token }),
};

export const adminApi = {
  overview: (token: Token) => apiRequest<SiteOverview>('/api/admin/overview', { token }),
  users: (token: Token) => apiRequest<AdminUser[]>('/api/admin/users', { token }),
  changeRole: (token: Token, id: number, role: Role) =>
    apiRequest<AdminUser>(`/api/admin/users/${id}`, { method: 'PATCH', body: { role }, token }),
  deleteUser: (token: Token, id: number) => apiRequest<void>(`/api/admin/users/${id}`, { method: 'DELETE', token }),
  events: (token: Token) => apiRequest<EventWithStats[]>('/api/admin/events', { token }),
  bookings: (token: Token) => apiRequest<AdminBooking[]>('/api/admin/bookings', { token }),
};
