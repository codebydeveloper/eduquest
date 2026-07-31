import 'dotenv/config';

import { z } from 'zod';

/**
 * Every environment variable the API needs, validated once at process
 * startup. Architecture §12 treats missing/weak secrets as a security bug,
 * not a config inconvenience — so this schema has no unsafe defaults for
 * anything secret, and the process refuses to start rather than run with
 * guessed or empty values.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

  PORT: z.coerce.number().int().min(1).max(65535).default(4000),

  DATABASE_URL: z
    .string()
    .min(1, 'DATABASE_URL is required.')
    .url('DATABASE_URL must be a valid PostgreSQL connection string.'),

  DIRECT_DATABASE_URL: z
    .string()
    .min(1, 'DIRECT_DATABASE_URL is required.')
    .url('DIRECT_DATABASE_URL must be a valid PostgreSQL connection string.'),

  JWT_ACCESS_SECRET: z
    .string()
    .min(32, 'JWT_ACCESS_SECRET must be at least 32 characters long.'),

  JWT_ACCESS_EXPIRES_IN: z.string().min(1).default('15m'),

  JWT_REFRESH_SECRET: z
    .string()
    .min(32, 'JWT_REFRESH_SECRET must be at least 32 characters long.'),

  JWT_REFRESH_EXPIRES_IN: z.string().min(1).default('7d'),

  BCRYPT_SALT_ROUNDS: z.coerce
    .number()
    .int()
    .min(10, 'BCRYPT_SALT_ROUNDS must be at least 10.')
    .max(15, 'BCRYPT_SALT_ROUNDS must be at most 15.')
    .default(12),

  CORS_ORIGIN: z
    .string()
    .min(1, 'CORS_ORIGIN is required (comma-separated list of allowed origins).')
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter((origin) => origin.length > 0),
    ),

  COOKIE_DOMAIN: z.string().min(1).optional(),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    const formattedIssues = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n');

    throw new Error(
      `Invalid environment configuration. Fix the following and restart:\n${formattedIssues}`,
    );
  }

  return parsed.data;
}

export const env = loadEnv();

export const isProduction = env.NODE_ENV === 'production';
export const isDevelopment = env.NODE_ENV === 'development';
export const isTest = env.NODE_ENV === 'test';
