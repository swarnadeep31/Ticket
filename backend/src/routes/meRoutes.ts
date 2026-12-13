import { Router } from 'express';
import type { StubWallService } from '../services/stubWallService.js';
import type { ProfileService } from '../services/profileService.js';
import { currentUser } from '../middleware/auth.js';
import { validate } from '../validation/validate.js';
import { preferencesSchema } from '../validation/preferenceSchemas.js';

/** Personal views for the signed-in user: /api/me/... */
export function meRoutes(stubWall: StubWallService, profiles: ProfileService): Router {
  const router = Router();

  router.get('/', async (req, res) => {
    res.json(await profiles.get(currentUser(req).id));
  });

  router.put('/preferences', async (req, res) => {
    res.json(await profiles.updatePreferences(currentUser(req).id, validate(preferencesSchema, req.body)));
  });

  router.get('/stubs', async (req, res) => {
    res.json(await stubWall.forUser(currentUser(req).id));
  });

  return router;
}

/** Personalised event feed: /api/events/for-you (mounted before the event routes). */
export function recommendationRoutes(profiles: ProfileService): Router {
  const router = Router();

  router.get('/for-you', async (req, res) => {
    res.json(await profiles.recommendations(currentUser(req).id));
  });

  return router;
}
