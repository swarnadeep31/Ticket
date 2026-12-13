import { z } from 'zod';
import { preferencesSchema } from './preferenceSchemas.js';

const email = z.string().trim().toLowerCase().pipe(z.email('must be a valid email address'));

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'is required').max(100),
  email,
  password: z.string().min(8, 'must be at least 8 characters').max(128),
  /** 'owner' signs up as an event host; anything else (including 'admin') is a regular user. */
  role: z.enum(['user', 'owner']).catch('user').default('user'),
  preferences: preferencesSchema.default({ likes: [], dislikes: [] }),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'is required'),
});

export const googleSignInSchema = z.object({
  credential: z.string('is required').min(1, 'is required'),
  /** Only used when the Google sign-in creates a new account. */
  role: z.enum(['user', 'owner']).catch('user').default('user'),
  preferences: preferencesSchema.default({ likes: [], dislikes: [] }),
});
