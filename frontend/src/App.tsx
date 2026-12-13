import { lazy } from 'react';
import { MotionConfig } from 'motion/react';
import { BrowserRouter, Link, Route, Routes } from 'react-router';
import { AuthProvider } from './auth/AuthContext';
import { ToastProvider } from './components/Toast';
import { Layout } from './components/Layout';
import { GuestOnly, RequireAdmin, RequireAuth, RequireHost } from './components/RouteGuards';
import { WalletProvider } from './wallet/WalletContext';
import { WaitlistProvider } from './waitlist/WaitlistContext';
import { EmptyState } from './components/States';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { EventsPage } from './pages/EventsPage';
import { OnboardingPage } from './pages/OnboardingPage';

// Secondary pages load on demand so the first visit only downloads the essentials.
const page = <K extends string>(load: () => Promise<Record<K, React.ComponentType>>, name: K) =>
  lazy(() => load().then((m) => ({ default: m[name] })));
const MyBookingsPage = page(() => import('./pages/MyBookingsPage'), 'MyBookingsPage');
const StubWallPage = page(() => import('./pages/StubWallPage'), 'StubWallPage');
const WalletPage = page(() => import('./pages/WalletPage'), 'WalletPage');
const ProfilePage = page(() => import('./pages/ProfilePage'), 'ProfilePage');
const HostPage = page(() => import('./pages/HostPage'), 'HostPage');
const AdminPage = page(() => import('./pages/AdminPage'), 'AdminPage');
const DoorPage = page(() => import('./pages/DoorPage'), 'DoorPage');

export default function App() {
  return (
    // Every motion animation follows the OS "reduce motion" setting.
    <MotionConfig reducedMotion="user">
    <AuthProvider>
      <WalletProvider>
      <WaitlistProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
            <Route path="/register" element={<GuestOnly><RegisterPage /></GuestOnly>} />
            <Route path="/welcome" element={<RequireAuth><OnboardingPage /></RequireAuth>} />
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
    </MotionConfig>
  );
}
