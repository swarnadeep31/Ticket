import { Router } from 'express';
import type { EventService } from '../services/eventService.js';
import { currentUser, requireHost } from '../middleware/auth.js';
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

  router.get('/', async (_req, res) => {
    res.json(await events.listUpcoming());
  });

  // Registered before '/:id' so "search" is not treated as an id.
  router.get('/search', async (req, res) => {
    res.json(await events.search(validate(searchEventsSchema, req.query)));
  });

  router.get('/:id', async (req, res) => {
    res.json(await events.getById(eventId(req.params.id)));
  });

  router.post('/', requireHost, async (req, res) => {
    res.status(201).json(await events.create(validate(createEventSchema, req.body), currentUser(req)));
  });

  router.put('/:id', requireHost, async (req, res) => {
    res.json(await events.update(eventId(req.params.id), validate(updateEventSchema, req.body), currentUser(req)));
  });

  router.delete('/:id', requireHost, async (req, res) => {
    await events.delete(eventId(req.params.id), currentUser(req));
    res.status(204).end();
  });

  return router;
}

/** A host's dashboard of their own events: /api/host/events */
export function hostRoutes(events: EventService): Router {
  const router = Router();

  router.get('/events', requireHost, async (req, res) => {
    res.json(await events.listHosted(currentUser(req)));
  });

  return router;
}
