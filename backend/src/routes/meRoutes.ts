import { Router } from 'express';
import type { StubWallService } from '../services/stubWallService.js';
import type { ProfileService } from '../services/profileService.js';
import { currentUser } from '../middleware/auth.js';

/** Personal views for the signed-in user: /api/me/... */
export function meRoutes(stubWall: StubWallService, profiles: ProfileService): Router {
  const router = Router();

  router.get('/', (req, res) => {
    res.json(profiles.get(currentUser(req).id));
  });

  router.get('/stubs', (req, res) => {
    res.json(stubWall.forUser(currentUser(req).id));
  });

  return router;
}
