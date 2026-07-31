# FEATURES.md
### EduQuest — Feature Ledger
> Tracks every feature's status across the product. Status values: ❌ Not Started · 🟡 In Progress · ✅ Done · 🧊 Future (post-MVP, designed for but not built).
> Update this file whenever a feature changes status — this is the canonical answer to "is X built yet?"

**Last updated:** 2026-07-23 (architecture v1.2 — gamification, reward security, and dashboard depth added)

---

## 1. MVP Features (Version 1)

### 1.1 Authentication & Identity
| Feature | Status | Notes |
|---|---|---|
| Student registration | ❌ Not Started | |
| Teacher registration | ❌ Not Started | |
| Student login | ❌ Not Started | JWT access + refresh token |
| Teacher login | ❌ Not Started | Same auth service, role-differentiated |
| Session refresh (silent) | ❌ Not Started | Rotating refresh token, reuse detection |
| Logout (single session) | ❌ Not Started | |
| Role-based route protection | ❌ Not Started | Frontend guard + backend middleware |

### 1.2 Student Dashboard
| Feature | Status | Notes |
|---|---|---|
| Dashboard shell / layout | ❌ Not Started | |
| XP progress bar (current level progress) | ❌ Not Started | Animated fill, Framer Motion |
| Streak display | ❌ Not Started | Animated flame, current + longest streak |
| Streak calendar | ❌ Not Started | Month-grid heatmap from `StreakLog` |
| Today's Challenge widget | ❌ Not Started | Most relevant active challenge, live progress |
| Weekly Progress widget | ❌ Not Started | Aggregate progress across active weekly challenge(s) |
| Best Rank display | ❌ Not Started | From latest `LeaderboardSnapshot` |
| Total XP display | ❌ Not Started | |
| Accuracy percentage display | ❌ Not Started | Rolling or all-time, TBD in Phase 2 design |
| Recent Achievements strip | ❌ Not Started | Latest `StudentBadge` entries |
| "Today's test" / upcoming test card | ❌ Not Started | |
| Daily login reward modal | ❌ Not Started | Auto-triggered once per day on first open |

### 1.3 Teacher Dashboard
| Feature | Status | Notes |
|---|---|---|
| Dashboard shell / layout | ❌ Not Started | |
| Upcoming/published test list | ❌ Not Started | |
| Class performance snapshot | ❌ Not Started | Aggregate from `TestAttempt` |
| Create test | ❌ Not Started | |
| Edit test | ❌ Not Started | |
| Delete test | ❌ Not Started | |
| Publish test | ❌ Not Started | |
| Unpublish test | ❌ Not Started | |
| View leaderboard (teacher view) | ❌ Not Started | Same privacy-safe payload as student view |
| Reward redemption console | ❌ Not Started | Coupon lookup, teacher approval/rejection, logs to `RewardAuditLog` |
| Student analytics | ❌ Not Started | Per-student accuracy trend, XP history, streak |
| Test analytics | ❌ Not Started | Score distribution, average accuracy, per-question difficulty breakdown |

### 1.4 MCQ Test System
| Feature | Status | Notes |
|---|---|---|
| Test creation (teacher) | ❌ Not Started | Title, batch, subject, duration, XP reward |
| Question builder (MCQ, options, correct answer) | ❌ Not Started | Supports image upload via Cloudinary |
| Test edit (teacher) | ❌ Not Started | |
| Test delete (teacher) | ❌ Not Started | |
| Test publish/unpublish/close workflow | ❌ Not Started | |
| Test instructions screen (student) | ❌ Not Started | |
| Test-taking flow (question renderer) | ❌ Not Started | One question at a time or scrollable — TBD in Phase 3 design |
| Timer (client display) | ❌ Not Started | Cosmetic countdown |
| Timer (server enforcement) | ❌ Not Started | Server validates elapsed time independently — non-negotiable |
| Answer autosave | ❌ Not Started | Per-question `POST` on selection |
| Manual submit | ❌ Not Started | |
| Auto-submit on timer expiry | ❌ Not Started | |
| Scoring engine | ❌ Not Started | Runs server-side only |
| Result / score reveal screen | ❌ Not Started | Animated reveal |
| Answer review (post-submission) | ❌ Not Started | Shows correct/incorrect only after submission |

