# DEVELOPMENT_ROADMAP.md
### EduQuest — Phased Development Roadmap
> This is the execution plan derived from `EduQuest_Architecture_Plan.md`. Each phase has a goal, entry criteria, a checklist, and exit criteria. A phase is not "done" until its exit criteria are met — not just when the checklist is checked.

**Last updated:** 2026-07-23 (architecture v1.2 — gamification, reward security, and dashboard depth added)
**Current phase:** Phase 0 (not started)

---

## How This Roadmap Works

- Phases are sequential — later phases assume earlier ones are genuinely complete, not just started.
- Each phase's **exit criteria** are the real definition of done. Checklists are the "how"; exit criteria are the "so what."
- If a phase reveals that an earlier decision needs to change, stop and update `PROJECT_STATE.md` and the architecture doc before proceeding — don't silently drift.

---

## Phase 0 — Foundation
**Goal:** An empty but real, production-configured skeleton. Nothing user-facing yet.

**Entry criteria:** Architecture approved (✅ done).

**Checklist:**
- [ ] Turborepo initialized with `apps/web`, `apps/api`, `packages/shared`
- [ ] `packages/shared`: base Zod schemas (User, Role enum, common error shape)
- [ ] `apps/api`: Express skeleton, env config loader (`config/env.ts`), `/health` route
- [ ] `schema.prisma` written to match the approved DB design in full (all MVP tables from architecture §5)
- [ ] Neon project created; first migration run against a dev branch
- [ ] `apps/web`: Next.js App Router skeleton, Tailwind configured with design tokens
- [ ] `.env.example` for both apps, every variable documented with a comment
- [ ] `docker-compose.yml` for local Postgres (dev parity)
- [ ] GitHub Actions: lint + typecheck + build triggered on every PR
- [ ] Vercel project linked (frontend), Railway project linked (backend), Neon linked (db)

**Exit criteria:** A developer can clone the repo, run one setup command, and have both apps boot locally against a local/dev database with zero manual fixes. CI passes on an empty PR.

---

## Phase 1 — Identity (Auth)
**Goal:** Students and teachers can register, log in, and stay authenticated securely.

**Entry criteria:** Phase 0 exit criteria met.

**Checklist:**
- [ ] `User`, `StudentProfile`, `TeacherProfile`, `Institute` tables live via migration
- [ ] Password hashing (bcrypt, cost ≥ 12)
- [ ] `POST /auth/register/student`, `/register/teacher`, `/login`, `/refresh`, `/logout`
- [ ] JWT access token (15 min) + rotating refresh token (httpOnly, Secure, SameSite=Strict cookie)
- [ ] Refresh token reuse detection → session revocation
- [ ] Auth middleware: token verification + role guard
- [ ] Every protected route requires `instituteId` scoping from the JWT payload
- [ ] Frontend: login/register pages (student + teacher), auth state via React Query
- [ ] Frontend: `AuthGuard` wrapper for protected routes
- [ ] Rate limiting on all auth endpoints

**Exit criteria:** A real student and a real teacher account can be created, logged into, and remain logged in across a token refresh cycle, entirely through the UI — no Postman/manual DB edits required. Security review of auth flow passed (see Security Plan §12).

---

## Phase 2 — Core Dashboards
**Goal:** Both roles land on a real home base after login.

**Entry criteria:** Phase 1 exit criteria met.

**Checklist:**
- [ ] Student dashboard shell: layout, navigation (mobile tab bar + desktop nav)
- [ ] Teacher dashboard shell: layout, sidebar navigation
- [ ] `GET /users/me` wired to both dashboards
- [ ] Responsive breakpoints verified (mobile/tablet/desktop) for both dashboards
- [ ] Empty states designed and built (no tests yet, no students yet)
- [ ] Design system primitives in active use (Button, Card, Avatar, etc. from component list)

**Exit criteria:** Logging in as either role lands on a fully responsive, navigable dashboard with real (even if sparse) data from the API — no mock/hardcoded data left in components.

---

## Phase 3 — MCQ Test Engine
**Goal:** The core academic loop: teacher creates a test, student takes it, it's scored correctly.

**Entry criteria:** Phase 2 exit criteria met.

**Checklist:**
- [ ] `Test`, `Question`, `Option` tables live
- [ ] Teacher: test creation flow (title, batch, subject, duration, XP reward)
- [ ] Teacher: question builder (text, optional image via Cloudinary, options, correct answer)
- [ ] Teacher: test edit flow
- [ ] Teacher: test delete flow
- [ ] Teacher: draft → publish → unpublish → close workflow
- [ ] Student: available-tests list, test instructions screen
- [ ] `TestAttempt`, `AnswerLog` tables live
- [ ] Student: test-taking screen (question renderer, option selection, progress indicator)
- [ ] Client-side timer (cosmetic, TimerRing component)
- [ ] **Server-side timer enforcement** — server independently computes and validates elapsed time; client timer is never trusted for scoring
- [ ] Answer autosave per question
- [ ] Manual submit + auto-submit on timer expiry
- [ ] Scoring service (server-only; `isCorrect` never sent to client mid-test)
- [ ] Result reveal screen (animated)
- [ ] Answer review screen (post-submission only)

