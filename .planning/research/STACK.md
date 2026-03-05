# Stack Research

**Domain:** Team management / sports tracking web app (small team, RBAC, real-time-ish data)
**Researched:** 2026-03-04
**Confidence:** MEDIUM — training data through August 2025; external tools unavailable for version verification. Versions flagged accordingly.

---

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Next.js | 15.x (App Router) | Full-stack React framework | App Router enables server components, server actions, and built-in route-level auth patterns. Eliminates need for a separate API layer — coach admin actions and member log submissions are server actions. The standard choice for new React apps in 2025. |
| React | 19.x | UI runtime | Ships with Next.js 15. Server components reduce client JS bundle; transitions and `useOptimistic` make logs feel instant without real WebSocket complexity. |
| TypeScript | 5.x | Type safety | Non-negotiable for a multi-role app. Role types (`'coach' | 'captain' | 'member'`) encoded in TypeScript prevent entire categories of permission bugs. |
| Supabase | 2.x (JS client) | Database, Auth, Realtime | PostgreSQL + Row Level Security (RLS) is the right model for this app: the coach-sees-everything, member-sees-all-logs-but-edits-only-own pattern maps directly to RLS policies. Built-in Auth handles coach-created accounts (invite flow, no self-signup required). Realtime subscriptions cover the "real-time-ish" score/log updates without standing up a WebSocket server. The free tier handles 15-20 users indefinitely. |
| Tailwind CSS | 4.x | Utility-first styling | v4 dropped the config-file requirement (CSS-first config). Fastest path to a polished, consistent UI. Works natively with shadcn/ui. |
| shadcn/ui | latest (registry-based) | Component library | Not a package — a component registry you copy into your project. Components are yours to own and modify. Built on Radix UI primitives (accessible) + Tailwind. Produces the "beautiful, polished UI" requirement out of the box. Dashboard, data tables, stat cards, modals — all available. |

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Drizzle ORM | 0.30.x+ | Type-safe SQL query builder | Use when writing complex queries against Supabase PostgreSQL via the direct connection string (bypassing the Supabase client). Better TypeScript inference than Prisma for relational data. Use for the leaderboard aggregations and competition result queries. |
| `@supabase/ssr` | 0.5.x+ | Supabase + Next.js server-side auth | Required to read Supabase session in Next.js Server Components and middleware. Replaces the deprecated `@supabase/auth-helpers-nextjs`. Use in every authenticated route. |
| Zod | 3.x | Schema validation | Validate all form submissions server-side (log entries, score submissions, event assignments). Pairs with server actions to give type-safe, validated mutations. |
| React Hook Form | 7.x | Form state management | Handles the many forms in this app (log study time, add score, create member). Integrates with Zod via `@hookform/resolvers`. |
| Recharts | 2.x | Charts and data visualization | Leaderboard charts, event readiness progress bars, competition result trends. Pure React, works cleanly in client components. Lighter than Victory or Nivo for this scale. |
| date-fns | 3.x | Date formatting and manipulation | Format log timestamps, calculate study hours per week, display "3 days ago" on activity feeds. Tree-shakeable, no moment.js bloat. |
| Lucide React | latest | Icon set | Ships as the default icon set with shadcn/ui. Already present once shadcn is initialized; consistent with component library aesthetics. |
| nuqs | 1.x | URL search param state | Manage filter state (event filter on leaderboard, date range on logs) in the URL. Bookmarkable, shareable filtered views. |

### Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| Vercel | Deployment and hosting | The canonical deployment target for Next.js. Edge middleware for auth redirects runs with zero config. Free tier sufficient for a school team. |
| ESLint + `eslint-config-next` | Linting | Comes pre-configured with `create-next-app`. Keep the Next.js ruleset; add `eslint-plugin-drizzle` if using Drizzle directly. |
| Prettier | Code formatting | Add `prettier-plugin-tailwindcss` to auto-sort Tailwind class names — critical for shadcn component code readability. |
| Supabase CLI | Local development and migrations | Run Supabase locally with `supabase start`. Manage schema migrations with `supabase db push`. Do not skip — manual SQL on prod is how schemas drift. |
| `tsx` | TypeScript execution for scripts | Run one-off seed scripts (e.g., import official Science Olympiad event list) without a build step. |

