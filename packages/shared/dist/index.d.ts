import { z } from 'zod';

/**
 * Canonical set of user roles across the entire EduQuest platform.
 *
 * ADMIN and PARENT are reserved for future phases (Admin Panel, Parent Portal)
 * per the architecture's multi-tenant, future-ready design — they are included
 * now so the `Role` type, database enums, and JWT payloads never need to widen
 * later, only the features that consume them need to be built.
 */
declare const ROLES: readonly ["STUDENT", "TEACHER", "ADMIN", "PARENT"];
type Role = (typeof ROLES)[number];
/**
 * Human-readable labels for each role, used in UI copy (e.g. profile screens,
 * admin user lists) so role strings are never hard-coded or duplicated.
 */
declare const ROLE_LABELS: Record<Role, string>;
/**
 * The post-login landing route for each role. Consumed by the frontend
 * auth flow to redirect a user to the correct dashboard immediately after
 * `POST /auth/login` resolves, without hard-coding role checks at every
 * call site.
 */
declare const ROLE_HOME_ROUTE: Record<Role, string>;
/**
 * Type guard for narrowing an unknown string (e.g. a JWT claim decoded from
 * a token, or a value read from a request body) into a valid `Role`. Used at
 * every trust boundary instead of an unchecked cast.
 */
declare function isRole(value: string): value is Role;

/**
 * Gamification constants shared between apps/api (authoritative calculations)
 * and apps/web (display). Keeping these in one place guarantees the frontend
 * can never drift from what the backend actually awards/enforces.
 */
declare const TIERS: readonly ["BRONZE", "SILVER", "GOLD", "PLATINUM", "DIAMOND"];
type Tier = (typeof TIERS)[number];
interface LevelDefinition {
    level: number;
    xpRequired: number;
    title: string;
    tier: Tier;
}
/**
 * Default seed data for the `LevelDefinition` database table (see
 * architecture §5.4). This is the fallback used until an admin panel
 * overrides it with live data fetched from `GET /gamification/levels` —
 * the app must never hard-code these values anywhere else.
 */
declare const DEFAULT_LEVEL_DEFINITIONS: readonly LevelDefinition[];
/**
 * Resolves the highest `LevelDefinition` a student qualifies for given their
 * total XP. Shared by the backend (to persist `level`/`tier` on
 * `StudentProfile` after an XP award) and the frontend (to render the XP bar
 * without waiting on a round trip), so the two can never disagree.
 */
declare function getLevelForXp(xpTotal: number, levelDefinitions?: readonly LevelDefinition[]): LevelDefinition;
/**
 * XP required to reach the next level above the given definition, or `null`
 * if it is already the highest configured level — used to render "120 / 250
 * XP to next level" style progress bars.
 */
declare function getNextLevel(currentLevel: LevelDefinition, levelDefinitions?: readonly LevelDefinition[]): LevelDefinition | null;
declare const XP_SOURCES: readonly ["TEST_COMPLETION", "STREAK_BONUS", "BADGE", "DAILY_LOGIN", "CHALLENGE_COMPLETION"];
type XpSource = (typeof XP_SOURCES)[number];
declare const DAILY_LOGIN_XP_REWARD = 10;
declare const MIN_TEST_ATTEMPT_XP = 5;
declare const HIGH_ACCURACY_BONUS_THRESHOLD_PERCENT = 90;
declare const HIGH_ACCURACY_BONUS_MULTIPLIER = 1.5;
declare const STREAK_MILESTONE_DAYS: readonly [3, 7, 14, 30, 60, 100];
type StreakMilestoneDay = (typeof STREAK_MILESTONE_DAYS)[number];
declare const CHALLENGE_TYPES: readonly ["WEEKLY", "MONTHLY"];
type ChallengeType = (typeof CHALLENGE_TYPES)[number];
declare const CHALLENGE_CRITERIA_TYPES: readonly ["TESTS_COMPLETED", "QUESTIONS_ANSWERED", "ACCURACY_THRESHOLD", "XP_EARNED"];
type ChallengeCriteriaType = (typeof CHALLENGE_CRITERIA_TYPES)[number];
declare const BADGE_CRITERIA_TYPES: readonly ["STREAK", "XP_MILESTONE", "ACCURACY", "TEST_COUNT", "CHALLENGE_COMPLETION"];
type BadgeCriteriaType = (typeof BADGE_CRITERIA_TYPES)[number];
declare const SCRATCH_CARD_STATUSES: readonly ["PENDING", "SCRATCHED", "REDEEMED", "EXPIRED", "VOID"];
type ScratchCardStatus = (typeof SCRATCH_CARD_STATUSES)[number];
declare const SCRATCH_CARD_TRIGGER_SOURCES: readonly ["TEST_COMPLETION", "STREAK_MILESTONE", "CHALLENGE_COMPLETION"];
type ScratchCardTriggerSource = (typeof SCRATCH_CARD_TRIGGER_SOURCES)[number];
declare const REWARD_TYPES: readonly ["XP_BONUS", "BADGE", "COSMETIC", "PHYSICAL_VOUCHER"];
type RewardType = (typeof REWARD_TYPES)[number];
declare const REWARD_AUDIT_EVENT_TYPES: readonly ["GENERATED", "SCRATCHED", "REDEMPTION_ATTEMPTED", "REDEEMED", "REDEMPTION_REJECTED", "EXPIRED", "VOIDED"];
type RewardAuditEventType = (typeof REWARD_AUDIT_EVENT_TYPES)[number];
declare const SCRATCH_CARD_DEFAULT_EXPIRY_DAYS = 14;

