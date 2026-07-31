import clsx from 'clsx';
import type { LucideIcon } from 'lucide-react';
import { twMerge } from 'tailwind-merge';

import { Card } from '@/components/ui/Card';

function cn(...inputs: Parameters<typeof clsx>): string {
  return twMerge(clsx(...inputs));
}

export interface StatCardProps {
  icon: LucideIcon;
  label: string;
  /**
   * A string is intentionally allowed alongside `number` — when real data
   * isn't available yet (e.g. a feature that hasn't shipped), the caller
   * should pass a clear string like `"Coming soon"` rather than a
   * misleading `0`, which would look like a real, verified count.
   */
  value: string | number;
  iconClassName?: string;
}

export function StatCard({ icon: Icon, label, value, iconClassName }: StatCardProps): JSX.Element {
  return (
    <Card className="flex items-center gap-4">
      <div
        className={cn(
          'flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand/10 text-brand',
          iconClassName,
        )}
      >
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <div className="flex flex-col">
        <span className="font-display text-2xl font-bold text-ink">{value}</span>
        <span className="text-sm text-ink-soft">{label}</span>
      </div>
    </Card>
  );
}
