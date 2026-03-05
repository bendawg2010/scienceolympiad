# Roadmap: Bishop England Science Olympiad Team Manager

## Overview

This app replaces spreadsheets and group chats with a purpose-built team management tool. The build order is driven by a hard dependency chain: the schema and permission model must be right before any feature work begins, because retroactive data migrations are expensive and permission leaks are a security risk. Phase 1 establishes the foundation. Phase 2 delivers the core daily-use loop (the minimum viable replacement for the spreadsheet). Phase 3 surfaces the coach's analytical view that proves the app's value. Phase 4 adds engagement features that require team culture validation before exposure.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [ ] **Phase 1: Foundation** - Schema, auth, account management, and role-based permissions
- [ ] **Phase 2: Core Loop** - Events, assignments, and activity logging (the daily-use workflow)
- [ ] **Phase 3: Coach's View** - Readiness dashboard, announcements, and competition results
- [ ] **Phase 4: Engagement** - Leaderboard and resource library

## Phase Details

### Phase 1: Foundation
**Goal**: Coaches can securely manage team accounts and all users can authenticate with enforced role-based permissions
**Depends on**: Nothing (first phase)
**Requirements**: AUTH-01, AUTH-02, AUTH-03, AUTH-04, AUTH-05, AUTH-06, ROST-01, ROST-02
**Success Criteria** (what must be TRUE):
  1. Coach can create a new member account with email and password, and the member can immediately log in
  2. Coach can reset a member's password, deactivate an account, and change a member's role from the admin panel
  3. A logged-in user stays authenticated across browser refresh and new tabs
  4. A member cannot access coach-only actions (e.g., account creation) by calling the API directly — server-side enforcement blocks it
  5. Coach and captains see the full team roster with roles; members see the same roster read-only
**Plans**: TBD

Plans:
- [ ] 01-01: Supabase project setup, schema migrations (all tables with UUID PKs, season_id FK, archived_at soft-delete), and RLS policies
- [ ] 01-02: Next.js project scaffolding, auth middleware, centralized permissions matrix, and session handling
- [ ] 01-03: Coach admin panel — create account, reset password, deactivate, change role; team roster view

### Phase 2: Core Loop
**Goal**: Members can log their preparation activity against assigned events and the whole team can see each other's work
**Depends on**: Phase 1
**Requirements**: EVNT-01, EVNT-02, EVNT-03, EVNT-04, EVNT-05, EVNT-06, LOG-01, LOG-02, LOG-03, LOG-04, LOG-05, LOG-06
**Success Criteria** (what must be TRUE):
  1. Official Science Olympiad 2026-2027 events are pre-loaded; coach can add, edit, or archive events without touching the database
  2. Coach can assign members to events and view assignments organized by event or by member; members see their own assignments
  3. Member can submit a study session, practice session, or test score log entry in under a minute on a phone
  4. Any authenticated user can view all members' activity logs, and can filter by member or by event
  5. Coach can delete a fraudulent log entry; members cannot delete their own entries
**Plans**: TBD

Plans:
- [ ] 02-01: Event list UI with pre-seeded SO events; coach edit, add, and archive flows
- [ ] 02-02: Assignment UI — assign members to events; view by event and by member; member assignment view
- [ ] 02-03: Activity log submission forms (study, practice, test score); log transparency view with member/event filters; coach delete

### Phase 3: Coach's View
**Goal**: Coaches can see how the team is tracking at a glance, post official announcements, and record competition results
**Depends on**: Phase 2
**Requirements**: DASH-01, ANN-01, ANN-02, ANN-03, ANN-04, COMP-01, COMP-02, COMP-03
**Success Criteria** (what must be TRUE):
  1. Coach opens the dashboard and immediately sees aggregate hours, sessions, and last activity date for every event — no spreadsheet math required
  2. Coach can post an announcement that all members can read; captains can post too; coach can pin one announcement to the top
  3. Coach can log a competition meet with results per event; all members can view the full competition history
**Plans**: TBD

Plans:
- [ ] 03-01: Event readiness dashboard — SQL aggregation queries, server components, readiness indicators per event
- [ ] 03-02: Announcements — coach and captain post, all read, pin to top
- [ ] 03-03: Competition tracker — log meet, log event results, history view

### Phase 4: Engagement
**Goal**: The team has a motivational leaderboard with coach-controlled visibility and a structured resource library organized by event
**Depends on**: Phase 3
**Requirements**: DASH-02, DASH-03, RES-01, RES-02, RES-03, RES-04
**Success Criteria** (what must be TRUE):
  1. Coach can toggle leaderboard visibility — when hidden, members see no ranking; when visible, they see configurable metric (hours, sessions, or score improvement)
  2. Leaderboard shows trend framing by default (e.g., activity this week) rather than raw all-time rank to avoid discouraging struggling members
  3. Coach and captains can add URL links and file uploads to events; all members can view and download resources for any event
  4. Resources are browsable by event so members can find study materials for their assigned events without searching
**Plans**: TBD

Plans:
- [ ] 04-01: Leaderboard — configurable metric, coach visibility toggle, trend-first display design
- [ ] 04-02: Resource library — file upload and URL link per event, organized by event, all-member read access

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation | 0/3 | Not started | - |
| 2. Core Loop | 0/3 | Not started | - |
| 3. Coach's View | 0/3 | Not started | - |
| 4. Engagement | 0/2 | Not started | - |
