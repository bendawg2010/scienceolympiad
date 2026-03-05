---
phase: 01-foundation
plan: "03"
subsystem: auth
tags: [nextjs, supabase, server-actions, shadcn-ui, zod, permissions, roster, admin-panel, vitest]

# Dependency graph
requires:
  - phase: 01-foundation/01-01
    provides: Drizzle schema (profiles, seasons, memberRoleEnum) and DB migration
  - phase: 01-foundation/01-02
    provides: can() permissions matrix, createClient(), createAdminClient(), protected layout, auth guard

provides:
  - createMember, resetMemberPassword, deactivateMember, changeMemberRole Server Actions with can(role, action) enforcement
  - Coach-only admin panel at /admin with MemberTable, Add Member button, per-row action menus
  - Create member flow at /admin/members/new with temp password dialog
  - Edit member flow at /admin/members/[id] — reset password, change role, deactivate danger zone
  - Team roster at /roster with role-conditional showActions (coach/captain see actions, members see read-only)
  - MemberTable component with RoleBadge, DeactivateDialog, DropdownMenu actions
  - RoleSelector component (shadcn/ui Select) reusable across create and edit forms
  - DeactivateButton client component (isolated for edit page danger zone)
  - Navigation layout with BEHS logo, Dashboard/Roster/Admin links (Admin visible only to coach)
  - Dashboard placeholder at /dashboard

affects:
  - 02 (Event management — reuses protected layout, can(), auth patterns)
  - 03 (Activity logging — MemberTable may gain activity columns)
  - 04 (Leaderboard — profiles/roster foundation reused)

# Tech tracking
tech-stack:
  added:
    - date-fns (date formatting in MemberTable — format())
    - shadcn/ui Table, Badge, DropdownMenu, Dialog, Select components (created manually)
  patterns:
    - TDD pattern: failing test commit -> implementation commit (test/01-03 -> feat/01-03 -> feat/01-03)
    - Server Action permission check: getCurrentUserRole() from DB (not JWT) -> can() -> execute
    - Role-conditional UI: showActions prop on MemberTable controls read-only vs admin view
    - Client component isolation: DeactivateButton extracted to separate file for use in Server Component page
    - Temp password UX: generated in createMember, returned to caller, displayed in Dialog with copy button

key-files:
  created:
    - src/server/actions/members.ts
    - src/server/actions/members.test.ts
    - src/components/app/MemberTable.tsx
    - src/components/app/RoleSelector.tsx
    - src/app/(protected)/admin/members/[id]/DeactivateButton.tsx
    - src/components/ui/table.tsx
    - src/components/ui/badge.tsx
    - src/components/ui/dropdown-menu.tsx
    - src/components/ui/dialog.tsx
    - src/components/ui/select.tsx
  modified:
    - src/app/(protected)/layout.tsx (added navigation header with BEHS logo, role-conditional Admin link)
    - src/app/(protected)/dashboard/page.tsx (placeholder content)
    - src/app/(protected)/admin/page.tsx (MemberTable with coach-only access)
    - src/app/(protected)/admin/members/new/page.tsx (create member form with temp password dialog)
    - src/app/(protected)/admin/members/[id]/page.tsx (edit member — reset password, change role, deactivate)
    - src/app/(protected)/roster/page.tsx (MemberTable with showActions based on roster:admin permission)
    - vitest.config.ts (added include: ['src/**/*.test.{ts,tsx}'] to scope test discovery)

key-decisions:
  - "getCurrentUserRole() reads from profiles DB table not JWT — avoids stale-role attack vector where old JWT role could bypass permission check"
  - "createMember returns tempPassword to caller (client) — coach must immediately share it; password not stored or emailed"
  - "MemberTable accepts showActions: boolean rather than role prop — decouples component from RBAC logic, pages compute can() upstream"
  - "Admin panel fetches all profiles including archived (archivedAt != null) — coach needs to see deactivated members; roster excludes them"
  - "DeactivateButton extracted to separate 'use client' file so edit page ([id]/page.tsx) can remain a Server Component"
  - "vitest include scoped to src/**/*.test.{ts,tsx} — CrossOver/Wine Windows path aliases were creating 103 phantom failed test suites from external applications in home directory"

patterns-established:
  - "Server Action permission pattern: getCurrentUserRole() -> can(role, action) -> throw Forbidden — consistent guard before every mutation"
  - "Client component extraction: when Server Component page needs interactive button, extract to *Button.tsx or *Dialog.tsx 'use client' file"
  - "Role-conditional prop pattern: compute can() in Server Component, pass boolean showActions to shared MemberTable — keeps RBAC out of generic component"

requirements-completed: [AUTH-01, AUTH-02, AUTH-03, AUTH-04, ROST-01, ROST-02]

# Metrics
duration: 20min
completed: 2026-03-05
---

# Phase 1 Plan 03: Coach Admin Panel, Member Lifecycle, and Team Roster Summary

**Four Server Actions (createMember, resetMemberPassword, deactivateMember, changeMemberRole) with DB-based permission enforcement, coach admin panel, and role-conditional team roster view backed by 14 passing unit tests**

## Performance

- **Duration:** ~20 min
- **Started:** 2026-03-05T13:55:00Z
- **Completed:** 2026-03-05T14:15:00Z
- **Tasks:** 2 (Task 1 TDD, Task 2 UI)
- **Files modified:** 17

