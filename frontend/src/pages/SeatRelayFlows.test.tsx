import { describe, it, expect } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { EventsPage } from './EventsPage';
import { MyBookingsPage } from './MyBookingsPage';
import { mockFetch } from '../test/mockFetch';
import { renderSignedIn } from '../test/renderWithProviders';
import { makeBooking, makeEvent, makeWaitlistEntry } from '../test/fixtures';

const future = '2099-06-01T19:00:00.000Z';
const inHalfAnHour = () => new Date(Date.now() + 30 * 60_000).toISOString();

describe('Seat Relay flows', () => {
  it('joins the line for a sold-out event and shows the place in line', async () => {
    let entries: unknown[] = [];
    const fetchMock = mockFetch({
      'GET /api/events': () => ({ body: [makeEvent({ startsAt: future, seatsAvailable: 0 })] }),
      'GET /api/waitlist/me': () => ({ body: entries }),
      'POST /api/events/1/waitlist': () => {
        entries = [makeWaitlistEntry({ position: 1, tickets: 1 })];
        return { status: 201, body: entries[0] };
      },
    });
    renderSignedIn(<EventsPage />);

    await userEvent.click(await screen.findByRole('button', { name: /join waitlist/i }));
    await userEvent.click(screen.getByRole('button', { name: /join the line/i }));

    expect(await screen.findByText('#1 in line')).toBeInTheDocument();
    expect(screen.getByText(/you're #1 in line/i)).toBeInTheDocument();
    const joinCall = fetchMock.mock.calls.find(([url]) => String(url).endsWith('/waitlist'))!;
    expect(JSON.parse(joinCall[1]!.body as string)).toEqual({ tickets: 1 });
  });

  it('offers the waitlist from the booking dialog when a party needs more seats', async () => {
    mockFetch({
      'GET /api/events': () => ({ body: [makeEvent({ startsAt: future, seatsAvailable: 2 })] }),
      'GET /api/waitlist/me': () => ({ body: [] }),
    });
    renderSignedIn(<EventsPage />);

    await userEvent.click(await screen.findByRole('button', { name: /book tickets/i }));
    await userEvent.click(await screen.findByRole('button', { name: /need more than 2/i }));

    expect(screen.getByRole('heading', { name: /join the seat relay/i })).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument(); // party starts one above the seats left
  });

  it('leaves the line from the event card', async () => {
    let entries: unknown[] = [makeWaitlistEntry({ position: 2 })];
    mockFetch({
      'GET /api/events': () => ({ body: [makeEvent({ startsAt: future, seatsAvailable: 0 })] }),
      'GET /api/waitlist/me': () => ({ body: entries }),
      'DELETE /api/events/1/waitlist': () => {
        entries = [];
        return { status: 204 };
      },
    });
    renderSignedIn(<EventsPage />);

    await userEvent.click(await screen.findByRole('button', { name: /leave line/i }));

    expect(await screen.findByRole('button', { name: /join waitlist/i })).toBeInTheDocument();
  });

  it('claims held seats from My bookings and refreshes the list', async () => {
    let claimed = false;
    mockFetch({
      'GET /api/bookings/me': () => ({ body: claimed ? [makeBooking({ event: { ...makeBooking().event, name: 'Claimed Gig' } })] : [] }),
      'GET /api/waitlist/me': () => ({
        body: claimed ? [] : [makeWaitlistEntry({ status: 'offered', position: null, offerExpiresAt: inHalfAnHour() })],
      }),
      'POST /api/waitlist/21/claim': () => {
        claimed = true;
        return { status: 201, body: makeBooking() };
      },
    });
    renderSignedIn(<MyBookingsPage />);

    const relay = await screen.findByRole('region', { name: /seat relay/i });
    expect(within(relay).getByText(/2 seats held for you/i)).toBeInTheDocument();
    await userEvent.click(within(relay).getByRole('button', { name: /claim seats/i }));

    expect(await screen.findByText('Claimed Gig')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('region', { name: /seat relay/i })).not.toBeInTheDocument());
  });

  it('opens the digital ticket from My bookings', async () => {
    mockFetch({
      'GET /api/bookings/me': () => ({ body: [makeBooking()] }),
      'GET /api/waitlist/me': () => ({ body: [] }),
    });
    renderSignedIn(<MyBookingsPage />);

    await userEvent.click(await screen.findByRole('button', { name: /view ticket/i }));

    expect(await screen.findByAltText(/qr code for ticket/i)).toBeInTheDocument();
  });

  it('claims from the banner on any page and goes to My bookings', async () => {
    localStorage.setItem('stubs.session', JSON.stringify({ token: 't', user: { id: 1, name: 'Alice', email: 'a@x.com', role: 'user' } }));
    let claimed = false;
    mockFetch({
      'GET /api/events': () => ({ body: [] }),
      'GET /api/bookings/me': () => ({ body: [makeBooking()] }),
      'GET /api/waitlist/me': () => ({
        body: claimed ? [] : [makeWaitlistEntry({ status: 'offered', position: null, offerExpiresAt: inHalfAnHour() })],
      }),
      'POST /api/waitlist/21/claim': () => {
        claimed = true;
        return { status: 201, body: makeBooking() };
      },
    });
    window.history.pushState({}, '', '/');
    render(<App />);

    await userEvent.click(await screen.findByRole('button', { name: /claim seats/i }));

    expect(await screen.findByRole('heading', { name: /my bookings/i })).toBeInTheDocument();
  });

  it('keeps regular users out of the Door page', async () => {
    localStorage.setItem('stubs.session', JSON.stringify({ token: 't', user: { id: 1, name: 'Alice', email: 'a@x.com', role: 'user' } }));
    mockFetch({ 'GET /api/events': () => ({ body: [] }), 'GET /api/waitlist/me': () => ({ body: [] }) });
    window.history.pushState({}, '', '/door');
    render(<App />);

    expect(await screen.findByRole('heading', { name: /what's on/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /door/i })).not.toBeInTheDocument();
  });
});
