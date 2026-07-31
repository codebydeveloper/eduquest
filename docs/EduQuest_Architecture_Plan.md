# EduQuest — Complete Architecture & Planning Document
### India's Most Engaging Learning Platform for Coaching Institutes
**Version:** 1.2 (Pre-Development Planning — Gamification, Reward Security & Dashboard Depth Added)
**Status:** Awaiting Final Approval — No Code Written

> **Changelog v1.1 → v1.2:** Expanded gamification (daily login, weekly/monthly challenges, tier system, motivational messages), hardened the Scratch Reward System into a fraud-resistant, teacher-verified redemption flow, deepened both dashboards, and confirmed future-ready coverage for Attendance, Homework, Parent Portal, AI Weak Topic Analysis, Push Notifications, PDF Report Cards, and Multi-Institute support. No code has been affected — planning only.

### Confirmed Decisions (Locked for MVP)
| Decision | Choice |
|---|---|
| Monorepo tool | Turborepo |
| Frontend hosting | Vercel |
| Backend hosting | Railway |
| Database hosting | Neon (Serverless PostgreSQL) |
| XP/Level thresholds | Fully admin-configurable, seeded with defaults below |
| Institute model | Single pilot institute at launch; schema is multi-tenant-ready |
| Leaderboard identity | First name + avatar only — no surnames, no PII, ever |

---

## 1. Vision & Product Philosophy

EduQuest is not a school ERP. It is a **learning game disguised as a coaching platform**. Every design and engineering decision is filtered through one question: *"Does this make a student want to open the app again tomorrow?"*

Core product pillars:
- **Instant gratification** — XP, streaks, and scratch cards trigger dopamine immediately after effort.
- **Visible progress** — levels, badges, and leaderboards make growth tangible.
- **Low friction for teachers** — test creation and grading must take minutes, not hours.
- **Built to extend** — every schema and module is designed so Phase 2 features (attendance, fees, AI tutor) slot in without breaking Phase 1.

---

## 2. Team Roles & Ownership

| Role | Owns |
|---|---|
| CEO | Vision, prioritization, scope discipline |
| Product Manager | Feature specs, roadmap, dependency sequencing |
| Senior UI/UX Designer | Screen flows, motion design, gamification psychology |
| Senior Frontend Developer | Next.js app, component architecture, state management |
| Senior Backend Developer | Express API, business logic, auth |
| Senior Database Architect | PostgreSQL schema, indexing, migrations |
| Senior Cyber Security Engineer | Threat modeling, auth hardening, data protection |
| DevOps Engineer | CI/CD, environments, monitoring, deployment |
| QA Tester | Test plans, edge cases, regression suites |

---

## 3. Complete Software Architecture

### 3.1 High-Level System Architecture

```
                          ┌─────────────────────────┐
                          │        CLIENT LAYER      │
                          │  Next.js 14 (App Router) │
                          │  React + TypeScript      │
                          │  TailwindCSS + Framer     │
                          │  Motion                  │
                          └────────────┬─────────────┘
                                       │ HTTPS (REST, JSON)
                                       │ React Query (caching/sync)
                          ┌────────────▼─────────────┐
                          │        API GATEWAY        │
                          │  Express.js (Node.js)     │
                          │  JWT Auth Middleware       │
                          │  Rate Limiter / Helmet     │
                          │  Zod Validation Layer      │
                          └────────────┬─────────────┘
                                       │
                 ┌─────────────────────┼─────────────────────┐
                 │                     │                     │
        ┌────────▼────────┐  ┌─────────▼────────┐  ┌─────────▼────────┐
        │  Service Layer    │  │  Service Layer    │  │  Service Layer    │
        │  Auth / Users      │  │  Tests / MCQ       │  │  Gamification      │
        │  (bcrypt, JWT)     │  │  Engine            │  │  (XP, Streak,      │
        │                    │  │                    │  │  Leaderboard)      │
        └────────┬────────┘  └─────────┬────────┘  └─────────┬────────┘
                 │                     │                     │
                 └─────────────────────┼─────────────────────┘
                                       │
                          ┌────────────▼─────────────┐
                          │   Prisma ORM (Type-Safe)  │
                          └────────────┬─────────────┘
                                       │
                          ┌────────────▼─────────────┐
                          │  PostgreSQL (Neon, serverless,│
                          │  branching for preview envs)  │
                          └───────────────────────────┘

  Deployment targets: Frontend → Vercel · Backend API → Railway · DB → Neon

        ┌───────────────────────────┐   ┌───────────────────────────┐
        │  Cloudinary (Media CDN)    │   │  Redis (future: caching,  │
        │  Avatars, question images  │   │  leaderboard cache,       │
        └───────────────────────────┘   │  session/rate-limit store)│
                                          └───────────────────────────┘
```

### 3.2 Architectural Decisions

- **Monorepo** (Turborepo or npm workspaces) with `apps/web`, `apps/api`, `packages/shared` (shared TypeScript types + Zod schemas used by both frontend and backend — single source of truth for validation).
- **Next.js App Router** for the frontend: server components for static/SEO-friendly pages (landing, login), client components for interactive dashboards.
- **Express API as a separate service** (not Next.js API routes) — keeps backend independently scalable/deployable, and future mobile apps (parent app) can hit the same API.
- **Layered backend**: `routes → controllers → services → repositories (Prisma)`. Business logic never lives in route handlers.
- **Stateless JWT auth** with short-lived access tokens + long-lived refresh tokens (rotation-based), so horizontal scaling is trivial.
- **React Query** owns all server state; local UI state (animations, modals) stays in component state — no Redux needed for MVP.
- **Soft-delete + audit columns** (`createdAt`, `updatedAt`, `deletedAt`) on all core tables from day one, so future admin/reporting features don't require migrations.
- **Event-driven hooks reserved** (e.g., `onTestSubmitted`, `onXPAwarded`) implemented as internal service calls now, structured so they can become a real message queue (BullMQ/Redis) later without refactoring callers.

---

## 4. Folder Structure

