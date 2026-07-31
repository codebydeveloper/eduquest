// src/constants/roles.ts
var ROLES = ["STUDENT", "TEACHER", "ADMIN", "PARENT"];
var ROLE_LABELS = {
  STUDENT: "Student",
  TEACHER: "Teacher",
  ADMIN: "Admin",
  PARENT: "Parent"
};
var ROLE_HOME_ROUTE = {
  STUDENT: "/dashboard",
  TEACHER: "/teacher/dashboard",
  ADMIN: "/admin/dashboard",
  PARENT: "/parent/dashboard"
};
function isRole(value) {
  return ROLES.includes(value);
}

// src/constants/gamification.ts
var TIERS = ["BRONZE", "SILVER", "GOLD", "PLATINUM", "DIAMOND"];
var DEFAULT_LEVEL_DEFINITIONS = [
  { level: 1, xpRequired: 0, title: "Rookie", tier: "BRONZE" },
  { level: 2, xpRequired: 100, title: "Explorer", tier: "BRONZE" },
  { level: 3, xpRequired: 250, title: "Achiever", tier: "SILVER" },
  { level: 4, xpRequired: 450, title: "Scholar", tier: "GOLD" },
  { level: 5, xpRequired: 700, title: "Mastermind", tier: "PLATINUM" }
];
function getLevelForXp(xpTotal, levelDefinitions = DEFAULT_LEVEL_DEFINITIONS) {
  const sortedAscending = [...levelDefinitions].sort((a, b) => a.level - b.level);
  const firstLevel = sortedAscending[0];
  if (!firstLevel) {
    throw new Error("getLevelForXp requires at least one LevelDefinition.");
  }
  let resolved = firstLevel;
  for (const definition of sortedAscending) {
    if (xpTotal >= definition.xpRequired) {
      resolved = definition;
    } else {
      break;
    }
  }
  return resolved;
}
function getNextLevel(currentLevel, levelDefinitions = DEFAULT_LEVEL_DEFINITIONS) {
  const sortedAscending = [...levelDefinitions].sort((a, b) => a.level - b.level);
  const nextLevel = sortedAscending.find((definition) => definition.level > currentLevel.level);
  return nextLevel ?? null;
}
var XP_SOURCES = [
  "TEST_COMPLETION",
  "STREAK_BONUS",
  "BADGE",
  "DAILY_LOGIN",
  "CHALLENGE_COMPLETION"
];
var DAILY_LOGIN_XP_REWARD = 10;
var MIN_TEST_ATTEMPT_XP = 5;
var HIGH_ACCURACY_BONUS_THRESHOLD_PERCENT = 90;
var HIGH_ACCURACY_BONUS_MULTIPLIER = 1.5;
var STREAK_MILESTONE_DAYS = [3, 7, 14, 30, 60, 100];
var CHALLENGE_TYPES = ["WEEKLY", "MONTHLY"];
var CHALLENGE_CRITERIA_TYPES = [
  "TESTS_COMPLETED",
  "QUESTIONS_ANSWERED",
  "ACCURACY_THRESHOLD",
  "XP_EARNED"
];
var BADGE_CRITERIA_TYPES = [
  "STREAK",
  "XP_MILESTONE",
  "ACCURACY",
  "TEST_COUNT",
  "CHALLENGE_COMPLETION"
];
var SCRATCH_CARD_STATUSES = [
  "PENDING",
  "SCRATCHED",
  "REDEEMED",
  "EXPIRED",
  "VOID"
];
var SCRATCH_CARD_TRIGGER_SOURCES = [
  "TEST_COMPLETION",
  "STREAK_MILESTONE",
  "CHALLENGE_COMPLETION"
];
var REWARD_TYPES = ["XP_BONUS", "BADGE", "COSMETIC", "PHYSICAL_VOUCHER"];
var REWARD_AUDIT_EVENT_TYPES = [
  "GENERATED",
  "SCRATCHED",
  "REDEMPTION_ATTEMPTED",
  "REDEEMED",
  "REDEMPTION_REJECTED",
  "EXPIRED",
  "VOIDED"
];
var SCRATCH_CARD_DEFAULT_EXPIRY_DAYS = 14;

