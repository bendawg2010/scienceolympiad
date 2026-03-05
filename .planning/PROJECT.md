# Bishop England Science Olympiad Team Manager

## What This Is

A web application for the Bishop England High School Science Olympiad team that lets coaches and captains manage team members, assign them to events, and track preparation progress. Members log their own study time, practice sessions, and test scores, giving the whole team visibility into readiness leading up to competitions.

## Core Value

Coaches and captains can instantly see who's putting in work, who's assigned where, and how the team is tracking — all in one place instead of spreadsheets and group chats.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Coach can create member accounts and assign them to Science Olympiad events
- [ ] Members can log study time, practice sessions, and test scores for their assigned events
- [ ] Coach and captains have elevated permissions to manage the team
- [ ] Full transparency — all members can see each other's logs and scores
- [ ] Events pulled from official Science Olympiad list with ability to customize
- [ ] Competition / meet tracker — log results from invitationals and state qualifiers
- [ ] Team announcements — coach can post updates visible to all members
- [ ] Resource library — shared study guides, links, and notes organized by event
- [ ] Leaderboard and stats dashboard showing top contributors and event readiness
- [ ] Beautiful, polished UI

### Out of Scope

- External sign-up flow — coach creates all accounts (no self-registration)
- Google OAuth — coach-managed accounts only for v1
- Mobile app — web-first

## Context

- High school Science Olympiad team: Bishop England HS
- Three user roles: Coach (full admin), Captain (team management), Member (self-logging)
- Science Olympiad events are seasonal and semi-standardized — start from official list, allow customization
- Team members need visibility into each other's preparation to foster accountability
- Existing codebase present — see `.planning/codebase/` for current architecture

## Constraints

- **Users**: Small team (typically 15-20 members) — no need for massive scale
- **Events**: Science Olympiad 2024-2025 season event list as default
- **Auth**: Coach-created accounts; role system (coach / captain / member)

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Coach creates all accounts | Keeps team membership controlled, no strangers signing up | — Pending |
| Full score/log transparency | Fosters accountability and team culture | — Pending |
| Start from official SO event list | Reduces setup work, familiar to team | — Pending |

---
*Last updated: 2026-03-04 after initialization*
