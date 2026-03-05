---
phase: 01-foundation
plan: "01"
subsystem: database
tags: [supabase, postgres, drizzle-orm, rls, uuid, postgresql]

# Dependency graph
requires: []
provides:
  - Supabase SQL migration with seasons and profiles tables, RLS policies, trigger, and seed data
  - Drizzle TypeScript schema (seasons, profiles, memberRoleEnum) for compile-time type safety
  - Drizzle db client instance connected via DATABASE_URL
  - drizzle.config.ts for migration tooling
  - .env.local.example documenting all four required environment variables
affects:
  - 01-02 (Next.js scaffolding — needs DATABASE_URL and Supabase env vars)
  - 01-03 (Auth middleware — uses profiles table and RLS policies)
  - 02 (Event management — all tables use season_id FK from this schema)
  - 03 (Activity logging — profiles.role drives permission checks)
  - 04 (Leaderboard — reads from profiles and seasons)

# Tech tracking
tech-stack:
  added: [drizzle-orm, drizzle-kit, postgres (postgres-js driver)]
  patterns:
    - UUID primary keys on all tables (gen_random_uuid())
    - archived_at timestamptz soft-delete on all tables (null = active)
    - RLS enabled immediately after table creation — no zero-policy windows
    - Coach-only mutations via profiles role check in RLS policy
    - Service role for profile INSERT (coach admin client bypasses RLS intentionally)

key-files:
  created:
    - supabase/migrations/0001_initial_schema.sql
    - src/lib/db/schema.ts
    - src/lib/db/index.ts
    - drizzle.config.ts
    - .env.local.example
  modified: []

key-decisions:
  - "seasons INSERT/UPDATE/DELETE restricted to coach role via subquery on profiles table in RLS policy"
  - "profiles INSERT restricted to service_role only — coach uses Supabase admin client, not direct INSERT, to bypass RLS"
  - "Trigger handle_new_user inserts profile as 'member' role — coach account role must be manually updated in Supabase dashboard after initial creation"
  - "SUPABASE_SERVICE_ROLE_KEY kept without NEXT_PUBLIC_ prefix to prevent browser exposure and preserve RLS enforcement"
  - "Direct DB connection (not pooler) specified in drizzle.config.ts for migration compatibility"

patterns-established:
  - "RLS pattern: always enable RLS + write policies in same migration block — never leave zero-policy tables"
  - "Soft-delete pattern: archived_at IS NULL filter in SELECT RLS policies hides deactivated records"
  - "Schema pattern: Drizzle schema mirrors SQL migration column-for-column — single source of truth in SQL, TS types derived from it"

requirements-completed: [AUTH-05, AUTH-06]

# Metrics
duration: 2min
completed: 2026-03-05
---

# Phase 1 Plan 01: Database Schema and Drizzle Setup Summary

**Supabase SQL migration establishing seasons + profiles tables with UUID PKs, archived_at soft-delete, 7 RLS policies, auth trigger, seed season row, and Drizzle TypeScript schema matching migration exactly**

## Performance

- **Duration:** ~2 min
- **Started:** 2026-03-05T13:02:21Z
- **Completed:** 2026-03-05T13:03:41Z
- **Tasks:** 2
- **Files modified:** 5

## Accomplishments
- Complete SQL migration (0001_initial_schema.sql) with seasons table, member_role enum, profiles table, RLS enabled on both with 7 policies, on_auth_user_created trigger, and 2025-2026 seed season
- Drizzle TypeScript schema (schema.ts) matching SQL migration with correct types for all columns and enums
- Drizzle db client (index.ts) and config (drizzle.config.ts) ready for Phase 2+ read queries
- .env.local.example committed documenting all four required environment variables

## Task Commits

Each task was committed atomically:

1. **Task 1: SQL migration — schema, RLS, seed** - `6a28768` (feat)
2. **Task 2: Drizzle schema, db client, and config** - `9490ab6` (feat)

**Plan metadata:** (docs commit below)

## Files Created/Modified
- `supabase/migrations/0001_initial_schema.sql` - Complete schema: seasons, member_role enum, profiles, 7 RLS policies, trigger, seed
- `src/lib/db/schema.ts` - Drizzle TypeScript schema exporting seasons, profiles, memberRoleEnum
- `src/lib/db/index.ts` - Drizzle db instance over postgres-js, re-exports schema types
- `drizzle.config.ts` - Drizzle Kit config: schema path, output to supabase/migrations, postgresql dialect
- `.env.local.example` - Documents NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, DATABASE_URL

## Decisions Made
- seasons INSERT/UPDATE/DELETE restricted to coach role via subquery on profiles in RLS policies
- profiles INSERT is service_role only — coach admin panel must use Supabase admin client (bypasses RLS intentionally for member creation)
- Trigger creates profile as 'member' role by default — coach account must be manually promoted in Supabase dashboard
- SUPABASE_SERVICE_ROLE_KEY uses no NEXT_PUBLIC_ prefix to keep it server-only and preserve RLS

## Deviations from Plan
None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
Before Phase 2 (Next.js scaffolding) can run:
1. Create a Supabase project at https://supabase.com
2. Copy `.env.local.example` to `.env.local` and fill in values from Supabase Dashboard > Settings > API and Settings > Database
3. Run `supabase db push` or apply `supabase/migrations/0001_initial_schema.sql` in the Supabase SQL Editor
4. Promote the coach account role to 'coach' in the Supabase Table Editor (profiles table) after creating it via the Auth dashboard

## Next Phase Readiness
- SQL migration is self-contained and complete — running it once on a fresh Supabase project creates all tables, RLS, trigger, and seed data
- Drizzle schema exports (seasons, profiles, memberRoleEnum, db) are ready for Phase 1 Plan 02 (Next.js scaffolding) and all subsequent phases
- All four required env vars are documented in .env.local.example
- No open schema questions — UUID PKs, season_id FKs, and archived_at columns are locked in

---
*Phase: 01-foundation*
*Completed: 2026-03-05*