```
eduquest/
├── apps/
│   ├── web/                          # Next.js frontend
│   │   ├── app/
│   │   │   ├── (auth)/
│   │   │   │   ├── login/student/page.tsx
│   │   │   │   ├── login/teacher/page.tsx
│   │   │   │   └── register/page.tsx
│   │   │   ├── (student)/
│   │   │   │   ├── dashboard/page.tsx
│   │   │   │   ├── challenges/page.tsx
│   │   │   │   ├── test/[testId]/page.tsx
│   │   │   │   ├── test/[testId]/result/page.tsx
│   │   │   │   ├── leaderboard/page.tsx
│   │   │   │   ├── history/page.tsx
│   │   │   │   ├── rewards/page.tsx
│   │   │   │   └── profile/page.tsx
│   │   │   ├── (teacher)/
│   │   │   │   ├── dashboard/page.tsx
│   │   │   │   ├── tests/page.tsx
│   │   │   │   ├── tests/create/page.tsx
│   │   │   │   ├── tests/[testId]/edit/page.tsx
│   │   │   │   ├── tests/[testId]/results/page.tsx
│   │   │   │   ├── tests/[testId]/analytics/page.tsx
│   │   │   │   ├── students/page.tsx
│   │   │   │   ├── students/[studentId]/page.tsx
│   │   │   │   ├── leaderboard/page.tsx
│   │   │   │   ├── rewards/redeem/page.tsx
│   │   │   │   └── profile/page.tsx
│   │   │   ├── layout.tsx
│   │   │   └── globals.css
│   │   ├── components/
│   │   │   ├── ui/                   # Buttons, Cards, Modals, Inputs (design system)
│   │   │   ├── gamification/         # XPBar, StreakFlame, ScratchCard, LevelBadge
│   │   │   ├── test/                 # QuestionCard, Timer, OptionSelector, ProgressDots
│   │   │   ├── dashboard/            # StatCard, ActivityFeed, LeaderboardWidget
│   │   │   └── layout/               # Navbar, Sidebar, MobileTabBar
│   │   ├── lib/
│   │   │   ├── api-client.ts         # Axios/fetch wrapper with interceptors
│   │   │   ├── query-client.ts       # React Query config
│   │   │   └── utils.ts
│   │   ├── hooks/                    # useAuth, useXP, useTimer, useTestSession
│   │   ├── stores/                   # lightweight client state (zustand, if needed)
│   │   ├── types/                    # frontend-only types
│   │   ├── public/
│   │   └── next.config.ts
│   │
│   └── api/                          # Express backend
│       ├── src/
│       │   ├── routes/
│       │   │   ├── auth.routes.ts
│       │   │   ├── student.routes.ts
│       │   │   ├── teacher.routes.ts
│       │   │   ├── test.routes.ts
│       │   │   ├── question.routes.ts
│       │   │   ├── gamification.routes.ts
│       │   │   ├── challenge.routes.ts
│       │   │   ├── reward.routes.ts
│       │   │   ├── analytics.routes.ts
│       │   │   └── leaderboard.routes.ts
│       │   ├── controllers/
│       │   ├── services/
│       │   │   ├── auth.service.ts
│       │   │   ├── test.service.ts
│       │   │   ├── scoring.service.ts
│       │   │   ├── xp.service.ts
│       │   │   ├── streak.service.ts
│       │   │   ├── challenge.service.ts
│       │   │   ├── dailyLogin.service.ts
│       │   │   ├── reward.service.ts         # crypto-secure coupon generation & state machine
│       │   │   ├── analytics.service.ts
│       │   │   └── leaderboard.service.ts
│       │   ├── middlewares/
│       │   │   ├── auth.middleware.ts       # JWT verify + role guard
│       │   │   ├── validate.middleware.ts   # Zod validation
│       │   │   ├── rateLimiter.middleware.ts
│       │   │   └── errorHandler.middleware.ts
│       │   ├── prisma/
│       │   │   ├── schema.prisma
│       │   │   └── migrations/
│       │   ├── config/
│       │   │   ├── env.ts
│       │   │   └── cloudinary.ts
│       │   ├── utils/
│       │   │   ├── jwt.ts
│       │   │   ├── password.ts
│       │   │   └── logger.ts
│       │   └── server.ts
│       └── tests/                    # Jest/Supertest suites
│
├── packages/
│   └── shared/
│       ├── schemas/                  # Zod schemas (shared frontend + backend)
│       ├── types/                    # Shared TS types (User, Test, XP events)
│       └── constants/                # XP values, level thresholds, roles
│
├── .github/workflows/                # CI/CD pipelines
├── docker-compose.yml                # local Postgres + Redis
├── turbo.json
└── package.json
```

---

## 5. Database Design

### 5.1 Entity Relationship Overview

```
Institute ──< Batch ──< Enrollment >── Student ──< TestAttempt >── Test ──< Question ──< Option
   │                                     │                             │
   │                                     ├──< XPLog                    └──< Subject / Topic
   │                                     ├──< StreakLog
   │                                     ├──< ScratchCardReward
   │                                     └──< Badge (via StudentBadge)
   │
   └──< Teacher (via Institute-Teacher link)
```

### 5.2 Core Tables (MVP)

**User** (base identity table — shared by Student & Teacher via `role`)
| Column | Type | Notes |
|---|---|---|
| id | UUID (PK) | |
| email | String, unique | |
| phone | String, unique, nullable | |
| passwordHash | String | bcrypt |
| role | Enum(STUDENT, TEACHER, ADMIN, PARENT) | future-proofed now |
| name | String | |
| avatarUrl | String, nullable | Cloudinary URL |
| isActive | Boolean | default true |
| createdAt / updatedAt / deletedAt | DateTime | soft delete |

**StudentProfile**
| Column | Type | Notes |
|---|---|---|
| id | UUID (PK) | |
| userId | UUID (FK → User) | |
| instituteId | UUID (FK) | |
| batchId | UUID (FK, nullable) | |
| xpTotal | Int | default 0 |
| level | Int | default 1 |
| currentStreak | Int | default 0 |
| longestStreak | Int | default 0 |
| lastActivityDate | Date, nullable | drives streak logic |
| parentId | UUID (FK → User, nullable) | future parent linkage |

