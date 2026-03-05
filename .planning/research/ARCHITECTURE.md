# Architecture Research

**Domain:** Team management / activity tracking web app (small-team, role-based)
**Researched:** 2026-03-04
**Confidence:** HIGH (established patterns, well-understood domain, small scale)

## Standard Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                      Browser (Client)                        │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │  Auth/Role  │  │   Pages /   │  │   UI Components     │  │
│  │   Context   │  │   Routes    │  │  (dashboard, logs,  │  │
│  │             │  │             │  │   leaderboard...)   │  │
│  └──────┬──────┘  └──────┬──────┘  └──────────┬──────────┘  │
│         └────────────────┴──────────────────── ┘             │
│                           │                                   │
│              ┌────────────▼──────────────┐                   │
│              │      API Client Layer      │                   │
│              │  (fetch wrappers, types)   │                   │
│              └────────────┬──────────────┘                   │
└───────────────────────────┼──────────────────────────────────┘
                            │ HTTP (REST or tRPC)
┌───────────────────────────▼──────────────────────────────────┐
│                      Server (API)                             │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │    Auth     │  │  Route /    │  │   Business Logic    │  │
│  │  Middleware │  │  Handler    │  │   (permissions,     │  │
│  │  (session,  │  │  Layer      │  │    aggregations)    │  │
│  │   roles)    │  │             │  │                     │  │
│  └─────────────┘  └──────┬──────┘  └──────────┬──────────┘  │
│                           └──────────────────── ┘             │
│                           │                                   │
│              ┌────────────▼──────────────┐                   │
│              │      Data Access Layer     │                   │
│              │   (ORM / query builder)    │                   │
│              └────────────┬──────────────┘                   │
└───────────────────────────┼──────────────────────────────────┘
                            │
┌───────────────────────────▼──────────────────────────────────┐
│                      Database                                 │
│  ┌──────────────┐  ┌─────────────────────────────────────┐   │
│  │   Users /    │  │  Domain Tables: events, logs,        │   │
│  │   Sessions   │  │  scores, assignments, resources,     │   │
│  │              │  │  announcements, competition results  │   │
│  └──────────────┘  └─────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Typical Implementation |
|-----------|----------------|------------------------|
| Auth middleware | Verify session, attach user + role to request | Session cookie or JWT; checked on every API route |
| Role guard | Enforce per-route permissions (coach/captain/member) | Middleware or decorator wrapping route handlers |
| Route/handler layer | Parse request, delegate to business logic, return response | Next.js API routes, Express routes, or tRPC procedures |
| Business logic | Enforce rules (can this user edit this log? is this event assigned?), compute aggregates | Plain functions/services; should not touch HTTP layer |
| Data access layer | Query and mutate database; map rows to typed objects | ORM (Prisma/Drizzle) or raw SQL with type wrappers |
| API client (browser) | Typed fetch wrappers; error normalization | tRPC client, or hand-rolled fetch hooks |
| Auth/role context | Make current user and role available throughout UI | React context or global store |
| Pages/routes | Top-level views (dashboard, event detail, member profile) | File-based routing (Next.js App Router or similar) |
| UI components | Reusable UI elements; conditionally render based on role | React components; accept data as props |

---

