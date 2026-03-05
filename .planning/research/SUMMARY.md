# Project Research Summary

**Project:** Science Olympiad Team Manager
**Domain:** Academic competition team management (small closed team, RBAC, activity tracking)
**Researched:** 2026-03-04
**Confidence:** MEDIUM-HIGH

## Executive Summary

This is a closed-membership team management web application for a Science Olympiad team of 15-20 members. The domain is well-understood: three roles (Coach, Captain, Member) with meaningfully different permissions, an append-only activity log as the accountability core, and a set of read-heavy dashboard views derived from that log data. The recommended approach is a Next.js 15 (App Router) monolith backed by Supabase (PostgreSQL + Auth + Row Level Security), deployed on Vercel. This stack eliminates the need for a separate API server, handles RBAC at the database layer via RLS policies, and ships in the free tier for the life of the project. The app replaces a spreadsheet + group chat workflow, so the bar for "better" is low — but the pitfall risk is meaningful if the data model is built wrong early.

The recommended build order is driven by a hard dependency chain: the database schema must be right before anything else, because the season lifecycle, event integrity, and RLS policies are vastly cheaper to design in than to retrofit. Auth and permissions come second. Only after those foundations are in place should feature work begin — starting with events, assignments, and the activity log (the core daily-use loop), then layering on the coach's analytical views (readiness dashboard, leaderboard), and finally secondary features like the resource library and competition history.

The primary risk in this project is not technical complexity — at 15-20 users, even naive queries are fast — but rather data model decisions made too quickly. Storing events as strings instead of UUIDs, omitting a season concept, skipping soft-delete on events, and failing to write RLS policies at table-creation time are all low-effort-to-fix-now, high-cost-to-fix-later mistakes that the research identified explicitly. The secondary risk is the leaderboard's effect on team morale: if surfaced as a raw rank stack, it suppresses logging from struggling members and corrupts the data the coach needs most.

---

## Key Findings

### Recommended Stack

The core stack is Next.js 15 + React 19 + TypeScript + Supabase + Tailwind CSS 4 + shadcn/ui. This combination is well-tested for exactly this use case: Supabase's PostgreSQL Row Level Security maps directly onto the coach/captain/member permission model, the App Router enables server components that fetch data without client round trips, and shadcn/ui produces a polished UI with no design work. The supporting libraries (Drizzle ORM for complex aggregation queries, Zod + React Hook Form for validated mutations, Recharts for dashboard charts, date-fns for formatting) cover every identified feature requirement without adding unnecessary weight.

One critical version note: `@supabase/ssr` (0.5.x+) is required for Next.js 15 compatibility — the previously common `@supabase/auth-helpers-nextjs` is deprecated and will cause session bugs. The separation between Supabase Realtime (use selectively for genuinely live screens) and `router.refresh()` polling (use for everything else) is an important architectural choice to make explicit early.

**Core technologies:**
- Next.js 15 (App Router): Full-stack framework — server components, server actions, and file-based routing eliminate a separate API layer
- Supabase: PostgreSQL + Auth + RLS + Realtime — the coach/captain/member RBAC model maps directly to RLS policies; free tier handles this team size indefinitely
- TypeScript 5: Role types encoded at compile time prevent entire classes of permission bugs
- Tailwind CSS 4 + shadcn/ui: Polished, consistent UI with owned component code — no design system dependency
- Drizzle ORM: Type-safe SQL for leaderboard and readiness aggregation queries; Prisma is an equally valid alternative
- Zod + React Hook Form: Validated, type-safe mutations for all form submissions

**Critical version constraints:**
- `@supabase/ssr` 0.5.x+ required for Next.js 15 async cookies API
- Next.js 15 requires React 19 (do not pin at 18)
- shadcn/ui latest (`npx shadcn@latest init`) required for Tailwind v4 component code

**What not to use:** `@supabase/auth-helpers-nextjs` (deprecated), Moment.js, separate Express/Node.js API server, NextAuth v4, CSS Modules alongside Tailwind.

### Expected Features

The MVP replaces a spreadsheet + group chat. Everything in v1 must be present or the core workflow is broken.

