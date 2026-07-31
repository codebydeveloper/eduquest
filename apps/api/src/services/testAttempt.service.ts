import { z } from 'zod';

import type { Tier } from '@eduquest/shared';

import { prisma } from '../config/prisma.js';
import { AppError } from '../middlewares/errorHandler.middleware.js';
import { generateScratchCardForAttempt } from './reward.service.js';
import { awardTestCompletionXp } from './xp.service.js';

export const submitAnswerSchema = z.object({
  questionId: z.string().uuid('Must be a valid question.'),
  selectedOptionId: z.string().uuid('Must be a valid option.'),
});

export type SubmitAnswerInput = z.infer<typeof submitAnswerSchema>;

export interface AttemptOptionDto {
  id: string;
  text: string;
}

export interface AttemptQuestionDto {
  id: string;
  text: string;
  imageUrl: string | null;
  marks: number;
  options: AttemptOptionDto[];
}

/**
 * Everything the test-taking screen needs — and nothing more.
 * `AttemptOptionDto` deliberately has no `isCorrect` field: the answer key
 * is never sent to the client while an attempt is in progress (architecture
 * §12.6). `serverNow` lets the client compute an accurate remaining-time
 * countdown even when resuming an attempt that was already running.
 */
export interface StartedAttemptDto {
  attemptId: string;
  testId: string;
  title: string;
  durationMinutes: number;
  startedAt: string;
  serverNow: string;
  questions: AttemptQuestionDto[];
}

export interface SubmittedAttemptResultDto {
  attemptId: string;
  status: string;
  score: number;
  totalMarks: number;
  accuracyPercent: number;
  timeTakenSeconds: number;
  xpEarned: number;
  level: number;
  tier: Tier;
  leveledUp: boolean;
  scratchCardId: string | null;
}

/**
 * Starts (or resumes) a student's attempt at a published test. Idempotent:
 * a second call while an attempt is already `IN_PROGRESS` returns that same
 * attempt rather than creating a duplicate, so a page refresh mid-test
 * never resets the clock.
 */
export async function startAttempt(studentUserId: string, testId: string): Promise<StartedAttemptDto> {
  const studentProfile = await prisma.studentProfile.findUnique({ where: { userId: studentUserId } });

  if (!studentProfile) {
    throw AppError.notFound('Student profile could not be found.');
  }

  const test = await prisma.test.findFirst({
    where: { id: testId, instituteId: studentProfile.instituteId },
    include: {
      questions: {
        orderBy: { order: 'asc' },
        include: { options: { orderBy: { order: 'asc' } } },
      },
    },
  });

  if (!test) {
    throw AppError.notFound('This test could not be found.');
  }

  if (test.status !== 'PUBLISHED') {
    throw AppError.forbidden('This test is not currently available.');
  }

  if (test.batchId && test.batchId !== studentProfile.batchId) {
    throw AppError.forbidden('This test is not assigned to your batch.');
  }

  const existingAttempt = await prisma.testAttempt.findFirst({
    where: { studentId: studentProfile.id, testId: test.id, status: 'IN_PROGRESS' },
  });

  const totalMarks = test.questions.reduce((sum, question) => sum + question.marks, 0);

  const attempt =
    existingAttempt ??
    (await prisma.testAttempt.create({
      data: {
        studentId: studentProfile.id,
        testId: test.id,
        totalMarks,
        status: 'IN_PROGRESS',
      },
    }));

  return {
    attemptId: attempt.id,
    testId: test.id,
    title: test.title,
    durationMinutes: test.durationMinutes,
    startedAt: attempt.startedAt.toISOString(),
    serverNow: new Date().toISOString(),
    questions: test.questions.map((question) => ({
      id: question.id,
      text: question.text,
      imageUrl: question.imageUrl,
      marks: question.marks,
      options: question.options.map((option) => ({ id: option.id, text: option.text })),
    })),
  };
}

/**
 * Records (or changes) the student's selected option for one question.
 * Re-verifies the server-side deadline independently of whatever the
 * client's on-screen timer shows (architecture §12: the client timer is
 * cosmetic only) and snapshots `isCorrect` from the authoritative `Option`
 * row at answer time — never trusted from the client, never recomputed
 * later from a question that might since have been edited.
 */
