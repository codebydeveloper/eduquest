import { z } from 'zod';

/**
 * Every database identifier in EduQuest is a UUID (architecture §5.2 — every
 * table's primary key is `UUID (PK)`), so this single schema backs every
 * `:id` route param and foreign-key field across the whole API.
 */
export const uuidSchema = z.string().uuid({ message: 'Must be a valid ID.' });

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(5, 'Email is too short.')
  .max(254, 'Email is too long.')
  .email('Must be a valid email address.');

/**
 * Validates a 10-digit Indian mobile number (no country code, matches the
 * `6` through `9` leading-digit convention used by all Indian carriers).
 * Used for both student and teacher registration.
 */
export const indianPhoneSchema = z
  .string()
  .trim()
  .regex(/^[6-9]\d{9}$/, 'Must be a valid 10-digit Indian mobile number.');

export const isoDateStringSchema = z
  .string()
  .datetime({ message: 'Must be an ISO 8601 date-time string.' });

/**
 * Shared query-parameter schema for every paginated `GET` endpoint (test
 * history, leaderboard, student lists). `z.coerce.number()` accepts the
 * string values that always arrive on a query string and converts them to
 * numbers before validation.
 */
export const paginationQuerySchema = z.object({
  page: z.coerce.number().int('Page must be a whole number.').min(1, 'Page must be at least 1.').default(1),
  pageSize: z.coerce
    .number()
    .int('Page size must be a whole number.')
    .min(1, 'Page size must be at least 1.')
    .max(100, 'Page size cannot exceed 100.')
    .default(20),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
