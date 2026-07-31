import type { ErrorCode } from '../constants/errors';

/**
 * The body of every failed API response. `fieldErrors` is populated when
 * `code === 'VALIDATION_ERROR'`, mapping a field path (e.g. "email") to the
 * list of Zod validation messages for that field.
 */
export interface ApiErrorBody {
  code: ErrorCode;
  message: string;
  fieldErrors?: Record<string, string[]>;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  error: ApiErrorBody;
}

/**
 * Every EduQuest API endpoint resolves to this shape. Frontend code narrows
 * on `success` to get full type safety on `data` without an unchecked cast.
 */
export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

/**
 * Used by list endpoints (test history, leaderboard, student lists) that
 * return an array alongside pagination metadata rather than a bare `data`.
 */
export interface PaginatedApiResponse<T> extends ApiSuccessResponse<T[]> {
  meta: PaginationMeta;
}
