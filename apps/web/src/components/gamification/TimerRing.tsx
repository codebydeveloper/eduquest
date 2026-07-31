'use client';

import { motion } from 'framer-motion';

export interface TimerRingProps {
  secondsRemaining: number;
  totalSeconds: number;
}

/**
 * Purely presentational — takes a pre-computed `secondsRemaining` rather
 * than owning its own interval, so the parent (which must independently
 * reconcile the client's clock against the server's, per architecture §12's
 * "client timer is cosmetic only" rule) stays the single source of truth
 * for what time it actually is.
 */
export function TimerRing({ secondsRemaining, totalSeconds }: TimerRingProps): JSX.Element {
  const clampedSeconds = Math.max(0, Math.min(secondsRemaining, totalSeconds));
  const percentRemaining = totalSeconds > 0 ? clampedSeconds / totalSeconds : 0;
  const isUrgent = clampedSeconds <= 60 && clampedSeconds > 0;
  const isExpired = clampedSeconds <= 0;

  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - percentRemaining);

  const minutes = Math.floor(clampedSeconds / 60);
  const seconds = clampedSeconds % 60;
  const label = `${minutes}:${seconds.toString().padStart(2, '0')}`;

  return (
    <div
      className="relative flex h-24 w-24 shrink-0 items-center justify-center"
      role="timer"
      aria-live="polite"
      aria-label={isExpired ? "Time's up" : `${minutes} minutes ${seconds} seconds remaining`}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle cx="50" cy="50" r={radius} fill="none" strokeWidth="8" className="stroke-ink/10" />
        <motion.circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 0.6, ease: 'linear' }}
          className={isUrgent || isExpired ? 'stroke-danger' : 'stroke-brand'}
        />
      </svg>
      <span
        className={
          isUrgent || isExpired
            ? 'tabular-timer absolute text-lg font-bold text-danger'
            : 'tabular-timer absolute text-lg font-bold text-ink'
        }
      >
        {label}
      </span>
    </div>
  );
}
