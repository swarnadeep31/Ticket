import express, { type Express } from 'express';
import cors from 'cors';
import type { Database } from './db/database.js';
import { UserRepository } from './repositories/userRepository.js';
import { TokenService } from './services/tokenService.js';
import { AuthService } from './services/authService.js';
import { authRoutes } from './routes/authRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export interface AppDependencies {
  db: Database;
  jwtSecret: string;
  jwtExpiresIn?: string;
  corsOrigin?: string;
  /** Injectable clock so time-based rules are testable. */
  now?: () => Date;
}

/** Composition root: wires repositories, services and routes together. */
export function createApp({ db, jwtSecret, corsOrigin }: AppDependencies): Express {
  const users = new UserRepository(db);
  const tokens = new TokenService(jwtSecret);
  const auth = new AuthService(users, tokens);

  const app = express();
  app.use(cors(corsOrigin ? { origin: corsOrigin } : undefined));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api/auth', authRoutes(auth));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
