'use client';

import { useQuery } from '@tanstack/react-query';
import { ClipboardList, Plus, Users } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { UpcomingTestCard } from '@/components/dashboard/UpcomingTestCard';
import { StatCard } from '@/components/dashboard/StatCard';
import { Sidebar } from '@/components/layout/Sidebar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { ApiError, getTeacherDashboardRequest, listTestsRequest } from '@/lib/api-client';

const SESSION_ERROR_CODES = new Set(['UNAUTHORIZED', 'TOKEN_INVALID']);

export default function TeacherDashboardPage(): JSX.Element {
  const router = useRouter();
  const { data: user, isLoading, isError, error } = useCurrentUser();

  const isTeacher = Boolean(user && user.role === 'TEACHER');

  const {
    data: dashboardSummary,
    isLoading: isDashboardLoading,
    isError: isDashboardError,
  } = useQuery({
    queryKey: ['teacherDashboardSummary'],
    queryFn: getTeacherDashboardRequest,
    enabled: isTeacher,
  });

  const {
    data: upcomingTests,
    isLoading: areTestsLoading,
    isError: isTestsError,
  } = useQuery({
    queryKey: ['teacherUpcomingTests'],
    queryFn: listTestsRequest,
    enabled: isTeacher,
  });

  useEffect(() => {
    if (isError && error instanceof ApiError && SESSION_ERROR_CODES.has(error.code)) {
      router.replace('/auth/login/teacher');
    }
  }, [isError, error, router]);

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-paper">
        <p className="font-display text-lg font-semibold text-ink-soft">Loading your dashboard…</p>
      </main>
    );
  }

  if (!user || user.role !== 'TEACHER') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-paper px-4">
        <Card className="max-w-sm text-center">
          <p className="text-ink-soft">
            {user && user.role !== 'TEACHER'
              ? 'This dashboard is for teachers. Please use the student dashboard instead.'
              : "We couldn't load your session. Please log in again."}
          </p>
        </Card>
      </main>
    );
  }

  const { teacherProfile } = user;
  const firstName = user.name.split(' ')[0] ?? user.name;

  return (
    <div className="min-h-screen bg-paper">
      <Sidebar />
      <main className="flex flex-col gap-6 px-4 py-8 md:ml-64 md:px-8">
        <header>
          <p className="text-ink-soft">Welcome back,</p>
          <h1 className="font-display text-2xl font-bold text-ink">{firstName}! 👋</h1>
        </header>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            icon={ClipboardList}
            label="Subjects You Teach"
            value={teacherProfile?.subjectSpecialization?.length ?? 0}
          />
          <StatCard
            icon={Users}
            label="Batches"
            value={
              isDashboardLoading ? 'Loading…' : isDashboardError ? '—' : (dashboardSummary?.totalBatches ?? 0)
            }
          />
          <StatCard
            icon={Users}
            label="Students"
            value={
              isDashboardLoading
                ? 'Loading…'
                : isDashboardError
                  ? '—'
                  : (dashboardSummary?.totalStudents ?? 0)
            }
          />
        </div>

        <Card className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-bold text-ink">Upcoming Tests</h2>
            <Link href="/teacher/test-create">
              <Button size="sm" leadingIcon={<Plus className="h-4 w-4" />}>
                Create Test
              </Button>
            </Link>
          </div>
          {areTestsLoading ? (
            <p className="text-ink-soft">Loading your tests…</p>
          ) : isTestsError ? (
            <p className="text-danger">Couldn't load your tests. Please refresh the page.</p>
          ) : upcomingTests && upcomingTests.length > 0 ? (
            <div className="flex flex-col gap-3">
              {upcomingTests.map((test) => (
                <UpcomingTestCard
                  key={test.id}
                  title={test.title}
                  batchName={test.batchName}
                  questionCount={test.questionCount}
                  scheduledLabel={test.scheduledAt ? new Date(test.scheduledAt).toLocaleString() : 'Not scheduled'}
                />
              ))}
            </div>
          ) : (
            <p className="text-ink-soft">
              You haven't created any tests yet — tap "Create Test" above to build your first one.
            </p>
          )}
        </Card>
      </main>
    </div>
  );
}
