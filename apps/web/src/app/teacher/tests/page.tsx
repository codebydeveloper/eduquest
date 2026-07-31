'use client';

import { ClipboardList } from 'lucide-react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Card } from '@/components/ui/Card';

export default function TeacherTestsPage(): JSX.Element {
  return (
    <div className="min-h-screen bg-paper">
      <Sidebar />
      <main className="flex flex-col gap-6 px-4 py-8 md:ml-64 md:px-8">
        <header>
          <p className="text-ink-soft">Manage your assessments</p>
          <h1 className="font-display text-2xl font-bold text-ink">Tests 📝</h1>
        </header>

        <Card className="flex flex-col items-center justify-center gap-4 py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-accent/10">
            <ClipboardList className="h-8 w-8 text-accent" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-ink">No tests here yet</h2>
            <p className="mt-1 max-w-sm text-ink-soft">
              All your created tests will appear here. Head to the dashboard to create your first one.
            </p>
          </div>
        </Card>
      </main>
    </div>
  );
}