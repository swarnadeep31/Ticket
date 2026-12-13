import express, { type Express } from 'express';
import cors from 'cors';
import type { SignOptions } from 'jsonwebtoken';
import type { Database } from './db/database.js';
import { UserRepository } from './repositories/userRepository.js';
import { TokenService } from './services/tokenService.js';
import type { GoogleTokenVerifier } from './services/googleVerifier.js';
import { AuthService } from './services/authService.js';
import { EventRepository } from './repositories/eventRepository.js';
import { EventService } from './services/eventService.js';
import { BookingRepository } from './repositories/bookingRepository.js';
import { BookingService } from './services/bookingService.js';
import { WaitlistRepository } from './repositories/waitlistRepository.js';
import { WaitlistService } from './services/waitlistService.js';
import { CheckInService } from './services/checkInService.js';
import { StubWallService } from './services/stubWallService.js';
import { WalletRepository } from './repositories/walletRepository.js';
import { WalletService } from './services/walletService.js';
import { ProfileService } from './services/profileService.js';
import { AdminService } from './services/adminService.js';
import { authRoutes } from './routes/authRoutes.js';
import { eventRoutes, hostRoutes } from './routes/eventRoutes.js';
import { bookingRoutes, eventBookingRoutes } from './routes/bookingRoutes.js';
import { eventWaitlistRoutes, waitlistRoutes } from './routes/waitlistRoutes.js';
import { checkInRoutes, eventAttendanceRoutes } from './routes/checkInRoutes.js';
import { meRoutes, recommendationRoutes } from './routes/meRoutes.js';
import { walletRoutes } from './routes/walletRoutes.js';
import { adminRoutes } from './routes/adminRoutes.js';
import { authenticate } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export interface AppDependencies {
  db: Database;
  jwtSecret: string;
  /** Token lifetime, e.g. '1d' or '12h'. */
  jwtExpiresIn?: SignOptions['expiresIn'];
  corsOrigin?: string;
  /** Injectable clock so time-based rules are testable. */
  now?: () => Date;
  /** Google sign-in; omitted when no client id is configured. */
  google?: { clientId: string; verifier: GoogleTokenVerifier };
}

/** Composition root: wires repositories, services and routes together. */
export function createApp({
  db,
  jwtSecret,
  jwtExpiresIn,
  corsOrigin,
  now = () => new Date(),
  google,
}: AppDependencies): Express {
  const users = new UserRepository(db);
  const tokens = new TokenService(jwtSecret, jwtExpiresIn);
  const auth = new AuthService(users, tokens, google?.verifier);
  const eventRepository = new EventRepository(db);
  const bookingRepository = new BookingRepository(db, eventRepository);
  const walletRepository = new WalletRepository(db);
  const wallet = new WalletService(db, walletRepository, now);
  const events = new EventService(db, eventRepository, bookingRepository, wallet, now);
  const waitlistRepository = new WaitlistRepository(db, eventRepository);
  const waitlist = new WaitlistService(db, eventRepository, waitlistRepository, bookingRepository, now, wallet);
  const bookings = new BookingService(db, eventRepository, bookingRepository, now, wallet, waitlist);
  const checkIns = new CheckInService(db, bookingRepository, eventRepository, users, now);
  const stubWall = new StubWallService(bookingRepository, now);
  const profiles = new ProfileService(users, wallet, eventRepository, now);
  const requireAuth = authenticate(tokens, users);
  // Lazily expire overdue seat holds before anything reads or changes seats.
  const sweepHolds: express.RequestHandler = async (_req, _res, next) => {
    await waitlist.sweepExpired();
    next();
  };
  const protectedApi = [requireAuth, sweepHolds];

  const app = express();
  app.use(cors(corsOrigin ? { origin: corsOrigin } : undefined));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api/auth', authRoutes(auth, google?.clientId));
  app.use(
    '/api/events',
    protectedApi,
    recommendationRoutes(profiles),
    eventRoutes(events),
    eventBookingRoutes(bookings),
    eventWaitlistRoutes(waitlist),
    eventAttendanceRoutes(checkIns),
  );
  app.use('/api/bookings', protectedApi, bookingRoutes(bookings));
  app.use('/api/waitlist', protectedApi, waitlistRoutes(waitlist));
  app.use('/api/check-in', requireAuth, checkInRoutes(checkIns));
  app.use('/api/me', requireAuth, meRoutes(stubWall, profiles));
  app.use('/api/host', requireAuth, hostRoutes(events));
  app.use('/api/wallet', requireAuth, walletRoutes(wallet));
  app.use(
    '/api/admin',
    protectedApi,
    adminRoutes(new AdminService(db, users, eventRepository, bookingRepository, waitlistRepository, walletRepository, waitlist, now)),
  );

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