**TeacherProfile**
| Column | Type | Notes |
|---|---|---|
| id | UUID (PK) | |
| userId | UUID (FK → User) | |
| instituteId | UUID (FK) | |
| subjectSpecialization | String[] | |

**Institute**
| id, name, city, subdomain (future white-label), createdAt |

**Batch** (class/section, e.g. "Class 10 - Batch A")
| id, instituteId (FK), name, subject, teacherId (FK), createdAt |

**Subject** / **Topic** (hierarchical — Topic belongs to Subject)
| id, name, subjectId (self-ref for Topic), instituteId |

**Test**
| Column | Type | Notes |
|---|---|---|
| id | UUID (PK) | |
| title | String | |
| createdByTeacherId | UUID (FK) | |
| batchId | UUID (FK) | |
| subjectId | UUID (FK) | |
| durationMinutes | Int | powers Timer |
| totalMarks | Int | |
| xpReward | Int | base XP for completion |
| status | Enum(DRAFT, PUBLISHED, CLOSED) | |
| scheduledAt / expiresAt | DateTime, nullable | |

**Question**
| id, testId (FK), text, imageUrl (nullable, Cloudinary), topicId (FK), marks, difficulty (Enum: EASY/MEDIUM/HARD), order |

**Option**
| id, questionId (FK), text, isCorrect (Boolean), order |

**TestAttempt**
| Column | Type | Notes |
|---|---|---|
| id | UUID (PK) | |
| studentId | UUID (FK) | |
| testId | UUID (FK) | |
| startedAt / submittedAt | DateTime | |
| timeTakenSeconds | Int | |
| score | Int | |
| totalMarks | Int | |
| accuracyPercent | Float | |
| xpEarned | Int | |
| status | Enum(IN_PROGRESS, SUBMITTED, AUTO_SUBMITTED) | timer expiry handling |

**AnswerLog** (one row per question answered — critical for future "weak topic detection")
| id, testAttemptId (FK), questionId (FK), selectedOptionId (FK, nullable), isCorrect, timeTakenSeconds |

### 5.3 Multi-Tenancy Strategy (Single Institute Now, Multi-Institute Later)

For MVP, only one row will exist in `Institute`, and the pilot institute's `id` can be treated as a constant by seed scripts. However, the architecture enforces **tenant isolation from day one** so scaling to many coaching centers later needs zero schema rework:

- **Shared-schema, row-level tenancy**: every tenant-scoped table (`StudentProfile`, `TeacherProfile`, `Batch`, `Subject`, `Test`, `LeaderboardSnapshot`, future `FeeInvoice`, etc.) carries an `instituteId` foreign key, not just tables that "need" it today.
- **Query-layer enforcement**: every Prisma repository method that reads/writes tenant data requires `instituteId` as a mandatory parameter — never optional — even though only one institute exists right now. This makes it structurally impossible to "forget" tenant scoping when a second institute is added.
- **Auth token carries `instituteId`**: the JWT payload includes the user's `instituteId` from day one, so middleware can auto-scope every request without touching route logic later.
- **Subdomain-ready**: `Institute.subdomain` field is reserved now (e.g. `pilot.eduquest.in`) so white-labeled institute portals are a routing/DNS change, not a data model change, when that's prioritized.
- **No cross-tenant leakage by construction**: leaderboard, batches, and analytics queries always filter by `instituteId` — this is a security requirement as much as a scaling one (see Section 12).

### 5.4 Gamification Tables

**XPLog** (immutable ledger — never overwrite totals, always append and derive)
| id, studentId, source (Enum: TEST_COMPLETION, STREAK_BONUS, BADGE, DAILY_LOGIN, CHALLENGE_COMPLETION), amount, refId (nullable, e.g. testAttemptId/challengeId), createdAt |

**LevelDefinition** (config table, not hardcoded — fully editable from the future Admin Panel)
| level, xpRequired, title (e.g. "Rookie", "Scholar", "Mastermind"), tier (Enum: BRONZE, SILVER, GOLD, PLATINUM, DIAMOND), badgeIconUrl |

Default seed data for MVP launch (editable anytime, no deploy required):
| Level | XP Required | Suggested Title | Tier |
|---|---|---|---|
| 1 | 0 | Rookie | Bronze |
| 2 | 100 | Explorer | Bronze |
| 3 | 250 | Achiever | Silver |
| 4 | 450 | Scholar | Gold |
| 5 | 700 | Mastermind | Platinum |

The `tier` field groups levels into the Bronze → Silver → Gold → Platinum → Diamond progression requested for the platform. Diamond is reserved for levels beyond the MVP seed (Level 6+), added purely as data once the admin panel exists — no schema change needed. Tier drives a visual theme (accent color, frame around the avatar) on the dashboard, distinct from the numeric level itself.

Because this is a database table (not a hardcoded constant), an Admin Panel screen (future) can add Level 6+, edit thresholds, or rename titles/tiers without a code change — only a data update.

**Badge**
| id, name, description, iconUrl, criteriaType (Enum: STREAK, XP_MILESTONE, ACCURACY, TEST_COUNT, CHALLENGE_COMPLETION), criteriaValue |

**StudentBadge** (join table — the "Achievement Badges" and "Recent Achievements" feed reads from here)
| id, studentId, badgeId, earnedAt |

**DailyLoginClaim** (backs the Daily Login Rewards feature; one row per student per calendar day, enforced by a unique constraint on `(studentId, date)` to make double-claiming structurally impossible)
| id, studentId, date, xpAwarded, claimedAt |

