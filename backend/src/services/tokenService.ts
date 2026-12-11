import jwt from 'jsonwebtoken';
import type { Role } from '../repositories/userRepository.js';
import { UnauthorizedError } from '../errors.js';

export interface TokenClaims {
  userId: number;
  role: Role;
}

/** Issues and verifies the JWTs used to authenticate API requests. */
export class TokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: jwt.SignOptions['expiresIn'] = '1d',
  ) {}

  issue({ userId, role }: TokenClaims): string {
    return jwt.sign({ role }, this.secret, { subject: String(userId), expiresIn: this.expiresIn });
  }

  verify(token: string): TokenClaims {
    try {
      const payload = jwt.verify(token, this.secret) as jwt.JwtPayload;
      return { userId: Number(payload.sub), role: payload.role as Role };
    } catch {
      throw new UnauthorizedError('Invalid or expired token');
    }
  }
}
