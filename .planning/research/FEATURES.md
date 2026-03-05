# Feature Research

**Domain:** Academic competition team management (Science Olympiad)
**Researched:** 2026-03-04
**Confidence:** MEDIUM — No web access available; based on training knowledge of Science Olympiad program structure, comparable team management tools (TeamSnap, Slack, Google Sheets workflows), and the explicit requirements in PROJECT.md. Science Olympiad program rules and event structure are well-established and slow-changing.

---

## Science Olympiad Domain Context

Science Olympiad teams have 15 members max. Each season has ~23 events. Most events are worked by 2-3 members (triads). Teams compete at invitationals (scrimmages), invitational tournaments, regional qualifiers, state tournaments, and nationals. Coaches manage event assignments, preparation, and competition logistics. The existing workflow for most high school teams is spreadsheets + group chats — this app replaces that.

---

## Feature Landscape

### Table Stakes (Users Expect These)

Features users assume exist. Missing these = product feels incomplete.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Role-based auth (Coach / Captain / Member) | Three distinct permission levels described in PROJECT.md; without it, coach loses admin control | LOW | Session-based; coach creates all accounts (no self-registration per PROJECT.md) |
| Member roster | The atomic unit — you cannot manage a team without a member list | LOW | Name, role, contact info; 15-20 members max |
| Event list with official SO events pre-loaded | Users are Science Olympiad participants; they expect the official 23 events for the current season by default | LOW | Static seed data; 2024-2025 event list from official SO; allow add/edit/hide |
| Event assignments (who works which event) | The primary coaching decision — assigning the right members to the right events | LOW | Each event has 2-3 members; one member may work 2-3 events |
| Activity log (study time, practice sessions, test scores) | The core self-reporting loop — explicitly listed in PROJECT.md as the value prop | MEDIUM | Per-event log entries; freeform or structured; timestamps matter |
| Coach-created accounts / no self-registration | Teams are closed groups; strangers must not be able to join | LOW | Admin creates user + temp password; member changes on first login |
| Password change on first login | Security hygiene; coach-created passwords are temporary | LOW | Force reset flow or prompt |
| Full log transparency (all members see all logs) | Explicitly called out in PROJECT.md as an accountability mechanism | LOW | No per-log privacy controls needed; everything is visible |
| Competition / meet result logging | Coaches log placings, scores from invitationals and state qualifiers | MEDIUM | Per-event placing + team overall; date, meet name, type (invitational/regional/state) |
| Team announcements (coach posts, all can read) | Replaces group chat for official team communications | LOW | Simple bulletin board; no threading needed for v1 |

### Differentiators (Competitive Advantage)

Features that set the product apart. Not required, but expected to be absent from a spreadsheet.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Event readiness dashboard | Coach can instantly see which events are well-prepared vs neglected, without reading every log | MEDIUM | Aggregate activity per event — hours logged, last active date, number of log entries |
| Leaderboard / top contributors | Fosters friendly competition; makes effort visible to peers; named explicitly in PROJECT.md | MEDIUM | Ranked by hours logged, entries, or composite score; filterable by time window |
| Resource library per event | Shared study guides, links, and notes organized by event — explicitly in PROJECT.md | MEDIUM | Event-scoped uploads/links; coach or captain can post; members can view and add |
| Progress timeline | Visual history of logged activity over the season — coaches can see ramp-up before competitions | MEDIUM | Chart of log volume over time; helps identify pre-competition cramming vs steady prep |
| Competition history and trend | Track performance across meets over the season to see improvement or regression | LOW | Table/chart of placing over time per event |
| Practice session structured logging | Separate log types (study vs practice vs mock test) give richer data than a flat activity log | LOW | Log entry type field; minimal extra complexity; rich filtering downstream |
| Event pairing / conflict detector | Science Olympiad events sometimes run concurrently; flag if a member is assigned to two events in the same time slot | HIGH | Requires competition schedule data per meet — defer to v2 |

### Anti-Features (Commonly Requested, Often Problematic)

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| Self-registration / open sign-up | Easier onboarding for members | Science Olympiad teams are closed and vetted; open registration undermines coach control; PROJECT.md explicitly excludes this | Coach-created accounts with temp password |
| Google / OAuth login | Members already have Google accounts; convenient | Adds OAuth complexity; PROJECT.md explicitly defers this for v1; coach-managed auth achieves the goal for a 15-person team | Simple username/password; add OAuth later if needed |
| Real-time chat / DMs | Members want to communicate in-app | Replicates Slack/group chat without doing it as well; high complexity; maintenance burden; teams already have working group chats | Team announcements for coach broadcasts; keep chat in existing tools |
| Mobile app (iOS/Android) | Members are on phones | Native app development is a separate product; web-first responsive is sufficient for this team size; PROJECT.md excludes this | Responsive web design that works on mobile browsers |
| Automated scoring / AI practice tests | Sounds useful for preparation | Requires event-specific content; Science Olympiad events vary enormously; high maintenance; out of scope for a management tool | Resource library links to external practice materials |
| Email / push notifications | Keep members engaged | Adds infrastructure complexity (email sending, push tokens); for a 15-person team the coach can remind verbally; team announcements serve the broadcast need | In-app announcements; add email later if churn is a problem |
| Parent / public portal | Transparency for families | Science Olympiad is student/coach-facing; parent involvement is low; scope creep | Coach can export or share information directly |
| Granular permissions beyond 3 roles | Fine-grained access control | 3 roles (coach, captain, member) cover all stated needs; extra granularity adds UI/UX complexity with no validated benefit | Keep Coach / Captain / Member; revisit if needed |

---

## Feature Dependencies