### 1.5 Gamification Core
| Feature | Status | Notes |
|---|---|---|
| XP engine (ledger-based) | ❌ Not Started | `XPLog` append-only, `xpTotal` derived |
| Level system | ❌ Not Started | Driven by `LevelDefinition` table, admin-configurable |
| Tier system (Bronze/Silver/Gold/Platinum/Diamond) | ❌ Not Started | `LevelDefinition.tier`, avatar frame + dashboard accent |
| Level-up animation/celebration | ❌ Not Started | |
| Tier-up celebration (bigger visual moment than level-up) | ❌ Not Started | |
| XP gain animations ("+XP" floating burst) | ❌ Not Started | Framer Motion, fires on every XP award |
| Daily streak engine | ❌ Not Started | `StreakLog`, calendar-day based |
| Streak calendar (month-grid heatmap) | ❌ Not Started | |
| Daily login rewards | ❌ Not Started | `DailyLoginClaim`, unique `(studentId, date)` — replay-safe by DB constraint |
| Weekly challenges | ❌ Not Started | `Challenge` (type=WEEKLY) + `StudentChallengeProgress` |
| Monthly challenges | ❌ Not Started | `Challenge` (type=MONTHLY) + `StudentChallengeProgress` |
| Challenge progress UI ("Today's Challenge", "Weekly Progress") | ❌ Not Started | |
| Scratch card reward system | ❌ Not Started | Canvas scratch-reveal, Framer Motion |
| Scratch card reward pool config | ❌ Not Started | XP bonus / badge / cosmetic / physical voucher, data-driven |
| **Scratch card server-only crypto-secure generation** | ❌ Not Started | `crypto.randomBytes`/`randomInt`; never client-influenced — hard security requirement |
| **Scratch card unique Coupon ID** | ❌ Not Started | High-entropy, unique, unguessable |
| **Scratch card one-time redemption state machine** | ❌ Not Started | `PENDING → SCRATCHED → REDEEMED`, atomic status-guarded transitions |
| **Scratch card expiry handling** | ❌ Not Started | `expiresAt`, server-revalidated at redemption regardless of client display |
| **Teacher verification for redemption** | ❌ Not Started | Required for `PHYSICAL_VOUCHER`; same-institute check; `redeemedByTeacherId` recorded |
| **Reward audit log (every scratch event)** | ❌ Not Started | `RewardAuditLog`, append-only, covers generation through redemption/rejection |
| **Anti-replay / anti-duplicate-claim protection** | ❌ Not Started | Idempotent endpoints, unique constraint on `(triggerSource, refId)`, race-safe atomic updates |
| Badge engine | ❌ Not Started | Milestone-based (streak, XP, accuracy, test count, challenge completion) |
| Badge display (profile) | ❌ Not Started | |
| Confetti burst on achievement moments | ❌ Not Started | Test completion, level-up, tier-up, badge, challenge completion |
| Motivational messages (contextual, post-action) | ❌ Not Started | Never shaming a low score; tone-aware |

### 1.6 Leaderboard
| Feature | Status | Notes |
|---|---|---|
| Batch-scoped leaderboard | ❌ Not Started | |
| Institute-scoped leaderboard | ❌ Not Started | |
| Weekly / monthly / all-time periods | ❌ Not Started | Precomputed via `LeaderboardSnapshot` |
| Privacy-safe payload (first name + avatar only) | ❌ Not Started | Enforced via dedicated response DTO |

### 1.7 Profile & History
| Feature | Status | Notes |
|---|---|---|
| Student profile screen | ❌ Not Started | Avatar, level, badges, streak calendar |
| Avatar upload | ❌ Not Started | Cloudinary signed upload |
| Test history list | ❌ Not Started | Paginated |
| Test attempt detail / review | ❌ Not Started | |
| Teacher profile screen | ❌ Not Started | |

---

## 2. Future Features (Post-MVP — Designed For, Not Built)

These are explicitly **not** in Version 1 scope, but the architecture (see `EduQuest_Architecture_Plan.md` §14) guarantees each can be added additively — no rewrites of MVP code required.

| Feature | Status | Enabled by (existing MVP design) |
|---|---|---|
| Attendance | 🧊 Future | `Batch`/`Institute` structure already in place |
| Homework / Assignments | 🧊 Future | Reuses `Question`/`Topic` infrastructure |
| AI Analysis / Weak Topic Detection | 🧊 Future | `AnswerLog` already captures per-question, per-topic data from MVP launch |
| Parent Portal | 🧊 Future | `StudentProfile.parentId` and `User.role = PARENT` already reserved |
| Fees | 🧊 Future | New tables tied to `studentId`/`instituteId`, zero coupling to academic tables |
| Notifications (Push) | 🧊 Future | Internal event hooks (`onTestPublished`, `onXPAwarded`, `onChallengeCompleted`, etc.) already emitted |
| Report Cards (PDF) | 🧊 Future | Aggregation layer over existing `TestAttempt`/`AnswerLog`/`XPLog`, rendered to PDF |
| Video Lectures | 🧊 Future | Cloudinary already integrated; new `ContentResource` table |
| PDF Notes | 🧊 Future | Same `ContentResource` pattern as video |
| AI Tutor | 🧊 Future | Consumes existing `AnswerLog` + `Topic` weakness data as LLM context |
| Multi-institute / white-label | 🧊 Future | `Institute` is already the tenant root for every table (§5.3) |
| Admin Panel (for XP/Level config, institute management) | 🧊 Future | `LevelDefinition` and `Institute` tables already structured for admin CRUD |
| Streak-freeze tokens | 🧊 Future | `StreakLog` schema already supports this extension |

---

## 3. Feature Count Summary

- **MVP features tracked:** 80
- **MVP features complete:** 0
- **MVP features in progress:** 0
- **Future features scoped (not built):** 13

---

## 4. How to Use This File

- Never mark a feature ✅ Done until it is production-ready per the project rules (no placeholders, no TODOs, responsive, tested).
- When a feature moves from ❌ to 🟡, add a one-line note on what's blocking completion.
- When a future (🧊) feature gets scheduled into an actual version, move it into a new "Version 2" section rather than editing it in place, so the history of what shipped when stays clear.
