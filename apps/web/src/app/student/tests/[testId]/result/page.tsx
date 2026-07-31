'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { PartyPopper, Zap } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { ScratchCardCanvas } from '@/components/gamification/ScratchCardCanvas';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ApiError, claimScratchCardRequest } from '@/lib/api-client';
import type { ClaimRewardResult, SubmittedAttemptResult } from '@/lib/api-client';

interface TestResultPageProps {
  params: { testId: string };
}

/**
 * Reads the result the attempt page cached via `queryClient.setQueryData`
 * immediately before navigating here — there is no dedicated "get result"
 * endpoint, only `submitAttemptRequest` (which the attempt page already
 * called). If this cache entry is missing (e.g. the person navigated here
 * directly rather than through a real submission), this shows an honest
 * "not found" state rather than fabricating a score.
 */
export default function TestResultPage({ params }: TestResultPageProps): JSX.Element {
  const { testId } = params;
  const queryClient = useQueryClient();
  const result = queryClient.getQueryData<SubmittedAttemptResult>(['testAttemptResult', testId]);
  const [claimResult, setClaimResult] = useState<ClaimRewardResult | null>(null);

  const claimMutation = useMutation({
    mutationFn: (scratchCardId: string) => claimScratchCardRequest(scratchCardId),
    onSuccess: (data) => setClaimResult(data),
  });

  function handleRevealed(scratchCardId: string): void {
    if (claimMutation.isPending || claimMutation.isSuccess) {
      return;
    }
    claimMutation.mutate(scratchCardId);
  }

  if (!result) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-paper px-4">
        <Card className="max-w-sm text-center">
          <p className="text-ink-soft">
            We couldn't find a recent result for this test. Head back to your dashboard to check
            your test history.
          </p>
          <Link href="/dashboard">
            <Button className="mt-4 w-full">Back to Dashboard</Button>
          </Link>
        </Card>
      </main>
    );
  }

  const scorePercent = result.totalMarks > 0 ? Math.round((result.score / result.totalMarks) * 100) : 0;
  const minutesTaken = Math.floor(result.timeTakenSeconds / 60);
  const secondsTaken = result.timeTakenSeconds % 60;
  const wasAutoSubmitted = result.status === 'AUTO_SUBMITTED';
  const tierLabel = result.tier.charAt(0) + result.tier.slice(1).toLowerCase();

  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-4 py-12">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 20 }}
        className="w-full max-w-md"
      >
        <Card className="flex flex-col items-center gap-4 text-center">
          <PartyPopper className="h-12 w-12 text-xp" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-ink">
            {wasAutoSubmitted ? "Time's up!" : 'Test complete!'}
          </h1>
          <p className="text-ink-soft">
            {wasAutoSubmitted
              ? 'Your test was automatically submitted when time ran out.'
              : 'Great job finishing your test.'}
          </p>

          <div className="grid w-full grid-cols-2 gap-4">
            <div className="rounded-2xl bg-brand/10 p-4">
              <p className="font-display text-3xl font-bold text-brand">{scorePercent}%</p>
              <p className="text-sm text-ink-soft">
                {result.score} / {result.totalMarks} marks
              </p>
            </div>
            <div className="rounded-2xl bg-ink/5 p-4">
              <p className="font-display text-3xl font-bold text-ink">{result.accuracyPercent}%</p>
              <p className="text-sm text-ink-soft">Accuracy</p>
            </div>
          </div>

          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2, type: 'spring', stiffness: 300, damping: 18 }}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-xp/10 px-4 py-3"
          >
            <Zap className="h-5 w-5 text-xp" aria-hidden="true" />
            <span className="font-display text-lg font-bold text-ink">+{result.xpEarned} XP</span>
          </motion.div>

          {result.leveledUp ? (
            <div className="flex w-full animate-pop flex-col items-center gap-1 rounded-2xl border-2 border-xp bg-xp/10 px-4 py-3">
              <span className="font-display text-sm font-bold uppercase tracking-wide text-xp-dark">
                Level Up!
              </span>
              <span className="font-display text-xl font-bold text-ink">
                Level {result.level} · {tierLabel}
              </span>
            </div>
          ) : (
            <p className="text-sm text-ink-soft">
              Now Level {result.level} · {tierLabel}
            </p>
          )}

          {result.scratchCardId ? (
            <div className="flex w-full flex-col gap-2">
              <span className="font-display text-sm font-semibold text-ink">Your Scratch Card</span>
              <ScratchCardCanvas
                onRevealed={() => handleRevealed(result.scratchCardId as string)}
                disabled={claimMutation.isPending}
              >
                <RewardRevealContent claimMutation={claimMutation} claimResult={claimResult} />
              </ScratchCardCanvas>
              {claimMutation.isError ? (
                <p className="text-sm text-danger" role="alert">
                  {claimMutation.error instanceof ApiError
                    ? claimMutation.error.message
                    : "Couldn't claim your reward. Please try again."}
                </p>
              ) : null}
            </div>
          ) : null}

          <p className="text-sm text-ink-soft">
            Time taken: {minutesTaken}m {secondsTaken}s
          </p>

          <Link href="/dashboard" className="w-full">
            <Button className="w-full">Back to Dashboard</Button>
          </Link>
        </Card>
      </motion.div>
    </main>
  );
}

function formatCosmeticLabel(value: string): string {
  return value
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

interface RewardRevealContentProps {
  claimMutation: { isPending: boolean; isError: boolean };
  claimResult: ClaimRewardResult | null;
}

/**
 * The content revealed underneath the scratch surface. Deliberately shows
 * a generic "🎁" before the card is scratched (it's invisible under the
 * canvas anyway), a loading state while the claim request is in flight
 * (there is a real network round-trip between "revealed" and "known"), and
 * only the actual reward once the claim response has arrived — never a
 * value guessed or shown before the server has confirmed it.
 */
function RewardRevealContent({ claimMutation, claimResult }: RewardRevealContentProps): JSX.Element {
  if (claimResult) {
    if (claimResult.rewardType === 'XP_BONUS' && claimResult.xpAwarded !== null) {
      return (
        <span className="font-display text-base font-bold text-white">
          +{claimResult.xpAwarded} Bonus XP! 🎉
        </span>
      );
    }
    return (
      <span className="font-display text-base font-bold text-white">
        {formatCosmeticLabel(claimResult.rewardValue)} unlocked! 🎉
      </span>
    );
  }

  if (claimMutation.isPending) {
    return <span className="font-display text-sm font-semibold text-white">Revealing…</span>;
  }

  if (claimMutation.isError) {
    return <span className="font-display text-sm font-semibold text-white">Something went wrong</span>;
  }

  return <span className="text-2xl">🎁</span>;
}