---

## Installation

```bash
# Scaffold
npx create-next-app@latest scioly-manager --typescript --tailwind --app --src-dir

# Supabase
npm install @supabase/supabase-js @supabase/ssr

# ORM (optional but recommended for complex queries)
npm install drizzle-orm postgres
npm install -D drizzle-kit

# Validation + Forms
npm install zod react-hook-form @hookform/resolvers

# UI Components (shadcn init, then add components individually)
npx shadcn@latest init
npx shadcn@latest add button card table badge dialog form input select textarea tabs

# Charts
npm install recharts

# Utilities
npm install date-fns nuqs lucide-react

# Dev tools
npm install -D prettier prettier-plugin-tailwindcss eslint-plugin-drizzle tsx
```

---

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| Supabase | Firebase / Firestore | If your team already has Firebase expertise and can tolerate NoSQL data modeling. For a relational domain like this (events, members, assignments, scores) PostgreSQL is a better fit. |
| Supabase | PlanetScale + Clerk | If you need a more specialized auth provider with org/team primitives. PlanetScale + Clerk is excellent but adds cost (~$25/mo combined) vs Supabase free tier. Overkill for 15-20 users. |
| Drizzle ORM | Prisma | Prisma is fine and more widely documented. Choose Prisma if the team is unfamiliar with SQL — its schema syntax is friendlier. Choose Drizzle if you want better runtime performance and lighter bundle. Either works. |
| Next.js App Router | Remix | Remix has excellent data loading patterns and is a legitimate choice. Next.js wins here because shadcn/ui and Supabase's SSR helpers are both documented and tested against Next.js. Less friction. |
| shadcn/ui + Tailwind | Mantine | Mantine is a full React component library with built-in theming. Good choice if you want more pre-built components (calendars, date pickers). shadcn wins here because you own the component code and it produces a more distinctive, less "template-looking" UI. |
| Recharts | Chart.js | Chart.js works but requires refs and imperative setup in React. Recharts is declarative JSX — cleaner to maintain. |
| Vercel | Railway / Render | Use Railway or Render if you want a single platform for both app and database. Since Supabase hosts the database, Vercel is the right choice for the Next.js frontend. |

---

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| `@supabase/auth-helpers-nextjs` | Deprecated. Was replaced by `@supabase/ssr` in 2024. Most search results still reference it; the official migration guide points to `@supabase/ssr`. Using the old package will cause session bugs in Server Components. | `@supabase/ssr` |
| NextAuth v4 | Superseded by Auth.js (NextAuth v5) in 2024. v4 has known issues with Next.js App Router. If you need a standalone auth library (not using Supabase Auth), use Auth.js v5. But Supabase Auth is better for this project since the database is already there. | Supabase Auth or Auth.js v5 |
| Supabase Realtime for everything | Supabase Realtime (WebSocket subscriptions) works, but polling via `router.refresh()` on a 30s interval is simpler and sufficient for "real-time-ish" score visibility at this scale. Reserve Realtime subscriptions for the one or two screens that genuinely need live updates (e.g., a live practice scoreboard). | `router.refresh()` + SWR/React Query for most data; Supabase Realtime selectively |
| Moment.js | 68KB+ bundle weight; project is in maintenance mode. The ecosystem has moved on. | `date-fns` (tree-shakeable, ~2KB per function) |
| CSS Modules or styled-components | Work fine but create friction alongside shadcn/ui which is entirely Tailwind-based. Mixing styling systems in one project creates maintenance overhead. | Tailwind CSS exclusively |
| Separate Express/Node.js API server | Adds a second deployment target, second repo, and second set of auth middleware. Next.js Server Actions cover all the mutation surface area for this app. | Next.js Server Actions + Route Handlers |

