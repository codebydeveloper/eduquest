import type { NextFunction, Request, Response } from 'express';
import { Router } from 'express';

import { getLeaderboardHandler } from '../controllers/leaderboard.controller.js';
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

/**
 * Student-only for this batch: `leaderboard.service.ts` resolves scope from
 * the caller's own `StudentProfile` (their institute/batch), which only
 * makes sense for a student viewing their own standing. Teacher-side
 * leaderboard viewing needs an explicit `batchId` selector instead (a
 * teacher can own several batches) and is a tracked follow-up, not this
 * route.
 */
router.use(requireAuth, requireRole('STUDENT'));

router.get('/', asyncHandler(getLeaderboardHandler));

export default router;
