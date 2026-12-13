import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { AuthProvider } from '../auth/AuthContext';
import { RegisterPage } from './RegisterPage';
import { mockFetch } from '../test/mockFetch';

const renderRegister = () =>
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/" element={<p>Home page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );

const fillForm = async (password = 'Password1!') => {
  await userEvent.type(screen.getByLabelText(/name/i), 'Bob');
  await userEvent.type(screen.getByLabelText(/email/i), 'bob@example.com');
  await userEvent.type(screen.getByLabelText(/password/i), password);
  await userEvent.click(screen.getByRole('button', { name: /create account/i }));
};

describe('RegisterPage', () => {
  it('registers and signs the user in', async () => {
    mockFetch({
      'POST /api/auth/register': () => ({
        status: 201,
        body: { token: 't', user: { id: 2, name: 'Bob', email: 'bob@example.com', role: 'user' } },
      }),
    });
    renderRegister();
    await fillForm();
    expect(await screen.findByText('Home page')).toBeInTheDocument();
  });

  it('checks password length before calling the API', async () => {
    const fetchMock = mockFetch({});
    renderRegister();
    await fillForm('short');
    expect(screen.getByRole('alert')).toHaveTextContent(/at least 8 characters/i);
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith('/api/auth/register'))).toBe(false);
  });

  it('shows a duplicate email error from the server', async () => {
    mockFetch({ 'POST /api/auth/register': () => ({ status: 409, body: { error: 'This email is already registered' } }) });
    renderRegister();
    await fillForm();
    expect(await screen.findByRole('alert')).toHaveTextContent(/already registered/i);
  });
});
