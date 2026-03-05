# Phase 1: Foundation - Research

**Researched:** 2026-03-05
**Domain:** Supabase Auth + Next.js 15 App Router + RBAC + Database Schema
**Confidence:** HIGH

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Stack: Next.js 15 App Router + Supabase + Tailwind CSS 4 + shadcn/ui + TypeScript
- Auth package: `@supabase/ssr` (NOT `@supabase/auth-helpers-nextjs` — deprecated)
- Account creation model: Coach-created accounts only — no self-registration
- RLS policies written alongside table creation (not retrofitted)
- Centralized `permissions.ts` matrix: `can(role, action): boolean`
- Schema requirements: UUID PKs, `season_id` FK, `archived_at` soft-delete on all tables

### Claude's Discretion
- Admin panel layout (table vs. cards — table recommended for 15-20 member scale)
- Account creation flow (coach enters name + email, system generates temp password, member prompted to change on first login)
- Session duration and expiry handling (standard 7-day session, redirect to login on expiry)
- Roster information density (name, role badge, assigned events count, last activity)
- Login page design
- Exact form layouts and spacing

### Deferred Ideas (OUT OF SCOPE)
None — discussion stayed within phase scope.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| AUTH-01 | Coach can create member accounts with email and password | `auth.admin.createUser()` with service role key via Server Action; `email_confirm: true` to skip email verification |
| AUTH-02 | Coach can reset any member's password from the admin panel | `auth.admin.updateUserById(uid, { password: newPassword })` via Server Action |
| AUTH-03 | Coach can deactivate a member account (soft disable, not delete) | `auth.admin.updateUserById(uid, { ban_duration: '876000h' })` bans the user; profile `archived_at` timestamp for soft-delete marker |
| AUTH-04 | Coach can change a member's role (coach / captain / member) | Update `profiles.role` enum column; JWT hook propagates to token claims on next sign-in |
| AUTH-05 | User session persists across browser refresh | Cookie-based session via `@supabase/ssr`; middleware `updateSession()` refreshes tokens automatically |
| AUTH-06 | Role-based permissions enforced server-side (not just hidden in UI) | RLS policies on all tables + `can(role, action)` check in every Server Action |
| ROST-01 | Coach and captains can view the full team roster with roles and assigned events | Server Component reads `profiles` table with RLS policy permitting coach + captain SELECT |
| ROST-02 | Members can view the team roster (read-only) | Same `profiles` SELECT policy extended to all authenticated users; no write access |
</phase_requirements>

---

## Summary

Phase 1 delivers the security foundation that all subsequent phases depend on. The work has three interlocking parts: (1) the database schema with RLS, (2) the auth integration with session management, and (3) the coach admin panel for account lifecycle management.

The Supabase + Next.js 15 stack is well-documented and the patterns are stable. The key technical decisions are all made: `@supabase/ssr` for cookie-based sessions, service role key for admin operations (coach creates accounts), and RLS policies as the database-layer enforcement that cannot be bypassed via the API. The `permissions.ts` matrix is the application-layer enforcement that operates on top of RLS.

One critical security finding during research: CVE-2025-29927 (disclosed March 2025) allows middleware auth bypass in Next.js via the `x-middleware-subrequest` header. Patched in Next.js 15.2.3+. The project MUST use 15.2.3 or later. As of research date, the stable latest is 16.1.6, which is safe. Additionally, the `can(role, action)` check in each Server Action provides defense-in-depth that is not vulnerable to this middleware exploit since it enforces at the action level, not solely at the middleware level.

