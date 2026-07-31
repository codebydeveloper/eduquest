import type { NextFunction, Request, Response } from 'express';
import { Router } from 'express';

import { getDashboardSummaryHandler } from '../controllers/teacher.controller.js';
import { requireAuth, requireRole } from '../middlewares/auth.middleware.js';

/**
 * Same small wrapper as `auth.routes.ts`/`user.routes.ts` — Express 4 does
 * not catch rejected promises from async handlers on its own.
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
 * Unlike `GET /users/me` (any authenticated role), this dashboard summary
 * is teacher-specific data (batches, student counts) — `requireRole` keeps
 * a student's access token from being able to hit it.
 */
router.get('/dashboard', requireAuth, requireRole('TEACHER'), asyncHandler(getDashboardSummaryHandler));

export default router;
