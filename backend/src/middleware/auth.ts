import type { Request, RequestHandler } from 'express';
import { ForbiddenError, UnauthorizedError } from '../errors.js';
import type { Role, UserRepository } from '../repositories/userRepository.js';
import type { TokenService } from '../services/tokenService.js';

export interface AuthenticatedUser {
  id: number;
  role: Role;
}

// Express merges the global Express.Request into its Request type.
declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

/**
 * Verifies the Bearer token and attaches the current user to `req.user`.
 * The user is re-loaded so deleted accounts and role changes take effect immediately.
 */
export function authenticate(tokens: TokenService, users: UserRepository): RequestHandler {
  return async (req, _res, next) => {
    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) throw new UnauthorizedError();

    const { userId } = tokens.verify(token);
    const user = await users.findById(userId);
    if (!user) throw new UnauthorizedError('Account no longer exists');

    req.user = { id: user.id, role: user.role };
    next();
  };
}

/** Hosts (event owners) and admins. */
export const requireHost: RequestHandler = (req, _res, next) => {
  if (req.user?.role !== 'owner' && req.user?.role !== 'admin') {
    throw new ForbiddenError('Only event hosts can do this');
  }
  next();
};

export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.user?.role !== 'admin') throw new ForbiddenError('Admin access required');
  next();
};

/** Returns the authenticated user; only call behind `authenticate`. */
export function currentUser(req: Request): AuthenticatedUser {
  if (!req.user) throw new UnauthorizedError();
  return req.user;
}
