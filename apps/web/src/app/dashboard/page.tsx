'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { StreakFlame } from '@/components/gamification/StreakFlame';
import { XPBar } from '@/components/gamification/XPBar';
import { MobileTabBar } from '@/components/layout/MobileTabBar';
import { Card } from '@/components/ui/Card';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { ApiError } from '@/lib/api-client';

const SESSION_ERROR_CODES = new Set(['UNAUTHORIZED', 'TOKEN_INVALID']);

export default function StudentDashboardPage(): JSX.Element {
  const router = useRouter();
  const { data: user, isLoading, isError, error } = useCurrentUser();

  useEffect(() => {
    if (isError && error instanceof ApiError && SESSION_ERROR_CODES.has(error.code)) {
      router.replace('/auth/login/student');
    }
  }, [isError, error, router]);

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-paper">
        <p className="font-display text-lg font-semibold text-ink-soft">Loading your quest…</p>
      </main>
    );
  }

  if (!user || user.role !== 'STUDENT') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-paper px-4">
        <Card className="max-w-sm text-center">
          <p className="text-ink-soft">
            {user && user.role !== 'STUDENT'
              ? 'This dashboard is for students. Please use the teacher dashboard instead.'
              : "We couldn't load your session. Please log in again."}
          </p>
        </Card>
      </main>
    );
  }

  // const { studentProfile } = user;
  // const firstName = user.name.split(' ')[0] ?? user.name;


const { studentProfile } = user;
const firstName = user.name.split(' ')[0] ?? user.name;

// // Default profile jab undefined ho
// const streak = studentProfile?.currentStreak ?? 0;
// const xp = studentProfile?.xpTotal ?? 0;


  return (
    <main className="min-h-screen bg-paper pb-24">
      <div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-8">
        <header className="flex items-center justify-between gap-4">
          <div>
            <p className="text-ink-soft">Welcome back,</p>
            <h1 className="font-display text-2xl font-bold text-ink">{firstName}! 👋</h1>
          </div>
          <StreakFlame currentStreak={studentProfile?.currentStreak ?? 0} />
        </header>

        <Card>
          <XPBar xpTotal={studentProfile?.xpTotal ?? 0} />
        </Card>

        <Card className="flex flex-col gap-2">
          <h2 className="font-display text-lg font-bold text-ink">Today's Challenge</h2>
          <p className="text-ink-soft">
            Challenges are on their way — check back soon to start earning bonus XP.
          </p>
        </Card>
      </div>

      <MobileTabBar />
    </main>
  );
}
