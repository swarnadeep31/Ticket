import { Router } from 'express';
import type { CheckInService } from '../services/checkInService.js';
import { requireAdmin } from '../middleware/auth.js';
import { validate } from '../validation/validate.js';
import { checkInSchema } from '../validation/checkInSchemas.js';
import { idParamSchema } from '../validation/eventSchemas.js';

/** Door scanning: /api/check-in (admin only). */
export function checkInRoutes(checkIns: CheckInService): Router {
  const router = Router();

  router.post('/', requireAdmin, (req, res) => {
    res.json(checkIns.checkIn(validate(checkInSchema, req.body).code));
  });

  return router;
}

/** Live attendance for an event: /api/events/:id/attendance (admin only). */
export function eventAttendanceRoutes(checkIns: CheckInService): Router {
  const router = Router();

  router.get('/:id/attendance', requireAdmin, (req, res) => {
    res.json(checkIns.attendance(validate(idParamSchema, req.params.id)));
  });

  return router;
}
