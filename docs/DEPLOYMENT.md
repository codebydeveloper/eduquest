# EduQuest — Deployment Runbook

This is the step-by-step path from "code on disk" to "running product," covering the five infrastructure areas the architecture always planned for after the MVP features themselves were built (see `PROJECT_STATE.md`).

---

## 1. Database (Neon)

1. Create a Neon project at [neon.tech](https://neon.tech) (or in your existing Neon account).
2. Create a database named `eduquest`.
3. From the Neon dashboard, copy **two** connection strings:
   - The **pooled** connection string → `DATABASE_URL`
   - The **direct** (unpooled) connection string → `DIRECT_DATABASE_URL`

   Neon's pooler (PgBouncer) doesn't support the prepared statements Prisma Migrate needs, which is exactly why `schema.prisma`'s `datasource` block declares both — the running app uses the pooled connection, migrations use the direct one.

---

## 2. Prisma Migration

> **A note on how this file was produced:** this repository's sandbox environment cannot reach `binaries.prisma.sh` (it's not on the network allowlist), so the Prisma CLI's query engine binary — required for `prisma migrate dev`/`migrate diff` to run at all — could not be downloaded here. Rather than hand-write a migration SQL file that claims to be engine-generated (an unverified, hand-transcribed migration for a 15-model schema is exactly the kind of risk "no dummy logic" rules out), this step is documented as the exact command to run in a normal environment, where Prisma's binaries download without issue.

Once `DATABASE_URL` and `DIRECT_DATABASE_URL` (Step 1) are set in `apps/api/.env`:

```bash
cd apps/api
npm run prisma:migrate:dev -- --name init
```

This will:
- Connect to `DIRECT_DATABASE_URL`
- Generate `prisma/migrations/<timestamp>_init/migration.sql` from the current `schema.prisma`
- Apply it to the database
- Regenerate the Prisma Client

Commit the generated `prisma/migrations/` folder to version control — migration history is part of the codebase, not a build artifact.

**For subsequent schema changes:** `npm run prisma:migrate:dev -- --name <description>` from `apps/api`, same as above.

**For deploying an already-committed migration history to a new environment** (e.g. production, after `migrate dev` has already been run once locally): use `npm run prisma:migrate:deploy` instead — it applies existing migration files without attempting to generate new ones, and is safe to run in CI/CD.

---

## 3. Seed the Database

After the migration above has run successfully:

```bash
cd apps/api
npm run db:seed
```

This runs `prisma/seed.ts`, which:
- Creates the single pilot `Institute` (idempotent — safe to re-run)
- Seeds `LevelDefinition` with the Level 1–5 / Bronze–Platinum defaults from `packages/shared`'s `DEFAULT_LEVEL_DEFINITIONS`

The seed script prints the pilot institute's `id` — copy it into `NEXT_PUBLIC_PILOT_INSTITUTE_ID` (Step 4).

---

## 4. Environment Configuration

Both `.env.example` files in this repo (`apps/api/.env.example`, `apps/web/.env.example`) document every variable each app actually validates or reads — copy each to `.env` (`apps/api`) / `.env.local` (`apps/web`) and fill in real values.

**Checklist before first deploy:**
- [ ] `DATABASE_URL` / `DIRECT_DATABASE_URL` — from Step 1
- [ ] `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` — each a unique, random 32+ character string (`openssl rand -base64 48`); **never reuse the same value for both**
- [ ] `CORS_ORIGIN` — your real Vercel domain(s) once deployed (Step 5); `apps/api/.env.example` shows the exact format
- [ ] `NEXT_PUBLIC_API_URL` — your real Railway API domain once deployed
- [ ] `NEXT_PUBLIC_PILOT_INSTITUTE_ID` — the UUID printed by the seed script (Step 3)

---

## 5. Deploy

### Backend (Railway)

1. Create a new Railway project, connect this repository.
2. Set the service's **root directory** to `apps/api`.
3. Railway auto-detects Node.js and runs `npm install && npm run build` then `npm run start` by default — this matches the scripts already in `apps/api/package.json`, no custom build command needed.
4. Add every variable from Step 4's checklist (the `apps/api` half) in Railway's environment variable settings. Leave `PORT` unset — Railway injects its own.
5. After the first successful deploy, run the migration (Step 2) and seed (Step 3) against this environment's database — either via Railway's shell/CLI, or by running them locally with `DATABASE_URL`/`DIRECT_DATABASE_URL` temporarily pointed at the production database.

### Frontend (Vercel)

1. Create a new Vercel project, connect this repository.
2. Set the project's **root directory** to `apps/web`.
3. Vercel auto-detects Next.js — no custom build command needed.
4. Add `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_PILOT_INSTITUTE_ID` (Step 4) in Vercel's environment variable settings.
5. Once deployed, copy the resulting Vercel domain(s) into the backend's `CORS_ORIGIN` (Railway, Step 4) and redeploy the backend — the two are interdependent on first deploy.

### CI

`.github/workflows/ci.yml` runs on every pull request and push to `main`: installs dependencies, generates the Prisma Client, builds every workspace (in correct dependency order via Turborepo), lints, and type-checks. No deployment step is included in this workflow — Vercel and Railway both deploy automatically from their own GitHub integration once connected (Steps above), independent of this CI workflow's pass/fail status unless you choose to gate deploys on it in each platform's settings.