**Primary recommendation:** Build in this order — database migrations (with RLS) → auth integration → permissions.ts matrix → coach admin panel → roster view. Never build upward until the layer below is solid.

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| next | 16.1.6 (min 15.2.3) | Full-stack framework | App Router, Server Actions, file routing — no separate API needed; 15.2.3+ required to patch CVE-2025-29927 |
| @supabase/supabase-js | 2.98.0 | Supabase JS client | Official client; includes auth, DB, storage |
| @supabase/ssr | 0.9.0 | Cookie-based session for SSR | Required for Next.js 15 async cookies API; `@supabase/auth-helpers-nextjs` is deprecated and causes session bugs |
| react | 19.2.4 | UI library | Next.js 15 requires React 19 — do NOT pin at 18 |
| typescript | 5.x | Type safety | Roles encoded at compile time prevent permission bugs |
| tailwindcss | 4.2.1 | Styling | No config file needed in v4; `@import "tailwindcss"` in globals.css |
| drizzle-orm | 0.45.1 | Type-safe SQL queries | Needed for Phase 2+ aggregations; set up in Phase 1 alongside schema |
| drizzle-kit | 0.31.x | Migration generation | Paired with drizzle-orm |
| postgres | latest | PostgreSQL driver for Drizzle | Required by `drizzle-orm/postgres-js` |
| zod | 4.3.6 | Server Action input validation | Validate all admin form inputs before DB operations |
| react-hook-form | 7.71.2 | Form state management | Pair with Zod resolver for validated forms |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @hookform/resolvers | latest | Zod integration for react-hook-form | All admin forms |
| shadcn/ui | latest (npx shadcn@latest) | Pre-built accessible components | All UI — Table, Button, Badge, Form, Dialog, DropdownMenu |
| date-fns | latest | Date formatting | Formatting timestamps on roster and activity |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Drizzle ORM | Prisma | Prisma equally valid; Drizzle chosen for lighter footprint and SQL proximity |
| @supabase/ssr | Custom cookie handling | Never hand-roll; @supabase/ssr handles edge cases in token refresh |
| shadcn/ui | Mantine, MUI | shadcn copies component code into project (no dependency lock-in); Tailwind v4 compatible |

**Installation:**
```bash
# Create Next.js app
npx create-next-app@latest team-manager --typescript --tailwind --eslint --app --src-dir

# Supabase
npm install @supabase/supabase-js @supabase/ssr

# Database (Drizzle)
npm install drizzle-orm postgres
npm install -D drizzle-kit

# Forms
npm install zod react-hook-form @hookform/resolvers

# shadcn/ui (interactive — follow prompts)
npx shadcn@latest init

# Individual shadcn components
npx shadcn@latest add table button badge form dialog dropdown-menu card avatar
```

---

## Architecture Patterns

### Recommended Project Structure

```
src/
├── app/
│   ├── (auth)/
│   │   └── login/
│   │       └── page.tsx          # Login page (public)
│   ├── (protected)/
│   │   ├── layout.tsx            # Auth guard — redirects unauthenticated users
│   │   ├── dashboard/
│   │   │   └── page.tsx
│   │   ├── roster/
│   │   │   └── page.tsx          # ROST-01/02: All roles read; table view
│   │   └── admin/
│   │       ├── page.tsx          # Coach only: member management
│   │       └── members/
│   │           ├── new/page.tsx  # Create member form
│   │           └── [id]/page.tsx # Edit member (reset pw, deactivate, role)
│   ├── layout.tsx
│   └── globals.css
├── components/
│   ├── ui/                       # shadcn copied components — never modify
│   └── app/                      # Project-specific components
│       ├── MemberTable.tsx
│       └── RoleSelector.tsx
├── lib/
│   ├── supabase/
│   │   ├── client.ts             # Browser client (createBrowserClient)
│   │   ├── server.ts             # Server client (createServerClient + cookies)
│   │   ├── admin.ts              # Service role client (admin operations ONLY)
│   │   └── middleware.ts         # updateSession()
│   ├── permissions.ts            # can(role, action): boolean — single source of truth
│   └── db/
│       ├── schema.ts             # Drizzle schema definitions
│       └── index.ts              # Drizzle db instance
├── server/
│   └── actions/
│       ├── auth.ts               # login, logout Server Actions
│       └── members.ts            # createMember, resetPassword, deactivate, changeRole
└── middleware.ts                 # Root middleware — calls updateSession()
```

### Pattern 1: Two-Layer Authorization

**What:** Every protected operation is enforced twice: RLS at the database layer and `can(role, action)` at the Server Action layer.

**When to use:** Every mutation. Middleware and UI-hidden controls do NOT count as enforcement — they are convenience only.

```typescript
// Source: permissions.ts — single enforcement point
export type Role = 'coach' | 'captain' | 'member'
export type Action =
  | 'members:create'
  | 'members:resetPassword'
  | 'members:deactivate'
  | 'members:changeRole'
  | 'roster:read'
  | 'roster:admin'

const PERMISSIONS: Record<Role, Action[]> = {
  coach: [
    'members:create',
    'members:resetPassword',
    'members:deactivate',
    'members:changeRole',
    'roster:read',
    'roster:admin',
  ],
  captain: ['roster:read', 'roster:admin'],
  member: ['roster:read'],
}

export function can(role: Role, action: Action): boolean {
  return PERMISSIONS[role]?.includes(action) ?? false
}
```

