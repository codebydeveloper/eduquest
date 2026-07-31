import type { NextFunction, Request, Response } from 'express';

import type { JwtAccessTokenPayload, Role } from '@eduquest/shared';

import { verifyAccessToken } from '../utils/jwt.js';
import { AppError } from './errorHandler.middleware.js';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** Populated by `requireAuth` after successful token verification. */
      auth?: JwtAccessTokenPayload;
    }
  }
}

/**
 * Verifies the `Authorization: Bearer <token>` header and attaches the
 * decoded claims to `request.auth`. Every protected route mounts this
 * first, so `request.auth.instituteId` is always available downstream for
 * tenant-scoped queries (architecture §5.3) without an extra database call.
 */
export function requireAuth(request: Request, _response: Response, next: NextFunction): void {
  const header = request.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    next(AppError.unauthorized('Missing or malformed Authorization header.'));
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    next(AppError.unauthorized('Missing access token.'));
    return;
  }

  try {
    request.auth = verifyAccessToken(token);
    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Restricts a route to specific roles. Must run after `requireAuth` — it
 * throws `UNAUTHORIZED` (not `FORBIDDEN`) if no `request.auth` is present,
 * since that indicates a route wiring mistake (missing `requireAuth`) rather
 * than a legitimate permission failure.
 */
export function requireRole(...allowedRoles: Role[]) {
  return (request: Request, _response: Response, next: NextFunction): void => {
    if (!request.auth) {
      next(AppError.unauthorized('Authentication is required before role checks can run.'));
      return;
    }

    if (!allowedRoles.includes(request.auth.role)) {
      next(AppError.forbidden('You do not have permission to access this resource.'));
      return;
    }

    next();
  };
}
