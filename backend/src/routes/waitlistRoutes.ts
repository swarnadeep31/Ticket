import { Router } from 'express';
import type { WaitlistService } from '../services/waitlistService.js';
import { currentUser } from '../middleware/auth.js';
import { validate } from '../validation/validate.js';
import { idParamSchema } from '../validation/eventSchemas.js';
import { bookTicketsSchema } from '../validation/bookingSchemas.js';

/** Joining and leaving an event's line: /api/events/:id/waitlist */
export function eventWaitlistRoutes(waitlist: WaitlistService): Router {
  const router = Router();

  router.post('/:id/waitlist', (req, res) => {
    const { tickets } = validate(bookTicketsSchema, req.body);
    const eventId = validate(idParamSchema, req.params.id);
    res.status(201).json(waitlist.join(currentUser(req).id, eventId, tickets));
  });

  router.delete('/:id/waitlist', (req, res) => {
    waitlist.leave(currentUser(req).id, validate(idParamSchema, req.params.id));
    res.status(204).end();
  });

  return router;
}

/** The current user's places in line and seat offers: /api/waitlist/... */
export function waitlistRoutes(waitlist: WaitlistService): Router {
  const router = Router();

  router.get('/me', (req, res) => {
    res.json(waitlist.listForUser(currentUser(req).id));
  });

  router.post('/:id/claim', (req, res) => {
    res.status(201).json(waitlist.claim(currentUser(req).id, validate(idParamSchema, req.params.id)));
  });

  return router;
}