```typescript
// Source: server/actions/members.ts — enforcement inside Server Action
'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { can } from '@/lib/permissions'

export async function createMember(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Get role from profiles table (or JWT claim)
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user!.id)
    .single()

  if (!can(profile!.role, 'members:create')) {
    throw new Error('Forbidden')
  }

  // Use admin client for user creation (bypasses RLS, uses service_role)
  const adminClient = createAdminClient()
  const { data, error } = await adminClient.auth.admin.createUser({
    email: formData.get('email') as string,
    password: formData.get('password') as string,
    email_confirm: true,           // Skip email confirmation — coach-managed
    user_metadata: {
      full_name: formData.get('name') as string,
      must_change_password: true,  // Flag for first-login redirect
    },
  })
  // ... insert profile row
}
```

### Pattern 2: Supabase Client Hierarchy

**What:** Three distinct Supabase client types with different privilege levels. Never use the wrong client for a context.

**When to use:** Always — client selection determines security posture.

```typescript
// Source: lib/supabase/client.ts — browser (anon key, user session)
import { createBrowserClient } from '@supabase/ssr'
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
  )
}

// Source: lib/supabase/server.ts — server components + actions (anon key, user session via cookie)
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
export async function createClient() {
  const cookieStore = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch { /* ignore in Server Components — middleware handles refresh */ }
        },
      },
    }
  )
}

// Source: lib/supabase/admin.ts — admin operations ONLY (service_role key — bypasses RLS)
import { createClient } from '@supabase/supabase-js'
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!, // NOT NEXT_PUBLIC_ — never exposed to browser
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    }
  )
}
```

### Pattern 3: Middleware Session Refresh

**What:** Root middleware refreshes the Supabase auth token on every request and syncs cookies.

**When to use:** Always — required for SSR session persistence (AUTH-05).

```typescript
// Source: middleware.ts (root)
import { type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

export async function middleware(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
```

```typescript
// Source: lib/supabase/middleware.ts
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request })
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options))
        },
      },
    }
  )
  // IMPORTANT: use getUser(), not getSession() — validates with Supabase server
  await supabase.auth.getUser()
  return response
}
```

### Pattern 4: Admin Account Management

**What:** Coach-side CRUD on member accounts using the admin API.

```typescript
// AUTH-01: Create member account (coach-created, no self-registration)
const { data, error } = await adminClient.auth.admin.createUser({
  email: 'member@behs.edu',
  password: temporaryPassword,
  email_confirm: true,                   // auto-confirm — coach manages membership
  user_metadata: {
    full_name: 'Jane Smith',
    must_change_password: true,          // checked on login to force password change
  },
})
// Then INSERT into public.profiles (id = data.user.id, role = 'member')

// AUTH-02: Coach resets a member's password
await adminClient.auth.admin.updateUserById(memberId, {
  password: newPassword
})

// AUTH-03: Deactivate (ban) account — 100 years = effectively permanent
await adminClient.auth.admin.updateUserById(memberId, {
  ban_duration: '876000h'
})
// Also set profiles.archived_at = now()

// AUTH-03: Reactivate account
await adminClient.auth.admin.updateUserById(memberId, {
  ban_duration: 'none'
})

// AUTH-04: Change role — update profiles table (JWT picks it up on next sign-in)
await supabase
  .from('profiles')
  .update({ role: newRole })
  .eq('id', memberId)
```

### Pattern 5: RLS Policy Structure

**What:** Database-layer enforcement written alongside each table creation.

```sql
-- Enable RLS (ALWAYS — do this in the same migration as CREATE TABLE)
alter table public.profiles enable row level security;

-- SELECT: all authenticated users can read roster (ROST-01, ROST-02)
create policy "Authenticated users can view profiles"
  on public.profiles for select
  to authenticated
  using (true);

-- UPDATE: only coach can update any profile; users can't update their own role
create policy "Coach can update profiles"
  on public.profiles for update
  to authenticated
  using (
    (select role from public.profiles where id = (select auth.uid())) = 'coach'
  )
  with check (
    (select role from public.profiles where id = (select auth.uid())) = 'coach'
  );

-- INSERT: service role only (coach uses admin client; anon/authenticated cannot INSERT)
create policy "Service role only insert"
  on public.profiles for insert
  to service_role
  with check (true);
```