```
[Role-based auth + Coach-created accounts]
    └──requires──> [Member roster]
                       └──requires──> [Event assignments]
                                          └──requires──> [Activity log]
                                                             └──enhances──> [Event readiness dashboard]
                                                             └──enhances──> [Leaderboard]

[Event list (official SO seed)]
    └──requires──> [Event assignments]
    └──requires──> [Resource library per event]

[Competition / meet logging]
    └──enhances──> [Competition history and trend]

[Activity log]
    └──requires──> [Event assignments] (log is scoped to an assigned event)
    └──enhances──> [Progress timeline]

[Team announcements]
    └──independent (no hard dependencies)
```

### Dependency Notes

- **Activity log requires event assignments:** A member can only log against events they are assigned to. Assigning members to events must come first.
- **Event readiness dashboard requires activity log:** The dashboard aggregates log data; it is meaningless without logs existing.
- **Leaderboard requires activity log:** Rankings are computed from log entries (hours, sessions, scores).
- **Resource library requires event list:** Resources are scoped to events; events must exist first.
- **Competition / meet logging is independent of activity log:** These are two separate data streams (preparation vs results).
- **Competition history requires meet logging:** Trend data can only exist after multiple meets have been logged.

---

## MVP Definition

### Launch With (v1)

Minimum viable product — what's needed to replace the spreadsheet + group chat.

- [ ] Coach-created accounts with role assignment (Coach / Captain / Member) — the app is useless without auth
- [ ] Member roster (view all team members, their role, their event assignments) — the team's source of truth
- [ ] Official Science Olympiad event list pre-loaded, with ability to add/edit/hide events — eliminates setup friction
- [ ] Event assignments (assign 2-3 members to each event) — the primary coaching management action
- [ ] Activity log (study time, practice sessions, test scores per assigned event) — the core member self-reporting loop
- [ ] Full log transparency (all members can view all logs for any event) — the accountability mechanism
- [ ] Team announcements (coach posts, all read) — replaces group chat for official updates
- [ ] Competition / meet result logging — replaces the results spreadsheet
- [ ] Event readiness dashboard / stats — the "at-a-glance" coach view that proves the app's value

### Add After Validation (v1.x)

Features to add once core workflow is validated.

- [ ] Resource library per event — add when members ask "where do I find study materials?"
- [ ] Leaderboard — add when team culture wants it; validate that transparency creates motivation not anxiety
- [ ] Progress timeline (activity chart over season) — add when coaches want trend data, not just current state
- [ ] Competition history trend — add after 2+ meets have been logged

### Future Consideration (v2+)

Features to defer until product-market fit is established.

- [ ] Event pairing / schedule conflict detector — high complexity; requires per-meet schedule data
- [ ] Google OAuth — add if password fatigue becomes a complaint
- [ ] Email notifications / digests — add if engagement drops between logins
- [ ] Export (PDF roster, CSV logs) — add if coach needs to share with school administration

---

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Auth + accounts (Coach creates, 3 roles) | HIGH | LOW | P1 |
| Member roster | HIGH | LOW | P1 |
| Event list (SO seed data) | HIGH | LOW | P1 |
| Event assignments | HIGH | LOW | P1 |
| Activity log (per-event, per-member) | HIGH | MEDIUM | P1 |
| Full log transparency | HIGH | LOW | P1 |
| Team announcements | MEDIUM | LOW | P1 |
| Competition / meet result logging | HIGH | MEDIUM | P1 |
| Event readiness dashboard | HIGH | MEDIUM | P1 |
| Resource library | MEDIUM | MEDIUM | P2 |
| Leaderboard | MEDIUM | MEDIUM | P2 |
| Progress timeline chart | MEDIUM | MEDIUM | P2 |
| Competition history trend | LOW | LOW | P2 |
| Event conflict detector | LOW | HIGH | P3 |
| Google OAuth | LOW | MEDIUM | P3 |
| Email notifications | LOW | MEDIUM | P3 |
| Export / reporting | LOW | LOW | P3 |

**Priority key:**
- P1: Must have for launch — the spreadsheet replacement
- P2: Should have — adds the "management tool" value beyond a spreadsheet
- P3: Nice to have — future consideration

---

## Competitor Feature Analysis

No direct competitors identified (no web access for research). Analysis based on analogous tools and stated project context.

| Feature | Google Sheets (current) | TeamSnap / sports team apps | This App |
|---------|------------------------|------------------------------|----------|
| Member roster | Manual spreadsheet | First-class feature | First-class; coach-created |
| Event assignments | Separate sheet or column | Roster → position mapping | Native: event → member many-to-many |
| Activity logging | Manual row entry | Practice attendance tracking | Structured per-event logs with type |
| Score tracking | Manual | Not applicable | First-class: test scores per event |
| Transparency | Shared Google Sheet | Coach-only or per-player | Full transparency as design principle |
| Announcements | Group chat (external) | Team feed | In-app bulletin board |
| Competition results | Manual | First-class | First-class meet result logging |
| Resource library | Google Drive (external) | Not applicable | In-app, event-scoped |
| Readiness dashboard | Manual calculation | Not applicable | Automated aggregate view |

**Key gaps in analogous tools:** Sports apps handle attendance + scheduling but not academic performance tracking. Spreadsheets handle data but have no role system, no accountability transparency, and require manual maintenance. This app fills the gap between "too simple" (spreadsheet) and "too general" (sports management).

---

## Sources

- Science Olympiad program structure: training knowledge (HIGH confidence — rules are publicly documented and stable)
- Feature categorization: domain reasoning from PROJECT.md requirements + comparison to analogous tools (TeamSnap, Google Sheets, Slack workflows)
- No web search was available during this research session; competitor and ecosystem claims are MEDIUM confidence

---

*Feature research for: Science Olympiad academic team management*
*Researched: 2026-03-04*
