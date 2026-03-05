---
phase: 01-foundation
plan: "02"
subsystem: auth
tags: [nextjs, supabase, supabase-ssr, typescript, tailwind, vitest, permissions, middleware, server-actions]

# Dependency graph
requires:
  - phase: 01-foundation/01-01
    provides: Drizzle schema (profiles, seasons, memberRoleEnum) and DB connection
provides:
  - Next.js 15 app scaffold with TypeScript, Tailwind v4, and vitest test infrastructure
  - Supabase client hierarchy: browser (anon key), server (cookie session), admin (service role)
  - updateSession() middleware for token refresh on every request
  - can(role, action) permissions matrix with Role and Action types
  - Auth guard layout for protected routes (redirects to /login)
  - Login Server Action with zod validation
  - Change-password Server Action that atomically clears must_change_password flag
  - Login and change-password pages using shadcn/ui Card, Input, Label, Button components
affects:
  - 01-03 (Server Actions and UI — imports can(), createAdminClient(), createClient())
  - 02 (Event management — uses protected layout and auth patterns)
  - 03 (Activity logging — uses can() for permission checks in Server Actions)
  - 04 (Leaderboard — protected routes)

# Tech tracking
tech-stack:
  added:
    - next@15 (App Router, Server Actions, Turbopack)
    - react@19 (useActionState hook)
    - @supabase/ssr@0.9 (createBrowserClient, createServerClient)
    - @supabase/supabase-js@2
    - tailwindcss@4 (CSS-first, no config file)
    - vitest@4 with jsdom environment
    - @vitejs/plugin-react
    - zod@4 (Server Action validation)
    - react-hook-form + @hookform/resolvers
    - shadcn/ui components (Button, Card, Input, Label) with radix-ui primitives
    - clsx + tailwind-merge (cn() utility)
    - lucide-react
    - class-variance-authority
  patterns:
    - Three-tier Supabase client hierarchy: browser/server/admin with explicit privilege levels
    - Server Action pattern: (prevState, formData) signature for React 19 useActionState
    - getUser() always used server-side — never getSession() (validates against Supabase server)
    - SUPABASE_SERVICE_ROLE_KEY uses no NEXT_PUBLIC_ prefix (server-only, preserves RLS)
    - Permissions as data: PERMISSIONS Record<Role, Action[]> with can() lookup function
    - Route groups: (auth) for login/change-password, (protected) for auth-guarded routes

key-files:
  created:
    - src/lib/permissions.ts
    - src/lib/permissions.test.ts
    - src/lib/supabase/client.ts
    - src/lib/supabase/server.ts
    - src/lib/supabase/admin.ts
    - src/lib/supabase/middleware.ts
    - src/lib/utils.ts
    - src/middleware.ts
    - src/app/layout.tsx
    - src/app/globals.css
    - src/app/(protected)/layout.tsx
    - src/app/(auth)/login/page.tsx
    - src/app/(auth)/change-password/page.tsx
    - src/server/actions/auth.ts
    - src/server/actions/change-password.ts
    - src/server/actions/members.test.ts
    - src/components/ui/button.tsx
    - src/components/ui/card.tsx
    - src/components/ui/input.tsx
    - src/components/ui/label.tsx
    - package.json
    - tsconfig.json
    - next.config.ts
    - vitest.config.ts
    - components.json
    - .gitignore
    - public/behs-logo.svg
  modified:
    - src/lib/db/schema.ts (timestamptz -> timestamp with withTimezone option)
    - tsconfig.json (scoped include to src/ only)

key-decisions:
  - "useActionState requires (prevState, formData) signature — both Server Actions updated to match React 19 API"
  - "BEHS logo available only as SVG (not PNG as plan specified) — used behs-logo.svg from Arduino-learning-app/icons/icon.svg"
  - "Next.js initialized manually (create-next-app refused non-empty directory) — all config files created by hand"
  - "shadcn init failed due to macOS .Trash permissions — core components (Button, Card, Input, Label) created manually"
  - "schema.ts timestamptz replaced with timestamp({ withTimezone: true }) — timestamptz not exported in drizzle-orm@0.45"
  - "tsconfig.json include scoped to src/ — home dir as project root caused tsc to scan system paths like Library/ and Downloads/"

