# Technology Stack

**Analysis Date:** 2026-03-04

## Languages

**Primary:**
- JavaScript (ES2020+) - All frontend application logic: `Arduino-learning-app/js/app.js`, `Arduino-learning-app/js/simulator.js`, `Arduino-learning-app/js/data.js`
- HTML5 - Application shell and UI structure: `Arduino-learning-app/index.html`, `Arduino-learning-app/standalone.html`
- CSS3 - Styling: `Arduino-learning-app/css/style.css`

**Secondary:**
- Python 3 - Build tooling only: `Arduino-learning-app/build_standalone.py`
- Node.js (CommonJS) - Electron main process: `Arduino-learning-app/electron/main.js`

## Runtime

**Environment:**
- Browser (modern evergreen) — primary delivery target
- Node.js v24.14.0 — Electron desktop wrapper runtime
- Service Worker — offline support via `Arduino-learning-app/sw.js`

**Package Manager:**
- npm 11.9.0
- Lockfile: present at `Arduino-learning-app/electron/package-lock.json` (lockfileVersion 3)

## Frameworks

**Core:**
- None — vanilla JavaScript SPA, no frontend framework (React, Vue, etc.)

**Editor:**
- CodeMirror 5.65.16 — in-browser code editor with C-like syntax highlighting (Arduino/C++)
  - Loaded from CDN: `https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.16/`
  - Dracula theme applied

**Desktop Wrapper:**
- Electron ^40.6.1 — packages the PWA as a native desktop app
  - Config: `Arduino-learning-app/electron/package.json`
  - Main process: `Arduino-learning-app/electron/main.js`

**Build/Dev:**
- Python 3 build script (`Arduino-learning-app/build_standalone.py`) — concatenates all JS/CSS into a single `standalone.html` for Electron and offline use
- No bundler (webpack, vite, rollup) — files are loaded directly via `<script>` tags

## Key Dependencies

**Critical:**
- `electron` ^40.6.1 (devDependency) — desktop distribution target; only dependency in `Arduino-learning-app/electron/package.json`
- CodeMirror 5.65.16 (CDN, no npm install) — code editing UI, required for the lesson and playground screens
- Google Fonts (CDN) — Inter and JetBrains Mono typefaces

**Infrastructure:**
- Service Worker (`Arduino-learning-app/sw.js`) — offline-first caching strategy; caches local assets on install, CDN assets on first use

## Configuration

**Environment:**
- No environment variables or `.env` files detected
- No server-side configuration; entirely client-side application
- Application state stored in `localStorage` under the key `arduinolearn_state`

**Build:**
- `Arduino-learning-app/build_standalone.py` — run with `python3 build_standalone.py` to produce `Arduino-learning-app/standalone.html`
- `Arduino-learning-app/manifest.json` — PWA web app manifest (display: standalone, theme: #1f6feb)

## Platform Requirements

**Development:**
- Python 3 (any modern version) for running build script
- Node.js + npm for Electron packaging (`cd Arduino-learning-app/electron && npm install`)
- No other toolchain required; open `index.html` directly in a browser for development

**Production:**
- Web: Static file hosting — no server required; all assets are static
- Desktop: Electron-packaged binary (loads `Arduino-learning-app/electron/standalone.html`)
- PWA: Any modern browser that supports Service Workers and the Web App Manifest spec

---

*Stack analysis: 2026-03-04*
