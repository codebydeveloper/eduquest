'use client';

import clsx from 'clsx';
import { motion } from 'framer-motion';
import type { HTMLAttributes, ReactNode } from 'react';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: Parameters<typeof clsx>): string {
  return twMerge(clsx(...inputs));
}

export interface CardProps
  extends Omit<
    HTMLAttributes<HTMLDivElement>,
    'onDrag' | 'onDragStart' | 'onDragEnd' | 'onAnimationStart' | 'onAnimationEnd' | 'onAnimationIteration'
  > {
  children: ReactNode;
  /** Lifts and scales slightly on hover — use for cards that are themselves clickable (e.g. a test card), not for static content containers like this login form. */
  interactive?: boolean;
}

export function Card({ children, interactive = false, className, ...rest }: CardProps): JSX.Element {
  return (
    <motion.div
      whileHover={interactive ? { y: -4, scale: 1.01 } : undefined}
      transition={{ type: 'spring', stiffness: 300, damping: 24 }}
      className={cn(
        'rounded-3xl border border-ink/5 bg-white p-6 shadow-card',
        interactive && 'cursor-pointer',
        className,
      )}
      {...rest}
    >
      {children}
    </motion.div>
  );
}
