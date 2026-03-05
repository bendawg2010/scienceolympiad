# Pitfalls Research

**Domain:** Team management and academic competition tracking (Science Olympiad)
**Researched:** 2026-03-04
**Confidence:** HIGH (domain-specific analysis from first principles and codebase context)

---

## Critical Pitfalls

### Pitfall 1: Role-Permission Leakage — UI Hides, Server Allows

**What goes wrong:**
The app conditionally renders UI elements for coach/captain only (edit buttons, admin panels), but the underlying data mutations are not gated server-side. A member who knows the API routes or inspects the network tab can delete events, reset logs, or promote themselves. With a vanilla JS codebase pattern (seen in the existing Arduino app), all logic in the browser is trivially inspectable.

**Why it happens:**
Developers implement role checks once in the rendering layer ("don't show the button to members") and assume that is sufficient. When there is no separate backend layer enforcing permissions per-request, the guard exists only where a user can see it.

**How to avoid:**
Every data mutation (log creation, event assignment, role change, announcement post) must check the requesting user's role server-side before committing. The UI rendering check is cosmetic only — it is not a security boundary. Use a middleware pattern or policy layer applied uniformly to all routes that write data. Row-level security in the database (e.g., Supabase RLS policies) is the most reliable enforcement mechanism because it cannot be bypassed by calling the API directly.

**Warning signs:**
- The phrase "members can't see that button so they can't do it"
- Any route that accepts a user ID or role from the request body rather than deriving it from the authenticated session token
- Role checks that live only in component render functions, not in data access functions

**Phase to address:**
Auth and roles foundation phase (earliest). Permission model must be designed before any features are built on top of it. Retrofitting RLS or server-side guards across 20+ routes after the fact is a multi-day rewrite.

---

### Pitfall 2: Leaderboard Destroys Morale Before it Builds Accountability

**What goes wrong:**
A leaderboard showing raw study hours or test scores feels motivating to the top performers and demoralizing to everyone else. Members who fall behind stop logging — because logging makes their low numbers public — which means the data becomes less accurate exactly when the coach needs it most (struggling members stop being visible).

**Why it happens:**
Leaderboards are easy to build and visually satisfying. Developers ship the feature without realizing the behavioral feedback loop: visible ranking pressure causes selective logging, which corrupts data integrity.

**How to avoid:**
Design the visibility model carefully before building leaderboard UI. Options in increasing safety order: (1) show relative progress toward a goal rather than absolute rank, (2) show contribution streaks or "sessions this week" rather than total hours, (3) allow the coach to toggle leaderboard visibility by season phase, (4) only surface the leaderboard to coach/captain view and show each member only their own standing. The PROJECT.md requirement for "full transparency" is intentional, but it should be validated with actual team members before shipping a public rank stack.

**Warning signs:**
- Leaderboard shows raw numeric totals sorted descending with no context
- No mechanism for coach to suppress or contextualize rankings
- Log submission rates drop in the bottom half of the leaderboard after it is deployed

**Phase to address:**
Activity logging and transparency phase. Design the leaderboard data model and visibility controls before the first public render. Make the ranking calculation configurable (total hours vs. sessions this week vs. score improvement delta) from day one.

---

### Pitfall 3: Event Assignment Becomes a Data Integrity Nightmare

**What goes wrong:**
Science Olympiad events change seasonally. Members are assigned to events early in the season. Mid-season, the coach customizes the event list (renames, removes, adds). Now historical logs reference events that no longer exist or have changed names. The dashboard shows orphaned data, aggregation queries break, and the coach cannot compare week-1 to week-8 preparation.

**Why it happens:**
Events are treated as a simple string label rather than a proper entity with a stable identifier. Customization is added late without migrating existing assignments and logs.

**How to avoid:**
Model events as first-class database rows with a stable UUID from day one, even if the display name is editable. Logs and assignments reference the event's UUID, not its name. When an event is renamed, all historical data automatically shows the new name. When an event is archived (not deleted), all historical data is preserved and queryable. Never hard-delete events that have logs attached — soft-delete with an `archived_at` timestamp instead.

**Warning signs:**
- Event stored as a plain string column in the log table
- "Delete event" feature that does a hard DELETE with no cascade or foreign key check
- Season setup flow that replaces the event list rather than merging/migrating it

**Phase to address:**
Event and roster data modeling phase (before any logging UI). The schema decision here determines whether historical data is trustworthy for the rest of the season.