**Must have (table stakes — v1):**
- Role-based auth with coach-created accounts (no self-registration) — the closed-membership model requires this
- Coach account management: create, reset password, deactivate, change role — without this, coach-created accounts are a liability
- Member roster — the team's source of truth
- Official Science Olympiad event list pre-seeded, editable by coach — eliminates friction at setup
- Event assignments (member to event, many-to-many, 2-3 members per event) — primary coaching decision
- Activity log (study sessions, practice sessions, test scores per assigned event, append-only) — the core daily loop
- Full log transparency for all authenticated users — the accountability mechanism
- Team announcements (coach posts, all read) — replaces group chat for official updates
- Competition / meet result logging — replaces results spreadsheet
- Event readiness dashboard — the at-a-glance coach view that proves the app's value over a spreadsheet

**Should have (v1.x — add after core workflow is validated):**
- Resource library per event — add when members ask "where are the study materials?"
- Leaderboard — validate team culture before shipping; design visibility controls first
- Progress timeline chart — add when coaches want trend data, not just current state
- Competition history trend — add after 2+ meets logged

**Defer (v2+):**
- Event schedule conflict detector — high complexity, requires per-meet schedule data
- Google OAuth — add only if password fatigue becomes a real complaint
- Email notifications / digests — add if engagement drops between logins
- Export (PDF/CSV) — add if administration asks for reporting

**Key dependency chain:** Auth → Roster → Events → Assignments → Activity Log → Dashboard/Leaderboard. The leaderboard and readiness dashboard cannot be meaningfully built until log data exists.

### Architecture Approach

The recommended architecture is a Next.js monolith with a strict server/client boundary: server components handle data-heavy read views (dashboard, leaderboard, event detail), client components handle interactivity (forms, dropdowns), and server actions handle all mutations. The `server/` directory is a hard boundary — database credentials, query logic, and business rules never reach the client. A centralized `permissions.ts` with a role-permission matrix (`can(role, action): boolean`) is the single enforcement point for all authorization decisions — the UI may hide controls conditionally, but the server enforces unconditionally.

Activity logs are append-only records. Members add new entries; coaches may delete fraudulent entries but cannot edit them. Derived stats (total hours, readiness scores) are computed at read time via SQL aggregates (`SUM`, `AVG`, `GROUP BY`), never stored as denormalized columns that drift out of sync.

**Major components:**
1. Auth middleware + centralized permissions matrix — role verified server-side on every request, UI checks are cosmetic only
2. Server services layer (`server/services/*.ts`) — one file per domain (members, events, logs, assignments, competitions, announcements, resources); route handlers are thin wrappers around service calls
3. Supabase RLS policies — database-level enforcement that cannot be bypassed by calling the API directly
4. Next.js App Router pages + server components — data fetched on server, streamed as HTML; client components isolated to interactive elements
5. Drizzle ORM schema — stable UUID-keyed tables with soft-delete (`archived_at`) and season scoping from migration 1

### Critical Pitfalls

1. **Role-permission leakage (UI hides, server allows)** — Every mutation must be gated server-side AND via RLS. Never treat UI-hidden controls as a security boundary. Write RLS policies in the same migration as table creation.

2. **Events stored as strings instead of UUID foreign keys** — If event names are stored directly on log and assignment records, a rename or season refresh breaks all historical data. Events table with stable UUIDs must be in place before any logging UI is built.

3. **Season lifecycle omitted from schema** — Add a `season_id` column to all log and assignment tables in the first migration. Without it, year 2 data mixes with year 1 and the leaderboard is permanently corrupted. Season rollover should be a single admin action, not a data migration.

4. **No coach password-reset path** — Coach-managed accounts require a full coach admin panel: create account, reset password, deactivate, change role. If reset is missing, a forgotten password requires database intervention. This must ship with account creation, not after.

5. **Leaderboard destroys morale if surfaced as a raw rank stack** — Design visibility controls (coach toggle, trend-not-rank framing, sessions-this-week vs. total-hours) before building the leaderboard render component. Members who fall behind stop logging, which corrupts the data the coach needs most.

---

## Implications for Roadmap

