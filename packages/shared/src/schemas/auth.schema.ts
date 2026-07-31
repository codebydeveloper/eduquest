import { z } from 'zod';

import { emailSchema, indianPhoneSchema, uuidSchema } from './common.schema';

/**
 * Applied to every account password (architecture §12.1 requires bcrypt
 * hashing at cost ≥12 server-side; this schema enforces the client-visible
 * strength rules before a plaintext password is ever sent over the wire).
 */
const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long.')
  .max(72, 'Password must be at most 72 characters long.')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter.')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter.')
  .regex(/[0-9]/, 'Password must contain at least one number.');

const nameSchema = z
  .string()
  .trim()
  .min(2, 'Name must be at least 2 characters.')
  .max(100, 'Name must be at most 100 characters.');

export const studentRegisterSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  phone: indianPhoneSchema.optional(),
  password: passwordSchema,
  instituteId: uuidSchema,
  batchId: uuidSchema.optional(),
});

export type StudentRegisterInput = z.infer<typeof studentRegisterSchema>;

export const teacherRegisterSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  phone: indianPhoneSchema.optional(),
  password: passwordSchema,
  instituteId: uuidSchema,
  subjectSpecialization: z
    .array(z.string().trim().min(1, 'Subject name cannot be empty.'))
    .min(1, 'Select at least one subject.'),
});

export type TeacherRegisterInput = z.infer<typeof teacherRegisterSchema>;

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required.'),
});

export type LoginInput = z.infer<typeof loginSchema>;

/**
 * Used only by non-cookie clients (e.g. a future mobile app) that cannot
 * rely on the httpOnly refresh-token cookie the web app uses by default
 * (architecture §12.1) and must send the refresh token explicitly instead.
 */
export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required.'),
});

export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
