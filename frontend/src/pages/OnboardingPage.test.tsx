import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { mockFetch } from '../test/mockFetch';

const newUser = { id: 3, name: 'Nia Park', email: 'nia@example.com', role: 'user', preferences: { likes: [], dislikes: [] }, onboarded: false };
const signIn = (user: Record<string, unknown>) =>
  localStorage.setItem('stubs.session', JSON.stringify({ token: 't', user }));

const profile = (likes: string[], dislikes: string[]) => ({
  ...newUser,
  preferences: { likes, dislikes },
  onboarded: true,
  walletBalance: 0,
});

describe('Onboarding: choosing interests after sign-up', () => {
  it('sends a newly signed-up user to the interests page before the dashboard', async () => {
    signIn(newUser);
    mockFetch({});
    window.history.pushState({}, '', '/');
    render(<App />);

    expect(await screen.findByRole('heading', { name: /what are you into/i })).toBeInTheDocument();
    expect(screen.getByText(/nia/i, { selector: 'p' })).toBeInTheDocument();
  });

  it('saves the picks, then opens the dashboard', async () => {
    signIn(newUser);
    const fetchMock = mockFetch({
      'PUT /api/me/preferences': (init) => {
        const body = JSON.parse(init!.body as string);
        return { body: profile(body.likes, body.dislikes) };
      },
      'GET /api/events': () => ({ body: [] }),
    });
    window.history.pushState({}, '', '/welcome');
    render(<App />);

    await userEvent.click(await screen.findByRole('button', { name: /concert/i }));
    await userEvent.click(screen.getByRole('button', { name: /sports/i }));
    await userEvent.click(screen.getByRole('button', { name: /sports/i }));
    await userEvent.click(screen.getByRole('button', { name: /continue/i }));

    expect(await screen.findByRole('heading', { name: /what's on/i })).toBeInTheDocument();
    const put = fetchMock.mock.calls.find(([, init]) => init?.method === 'PUT')!;
    expect(JSON.parse(put[1]!.body as string)).toEqual({ likes: ['concert'], dislikes: ['sports'] });
    expect(JSON.parse(localStorage.getItem('stubs.session')!).user.onboarded).toBe(true);
  });

  it('lets people skip, which still completes onboarding', async () => {
    signIn(newUser);
    const fetchMock = mockFetch({
      'PUT /api/me/preferences': () => ({ body: profile([], []) }),
      'GET /api/events': () => ({ body: [] }),
    });
    window.history.pushState({}, '', '/welcome');
    render(<App />);

    await userEvent.click(await screen.findByRole('button', { name: /skip for now/i }));

    expect(await screen.findByRole('heading', { name: /what's on/i })).toBeInTheDocument();
    const put = fetchMock.mock.calls.find(([, init]) => init?.method === 'PUT')!;
    expect(JSON.parse(put[1]!.body as string)).toEqual({ likes: [], dislikes: [] });
  });

  it('does not show the interests page to people who already finished it', async () => {
    signIn({ ...newUser, onboarded: true });
    mockFetch({ 'GET /api/events': () => ({ body: [] }) });
    window.history.pushState({}, '', '/welcome');
    render(<App />);

    expect(await screen.findByRole('heading', { name: /what's on/i })).toBeInTheDocument();
  });
});