**Challenge** (config table for Weekly & Monthly Challenges — admin/teacher-defined, not hardcoded)
| Column | Type | Notes |
|---|---|---|
| id | UUID (PK) | |
| instituteId | UUID (FK) | tenant-scoped |
| type | Enum(WEEKLY, MONTHLY) | |
| title | String | e.g. "Answer 50 questions this week" |
| description | String | |
| criteriaType | Enum(TESTS_COMPLETED, QUESTIONS_ANSWERED, ACCURACY_THRESHOLD, XP_EARNED) | |
| criteriaTarget | Int | the number to hit |
| xpReward | Int | |
| startDate / endDate | DateTime | defines the active window |
| isActive | Boolean | |

**StudentChallengeProgress** (tracks each student's live progress toward each active challenge — this is what powers "Today's Challenge" and "Weekly Progress" on the dashboard)
| id, studentId, challengeId, progressValue, isCompleted, completedAt, rewardClaimed (Boolean), createdAt/updatedAt |

**StreakLog**
| id, studentId, date, wasActive (Boolean) — powers streak-freeze logic later and the Streak Calendar UI |

**LeaderboardSnapshot** (denormalized, refreshed periodically — avoids expensive live aggregation)
| id, scopeType (Enum: BATCH, INSTITUTE, GLOBAL), scopeId, studentId, rank, xpTotal, periodType (Enum: WEEKLY, MONTHLY, ALL_TIME), generatedAt |

### 5.5 Scratch Reward System — Hardened Design

The scratch card is the single highest-value target for cheating in a gamified platform (fake wins, replayed claims, forged coupons), so it gets a dedicated, security-first schema rather than a simple "reward" row.

**ScratchCardReward**
| Column | Type | Notes |
|---|---|---|
| id | UUID (PK) | |
| studentId | UUID (FK) | |
| instituteId | UUID (FK) | tenant-scoped, so a coupon can never be redeemed cross-institute |
| couponId | String, unique | cryptographically random, generated server-side only (Section 12.9) — never derived from user/predictable data |
| triggerSource | Enum(TEST_COMPLETION, STREAK_MILESTONE, CHALLENGE_COMPLETION) + refId | what earned this card, for audit traceability |
| rewardType | Enum(XP_BONUS, BADGE, COSMETIC, PHYSICAL_VOUCHER) | `PHYSICAL_VOUCHER` reserved for institute-specific real-world rewards (e.g. stationery, discount), which is why teacher verification exists |
| rewardValue | String/Int | interpreted per `rewardType` |
| status | Enum(PENDING, SCRATCHED, REDEEMED, EXPIRED, VOID) | explicit state machine — see below |
| isScratched | Boolean | |
| scratchedAt | DateTime, nullable | |
| expiresAt | DateTime | every reward has a hard expiry |
| redeemedAt | DateTime, nullable | |
| redeemedByTeacherId | UUID (FK → TeacherProfile, nullable) | required for `rewardType = PHYSICAL_VOUCHER`; teacher who verified/approved redemption |
| createdAt | DateTime | |

**RewardAuditLog** (append-only — every single lifecycle event on every scratch card is recorded here; nothing about a reward's history is ever mutated or deleted)
| Column | Type | Notes |
|---|---|---|
| id | UUID (PK) | |
| scratchCardId | UUID (FK) | |
| eventType | Enum(GENERATED, SCRATCHED, REDEMPTION_ATTEMPTED, REDEEMED, REDEMPTION_REJECTED, EXPIRED, VOIDED) | |
| actorId | UUID (FK → User, nullable) | who triggered the event (student, teacher, or system for expiry) |
| actorRole | Enum(STUDENT, TEACHER, SYSTEM) | |
| ipAddress | String, nullable | captured server-side on scratch/redemption calls |
| metadata | JSON, nullable | e.g. rejection reason, device info |
| createdAt | DateTime | |

**State machine (enforced server-side, not just documented):**
```
PENDING ──(student scratches)──► SCRATCHED ──(teacher verifies)──► REDEEMED
   │                                  │
   └──(expiresAt passes)──► EXPIRED   └──(expiresAt passes)──► EXPIRED
```
A card can never move backward, never skip a state, and `REDEEMED` is terminal — this alone eliminates the entire class of "redeem the same coupon twice" bugs, because the transition `SCRATCHED → REDEEMED` is a single atomic database transaction guarded by the current `status` value (optimistic locking), so two simultaneous redemption requests for the same coupon cannot both succeed even under a race condition.

Full generation, anti-replay, and verification mechanics are specified in **Section 12.9 (Scratch Reward Security)**.

### 5.6 Design Principles Behind the Schema

1. **XP is an event ledger, not a mutable counter** — `StudentProfile.xpTotal` is a cached/derived value, recomputed from `XPLog`. This makes XP fully auditable (important for disputes: "why did I lose XP?") and safe for future features like XP-decay or admin corrections.
2. **AnswerLog exists from day one**, even though "Weak Topic Detection" is a future feature — because retrofitting per-question-answer tracking after users have history is painful. We capture it now, analyze it later.
3. **Leaderboard is precomputed**, not a live `ORDER BY` query — this scales to thousands of concurrent students without hammering Postgres, and is straightforward to move to Redis sorted sets later.
4. **Everything hangs off `Institute`** — this is what makes EduQuest multi-tenant-ready for selling to many coaching centers, not just one.
5. **Rewards are never generated or trusted from the client** — `couponId` and `rewardValue` are produced exclusively by the backend using a cryptographically secure random source, and every state change is both guarded by an atomic status check and permanently recorded in `RewardAuditLog`, so the scratch card system cannot be forged, replayed, or double-redeemed even by a technically sophisticated student.

---

## 6. Development Roadmap

| Phase | Goal | Key Deliverables |
|---|---|---|
| **Phase 0 — Foundation** | Environment & scaffolding | Monorepo setup, CI/CD skeleton, Prisma schema, design system tokens, auth boilerplate |
| **Phase 1 — Identity** | Students & teachers can log in | JWT auth, role-based routing, profile CRUD |
| **Phase 2 — Core Dashboards** | Both roles see a home base | Student dashboard shell, Teacher dashboard shell, navigation |
| **Phase 3 — MCQ Test Engine** | The heart of the product | Test creation/edit/delete (teacher), publish/unpublish, test-taking flow (student), Timer, auto-submit, scoring engine |
| **Phase 4 — Gamification Core** | Make it addictive | XP engine, Level + Tier system, Streak engine, Daily Login Rewards, Weekly/Monthly Challenges, XP animations, Confetti, Motivational Messages |
| **Phase 4.5 — Scratch Reward System (Security-First)** | Make rewards trustworthy | Crypto-secure coupon generation, one-time redemption state machine, teacher Redemption Console, full `RewardAuditLog` |
| **Phase 5 — Social Layer** | Competition drives retention | Leaderboard (batch/institute), achievement badges |
| **Phase 6 — History & Profile & Analytics** | Progress feels permanent, teachers get insight | Test history, performance charts, profile customization, Student Analytics, Test Analytics |
| **Phase 7 — Hardening** | Production-readiness | Security audit (incl. reward-fraud testing), load testing, accessibility pass, QA regression |
| **Phase 8 — Launch** | Ship to first coaching institute | Onboarding flow, monitoring, feedback loop |

---

## 7. Feature Dependency Graph

```
Auth (JWT + Roles)
   │
   ├──► Student Profile ──► Student Dashboard
   │         │
   │         └──► XP Engine ──► Level System ──► Tier System ──► Leaderboard
   │                  │
   │                  ├──► Streak Engine ──► Scratch Card Generation (crypto-secure)
   │                  │                              │
   │                  │                              ▼
   │                  │                     Scratch Card Redemption
   │                  │                     (Teacher Verification + Audit Log)
   │                  ├──► Daily Login Reward (idempotent per day)
   │                  ├──► Weekly/Monthly Challenges ──► Challenge Completion ──► Bonus Scratch Card
   │                  └──► Badge Engine
   │
   └──► Teacher Profile ──► Teacher Dashboard ──► Test Creation/Edit/Delete
                                                       │
                                                       ▼
                                              MCQ Test Engine ──► Timer ──► Publish/Unpublish
                                                       │
                                                       ▼
                                              Scoring Service ──► XP Engine (triggers)
                                                       │
                                                       ▼
                                              Test History / AnswerLog ──► Test & Student Analytics
                                                       │
                                        (future) ──► Weak Topic Detection / AI Analysis
```

**Critical path:** Auth → Profiles → MCQ Engine → Scoring → XP Engine → Gamification Layer → Scratch Reward Generation → Teacher Redemption. Nothing in gamification can be built before scoring exists, because every reward is triggered by a scoring event, and redemption cannot be built before generation exists, because there is nothing yet to verify.

---

## 8. Project Timeline (MVP, aggressive but realistic for a small senior team)

| Week | Focus |
|---|---|
| 1 | Monorepo, CI/CD, DB schema finalized (incl. gamification/reward tables), design system tokens, Figma-equivalent screen flows |
| 2 | Auth (register/login for student & teacher), JWT + refresh flow, protected routing |
| 3 | Dashboard shells (student + teacher), navigation, responsive layout foundation |
| 4 | Test creation/edit/delete flow (teacher side) + publish/unpublish — questions, options, scheduling |
| 5 | Test-taking flow (student side) — question renderer, Timer, answer state machine |
| 6 | Scoring engine, auto-submit on timer expiry, TestAttempt + AnswerLog persistence |
| 7 | XP engine + Level/Tier system + animated XP bar + XP gain animations |
| 8 | Streak engine + Streak Calendar + Daily Login Rewards + Weekly/Monthly Challenges |
| 9 | Scratch Card generation (crypto-secure) + reveal animation + Teacher Redemption Console + `RewardAuditLog` |
| 10 | Leaderboard (batch + institute scope) + Achievement Badges + Confetti + Motivational Messages |
| 11 | Test history, performance visualizations, Profile screen, Test Analytics, Student Analytics |
| 12 | Security hardening pass (incl. reward-fraud adversarial testing), QA regression, accessibility, performance/load testing |
| 13 | Bug bash, polish animations, pilot launch with one coaching institute |

---

## 9. Screen List

### Student
1. Splash / Onboarding
2. Student Login
3. Student Dashboard — now a rich home screen composed of: XP progress bar, Today's Challenge card, Weekly Progress widget, Best Rank badge, Total XP, Accuracy %, Streak Calendar (month view), Recent Achievements strip
4. Daily Login Reward modal (auto-triggered once per day on first open)
5. Challenges Screen (active weekly + monthly challenges, progress bars)
6. Test Instructions (pre-test screen)
7. Test Taking Screen (question + timer + progress)
8. Test Submission Confirmation
9. Result / Score Reveal (animated, includes Confetti Burst + motivational message)
10. Scratch Card Reveal Screen
11. Reward Redemption Status screen (shows coupon status: pending / scratched / redeemed / expired)
12. Leaderboard
13. Test History (list)
14. Test Attempt Detail (review answers)
15. Profile & Achievements (badges, level, tier, streak calendar)
16. Settings

### Teacher
1. Teacher Login
2. Teacher Dashboard (upcoming tests, class performance snapshot, quick links to analytics)
3. Test List (drafts/published/closed) — full CRUD entry point
4. Create/Edit Test (question builder)
5. Test Publish/Unpublish confirmation flow
6. Test Analytics (per-test: score distribution, average accuracy, question-level difficulty breakdown)
7. Test Results Overview (class performance, per-student breakdown)
8. Student List / Batch Management
9. Student Detail / Student Analytics (individual performance history, weak topics once AI analysis ships)
10. Leaderboard (teacher view — same privacy-safe payload as student view)
11. Reward Redemption Console — teacher scans/enters a student's Coupon ID, verifies identity, and approves or rejects redemption; every action logged to `RewardAuditLog`
12. Teacher Profile

### Shared
13. 404 / Error states
14. Empty states (no tests yet, no history yet, no active challenges yet)

---

## 10. Component List (Design System)

**Primitives (`components/ui`):** Button, IconButton, Card, Modal, Input, Select, Checkbox, RadioGroup, Badge, Avatar, Tooltip, Skeleton, Toast, Tabs, ProgressBar

**Gamification (`components/gamification`):** XPBar (animated fill), LevelBadge, TierFrame (Bronze/Silver/Gold/Platinum/Diamond avatar frame), StreakFlame (animated), StreakCalendar (month-grid heatmap), ScratchCardCanvas (Framer Motion + canvas scratch effect), BadgeGrid, ConfettiBurst, RankChip, DailyLoginModal, ChallengeCard (progress bar + reward preview), MotivationalMessageToast (contextual encouragement after test submission), XPGainAnimation (floating "+XP" burst on award)

**Rewards (`components/rewards`):** CouponStatusBadge, RedemptionConsole (teacher-facing coupon verification UI), RewardHistoryList

**Test Engine (`components/test`):** QuestionCard, OptionButton (selected/correct/incorrect states), TimerRing (circular countdown), ProgressDots, TestSummaryCard, ReviewAnswerRow

**Dashboard (`components/dashboard`):** StatCard, ActivityFeedItem, LeaderboardWidget (mini, embeddable), UpcomingTestCard, PerformanceChart (line/bar via Recharts)

**Layout (`components/layout`):** Navbar, Sidebar (teacher), MobileTabBar (student), PageHeader, AuthGuard wrapper

---

## 11. API List (REST, versioned under `/api/v1`)

**Auth**
- `POST /auth/register/student`
- `POST /auth/register/teacher`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`

**Users / Profile**
- `GET /users/me`
- `PATCH /users/me`
- `POST /users/me/avatar` (Cloudinary upload)

**Tests (Teacher)**
- `POST /tests`
- `GET /tests/:testId`
- `PATCH /tests/:testId`
- `DELETE /tests/:testId`
- `POST /tests/:testId/questions`
- `PATCH /questions/:questionId`
- `DELETE /questions/:questionId`
- `POST /tests/:testId/publish`
- `POST /tests/:testId/unpublish`
- `GET /tests?batchId=`
- `GET /tests/:testId/analytics` (score distribution, average accuracy, per-question difficulty breakdown)

**Tests (Student)**
- `GET /tests/available`
- `GET /tests/:testId` (instructions/meta, no answers)
- `POST /tests/:testId/attempts` (start attempt)
- `POST /attempts/:attemptId/answers` (submit single answer, autosave)
- `POST /attempts/:attemptId/submit` (final submit / auto-submit)
- `GET /attempts/:attemptId/result`
- `GET /attempts` (history, paginated)
- `GET /attempts/:attemptId/review`

**Gamification**
- `GET /gamification/me` (xp, level, tier, streak summary)
- `GET /gamification/levels` (level/tier thresholds config)
- `POST /gamification/daily-login/claim` (idempotent per calendar day — server rejects a second claim for the same date)
- `GET /gamification/challenges/active` (current weekly + monthly challenges with the student's live progress)
- `GET /badges/me`

**Rewards (Scratch Cards)**
- `GET /rewards/scratch-cards/pending`
- `POST /rewards/scratch-cards/:id/scratch` (server generates/reveals the reward at this step — never before; idempotent, replay-safe, see §12.9)
- `GET /rewards/scratch-cards/:id/status`
- `GET /rewards/history` (student's own redemption history)

**Rewards (Teacher Redemption Console)**
- `GET /rewards/redemption/lookup?couponId=` (teacher looks up a coupon before approving)
- `POST /rewards/redemption/:couponId/approve` (teacher-authenticated; transitions `SCRATCHED → REDEEMED`; logs `RewardAuditLog`)
- `POST /rewards/redemption/:couponId/reject` (logs rejection reason to `RewardAuditLog`)

**Leaderboard**
- `GET /leaderboard?scope=batch|institute&period=weekly|monthly|allTime`

**Teacher Analytics**
- `GET /tests/:testId/results`
- `GET /students/:studentId/performance` (student analytics: accuracy trend, XP history, streak)
- `GET /batches/:batchId/students`
- `GET /batches/:batchId/analytics` (batch-level aggregate performance)

---

## 12. Security Plan

1. **Authentication**
   - Passwords hashed with bcrypt (cost factor ≥ 12), never logged.
   - JWT access tokens (15 min expiry) + rotating refresh tokens (7 days, stored httpOnly + Secure + SameSite=Strict cookie).
   - Refresh token reuse detection (if a rotated-out token is replayed, all sessions for that user are revoked).

2. **Authorization**
   - Role-based access control middleware on every route (`STUDENT`, `TEACHER`, `ADMIN`, `PARENT`).
   - Resource-ownership checks (a teacher can only edit tests they created; a student can only view their own attempts).

3. **Input Validation**
   - Every request body validated with Zod schemas shared between frontend and backend — no unvalidated input reaches a service or Prisma call.

4. **Transport & Headers**
   - HTTPS enforced everywhere. Helmet.js for secure headers (CSP, HSTS, X-Frame-Options).
   - CORS locked to known frontend origins only.

5. **Abuse Prevention**
   - Rate limiting on auth endpoints (prevent brute force/credential stuffing) and on test-submission endpoints (prevent answer-spamming/timer bypass attempts).
   - Server-side timer enforcement — the client Timer is cosmetic; the server independently validates `submittedAt - startedAt` against `durationMinutes` and rejects/flags late submissions. Client-reported time is never trusted for scoring.

6. **Data Protection**
   - Sensitive fields (email, phone) never returned in leaderboard/public payloads — only name, avatar, XP, rank.
   - Cloudinary uploads restricted by signed upload presets, file-type/size validation, and virus-scan-friendly pipeline hooks reserved for future.
   - Database backups encrypted at rest; `.env` secrets never committed (enforced via `.gitignore` + secret scanning in CI).

7. **Application-Level**
   - SQL injection is structurally prevented via Prisma's parameterized queries (no raw string concatenation).
   - Answer keys (`isCorrect`) never sent to the client during an active test attempt — only after submission, and only for that student's own attempt.
   - Centralized error handler that never leaks stack traces or internal messages to the client in production.

8. **Monitoring**
   - Structured logging (Winston/Pino) with request IDs for traceability.
   - Alerting on abnormal patterns (e.g., one account submitting 50 tests in a minute).

9. **Scratch Reward Security (dedicated threat model)**

   The scratch card system is treated as a payments-adjacent flow — because for `PHYSICAL_VOUCHER` rewards, it effectively is one — and is designed against a specific set of attacks:

   | Threat | Mitigation |
   |---|---|
   | Client fabricates or predicts a reward | Rewards are **never generated, computed, or influenced client-side**. `couponId` and `rewardValue` are generated exclusively inside the backend `reward.service.ts`, using Node's `crypto.randomBytes`/`crypto.randomInt` (cryptographically secure RNG, not `Math.random`). The client only ever receives an opaque `couponId` after the server has already committed the reward to the database. |
   | Duplicate claims for the same trigger event | `ScratchCardReward.triggerSource` + `refId` carries a unique constraint per student — a single `testAttemptId` can generate at most one scratch card, enforced at the database level, not just in application logic. |
   | Replay attack: resubmitting a scratch/redemption request | The `scratch` and `redemption/approve` endpoints are **idempotent by design**: each request is checked against the card's current `status` inside a single atomic transaction (`UPDATE ... WHERE id = ? AND status = 'expected_prior_status'`); a second identical request finds the row no longer in the expected state and is rejected, not double-processed. Every attempt — successful or not — is written to `RewardAuditLog`. |
   | Race condition: two simultaneous redemption requests | The status-guarded atomic update above means only one of two concurrent requests can win the `SCRATCHED → REDEEMED` transition; the loser receives a clean "already redeemed" error, never a duplicate payout. |
   | Coupon reused after redemption or after expiry | `status` is a one-way state machine (Section 5.5): `REDEEMED` and `EXPIRED` are terminal. A background job (or lazy check-on-read) marks cards `EXPIRED` once `expiresAt` passes, and the redemption endpoint independently re-validates `expiresAt` server-side regardless of what the client displays. |
   | Fraudulent teacher-side approval | `PHYSICAL_VOUCHER` redemption requires an authenticated `TeacherProfile` belonging to the **same institute** as the student (tenant-scoped check), and the teacher's identity is permanently attached to `redeemedByTeacherId` — creating individual accountability, not just a system log. |
   | Tampering with reward value in transit | Reward value is resolved server-side at redemption time from the stored `ScratchCardReward` row, never trusted from any client-supplied payload. |
   | Coupon ID guessing / enumeration | `couponId` is a high-entropy random string (not sequential, not derived from `studentId` or timestamp), and lookup endpoints are rate-limited per Section 12.5. |

   This design means a technically sophisticated student cannot forge a reward, claim the same reward twice, replay a network request to double-redeem, or extend a coupon past its expiry — and every event in a coupon's life is independently reconstructable from `RewardAuditLog` if a dispute arises.

---

## 13. Gamification Strategy

The gamification system is modeled on proven engagement loops (Duolingo, game XP systems) but tuned for academic honesty — rewards reinforce *effort and consistency*, not just correctness, so struggling students stay motivated.

**XP System**
- Base XP per test = f(difficulty, question count).
- Bonus XP for accuracy tiers (e.g., >90% correct = bonus multiplier).
- Small XP for *attempting* (not zero), so low scorers still feel progress — critical for retention of weaker students.
- **XP animations**: every XP award renders as a floating "+XP" burst near the source of the action (e.g. above the score card), using Framer Motion — the number should feel earned in real time, not just appear in a static bar.

**Levels & Tiers**
- Configurable XP thresholds (`LevelDefinition` table) with themed titles (Rookie → Explorer → Achiever → Scholar → Mastermind), each with a visual badge and subtle UI theme unlock (color accent), which costs nothing to build now but adds long-term goals.
- Levels are grouped into five **tiers — Bronze, Silver, Gold, Platinum, Diamond** — giving students a second, coarser progress signal alongside the numeric level. Tier changes are a bigger visual moment (avatar frame change, dashboard accent shift) than a routine level-up, reserved for genuinely meaningful milestones.

**Daily Login Rewards**
- The first qualifying action each calendar day (opening the app / a lightweight "check in") triggers a small guaranteed XP reward via `DailyLoginClaim`, shown as a modal on first open of the day.
- Uniqueness is enforced at the database level (`(studentId, date)` unique constraint) — this cannot be claimed twice even by replaying the request.
- Deliberately modest reward size — this loop exists to build the daily-open habit, not to be the main reward driver (that's tests + streaks + scratch cards).

**Weekly & Monthly Challenges**
- Defined in the `Challenge` config table (teacher/admin-authored, not hardcoded) — e.g. "Complete 5 tests this week," "Maintain 80%+ accuracy this month."
- Live progress tracked per student in `StudentChallengeProgress`, surfaced on the dashboard as "Today's Challenge" (the most relevant active challenge) and a "Weekly Progress" bar.
- Completing a challenge awards XP and can trigger a bonus scratch card (`triggerSource = CHALLENGE_COMPLETION`) — this is what makes challenges feel like events, not just checklists.

**Daily Streak**
- Any qualifying activity (test attempt) on a calendar day extends the streak.
- Streak displayed prominently on dashboard with an animated flame, backed by a full **Streak Calendar** (month-grid heatmap driven by `StreakLog`) so students can see their consistency at a glance, not just today's count.
- Loss-aversion is the core psychological driver here — don't break the streak.
- Streak-freeze token reserved as a future monetization/reward lever, schema already supports it via `StreakLog`.

**Scratch Card Reward System**
- Triggered after every completed test, streak milestones, and challenge completions.
- Interactive canvas-based scratch reveal (Framer Motion + pointer events) — reward is *hidden until scratched*, creating anticipation (variable reward — the single strongest engagement mechanic in gamified products).
- Reward pool: bonus XP, badges, cosmetic profile flair, and institute-issued physical vouchers — all configurable via `rewardType`/`rewardValue`, no hardcoding.
- Fully hardened against forgery, replay, and double-redemption — see Section 5.5 (schema) and Section 12.9 (security threat model).

**Confetti & Micro-Celebrations**
- A `ConfettiBurst` fires on: test completion, level-up, tier-up, badge earned, and challenge completion — reserved for genuine achievement moments, not overused to the point of losing meaning.

**Motivational Messages**
- Context-aware, non-generic encouragement shown after key moments (test submission, streak milestones, comebacks after a missed day) via `MotivationalMessageToast`.
- Message selection considers performance context (e.g. a different tone for a personal-best vs. an off day) — always encouraging, never shaming a low score, in line with the platform's wellbeing-conscious tone for young learners.

**Leaderboard**
- Scoped by batch and institute (never a single India-wide list for MVP — local competition is more motivating and fair than competing against strangers).
- Weekly leaderboard resets to keep it fresh; all-time leaderboard preserved for long-term bragging rights.
- **Privacy-by-design**: the leaderboard API response contains only `firstName`, `avatarUrl`, `xpTotal`, and `rank`. Surname, email, phone, batch roster details, and the internal `studentId` are never serialized into a public/leaderboard payload — `studentId` is used strictly server-side (joins, scoping, audit) and never rendered to other students. This is enforced with a dedicated Zod response schema (`LeaderboardEntryDTO`) so a future developer cannot accidentally widen the payload by changing a Prisma `select`.

**Achievement Badges**
- Milestone-based (7-day streak, 100 questions answered, first perfect score, challenge completions) — give students many small, achievable goals rather than one big distant one.
- Displayed in a dedicated `BadgeGrid` on the profile and surfaced as "Recent Achievements" on the dashboard.

---

## 14. Future Expansion Plan

Every MVP decision below was made specifically so these features require **additive** schema/API changes, not rewrites:

| Future Feature | How the current design enables it |
|---|---|
| **Attendance** | `Batch` and `Institute` already model class structure; add `AttendanceRecord(studentId, batchId, date, status)` — no changes to existing tables. |
| **Homework** | Reuses `Question`/`Topic` infra; add `Assignment` table parallel to `Test` with `dueDate` instead of `duration`. |
| **AI Analysis / Weak Topic Detection** | `AnswerLog` already captures per-question, per-topic correctness from day one — this is the exact dataset an AI/analytics service needs; no retroactive data collection required. |
| **Parent App** | `StudentProfile.parentId` and `User.role = PARENT` already reserved; parent endpoints simply read existing `TestAttempt`/`XPLog` data with restricted scope. |
| **Fees** | Add `FeeInvoice`/`FeePayment` tied to `studentId` + `instituteId` — independent of academic tables, zero coupling risk. |
| **Notifications (Push)** | Add a `Notification` table + a notification service that subscribes to existing events (`onTestPublished`, `onXPAwarded`, `onBadgeEarned`, `onChallengeCompleted`) which the codebase already emits internally; push delivery (FCM/APNs) is a transport added to this service, not a new data model. |
| **Report Cards (PDF)** | Aggregation layer over existing `TestAttempt`/`AnswerLog`/`XPLog` rendered to PDF (reusing the `pdf` generation capability already in the toolchain) — a reporting/rendering service, not new core data. |
| **Video Lectures / PDF Notes** | Add `ContentResource(type: VIDEO/PDF, topicId, url)` — Cloudinary already integrated for media hosting. |
| **AI Tutor** | Consumes `AnswerLog` + `Topic` weakness data as context; implemented as a new service calling an LLM API, sitting alongside existing services without touching them. |
| **Multi-institute / White-label** | `Institute` is already the tenant root for every table — horizontal scaling to new coaching centers requires no schema change, only onboarding tooling. |

---

## 15. Decisions Locked — Ready for Phase 0

All open questions from the previous draft are now resolved and reflected throughout this document:

1. ✅ **Monorepo** → Turborepo
2. ✅ **Hosting** → Vercel (frontend) · Railway (backend API) · Neon (PostgreSQL)
3. ✅ **XP/Levels/Tiers** → Fully admin-configurable via `LevelDefinition` table (level + tier), seeded with Level 1–5 / Bronze–Platinum defaults (Section 5.4/13)
4. ✅ **Institute model** → One pilot institute live at launch; every table already carries `instituteId` and every query is tenant-scoped, so onboarding institute #2 later requires no schema or query rewrites (Section 5.3)
5. ✅ **Leaderboard privacy** → First name + avatar only; `studentId` used server-side only, never exposed (Section 13)
6. ✅ **Scratch Reward System** → Server-only, cryptographically random generation; unique coupon IDs; one-time, teacher-verified redemption; full audit log; replay- and race-condition-safe by design (Sections 5.5, 12.9)
7. ✅ **Gamification depth** → Daily login rewards, weekly/monthly challenges, achievement badges, XP animations, confetti, motivational messages, and the Bronze–Diamond tier system are all specified with backing schema (Sections 5.4, 13)
8. ✅ **Dashboards** → Student dashboard (XP bar, today's challenge, weekly progress, best rank, total XP, accuracy %, streak calendar, recent achievements) and Teacher dashboard (full test CRUD + publish/unpublish, leaderboard view, reward redemption console, student & test analytics) fully specified (Sections 9–11)

Every future-ready item explicitly requested — **Attendance, Homework, Parent Portal, AI Weak Topic Analysis, Push Notifications, PDF Report Cards, and Multi-Institute support** — is confirmed additive per the Future Expansion Plan (Section 14): each adds new tables/services alongside the existing schema without altering it, so nothing built in the MVP needs to be rewritten when these ship.

---

**Status: Architecture finalized (v1.2). No code has been written.**

**Next step, pending your go-ahead:** Phase 0 — repository scaffolding (Turborepo structure, Prisma schema file, CI/CD skeleton, design system tokens). Reply "approved" (or with any final changes) to begin.
