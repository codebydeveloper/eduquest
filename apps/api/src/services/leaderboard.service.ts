import { prisma } from '../config/prisma.js';
import { AppError } from '../middlewares/errorHandler.middleware.js';

export type LeaderboardScope = 'BATCH' | 'INSTITUTE';
export type LeaderboardPeriod = 'WEEKLY' | 'MONTHLY' | 'ALL_TIME';

/**
 * Privacy-by-design DTO (architecture §12/§13): first name and avatar only.
 * No `studentId`, no surname, no email — a `LeaderboardEntryDto` is safe to
 * show to every other student in the same scope.
 */
export interface LeaderboardEntryDto {
  rank: number;
  firstName: string;
  avatarUrl: string | null;
  xpTotal: number;
}

const LEADERBOARD_LIMIT = 50;

function firstNameOf(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? fullName;
}

function getPeriodStart(period: LeaderboardPeriod): Date | null {
  if (period === 'ALL_TIME') {
    return null;
  }

  const now = new Date();

  if (period === 'WEEKLY') {
    const dayOfWeek = now.getUTCDay();
    const daysSinceMonday = (dayOfWeek + 6) % 7;
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - daysSinceMonday));
  }

  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

/**
 * Computed live rather than read from `LeaderboardSnapshot` (see that
 * model's doc comment) — accurate at MVP scale without needing a
 * background job. `ALL_TIME` reads `StudentProfile.xpTotal` directly (the
 * cached running total); `WEEKLY`/`MONTHLY` sum `XpLog.amount` within the
 * period, which is the only place that time-boxed data actually exists.
 */
export async function getLeaderboard(
  studentUserId: string,
  scope: LeaderboardScope,
  period: LeaderboardPeriod,
): Promise<LeaderboardEntryDto[]> {
  const studentProfile = await prisma.studentProfile.findUnique({ where: { userId: studentUserId } });

  if (!studentProfile) {
    throw AppError.notFound('Student profile could not be found.');
  }

  if (scope === 'BATCH' && !studentProfile.batchId) {
    throw AppError.forbidden('You are not assigned to a batch yet.');
  }

  const scopeFilter =
    scope === 'BATCH'
      ? { instituteId: studentProfile.instituteId, batchId: studentProfile.batchId }
      : { instituteId: studentProfile.instituteId };

  if (period === 'ALL_TIME') {
    const topProfiles = await prisma.studentProfile.findMany({
      where: scopeFilter,
      orderBy: { xpTotal: 'desc' },
      take: LEADERBOARD_LIMIT,
      include: { user: true },
    });

    return topProfiles.map((profile, index) => ({
      rank: index + 1,
      firstName: firstNameOf(profile.user.name),
      avatarUrl: profile.user.avatarUrl,
      xpTotal: profile.xpTotal,
    }));
  }

  const periodStart = getPeriodStart(period);

  const grouped = await prisma.xpLog.groupBy({
    by: ['studentId'],
    where: {
      createdAt: { gte: periodStart ?? undefined },
      student: scopeFilter,
    },
    _sum: { amount: true },
    orderBy: { _sum: { amount: 'desc' } },
    take: LEADERBOARD_LIMIT,
  });

  if (grouped.length === 0) {
    return [];
  }

  const studentIds = grouped.map((row) => row.studentId);
  const profiles = await prisma.studentProfile.findMany({
    where: { id: { in: studentIds } },
    include: { user: true },
  });
  const profileById = new Map(profiles.map((profile) => [profile.id, profile]));

  const entries: LeaderboardEntryDto[] = [];

  grouped.forEach((row, index) => {
    const profile = profileById.get(row.studentId);
    if (!profile) {
      return;
    }
    entries.push({
      rank: index + 1,
      firstName: firstNameOf(profile.user.name),
      avatarUrl: profile.user.avatarUrl,
      xpTotal: row._sum.amount ?? 0,
    });
  });

  return entries;
}