---

### Pitfall 4: Coach-Created Accounts With No Password Reset Path

**What goes wrong:**
The coach creates all accounts (explicitly out of scope for self-registration per PROJECT.md). A student forgets their password. There is no "forgot password" email flow because accounts are coach-managed. The student is locked out. The coach has no admin override in the UI. The developer has to manually update a database row in production.

**Why it happens:**
The "no self-registration" decision is correct for keeping team membership controlled, but it is often implemented without the complementary admin tools the coach needs to manage credentials.

**How to avoid:**
Build a coach-accessible "reset member password" flow from the start. This does not require email — it can be as simple as the coach generating a one-time temporary password that the member changes on first login. The coach dashboard must have: create account, reset password, deactivate account, change role. These are not optional admin features — they are essential for the coach-managed-accounts model to work in practice.

**Warning signs:**
- Account creation UI exists but no account management UI
- No way to reset a password without database access
- "We'll add that later" treatment of the coach admin panel

**Phase to address:**
Auth and roles foundation phase. Account management UI should be part of the same phase as account creation, not deferred.

---

### Pitfall 5: Transparency Without Context Looks Like Surveillance

**What goes wrong:**
Full log transparency (everyone sees everyone's study hours and scores) is intended to create accountability, but without framing it creates a culture of anxiety. Members over-log low-quality sessions to appear active, or feel uncomfortable that a test score from a bad practice session is permanently visible. The coach intended camaraderie; the team experiences a panopticon.

**Why it happens:**
The feature is implemented technically correctly but the UX framing is wrong. Showing a raw table of "Ben logged 0.5 hours on Event 7 — score: 43%" with no context, aggregation, or growth framing feels punitive.

**How to avoid:**
Design the transparency display to emphasize trend and effort, not snapshot and score. Show: sessions this week (not hours to the decimal), score trend over last 3 sessions (not raw last score), event coverage (did all assigned members log at least once this week — yes/no, not hours). Reserve raw detailed logs for coach view. Members see each other's activity at the summary level, not the line-item level. Put this in the UX spec before any data display is built.

**Warning signs:**
- The default member view is a sortable table of all log entries for all members
- Scores are displayed as raw numbers without trend indicators
- No difference between what a coach sees and what a member sees in the activity feed

**Phase to address:**
Activity logging and dashboard phase. Define what each role sees in the activity feed before building the feed component.

---

### Pitfall 6: Season Lifecycle Is Not Modeled — Stale Data Poisons New Seasons

**What goes wrong:**
The app works great for one season. The next year, the coach wants to start fresh with a new event list and new member assignments, but old logs, old scores, and old assignments are all still in the database. The dashboard shows years of mixed data. The leaderboard is dominated by returning members with two seasons of logged hours. There is no "start a new season" concept in the data model.

**Why it happens:**
MVP apps model the current state, not state over time. No one thinks about "what happens next year" when building the first version.

**How to avoid:**
Add a `season` entity (or at minimum a `season_year` column on all log and assignment tables) from the first schema migration. All queries default to filtering by the current season. The coach can view historical seasons in read-only mode. Season rollover is a single admin action that creates a new season record and sets it as current — it does not delete anything. This costs 30 minutes to design correctly upfront and prevents a painful migration later.

**Warning signs:**
- Log tables have no season or year column
- Event list is global with no season scoping
- "Archive" feature is not in the roadmap at all

**Phase to address:**
Data modeling phase (before first migration). Add season scaffolding even if the UI for season management comes in a later phase.

---

## Technical Debt Patterns

Shortcuts that seem reasonable but create long-term problems.

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Store role in JWT payload without server-side validation | Simpler auth middleware | Promoting yourself to coach by forging a token | Never — always derive role from database on protected routes |
| Hard-code Science Olympiad 2024-2025 event list as constants | Fast to ship | Cannot add seasons without code changes; breaks for 2025-2026 | Never — events must be database rows from day one |
| Single `members` table with a `role` string column | Simple | Coach can assign multiple roles; captain role logic becomes conditional spaghetti | Acceptable for MVP; migrate to role table before adding a 4th role |
| Skip `archived_at` on events, members, and logs | Simpler schema | Hard-deleted events orphan logs; recovering a deactivated member requires database intervention | Never on events and logs; acceptable on announcements |
| Use a single "all logs" feed with no role-scoped view | One component to build | Members see raw data that should be coach-only; requires a rewrite to add scoping later | Never — build view scoping into the first list component |
| No pagination on activity feed (fetch all logs) | Simpler query | With 20 members logging daily across 23 events for 6 months: ~83,000 log entries by season end | Acceptable for first month; add cursor pagination before public launch |

---

## Integration Gotchas

Common mistakes when connecting to external services.

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Science Olympiad official event list | Scraping or hard-coding from the website | Download the official PDF/list at season start, seed into the database as editable rows with `source: 'official'` flag; never depend on live scraping |
| Email for password reset (if added later) | Implementing a full email service in phase 1 | Defer email entirely; use coach-generated temporary passwords for v1 |
| Authentication provider (e.g., Supabase Auth) | Assuming the provider handles role enforcement | Auth providers handle identity (who you are), not authorization (what you can do); build role enforcement separately in RLS or application middleware |
| Database (e.g., Supabase/PostgreSQL) | Writing RLS policies as an afterthought | Write RLS policies in the same migration as the table creation; it is 10x harder to add RLS to a table that already has data and app code calling it |

---

## Performance Traps

Patterns that work at small scale but fail as usage grows.

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Fetching all log entries to compute dashboard stats client-side | Dashboard loads slowly; large JSON payloads | Compute aggregates (total hours, session count, avg score) in database queries using GROUP BY; never send raw log rows to the client for stats | At ~500 log entries — noticeable; at ~5,000 — unusable |
| Re-rendering the entire dashboard on every log submission | Flash of unstyled content; spinner on every tab switch | Use optimistic updates for log submission; only re-fetch the affected member's stats | At 20 concurrent users all logging simultaneously |
| Leaderboard computed in application code on every page load | Leaderboard is slow; repeated identical queries | Cache the leaderboard computation with a short TTL (60 seconds) or recompute on log write, not on read | At ~100 log entries across ~20 members — perceptible delay |
| Loading full resource library (all files, all events) on app init | Slow initial load | Lazy-load resource library content on demand; only load the file list on init | At ~50 resource files across 23 events |

Note: With only 15-20 members, catastrophic performance failure is unlikely. These traps create polish problems and slow pages, not crashes. Prioritize correctness over premature optimization.

---

## Security Mistakes

Domain-specific security issues beyond general web security.

| Mistake | Risk | Prevention |
|---------|------|------------|
| Exposing other members' test scores to unauthenticated requests | FERPA-adjacent: student performance data visible without login | Require authentication on every data endpoint — no public routes that return member data |
| Coach creates member accounts with a shared default password (e.g., "changeme123") | All members have the same password; one breach exposes all | Generate a unique random temporary password per member at account creation |
| Member can submit logs for another member by passing a different `member_id` in the request | Score manipulation; false accountability data | Server always derives the submitting member's ID from the session token, never from the request body |
| Resource files stored with guessable public URLs | Non-members can access study guides | If files are sensitive, store them behind authenticated access; if they are public study materials, guessable URLs are acceptable |
| Captain can demote or delete the coach account | Coach loses admin access | Role hierarchy must prevent any role from modifying an account with equal or higher privilege level |
| No rate limiting on log submission | A member can submit 500 fake logs in a second to dominate the leaderboard | Rate-limit log submission per member per event per day at the API level |

---

## UX Pitfalls

Common user experience mistakes in this domain.

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Log submission form requires too many fields (date, duration, event, type, notes, score — all required) | Members stop logging because it is tedious | Require only: event and session type; make duration, score, and notes optional; pre-fill date to today |
| No confirmation when a captain removes a member from an event | Accidental reassignments destroy historical context | Require explicit confirmation for any destructive action; soft-remove (mark inactive) rather than delete |
| Dashboard shows all 23 events even when a member is only assigned to 2 | Overwhelming; members cannot find their events | Default view shows only the logged-in member's assigned events; full event list is coach/captain view |
| Announcement feed buries important competition dates in a stream of updates | Members miss meet dates | Pin critical announcements (competition dates, deadlines); support a separate "events calendar" concept distinct from the announcement feed |
| Mobile experience is an afterthought | High school students primarily use phones; the app is unusable for them | Design log submission flow mobile-first; it is the highest-frequency action and most likely to be done on a phone between classes |
| Resource library has no organization beyond "by event" | Finding a specific study guide requires browsing every event | Add tags (topic, format: video/PDF/doc) and a search field to the resource library |

---

## "Looks Done But Isn't" Checklist

Things that appear complete but are missing critical pieces.

- [ ] **Role-based access:** UI hides admin controls for members — verify that API endpoints also reject member requests for admin actions (not just the UI)
- [ ] **Account creation:** Coach can create an account — verify the member receives usable credentials and can actually log in on first attempt
- [ ] **Event assignment:** Member is assigned to an event — verify the event appears in their log submission form and their dashboard, not just the admin assignment view
- [ ] **Log submission:** Member submits a log — verify coach dashboard reflects it immediately (or within acceptable delay) without a manual refresh
- [ ] **Competition results:** Coach logs a meet result — verify it appears in the team history view, not just as a form submission confirmation
- [ ] **Leaderboard:** Leaderboard displays top contributors — verify it filters to the current season only, not all-time data
- [ ] **Resource library:** File is uploaded — verify members can actually download/view it, not just that the upload succeeded
- [ ] **Announcements:** Coach posts an announcement — verify all members see it (test with a member-role session, not the coach session)
- [ ] **Season data isolation:** Dashboard shows "this season" stats — verify filtering works correctly when switching between seasons
- [ ] **Password reset:** Coach resets a member's password — verify the member can actually use the new credentials immediately (no cache/session issues)

---

## Recovery Strategies

When pitfalls occur despite prevention, how to recover.

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Role-permission leakage discovered post-launch | HIGH | Audit all API routes for missing auth checks; add RLS policies; rotate any credentials that may have been exposed; notify affected users |
| Leaderboard kills logging motivation | MEDIUM | Add coach toggle to hide/contextualize leaderboard; reframe display to show trend instead of rank; may require data model changes if per-session visibility was not designed in |
| Events stored as strings, not UUIDs — historical data broken | HIGH | Data migration to extract unique event names to a new events table, generate UUIDs, backfill foreign keys; high risk of data loss for edge cases |
| No season model — two seasons of data mixed | MEDIUM | Add season column with a migration; backfill historical data with season=2024-2025; update all queries; high testing burden |
| Coach-managed accounts with no password reset | LOW | Add a "reset password" button to the coach admin panel; one-time passwords; no data migration needed |
| Transparency UX damages team morale | LOW-MEDIUM | UX change only — adjust display format, add aggregation, add coach visibility toggle; no schema changes if view scoping was built in |

---

## Pitfall-to-Phase Mapping

How roadmap phases should address these pitfalls.

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| Role-permission leakage | Phase 1: Auth and roles | Attempt API mutations with a member-role token; all should return 403 |
| Leaderboard morale damage | Phase 2: Activity logging and dashboard | Design leaderboard visibility controls before building the render component |
| Event data integrity (strings vs. UUIDs) | Phase 1: Data modeling | Schema review — verify events table has UUID primary key before first migration |
| No password reset path | Phase 1: Auth and roles | Coach admin panel includes reset password action before any other coach feature |
| Transparency without context | Phase 2: Activity logging and dashboard | Role-scoped view spec reviewed before first list component is built |
| Season lifecycle missing | Phase 1: Data modeling | Verify all log/assignment tables have season_id FK before merging schema |
| Mobile log submission unusable | Phase 2: Activity logging | Test log submission flow on a physical phone before considering phase complete |
| Event assignment orphaning | Phase 1: Data modeling | Verify soft-delete (archived_at) is present on events table; no hard DELETE route exists |
| Coach account management gaps | Phase 1: Auth and roles | Complete the coach admin panel (create, reset password, deactivate, change role) before any member-facing feature |
| Resource library organization | Phase 3 or later: Resource library | Define tag taxonomy and search requirement before building the upload UI |

---

## Sources

- Domain analysis: Science Olympiad competition structure, coach-managed team context, and transparency accountability model derived from PROJECT.md requirements
- Permission model analysis: Derived from existing codebase patterns (Arduino app uses no server-side auth) and known browser-only architecture risks documented in CONCERNS.md
- Leaderboard behavioral dynamics: Well-documented in academic motivation research (Goodhart's Law applied to visible metrics)
- Season lifecycle: Standard pattern failure in sports/academic team apps that model only current state
- Data integrity patterns: Standard relational database best practices (UUID primary keys, soft delete, foreign key constraints)
- Role hierarchy security: Standard RBAC (Role-Based Access Control) principles

---
*Pitfalls research for: Science Olympiad team management app*
*Researched: 2026-03-04*