// src/constants/errors.ts
var ERROR_CODES = [
  "VALIDATION_ERROR",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "RATE_LIMITED",
  "INTERNAL_ERROR",
  "TOKEN_EXPIRED",
  "TOKEN_INVALID",
  "REFRESH_TOKEN_REUSED"
];
var ERROR_HTTP_STATUS = {
  VALIDATION_ERROR: 422,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
  TOKEN_EXPIRED: 401,
  TOKEN_INVALID: 401,
  REFRESH_TOKEN_REUSED: 401
};

// src/schemas/common.schema.ts
import { z } from "zod";
var uuidSchema = z.string().uuid({ message: "Must be a valid ID." });
var emailSchema = z.string().trim().toLowerCase().min(5, "Email is too short.").max(254, "Email is too long.").email("Must be a valid email address.");
var indianPhoneSchema = z.string().trim().regex(/^[6-9]\d{9}$/, "Must be a valid 10-digit Indian mobile number.");
var isoDateStringSchema = z.string().datetime({ message: "Must be an ISO 8601 date-time string." });
var paginationQuerySchema = z.object({
  page: z.coerce.number().int("Page must be a whole number.").min(1, "Page must be at least 1.").default(1),
  pageSize: z.coerce.number().int("Page size must be a whole number.").min(1, "Page size must be at least 1.").max(100, "Page size cannot exceed 100.").default(20)
});

// src/schemas/auth.schema.ts
import { z as z2 } from "zod";
var passwordSchema = z2.string().min(8, "Password must be at least 8 characters long.").max(72, "Password must be at most 72 characters long.").regex(/[a-z]/, "Password must contain at least one lowercase letter.").regex(/[A-Z]/, "Password must contain at least one uppercase letter.").regex(/[0-9]/, "Password must contain at least one number.");
var nameSchema = z2.string().trim().min(2, "Name must be at least 2 characters.").max(100, "Name must be at most 100 characters.");
var studentRegisterSchema = z2.object({
  name: nameSchema,
  email: emailSchema,
  phone: indianPhoneSchema.optional(),
  password: passwordSchema,
  instituteId: uuidSchema,
  batchId: uuidSchema.optional()
});
var teacherRegisterSchema = z2.object({
  name: nameSchema,
  email: emailSchema,
  phone: indianPhoneSchema.optional(),
  password: passwordSchema,
  instituteId: uuidSchema,
  subjectSpecialization: z2.array(z2.string().trim().min(1, "Subject name cannot be empty.")).min(1, "Select at least one subject.")
});
var loginSchema = z2.object({
  email: emailSchema,
  password: z2.string().min(1, "Password is required.")
});
var refreshTokenSchema = z2.object({
  refreshToken: z2.string().min(1, "Refresh token is required.")
});
export {
  BADGE_CRITERIA_TYPES,
  CHALLENGE_CRITERIA_TYPES,
  CHALLENGE_TYPES,
  DAILY_LOGIN_XP_REWARD,
  DEFAULT_LEVEL_DEFINITIONS,
  ERROR_CODES,
  ERROR_HTTP_STATUS,
  HIGH_ACCURACY_BONUS_MULTIPLIER,
  HIGH_ACCURACY_BONUS_THRESHOLD_PERCENT,
  MIN_TEST_ATTEMPT_XP,
  REWARD_AUDIT_EVENT_TYPES,
  REWARD_TYPES,
  ROLES,
  ROLE_HOME_ROUTE,
  ROLE_LABELS,
  SCRATCH_CARD_DEFAULT_EXPIRY_DAYS,
  SCRATCH_CARD_STATUSES,
  SCRATCH_CARD_TRIGGER_SOURCES,
  STREAK_MILESTONE_DAYS,
  TIERS,
  XP_SOURCES,
  emailSchema,
  getLevelForXp,
  getNextLevel,
  indianPhoneSchema,
  isRole,
  isoDateStringSchema,
  loginSchema,
  paginationQuerySchema,
  refreshTokenSchema,
  studentRegisterSchema,
  teacherRegisterSchema,
  uuidSchema
};
