import { Router } from 'express';
import type { WalletService } from '../services/walletService.js';
import { currentUser } from '../middleware/auth.js';
import { validate } from '../validation/validate.js';
import { topUpSchema } from '../validation/walletSchemas.js';

/** The signed-in user's demo wallet: /api/wallet */
export function walletRoutes(wallet: WalletService): Router {
  const router = Router();

  router.get('/', async (req, res) => {
    res.json(await wallet.summary(currentUser(req).id));
  });

  router.post('/top-up', async (req, res) => {
    const { amount } = validate(topUpSchema, req.body);
    res.status(201).json(await wallet.topUp(currentUser(req).id, amount));
  });

  return router;
}
