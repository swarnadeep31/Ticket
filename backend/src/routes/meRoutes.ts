import { Router } from 'express';
import type { StubWallService } from '../services/stubWallService.js';
import { currentUser } from '../middleware/auth.js';

/** Personal views for the signed-in user: /api/me/... */
export function meRoutes(stubWall: StubWallService): Router {
  const router = Router();

  router.get('/stubs', (req, res) => {
    res.json(stubWall.forUser(currentUser(req).id));
  });

  return router;
}
