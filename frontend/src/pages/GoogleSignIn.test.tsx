import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { AuthProvider } from '../auth/AuthContext';
import { LoginPage } from './LoginPage';
import { RegisterPage } from './RegisterPage';
import { mockFetch } from '../test/mockFetch';
import { resetGoogleProvidersCache } from '../components/GoogleSignInButton';

type GoogleConfig = { client_id: string; callback: (response: { credential: string }) => void };

/** A stand-in for Google Identity Services that records how it was set up. */
function installFakeGoogle() {
  const fake = { config: null as GoogleConfig | null, initialize: vi.fn(), renderButton: vi.fn() };
  fake.initialize.mockImplementation((config: GoogleConfig) => {
    fake.config = config;
  });
  (window as unknown as { google: unknown }).google = { accounts: { id: fake } };
  return fake;
}

const session = { token: 't', user: { id: 7, name: 'Nia', email: 'nia@example.com', role: 'user', preferences: { likes: [], dislikes: [] } } };

const renderAt = (path: '/login' | '/register') =>
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/" element={<p>Home page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );

describe('Sign in with Google', () => {
  beforeEach(() => resetGoogleProvidersCache());
  afterEach(() => {
    delete (window as unknown as { google?: unknown }).google;
  });

  it('renders Google’s button with the client id from the API and signs the user in', async () => {
    const google = installFakeGoogle();
    const fetchMock = mockFetch({
      'GET /api/auth/providers': () => ({ body: { google: { clientId: 'cid.apps.googleusercontent.com' } } }),
      'POST /api/auth/google': () => ({ body: session }),
    });
    renderAt('/login');

    await waitFor(() => expect(google.renderButton).toHaveBeenCalled());
    expect(google.config?.client_id).toBe('cid.apps.googleusercontent.com');
    expect(screen.getByTestId('google-signin')).toBeInTheDocument();

    await act(async () => google.config!.callback({ credential: 'google-id-token' }));

    expect(await screen.findByText('Home page')).toBeInTheDocument();
    const call = fetchMock.mock.calls.find(([url]) => String(url).endsWith('/api/auth/google'))!;
    expect(JSON.parse(call[1]!.body as string)).toMatchObject({ credential: 'google-id-token' });
    expect(JSON.parse(localStorage.getItem('stubs.session')!).token).toBe('t');
  });

  it('signs up with the role and likes chosen on the form', async () => {
    const google = installFakeGoogle();
    const fetchMock = mockFetch({
      'GET /api/auth/providers': () => ({ body: { google: { clientId: 'cid' } } }),
      'POST /api/auth/google': () => ({ status: 201, body: session }),
    });
    renderAt('/register');

    await userEvent.click(screen.getByRole('radio', { name: /i host events/i }));
    await userEvent.click(screen.getByRole('button', { name: /comedy/i }));
    await waitFor(() => expect(google.renderButton).toHaveBeenCalled());
    await act(async () => google.config!.callback({ credential: 'tok' }));

    await screen.findByText('Home page');
    const call = fetchMock.mock.calls.find(([url]) => String(url).endsWith('/api/auth/google'))!;
    expect(JSON.parse(call[1]!.body as string)).toEqual({
      credential: 'tok',
      role: 'owner',
      preferences: { likes: ['comedy'], dislikes: [] },
    });
  });

  it('shows the error if the server refuses the Google account', async () => {
    const google = installFakeGoogle();
    mockFetch({
      'GET /api/auth/providers': () => ({ body: { google: { clientId: 'cid' } } }),
      'POST /api/auth/google': () => ({ status: 401, body: { error: 'Your Google account email is not verified' } }),
    });
    renderAt('/login');

    await waitFor(() => expect(google.renderButton).toHaveBeenCalled());
    await act(async () => google.config!.callback({ credential: 'tok' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/not verified/i);
  });

  it('hides the Google option when the server has no client id', async () => {
    const google = installFakeGoogle();
    const fetchMock = mockFetch({ 'GET /api/auth/providers': () => ({ body: { google: null } }) });
    renderAt('/login');

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(screen.queryByTestId('google-signin')).not.toBeInTheDocument();
    expect(google.renderButton).not.toHaveBeenCalled();
  });
});
