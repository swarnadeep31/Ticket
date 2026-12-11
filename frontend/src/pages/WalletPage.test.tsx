import { describe, it, expect } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WalletPage } from './WalletPage';
import { mockFetch } from '../test/mockFetch';
import { renderSignedIn } from '../test/renderWithProviders';

const purchase = {
  id: 2,
  type: 'purchase',
  amount: -40,
  balanceAfter: 10,
  description: '2 × Rock Night',
  bookingId: 7,
  createdAt: '2030-01-02T10:00:00.000Z',
};

describe('WalletPage', () => {
  it('shows the balance and every movement', async () => {
    mockFetch({ 'GET /api/wallet': () => ({ body: { balance: 10, transactions: [purchase] } }) });
    renderSignedIn(<WalletPage />);

    expect(await screen.findByTestId('wallet-balance')).toHaveTextContent('$10.00');
    const history = screen.getByRole('list', { name: /wallet history/i });
    expect(within(history).getByText('2 × Rock Night')).toBeInTheDocument();
    expect(within(history).getByText('−$40.00')).toBeInTheDocument();
  });

  it('adds demo money with one tap', async () => {
    let balance = 10;
    const fetchMock = mockFetch({
      'GET /api/wallet': () => ({ body: { balance, transactions: [] } }),
      'POST /api/wallet/top-up': (init) => {
        balance += JSON.parse(init!.body as string).amount;
        return { status: 201, body: { balance, transaction: {} } };
      },
    });
    renderSignedIn(<WalletPage />);
    await screen.findByText('$10.00');

    await userEvent.click(screen.getByRole('button', { name: 'Add $50' }));

    expect(await screen.findByText('$60.00')).toBeInTheDocument();
    const topUp = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')!;
    expect(JSON.parse(topUp[1]!.body as string)).toEqual({ amount: 50 });
  });

  it('adds a custom amount', async () => {
    const fetchMock = mockFetch({
      'GET /api/wallet': () => ({ body: { balance: 0, transactions: [] } }),
      'POST /api/wallet/top-up': () => ({ status: 201, body: { balance: 12.5, transaction: {} } }),
    });
    renderSignedIn(<WalletPage />);

    await userEvent.type(await screen.findByLabelText(/custom amount/i), '12.50');
    await userEvent.click(screen.getByRole('button', { name: /add money/i }));

    const topUp = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')!;
    expect(JSON.parse(topUp[1]!.body as string)).toEqual({ amount: 12.5 });
  });
});
