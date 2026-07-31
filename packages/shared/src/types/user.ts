import type { Role } from '../constants/roles';
import type { Tier } from '../constants/gamification';

/**
 * The identity fields present on every authenticated user regardless of
 * role. Mirrors the `User` table from architecture §5.2. Dates are ISO 8601
 * strings (not `Date` objects) since this type crosses the JSON API
 * boundary between apps/api and apps/web.
 */
export interface BaseUser {
  id: string;
  email: string;
  phone: string | null;
  role: Role;
  name: string;
  avatarUrl: string | null;
  isActive: boolean;
  instituteId: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Mirrors the `StudentProfile` table (architecture §5.2/§5.4). `tier` is
 * derived server-side from `level` via `getLevelForXp` and persisted
 * alongside it so clients never have to recompute it from `xpTotal`.
 */
export interface StudentProfileSummary {
  id: string;
  userId: string;
  instituteId: string;
  batchId: string | null;
  parentId: string | null;
  xpTotal: number;
  level: number;
  tier: Tier;
  currentStreak: number;
  longestStreak: number;
  lastActivityDate: string | null;
}

/**
 * Mirrors the `TeacherProfile` table (architecture §5.2).
 */
export interface TeacherProfileSummary {
  id: string;
  userId: string;
  instituteId: string;
  subjectSpecialization: string[];
}

/**
 * A fully authenticated student: base identity plus their gamification
 * profile. This is the shape returned by `GET /users/me` for a student.
 */
export interface AuthenticatedStudent extends BaseUser {
  role: 'STUDENT';
  studentProfile: StudentProfileSummary;
}

/**
 * A fully authenticated teacher: base identity plus their teaching profile.
 * This is the shape returned by `GET /users/me` for a teacher.
 */
export interface AuthenticatedTeacher extends BaseUser {
  role: 'TEACHER';
  teacherProfile: TeacherProfileSummary;
}

/**
 * Discriminated union over `role`, so consuming code (frontend components,
 * backend guards) can narrow with a single `if (user.role === 'STUDENT')`
 * check and get full type safety on the role-specific profile that follows.
 */
export type AuthenticatedUser = AuthenticatedStudent | AuthenticatedTeacher;

/**
 * The decoded shape of a JWT access token payload (architecture §5.3,
 * §12.1). `instituteId` travels inside the token itself so every downstream
 * middleware and query can enforce tenant scoping without an extra
 * database lookup on every request.
 */
export interface JwtAccessTokenPayload {
  sub: string;
  role: Role;
  instituteId: string;
  iat: number;
  exp: number;
}