### Anti-Patterns to Avoid

- **Middleware-only auth enforcement:** CVE-2025-29927 showed middleware can be bypassed. Always enforce in Server Actions too (defense-in-depth).
- **`getSession()` on the server:** Use `getUser()` — it validates with Supabase's server. `getSession()` trusts local cookies without server validation.
- **Service role key in client components:** The `SUPABASE_SERVICE_ROLE_KEY` env var must NOT have the `NEXT_PUBLIC_` prefix. If exposed to the browser, it bypasses all RLS.
- **Role stored in `user_metadata`:** Users can update their own `user_metadata`. Role belongs in `profiles.role` (app-managed) or `app_metadata` (admin-managed). Use `profiles.role` with RLS.
- **RLS enabled but no policies:** An enabled-RLS table with zero policies blocks ALL access, including reads. Every table needs policies for each relevant operation.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Cookie-based session persistence | Custom cookie management | `@supabase/ssr` `updateSession()` | Token refresh race conditions, httpOnly cookie handling, edge runtime compatibility |
| Password hashing | Custom bcrypt implementation | Supabase Auth handles entirely | Supabase manages salting, hashing, and storage in `auth.users` — never touch passwords directly |
| CSRF protection for Server Actions | Custom token generation | Next.js Server Actions have CSRF protection built in | Same-origin enforcement by default |
| JWT decoding for roles | Custom JWT parser | `auth.jwt() -> 'user_role'` in SQL, or query `profiles.role` on server | JWT structure depends on Supabase internals; query the DB instead |
| Admin password reset email | Custom email template + sending | `auth.admin.updateUserById(id, { password })` directly sets it | Coach sets the new password directly — no email flow needed |
| Row-level access control | Application-layer WHERE clauses | Supabase RLS policies | RLS is enforced even for direct DB connections; application filters can be bypassed |

**Key insight:** The `auth.admin.*` methods (createUser, updateUserById) require a service_role client but handle all the complexity of user lifecycle management. Never attempt to INSERT directly into `auth.users`.

---

## Common Pitfalls

### Pitfall 1: Using `@supabase/auth-helpers-nextjs`
**What goes wrong:** Session bugs in Next.js 15 due to the deprecated package not supporting the async cookies API.
**Why it happens:** Old tutorials and examples still reference `@supabase/auth-helpers-nextjs`.
**How to avoid:** Only install `@supabase/ssr`. If a tutorial uses `createRouteHandlerClient` or `createServerComponentClient`, it is outdated — use `createServerClient` from `@supabase/ssr` instead.
**Warning signs:** Import errors mentioning `@supabase/auth-helpers-nextjs` or functions like `createRouteHandlerClient`.

### Pitfall 2: CVE-2025-29927 — Middleware Auth Bypass
**What goes wrong:** An attacker sends a forged `x-middleware-subrequest` header, skipping middleware auth checks entirely.
**Why it happens:** Next.js middleware used this header internally to prevent infinite loops; it was not validated against external requests prior to 15.2.3.
**How to avoid:** Use Next.js 15.2.3+ (current stable 16.1.6 is safe). Add `can(role, action)` enforcement inside every Server Action — do not rely solely on middleware for security.
**Warning signs:** Using any Next.js 15 version below 15.2.3.

### Pitfall 3: RLS Written After Feature Development
**What goes wrong:** Tables are created without RLS; features are built assuming no RLS; when RLS is later added, all existing queries break because policies weren't written for the access patterns actually used.
**Why it happens:** "We'll add security later" — classic retrofitting problem.
**How to avoid:** Write `enable row level security` and all required policies in the same migration as `create table`. This is a locked decision.
**Warning signs:** Any migration that creates a table without a corresponding RLS enable statement.

