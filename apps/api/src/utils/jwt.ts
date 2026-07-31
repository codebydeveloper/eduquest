import jwt from 'jsonwebtoken';
import { z } from 'zod';
import type { JwtAccessTokenPayload, Role } from '@eduquest/shared';
import { env } from '../config/env.js';
import { AppError } from '../middlewares/errorHandler.middleware.js';

const jwtAccessPayloadSchema = z.object({
  sub: z.string().uuid(),
  role: z.enum(['STUDENT', 'TEACHER', 'ADMIN', 'PARENT']),
  instituteId: z.string().uuid(),
  iat: z.number(),
  exp: z.number(),
});

const jwtRefreshPayloadSchema = jwtAccessPayloadSchema.extend({
  jti: z.string().uuid(),
});

export function signAccessToken(payload: { sub: string; role: Role; instituteId: string }): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
  });
}

export function signRefreshToken(payload: { sub: string; role: Role; instituteId: string; jti: string }): string {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN,
  });
}

export function verifyAccessToken(token: string): JwtAccessTokenPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as unknown;
    const parsed = jwtAccessPayloadSchema.parse(decoded);
    return { sub: parsed.sub, role: parsed.role, instituteId: parsed.instituteId };
  } catch {
    throw AppError.unauthorized('Invalid or expired access token.');
  }
}

export function verifyRefreshToken(token: string): { sub: string; role: Role; instituteId: string; jti: string } {
  try {
    const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET) as unknown;
    const parsed = jwtRefreshPayloadSchema.parse(decoded);
    return { sub: parsed.sub, role: parsed.role, instituteId: parsed.instituteId, jti: parsed.jti };
  } catch {
    throw AppError.unauthorized('Invalid or expired refresh token.');
  }
}