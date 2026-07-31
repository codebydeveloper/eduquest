import crypto from 'node:crypto';

import type { Request, Response } from 'express';

import type {
  ApiResponse,
  AuthenticatedUser,
  LoginInput,
  RefreshTokenInput,
  StudentRegisterInput,
  TeacherRegisterInput,
} from '@eduquest/shared';

import { env, isProduction } from '../config/env.js';
import { AppError } from '../middlewares/errorHandler.middleware.js';
import * as authService from '../services/auth.service.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt.js';

const REFRESH_TOKEN_COOKIE = 'eduquest_refresh_token';

/**
 * Converts a `jsonwebtoken`-style duration string ("15m", "7d", "1h") into
 * milliseconds so the refresh-token cookie's `maxAge` always matches
 * `JWT_REFRESH_EXPIRES_IN`, even if that value is changed via environment
 * configuration. Falls back to 7 days (the architecture's documented
 * default) if the format is ever unrecognized, rather than guessing wrong.
 */
function parseDurationToMs(duration: string): number {
  const match = /^(\d+)(s|m|h|d)$/.exec(duration.trim());
  const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

  if (!match) {
    return SEVEN_DAYS_MS;
  }

  const amount = Number(match[1] ?? '7');
  const unit = match[2] ?? 'd';

  const unitToMs: Record<'s' | 'm' | 'h' | 'd', number> = {
    s: 1000,
    m: 60_000,
    h: 3_600_000,
    d: 86_400_000,
  };

  return amount * unitToMs[unit as 's' | 'm' | 'h' | 'd'];
}

function setRefreshTokenCookie(response: Response, refreshToken: string): void {
  response.cookie(REFRESH_TOKEN_COOKIE, refreshToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'strict',
    domain: env.COOKIE_DOMAIN,
    path: '/',
    maxAge: parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN),
  });
}

function clearRefreshTokenCookie(response: Response): void {
  response.clearCookie(REFRESH_TOKEN_COOKIE, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'strict',
    domain: env.COOKIE_DOMAIN,
    path: '/',
  });
}

interface AuthResponseBody {
  user: AuthenticatedUser;
  accessToken: string;
}

function sendAuthResult(
  response: Response,
  result: { user: AuthenticatedUser; accessToken: string; refreshToken: string },
  status: number,
): void {
  setRefreshTokenCookie(response, result.refreshToken);
  const body: ApiResponse<AuthResponseBody> = {
    success: true,
    data: { user: result.user, accessToken: result.accessToken },
  };
  response.status(status).json(body);
}

export async function registerStudentHandler(
  request: Request<unknown, unknown, StudentRegisterInput>,
  response: Response,
): Promise<void> {
  const result = await authService.registerStudent(request.body);
  sendAuthResult(response, result, 201);
}

export async function registerTeacherHandler(
  request: Request<unknown, unknown, TeacherRegisterInput>,
  response: Response,
): Promise<void> {
  const result = await authService.registerTeacher(request.body);
  sendAuthResult(response, result, 201);
}

export async function loginHandler(
  request: Request<unknown, unknown, LoginInput>,
  response: Response,
): Promise<void> {
  const result = await authService.login(request.body);
  sendAuthResult(response, result, 200);
}

/**
 * Accepts a refresh token from the httpOnly cookie (web app, default) or
 * the request body (non-cookie clients, e.g. a future mobile app), rotates
 * it, and issues a fresh access/refresh pair.
 *
 * KNOWN LIMITATION (tracked in PROJECT_STATE.md §5 risks, deferred to the
 * Phase 7 hardening pass per the roadmap): this verifies signature and
 * expiry only. There is no persisted `RefreshToken` store yet, so a stolen
 * but still-unexpired refresh token cannot be proactively revoked before it
 * naturally expires, and reuse of an already-rotated-out token cannot yet
 * be detected. This is a real, functioning rotation flow for MVP — it is
 * not a placeholder — it simply does not yet implement server-side
 * revocation, which requires a new table this batch deliberately does not
 * introduce.
 */
export async function refreshHandler(request: Request, response: Response): Promise<void> {
  const cookies = request.cookies as Record<string, string | undefined> | undefined;
  const tokenFromCookie = cookies?.[REFRESH_TOKEN_COOKIE];
  const tokenFromBody = (request.body as RefreshTokenInput | undefined)?.refreshToken;
  const refreshToken = tokenFromCookie ?? tokenFromBody;

  if (!refreshToken) {
    throw AppError.unauthorized('No refresh token was provided.');
  }

  const decoded = verifyRefreshToken(refreshToken);

  const accessToken = signAccessToken({
    sub: decoded.sub,
    role: decoded.role,
    instituteId: decoded.instituteId,
  });

  const rotatedRefreshToken = signRefreshToken({
    sub: decoded.sub,
    role: decoded.role,
    instituteId: decoded.instituteId,
    jti: crypto.randomUUID(),
  });

  setRefreshTokenCookie(response, rotatedRefreshToken);

  const body: ApiResponse<{ accessToken: string }> = {
    success: true,
    data: { accessToken },
  };
  response.status(200).json(body);
}

export async function logoutHandler(_request: Request, response: Response): Promise<void> {
  clearRefreshTokenCookie(response);
  const body: ApiResponse<{ loggedOut: true }> = {
    success: true,
    data: { loggedOut: true },
  };
  response.status(200).json(body);
}
