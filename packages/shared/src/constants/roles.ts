/**
 * Canonical set of user roles across the entire EduQuest platform.
 *
 * ADMIN and PARENT are reserved for future phases (Admin Panel, Parent Portal)
 * per the architecture's multi-tenant, future-ready design — they are included
 * now so the `Role` type, database enums, and JWT payloads never need to widen
 * later, only the features that consume them need to be built.
 */
export const ROLES = ['STUDENT', 'TEACHER', 'ADMIN', 'PARENT'] as const;

export type Role = (typeof ROLES)[number];

/**
 * Human-readable labels for each role, used in UI copy (e.g. profile screens,
 * admin user lists) so role strings are never hard-coded or duplicated.
 */
export const ROLE_LABELS: Record<Role, string> = {
  STUDENT: 'Student',
  TEACHER: 'Teacher',
  ADMIN: 'Admin',
  PARENT: 'Parent',
};

/**
 * The post-login landing route for each role. Consumed by the frontend
 * auth flow to redirect a user to the correct dashboard immediately after
 * `POST /auth/login` resolves, without hard-coding role checks at every
 * call site.
 */
export const ROLE_HOME_ROUTE: Record<Role, string> = {
  STUDENT: '/dashboard',
  TEACHER: '/teacher/dashboard',
  ADMIN: '/admin/dashboard',
  PARENT: '/parent/dashboard',
};

/**
 * Type guard for narrowing an unknown string (e.g. a JWT claim decoded from
 * a token, or a value read from a request body) into a valid `Role`. Used at
 * every trust boundary instead of an unchecked cast.
 */
export function isRole(value: string): value is Role {
  return (ROLES as readonly string[]).includes(value);
}
