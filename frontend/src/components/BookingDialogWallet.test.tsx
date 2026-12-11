import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BookingDialog } from './BookingDialog';
import { makeEvent } from '../test/fixtures';

describe('BookingDialog wallet payment', () => {
  it('pays from the wallet and blocks totals the balance cannot cover', async () => {
    const onAddMoney = vi.fn();
    render(
      <BookingDialog event={makeEvent({ ticketPrice: 20, seatsAvailable: 5 })} walletBalance={30} onAddMoney={onAddMoney} onConfirm={vi.fn()} onClose={vi.fn()} />,
    );

    expect(screen.getByText(/paid from your wallet/i)).toHaveTextContent('$30.00');
    expect(screen.getByRole('button', { name: /confirm booking/i })).toBeEnabled();

    await userEvent.click(screen.getByRole('button', { name: /add a ticket/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/not enough in your wallet/i);
    expect(screen.getByRole('button', { name: /confirm booking/i })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: /add money/i }));
    expect(onAddMoney).toHaveBeenCalled();
  });
});
