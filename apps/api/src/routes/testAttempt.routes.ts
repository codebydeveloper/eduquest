import type { NextFunction, Request, Response } from 'express';
import { Router } from 'express';

import {
  startAttemptHandler,
  submitAnswerHandler,
  submitAttemptHandler,
} from '../controllers/testAttempt.controller.js';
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
 * All three routes are student-only. This router spans two resource
 * prefixes — `/tests/:testId/attempts` and `/attempts/:attemptId/...` —
 * matching the architecture's REST API list (§11 "Tests (Student)")
 * exactly, which is why `app.ts` mounts this at the bare `/api/v1` root
 * rather than under a single `/api/v1/<resource>` prefix like every other
 * router.
 */
router.use(requireAuth, requireRole('STUDENT'));

router.post('/tests/:testId/attempts', asyncHandler(startAttemptHandler));
router.post('/attempts/:attemptId/answers', asyncHandler(submitAnswerHandler));
router.post('/attempts/:attemptId/submit', asyncHandler(submitAttemptHandler));

export default router;
