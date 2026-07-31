import bcrypt from 'bcrypt';

import { env } from '../config/env.js';

/**
 * Hashes a plaintext password with bcrypt at the configured cost factor
 * (architecture §12.1 requires ≥12; enforced by `env.ts`'s
 * `BCRYPT_SALT_ROUNDS` validation). The plaintext value must never be
 * logged, persisted, or included in any error message — callers are
 * responsible for discarding it immediately after this call.
 */
export async function hashPassword(plainTextPassword: string): Promise<string> {
  return bcrypt.hash(plainTextPassword, env.BCRYPT_SALT_ROUNDS);
}

/**
 * Verifies a plaintext password against a stored bcrypt hash in
 * constant-time (bcrypt's `compare` is timing-safe by design), used by the
 * login flow. Returns `false` for any mismatch — never throws on a wrong
 * password, only on a malformed hash.
 */
export async function verifyPassword(
  plainTextPassword: string,
  passwordHash: string,
): Promise<boolean> {
  return bcrypt.compare(plainTextPassword, passwordHash);
}
