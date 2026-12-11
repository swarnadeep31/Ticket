import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventCard } from './EventCard';
import { makeEvent, makeWaitlistEntry, NOW } from '../test/fixtures';

const handlers = () => ({ onJoin: vi.fn(), onLeave: vi.fn(), onClaim: vi.fn() });

describe('EventCard Seat Relay controls', () => {
  it('lets people join the waitlist for a sold-out event', async () => {
    const waitlist = handlers();
    const event = makeEvent({ seatsAvailable: 0 });
    render(<EventCard event={event} now={NOW} onBook={vi.fn()} waitlist={waitlist} />);

    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: /join waitlist/i }));

    expect(waitlist.onJoin).toHaveBeenCalledWith(event);
  });

  it('shows the place in line and lets the user leave', async () => {
    const waitlist = handlers();
    render(
      <EventCard event={makeEvent({ seatsAvailable: 0 })} now={NOW} onBook={vi.fn()} waitlist={{ ...waitlist, entry: makeWaitlistEntry({ position: 3 }) }} />,
    );

    expect(screen.getByText(/#3 in line/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /leave line/i }));
    expect(waitlist.onLeave).toHaveBeenCalled();
  });

  it('invites the user to claim seats being held for them', async () => {
    const waitlist = handlers();
    const entry = makeWaitlistEntry({ status: 'offered', position: null, offerExpiresAt: '2030-01-01T10:30:00.000Z' });
    render(<EventCard event={makeEvent({ seatsAvailable: 0 })} now={NOW} onBook={vi.fn()} waitlist={{ ...waitlist, entry }} />);

    await userEvent.click(screen.getByRole('button', { name: /claim 2 held seats/i }));
    expect(waitlist.onClaim).toHaveBeenCalledWith(entry);
  });

  it('offers no waitlist once the event has started', () => {
    render(
      <EventCard event={makeEvent({ seatsAvailable: 0, startsAt: '2029-12-31T00:00:00.000Z' })} now={NOW} onBook={vi.fn()} waitlist={handlers()} />,
    );
    expect(screen.queryByRole('button', { name: /join waitlist/i })).not.toBeInTheDocument();
  });
});
