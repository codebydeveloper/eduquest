'use client';

import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { RankChip } from '@/components/gamification/RankChip';
import { MobileTabBar } from '@/components/layout/MobileTabBar';
import { Card } from '@/components/ui/Card';
import { ApiError, getLeaderboardRequest } from '@/lib/api-client';
import type { LeaderboardPeriod, LeaderboardScope } from '@/lib/api-client';

const SCOPE_OPTIONS: { value: LeaderboardScope; label: string }[] = [
  { value: 'BATCH', label: 'My Batch' },
  { value: 'INSTITUTE', label: 'Institute' },
];

const PERIOD_OPTIONS: { value: LeaderboardPeriod; label: string }[] = [
  { value: 'WEEKLY', label: 'This Week' },
  { value: 'MONTHLY', label: 'This Month' },
  { value: 'ALL_TIME', label: 'All Time' },
];

const SESSION_ERROR_CODES = new Set(['UNAUTHORIZED', 'TOKEN_INVALID']);

export default function LeaderboardPage(): JSX.Element {
  const router = useRouter();
  const [scope, setScope] = useState<LeaderboardScope>('BATCH');
  const [period, setPeriod] = useState<LeaderboardPeriod>('ALL_TIME');

  const {
    data: entries,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['leaderboard', scope, period],
    queryFn: () => getLeaderboardRequest(scope, period),
  });

  useEffect(() => {
    if (isError && error instanceof ApiError && SESSION_ERROR_CODES.has(error.code)) {
      router.replace('/auth/login/student');
    }
  }, [isError, error, router]);

  return (
    <main className="min-h-screen bg-paper pb-24">
      <div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-8">
        <header>
          <h1 className="font-display text-2xl font-bold text-ink">Leaderboard 🏆</h1>
          <p className="text-ink-soft">See how you stack up against your classmates.</p>
        </header>

        <div className="flex flex-col gap-3">
          <div className="flex gap-2" role="tablist" aria-label="Leaderboard scope">
            {SCOPE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                role="tab"
                aria-selected={scope === option.value}
                onClick={() => setScope(option.value)}
                className={
                  scope === option.value
                    ? 'rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white'
                    : 'rounded-full border border-ink/10 bg-white px-4 py-2 text-sm font-semibold text-ink-soft'
                }
              >
                {option.label}
              </button>
            ))}
          </div>
          <div className="flex gap-2" role="tablist" aria-label="Leaderboard period">
            {PERIOD_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                role="tab"
                aria-selected={period === option.value}
                onClick={() => setPeriod(option.value)}
                className={
                  period === option.value
                    ? 'rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-white'
                    : 'rounded-full border border-ink/10 bg-white px-3 py-1.5 text-xs font-semibold text-ink-soft'
                }
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <p className="text-center text-ink-soft">Loading leaderboard…</p>
        ) : isError ? (
          <Card className="text-center">
            <p className="text-danger">
              {error instanceof ApiError ? error.message : "Couldn't load the leaderboard."}
            </p>
          </Card>
        ) : entries && entries.length > 0 ? (
          <div className="flex flex-col gap-3">
            {entries.map((entry, index) => (
              <motion.div
                key={`${entry.rank}-${entry.firstName}-${index}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.03, duration: 0.25 }}
              >
                <Card className="flex items-center gap-4 py-3">
                  <RankChip rank={entry.rank} />
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand/10 font-display text-sm font-bold text-brand">
                    {entry.avatarUrl ? (
                      <Image
                        src={entry.avatarUrl}
                        alt=""
                        width={40}
                        height={40}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      entry.firstName.charAt(0).toUpperCase()
                    )}
                  </div>
                  <span className="flex-1 font-display font-semibold text-ink">{entry.firstName}</span>
                  <span className="font-mono text-sm font-bold text-brand">{entry.xpTotal} XP</span>
                </Card>
              </motion.div>
            ))}
          </div>
        ) : (
          <Card className="text-center">
            <p className="text-ink-soft">
              {period === 'ALL_TIME'
                ? 'No leaderboard data yet — complete a test to get on the board!'
                : "No one has earned XP in this period yet. Be the first!"}
            </p>
          </Card>
        )}
      </div>

      <MobileTabBar />
    </main>
  );
}
