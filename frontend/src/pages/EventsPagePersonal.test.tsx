import { describe, it, expect } from 'vitest';
import { screen, within } from '@testing-library/react';
import { EventsPage } from './EventsPage';
import { mockFetch } from '../test/mockFetch';
import { renderSignedIn } from '../test/renderWithProviders';
import { makeEvent } from '../test/fixtures';

const future = '2099-06-01T19:00:00.000Z';

describe('EventsPage personalisation', () => {
  it('shows the wallet balance and events picked for the user', async () => {
    mockFetch({
      'GET /api/events': () => ({ body: [makeEvent({ startsAt: future })] }),
      'GET /api/events/for-you': () => ({ body: [makeEvent({ id: 5, code: 'PICK', name: 'Picked Gig', startsAt: future })] }),
      'GET /api/wallet': () => ({ body: { balance: 120, transactions: [] } }),
    });
    renderSignedIn(<EventsPage />);

    const picked = await screen.findByRole('region', { name: /picked for you/i });
    expect(await within(picked).findByText('Picked Gig')).toBeInTheDocument();
    const wallet = screen.getByRole('region', { name: /wallet/i });
    expect(await within(wallet).findByText('$120.00')).toBeInTheDocument();
  });

  it('lets a host manage only the events they own', async () => {
    mockFetch({
      'GET /api/events': () => ({
        body: [
          makeEvent({ id: 1, code: 'MINE', name: 'Mine', ownerId: 1, startsAt: future }),
          makeEvent({ id: 2, code: 'THEIRS', name: 'Theirs', ownerId: 2, startsAt: future }),
        ],
      }),
    });
    renderSignedIn(<EventsPage />, 'owner');

    await screen.findByRole('heading', { name: 'Mine' });
    expect(screen.getAllByRole('button', { name: /^edit$/i })).toHaveLength(1);
    expect(screen.getByRole('button', { name: /new event/i })).toBeInTheDocument();
  });
});