export async function submitAnswer(
  studentUserId: string,
  attemptId: string,
  input: SubmitAnswerInput,
): Promise<{ saved: true }> {
  const studentProfile = await prisma.studentProfile.findUnique({ where: { userId: studentUserId } });

  if (!studentProfile) {
    throw AppError.notFound('Student profile could not be found.');
  }

  const attempt = await prisma.testAttempt.findFirst({
    where: { id: attemptId, studentId: studentProfile.id },
    include: { test: true },
  });

  if (!attempt) {
    throw AppError.notFound('Test attempt could not be found.');
  }

  if (attempt.status !== 'IN_PROGRESS') {
    throw AppError.forbidden('This test attempt has already been submitted.');
  }

  const deadline = new Date(attempt.startedAt.getTime() + attempt.test.durationMinutes * 60_000);
  if (new Date() > deadline) {
    throw AppError.forbidden('Time is up for this test. Please submit your attempt.');
  }

  const question = await prisma.question.findFirst({
    where: { id: input.questionId, testId: attempt.testId },
    include: { options: true },
  });

  if (!question) {
    throw AppError.notFound('Question could not be found on this test.');
  }

  const selectedOption = question.options.find((option) => option.id === input.selectedOptionId);

  if (!selectedOption) {
    throw AppError.notFound('Selected option could not be found on this question.');
  }

  await prisma.answerLog.upsert({
    where: { testAttemptId_questionId: { testAttemptId: attempt.id, questionId: question.id } },
    create: {
      testAttemptId: attempt.id,
      questionId: question.id,
      selectedOptionId: selectedOption.id,
      isCorrect: selectedOption.isCorrect,
    },
    update: {
      selectedOptionId: selectedOption.id,
      isCorrect: selectedOption.isCorrect,
    },
  });

  return { saved: true };
}

/**
 * Finalizes an attempt: computes `score`/`accuracyPercent` server-side from
 * the `AnswerLog` rows already saved (never from anything the client sends
 * at submit time), and marks the attempt `AUTO_SUBMITTED` rather than
 * `SUBMITTED` if the server-computed deadline had already passed by the
 * time this request arrived. On a fresh submission, awards XP via
 * `xp.service.ts`'s `awardTestCompletionXp`, persists it onto
 * `TestAttempt.xpEarned`, and generates a scratch card reward via
 * `reward.service.ts`. Idempotent — calling this again on an
 * already-submitted attempt returns the existing result (including the
 * already-awarded XP and the same `scratchCardId`, never a second card)
 * instead of re-scoring, re-awarding, or erroring, so a retried request is
 * always safe.
 */
export async function submitAttempt(studentUserId: string, attemptId: string): Promise<SubmittedAttemptResultDto> {
  const studentProfile = await prisma.studentProfile.findUnique({ where: { userId: studentUserId } });

  if (!studentProfile) {
    throw AppError.notFound('Student profile could not be found.');
  }

  const attempt = await prisma.testAttempt.findFirst({
    where: { id: attemptId, studentId: studentProfile.id },
    include: { test: { include: { questions: true } }, answers: true },
  });

  if (!attempt) {
    throw AppError.notFound('Test attempt could not be found.');
  }

  if (attempt.status !== 'IN_PROGRESS') {
    const existingCard = await prisma.scratchCardReward.findUnique({
      where: { studentId_triggerRefId: { studentId: studentProfile.id, triggerRefId: attempt.id } },
    });

    return {
      attemptId: attempt.id,
      status: attempt.status,
      score: attempt.score ?? 0,
      totalMarks: attempt.totalMarks,
      accuracyPercent: attempt.accuracyPercent ?? 0,
      timeTakenSeconds: attempt.timeTakenSeconds ?? 0,
      xpEarned: attempt.xpEarned ?? 0,
      level: studentProfile.level,
      tier: studentProfile.tier,
      leveledUp: false,
      scratchCardId: existingCard?.id ?? null,
    };
  }

  const now = new Date();
  const elapsedSeconds = Math.round((now.getTime() - attempt.startedAt.getTime()) / 1000);
  const deadline = new Date(attempt.startedAt.getTime() + attempt.test.durationMinutes * 60_000);
  const isLate = now > deadline;

  const marksByQuestionId = new Map(attempt.test.questions.map((question) => [question.id, question.marks]));

  let score = 0;
  let correctCount = 0;
  for (const answer of attempt.answers) {
    if (answer.isCorrect) {
      score += marksByQuestionId.get(answer.questionId) ?? 0;
      correctCount += 1;
    }
  }

  const totalQuestions = attempt.test.questions.length;
  const accuracyPercent = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 10000) / 100 : 0;

  const updatedAttempt = await prisma.testAttempt.update({
    where: { id: attempt.id },
    data: {
      submittedAt: now,
      timeTakenSeconds: elapsedSeconds,
      score,
      accuracyPercent,
      status: isLate ? 'AUTO_SUBMITTED' : 'SUBMITTED',
    },
  });

  const xpResult = await awardTestCompletionXp({
    studentId: studentProfile.id,
    testAttemptId: updatedAttempt.id,
    baseXpReward: attempt.test.xpReward,
    accuracyPercent,
  });

  await prisma.testAttempt.update({
    where: { id: updatedAttempt.id },
    data: { xpEarned: xpResult.amount },
  });

  const scratchCard = await generateScratchCardForAttempt(
    studentProfile.id,
    studentProfile.instituteId,
    updatedAttempt.id,
  );

  return {
    attemptId: updatedAttempt.id,
    status: updatedAttempt.status,
    score: updatedAttempt.score ?? 0,
    totalMarks: updatedAttempt.totalMarks,
    accuracyPercent: updatedAttempt.accuracyPercent ?? 0,
    timeTakenSeconds: updatedAttempt.timeTakenSeconds ?? 0,
    xpEarned: xpResult.amount,
    level: xpResult.level,
    tier: xpResult.tier,
    leveledUp: xpResult.leveledUp,
    scratchCardId: scratchCard.id,
  };
}
