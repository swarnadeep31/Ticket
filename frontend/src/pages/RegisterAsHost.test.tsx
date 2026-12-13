import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { AuthProvider } from '../auth/AuthContext';
import { RegisterPage } from './RegisterPage';
import { mockFetch } from '../test/mockFetch';

describe('RegisterPage roles and preferences', () => {
  it('sends the chosen role and liked/disliked categories', async () => {
    const fetchMock = mockFetch({
      'POST /api/auth/register': () => ({
        status: 201,
        body: { token: 't', user: { id: 3, name: 'Hana', email: 'hana@example.com', role: 'owner', preferences: { likes: ['comedy'], dislikes: [] } } },
      }),
    });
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

    await userEvent.click(screen.getByRole('radio', { name: /i host events/i }));
    await userEvent.type(screen.getByLabelText(/^name/i), 'Hana');
    await userEvent.type(screen.getByLabelText(/email/i), 'hana@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'Password1!');
    await userEvent.click(screen.getByRole('button', { name: /comedy/i }));
    await userEvent.click(screen.getByRole('button', { name: /sports/i }));
    await userEvent.click(screen.getByRole('button', { name: /sports/i }));
    await userEvent.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText('Home page')).toBeInTheDocument();
    expect(JSON.parse(fetchMock.mock.calls.find(([url]) => String(url).endsWith('/api/auth/register'))![1]!.body as string)).toEqual({
      name: 'Hana',
      email: 'hana@example.com',
      password: 'Password1!',
      role: 'owner',
      preferences: { likes: ['comedy'], dislikes: ['sports'] },
    });
  });
});
