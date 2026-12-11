import { describe, it, expect } from 'vitest';
import { screen, within } from '@testing-library/react';
import { StubWallPage } from './StubWallPage';
import { mockFetch } from '../test/mockFetch';
import { renderSignedIn } from '../test/renderWithProviders';
import { makeStubWall } from '../test/fixtures';

describe('StubWallPage', () => {
  it('shows lifetime stats, badges and collected stubs', async () => {
    mockFetch({ 'GET /api/me/stubs': () => ({ body: makeStubWall() }) });
    renderSignedIn(<StubWallPage />);

    expect(await screen.findByText('Echo Park Sessions')).toBeInTheDocument();
    expect(screen.getByTestId('stat-events')).toHaveTextContent('1');
    expect(screen.getByTestId('stat-spent')).toHaveTextContent('$90');

    const badges = screen.getByRole('list', { name: /badges/i });
    expect(within(badges).getByText('Opening Night').closest('li')).toHaveAttribute('data-earned', 'true');
    expect(within(badges).getByText('Regular').closest('li')).toHaveAttribute('data-earned', 'false');
    expect(within(badges).getByText('1/5')).toBeInTheDocument();
  });

  it('encourages people with an empty wall', async () => {
    mockFetch({
      'GET /api/me/stubs': () => ({
        body: makeStubWall({ stubs: [], stats: { ...makeStubWall().stats, eventsAttended: 0, upcoming: 0 } }),
      }),
    });
    renderSignedIn(<StubWallPage />);

    expect(await screen.findByText(/your wall is empty/i)).toBeInTheDocument();
  });
});
