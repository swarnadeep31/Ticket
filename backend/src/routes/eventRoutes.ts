import { Router } from 'express';
import type { EventService } from '../services/eventService.js';
import { requireAdmin } from '../middleware/auth.js';
import { validate } from '../validation/validate.js';
import {
  createEventSchema,
  idParamSchema,
  searchEventsSchema,
  updateEventSchema,
} from '../validation/eventSchemas.js';

/** Event routes. Expects to be mounted behind `authenticate`. */
export function eventRoutes(events: EventService): Router {
  const router = Router();
  const eventId = (raw: unknown) => validate(idParamSchema, raw);

  router.get('/', (_req, res) => {
    res.json(events.listUpcoming());
  });

  // Registered before '/:id' so "search" is not treated as an id.
  router.get('/search', (req, res) => {
    res.json(events.search(validate(searchEventsSchema, req.query)));
  });

  router.get('/:id', (req, res) => {
    res.json(events.getById(eventId(req.params.id)));
  });

  router.post('/', requireAdmin, (req, res) => {
    res.status(201).json(events.create(validate(createEventSchema, req.body)));
  });

  router.put('/:id', requireAdmin, (req, res) => {
    res.json(events.update(eventId(req.params.id), validate(updateEventSchema, req.body)));
  });

  router.delete('/:id', requireAdmin, (req, res) => {
    events.delete(eventId(req.params.id));
    res.status(204).end();
  });

  return router;
}
