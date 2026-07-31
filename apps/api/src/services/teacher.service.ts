import { prisma } from '../config/prisma.js';
import { AppError } from '../middlewares/errorHandler.middleware.js';

export interface TeacherBatchSummary {
  id: string;
  name: string;
  studentCount: number;
}

export interface UpcomingTestSummary {
  id: string;
  title: string;
  batchName: string;
  scheduledAt: string | null;
  questionCount: number;
}

export interface TeacherDashboardSummary {
  totalBatches: number;
  totalStudents: number;
  batches: TeacherBatchSummary[];
  /**
   * Always empty for now — there is no `Test` table yet. Typed as a real
   * array (not omitted) so the frontend's rendering logic and this DTO's
   * shape do not need to change when MCQ Test Creation (next in the locked
   * priority order) adds it; only this array will start containing rows.
   */
  upcomingTests: UpcomingTestSummary[];
}

/**
 * Fetches everything the Teacher Dashboard needs from data that actually
 * exists today: the teacher's batches and each batch's live student count.
 * Not yet wired to an HTTP route — that lands with the next batch
 * (`teacher.controller.ts` / `teacher.routes.ts` / the `app.ts` mount).
 */
export async function getTeacherDashboardSummary(userId: string): Promise<TeacherDashboardSummary> {
  const teacherProfile = await prisma.teacherProfile.findUnique({
    where: { userId },
    include: {
      batches: {
        include: {
          _count: { select: { studentProfiles: true } },
        },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!teacherProfile) {
    throw AppError.notFound('Teacher profile could not be found.');
  }

  const batches: TeacherBatchSummary[] = teacherProfile.batches.map((batch) => ({
    id: batch.id,
    name: batch.name,
    studentCount: batch._count.studentProfiles,
  }));

  const totalStudents = batches.reduce((sum, batch) => sum + batch.studentCount, 0);

  return {
    totalBatches: batches.length,
    totalStudents,
    batches,
    upcomingTests: [],
  };
}
