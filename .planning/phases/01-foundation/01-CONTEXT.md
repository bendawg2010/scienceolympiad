# Phase 1: Foundation - Context

**Gathered:** 2026-03-05
**Status:** Ready for planning

<domain>
## Phase Boundary

Schema, auth, account management, and role-based permissions. Delivers a working Supabase project with all database tables, RLS policies, Next.js scaffolding with auth middleware, and a coach admin panel for managing team accounts. The team roster view (read-only for all roles) is also included.

Event management, activity logging, and all feature work start in Phase 2.

</domain>

<decisions>
## Implementation Decisions

### Claude's Discretion

User deferred all implementation decisions to Claude. Claude has full flexibility on:
- Admin panel layout (table vs. cards — table recommended for 15-20 member scale)
- Account creation flow (coach enters name + email, system generates temp password, member prompted to change on first login)
- Session duration and expiry handling (standard 7-day session, redirect to login on expiry)
- Roster information density (name, role badge, assigned events count, last activity)
- Login page design
- Exact form layouts and spacing

</decisions>

<specifics>
## Specific Ideas

- Use `behs-logo.png` from `Arduino-learning-app/icons/behs-logo.png` in the app header/login page — Bishop England branding
- Beautiful, polished UI is a project-level requirement — use shadcn/ui components throughout
- Three roles: Coach (full admin), Captain (team management), Member (self-logging only)

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `Arduino-learning-app/icons/behs-logo.png`: School logo — use in login page and app header

### Established Patterns
- Existing codebase is a vanilla JS app (Arduino learning tool) — no framework patterns transfer to the new Next.js app
- New app starts fresh: Next.js 15 App Router + Supabase + Tailwind CSS 4 + shadcn/ui

### Integration Points
- This phase establishes the foundation all other phases build on
- RLS policies written alongside table creation (not retrofitted)
- Centralized `permissions.ts` matrix: `can(role, action): boolean` — single enforcement point

</code_context>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 01-foundation*
*Context gathered: 2026-03-05*