/**
 * Canonical set of error codes returned by the EduQuest API. Every error
 * response body uses one of these codes (see `ApiErrorResponse` in
 * `types/api.ts`) instead of a raw HTTP status or a free-text string, so
 * the frontend can branch on error type reliably (e.g. show a "session
 * expired" modal on `TOKEN_EXPIRED` vs. a generic toast on `INTERNAL_ERROR`)
 * without parsing messages.
 */
declare const ERROR_CODES: readonly ["VALIDATION_ERROR", "UNAUTHORIZED", "FORBIDDEN", "NOT_FOUND", "CONFLICT", "RATE_LIMITED", "INTERNAL_ERROR", "TOKEN_EXPIRED", "TOKEN_INVALID", "REFRESH_TOKEN_REUSED"];
type ErrorCode = (typeof ERROR_CODES)[number];
/**
 * The backend's centralized error handler (architecture §12.7) uses this map
 * to resolve the correct HTTP status for a given `ErrorCode`, so status
 * codes are never chosen ad hoc at individual call sites.
 */
declare const ERROR_HTTP_STATUS: Record<ErrorCode, number>;

/**
 * The identity fields present on every authenticated user regardless of
 * role. Mirrors the `User` table from architecture §5.2. Dates are ISO 8601
 * strings (not `Date` objects) since this type crosses the JSON API
 * boundary between apps/api and apps/web.
 */
