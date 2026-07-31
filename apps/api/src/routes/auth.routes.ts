import type { NextFunction, Request, Response } from 'express';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';

import { loginSchema, studentRegisterSchema, teacherRegisterSchema } from '@eduquest/shared';

import {
  loginHandler,
  logoutHandler,
  refreshHandler,
  registerStudentHandler,
  registerTeacherHandler,
} from '../controllers/auth.controller.js';
import { validateBody } from '../middlewares/validate.middleware.js';

/**
 * Express 4 does not catch rejected promises from async route handlers —
 * an unhandled rejection would hang the request instead of reaching
 * `errorHandlerMiddleware`. Every async controller in this router is
 * wrapped with this so thrown/rejected errors are always forwarded to
 * `next()`.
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
 * Auth endpoints are the platform's most attractive brute-force target
 * (architecture §12.2), so they get a materially tighter rate limit than
 * the rest of the API: 20 requests per 15 minutes per IP.
 */
const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many attempts. Please try again later.',
    },
  },
});

router.use(authRateLimiter);

router.post(
  '/register/student',
  validateBody(studentRegisterSchema),
  asyncHandler(registerStudentHandler),
);

router.post(
  '/register/teacher',
  validateBody(teacherRegisterSchema),
  asyncHandler(registerTeacherHandler),
);

router.post('/login', validateBody(loginSchema), asyncHandler(loginHandler));

// No body validation here: the primary transport for the refresh token is
// the httpOnly cookie, so the body is legitimately empty for web clients.
router.post('/refresh', asyncHandler(refreshHandler));

router.post('/logout', asyncHandler(logoutHandler));

export default router;