## Recommended Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── (auth)/             # Login / account setup (coach-only)
│   ├── dashboard/          # Home overview for all roles
│   ├── events/             # Event list and individual event pages
│   │   └── [eventId]/      # Event detail: assignments, logs, resources
│   ├── members/            # Member roster, individual member profiles
│   │   └── [memberId]/     # Member detail: logs, event assignments
│   ├── competitions/       # Meet/competition tracker
│   ├── announcements/      # Team announcements feed
│   ├── leaderboard/        # Stats dashboard
│   └── api/                # API route handlers (or tRPC router lives here)
│
├── server/                 # Server-only code (never imported by client)
│   ├── auth.ts             # Session handling, role resolution
│   ├── db/                 # Database client + schema definitions
│   │   ├── schema.ts       # Table definitions (Drizzle/Prisma)
│   │   └── client.ts       # DB connection singleton
│   ├── services/           # Business logic, one file per domain
│   │   ├── members.ts
│   │   ├── events.ts
│   │   ├── logs.ts
│   │   ├── assignments.ts
│   │   ├── competitions.ts
│   │   ├── announcements.ts
│   │   └── resources.ts
│   └── permissions.ts      # Role-permission matrix and enforcement helpers
│
├── lib/                    # Shared utilities (client + server safe)
│   ├── types.ts            # Shared TypeScript types/interfaces
│   └── utils.ts            # Date formatting, stat calculations, etc.
│
└── components/             # React UI components
    ├── layout/             # Shell, nav, sidebar
    ├── events/             # Event cards, assignment lists
    ├── logs/               # Log entry forms, log tables
    ├── members/            # Member cards, profile views
    ├── dashboard/          # Stat widgets, readiness indicators
    └── ui/                 # Generic: buttons, modals, tables, badges
```

### Structure Rationale

- **server/:** Hard boundary — everything server-only lives here. Prevents accidental client-side import of DB credentials or raw queries.
- **server/services/:** Each file owns one domain (members, logs, events). Route handlers are thin: they call a service function, check the result, return a response. Business logic never reaches into HTTP.
- **server/permissions.ts:** Centralizes the role matrix in one place. Cheaper to audit and change than scattered role checks in every handler.
- **app/:** Next.js App Router. Server components fetch data directly; client components handle interactivity. Reduces unnecessary round trips.
- **components/ui/:** Generic primitives (buttons, modals, tables) isolated from domain components. Easy to style consistently.

---

## Architectural Patterns

### Pattern 1: Role-Based Access Control via Centralized Permission Matrix

**What:** Define a single table mapping roles to allowed actions. Route handlers call `can(user.role, 'create:log')` — a pure function that checks the matrix.

**When to use:** Any app with 2+ roles and non-trivial permission rules. Essential here (coach/captain/member have meaningfully different rights).

**Trade-offs:** Simple to audit, easy to extend. Slight overhead vs. ad-hoc checks in handlers — worth it.

**Example:**
```typescript
// server/permissions.ts
const PERMISSIONS = {
  coach:   ['manage:members', 'manage:events', 'manage:assignments', 'create:announcement', 'view:all'],
  captain: ['manage:assignments', 'create:announcement', 'view:all'],
  member:  ['create:log', 'view:all'],
} as const;

export function can(role: Role, action: string): boolean {
  return PERMISSIONS[role]?.includes(action as any) ?? false;
}

// In a route handler:
if (!can(user.role, 'manage:members')) return Response.json({ error: 'Forbidden' }, { status: 403 });
```

### Pattern 2: Activity Log as Append-Only Records

**What:** Study logs, practice sessions, and test scores are never edited — members append new entries. A coach can delete a fraudulent entry but cannot edit it. The history is the truth.

**When to use:** Any tracking/accountability feature where audit trail matters.

**Trade-offs:** Simpler data model, honest history. Slight complexity in aggregation queries (SUM, COUNT rather than reading a single row).

**Example:**
```typescript
// Schema concept
table('activity_logs', {
  id, member_id, event_id,
  type: 'study' | 'practice' | 'test',
  duration_minutes, score, notes,
  logged_at   // immutable timestamp
})

// Query: total study hours per member per event
SELECT member_id, event_id, SUM(duration_minutes)/60 AS hours
FROM activity_logs
WHERE type = 'study'
GROUP BY member_id, event_id
```

### Pattern 3: Server Components for Data-Heavy Read Views

**What:** Use Next.js Server Components (or server-rendered pages) for the dashboard, leaderboard, and event detail views. Fetch data on the server and stream rendered HTML. Only interactive elements (log entry forms, dropdowns) are Client Components.

**When to use:** Views that are primarily read-only with occasional user actions. Most of this app qualifies.

**Trade-offs:** Faster page loads, no loading spinners for initial data, simpler data-fetching code. Client interactivity still works via isolated Client Components. Requires understanding the server/client component boundary.

---

## Data Flow

### Request Flow: Member Logs a Study Session

```
Member fills log form (Client Component)
    ↓
