# Requirements: Bishop England Science Olympiad Team Manager

**Defined:** 2026-03-04
**Core Value:** Coaches and captains can instantly see who's putting in work, who's assigned where, and how the team is tracking — all in one place instead of spreadsheets and group chats.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Authentication & Accounts

- [ ] **AUTH-01**: Coach can create member accounts with email and password
- [ ] **AUTH-02**: Coach can reset any member's password from the admin panel
- [ ] **AUTH-03**: Coach can deactivate a member account (soft disable, not delete)
- [ ] **AUTH-04**: Coach can change a member's role (coach / captain / member)
- [x] **AUTH-05**: User session persists across browser refresh
- [x] **AUTH-06**: Role-based permissions enforced server-side (not just hidden in UI)

### Roster & Team Management

- [ ] **ROST-01**: Coach and captains can view the full team roster with roles and assigned events
- [ ] **ROST-02**: Members can view the team roster (read-only)

### Events

- [ ] **EVNT-01**: Science Olympiad 2026-2027 season events pre-seeded into the app
- [ ] **EVNT-02**: Coach can add custom events beyond the official list
- [ ] **EVNT-03**: Coach can edit or archive events
- [ ] **EVNT-04**: Coach can assign members to events (up to 3 members per event)
- [ ] **EVNT-05**: Members can view their event assignments
- [ ] **EVNT-06**: Coach and captains can view assignments by event or by member

### Activity Logging

- [ ] **LOG-01**: Member can log a study session (date, duration, event, optional notes)
- [ ] **LOG-02**: Member can log a practice session (date, duration, event, optional notes)
- [ ] **LOG-03**: Member can log a test score (date, score, event)
- [ ] **LOG-04**: All authenticated users can view all members' activity logs (full transparency)
- [ ] **LOG-05**: Users can filter/view logs by member or by event
- [ ] **LOG-06**: Coach can delete a fraudulent log entry (members cannot delete their own)

### Dashboard & Analytics

- [ ] **DASH-01**: Event readiness dashboard showing aggregate hours, sessions, and last activity date per event
- [ ] **DASH-02**: Leaderboard showing top contributors (configurable metric: hours / sessions / score improvement)
- [ ] **DASH-03**: Coach can toggle leaderboard visibility on/off for members

### Announcements

- [ ] **ANN-01**: Coach can post team announcements visible to all members
- [ ] **ANN-02**: Captains can post team announcements
- [ ] **ANN-03**: All members can view announcements (read-only)
- [ ] **ANN-04**: Coach can pin an announcement to the top

### Competition Results

- [ ] **COMP-01**: Coach can log a competition (meet name, date, location)
- [ ] **COMP-02**: Coach can log event results for a meet (event, placement, score/notes)
- [ ] **COMP-03**: All members can view competition history

### Resource Library

- [ ] **RES-01**: Coach and captains can add resources to an event (URL links and file uploads)
- [ ] **RES-02**: Resources are organized by event
- [ ] **RES-03**: All members can view and download resources for their events
- [ ] **RES-04**: All members can view resources for any event (not restricted to assigned events)

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Notifications

- **NOTF-01**: Members receive email notification when assigned to an event
- **NOTF-02**: Coach receives weekly digest of team activity
- **NOTF-03**: Members can configure notification preferences

### Advanced Analytics

- **ANLX-01**: Progress timeline chart (log volume over the season)
- **ANLX-02**: Competition history trend (placement across meets)
- **ANLX-03**: Per-member readiness trend over time

### Season Management

- **SEAS-01**: Coach can archive current season and start a new one
- **SEAS-02**: Historical data remains viewable after season rollover

## Out of Scope

| Feature | Reason |
|---------|--------|
| Self-registration / sign-up flow | Coach-managed accounts only — closed team membership |
| Google / OAuth login | Unnecessary complexity for a closed 15-20 person team in v1 |
| Mobile app | Web-first; mobile-optimized responsive design is sufficient |
| Real-time chat / messaging | Group chat is out of scope — announcements serve the communication need |
| Event schedule conflict detection | High complexity, requires per-meet schedule data |
| Automated practice test generation | Out of scope for a team management tool |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| AUTH-01 | Phase 1 | Pending |
| AUTH-02 | Phase 1 | Pending |
| AUTH-03 | Phase 1 | Pending |
| AUTH-04 | Phase 1 | Pending |
| AUTH-05 | Phase 1 | Complete |
| AUTH-06 | Phase 1 | Complete |
| ROST-01 | Phase 1 | Pending |
| ROST-02 | Phase 1 | Pending |
| EVNT-01 | Phase 2 | Pending |
| EVNT-02 | Phase 2 | Pending |
| EVNT-03 | Phase 2 | Pending |
| EVNT-04 | Phase 2 | Pending |
| EVNT-05 | Phase 2 | Pending |
| EVNT-06 | Phase 2 | Pending |
| LOG-01 | Phase 2 | Pending |
| LOG-02 | Phase 2 | Pending |
| LOG-03 | Phase 2 | Pending |
| LOG-04 | Phase 2 | Pending |
| LOG-05 | Phase 2 | Pending |
| LOG-06 | Phase 2 | Pending |
| DASH-01 | Phase 3 | Pending |
| ANN-01 | Phase 3 | Pending |
| ANN-02 | Phase 3 | Pending |
| ANN-03 | Phase 3 | Pending |
| ANN-04 | Phase 3 | Pending |
| COMP-01 | Phase 3 | Pending |
| COMP-02 | Phase 3 | Pending |
| COMP-03 | Phase 3 | Pending |
| DASH-02 | Phase 4 | Pending |
| DASH-03 | Phase 4 | Pending |
| RES-01 | Phase 4 | Pending |
| RES-02 | Phase 4 | Pending |
| RES-03 | Phase 4 | Pending |
| RES-04 | Phase 4 | Pending |

**Coverage:**
- v1 requirements: 34 total
- Mapped to phases: 34
- Unmapped: 0

---
*Requirements defined: 2026-03-04*
*Last updated: 2026-03-04 — traceability finalized during roadmap creation*
