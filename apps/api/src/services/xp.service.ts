import {
  DEFAULT_LEVEL_DEFINITIONS,
  getLevelForXp,
  HIGH_ACCURACY_BONUS_MULTIPLIER,
  HIGH_ACCURACY_BONUS_THRESHOLD_PERCENT,
  MIN_TEST_ATTEMPT_XP,
} from '@eduquest/shared';
import type { LevelDefinition, Tier, XpSource } from '@eduquest/shared';

import { prisma } from '../config/prisma.js';

export interface AwardTestCompletionXpInput {
  /** `StudentProfile.id`, not `User.id`. */
  studentId: string;
  testAttemptId: string;
  baseXpReward: number;
  accuracyPercent: number;
}

export interface AwardedXpResult {
  amount: number;
  xpTotal: number;
  level: number;
  tier: Tier;
  leveledUp: boolean;
}

/**
 * Reads live `LevelDefinition` rows (architecture §5.4: this table, not a
 * hardcoded constant, is the real source of truth once seeded) and falls
 * back to `DEFAULT_LEVEL_DEFINITIONS` from `@eduquest/shared` only if the
 * table is empty — the same default values the architecture doc specifies,
 * not placeholder data.
 */
async function getLevelDefinitions(): Promise<LevelDefinition[]> {
  const rows = await prisma.levelDefinition.findMany({ orderBy: { level: 'asc' } });

  if (rows.length === 0) {
    return [...DEFAULT_LEVEL_DEFINITIONS];
  }

  return rows.map((row) => ({
    level: row.level,
    xpRequired: row.xpRequired,
    title: row.title,
    tier: row.tier,
  }));
}

/**
 * Computes and persists the XP earned for finishing a test, then
 * recomputes `StudentProfile.xpTotal`/`level`/`tier` using the exact same
 * `getLevelForXp` function `apps/web`'s `XPBar` uses — the frontend's
 * displayed progress and this authoritative calculation can never disagree.
 *
 * Idempotent per attempt: a second call for the same `testAttemptId` (e.g.
 * a retried request after `submitAttempt` already succeeded) finds the
 * existing `XpLog` row and returns the already-awarded amount rather than
 * awarding XP twice.
 */
export async function awardTestCompletionXp(input: AwardTestCompletionXpInput): Promise<AwardedXpResult> {
  const { studentId, testAttemptId, baseXpReward, accuracyPercent } = input;

  const existingLog = await prisma.xpLog.findFirst({
    where: { source: 'TEST_COMPLETION', refId: testAttemptId },
  });

  const studentProfile = await prisma.studentProfile.findUniqueOrThrow({
    where: { id: studentId },
  });

  if (existingLog) {
    return {
      amount: existingLog.amount,
      xpTotal: studentProfile.xpTotal,
      level: studentProfile.level,
      tier: studentProfile.tier,
      leveledUp: false,
    };
  }

  const isHighAccuracy = accuracyPercent >= HIGH_ACCURACY_BONUS_THRESHOLD_PERCENT;
  const rawAmount = isHighAccuracy
    ? Math.round(baseXpReward * HIGH_ACCURACY_BONUS_MULTIPLIER)
    : baseXpReward;
  const amount = Math.max(rawAmount, MIN_TEST_ATTEMPT_XP);

  const levelDefinitions = await getLevelDefinitions();
  const newXpTotal = studentProfile.xpTotal + amount;
  const resolvedLevel = getLevelForXp(newXpTotal, levelDefinitions);
  const leveledUp = resolvedLevel.level > studentProfile.level;

  await prisma.$transaction([
    prisma.xpLog.create({
      data: {
        studentId,
        source: 'TEST_COMPLETION',
        amount,
        refId: testAttemptId,
      },
    }),
    prisma.studentProfile.update({
      where: { id: studentId },
      data: {
        xpTotal: newXpTotal,
        level: resolvedLevel.level,
        tier: resolvedLevel.tier,
      },
    }),
  ]);

  return {
    amount,
    xpTotal: newXpTotal,
    level: resolvedLevel.level,
    tier: resolvedLevel.tier,
    leveledUp,
  };
}

export interface AwardXpInput {
  /** `StudentProfile.id`, not `User.id`. */
  studentId: string;
  source: XpSource;
  amount: number;
  refId?: string;
}

/**
 * The generic version of the XP-awarding logic above, for sources other
 * than test completion (e.g. `SCRATCH_REWARD`, used by
 * `reward.service.ts`). Deliberately does **not** replace
 * `awardTestCompletionXp` — that function's idempotency key is specifically
 * `(source: 'TEST_COMPLETION', refId: testAttemptId)`, and callers that
 * already depend on its exact behavior are untouched. This is a new,
 * additive export.
 */
export async function awardXp(input: AwardXpInput): Promise<AwardedXpResult> {
  const { studentId, source, amount, refId } = input;

  const studentProfile = await prisma.studentProfile.findUniqueOrThrow({
    where: { id: studentId },
  });

  const levelDefinitions = await getLevelDefinitions();
  const newXpTotal = studentProfile.xpTotal + amount;
  const resolvedLevel = getLevelForXp(newXpTotal, levelDefinitions);
  const leveledUp = resolvedLevel.level > studentProfile.level;

  await prisma.$transaction([
    prisma.xpLog.create({
      data: { studentId, source, amount, refId },
    }),
    prisma.studentProfile.update({
      where: { id: studentId },
      data: {
        xpTotal: newXpTotal,
        level: resolvedLevel.level,
        tier: resolvedLevel.tier,
      },
    }),
  ]);

  return {
    amount,
    xpTotal: newXpTotal,
    level: resolvedLevel.level,
    tier: resolvedLevel.tier,
    leveledUp,
  };
}
