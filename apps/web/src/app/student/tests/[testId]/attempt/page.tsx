'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { TimerRing } from '@/components/gamification/TimerRing';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ApiError, startAttemptRequest, submitAnswerRequest, submitAttemptRequest } from '@/lib/api-client';

interface TestAttemptPageProps {
  params: { testId: string };
}

export default function TestAttemptPage({ params }: TestAttemptPageProps): JSX.Element {
  const { testId } = params;
  const router = useRouter();
  const queryClient = useQueryClient();

  const {
    data: attempt,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['testAttempt', testId],
    queryFn: () => startAttemptRequest(testId),
  });

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [secondsRemaining, setSecondsRemaining] = useState<number | null>(null);
  const hasAutoSubmitted = useRef(false);

  const attemptId = attempt?.attemptId;

  /**
   * The deadline in absolute server time, plus the offset between the
   * server's clock and this device's clock at the moment the attempt was
   * fetched (architecture §12: the client's own clock is never trusted as
   * the source of truth). Every tick below re-derives "now" using that
   * offset rather than assuming this device's clock is accurate.
   */
  const deadlineMs = useMemo(() => {
    if (!attempt) return null;
    return new Date(attempt.startedAt).getTime() + attempt.durationMinutes * 60_000;
  }, [attempt]);

  const clockOffsetMs = useMemo(() => {
    if (!attempt) return 0;
    return new Date(attempt.serverNow).getTime() - Date.now();
  }, [attempt]);

  const submitMutation = useMutation({
    mutationFn: (id: string) => submitAttemptRequest(id),
    onSuccess: (result) => {
      queryClient.setQueryData(['testAttemptResult', testId], result);
      router.replace(`/student/tests/${testId}/result`);
    },
  });

  const handleSubmit = useCallback(() => {
    if (!attemptId) return;
    submitMutation.mutate(attemptId);
  }, [attemptId, submitMutation.mutate]);

  useEffect(() => {
    if (deadlineMs === null) {
      return undefined;
    }

    const tick = (): void => {
      const adjustedNow = Date.now() + clockOffsetMs;
      const remaining = Math.max(0, Math.round((deadlineMs - adjustedNow) / 1000));
      setSecondsRemaining(remaining);

      if (remaining <= 0 && !hasAutoSubmitted.current) {
        hasAutoSubmitted.current = true;
        handleSubmit();
      }
    };

    tick();
    const intervalId = setInterval(tick, 1000);
    return () => clearInterval(intervalId);
  }, [deadlineMs, clockOffsetMs, handleSubmit]);

  const answerMutation = useMutation({
    mutationFn: (input: { questionId: string; selectedOptionId: string }) => {
      if (!attemptId) {
        throw new Error('No active attempt.');
      }
      return submitAnswerRequest(attemptId, input);
    },
  });

  function selectOption(questionId: string, optionId: string): void {
    setSelectedOptions((previous) => ({ ...previous, [questionId]: optionId }));
    answerMutation.mutate({ questionId, selectedOptionId: optionId });
  }

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-paper">
        <p className="font-display text-lg font-semibold text-ink-soft">Loading your test…</p>
      </main>
    );
  }

  if (isError || !attempt) {
    const message = error instanceof ApiError ? error.message : 'This test could not be loaded.';
    return (
      <main className="flex min-h-screen items-center justify-center bg-paper px-4">
        <Card className="max-w-sm text-center">
          <p className="text-danger">{message}</p>
        </Card>
      </main>
    );
  }

  const totalQuestions = attempt.questions.length;
  const currentQuestion = attempt.questions[currentIndex];

  if (!currentQuestion) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-paper px-4">
        <Card className="max-w-sm text-center">
          <p className="text-ink-soft">This test has no questions.</p>
        </Card>
      </main>
    );
  }

  const isLastQuestion = currentIndex === totalQuestions - 1;

  return (
    <main className="min-h-screen bg-paper pb-24">
      <div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-8">
        <header className="flex items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-xl font-bold text-ink">{attempt.title}</h1>
            <p className="text-sm text-ink-soft">
              Question {currentIndex + 1} of {totalQuestions}
            </p>
          </div>
          <TimerRing
            secondsRemaining={secondsRemaining ?? attempt.durationMinutes * 60}
            totalSeconds={attempt.durationMinutes * 60}
          />
        </header>

        <motion.div
          key={currentQuestion.id}
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.25 }}
        >
          <Card className="flex flex-col gap-4">
            <p className="font-display text-lg font-semibold text-ink">{currentQuestion.text}</p>

            {currentQuestion.imageUrl ? (
              <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-ink/5">
                <Image
                  src={currentQuestion.imageUrl}
                  alt=""
                  fill
                  sizes="(max-width: 768px) 100vw, 640px"
                  className="object-contain"
                />
              </div>
            ) : null}

            <div
              className="flex flex-col gap-3"
              role="radiogroup"
              aria-label={`Answer options for question ${currentIndex + 1}`}
            >
              {currentQuestion.options.map((option) => {
                const isSelected = selectedOptions[currentQuestion.id] === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => selectOption(currentQuestion.id, option.id)}
                    className={
                      isSelected
                        ? 'rounded-2xl border-2 border-brand bg-brand/10 px-4 py-3 text-left font-semibold text-ink transition-colors'
                        : 'rounded-2xl border-2 border-ink/10 bg-white px-4 py-3 text-left text-ink transition-colors hover:border-brand/40'
                    }
                  >
                    {option.text}
                  </button>
                );
              })}
            </div>

            {answerMutation.isError ? (
              <p className="text-xs text-danger" role="alert">
                Couldn't save your answer — check your connection and try selecting it again.
              </p>
            ) : null}
          </Card>
        </motion.div>

        <div className="flex items-center justify-between gap-4">
          <Button
            type="button"
            variant="secondary"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((index) => Math.max(0, index - 1))}
          >
            Previous
          </Button>

          {isLastQuestion ? (
            <Button type="button" isLoading={submitMutation.isPending} onClick={handleSubmit}>
              Submit Test
            </Button>
          ) : (
            <Button
              type="button"
              onClick={() => setCurrentIndex((index) => Math.min(totalQuestions - 1, index + 1))}
            >
              Next
            </Button>
          )}
        </div>
      </div>
    </main>
  );
}
