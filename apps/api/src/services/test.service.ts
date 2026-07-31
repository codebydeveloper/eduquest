import { z } from 'zod';

import { prisma } from '../config/prisma.js';
import { AppError } from '../middlewares/errorHandler.middleware.js';
import type { UpcomingTestSummary } from './teacher.service.js';

const optionInputSchema = z.object({
  text: z.string().trim().min(1, 'Option text is required.').max(500, 'Option text is too long.'),
  isCorrect: z.boolean(),
});

const questionInputSchema = z.object({
  text: z.string().trim().min(1, 'Question text is required.').max(2000, 'Question text is too long.'),
  imageUrl: z.string().url('Must be a valid image URL.').optional(),
  marks: z.coerce.number().int().min(1, 'Marks must be at least 1.').max(100, 'Marks cannot exceed 100.').default(1),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']).default('MEDIUM'),
  options: z
    .array(optionInputSchema)
    .min(2, 'Each question needs at least 2 options.')
    .max(6, 'Each question can have at most 6 options.')
    .refine((options) => options.filter((option) => option.isCorrect).length === 1, {
      message: 'Each question must have exactly one correct option.',
    }),
});

/**
 * `subject` is a free-text name, not a `subjectId` — there is no
 * subjects-list endpoint yet for the frontend to populate a dropdown from,
 * so `createTest` below resolves (or transparently creates) the matching
 * `Subject` row by name within the teacher's institute. `batchId` is
 * optional for the same "the feature that would populate this doesn't
 * exist yet" reason documented on the `Test` model in `schema.prisma`.
 */
export const createTestSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(150, 'Title is too long.'),
  subject: z.string().trim().min(1, 'Subject is required.').max(100, 'Subject name is too long.'),
  batchId: z.string().uuid('Must be a valid batch.').optional(),
  durationMinutes: z.coerce
    .number()
    .int()
    .min(1, 'Duration must be at least 1 minute.')
    .max(300, 'Duration cannot exceed 300 minutes.'),
  xpReward: z.coerce.number().int().min(0, 'XP reward cannot be negative.').max(1000).default(0),
  questions: z
    .array(questionInputSchema)
    .min(1, 'A test needs at least one question.')
    .max(100, 'A test cannot have more than 100 questions.'),
});

export type CreateTestInput = z.infer<typeof createTestSchema>;

export interface CreatedTestSummary {
  id: string;
  title: string;
  status: string;
  questionCount: number;
}

/**
 * Creates a `Test` with all of its `Question`s and `Option`s in a single
 * nested Prisma write (atomic — either the whole test is created or none of
 * it is). Always created as `DRAFT`; publishing is a separate action.
 */
export async function createTest(
  teacherUserId: string,
  input: CreateTestInput,
): Promise<CreatedTestSummary> {
  const teacherProfile = await prisma.teacherProfile.findUnique({ where: { userId: teacherUserId } });

  if (!teacherProfile) {
    throw AppError.notFound('Teacher profile could not be found.');
  }

  if (input.batchId) {
    const batch = await prisma.batch.findFirst({
      where: { id: input.batchId, instituteId: teacherProfile.instituteId },
    });
    if (!batch) {
      throw AppError.notFound('The selected batch could not be found.');
    }
  }

  const subject = await prisma.subject.upsert({
    where: {
      instituteId_name: { instituteId: teacherProfile.instituteId, name: input.subject },
    },
    create: { instituteId: teacherProfile.instituteId, name: input.subject },
    update: {},
  });

  const test = await prisma.test.create({
    data: {
      instituteId: teacherProfile.instituteId,
      createdByTeacherId: teacherProfile.id,
      batchId: input.batchId,
      subjectId: subject.id,
      title: input.title,
      durationMinutes: input.durationMinutes,
      xpReward: input.xpReward,
      status: 'DRAFT',
      questions: {
        create: input.questions.map((question, questionIndex) => ({
          text: question.text,
          imageUrl: question.imageUrl,
          marks: question.marks,
          difficulty: question.difficulty,
          order: questionIndex,
          options: {
            create: question.options.map((option, optionIndex) => ({
              text: option.text,
              isCorrect: option.isCorrect,
              order: optionIndex,
            })),
          },
        })),
      },
    },
    include: { questions: true },
  });

  return {
    id: test.id,
    title: test.title,
    status: test.status,
    questionCount: test.questions.length,
  };
}

/**
 * Lists this teacher's own not-yet-closed tests, most-urgently-scheduled
 * first. Returns `UpcomingTestSummary` (imported from `teacher.service.ts`
 * rather than redefined here) so the Teacher Dashboard's "Upcoming Tests"
 * card and this dedicated list endpoint share one type — they render the
 * exact same shape of data.
 */
export async function listTestsForTeacher(userId: string): Promise<UpcomingTestSummary[]> {
  const teacherProfile = await prisma.teacherProfile.findUnique({ where: { userId } });

  if (!teacherProfile) {
    throw AppError.notFound('Teacher profile could not be found.');
  }

  const tests = await prisma.test.findMany({
    where: { createdByTeacherId: teacherProfile.id, status: { not: 'CLOSED' } },
    include: { batch: true, _count: { select: { questions: true } } },
    orderBy: [{ scheduledAt: { sort: 'asc', nulls: 'last' } }, { createdAt: 'desc' }],
    take: 10,
  });

  return tests.map((test) => ({
    id: test.id,
    title: test.title,
    batchName: test.batch?.name ?? 'All students',
    scheduledAt: test.scheduledAt ? test.scheduledAt.toISOString() : null,
    questionCount: test._count.questions,
  }));
}