POST /api/logs  { event_id, type: 'study', duration_minutes, notes }
    ↓
Auth middleware: verify session cookie → attach user (id, role)
    ↓
Route handler: validate input schema (Zod)
    ↓
Permission check: can(user.role, 'create:log') → true for 'member'
    ↓
Verify assignment: is this member assigned to this event? (DB query)
    ↓
logs.create({ member_id: user.id, event_id, ... }) in services/logs.ts
    ↓
INSERT into activity_logs → return new record
    ↓
Route handler: return 201 with new log record
    ↓
Client: optimistic update or page revalidation → UI shows new entry
```

### Request Flow: Coach Assigns Member to Event

```
Coach selects member + event in assignment UI
    ↓
POST /api/assignments  { member_id, event_id }
    ↓
Auth middleware → user (coach role)
    ↓
Permission check: can('coach', 'manage:assignments') → true
    ↓
assignments.create({ member_id, event_id }) in services/assignments.ts
    ↓
UPSERT assignments table (member_id + event_id unique constraint)
    ↓
Return 201
    ↓
Coach dashboard / event page rerenders with updated assignments
```

### State Management

```
Server (authoritative source of truth: database)
    ↓ (Next.js Server Component fetch or API call)
Page props / React context
    ↓ (props drilling or context)
UI Components (render)

For mutations:
User action → Client Component handler → fetch/tRPC call → server mutation
    → Next.js router.refresh() or SWR/React Query revalidation
    → Components re-render with fresh data
