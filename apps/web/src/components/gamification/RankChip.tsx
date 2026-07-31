import { Crown } from 'lucide-react';

export interface RankChipProps {
  rank: number;
}

/**
 * Reuses the existing `tier-gold`/`tier-silver`/`tier-bronze` tokens from
 * `tailwind.config.ts` (originally defined for the Bronze→Diamond level
 * tier system) — a leaderboard's top-3 medal colors and a level tier's
 * colors are visually the same concept, so this deliberately doesn't
 * introduce a second, redundant gold/silver/bronze palette.
 */
const TOP_RANK_STYLES: Record<number, string> = {
  1: 'border-tier-gold bg-tier-gold/20 text-tier-gold',
  2: 'border-tier-silver bg-tier-silver/20 text-ink',
  3: 'border-tier-bronze bg-tier-bronze/20 text-tier-bronze',
};

export function RankChip({ rank }: RankChipProps): JSX.Element {
  const topStyle = TOP_RANK_STYLES[rank];

  if (topStyle) {
    return (
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 font-display text-sm font-extrabold ${topStyle}`}
        aria-label={`Rank ${rank}`}
      >
        {rank === 1 ? <Crown className="h-5 w-5" aria-hidden="true" /> : rank}
      </div>
    );
  }

  return (
    <div
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink/5 font-display text-sm font-bold text-ink-soft"
      aria-label={`Rank ${rank}`}
    >
      {rank}
    </div>
  );
}
