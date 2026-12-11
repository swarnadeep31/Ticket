import { Router } from 'express';
import { z } from 'zod';
import type { AdminService } from '../services/adminService.js';
import { currentUser, requireAdmin } from '../middleware/auth.js';
import { validate } from '../validation/validate.js';
import { idParamSchema } from '../validation/eventSchemas.js';

const changeRoleSchema = z.object({
  role: z.enum(['user', 'owner', 'admin'], 'must be one of: user, owner, admin'),
});

/** The site owner's panel: /api/admin/... (admins only). */
export function adminRoutes(admin: AdminService): Router {
  const router = Router();
  router.use(requireAdmin);
  const userId = (raw: unknown) => validate(idParamSchema, raw);

  router.get('/overview', (_req, res) => {
    res.json(admin.overview());
  });

  router.get('/users', (_req, res) => {
    res.json(admin.listUsers());
  });

  router.patch('/users/:id', (req, res) => {
    const { role } = validate(changeRoleSchema, req.body);
    res.json(admin.changeRole(currentUser(req), userId(req.params.id), role));
  });

  router.delete('/users/:id', (req, res) => {
    admin.deleteUser(currentUser(req), userId(req.params.id));
    res.status(204).end();
  });

  router.get('/events', (_req, res) => {
    res.json(admin.listEvents());
  });

  router.get('/bookings', (_req, res) => {
    res.json(admin.listBookings());
  });

  return router;
}
