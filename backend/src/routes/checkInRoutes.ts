import { Router } from 'express';
import type { CheckInService } from '../services/checkInService.js';
import { currentUser, requireHost } from '../middleware/auth.js';
import { validate } from '../validation/validate.js';
import { checkInSchema } from '../validation/checkInSchemas.js';
import { idParamSchema } from '../validation/eventSchemas.js';

/** Door scanning: /api/check-in (hosts for their events, admins for all). */
export function checkInRoutes(checkIns: CheckInService): Router {
  const router = Router();

  router.post('/', requireHost, async (req, res) => {
    res.json(await checkIns.checkIn(validate(checkInSchema, req.body).code, currentUser(req)));
  });

  return router;
}

/** Live attendance for an event: /api/events/:id/attendance (its host or an admin). */
export function eventAttendanceRoutes(checkIns: CheckInService): Router {
  const router = Router();

  router.get('/:id/attendance', requireHost, async (req, res) => {
    res.json(await checkIns.attendance(validate(idParamSchema, req.params.id), currentUser(req)));
  });

  return router;
}
