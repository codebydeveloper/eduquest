import type { AuthenticatedUser } from '@eduquest/shared';

import { prisma } from '../config/prisma.js';
import { AppError } from '../middlewares/errorHandler.middleware.js';
import { toStudentDto, toTeacherDto } from './auth.service.js';

/**
 * Fetches a user by ID and maps it to the exact `AuthenticatedUser` shape
 * `auth.service.ts`'s register/login flows already return — reusing
 * `toStudentDto`/`toTeacherDto` instead of duplicating the mapping logic
 * means the two can never drift apart.
 *
 * Used by `GET /users/me` (the caller passes `request.auth.sub`, so this
 * always resolves the currently authenticated user, never an arbitrary ID
 * from a route param).
 */
export async function getUserById(userId: string): Promise<AuthenticatedUser> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { studentProfile: true, teacherProfile: true },
  });

  if (!user || !user.isActive) {
    throw AppError.notFound('This account could not be found.');
  }

  if (user.role === 'STUDENT') {
    if (!user.studentProfile) {
      throw new AppError('INTERNAL_ERROR', 'Student account is missing its profile.');
    }
    return toStudentDto(user, user.studentProfile);
  }

  if (user.role === 'TEACHER') {
    if (!user.teacherProfile) {
      throw new AppError('INTERNAL_ERROR', 'Teacher account is missing its profile.');
    }
    return toTeacherDto(user, user.teacherProfile);
  }

  throw AppError.forbidden('This account type is not supported yet.');
}

export async function getCurrentUser(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    include: {
      studentProfile: true,
      teacherProfile: true,
    },
  });
}