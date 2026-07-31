/**
 * Canonical set of error codes returned by the EduQuest API. Every error
 * response body uses one of these codes (see `ApiErrorResponse` in
 * `types/api.ts`) instead of a raw HTTP status or a free-text string, so
 * the frontend can branch on error type reliably (e.g. show a "session
 * expired" modal on `TOKEN_EXPIRED` vs. a generic toast on `INTERNAL_ERROR`)
 * without parsing messages.
 */
export const ERROR_CODES = [
  'VALIDATION_ERROR',
  'UNAUTHORIZED',
  'FORBIDDEN',
  'NOT_FOUND',
  'CONFLICT',
  'RATE_LIMITED',
  'INTERNAL_ERROR',
  'TOKEN_EXPIRED',
  'TOKEN_INVALID',
  'REFRESH_TOKEN_REUSED',
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

/**
 * The backend's centralized error handler (architecture §12.7) uses this map
 * to resolve the correct HTTP status for a given `ErrorCode`, so status
 * codes are never chosen ad hoc at individual call sites.
 */
export const ERROR_HTTP_STATUS: Record<ErrorCode, number> = {
  VALIDATION_ERROR: 422,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
  TOKEN_EXPIRED: 401,
  TOKEN_INVALID: 401,
  REFRESH_TOKEN_REUSED: 401,
};