### Pitfall 4: `must_change_password` flag not cleared
**What goes wrong:** Member changes their password but `user_metadata.must_change_password` is never cleared, so they are redirect-looped to the change-password page forever.
**Why it happens:** The flag is set on account creation but update-on-change is forgotten.
**How to avoid:** In the change-password Server Action, call `supabase.auth.updateUser({ user_metadata: { must_change_password: false }, password: newPassword })` atomically.
**Warning signs:** Members report being unable to access the app after changing password.

### Pitfall 5: Role changes not taking effect until re-login
**What goes wrong:** Coach changes a member's role. Member's active session JWT still carries the old role claim. Operations that check the JWT role (not the DB) continue to use the old role.
**Why it happens:** JWTs are signed at login time; the role claim is baked into the token until it expires and is refreshed.
**How to avoid:** Always check `profiles.role` from the database in Server Actions (not from the JWT), or implement a Custom Access Token Hook that embeds the role in the JWT at refresh time. The simplest pattern: query `profiles.role` on the server.
**Warning signs:** Role changes appear to work on the UI but old permissions still apply to server-side operations.

### Pitfall 6: Schema Missing `season_id`, `archived_at`, or UUID PKs
**What goes wrong:** Adding these columns after feature development requires data migrations and schema changes across multiple tables with potential FK conflicts.
**Why it happens:** Treating schema as "we'll figure it out when we need it."
**How to avoid:** Migration 1 MUST include: `id uuid primary key default gen_random_uuid()`, `season_id uuid references seasons(id)` (where applicable), `archived_at timestamptz` on every table. This is a locked decision from project-level research.
**Warning signs:** Any table in migration 1 that uses `serial` or `integer` PKs, lacks `archived_at`, or has no `season_id` FK where data is season-scoped.

---

## Code Examples

### Database Migration (Migration 1 — complete schema skeleton)

```sql
-- Source: project design decisions (SUMMARY.md, CONTEXT.md)

-- Extensions
create extension if not exists "pgcrypto";

-- Seasons table (referenced by all season-scoped tables)
create table public.seasons (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  is_active   boolean not null default false,
  created_at  timestamptz not null default now(),
  archived_at timestamptz
);
alter table public.seasons enable row level security;

-- Role enum
create type public.member_role as enum ('coach', 'captain', 'member');

-- Profiles (extends auth.users 1:1)
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text not null,
  role        public.member_role not null default 'member',
  season_id   uuid references public.seasons(id),
  created_at  timestamptz not null default now(),
  archived_at timestamptz  -- soft-delete; NULL = active, timestamp = deactivated
);
alter table public.profiles enable row level security;

-- RLS: authenticated users can read all active profiles
create policy "Authenticated users can view profiles"
  on public.profiles for select
  to authenticated
  using (archived_at is null);

-- RLS: only coach can update profiles (role changes, etc.)
create policy "Coach can update profiles"
  on public.profiles for update
  to authenticated
  using (
    (select role from public.profiles where id = (select auth.uid())) = 'coach'
  )
  with check (
    (select role from public.profiles where id = (select auth.uid())) = 'coach'
  );

-- RLS: only service_role can insert (coach uses admin client)
create policy "Service role can insert profiles"
  on public.profiles for insert
  to service_role
  with check (true);

-- Trigger: auto-create profile row when auth.users row is created
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    'member'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
```

### Drizzle Schema (TypeScript — matches SQL above)

```typescript
// Source: drizzle-orm docs + supabase connection guide
import { pgTable, uuid, text, timestamptz, pgEnum, boolean } from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'

export const memberRoleEnum = pgEnum('member_role', ['coach', 'captain', 'member'])

export const seasons = pgTable('seasons', {
  id:         uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  name:       text('name').notNull(),
  isActive:   boolean('is_active').notNull().default(false),
  createdAt:  timestamptz('created_at').notNull().defaultNow(),
  archivedAt: timestamptz('archived_at'),
})

export const profiles = pgTable('profiles', {
  id:         uuid('id').primaryKey(),        // references auth.users(id)
  fullName:   text('full_name').notNull(),
  role:       memberRoleEnum('role').notNull().default('member'),
  seasonId:   uuid('season_id').references(() => seasons.id),
  createdAt:  timestamptz('created_at').notNull().defaultNow(),
  archivedAt: timestamptz('archived_at'),
})
```

### Drizzle Config for Supabase

```typescript
// drizzle.config.ts
import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  schema: './src/lib/db/schema.ts',
  out: './supabase/migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!,  // Direct connection URL (not pooler) for migrations
  },
})
```

