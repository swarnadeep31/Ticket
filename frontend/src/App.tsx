import { BrowserRouter, Link, Route, Routes } from 'react-router';
import { AuthProvider } from './auth/AuthContext';
import { ToastProvider } from './components/Toast';
import { Layout } from './components/Layout';
import { GuestOnly, RequireAdmin, RequireAuth, RequireHost } from './components/RouteGuards';
import { WalletProvider } from './wallet/WalletContext';
import { WalletPage } from './pages/WalletPage';
import { ProfilePage } from './pages/ProfilePage';
import { HostPage } from './pages/HostPage';
import { AdminPage } from './pages/AdminPage';
import { WaitlistProvider } from './waitlist/WaitlistContext';
import { EmptyState } from './components/States';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { EventsPage } from './pages/EventsPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { StubWallPage } from './pages/StubWallPage';
import { DoorPage } from './pages/DoorPage';

export default function App() {
  return (
    <AuthProvider>
      <WalletProvider>
      <WaitlistProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
            <Route path="/register" element={<GuestOnly><RegisterPage /></GuestOnly>} />
            <Route element={<RequireAuth><Layout /></RequireAuth>}>
              <Route index element={<EventsPage />} />
              <Route path="bookings" element={<MyBookingsPage />} />
              <Route path="stubs" element={<StubWallPage />} />
              <Route path="wallet" element={<WalletPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="host" element={<RequireHost><HostPage /></RequireHost>} />
              <Route path="admin" element={<RequireAdmin><AdminPage /></RequireAdmin>} />
              <Route path="door" element={<RequireHost><DoorPage /></RequireHost>} />
              <Route
                path="*"
                element={
                  <EmptyState title="Page not found">
                    <Link to="/" className="font-semibold text-coral-deep">Back to events</Link>
                  </EmptyState>
                }
              />
            </Route>
          </Routes>
        </BrowserRouter>
      </ToastProvider>
      </WaitlistProvider>
      </WalletProvider>
    </AuthProvider>
  );
}
