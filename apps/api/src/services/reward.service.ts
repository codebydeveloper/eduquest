import crypto from 'node:crypto';

import { Prisma } from '@prisma/client';

import { prisma } from '../config/prisma.js';
import { AppError } from '../middlewares/errorHandler.middleware.js';
import { awardXp } from './xp.service.js';

interface RewardPoolEntry {
  type: 'XP_BONUS' | 'COSMETIC';
  value: string;
  weight: number;
}

/**
 * Reward pool for this MVP slice. `XP_BONUS.value` is the XP amount as a
 * string (parsed back to a number at claim time); `COSMETIC.value` is an
 * opaque identifier the frontend renders — there is no cosmetic catalog
 * table yet, so this is deliberately a plain string rather than a foreign
 * key to something that doesn't exist.
 */
const REWARD_POOL: readonly RewardPoolEntry[] = [
  { type: 'XP_BONUS', value: '10', weight: 50 },
  { type: 'XP_BONUS', value: '25', weight: 30 },
  { type: 'XP_BONUS', value: '50', weight: 15 },
  { type: 'COSMETIC', value: 'confetti_theme_gold', weight: 5 },
];

const TOTAL_WEIGHT = REWARD_POOL.reduce((sum, entry) => sum + entry.weight, 0);
const SCRATCH_CARD_EXPIRY_DAYS = 14;

/**
 * Picks a reward using Node's cryptographically secure RNG
 * (`crypto.randomInt`) — never `Math.random`, which is not
 * cryptographically secure and must never drive a reward outcome
 * (architecture §12.9).
 */
function pickReward(): RewardPoolEntry {
  const roll = crypto.randomInt(0, TOTAL_WEIGHT);
  let cumulative = 0;

  for (const entry of REWARD_POOL) {
    cumulative += entry.weight;
    if (roll < cumulative) {
      return entry;
    }
  }

  const lastEntry = REWARD_POOL[REWARD_POOL.length - 1];
  if (!lastEntry) {
    throw new Error('Reward pool is empty — this should be unreachable.');
  }
  return lastEntry;
}

/**
 * Cryptographically random, unguessable coupon ID — never derived from
 * `studentId`, a timestamp, or any other predictable input.
 */
function generateCouponId(): string {
  return crypto.randomBytes(16).toString('hex');
}

export interface GeneratedScratchCard {
  id: string;
  couponId: string;
  status: string;
  expiresAt: string;
}

function toGeneratedDto(card: { id: string; couponId: string; status: string; expiresAt: Date }): GeneratedScratchCard {
  return {
    id: card.id,
    couponId: card.couponId,
    status: card.status,
    expiresAt: card.expiresAt.toISOString(),
  };
}

/**
 * Generates a scratch card for a completed test attempt. Idempotent by
 * construction: `ScratchCardReward`'s `@@unique([studentId, triggerRefId])`
 * constraint means a second generation attempt for the same attempt cannot
 * succeed at the database level. This function checks first (the fast
 * path) and also catches the unique-constraint violation (`P2002`) if two
 * calls race — either way, it returns the single existing card rather than
 * creating a duplicate or throwing.
 */
export async function generateScratchCardForAttempt(
  studentId: string,
  instituteId: string,
  testAttemptId: string,
): Promise<GeneratedScratchCard> {
  const existing = await prisma.scratchCardReward.findUnique({
    where: { studentId_triggerRefId: { studentId, triggerRefId: testAttemptId } },
  });

  if (existing) {
    return toGeneratedDto(existing);
  }

  const reward = pickReward();
  const couponId = generateCouponId();
  const expiresAt = new Date(Date.now() + SCRATCH_CARD_EXPIRY_DAYS * 24 * 60 * 60 * 1000);

  try {
    const created = await prisma.scratchCardReward.create({
      data: {
        studentId,
        instituteId,
        couponId,
        triggerRefId: testAttemptId,
        rewardType: reward.type,
        rewardValue: reward.value,
        status: 'PENDING',
        expiresAt,
      },
    });

    await prisma.rewardAuditLog.create({
      data: { scratchCardId: created.id, eventType: 'GENERATED' },
    });

    return toGeneratedDto(created);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      // Lost a generation race to a concurrent request — the other request
      // already created the card. Return it rather than erroring.
      const settled = await prisma.scratchCardReward.findUniqueOrThrow({
        where: { studentId_triggerRefId: { studentId, triggerRefId: testAttemptId } },
      });
      return toGeneratedDto(settled);
    }
    throw error;
  }
}

export interface ClaimResult {
  couponId: string;
  rewardType: string;
  rewardValue: string;
  xpAwarded: number | null;
  xpTotal: number | null;
  level: number | null;
  tier: string | null;
  leveledUp: boolean;
}