Research points clearly to a 4-phase structure driven by the dependency chain and schema-first risk mitigation.

### Phase 1: Foundation — Schema, Auth, and Permissions

**Rationale:** Every feature in this app depends on the data model and permission system. Retrofitting RLS, adding season columns, or migrating events from strings to UUIDs after feature work has begun is expensive and error-prone. The cost to get this right upfront is 30-60 minutes of design; the cost to fix it later is 2+ days of migration work plus data integrity risk.

**Delivers:** Working Supabase project with complete schema migrations (users, events, assignments, activity_logs, competitions, announcements, resources — all with `season_id` FK, UUID primary keys, `archived_at` soft-delete); RLS policies written alongside each table; Supabase Auth integration via `@supabase/ssr`; middleware route protection; centralized `permissions.ts` matrix; coach admin panel (create account, reset password, deactivate, change role).

**Addresses:** Auth + accounts, member roster (data model), event list with SO seed data (schema + seed script)

**Avoids:** Role-permission leakage (Pitfall 1), event data integrity nightmare (Pitfall 3), season lifecycle missing (Pitfall 6), no password reset path (Pitfall 4)

**Research flag:** Well-documented patterns — standard RBAC + Supabase RLS. Skip phase-level research. Verify `@supabase/ssr` version compatibility before scaffolding.

---

### Phase 2: Core Loop — Events, Assignments, and Activity Logging

**Rationale:** This is the daily-use workflow that replaces the spreadsheet. Until a member can log a study session against their assigned event, the app has no value. This phase is the minimum viable replacement.

**Delivers:** Event list UI with coach editing; assignment UI (assign members to events, view by event or by member); activity log submission form (mobile-first, minimal required fields); log transparency view (all members can read all logs); log history per event and per member.

**Addresses:** Event assignments, activity log, full log transparency

**Avoids:** Transparency without context (Pitfall 5) — define role-scoped views before building the first list component; event assignment orphaning — soft-delete only, no hard DELETE on events with logs

**Research flag:** Standard patterns. Mobile-first log form design is the main UX risk. Test on a physical phone before considering phase complete.

---

### Phase 3: Coach's Analytical Layer — Dashboard, Announcements, Competition Results

**Rationale:** Once log data exists, the coach needs to see it aggregated. This is the phase where the app proves its value over a spreadsheet. Announcements and competition logging are relatively simple but complete the "replacing group chat and results sheet" story.

**Delivers:** Event readiness dashboard (aggregate hours + sessions per event, last activity date, coverage indicators); team announcements (coach posts, all read, pinnable); competition / meet result logging with history view.

**Addresses:** Event readiness dashboard, team announcements, competition / meet result logging

**Avoids:** Storing derived stats as columns (anti-pattern) — compute all aggregates at read time with SQL GROUP BY; leaderboard morale damage — design visibility controls before building any ranking UI even if leaderboard is Phase 4

**Research flag:** Dashboard aggregation queries are the first place query performance matters. Index `activity_logs(member_id, event_id)` from the start. Otherwise standard patterns.

---

### Phase 4: Engagement Layer — Leaderboard, Resource Library, Progress Timeline

**Rationale:** These features add motivational and organizational value but do not change the core workflow. Ship only after the core loop (Phase 2-3) is validated with the actual team. The leaderboard especially needs team culture validation before public exposure.

**Delivers:** Leaderboard with configurable ranking (hours vs. sessions vs. score improvement delta), coach toggle for visibility, trend framing; resource library per event with tags and search; progress timeline chart (log volume over season); competition history trend view.

**Addresses:** Resource library, leaderboard, progress timeline, competition history trend

**Avoids:** Leaderboard morale damage (Pitfall 2) — rank by configurable metric, show trend not raw rank by default, coach controls visibility; resource library organization — implement tag taxonomy and search from day one, not as an afterthought

**Research flag:** Leaderboard behavioral design (what metric to rank, what members see vs. coaches see) warrants a brief design discussion before implementation. Not a technical research problem but a product design decision with real consequences.

---

### Phase Ordering Rationale

