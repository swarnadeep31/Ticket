import { Router } from 'express';
import type { AuthService } from '../services/authService.js';
import { validate } from '../validation/validate.js';
import { googleSignInSchema, loginSchema, registerSchema } from '../validation/authSchemas.js';

/** Sign-up and sign-in: /api/auth/... (public). `googleClientId` is published so the frontend can render Google's button. */
export function authRoutes(auth: AuthService, googleClientId?: string): Router {
  const router = Router();

  router.get('/providers', (_req, res) => {
    res.json({ google: googleClientId ? { clientId: googleClientId } : null });
  });

  router.post('/google', async (req, res) => {
    const { credential, role, preferences } = validate(googleSignInSchema, req.body);
    const { created, ...session } = await auth.loginWithGoogle(credential, { role, preferences });
    res.status(created ? 201 : 200).json(session);
  });

  router.post('/register', async (req, res) => {
    const result = await auth.register(validate(registerSchema, req.body));
    res.status(201).json(result);
  });

  router.post('/login', async (req, res) => {
    res.json(await auth.login(validate(loginSchema, req.body)));
  });

  return router;
}
