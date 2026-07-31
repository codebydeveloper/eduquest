import type { NextFunction, Request, Response } from 'express';
import { Router } from 'express';

import { getMeHandler } from '../controllers/user.controller.js';
import { requireAuth } from '../middlewares/auth.middleware.js';

/**
 * Same small wrapper as `auth.routes.ts` — Express 4 does not catch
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

router.get('/me', requireAuth, asyncHandler(getMeHandler));

export default router;
