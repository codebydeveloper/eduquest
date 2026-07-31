'use client';

import { Trophy } from 'lucide-react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Card } from '@/components/ui/Card';

export default function TeacherLeaderboardPage(): JSX.Element {
  return (
    <div className="min-h-screen bg-paper">
      <Sidebar />
      <main className="flex flex-col gap-6 px-4 py-8 md:ml-64 md:px-8">
        <header>
          <p className="text-ink-soft">See who&apos;s on top</p>
          <h1 className="font-display text-2xl font-bold text-ink">Leaderboard 🏆</h1>
        </header>

        <Card className="flex flex-col items-center justify-center gap-4 py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-accent/10">
            <Trophy className="h-8 w-8 text-accent" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-ink">Leaderboard under construction</h2>
            <p className="mt-1 max-w-sm text-ink-soft">
              Class rankings and top performers will be displayed here very soon.
            </p>
          </div>
        </Card>
      </main>
    </div>
  );
}