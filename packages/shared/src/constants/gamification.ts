/**
 * Gamification constants shared between apps/api (authoritative calculations)
 * and apps/web (display). Keeping these in one place guarantees the frontend
 * can never drift from what the backend actually awards/enforces.
 */

// ---------------------------------------------------------------------------
// Tiers & Levels
// ---------------------------------------------------------------------------

export const TIERS = ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'DIAMOND'] as const;

export type Tier = (typeof TIERS)[number];

export interface LevelDefinition {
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
export const DEFAULT_LEVEL_DEFINITIONS: readonly LevelDefinition[] = [
  { level: 1, xpRequired: 0, title: 'Rookie', tier: 'BRONZE' },
  { level: 2, xpRequired: 100, title: 'Explorer', tier: 'BRONZE' },
  { level: 3, xpRequired: 250, title: 'Achiever', tier: 'SILVER' },
  { level: 4, xpRequired: 450, title: 'Scholar', tier: 'GOLD' },
  { level: 5, xpRequired: 700, title: 'Mastermind', tier: 'PLATINUM' },
];

/**
 * Resolves the highest `LevelDefinition` a student qualifies for given their
 * total XP. Shared by the backend (to persist `level`/`tier` on
 * `StudentProfile` after an XP award) and the frontend (to render the XP bar
 * without waiting on a round trip), so the two can never disagree.
 */
export function getLevelForXp(
  xpTotal: number,
  levelDefinitions: readonly LevelDefinition[] = DEFAULT_LEVEL_DEFINITIONS,
): LevelDefinition {
  const sortedAscending = [...levelDefinitions].sort((a, b) => a.level - b.level);
  const firstLevel = sortedAscending[0];

  if (!firstLevel) {
    throw new Error('getLevelForXp requires at least one LevelDefinition.');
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

/**
 * XP required to reach the next level above the given definition, or `null`
 * if it is already the highest configured level — used to render "120 / 250
 * XP to next level" style progress bars.
 */
export function getNextLevel(
  currentLevel: LevelDefinition,
  levelDefinitions: readonly LevelDefinition[] = DEFAULT_LEVEL_DEFINITIONS,
): LevelDefinition | null {
  const sortedAscending = [...levelDefinitions].sort((a, b) => a.level - b.level);
  const nextLevel = sortedAscending.find((definition) => definition.level > currentLevel.level);
  return nextLevel ?? null;
}

// ---------------------------------------------------------------------------
// XP
// ---------------------------------------------------------------------------

export const XP_SOURCES = [
  'TEST_COMPLETION',
  'STREAK_BONUS',
  'BADGE',
  'DAILY_LOGIN',
  'CHALLENGE_COMPLETION',
] as const;

export type XpSource = (typeof XP_SOURCES)[number];

export const DAILY_LOGIN_XP_REWARD = 10;
export const MIN_TEST_ATTEMPT_XP = 5;
export const HIGH_ACCURACY_BONUS_THRESHOLD_PERCENT = 90;
export const HIGH_ACCURACY_BONUS_MULTIPLIER = 1.5;

// ---------------------------------------------------------------------------
// Streaks
// ---------------------------------------------------------------------------

export const STREAK_MILESTONE_DAYS = [3, 7, 14, 30, 60, 100] as const;

export type StreakMilestoneDay = (typeof STREAK_MILESTONE_DAYS)[number];

// ---------------------------------------------------------------------------
// Challenges
// ---------------------------------------------------------------------------

export const CHALLENGE_TYPES = ['WEEKLY', 'MONTHLY'] as const;

export type ChallengeType = (typeof CHALLENGE_TYPES)[number];

export const CHALLENGE_CRITERIA_TYPES = [
  'TESTS_COMPLETED',
  'QUESTIONS_ANSWERED',
  'ACCURACY_THRESHOLD',
  'XP_EARNED',
] as const;

export type ChallengeCriteriaType = (typeof CHALLENGE_CRITERIA_TYPES)[number];

// ---------------------------------------------------------------------------
// Badges
// ---------------------------------------------------------------------------

export const BADGE_CRITERIA_TYPES = [
  'STREAK',
  'XP_MILESTONE',
  'ACCURACY',
  'TEST_COUNT',
  'CHALLENGE_COMPLETION',
] as const;

export type BadgeCriteriaType = (typeof BADGE_CRITERIA_TYPES)[number];

// ---------------------------------------------------------------------------
// Scratch Card Rewards (see architecture §5.5 and §12.9 for the full
// security model these enums back)
// ---------------------------------------------------------------------------

export const SCRATCH_CARD_STATUSES = [
  'PENDING',
  'SCRATCHED',
  'REDEEMED',
  'EXPIRED',
  'VOID',
] as const;

export type ScratchCardStatus = (typeof SCRATCH_CARD_STATUSES)[number];

export const SCRATCH_CARD_TRIGGER_SOURCES = [
  'TEST_COMPLETION',
  'STREAK_MILESTONE',
  'CHALLENGE_COMPLETION',
] as const;

export type ScratchCardTriggerSource = (typeof SCRATCH_CARD_TRIGGER_SOURCES)[number];

export const REWARD_TYPES = ['XP_BONUS', 'BADGE', 'COSMETIC', 'PHYSICAL_VOUCHER'] as const;

export type RewardType = (typeof REWARD_TYPES)[number];

export const REWARD_AUDIT_EVENT_TYPES = [
  'GENERATED',
  'SCRATCHED',
  'REDEMPTION_ATTEMPTED',
  'REDEEMED',
  'REDEMPTION_REJECTED',
  'EXPIRED',
  'VOIDED',
] as const;

export type RewardAuditEventType = (typeof REWARD_AUDIT_EVENT_TYPES)[number];

export const SCRATCH_CARD_DEFAULT_EXPIRY_DAYS = 14;
