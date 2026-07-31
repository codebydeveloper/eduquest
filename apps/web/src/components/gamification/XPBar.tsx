'use client';

import { motion } from 'framer-motion';
import { useMemo } from 'react';

import { getLevelForXp, getNextLevel } from '@eduquest/shared';

export interface XPBarProps {
  xpTotal: number;
}

export function XPBar({ xpTotal }: XPBarProps): JSX.Element {
  const { currentLevel, nextLevel, progressPercent, xpIntoLevel, xpSpanForLevel } = useMemo(() => {
    const resolvedCurrentLevel = getLevelForXp(xpTotal);
    const resolvedNextLevel = getNextLevel(resolvedCurrentLevel);

    if (!resolvedNextLevel) {
      return {
        currentLevel: resolvedCurrentLevel,
        nextLevel: null,
        progressPercent: 100,
        xpIntoLevel: xpTotal - resolvedCurrentLevel.xpRequired,
        xpSpanForLevel: 0,
      };
    }

    const xpIntoLevelValue = xpTotal - resolvedCurrentLevel.xpRequired;
    const xpSpan = resolvedNextLevel.xpRequired - resolvedCurrentLevel.xpRequired;
    const percent = xpSpan > 0 ? Math.min(100, Math.round((xpIntoLevelValue / xpSpan) * 100)) : 100;

    return {
      currentLevel: resolvedCurrentLevel,
      nextLevel: resolvedNextLevel,
      progressPercent: percent,
      xpIntoLevel: xpIntoLevelValue,
      xpSpanForLevel: xpSpan,
    };
  }, [xpTotal]);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="font-display text-sm font-bold text-ink">
          Level {currentLevel.level} · {currentLevel.title}
        </span>
        <span className="font-mono text-xs font-semibold text-ink-soft">
          {nextLevel ? `${xpIntoLevel} / ${xpSpanForLevel} XP` : `${xpTotal} XP · MAX`}
        </span>
      </div>
      <div
        className="h-4 w-full overflow-hidden rounded-full bg-ink/5"
        role="progressbar"
        aria-valuenow={progressPercent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={
          nextLevel
            ? `XP progress toward level ${nextLevel.level}`
            : `Maximum level reached with ${xpTotal} XP`
        }
      >
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-xp to-xp-dark"
          initial={{ width: 0 }}
          animate={{ width: `${progressPercent}%` }}
          transition={{ type: 'spring', stiffness: 120, damping: 20 }}
        />
      </div>
    </div>
  );
}