- Schema-first is non-negotiable. PITFALLS.md identifies three distinct schema mistakes (events as strings, no season column, no soft-delete) that become multi-day rewrites if discovered after feature development.
- Auth and permissions before any feature. The permission model is the hardest thing to retrofit. Every feature built before the permission matrix exists potentially needs to be revisited.
- Core loop before analytics. The dashboard and leaderboard are meaningless without log data. The dependency is real, not just organizational.
- Engagement features last. Leaderboard and resource library require cultural and organizational validation. Shipping them before the team has used the core loop risks negative behavioral effects (leaderboard) or wasted effort (resource library no one uses).

### Research Flags

**Needs phase-level research during planning:**
- Phase 4 (Leaderboard): The metric selection, visibility scoping, and morale implications need explicit product design decisions documented before implementation begins. Not a technical research gap, but a design gap that will derail implementation if left ambiguous.

**Standard patterns, skip research-phase:**
- Phase 1 (Foundation): Supabase RLS + Next.js middleware + RBAC are well-documented, stable patterns.
- Phase 2 (Core Loop): Standard CRUD with append-only log pattern. Mobile-first form design is the only non-standard consideration.
- Phase 3 (Analytical Layer): SQL aggregation patterns are standard. Recharts implementation is straightforward.

---

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | MEDIUM-HIGH | Core stack (Next.js 15, Supabase, Tailwind 4, shadcn/ui) is well-established as of training data cutoff Aug 2025. Specific patch versions (e.g., `@supabase/ssr` 0.5.x) should be verified with `npm show` before scaffolding. |
| Features | HIGH | Science Olympiad domain structure is stable and publicly documented. Feature categorization derived directly from PROJECT.md requirements. No web access meant no competitor analysis, but the domain is narrow enough that this is a minor gap. |
| Architecture | HIGH | Standard RBAC patterns + Next.js App Router conventions + append-only log pattern are all well-established, domain-independent patterns with high confidence regardless of training data cutoff. |
| Pitfalls | HIGH | Pitfalls derived from first principles (RBAC leakage, relational data modeling, behavioral feedback loops) and explicit codebase context (existing Arduino app has no server-side auth). These are structural risks, not version-specific. |

**Overall confidence:** MEDIUM-HIGH

### Gaps to Address

- **Exact npm package versions:** Run `npm show next version`, `npm show @supabase/ssr version`, `npm show drizzle-orm version`, `npm show tailwindcss version` before scaffolding to confirm current latest. Training data cutoff is Aug 2025; patch versions may have advanced.
- **Leaderboard design:** The behavioral consequences of the leaderboard require a product design decision before Phase 4 implementation. Document the ranking metric, visibility controls, and role-scoped display spec explicitly.
- **Season rollover UX:** PITFALLS.md identifies the data model requirement (season_id FK), but the coach-facing UI for "start a new season" is not fully specified. This needs a brief UX design pass in Phase 1 planning even if the UI ships in Phase 3 or 4.
- **Science Olympiad 2025-2026 event list:** The official event list changes annually. The seed script should be verified against the current season's official list at project start. FEATURES.md recommends seeding from the official PDF, not scraping.

---

## Sources

### Primary (HIGH confidence)
- ARCHITECTURE.md: Established RBAC patterns, Next.js App Router conventions, append-only log pattern — well-understood domain
- PITFALLS.md: First-principles domain analysis, RBAC security fundamentals, relational data modeling best practices

### Secondary (MEDIUM-HIGH confidence)
- STACK.md: Training data through Aug 2025 — Next.js 15, Supabase, Tailwind 4, shadcn/ui; core recommendations are stable but patch versions unverified
- FEATURES.md: Science Olympiad program structure from training knowledge (stable domain); feature categorization from PROJECT.md requirements

### Tertiary (MEDIUM confidence — verify before use)
- Specific npm package versions — unverified; run `npm show [package] version` at project start
- Drizzle ORM vs. Prisma recommendation — evidence-based preference, not benchmarked against latest versions
- shadcn/ui Tailwind v4 component compatibility — confirmed in training data but exact component availability not externally verified

---
*Research completed: 2026-03-04*
*Ready for roadmap: yes*