```

### Key Data Flows

1. **Transparency flow:** All activity logs are readable by any authenticated user — no per-member data hiding. A single `SELECT` with optional `WHERE member_id = ?` filter powers both the personal view and the team-wide view.
2. **Readiness aggregation:** Dashboard/leaderboard computes readiness scores by aggregating log hours + test scores per event, grouped by member. This is a derived view — computed at read time from the append-only logs. Consider a materialized view or caching if queries become slow (unlikely at 15-20 users).
3. **Official event list seeding:** On first setup (or a one-time admin action), the official Science Olympiad 2024-2025 event list is seeded into the `events` table. From there, the coach can add/remove/rename events like any other DB record.
4. **Announcement broadcast:** Coach writes announcement → INSERT into `announcements` → all authenticated users see it on dashboard (ordered by created_at DESC).
5. **Competition results:** Competition results reference the team and optionally per-event placements. Stored as structured records (not free text) so they can appear in the dashboard timeline and stats.

---

## Scaling Considerations

| Scale | Architecture Adjustments |
|-------|--------------------------|
| 0-50 users (current need) | Single server, single Postgres instance, no caching needed. Aggregate queries are instant. |
| 50-500 users | Add index on `activity_logs(member_id, event_id)`. Still no caching needed. |
| 500k+ users | Materialized views or background jobs for leaderboard aggregations. Out of scope for this project. |

### Scaling Priorities

1. **First bottleneck** (if it ever matters): Leaderboard aggregate query across all members × all events. Fix with a DB index or a background-computed summary table. At 20 users this is irrelevant.
2. **Second bottleneck:** Concurrent writes to activity_logs during a busy practice. Postgres handles this natively with row-level locking. No action needed.

**The app does not need caching, message queues, or microservices at 15-20 users. A simple monolith is correct.**

---

## Anti-Patterns

### Anti-Pattern 1: Storing Derived Stats as Columns

**What people do:** Add `total_hours`, `avg_score`, `readiness_percent` columns to the `members` table and update them every time a log is added.

**Why it's wrong:** Denormalized data drifts out of sync. Every log INSERT needs a member UPDATE — coordination complexity for no benefit at this scale. Harder to retroactively change what "readiness" means.

**Do this instead:** Compute derived stats at read time with SQL aggregates (`SUM`, `AVG`, `COUNT`). At 20 members and a few hundred log entries, this is instantaneous.

### Anti-Pattern 2: Mixing Role Checks Into UI Components

**What people do:** Scatter `if (user.role === 'coach')` checks throughout React components to hide/show buttons and sections.

**Why it's wrong:** UI hiding is not security. Server route still needs the check. Duplicated logic drifts. Harder to audit "what can a captain do?"

**Do this instead:** Enforce permissions server-side unconditionally. In the UI, derive what to show from the same `can(role, action)` helper exposed to the client — one source of truth.

### Anti-Pattern 3: Global State for Server Data

**What people do:** Fetch all team data once on login, store it in a global client-side store (Redux, Zustand), and mutate it locally.

**Why it's wrong:** Data goes stale immediately when another user (e.g., coach) makes changes. Cache invalidation is non-trivial. Unnecessary complexity.

**Do this instead:** Treat the server as the source of truth. Use Next.js server components + `router.refresh()`, or React Query/SWR for client-side fetching with automatic revalidation. The app is small enough that fresh fetches are fast.

### Anti-Pattern 4: Free-Text Event Names Instead of a Reference Table

**What people do:** Store the event name as a plain string on each assignment and log record.

**Why it's wrong:** If the coach renames an event (e.g., fixes a typo), all historical records show the old name. Can't aggregate by event reliably.

**Do this instead:** Maintain an `events` table as the canonical reference. Assignments and logs store `event_id` as a foreign key. Display names come from joining to the events table.

---

## Integration Points

### External Services

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| None required for v1 | — | Fully self-contained. Coach creates accounts manually; no OAuth needed. |
| Science Olympiad event list | One-time seed script or admin UI import | Official list is semi-stable per season. Seed once; coach edits as needed. |

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| Browser ↔ Server | HTTP JSON (REST) or tRPC | tRPC preferred for end-to-end type safety without code generation |
| Route handler ↔ Service | Direct function call (same process) | Services are plain functions, not classes; easy to test |
| Service ↔ Database | ORM queries (Drizzle or Prisma) | ORM enforces schema types at compile time |
| Server component ↔ DB | Direct DB call (no API round trip) | Next.js server components can call `db.*` directly; no fetch needed |

---

## Build Order Implications

The following dependency order should inform phase sequencing:

1. **Database schema + migrations** — Everything else depends on the data model being stable. Define tables for users, events, assignments, activity_logs, competitions, announcements, resources.

2. **Auth system** — Session management and role assignment must exist before any protected route can be built. Coach creates accounts → members log in → role attached to session.

3. **Core domain: events + assignments** — The event roster and member-event assignments are the backbone. Logs, resources, and leaderboard all depend on knowing which member is assigned to which event.

4. **Activity logging** — Members log study/practice/test against their assigned events. This is the primary daily action.

5. **Read views: dashboard + leaderboard** — Aggregations over the log data. Depend on a meaningful volume of logs existing (or good seed data for dev).

6. **Secondary features** — Announcements, resource library, competition results. These are valuable but don't block the core loop.

7. **Polish: UI, stats, readiness indicators** — Best done after core data flows are proven.

---

## Sources

- Established patterns for role-based web applications (MEDIUM confidence — training data, well-understood domain)
- Next.js App Router documentation patterns (architecture based on current Next.js conventions as of 2025)
- General RBAC pattern literature (HIGH confidence — stable pattern since early 2000s)
- Append-only log / event-sourcing pattern (HIGH confidence — standard for audit-trail systems)

Note: WebSearch was unavailable during this research session. Findings are based on well-established, stable architectural patterns for small-team web applications. The domain (team management + activity tracking) is well-understood and the recommended patterns carry HIGH confidence due to their longevity and widespread use.

---
*Architecture research for: Science Olympiad team management app*
*Researched: 2026-03-04*
