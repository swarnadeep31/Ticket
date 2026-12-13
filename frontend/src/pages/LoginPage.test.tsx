import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { AuthProvider } from '../auth/AuthContext';
import { LoginPage } from './LoginPage';
import { mockFetch } from '../test/mockFetch';

const renderLogin = () =>
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<p>Home page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );

describe('LoginPage', () => {
  it('logs in, stores the session and goes to the home page', async () => {
    const fetchMock = mockFetch({
      'POST /api/auth/login': () => ({
        body: { token: 't0k3n', user: { id: 1, name: 'Alice', email: 'alice@example.com', role: 'user' } },
      }),
    });
    renderLogin();

    await userEvent.type(screen.getByLabelText(/email/i), 'alice@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'Password1!');
    await userEvent.click(screen.getByRole('button', { name: /log in/i }));

    expect(await screen.findByText('Home page')).toBeInTheDocument();
    expect(JSON.parse(fetchMock.mock.calls.find(([url]) => String(url).endsWith('/api/auth/login'))![1]?.body as string)).toEqual({
      email: 'alice@example.com',
      password: 'Password1!',
    });
    expect(JSON.parse(localStorage.getItem('stubs.session')!)).toMatchObject({ token: 't0k3n' });
  });

  it('shows the error returned by the server', async () => {
    mockFetch({ 'POST /api/auth/login': () => ({ status: 401, body: { error: 'Invalid email or password' } }) });
    renderLogin();

    await userEvent.type(screen.getByLabelText(/email/i), 'alice@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'nope-nope');
    await userEvent.click(screen.getByRole('button', { name: /log in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });
});