async function alreadyClaimedResult(
  card: { id: string; couponId: string; rewardType: string; rewardValue: string },
  studentProfile: { xpTotal: number; level: number; tier: string },
): Promise<ClaimResult> {
  const existingXpLog = await prisma.xpLog.findFirst({
    where: { source: 'SCRATCH_REWARD', refId: card.id },
  });

  return {
    couponId: card.couponId,
    rewardType: card.rewardType,
    rewardValue: card.rewardValue,
    xpAwarded: existingXpLog?.amount ?? null,
    xpTotal: studentProfile.xpTotal,
    level: studentProfile.level,
    tier: studentProfile.tier,
    leveledUp: false,
  };
}

/**
 * Claims (reveals and applies) a scratch card. The actual state transition
 * is a single atomic, status-guarded `updateMany` — `WHERE id = ? AND
 * status = 'PENDING'` — which is what prevents a double-claim under any
 * circumstance: two simultaneous requests (a race), a page refresh that
 * resubmits the same request, or a client retry after a dropped response.
 * At most one such write can ever match a row; the other finds zero rows
 * updated and this function treats that exactly like "already claimed"
 * rather than as an error (architecture §12.9's replay/race requirement).
 */
export async function claimScratchCard(studentUserId: string, scratchCardId: string): Promise<ClaimResult> {
  const studentProfile = await prisma.studentProfile.findUnique({ where: { userId: studentUserId } });

  if (!studentProfile) {
    throw AppError.notFound('Student profile could not be found.');
  }

  const card = await prisma.scratchCardReward.findUnique({ where: { id: scratchCardId } });

  if (!card || card.studentId !== studentProfile.id) {
    throw AppError.notFound('This reward could not be found.');
  }

  if (card.status === 'CLAIMED') {
    return alreadyClaimedResult(card, studentProfile);
  }

  if (card.status === 'EXPIRED' || card.expiresAt.getTime() < Date.now()) {
    await prisma.rewardAuditLog.create({
      data: {
        scratchCardId: card.id,
        eventType: 'CLAIM_REJECTED',
        actorUserId: studentProfile.userId,
        metadata: { reason: 'expired' },
      },
    });
    throw AppError.conflict('This reward has expired.');
  }

  const transitionResult = await prisma.scratchCardReward.updateMany({
    where: { id: scratchCardId, status: 'PENDING' },
    data: { status: 'CLAIMED', claimedAt: new Date() },
  });

  if (transitionResult.count === 0) {
    // Lost the claim race to a concurrent request. The reward is safely
    // claimed exactly once either way — return that result, not an error.
    const settledCard = await prisma.scratchCardReward.findUniqueOrThrow({
      where: { id: scratchCardId },
    });
    return alreadyClaimedResult(settledCard, studentProfile);
  }

  await prisma.rewardAuditLog.create({
    data: { scratchCardId: card.id, eventType: 'CLAIMED', actorUserId: studentProfile.userId },
  });

  if (card.rewardType === 'XP_BONUS') {
    const xpAmount = Number.parseInt(card.rewardValue, 10);
    const xpResult = await awardXp({
      studentId: studentProfile.id,
      source: 'SCRATCH_REWARD',
      amount: xpAmount,
      refId: card.id,
    });

    return {
      couponId: card.couponId,
      rewardType: card.rewardType,
      rewardValue: card.rewardValue,
      xpAwarded: xpAmount,
      xpTotal: xpResult.xpTotal,
      level: xpResult.level,
      tier: xpResult.tier,
      leveledUp: xpResult.leveledUp,
    };
  }

  return {
    couponId: card.couponId,
    rewardType: card.rewardType,
    rewardValue: card.rewardValue,
    xpAwarded: null,
    xpTotal: null,
    level: null,
    tier: null,
    leveledUp: false,
  };
}

export interface RewardHistoryEntry {
  id: string;
  couponId: string;
  rewardType: string;
  rewardValue: string;
  status: string;
  createdAt: string;
  claimedAt: string | null;
}

/**
 * The student's full reward history, most recent first. Includes every
 * status (`PENDING`/`CLAIMED`/`EXPIRED`) — a student should be able to see
 * a reward they haven't scratched yet as well as ones they have.
 */
export async function listRewardHistory(studentUserId: string): Promise<RewardHistoryEntry[]> {
  const studentProfile = await prisma.studentProfile.findUnique({ where: { userId: studentUserId } });

  if (!studentProfile) {
    throw AppError.notFound('Student profile could not be found.');
  }

  const cards = await prisma.scratchCardReward.findMany({
    where: { studentId: studentProfile.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  return cards.map((card) => ({
    id: card.id,
    couponId: card.couponId,
    rewardType: card.rewardType,
    rewardValue: card.rewardValue,
    status: card.status,
    createdAt: card.createdAt.toISOString(),
    claimedAt: card.claimedAt ? card.claimedAt.toISOString() : null,
  }));
}
