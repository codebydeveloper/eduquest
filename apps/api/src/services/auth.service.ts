import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import { prisma } from '../config/prisma.js';
import { AppError } from '../middlewares/errorHandler.middleware.js';
import { signAccessToken, signRefreshToken } from '../utils/jwt.js';
import type { StudentRegisterInput, TeacherRegisterInput, LoginInput } from '@eduquest/shared';

export async function registerStudent(input: StudentRegisterInput) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw AppError.conflict('An account with this email already exists.');

  const passwordHash = await bcrypt.hash(input.password, 12);

  const user = await prisma.user.create({
    data: {
      email: input.email,
      name: input.name,
      phone: input.phone ?? null,
      passwordHash,
      role: 'STUDENT',
      studentProfile: {
        create: {
          instituteId: input.instituteId,
          batchId: input.batchId ?? null,
        },
      },
    },
    include: { studentProfile: true },
  });






  const accessToken = signAccessToken({
    sub: user.id,
    role: user.role,
    instituteId: user.studentProfile!.instituteId,
  });

  const refreshToken = signRefreshToken({
    sub: user.id,
    role: user.role,
    instituteId: user.studentProfile!.instituteId,
    jti: crypto.randomUUID(),
  });

  return {
    user: {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    avatarUrl: user.avatarUrl,
    instituteId: user.studentProfile!.instituteId,
    studentProfile: {
      currentStreak: user.studentProfile!.currentStreak,
      xpTotal: user.studentProfile!.xpTotal,
      level: user.studentProfile!.level,
      tier: user.studentProfile!.tier,
      longestStreak: user.studentProfile!.longestStreak,
      lastActivityDate: user.studentProfile!.lastActivityDate,
    },
    },
    accessToken,
    refreshToken,
  };
}

export async function registerTeacher(input: TeacherRegisterInput) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw AppError.conflict('An account with this email already exists.');

  const passwordHash = await bcrypt.hash(input.password, 12);

  const user = await prisma.user.create({
    data: {
      email: input.email,
      name: input.name,
      phone: input.phone ?? null,
      passwordHash,
      role: 'TEACHER',
      teacherProfile: {
        create: {
          instituteId: input.instituteId,
          subjectSpecialization: input.subjectSpecialization,
        },
      },
    },
    include: { teacherProfile: true },
  });

  const accessToken = signAccessToken({
    sub: user.id,
    role: user.role,
    instituteId: user.teacherProfile!.instituteId,
  });

  const refreshToken = signRefreshToken({
    sub: user.id,
    role: user.role,
    instituteId: user.teacherProfile!.instituteId,
    jti: crypto.randomUUID(),
  });

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      avatarUrl: user.avatarUrl,
      instituteId: user.teacherProfile!.instituteId,
    },
    accessToken,
    refreshToken,
  };
}

export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    include: { studentProfile: true, teacherProfile: true },
  });

  if (!user) throw AppError.unauthorized('Invalid email or password.');

  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) throw AppError.unauthorized('Invalid email or password.');

  const instituteId = user.studentProfile?.instituteId ?? user.teacherProfile?.instituteId;
  if (!instituteId) throw AppError.internal('User profile is missing institute association.');

  const accessToken = signAccessToken({ sub: user.id, role: user.role, instituteId });
  const refreshToken = signRefreshToken({ sub: user.id, role: user.role, instituteId, jti: crypto.randomUUID() });

 return {
  user: {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    avatarUrl: user.avatarUrl,
    instituteId,
    studentProfile: user.studentProfile ? {
      currentStreak: user.studentProfile.currentStreak,
      xpTotal: user.studentProfile.xpTotal,
      level: user.studentProfile.level,
      tier: user.studentProfile.tier,
      longestStreak: user.studentProfile.longestStreak,
      lastActivityDate: user.studentProfile.lastActivityDate,
    } : null,
  },
  accessToken,
  refreshToken,
};
}


// ---------------------------------------------------------------------------
// DTO Helpers (used by user.service.ts)
// ---------------------------------------------------------------------------

export function toStudentDto(user: {
  id: string;
  email: string;
  name: string;
  role: 'STUDENT';
  avatarUrl: string | null;
  studentProfile: {
    instituteId: string;
    batchId: string | null;
    xpTotal: number;
    level: number;
    tier: string;
    currentStreak: number;
    longestStreak: number;
    lastActivityDate: Date | null;
  } | null;
}) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    avatarUrl: user.avatarUrl,
    instituteId: user.studentProfile?.instituteId ?? '',
    batchId: user.studentProfile?.batchId ?? null,
    xpTotal: user.studentProfile?.xpTotal ?? 0,
    level: user.studentProfile?.level ?? 1,
    tier: user.studentProfile?.tier ?? 'BRONZE',
    currentStreak: user.studentProfile?.currentStreak ?? 0,
    longestStreak: user.studentProfile?.longestStreak ?? 0,
    lastActivityDate: user.studentProfile?.lastActivityDate?.toISOString() ?? null,
  };
}

export function toTeacherDto(user: {
  id: string;
  email: string;
  name: string;
  role: 'TEACHER';
  avatarUrl: string | null;
  teacherProfile: {
    instituteId: string;
    subjectSpecialization: string[];
  } | null;
}) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    avatarUrl: user.avatarUrl,
    instituteId: user.teacherProfile?.instituteId ?? '',
    subjectSpecialization: user.teacherProfile?.subjectSpecialization ?? [],
  };
}