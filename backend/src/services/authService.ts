import { ConflictError, UnauthorizedError } from '../errors.js';
import type { Preferences, PublicUser, User, UserRepository } from '../repositories/userRepository.js';
import { hashPassword, verifyPassword } from './passwordHasher.js';
import type { TokenService } from './tokenService.js';

export interface AuthResult {
  user: PublicUser;
  token: string;
}

export const toPublic = ({ passwordHash: _omit, ...user }: User): PublicUser => user;

/** Registration and login. Public sign-ups are always plain users. */
export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly tokens: TokenService,
  ) {}

  async register(input: {
    name: string;
    email: string;
    password: string;
    role?: 'user' | 'owner';
    preferences?: Preferences;
  }): Promise<AuthResult> {
    if (await this.users.findByEmail(input.email)) {
      throw new ConflictError('This email is already registered');
    }
    const user = await this.users.create({
      name: input.name,
      email: input.email,
      passwordHash: await hashPassword(input.password),
      role: input.role ?? 'user',
      preferences: input.preferences,
    });
    return this.authResult(user);
  }

  async login(input: { email: string; password: string }): Promise<AuthResult> {
    const user = await this.users.findByEmail(input.email);
    // Same message for unknown email and wrong password, to avoid leaking which accounts exist.
    if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
      throw new UnauthorizedError('Invalid email or password');
    }
    return this.authResult(user);
  }

  private authResult(user: User): AuthResult {
    return { user: toPublic(user), token: this.tokens.issue({ userId: user.id, role: user.role }) };
  }
}
