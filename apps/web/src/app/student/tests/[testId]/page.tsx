'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { AlertCircle, Clock, ListChecks } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ApiError, startAttemptRequest } from '@/lib/api-client';
import type { StartedAttempt } from '@/lib/api-client';

interface TestInstructionsPageProps {
  params: { testId: string };
}

/**
 * There is no "preview a test" endpoint — `startAttemptRequest` both starts
 * (or resumes) the attempt AND returns the test's details, and starting an
 * attempt begins the server-side clock (architecture §12: the deadline is
 * `startedAt + durationMinutes`, computed the moment the row is created).
 * So this screen deliberately shows only generic, always-true rules and
 * calls `startAttemptRequest` exclusively on the explicit "Start Test"
 * click — never on page load — otherwise simply reading the instructions
 * would burn down the timer.
 */
export default function TestInstructionsPage({ params }: TestInstructionsPageProps): JSX.Element {
  const { testId } = params;
  const router = useRouter();
  const queryClient = useQueryClient();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const startMutation = useMutation({
    mutationFn: () => startAttemptRequest(testId),
    onSuccess: (attempt: StartedAttempt) => {
      queryClient.setQueryData(['testAttempt', testId], attempt);
      router.push(`/student/tests/${testId}/attempt`);
    },
    onError: (error: unknown) => {
      setErrorMessage(
        error instanceof ApiError ? error.message : 'Something went wrong. Please try again.',
      );
    },
  });

  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="w-full max-w-md"
      >
        <Card className="flex flex-col gap-6">
          <div className="flex flex-col gap-1 text-center">
            <h1 className="font-display text-2xl font-bold text-ink">Ready to test your skills? 🎯</h1>
            <p className="text-ink-soft">Read the rules below, then start when you're ready.</p>
          </div>

          <ul className="flex flex-col gap-3">
            <li className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
              <span className="text-ink-soft">
                The timer starts the moment you tap "Start Test" and cannot be paused.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <ListChecks className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
              <span className="text-ink-soft">
                Your answers save automatically as you select them — no need to save manually.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
              <span className="text-ink-soft">
                If time runs out, your test is submitted automatically with whatever you've answered
                so far.
              </span>
            </li>
          </ul>

          {errorMessage ? (
            <p className="text-sm text-danger" role="alert">
              {errorMessage}
            </p>
          ) : null}

          <Button
            onClick={() => startMutation.mutate()}
            isLoading={startMutation.isPending}
            className="w-full"
          >
            Start Test
          </Button>
        </Card>
      </motion.div>
    </main>
  );
}