## Accomplishments

- All four member management Server Actions implemented with `can(role, action)` enforcement before every Supabase call
- 14 unit tests pass verifying coach permission grants and non-coach Forbidden rejections for all four actions
- Coach admin panel (/admin) shows full member list with per-row dropdown (Edit, Reset Password, Deactivate)
- Team roster (/roster) renders MemberTable with showActions based on roster:admin permission — coach/captain see actions, members see read-only
- Temp password dialog in create flow lets coach copy and share the generated password immediately
- Navigation header added to protected layout with BEHS logo and role-conditional Admin link

## Task Commits

Each task was committed atomically:

1. **TDD RED — failing tests for member management** - `fc57632` (test)
2. **TDD GREEN — implement member management Server Actions** - `33b5058` (feat)
3. **Task 2: Admin panel, roster pages, and shared UI components** - `2c41745` (feat)
4. **Fix: vitest include scope (deviation fix)** - `9e151ba` (fix)

## Files Created/Modified

- `src/server/actions/members.ts` - createMember, resetMemberPassword, deactivateMember, changeMemberRole — all enforce can(role, action) via DB profile lookup
- `src/server/actions/members.test.ts` - 14 unit tests: 4 describe blocks, coach grants + non-coach Forbidden for all actions
- `src/components/app/MemberTable.tsx` - Reusable table with RoleBadge, DeactivateDialog, DropdownMenu; showActions prop controls admin vs read-only
- `src/components/app/RoleSelector.tsx` - shadcn/ui Select for role (coach/captain/member), accepts value + name props
- `src/app/(protected)/admin/members/[id]/DeactivateButton.tsx` - Client component with Dialog confirm; extracted so edit page stays Server Component
- `src/app/(protected)/layout.tsx` - Navigation header with BEHS logo, Dashboard/Roster/Admin links, Sign Out button
- `src/app/(protected)/dashboard/page.tsx` - Placeholder for Phase 3 content
- `src/app/(protected)/admin/page.tsx` - Coach-only MemberTable with Add Member button; fetches all profiles including archived
- `src/app/(protected)/admin/members/new/page.tsx` - Create member form; temp password shown in Dialog on success with copy button
- `src/app/(protected)/admin/members/[id]/page.tsx` - Edit member: Reset Password form, Change Role selector, Deactivate danger zone
- `src/app/(protected)/roster/page.tsx` - Team roster: fetches active profiles, passes showActions=can(role,'roster:admin')
- `vitest.config.ts` - Added include pattern to scope test discovery to src/

## Decisions Made

- DB-based role check in Server Actions (`getCurrentUserRole()` from profiles table, not JWT) — prevents stale-JWT role escalation attack
- Temp password returned from `createMember` as plain string to caller — coach shares it out-of-band; no email flow needed at this stage
- `showActions` boolean prop on MemberTable rather than passing `role` — cleaner separation: pages know RBAC, component knows layout
- Admin panel includes archived members so coach can see deactivated accounts; roster page filters with `.is('archived_at', null)`
- `DeactivateButton` extracted to separate `'use client'` file — allows `/admin/members/[id]/page.tsx` to remain a Server Component

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Scoped vitest include pattern to prevent CrossOver path phantom failures**
- **Found during:** Task 1 verification (`npx vitest run` produced 103 failed suites)
- **Issue:** vitest without an `include` pattern scans the home directory, finding CrossOver/Wine Windows path aliases that point to external applications (Autodesk Fusion tests, etc.) — 103 phantom failed suites, 0 real failures
- **Fix:** Added `include: ['src/**/*.test.{ts,tsx}']` to vitest.config.ts
- **Files modified:** `vitest.config.ts`
- **Verification:** `npx vitest run` now shows 2 test files / 32 tests / 0 failures
- **Committed in:** `9e151ba` (fix commit)

---

**Total deviations:** 1 auto-fixed (Rule 3 — blocking test verification issue)
**Impact on plan:** Fix essential for correct test output. No scope creep.

## Issues Encountered

- CrossOver (Parallels-like Wine compatibility layer) creates Windows drive letter alias paths in the home directory, causing vitest to discover hundreds of external application test files. Fixed by scoping vitest include pattern.

## User Setup Required

Before this plan's features can be end-to-end verified in the browser:

1. Create a Supabase project and apply `supabase/migrations/0001_initial_schema.sql`
2. Add env vars to `.env.local`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`
3. Create coach account in Supabase Auth dashboard; run `UPDATE public.profiles SET role = 'coach' WHERE id = '<user-id>';` in SQL Editor
4. Run `npm run dev` and complete the 7-scenario manual verification in the checkpoint

## Next Phase Readiness

- Phase 1 complete: database schema, auth flow, permissions matrix, member lifecycle management, and roster view are all in place
- Phase 2 (Event Management) can import `can()` for permission checks, use the protected layout, and read from profiles table
- MemberTable and RoleSelector are available as reusable components for any future phase that lists or assigns members
- All 6 Phase 1 requirements (AUTH-01 through AUTH-04, ROST-01, ROST-02) are implemented — pending manual browser verification at the checkpoint

---
*Phase: 01-foundation*
*Completed: 2026-03-05*
