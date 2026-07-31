import type { NextFunction, Request, Response } from 'express';
import { Router } from 'express';

import { createTestHandler, listTestsHandler } from '../controllers/test.controller.js';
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
 * Every route here is teacher-only for now — test creation and a teacher's
 * own test list are both teacher actions. Student-facing endpoints
 * (available tests, taking an attempt) are a separate future addition, not
 * this router.
 */
router.use(requireAuth, requireRole('TEACHER'));

router.get('/', asyncHandler(listTestsHandler));
router.post('/', asyncHandler(createTestHandler));

export default router;
