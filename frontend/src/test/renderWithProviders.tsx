import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { AuthProvider } from '../auth/AuthContext';
import { ToastProvider } from '../components/Toast';
import { WaitlistProvider } from '../waitlist/WaitlistContext';
import { WalletProvider } from '../wallet/WalletContext';
import type { Role } from '../api/types';

/** Renders `ui` signed in as a user with the given role, inside all app providers. */
export function renderSignedIn(ui: ReactElement, role: Role = 'user') {
  localStorage.setItem(
    'stubs.session',
    JSON.stringify({ token: 'tok', user: { id: 1, name: 'Alice Doe', email: 'alice@example.com', role } }),
  );
  return render(
    <AuthProvider>
      <WalletProvider>
        <WaitlistProvider>
          <ToastProvider>
            <MemoryRouter>{ui}</MemoryRouter>
          </ToastProvider>
        </WaitlistProvider>
      </WalletProvider>
    </AuthProvider>,
  );
}
