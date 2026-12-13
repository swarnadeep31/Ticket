import { ConflictError, ServiceUnavailableError, UnauthorizedError } from '../errors.js';
import type { GoogleTokenVerifier } from './googleVerifier.js';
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
    /** Absent when Google sign-in isn't configured. */
    private readonly google?: GoogleTokenVerifier,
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
    // Google-only accounts have no password; they fail like any wrong password.
    if (!user || !user.passwordHash || !(await verifyPassword(input.password, user.passwordHash))) {
      throw new UnauthorizedError('Invalid email or password');
    }
    return this.authResult(user);
  }

  /**
   * Signs in with a Google ID token. Returns `created: true` for a brand-new
   * account. The role and preferences only apply when the account is created,
   * so a returning user can't change their role through this endpoint.
   */
  async loginWithGoogle(
    credential: string,
    signUp: { role?: 'user' | 'owner'; preferences?: Preferences } = {},
  ): Promise<AuthResult & { created: boolean }> {
    if (!this.google) throw new ServiceUnavailableError('Google sign-in is not configured');

    let identity;
    try {
      identity = await this.google.verify(credential);
    } catch {
      throw new UnauthorizedError('Google sign-in failed. Please try again.');
    }
    if (!identity.emailVerified) {
      throw new UnauthorizedError('Your Google account email is not verified');
    }
    const email = identity.email.toLowerCase();

    const returning = await this.users.findByGoogleId(identity.sub);
    if (returning) return { ...this.authResult(returning), created: false };

    // Google has verified this email, so it is safe to attach it to the account that already uses it.
    const existing = await this.users.findByEmail(email);
    if (existing) {
      await this.users.linkGoogle(existing.id, identity.sub);
      return { ...this.authResult(existing), created: false };
    }

    const user = await this.users.create({
      name: identity.name,
      email,
      passwordHash: '',
      role: signUp.role ?? 'user',
      preferences: signUp.preferences,
      googleId: identity.sub,
    });
    return { ...this.authResult(user), created: true };
  }

  private authResult(user: User): AuthResult {
    return { user: toPublic(user), token: this.tokens.issue({ userId: user.id, role: user.role }) };
  }
}
