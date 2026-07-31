'use client';

import { motion } from 'framer-motion';
import { BarChart3, ClipboardList, Home, Trophy, User, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface SidebarItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

/**
 * Matches the Teacher screen list from the architecture doc (§9). Only
 * `/teacher/dashboard` (this batch) resolves to a real page today — the
 * rest are intentionally pre-wired, same reasoning as `MobileTabBar.tsx`.
 * Desktop-only (`hidden md:flex`): teachers are far more likely than
 * students to work from a laptop, so the teacher-facing shell leads with a
 * sidebar rather than the student app's bottom tab bar.
 */
const NAV_ITEMS: SidebarItem[] = [
  { href: '/teacher/dashboard', label: 'Dashboard', icon: Home },
  { href: '/teacher/tests', label: 'Tests', icon: ClipboardList },
  { href: '/teacher/students', label: 'Students', icon: Users },
  { href: '/teacher/leaderboard', label: 'Leaderboard', icon: Trophy },
  { href: '/teacher/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/teacher/profile', label: 'Profile', icon: User },
];

export function Sidebar(): JSX.Element {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-ink/5 bg-white md:flex">
      <div className="flex h-16 items-center gap-2 px-6">
        <span className="font-display text-xl font-extrabold text-brand">EduQuest</span>
      </div>
      <nav className="flex flex-1 flex-col gap-1 px-3" aria-label="Primary">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              className="relative flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold transition-colors"
            >
              {isActive && (
                <motion.span
                  layoutId="sidebar-active-indicator"
                  className="absolute inset-0 rounded-2xl bg-brand/10"
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                />
              )}
              <Icon
                className={
                  isActive ? 'relative z-10 h-5 w-5 text-brand' : 'relative z-10 h-5 w-5 text-ink-soft'
                }
                aria-hidden="true"
              />
              <span className={isActive ? 'relative z-10 text-brand' : 'relative z-10 text-ink-soft'}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