interface BaseUser {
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
interface StudentProfileSummary {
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
interface TeacherProfileSummary {
    id: string;
    userId: string;
    instituteId: string;
    subjectSpecialization: string[];
}
/**
 * A fully authenticated student: base identity plus their gamification
 * profile. This is the shape returned by `GET /users/me` for a student.
 */
interface AuthenticatedStudent extends BaseUser {
    role: 'STUDENT';
    studentProfile: StudentProfileSummary;
}
/**
 * A fully authenticated teacher: base identity plus their teaching profile.
 * This is the shape returned by `GET /users/me` for a teacher.
 */
interface AuthenticatedTeacher extends BaseUser {
    role: 'TEACHER';
    teacherProfile: TeacherProfileSummary;
}
/**
 * Discriminated union over `role`, so consuming code (frontend components,
 * backend guards) can narrow with a single `if (user.role === 'STUDENT')`
 * check and get full type safety on the role-specific profile that follows.
 */
type AuthenticatedUser = AuthenticatedStudent | AuthenticatedTeacher;
/**
 * The decoded shape of a JWT access token payload (architecture §5.3,
 * §12.1). `instituteId` travels inside the token itself so every downstream
 * middleware and query can enforce tenant scoping without an extra
 * database lookup on every request.
 */
interface JwtAccessTokenPayload {
    sub: string;
    role: Role;
    instituteId: string;
    iat: number;
    exp: number;
}

/**
 * The body of every failed API response. `fieldErrors` is populated when
 * `code === 'VALIDATION_ERROR'`, mapping a field path (e.g. "email") to the
 * list of Zod validation messages for that field.
 */
interface ApiErrorBody {
    code: ErrorCode;
    message: string;
    fieldErrors?: Record<string, string[]>;
}
interface ApiSuccessResponse<T> {
    success: true;
    data: T;
}
interface ApiErrorResponse {
    success: false;
    error: ApiErrorBody;
}
/**
 * Every EduQuest API endpoint resolves to this shape. Frontend code narrows
 * on `success` to get full type safety on `data` without an unchecked cast.
 */
type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;
interface PaginationMeta {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
}
/**
 * Used by list endpoints (test history, leaderboard, student lists) that
 * return an array alongside pagination metadata rather than a bare `data`.
 */
interface PaginatedApiResponse<T> extends ApiSuccessResponse<T[]> {
    meta: PaginationMeta;
}

/**
 * Every database identifier in EduQuest is a UUID (architecture §5.2 — every
 * table's primary key is `UUID (PK)`), so this single schema backs every
 * `:id` route param and foreign-key field across the whole API.
 */
declare const uuidSchema: z.ZodString;
declare const emailSchema: z.ZodString;
/**
 * Validates a 10-digit Indian mobile number (no country code, matches the
 * `6` through `9` leading-digit convention used by all Indian carriers).
 * Used for both student and teacher registration.
 */
declare const indianPhoneSchema: z.ZodString;
declare const isoDateStringSchema: z.ZodString;
/**
 * Shared query-parameter schema for every paginated `GET` endpoint (test
 * history, leaderboard, student lists). `z.coerce.number()` accepts the
 * string values that always arrive on a query string and converts them to
 * numbers before validation.
 */
declare const paginationQuerySchema: z.ZodObject<{
    page: z.ZodDefault<z.ZodNumber>;
    pageSize: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    page: number;
    pageSize: number;
}, {
    page?: number | undefined;
    pageSize?: number | undefined;
}>;
type PaginationQuery = z.infer<typeof paginationQuerySchema>;

declare const studentRegisterSchema: z.ZodObject<{
    name: z.ZodString;
    email: z.ZodString;
    phone: z.ZodOptional<z.ZodString>;
    password: z.ZodString;
    instituteId: z.ZodString;
    batchId: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    name: string;
    email: string;
    password: string;
    instituteId: string;
    phone?: string | undefined;
    batchId?: string | undefined;
}, {
    name: string;
    email: string;
    password: string;
    instituteId: string;
    phone?: string | undefined;
    batchId?: string | undefined;
}>;
type StudentRegisterInput = z.infer<typeof studentRegisterSchema>;
declare const teacherRegisterSchema: z.ZodObject<{
    name: z.ZodString;
    email: z.ZodString;
    phone: z.ZodOptional<z.ZodString>;
    password: z.ZodString;
    instituteId: z.ZodString;
    subjectSpecialization: z.ZodArray<z.ZodString, "many">;
}, "strip", z.ZodTypeAny, {
    name: string;
    email: string;
    password: string;
    instituteId: string;
    subjectSpecialization: string[];
    phone?: string | undefined;
}, {
    name: string;
    email: string;
    password: string;
    instituteId: string;
    subjectSpecialization: string[];
    phone?: string | undefined;
}>;
type TeacherRegisterInput = z.infer<typeof teacherRegisterSchema>;
declare const loginSchema: z.ZodObject<{
    email: z.ZodString;
    password: z.ZodString;
}, "strip", z.ZodTypeAny, {
    email: string;
    password: string;
}, {
    email: string;
    password: string;
}>;
type LoginInput = z.infer<typeof loginSchema>;
/**
 * Used only by non-cookie clients (e.g. a future mobile app) that cannot
 * rely on the httpOnly refresh-token cookie the web app uses by default
 * (architecture §12.1) and must send the refresh token explicitly instead.
 */
declare const refreshTokenSchema: z.ZodObject<{
    refreshToken: z.ZodString;
}, "strip", z.ZodTypeAny, {
    refreshToken: string;
}, {
    refreshToken: string;
}>;
type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;

export { type ApiErrorBody, type ApiErrorResponse, type ApiResponse, type ApiSuccessResponse, type AuthenticatedStudent, type AuthenticatedTeacher, type AuthenticatedUser, BADGE_CRITERIA_TYPES, type BadgeCriteriaType, type BaseUser, CHALLENGE_CRITERIA_TYPES, CHALLENGE_TYPES, type ChallengeCriteriaType, type ChallengeType, DAILY_LOGIN_XP_REWARD, DEFAULT_LEVEL_DEFINITIONS, ERROR_CODES, ERROR_HTTP_STATUS, type ErrorCode, HIGH_ACCURACY_BONUS_MULTIPLIER, HIGH_ACCURACY_BONUS_THRESHOLD_PERCENT, type JwtAccessTokenPayload, type LevelDefinition, type LoginInput, MIN_TEST_ATTEMPT_XP, type PaginatedApiResponse, type PaginationMeta, type PaginationQuery, REWARD_AUDIT_EVENT_TYPES, REWARD_TYPES, ROLES, ROLE_HOME_ROUTE, ROLE_LABELS, type RefreshTokenInput, type RewardAuditEventType, type RewardType, type Role, SCRATCH_CARD_DEFAULT_EXPIRY_DAYS, SCRATCH_CARD_STATUSES, SCRATCH_CARD_TRIGGER_SOURCES, STREAK_MILESTONE_DAYS, type ScratchCardStatus, type ScratchCardTriggerSource, type StreakMilestoneDay, type StudentProfileSummary, type StudentRegisterInput, TIERS, type TeacherProfileSummary, type TeacherRegisterInput, type Tier, XP_SOURCES, type XpSource, emailSchema, getLevelForXp, getNextLevel, indianPhoneSchema, isRole, isoDateStringSchema, loginSchema, paginationQuerySchema, refreshTokenSchema, studentRegisterSchema, teacherRegisterSchema, uuidSchema };
