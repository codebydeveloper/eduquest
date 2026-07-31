'use client';

import { motion } from 'framer-motion';
import { Award, Home, Trophy, User, Zap } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface TabItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

/**
 * Matches the Student screen list from the architecture doc (§9). Only
 * `/dashboard` exists as a real page today — the other four routes are
 * intentionally already wired here so the nav's shape doesn't change again
 * as Challenges, Leaderboard, Rewards, and Profile land in upcoming batches.
 */
const TABS: TabItem[] = [
  { href: '/dashboard', label: 'Home', icon: Home },
  { href: '/challenges', label: 'Challenges', icon: Zap },
  { href: '/leaderboard', label: 'Ranks', icon: Trophy },
  { href: '/rewards', label: 'Rewards', icon: Award },
  { href: '/profile', label: 'Profile', icon: User },
];

export function MobileTabBar(): JSX.Element {
  const pathname = usePathname();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/5 bg-white/95 backdrop-blur md:hidden"
      aria-label="Primary"
    >
      <ul className="flex items-stretch justify-around">
        {TABS.map((tab) => {
          const isActive = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          const Icon = tab.icon;

          return (
            <li key={tab.href} className="flex-1">
              <Link
                href={tab.href}
                aria-current={isActive ? 'page' : undefined}
                className="relative flex flex-col items-center gap-1 py-2.5 text-xs font-semibold"
              >
                {isActive && (
                  <motion.span
                    layoutId="mobile-tab-indicator"
                    className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-brand"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                <Icon
                  className={isActive ? 'h-6 w-6 text-brand' : 'h-6 w-6 text-ink-soft'}
                  aria-hidden="true"
                />
                <span className={isActive ? 'text-brand' : 'text-ink-soft'}>{tab.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