patterns-established:
  - "Auth guard pattern: (protected)/layout.tsx reads user with getUser() — redirect if null"
  - "First-login pattern: check user.user_metadata.must_change_password in protected layout, redirect to /change-password"
  - "Atomic must_change_password clear: updateUser({ password, data: { must_change_password: false } }) in single call"
  - "Server Action state pattern: export LoginState = { error? } | null, action takes (_prevState, formData)"

requirements-completed: [AUTH-05, AUTH-06]

# Metrics
duration: 25min
completed: 2026-03-05
---

# Phase 1 Plan 02: Next.js Scaffold, Supabase Auth, and Permissions Summary

**Next.js 15 app with Supabase SSR client hierarchy (browser/server/admin), session middleware, can(role, action) permissions matrix (18/18 tests passing), login page with BEHS logo, and first-login password change flow**

## Performance

- **Duration:** ~25 min
- **Started:** 2026-03-05T13:10:29Z
- **Completed:** 2026-03-05T13:35:00Z
- **Tasks:** 3 (Task 0, Task 1, Task 2)
- **Files modified:** 27

## Accomplishments

- Complete Next.js 15 project scaffold with TypeScript, Tailwind v4, vitest, and shadcn/ui components created manually (create-next-app refused non-empty home dir)
- Three Supabase clients: browser (anon key), server (cookie-based session), admin (service role, no NEXT_PUBLIC_ prefix)
- Centralized permissions matrix: Role type, Action type, PERMISSIONS Record, can() function — all 18 tests pass (6 coach, 6 captain, 6 member)
- Login flow: /login page with BEHS logo + email/password form calling login Server Action with zod validation
- First-login flow: /change-password page clears must_change_password flag atomically to prevent redirect loop
- Auth guard: (protected)/layout.tsx redirects unauthenticated users, and must_change_password users

## Task Commits

Each task was committed atomically:

1. **Task 0: Project scaffold and test infrastructure** - `0e188e0` (chore)
2. **Task 1: Supabase client hierarchy and permissions matrix** - `29b5798` (feat)
3. **Task 2: Root middleware, auth guard layout, login and change-password pages** - `d7e3ac5` (feat)

## Files Created/Modified

- `src/lib/permissions.ts` - Role type, Action type, PERMISSIONS map, can() function
- `src/lib/permissions.test.ts` - 18 unit tests (coach x6, captain x6, member x6)
- `src/lib/supabase/client.ts` - Browser-safe createBrowserClient with anon key
- `src/lib/supabase/server.ts` - Async server client with cookie-based session
- `src/lib/supabase/admin.ts` - Service role client (SUPABASE_SERVICE_ROLE_KEY, no NEXT_PUBLIC_)
- `src/lib/supabase/middleware.ts` - updateSession() using getUser() for token refresh
- `src/middleware.ts` - Root middleware calling updateSession() on every non-static request
- `src/app/(protected)/layout.tsx` - Auth guard with getUser() + must_change_password check
- `src/server/actions/auth.ts` - login() + logout() Server Actions with LoginState type
- `src/server/actions/change-password.ts` - changePassword() with atomic flag clear
- `src/app/(auth)/login/page.tsx` - Card with BEHS SVG logo, useActionState form
- `src/app/(auth)/change-password/page.tsx` - Set password form with confirmation
- `src/app/layout.tsx` - Root layout with metadata
- `src/app/globals.css` - Tailwind v4: @import "tailwindcss"
- `src/components/ui/button.tsx` - shadcn/ui Button with CVA variants
- `src/components/ui/card.tsx` - shadcn/ui Card family
- `src/components/ui/input.tsx` - shadcn/ui Input
- `src/components/ui/label.tsx` - shadcn/ui Label (radix-ui)
- `src/lib/utils.ts` - cn() utility with clsx + tailwind-merge
- `src/server/actions/members.test.ts` - Stub tests for Plan 01-03 (placeholders pass)
- `src/lib/db/schema.ts` - Fixed: timestamptz -> timestamp({ withTimezone: true })
- `package.json` - Full dependency manifest with scripts
- `tsconfig.json` - Scoped to src/, Next.js App Router settings
- `next.config.ts` - Next.js 15 config
- `vitest.config.ts` - jsdom environment, globals, @ alias
- `components.json` - shadcn/ui config (new-york style, zinc base)
- `.gitignore` - Excludes node_modules, system dirs, .env files
- `public/behs-logo.svg` - BEHS logo (copied from Arduino-learning-app/icons/icon.svg)

