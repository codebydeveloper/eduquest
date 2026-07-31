import type { Config } from 'tailwindcss';

/**
 * EduQuest design tokens.
 *
 * Palette rationale: rather than a generic SaaS blue or the cream/terracotta
 * look that AI-generated interfaces default to, the brand is built around
 * "Quest Violet" (energetic, distinct, reads as playful-but-serious rather
 * than corporate) with "XP Amber" and "Streak Ember" as the two accent
 * colors that do real gamification work (XP bar fills, streak flame) rather
 * than existing purely for decoration. The five `tier` colors are not
 * decorative either — they are the literal Bronze → Diamond progression
 * from `packages/shared`'s `TIERS` constant, so the palette is grounded in
 * the product's actual subject matter, not chosen arbitrarily.
 */
const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#6C4FF6',
          dark: '#4B2FD1',
          light: '#9B85FF',
        },
        xp: {
          DEFAULT: '#FFB020',
          dark: '#D9900A',
        },
        streak: {
          DEFAULT: '#FF6B4A',
          dark: '#E1502F',
        },
        paper: '#FBFAFF',
        ink: {
          DEFAULT: '#1E1B3A',
          soft: '#4B4770',
        },
        tier: {
          bronze: '#CD7F32',
          silver: '#B0B7C3',
          gold: '#FFCC4D',
          platinum: '#7DE0D3',
          diamond: '#6FD3FF',
        },
        success: '#22C55E',
        danger: '#EF4444',
        warning: '#F5A623',
      },
      fontFamily: {
        // Set via next/font CSS variables in the root layout (upcoming file).
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
        body: ['var(--font-body)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        xl: '1rem',
        '2xl': '1.5rem',
        '3xl': '2rem',
      },
      boxShadow: {
        card: '0 4px 20px -4px rgba(30, 27, 58, 0.12)',
        glow: '0 0 24px -4px rgba(255, 176, 32, 0.55)',
      },
      keyframes: {
        pop: {
          '0%': { transform: 'scale(0.85)', opacity: '0' },
          '60%': { transform: 'scale(1.05)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        flicker: {
          '0%, 100%': { transform: 'scale(1) rotate(-2deg)' },
          '50%': { transform: 'scale(1.08) rotate(2deg)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        pop: 'pop 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) both',
        flicker: 'flicker 1.6s ease-in-out infinite',
        shimmer: 'shimmer 2.5s linear infinite',
      },
    },
  },
  plugins: [],
};

export default config;
