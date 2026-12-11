import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from './App';
import { mockFetch } from './test/mockFetch';

describe('App routing', () => {
  it('sends signed-out visitors to the login page', async () => {
    window.history.pushState({}, '', '/bookings');
    render(<App />);
    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
  });

  it('logs the user out when the API rejects their token', async () => {
    localStorage.setItem('stubs.session', JSON.stringify({ token: 'expired', user: { id: 1, name: 'A', email: 'a@x.com', role: 'user' } }));
    mockFetch({ 'GET /api/events': () => ({ status: 401, body: { error: 'Invalid or expired token' } }) });
    window.history.pushState({}, '', '/');
    render(<App />);
    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    expect(localStorage.getItem('stubs.session')).toBeNull();
  });
});
