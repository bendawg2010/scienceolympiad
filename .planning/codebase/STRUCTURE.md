# Codebase Structure

**Analysis Date:** 2026-03-04

## Directory Layout

```
Arduino-learning-app/
├── index.html              # Web app entry point (PWA shell)
├── standalone.html         # Generated self-contained file (not committed)
├── manifest.json           # PWA manifest
├── sw.js                   # Service worker (offline caching)
├── build_standalone.py     # Python script: inlines CSS+JS into standalone.html
├── .gitignore
│
├── css/
│   └── style.css           # All application styles (design tokens, layout, components)
│
├── js/
│   ├── data.js             # Static content: LESSONS, LEVELS, ACHIEVEMENTS, REFERENCE, PROJECTS
│   ├── simulator.js        # ArduinoTranspiler, SimObject, ArduinoBoard classes
│   └── app.js              # Application controller: routing, UI rendering, gamification
│
├── icons/
│   ├── icon.svg            # Committed vector icon (source of truth)
│   ├── icon-192.png        # PWA icon (committed)
│   ├── icon-512.png        # PWA icon (committed)
│   └── behs-logo.png       # School logo shown in header
│
├── electron/
│   ├── main.js             # Electron BrowserWindow bootstrap
│   ├── package.json        # Electron devDependency declaration
│   ├── standalone.html     # (generated + gitignored) copy used by Electron
│   ├── package-lock.json   # (gitignored)
│   └── node_modules/       # (gitignored) Electron binary
│
└── dist/                   # (gitignored) Electron packaged builds
    └── ArduinoLearn-darwin-x64/
        └── ArduinoLearn.app/
```

## Directory Purposes

**`js/`:**
- Purpose: All application JavaScript; three files loaded in strict dependency order
- Contains: Data constants, simulator engine classes, app controller functions
- Key files: `js/data.js`, `js/simulator.js`, `js/app.js`
- Load order enforced in `index.html`: `data.js` → `simulator.js` → `app.js`

**`css/`:**
- Purpose: Single stylesheet for the entire application
- Contains: CSS custom properties (design tokens under `:root`), layout (header, sidebar, content), screen-specific styles (lesson view, playground, achievements), component styles (simulator board, serial monitor, modals, toasts)
- Key files: `css/style.css`

**`icons/`:**
- Purpose: App icons for PWA, browser tab, and iOS "Add to Home Screen"
- Contains: SVG source, PNG sizes required by `manifest.json`, school logo
- Key files: `icons/icon.svg` (source), `icons/icon-192.png`, `icons/icon-512.png`

**`electron/`:**
- Purpose: Desktop packaging wrapper; Electron loads the standalone HTML
- Contains: Minimal `main.js` entry point, `package.json` with Electron devDependency
- Key files: `electron/main.js`, `electron/package.json`
- Generated/gitignored inside this directory: `standalone.html`, `package-lock.json`, `node_modules/`

**`dist/`:**
- Purpose: Output directory for packaged Electron builds
- Generated: Yes (by `electron-packager` or similar)
- Committed: No (gitignored)

## Key File Locations

**Entry Points:**
- `index.html`: Web/PWA entry — references all CSS and JS
- `electron/main.js`: Desktop entry — creates Electron window loading `standalone.html`
- `sw.js`: Service worker entry — registered by `index.html` on load

**Configuration:**
- `manifest.json`: PWA name, icons, display mode, theme colors, shortcuts
- `electron/package.json`: Electron version, app name, `main` field pointing to `main.js`

**Core Logic:**
- `js/data.js`: All lesson content, levels, achievements (175 KB — the largest source file)
- `js/simulator.js`: Arduino-to-JS transpiler and virtual board engine (28 KB)
- `js/app.js`: Screen routing, lesson step flow, XP/achievement system (48 KB)

**Styles:**
- `css/style.css`: Complete application stylesheet (51 KB)

**Build Script:**
- `build_standalone.py`: Python 3 script that concatenates `css/style.css`, `js/data.js`, `js/simulator.js`, `js/app.js` into `standalone.html` for Electron packaging