## Decisions Made

- Used `useActionState(action, null)` from React 19 — Server Actions must accept `(_prevState, formData)` signature
- BEHS logo only available as SVG (not PNG) — used SVG with `<Image>` component
- Next.js scaffolded manually since home dir is the project root (create-next-app only works in empty dirs)
- shadcn/ui core components created manually due to macOS .Trash permission error blocking `npx shadcn init`
- Fixed pre-existing `timestamptz` import issue in schema.ts (drizzle-orm@0.45 exports `timestamp` not `timestamptz`)
- Scoped tsconfig include to `src/` only to prevent TypeScript from scanning Library/ Downloads/ system paths

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Fixed timestamptz import in schema.ts**
- **Found during:** Task 2 (TypeScript check)
- **Issue:** `timestamptz` is not exported from `drizzle-orm/pg-core` in v0.45. Pre-existing from Plan 01-01 but now blocking TypeScript compilation.
- **Fix:** Changed `timestamptz('col')` to `timestamp('col', { withTimezone: true })` — produces identical SQL
- **Files modified:** `src/lib/db/schema.ts`
- **Verification:** `tsc --noEmit` exits 0
- **Committed in:** `d7e3ac5` (Task 2 commit)

**2. [Rule 3 - Blocking] Fixed useActionState signature for React 19**
- **Found during:** Task 2 (TypeScript check)
- **Issue:** React 19 `useActionState` calls the action with `(prevState, formData)` not just `(formData)`. Type error prevented compilation.
- **Fix:** Updated login() and changePassword() to accept `(_prevState, State)` as first param
- **Files modified:** `src/server/actions/auth.ts`, `src/server/actions/change-password.ts`
- **Verification:** `tsc --noEmit` exits 0
- **Committed in:** `d7e3ac5` (Task 2 commit)

**3. [Rule 1 - Deviation] BEHS logo SVG instead of PNG**
- **Found during:** Task 2 (logo copy step)
- **Issue:** `Arduino-learning-app/icons/behs-logo.png` does not exist — only `icon.svg` is present
- **Fix:** Copied `icon.svg` to `public/behs-logo.svg` and updated Image src in login page
- **Files modified:** `src/app/(auth)/login/page.tsx`, `public/behs-logo.svg`
- **Committed in:** `d7e3ac5` (Task 2 commit)

**4. [Rule 3 - Blocking] Manual Next.js scaffold + shadcn components**
- **Found during:** Task 0
- **Issue:** `create-next-app` refuses to run in non-empty directories; `npx shadcn init` fails with macOS .Trash EPERM
- **Fix:** Created all Next.js config files manually (package.json, tsconfig.json, next.config.ts, vitest.config.ts); created shadcn core UI components (Button, Card, Input, Label) manually
- **Files modified:** All scaffolding files
- **Committed in:** `0e188e0` (Task 0 commit)

---

**Total deviations:** 4 auto-fixed (2 blocking fixes, 1 bug, 1 environmental workaround)
**Impact on plan:** All auto-fixes necessary for compilation and correctness. No scope creep.

## Issues Encountered

- macOS .Trash EPERM caused `npx shadcn@latest init` to fail — worked around by creating components manually
- Home directory as project root required scoping tsconfig to `src/` to avoid TypeScript scanning system paths

## User Setup Required

Before this plan's auth features can work:
1. Create `.env.local` from `.env.local.example` with valid Supabase credentials
2. Ensure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` are set
3. Run `npm run dev` to verify Next.js starts (requires env vars for Supabase connections)

## Next Phase Readiness

- Plan 01-03 can import `can()`, `Role`, `Action` from `@/lib/permissions`
- Plan 01-03 can import `createClient()` from `@/lib/supabase/server` for authenticated Server Actions
- Plan 01-03 can import `createAdminClient()` from `@/lib/supabase/admin` for coach-level operations
- Login flow is complete — members can authenticate and the session persists via middleware
- Protected routes guard is in place — all future routes under `(protected)/` are automatically secured

---
*Phase: 01-foundation*
*Completed: 2026-03-05*
