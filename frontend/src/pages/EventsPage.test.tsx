import { describe, it, expect } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventsPage } from './EventsPage';
import { mockFetch } from '../test/mockFetch';
import { renderSignedIn } from '../test/renderWithProviders';
import { makeBooking, makeEvent } from '../test/fixtures';

const future = '2099-06-01T19:00:00.000Z';

describe('EventsPage', () => {
  it('lists upcoming events from the API', async () => {
    mockFetch({
      'GET /api/events': () => ({ body: [makeEvent({ startsAt: future }), makeEvent({ id: 2, code: 'B', name: 'Ballet', startsAt: future })] }),
    });
    renderSignedIn(<EventsPage />);

    expect(await screen.findByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ballet' })).toBeInTheDocument();
    expect(screen.getByText(/2 upcoming events/i)).toBeInTheDocument();
  });

  it('queries the search endpoint with the active filters', async () => {
    const fetchMock = mockFetch({
      'GET /api/events': () => ({ body: [] }),
      'GET /api/events/search': () => ({ body: [makeEvent({ startsAt: future, category: 'theatre', name: 'Hamlet' })] }),
    });
    renderSignedIn(<EventsPage />);
    await screen.findByText(/no events match/i);

    await userEvent.click(screen.getByRole('button', { name: /theatre/i }));
    await userEvent.type(screen.getByRole('searchbox', { name: /search events/i }), 'ham');

    expect(await screen.findByRole('heading', { name: 'Hamlet' })).toBeInTheDocument();
    const lastUrl = String(fetchMock.mock.calls.at(-1)![0]);
    expect(lastUrl).toContain('/api/events/search?');
    expect(lastUrl).toContain('name=ham');
    expect(lastUrl).toContain('category=theatre');
  });

  it('books tickets and updates the remaining seats', async () => {
    const fetchMock = mockFetch({
      'GET /api/events': () => ({ body: [makeEvent({ startsAt: future, seatsAvailable: 5 })] }),
      'POST /api/events/1/book': () => ({ status: 201, body: makeBooking({ tickets: 2 }) }),
    });
    renderSignedIn(<EventsPage />);

    await userEvent.click(await screen.findByRole('button', { name: /book tickets/i }));
    await userEvent.click(screen.getByRole('button', { name: /add a ticket/i }));
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByText(/3 seats left/i)).toBeInTheDocument();
    expect(screen.getByText(/booked 2 tickets/i)).toBeInTheDocument();
    const bookCall = fetchMock.mock.calls.find(([url]) => String(url).endsWith('/api/events/1/book'))!;
    expect(JSON.parse(bookCall[1]!.body as string)).toEqual({ tickets: 2 });
  });

  it('shows an error with a retry option when loading fails', async () => {
    mockFetch({ 'GET /api/events': () => ({ status: 500, body: { error: 'Something went wrong' } }) });
    renderSignedIn(<EventsPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
  });

  it('hides admin controls from regular users', async () => {
    mockFetch({ 'GET /api/events': () => ({ body: [makeEvent({ startsAt: future })] }) });
    renderSignedIn(<EventsPage />);
    await screen.findByRole('heading', { name: 'Rock Night' });

    expect(screen.queryByRole('button', { name: /new event/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument();
  });

  describe('as an admin', () => {
    it('creates an event', async () => {
      let created = false;
      const fetchMock = mockFetch({
        'GET /api/events': () => ({ body: created ? [makeEvent({ startsAt: future, name: 'Opera Gala' })] : [] }),
        'POST /api/events': () => {
          created = true;
          return { status: 201, body: makeEvent() };
        },
      });
      renderSignedIn(<EventsPage />, 'admin');
      await screen.findByText(/no events match/i);

      await userEvent.click(screen.getByRole('button', { name: /new event/i }));
      const dialog = screen.getByRole('dialog');
      await userEvent.type(within(dialog).getByLabelText('Name'), 'Opera Gala');
      await userEvent.type(within(dialog).getByLabelText(/event code/i), 'OPERA-1');
      await userEvent.selectOptions(within(dialog).getByLabelText(/category/i), 'theatre');
      await userEvent.type(within(dialog).getByLabelText(/venue/i), 'Opera House');
      await userEvent.type(within(dialog).getByLabelText(/date/i), '2099-06-01T19:00');
      await userEvent.type(within(dialog).getByLabelText(/price/i), '80');
      await userEvent.click(within(dialog).getByRole('button', { name: /create event/i }));

      expect(await screen.findByRole('heading', { name: 'Opera Gala' })).toBeInTheDocument();
      const postCall = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')!;
      expect(JSON.parse(postCall[1]!.body as string)).toMatchObject({
        code: 'OPERA-1',
        name: 'Opera Gala',
        category: 'theatre',
        venue: 'Opera House',
        ticketPrice: 80,
        seatsAvailable: 100,
      });
    });

    it('shows the server error when the event code is taken', async () => {
      mockFetch({
        'GET /api/events': () => ({ body: [makeEvent({ startsAt: future })] }),
        'PUT /api/events/1': () => ({ status: 409, body: { error: 'Event code "X" already exists' } }),
      });
      renderSignedIn(<EventsPage />, 'admin');

      await userEvent.click(await screen.findByRole('button', { name: /edit/i }));
      await userEvent.click(screen.getByRole('button', { name: /save changes/i }));

      expect(await within(screen.getByRole('dialog')).findByRole('alert')).toHaveTextContent(/already exists/i);
    });

    it('adds seats to an event', async () => {
      mockFetch({
        'GET /api/events': () => ({ body: [makeEvent({ startsAt: future, seatsAvailable: 0 })] }),
        'POST /api/events/1/add-seats': () => ({ body: makeEvent({ startsAt: future, seatsAvailable: 50 }) }),
      });
      renderSignedIn(<EventsPage />, 'admin');

      await userEvent.click(await screen.findByRole('button', { name: /add seats/i }));
      await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /add seats/i }));

      expect(await screen.findByText(/50 seats left/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /book tickets/i })).toBeEnabled();
    });

    it('deletes an event after confirmation', async () => {
      mockFetch({
        'GET /api/events': () => ({ body: [makeEvent({ startsAt: future })] }),
        'DELETE /api/events/1': () => ({ status: 204 }),
      });
      renderSignedIn(<EventsPage />, 'admin');

      await userEvent.click(await screen.findByRole('button', { name: /^delete$/i }));
      await userEvent.click(screen.getByRole('button', { name: /delete event/i }));

      await waitFor(() => expect(screen.queryByRole('heading', { name: 'Rock Night' })).not.toBeInTheDocument());
    });
  });
});
