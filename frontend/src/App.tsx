import { BrowserRouter, Link, Route, Routes } from 'react-router';
import { AuthProvider } from './auth/AuthContext';
import { ToastProvider } from './components/Toast';
import { Layout } from './components/Layout';
import { GuestOnly, RequireAdmin, RequireAuth } from './components/RouteGuards';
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
              <Route path="door" element={<RequireAdmin><DoorPage /></RequireAdmin>} />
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
    </AuthProvider>
  );
}
