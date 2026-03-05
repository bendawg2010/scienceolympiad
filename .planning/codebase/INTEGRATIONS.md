# External Integrations

**Analysis Date:** 2026-03-04

## APIs & External Services

**CDN - JavaScript & CSS Libraries:**
- Cloudflare CDN (cdnjs.cloudflare.com) — delivers CodeMirror runtime
  - `https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.16/codemirror.min.js`
  - `https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.16/mode/clike/clike.min.js`
  - `https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.16/codemirror.min.css`
  - `https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.16/theme/dracula.min.css`
  - Auth: None (public CDN)

**CDN - Fonts:**
- Google Fonts (fonts.googleapis.com, fonts.gstatic.com) — Inter and JetBrains Mono typefaces
  - `https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap`
  - Auth: None (public CDN)

Both CDN hosts are explicitly listed in `Arduino-learning-app/sw.js` under `CDN_HOSTS` for Service Worker caching, so the app functions fully offline after first load.

## Data Storage

**Databases:**
- None — no external database

**Client-side Persistence:**
- Browser `localStorage` — stores all user progress
  - Key: `arduinolearn_state`
  - Schema: `{ xp, level, completedLessons[], quizScores{}, achievements[], challengesPassed, firstTryPasses, serialUsed, pwmUsed, savedCodes{} }`
  - Managed in `Arduino-learning-app/js/app.js` via `loadState()` / `saveState()`

**File Storage:**
- Local filesystem only — all lesson content and application assets are bundled as static files

**Caching:**
- Browser Cache API via Service Worker — `Arduino-learning-app/sw.js`
  - Cache name: `arduinolearn-v2`
  - Strategy: cache-first for local assets, network-first with cache fallback for CDN assets

## Authentication & Identity

**Auth Provider:**
- None — no user authentication system exists
- User identity is entirely anonymous; progress is device-local via localStorage

## Monitoring & Observability

**Error Tracking:**
- None — no external error tracking (Sentry, Datadog, etc.)

**Logs:**
- Console output only — errors silently swallowed in some places (e.g., `loadState()` catch block returns default state without logging)

## CI/CD & Deployment

**Hosting:**
- Static file hosting — any web server or CDN can serve the app; no build step required for the web version
- Electron desktop: requires `npm install` in `Arduino-learning-app/electron/` and an Electron packaging step (no packaging scripts detected in the repository)

**CI Pipeline:**
- None detected — no `.github/`, `.gitlab-ci.yml`, `Jenkinsfile`, or similar CI configuration found

## Environment Configuration

**Required env vars:**
- None — the application has no environment variables and no server-side runtime

**Secrets location:**
- Not applicable — no secrets required

## Webhooks & Callbacks

**Incoming:**
- None

**Outgoing:**
- None — the application makes no outbound HTTP requests at runtime; all external resources (CDN, fonts) are passive asset loads, not API calls

---

*Integration audit: 2026-03-04*
