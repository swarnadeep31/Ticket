import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SeatOfferBanner } from './SeatOfferBanner';
import { makeWaitlistEntry, NOW } from '../test/fixtures';

describe('SeatOfferBanner', () => {
  const offer = makeWaitlistEntry({ status: 'offered', position: null, offerExpiresAt: '2030-01-01T10:24:05.000Z' });

  it('announces held seats with a countdown', () => {
    render(<SeatOfferBanner entries={[offer]} now={NOW} onClaim={vi.fn()} />);

    expect(screen.getByText(/2 seats are being held for you/i)).toHaveTextContent('Rock Night');
    expect(screen.getByText('24:05')).toBeInTheDocument();
  });

  it('claims the seats', async () => {
    const onClaim = vi.fn().mockResolvedValue(undefined);
    render(<SeatOfferBanner entries={[offer]} now={NOW} onClaim={onClaim} />);

    await userEvent.click(screen.getByRole('button', { name: /claim seats/i }));
    expect(onClaim).toHaveBeenCalledWith(offer);
  });

  it('renders nothing when there are no offers', () => {
    const { container } = render(<SeatOfferBanner entries={[makeWaitlistEntry()]} now={NOW} onClaim={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });
});
