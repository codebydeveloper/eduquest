'use client';

import { motion } from 'framer-motion';
import { Flame } from 'lucide-react';

export interface StreakFlameProps {
  currentStreak: number;
}

export function StreakFlame({ currentStreak }: StreakFlameProps): JSX.Element {
  const isActive = currentStreak > 0;

  return (
    <div className="flex items-center gap-2 rounded-full bg-streak/10 px-4 py-2">
      <motion.div
        className={isActive ? 'animate-flicker' : ''}
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      >
        <Flame
          className={isActive ? 'h-6 w-6 fill-streak text-streak' : 'h-6 w-6 text-ink-soft/40'}
          aria-hidden="true"
        />
      </motion.div>
      <span className="font-display text-lg font-bold text-ink">
        {currentStreak}
        <span className="ml-1 text-sm font-semibold text-ink-soft">day streak</span>
      </span>
    </div>
  );
}