---

## Stack Patterns by Variant

**If competition tracking needs live updates during an invitational:**
- Add a Supabase Realtime subscription on the competition results table
- Use `useEffect` + `supabase.channel()` in a client component
- Scope the subscription to the specific competition ID (not all rows) to avoid overbroadcast

**If the resource library needs file uploads (PDFs, study guides):**
- Use Supabase Storage (included in free tier, 1GB)
- Store file paths in a `resources` table linked to events
- Do NOT use Next.js API routes as a file proxy — stream directly from Supabase Storage public URLs

**If the coach needs email notifications (e.g., "Your team hasn't logged in 3 days"):**
- Use Resend (free tier: 3,000 emails/mo) with `react-email` for templates
- Trigger from a Supabase Edge Function (cron) or a Vercel cron job
- Do NOT build a full notification system in Phase 1

**If the app needs offline support later:**
- Next.js is not inherently offline-capable; this would require a significant architectural shift
- Out of scope per PROJECT.md — skip entirely

---

## Version Compatibility

| Package A | Compatible With | Notes |
|-----------|-----------------|-------|
| Next.js 15 | React 19 | Next.js 15 requires React 19. Do not pin React at 18 — some shadcn/ui components use `use()` hook from React 19. |
| Tailwind CSS 4.x | shadcn/ui latest | shadcn/ui moved to Tailwind v4 support in early 2025. Ensure you run `npx shadcn@latest init` (not older versions) to get v4-compatible component code. |
| `@supabase/ssr` 0.5.x+ | Next.js 15 | The `0.5.x` series added support for Next.js 15's async cookies API. Do not use `0.4.x` or older with Next.js 15 — it will throw on `cookies()` calls. |
| Drizzle ORM 0.30.x+ | `postgres` (node-postgres) | Use the `postgres` package (not `pg`) as the Drizzle driver — it has better TypeScript types and is the documented recommendation for Drizzle + Supabase. |
| React Hook Form 7.x | Zod 3.x + `@hookform/resolvers` 3.x | All three must be aligned. `@hookform/resolvers` 3.x is required for Zod 3.x integration. |

---

## Confidence Notes

| Area | Confidence | Reason |
|------|------------|--------|
| Next.js 15 App Router as standard | HIGH | Dominant choice since Oct 2024; App Router is mature |
| Supabase for this use case | HIGH | PostgreSQL RLS is a textbook fit for coach/captain/member RBAC |
| shadcn/ui + Tailwind v4 | MEDIUM-HIGH | Tailwind v4 shipped Feb 2025; shadcn v4 compat confirmed in training data but exact component availability not externally verified |
| `@supabase/ssr` replacing auth-helpers | HIGH | Official Supabase deprecation notice confirmed in training data |
| Specific patch versions (e.g., `0.5.x`) | LOW-MEDIUM | Training data cutoff Aug 2025; patch versions may have advanced — verify with `npm show [package] version` before locking |
| Drizzle ORM recommendation | MEDIUM | Rapidly evolving; Prisma remains equally valid; preference is evidence-based but not verified against latest benchmarks |

---

## Sources

- Training data (Anthropic Claude, cutoff August 2025) — architecture and library recommendations; MEDIUM-HIGH confidence
- Supabase official docs (supabase.com/docs) — could not verify live due to tool restrictions; recommendations based on training data knowledge of official deprecation announcements
- Next.js blog (nextjs.org/blog/next-15) — could not verify live; Next.js 15 release confirmed in training data
- shadcn/ui docs (ui.shadcn.com) — could not verify live; Tailwind v4 compatibility and registry-based install confirmed in training data

**Verification recommendation:** Before starting Phase 1, run the following to confirm current latest versions:
```bash
npm show next version
npm show @supabase/ssr version
npm show drizzle-orm version
npm show tailwindcss version
npm show shadcn version
```

---

*Stack research for: Science Olympiad team management web app*
*Researched: 2026-03-04*