**Exit criteria:** A teacher can publish a real test; a student can take it under real time pressure, including surviving a forced auto-submit when time runs out; the score shown matches server-side grading exactly, verified by QA with adversarial testing (e.g., attempting to submit after expiry, tampering with client-reported time).

---

## Phase 4 — Gamification Core
**Goal:** Make completing a test — and simply showing up — feel rewarding, not just recorded.

**Entry criteria:** Phase 3 exit criteria met (gamification triggers off real scoring events).

**Checklist:**
- [ ] `XPLog`, `LevelDefinition` (with `tier` column) tables live; seeded with default Level 1–5 / Bronze–Platinum thresholds
- [ ] XP engine: awards XP on test completion (base + accuracy bonus + attempt-floor)
- [ ] `xpTotal`/`level`/`tier` derivation from `XPLog` (never manually overwritten)
- [ ] Animated XP bar component wired to real data
- [ ] XP gain animation ("+XP" floating burst) fires on every award
- [ ] Level-up celebration moment (Framer Motion + confetti)
- [ ] Tier-up celebration (distinct, bigger visual moment — avatar frame/accent change)
- [ ] `StreakLog` table live; streak engine updates on qualifying daily activity
- [ ] Streak flame UI + full Streak Calendar (month-grid heatmap) displayed
- [ ] `DailyLoginClaim` table live; daily login reward modal, idempotent per calendar day (DB-enforced)
- [ ] `Challenge`, `StudentChallengeProgress` tables live; weekly + monthly challenge definitions seeded
- [ ] "Today's Challenge" and "Weekly Progress" dashboard widgets wired to real progress data
- [ ] Challenge completion awards XP and (optionally) triggers a bonus scratch card
- [ ] `Badge`, `StudentBadge` tables live; badge criteria engine (streak/XP/accuracy/count/challenge-based)
- [ ] Badge grid on profile + "Recent Achievements" strip on dashboard
- [ ] `ConfettiBurst` wired to genuine achievement moments only (test completion, level-up, tier-up, badge, challenge)
- [ ] `MotivationalMessageToast` with context-aware, non-generic, non-shaming messaging

**Exit criteria:** Completing a real test end-to-end produces XP, a level/tier-up animation when applicable, a streak update, a daily-login reward on first open of the day, and visible challenge progress — all driven by real backend state, verified on a real mid-tier Android device for animation performance.

---

## Phase 4.5 — Scratch Reward System (Security-First)
**Goal:** A reward system that cannot be forged, replayed, or double-redeemed — treated as a payments-adjacent flow, not a cosmetic feature.

**Entry criteria:** Phase 4 exit criteria met (rewards need real XP/streak/challenge events to trigger from).

**Checklist:**
- [ ] `ScratchCardReward` table live with full state machine (`PENDING → SCRATCHED → REDEEMED`, plus `EXPIRED`/`VOID`)
- [ ] `RewardAuditLog` table live, append-only
- [ ] `reward.service.ts`: coupon generation using Node `crypto.randomBytes`/`crypto.randomInt` exclusively — no `Math.random`, no client input accepted
- [ ] Unique constraint on `(triggerSource, refId)` enforced at the database level — one reward per triggering event
- [ ] Scratch-reveal endpoint (`POST /rewards/scratch-cards/:id/scratch`) is idempotent and status-guarded (atomic transaction)
- [ ] Redemption endpoints (`approve`/`reject`) are atomic, status-guarded, and same-institute-scoped for the approving teacher
- [ ] `expiresAt` enforced server-side at redemption time, independent of client-displayed status
- [ ] Every generation, scratch, redemption attempt, approval, and rejection writes a `RewardAuditLog` row with actor, role, and IP
- [ ] Scratch card canvas-reveal interaction (Framer Motion + pointer events) on the frontend
- [ ] Teacher-facing Reward Redemption Console: coupon lookup, approve/reject actions, visible audit trail
- [ ] Concurrency test: two simultaneous redemption requests for the same coupon — exactly one succeeds, the other receives a clean rejection
- [ ] Adversarial QA pass: attempt to replay a scratch/redemption request, attempt to redeem an expired coupon, attempt cross-institute redemption — all must fail cleanly

