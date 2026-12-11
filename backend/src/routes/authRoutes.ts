import { Router } from 'express';
import type { AuthService } from '../services/authService.js';
import { validate } from '../validation/validate.js';
import { loginSchema, registerSchema } from '../validation/authSchemas.js';

export function authRoutes(auth: AuthService): Router {
  const router = Router();

  router.post('/register', async (req, res) => {
    const result = await auth.register(validate(registerSchema, req.body));
    res.status(201).json(result);
  });

  router.post('/login', async (req, res) => {
    res.json(await auth.login(validate(loginSchema, req.body)));
  });

  return router;
}