### Protected Layout (Route Group Auth Guard)

```typescript
// src/app/(protected)/layout.tsx
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Check first-login flag
  if (user.user_metadata?.must_change_password) {
    redirect('/change-password')
  }

  return <>{children}</>
}
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `@supabase/auth-helpers-nextjs` | `@supabase/ssr` | 2024 | auth-helpers is deprecated; SSR package handles Next.js 15 async cookies |
| `createRouteHandlerClient` | `createServerClient` from `@supabase/ssr` | 2024 | New unified API for all server contexts |
| `getSession()` for server auth checks | `getUser()` | 2024 | getSession trusts local cookie; getUser validates with Supabase server |
| Next.js middleware as sole auth enforcement | Defense-in-depth: middleware + Server Action checks | March 2025 (CVE-2025-29927) | Middleware alone is insufficient; must enforce at action level too |
| Tailwind `tailwind.config.ts` | `@import "tailwindcss"` in globals.css, no config file | Tailwind v4 | v4 uses CSS-based configuration, no JS config needed |
| `npx shadcn-ui@latest` | `npx shadcn@latest` | 2024 | Package renamed; old name still works but new is canonical |

**Deprecated/outdated:**
- `@supabase/auth-helpers-nextjs`: Deprecated — causes session bugs in Next.js 15
- `createBrowserSupabaseClient`, `createServerSupabaseClient`: Old API — replaced by `createBrowserClient` / `createServerClient` from `@supabase/ssr`
- `getSession()` on server: Untrusted — replace with `getUser()`

---

## Open Questions

1. **Season bootstrapping on first launch**
   - What we know: Schema requires a `seasons` table and all session-scoped tables have `season_id` FK
   - What's unclear: Does the app need a "no active season" state, or should migration 1 seed a default season?
   - Recommendation: Seed a default "2025-2026" season in migration 1 so all Phase 1 data has a valid FK. Coach management of seasons is a v2 concern.

2. **Trigger vs. explicit profile insert for new users**
   - What we know: Supabase's `auth.users` trigger is a common pattern; alternatively, insert profile row in the Server Action after `createUser`
   - What's unclear: Trigger approach is more automatic but harder to test and debug; Server Action insert is explicit and traceable
   - Recommendation: Use explicit profile insert in the Server Action (`createMember`). More debuggable, avoids trigger timing issues, and keeps all account creation logic in one place.

3. **Environment variables for `SUPABASE_SERVICE_ROLE_KEY`**
   - What we know: Must NOT use `NEXT_PUBLIC_` prefix (would expose to browser); must be server-only
   - What's unclear: Vercel environment variable configuration and which vars need to be set
   - Recommendation: Define `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (browser-safe), and `SUPABASE_SERVICE_ROLE_KEY` (server-only) as three separate env vars.

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest + Testing Library (detect via package.json; install if absent) |
| Config file | `vitest.config.ts` — Wave 0 if not present |
| Quick run command | `npx vitest run --reporter=verbose` |
| Full suite command | `npx vitest run` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| AUTH-01 | `createMember` server action creates auth user + profile row | unit | `npx vitest run src/server/actions/members.test.ts -t "createMember"` | ❌ Wave 0 |
| AUTH-02 | `resetMemberPassword` calls admin updateUserById with new password | unit | `npx vitest run src/server/actions/members.test.ts -t "resetMemberPassword"` | ❌ Wave 0 |
| AUTH-03 | `deactivateMember` sets ban_duration and archived_at | unit | `npx vitest run src/server/actions/members.test.ts -t "deactivateMember"` | ❌ Wave 0 |
| AUTH-04 | `changeMemberRole` updates profiles.role | unit | `npx vitest run src/server/actions/members.test.ts -t "changeMemberRole"` | ❌ Wave 0 |
| AUTH-05 | Session persists across simulated request cycles | integration | Manual browser test — cookie persistence requires live Supabase | manual-only |
| AUTH-06 | Non-coach calling `createMember` returns Forbidden | unit | `npx vitest run src/server/actions/members.test.ts -t "forbidden"` | ❌ Wave 0 |
| AUTH-06 | `can(role, action)` matrix covers all role/action combinations correctly | unit | `npx vitest run src/lib/permissions.test.ts` | ❌ Wave 0 |
| ROST-01 | Roster page renders with coach/captain role — all members visible | integration | Manual — requires Supabase test instance | manual-only |
| ROST-02 | Roster page renders read-only for member role — no admin controls | integration | Manual — requires Supabase test instance | manual-only |