## Naming Conventions

**Files:**
- Lowercase with no separators: `app.js`, `data.js`, `simulator.js`, `style.css`, `sw.js`
- HTML entry points: `index.html` (web), `standalone.html` (generated for Electron)
- Build scripts: `build_standalone.py` (snake_case, language-prefixed extension)

**Directories:**
- Lowercase plural: `js/`, `css/`, `icons/`, `electron/`, `dist/`

**JavaScript globals (in `js/data.js`):**
- Data constants: `SCREAMING_SNAKE_CASE` — `LESSONS`, `LEVELS`, `ACHIEVEMENTS`, `REFERENCE`, `PROJECTS`
- Application state: `STATE` (single mutable object), `DEFAULT_STATE`

**JavaScript functions (in `js/app.js`):**
- Public screen renderers: `render{ScreenName}()` — `renderHome()`, `renderLesson()`, `renderPlayground()`, `renderReference()`, `renderAchievements()`, `renderProjects()`
- Step actions: `renderStep()`, `goNextStep()`, `goPrevStep()`
- Private helpers: underscore prefix — `_nextToast()`, `_toastQueue`, `_touchX`

**CSS class names:**
- BEM-influenced but not strict — component names hyphenated: `.lesson-card`, `.sim-panel`, `.serial-monitor`, `.ach-toast-body`
- State modifiers: plain class additions — `.active`, `.completed`, `.hidden`, `.running`, `.collapsed`

## Where to Add New Code

**New Lesson:**
- Add a new object to the `LESSONS` array in `js/data.js`
- Required fields: `id` (unique string), `title`, `icon`, `difficulty` (`'beginner'|'intermediate'|'advanced'`), `xp` (number), `desc`, `steps` (array of step objects)
- Optional: `components` array (objects with `type` and `pin`) for hardware components shown in the simulator
- The sidebar auto-populates from `LESSONS` on boot — no other code changes needed

**New Step Type:**
- Define step data structure in `js/data.js` within a lesson's `steps` array
- Add rendering logic in `renderStep()` in `js/app.js` (extend the `if (step.type === ...)` blocks)
- Add step type icon to `stepTypeIcons` map in `renderStep()`

**New Screen:**
- Add a `render{ScreenName}()` function in `js/app.js` that returns HTML string or mutates `#content`
- Add a `case` in the `navigate()` function in `js/app.js`
- Add a nav item in `index.html` (sidebar + mobile tab bar if needed)
- Update `standalone.html` template in `build_standalone.py` if needed

**New Achievement:**
- Add an object to `ACHIEVEMENTS` in `js/data.js` with `id`, `icon`, `name`, `desc`, and `cond` (function receiving `STATE` returning boolean)
- `checkAchievements()` in `js/app.js` automatically evaluates all conditions — no other code needed

**New Simulator Component Type:**
- Add rendering logic to `ArduinoBoard._renderComponents()` in `js/simulator.js` for the new `comp.type`
- Add state update logic in `ArduinoBoard.setPWM()` or `setDigital()` if the component responds to pin changes
- Add the component option to `PG_COMPONENTS` in `js/app.js` to make it available in the playground hardware toolbar

**New Styles:**
- Add to `css/style.css`
- Reuse design tokens from `:root` (colors: `--blue`, `--green`, `--red`, etc.; spacing/radius: `--radius`; surfaces: `--surface1`, `--surface2`, `--surface3`)

## Special Directories

**`electron/`:**
- Purpose: Desktop shell — wraps the web app in an Electron BrowserWindow
- Generated inside: `standalone.html` (run `build_standalone.py` first, then copy to `electron/`), `node_modules/`
- Committed: Only `main.js` and `package.json`

**`dist/`:**
- Purpose: Output of Electron packaging
- Generated: Yes, by running `electron-packager` or equivalent inside `electron/`
- Committed: No

---

*Structure analysis: 2026-03-04*