**Exit criteria:** A security review specifically targeting the reward flow finds no path to forge a coupon, claim a reward twice, replay a request to double-redeem, or redeem past expiry — verified with actual concurrency/adversarial test cases, not just code review.

---

## Phase 5 — Social Layer (Leaderboard & Badges Visibility)
**Goal:** Healthy competition without privacy risk.

**Entry criteria:** Phase 4.5 exit criteria met.

**Checklist:**
- [ ] `LeaderboardSnapshot` table live; precomputation job (batch + institute scope, weekly/monthly/all-time)
- [ ] `LeaderboardEntryDTO` Zod schema enforced at API boundary — first name + avatar + XP + rank only
- [ ] Leaderboard screen (student), scoped tabs (batch/institute, weekly/monthly/all-time)
- [ ] Leaderboard widget (mini, embedded in dashboard)
- [ ] Manual privacy audit: confirm no endpoint anywhere leaks email/phone/full name/studentId to another student

**Exit criteria:** Leaderboard is live with real data, and a deliberate attempt to inspect network responses confirms zero PII leakage beyond first name + avatar.

---

## Phase 6 — History, Profile & Analytics
**Goal:** Progress feels permanent and personal; teachers gain real insight.

**Entry criteria:** Phase 5 exit criteria met.

**Checklist:**
- [ ] Test history list (paginated), student-facing
- [ ] Test attempt detail/review screen
- [ ] Student profile screen: avatar, level, tier, badges, streak calendar
- [ ] Avatar upload via Cloudinary signed preset, file-type/size validated
- [ ] Teacher profile screen
- [ ] Teacher: student performance detail view / Student Analytics (accuracy trend, XP history, streak)
- [ ] Teacher: Test Analytics (score distribution, average accuracy, per-question difficulty breakdown)
- [ ] Teacher: batch-level aggregate analytics endpoint + view

**Exit criteria:** A student can review their entire test history and see tangible proof of growth (level, tier, badges, streak calendar); a teacher can drill into any individual student's performance and any individual test's analytics.

---

## Phase 7 — Hardening
**Goal:** Production-readiness, not just feature-completeness.

**Entry criteria:** All feature phases (0–6, including 4.5) complete.

**Checklist:**
- [ ] Full security review against Security Plan (§12), including the dedicated §12.9 Scratch Reward Security threat model: auth, RBAC, rate limiting, input validation, header hardening, PII exposure audit, reward-fraud adversarial testing
- [ ] Load testing on test-submission and leaderboard endpoints (expected concurrent peak: start of class period)
- [ ] Accessibility pass (keyboard navigation, contrast, screen-reader labels on interactive gamification elements)
- [ ] Cross-device QA: low/mid-tier Android, iOS Safari, desktop Chrome/Firefox/Edge
- [ ] Full regression suite run (unit + integration + e2e for auth, test-taking, and gamification flows)
- [ ] Error handling audit: no stack traces or internal messages ever reach the client in production
- [ ] Monitoring/alerting configured (structured logs, abnormal-activity alerts)

**Exit criteria:** QA sign-off across the full regression suite; security review has no open critical/high findings; the app performs acceptably on a representative low-end Android device.

---

## Phase 8 — Pilot Launch
**Goal:** Ship to the first real coaching institute.

**Entry criteria:** Phase 7 exit criteria met.

**Checklist:**
- [ ] Pilot institute seeded in production database
- [ ] Teacher onboarding (account creation, first batch, first test) walked through with real pilot teacher
- [ ] Student onboarding for the pilot batch
- [ ] Production monitoring dashboards live and checked daily during launch week
- [ ] Feedback channel established (even a simple form) for pilot teacher and students
- [ ] Rollback plan documented in case of critical production issue

**Exit criteria:** Real students at the pilot institute are taking real tests, earning real XP, and coming back the next day — measured via actual streak-continuation data, not assumption.

---

## Phase Sequencing Summary

```
Phase 0 (Foundation)
   → Phase 1 (Identity)
      → Phase 2 (Dashboards)
         → Phase 3 (MCQ Engine)              ← critical path bottleneck
            → Phase 4 (Gamification Core)     ← depends entirely on Phase 3 scoring events
               → Phase 4.5 (Scratch Reward Security) ← depends on real XP/streak/challenge events
                  → Phase 5 (Social Layer)
                     → Phase 6 (History, Profile & Analytics)
                        → Phase 7 (Hardening)
                           → Phase 8 (Pilot Launch)
```

No phase after Phase 3 can meaningfully begin before Phase 3's exit criteria are genuinely met — gamification, rewards, leaderboard, and history all depend on real scoring data existing. Phase 4.5 is deliberately sequenced after Phase 4, not merged into it, because reward *generation* has nothing to secure until XP/streak/challenge events actually exist to trigger it.
