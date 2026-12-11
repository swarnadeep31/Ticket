/**
 * Password hashing with Bun's native bcrypt. Hashes are standard `$2b$` strings,
 * so accounts created earlier (with bcryptjs) still verify.
 *
 * Tests use bcrypt's minimum cost: hashing strength is irrelevant there and
 * full-cost hashing would dominate the suite's run time.
 */
const COST = process.env.NODE_ENV === 'test' ? 4 : 10;

export const hashPassword = (plain: string): Promise<string> =>
  Bun.password.hash(plain, { algorithm: 'bcrypt', cost: COST });

export const verifyPassword = (plain: string, hash: string): Promise<boolean> => Bun.password.verify(plain, hash);
