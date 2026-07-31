'use client';

import { BarChart3 } from 'lucide-react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Card } from '@/components/ui/Card';

export default function TeacherAnalyticsPage(): JSX.Element {
  return (
    <div className="min-h-screen bg-paper">
      <Sidebar />
      <main className="flex flex-col gap-6 px-4 py-8 md:ml-64 md:px-8">
        <header>
          <p className="text-ink-soft">Track performance insights</p>
          <h1 className="font-display text-2xl font-bold text-ink">Analytics 📊</h1>
        </header>

        <Card className="flex flex-col items-center justify-center gap-4 py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-accent/10">
            <BarChart3 className="h-8 w-8 text-accent" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-ink">Analytics coming soon</h2>
            <p className="mt-1 max-w-sm text-ink-soft">
              Detailed reports, score trends, and class performance metrics will appear here.
            </p>
          </div>
        </Card>
      </main>
    </div>
  );
}