import type { NextFunction, Request, Response } from 'express';
import { Router } from 'express';

import { claimRewardHandler, listRewardHistoryHandler } from '../controllers/reward.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.middleware.js';

/**
 * Same small wrapper as every other routes file — Express 4 does not catch
 * rejected promises from async handlers on its own.
 */
function asyncHandler<Req extends Request>(
  handler: (request: Req, response: Response) => Promise<void>,
) {
  return (request: Req, response: Response, next: NextFunction): void => {
    handler(request, response).catch(next);
  };
}

const router = Router();

router.use(requireAuth, requireRole('STUDENT'));

router.get('/history', asyncHandler(listRewardHistoryHandler));
router.post('/:scratchCardId/claim', asyncHandler(claimRewardHandler));

export default router;