### Sampling Rate

- **Per task commit:** `npx vitest run src/lib/permissions.test.ts src/server/actions/members.test.ts`
- **Per wave merge:** `npx vitest run`
- **Phase gate:** All unit tests green + manual browser verification of AUTH-05, ROST-01, ROST-02 before `/gsd:verify-work`

### Wave 0 Gaps

- [ ] `src/lib/permissions.test.ts` — unit tests for `can(role, action)` matrix covering all 3 roles × all actions (AUTH-06)
- [ ] `src/server/actions/members.test.ts` — unit tests for createMember, resetPassword, deactivate, changeRole with mocked Supabase admin client (AUTH-01 through AUTH-04, AUTH-06)
- [ ] `vitest.config.ts` — configure if not present from Next.js scaffolding
- [ ] Framework install: `npm install -D vitest @vitejs/plugin-react @testing-library/react @testing-library/user-event jsdom` — if no test framework detected

---

## Sources

### Primary (HIGH confidence)
- Supabase official docs: `auth.admin.createUser` — [supabase.com/docs/reference/javascript/auth-admin-createuser](https://supabase.com/docs/reference/javascript/auth-admin-createuser)
- Supabase official docs: `auth.admin.updateUserById` — [supabase.com/docs/reference/javascript/auth-admin-updateuserbyid](https://supabase.com/docs/reference/javascript/auth-admin-updateuserbyid)
- Supabase official docs: Server-side auth for Next.js — [supabase.com/docs/guides/auth/server-side/nextjs](https://supabase.com/docs/guides/auth/server-side/nextjs)
- Supabase official docs: Row Level Security — [supabase.com/docs/guides/database/postgres/row-level-security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- Supabase official docs: Custom claims and RBAC — [supabase.com/docs/guides/database/postgres/custom-claims-and-role-based-access-control-rbac](https://supabase.com/docs/guides/database/postgres/custom-claims-and-role-based-access-control-rbac)
- Drizzle ORM + Supabase connection — [orm.drizzle.team/docs/connect-supabase](https://orm.drizzle.team/docs/connect-supabase)
- npm registry: `@supabase/ssr@0.9.0`, `@supabase/supabase-js@2.98.0`, `next@16.1.6`, `drizzle-orm@0.45.1`, `tailwindcss@4.2.1`, `react@19.2.4` — verified live

### Secondary (MEDIUM confidence)
- CVE-2025-29927 — Vercel postmortem: [vercel.com/blog/postmortem-on-next-js-middleware-bypass](https://vercel.com/blog/postmortem-on-next-js-middleware-bypass) — patched in 15.2.3+; current stable 16.1.6 safe
- NVD CVE record: [nvd.nist.gov/vuln/detail/CVE-2025-29927](https://nvd.nist.gov/vuln/detail/CVE-2025-29927) — confirms affected versions
- shadcn/ui Next.js installation — [ui.shadcn.com/docs/installation/next](https://ui.shadcn.com/docs/installation/next) — `npx shadcn@latest init` confirmed current canonical command

### Tertiary (LOW confidence — validate before use)
- `must_change_password` user_metadata pattern — community pattern, not official Supabase doc; functional but implementation details may vary
- Supabase trigger vs. explicit insert decision — recommended based on debugging ergonomics, not benchmarked

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — npm registry versions verified live; package names confirmed via official docs
- Architecture: HIGH — Supabase + Next.js 15 App Router patterns verified against official documentation
- Auth admin API: HIGH — verified against official Supabase JS reference documentation
- CVE-2025-29927: HIGH — verified via Vercel postmortem + NVD; patched in 15.2.3, current stable 16.1.6 safe
- RLS patterns: HIGH — verified against official Supabase RLS documentation with SQL examples
- Pitfalls: HIGH — derived from official docs (deprecated packages, getUser vs getSession) + CVE disclosure

**Research date:** 2026-03-05
**Valid until:** 2026-06-05 (90 days — stack is stable; recheck if Next.js major version changes or Supabase releases breaking changes to auth API)
