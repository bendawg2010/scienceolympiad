---
phase: 1
slug: foundation
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-05
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest + Testing Library (install if absent) |
| **Config file** | `vitest.config.ts` — Wave 0 if not present |
| **Quick run command** | `npx vitest run src/lib/permissions.test.ts src/server/actions/members.test.ts` |
| **Full suite command** | `npx vitest run` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run src/lib/permissions.test.ts src/server/actions/members.test.ts`
- **After every plan wave:** Run `npx vitest run`
- **Before `/gsd:verify-work`:** Full suite must be green + manual browser checks complete
- **Max feedback latency:** ~10 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 1-01-permissions | 01 | 1 | AUTH-06 | unit | `npx vitest run src/lib/permissions.test.ts` | ❌ W0 | ⬜ pending |
| 1-01-createMember | 01 | 1 | AUTH-01 | unit | `npx vitest run src/server/actions/members.test.ts -t "createMember"` | ❌ W0 | ⬜ pending |
| 1-01-resetPassword | 01 | 1 | AUTH-02 | unit | `npx vitest run src/server/actions/members.test.ts -t "resetMemberPassword"` | ❌ W0 | ⬜ pending |
| 1-01-deactivate | 01 | 1 | AUTH-03 | unit | `npx vitest run src/server/actions/members.test.ts -t "deactivateMember"` | ❌ W0 | ⬜ pending |
| 1-01-changeRole | 01 | 1 | AUTH-04 | unit | `npx vitest run src/server/actions/members.test.ts -t "changeMemberRole"` | ❌ W0 | ⬜ pending |
| 1-01-forbidden | 01 | 1 | AUTH-06 | unit | `npx vitest run src/server/actions/members.test.ts -t "forbidden"` | ❌ W0 | ⬜ pending |
| 1-02-session | 02 | 2 | AUTH-05 | manual | Browser test — cookie persistence requires live Supabase | manual-only | ⬜ pending |
| 1-03-roster-coach | 03 | 3 | ROST-01 | manual | Browser test — roster page as coach/captain | manual-only | ⬜ pending |
| 1-03-roster-member | 03 | 3 | ROST-02 | manual | Browser test — roster page as member (read-only) | manual-only | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/lib/permissions.test.ts` — unit tests for `can(role, action)` matrix covering all 3 roles × all actions
- [ ] `src/server/actions/members.test.ts` — unit tests for createMember, resetPassword, deactivate, changeRole with mocked Supabase admin client
- [ ] `vitest.config.ts` — configure if not present from Next.js scaffolding
- [ ] Framework install: `npm install -D vitest @vitejs/plugin-react @testing-library/react @testing-library/user-event jsdom` — if no test framework detected

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Session persists across browser refresh | AUTH-05 | Cookie persistence requires live Supabase session | Log in, refresh browser, confirm still authenticated |
| Roster page shows all members for coach | ROST-01 | Requires live Supabase + seeded data | Log in as coach, navigate to roster, verify all members + roles visible |
| Roster page is read-only for member | ROST-02 | Requires live Supabase + seeded data | Log in as member, navigate to roster, verify no admin actions visible |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
