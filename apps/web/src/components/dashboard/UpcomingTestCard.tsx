import { Card } from '@/components/ui/Card';

export interface UpcomingTestCardProps {
  title: string;
  batchName: string;
  /** Pre-formatted, e.g. "Tomorrow, 4:00 PM" — formatting is the caller's responsibility. */
  scheduledLabel: string;
  questionCount: number;
  onClick?: () => void;
}

export function UpcomingTestCard({
  title,
  batchName,
  scheduledLabel,
  questionCount,
  onClick,
}: UpcomingTestCardProps): JSX.Element {
  return (
    <Card
      interactive={Boolean(onClick)}
      onClick={onClick}
      className="flex items-center justify-between gap-4"
    >
      <div className="flex flex-col gap-1">
        <h3 className="font-display text-base font-bold text-ink">{title}</h3>
        <p className="text-sm text-ink-soft">
          {batchName} · {questionCount} question{questionCount === 1 ? '' : 's'}
        </p>
      </div>
      <span className="shrink-0 rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
        {scheduledLabel}
      </span>
    </Card>
  );
}
