# Coding Conventions

**Analysis Date:** 2026-03-04

## Language & Runtime

This is a vanilla JavaScript codebase with no build step, no TypeScript, no bundler, and no module system. All JS files are loaded via `<script>` tags in `index.html`. All code runs in the browser's global scope.

## File Overview

- `js/app.js` — Main application controller (~1100 lines). All UI logic, navigation, state management, lesson flow.
- `js/simulator.js` — Arduino transpiler + visual board renderer (~690 lines). Two classes: `ArduinoTranspiler` and `ArduinoBoard`, plus `SimObject`.
- `js/data.js` — All lesson content, level definitions, achievements, reference data. Pure data, no functions except `cond` predicates.
- `css/style.css` — Single stylesheet (~1800+ lines) with CSS custom properties.
- `sw.js` — Service worker for PWA offline caching.
- `electron/main.js` — Thin Electron wrapper that loads the standalone HTML build.

## Naming Patterns

**Files:**
- Flat, lowercase, no separators: `app.js`, `simulator.js`, `data.js`, `style.css`, `sw.js`

**Functions:**
- camelCase for all functions: `addXP`, `getLevel`, `renderHome`, `checkStepChallenge`, `loadSnippet`
- Prefix `render` for functions that return or inject HTML: `renderHome()`, `renderLesson()`, `renderStep()`, `renderAchievements()`, `renderReference()`, `renderProjects()`, `renderPlayground()`
- Prefix `show` for functions that display UI elements: `showModal()`, `showAchievementToast()`, `showLevelUpToast()`, `showStepHint()`, `showExplainModal()`
- Prefix `update` for DOM-update-only functions: `updateXPBar()`, `updateMobileTabs()`, `updateSidebarChecks()`
- Prefix `check` for validation/conditional functions: `checkAchievements()`, `checkStepChallenge()`
- Prefix `_` (underscore) for private class methods: `_render()`, `_renderComponents()`, `_updatePinEl()`, `_resetAllPins()`, `_execute()`, `_addAutoButton()`, `_updateServoEl()`, `_updateRGBLed()`

**Variables:**
- camelCase for most: `currentLesson`, `currentStepIdx`, `stepChallengePassed`, `challengeAttempts`
- SCREAMING_SNAKE_CASE for module-level constants: `DEFAULT_STATE`, `CACHE_NAME`, `LOCAL_ASSETS`, `CDN_HOSTS`, `STARTER`
- SCREAMING_SNAKE_CASE for data arrays from `data.js`: `LEVELS`, `ACHIEVEMENTS`, `LESSONS`, `REFERENCE`, `PROJECTS`
- Short alignment-padded assignments are used when declaring related variables together:
  ```javascript
  let board  = null;
  let editor = null;
  let currentLesson    = null;
  let currentStepIdx   = 0;
  ```

**Classes:**
- PascalCase: `ArduinoTranspiler`, `SimObject`, `ArduinoBoard`

**CSS classes:**
- Kebab-case: `.lesson-card`, `.step-challenge-result`, `.xp-fill`, `.nav-item`, `.comp-button`
- BEM-adjacent: component prefix + element: `.ach-card`, `.ach-icon`, `.ach-name`; `.ser-info`, `.ser-error`, `.ser-line`

**IDs:**
- Kebab-case: `#sim-led-13`, `#step-next-btn`, `#xp-fill`, `#modal-bg`, `#ach-toast-name`

## Code Style

**Formatting:**
- No linting or formatting tool configured (no `.eslintrc`, `.prettierrc`, `biome.json`, or similar)
- 2-space indentation consistently
- Single quotes for string literals
- Semicolons always present
- Arrow functions used for callbacks and short expressions; named `function` declarations used for top-level functions

**Comment style:**
- Section headers use decorative box-drawing comment banners:
  ```javascript
  /* ─────────────────────────────────────────────────────────
     app.js  –  Main application controller for ArduinoLearn.
     ───────────────────────────────────────────────────────── */
  ```
- Inline section dividers use shorter banners:
  ```javascript
  // ── XP / Levels ────────────────────────────────────────────
  // ── Pin I/O ───────────────────────────────────────────
  ```
- Comments are terse and explanatory, not verbose

## Import Organization

No module imports. All globals are declared in separate script files and loaded in dependency order via `index.html`:
1. `js/data.js` (constants: `LEVELS`, `ACHIEVEMENTS`, `LESSONS`, `REFERENCE`, `PROJECTS`)
2. `js/simulator.js` (classes: `ArduinoTranspiler`, `SimObject`, `ArduinoBoard`)
3. `js/app.js` (main app, consumes all of the above)

## Global State Pattern

Module-level `let` variables serve as application state in `app.js`:

```javascript
const DEFAULT_STATE = { xp: 0, level: 1, completedLessons: [], ... };
let STATE = loadState();  // persisted to localStorage as 'arduinolearn_state'
let board  = null;
let editor = null;
let currentLesson    = null;
let currentStepIdx   = 0;
```

Mutate state directly, then call `saveState()` to persist:
```javascript
STATE.xp += amount;
saveState();
```

## Error Handling

**Pattern: silent catch with fallback**
Used for non-critical operations that must not crash the app:
```javascript
function loadState() {
  try {
    const s = localStorage.getItem('arduinolearn_state');
    return s ? { ...DEFAULT_STATE, ...JSON.parse(s) } : { ...DEFAULT_STATE };
  } catch { return { ...DEFAULT_STATE }; }
}
```

**Pattern: silent catch with empty catch variable**
Used when calling user-supplied validator functions that may throw:
```javascript
try { passed = step.validate(code, simState); } catch(_) {}
```

Achievement condition evaluation also uses silent catch:
```javascript
try {
  if (ach.cond(STATE)) { ... }
} catch(_) {}
```

**Pattern: error propagation via stored property**
`ArduinoBoard` stores errors in `this._lastError` for later retrieval:
```javascript
try {
  js = transpiler.transpile(code);
} catch (e) {
  this._lastError = `Transpile error: ${e.message}`;
  this.appendSerial(`[Transpile error] ${e.message}`, 'error');
  this._running = false;
  return;
}
```
Callers check via `board.getLastError()`.

**Pattern: sentinel error value**
`SimObject.delay()` throws `new Error('STOPPED')` to abort execution. The caller specifically ignores this sentinel:
```javascript
} catch (e) {
  if (e.message !== 'STOPPED') {
    this._lastError = `Runtime error: ${e.message}`;
  }
}
```

**Pattern: HTML-escaping user-derived content**
Error messages from the transpiler/runtime that appear in HTML are manually escaped before injection:
```javascript
const safeErr = lastError.replace(/</g, '&lt;').replace(/>/g, '&gt;');
```

## DOM Manipulation

- All HTML is generated as template literal strings and injected via `.innerHTML`
- Event handlers for dynamically generated HTML are attached either as inline `onclick="..."` attributes (common for simple calls) or via `addEventListener` after DOM injection (for quiz options)
- Functions that must be called from inline `onclick` are explicitly exposed on `window` at bootstrap time:
  ```javascript
  window.navigate           = navigate;
  window.toggleRun          = toggleRun;
  window.checkStepChallenge = checkStepChallenge;
  // etc.
  ```
- Some functions are assigned directly as window properties where they're defined (playground helpers):
  ```javascript
  window.toggleHWComponent = function(id) { ... };
  window.loadSnippet = (code) => { ... };
  ```

## Async Patterns

- Functions that interface with the simulator use `async/await`
- Top-level async: `async function navigate(...)`, `async function toggleRun()`, `async function checkStepChallenge()`
- `ArduinoBoard._execute()` is async and runs user code in an `AsyncFunction` constructor sandbox
- PWM-aware delays use `await new Promise(r => setTimeout(r, ms))`

## CSS Conventions

**CSS custom properties** defined on `:root` for all design tokens:
```css
:root {
  --bg:       #0a0f0a;
  --surface:  #111811;
  --blue:     #00A550;
  --radius:   8px;
  --font-mono: 'JetBrains Mono', 'Fira Code', monospace;
}
```
Always reference tokens via `var(--token-name)`, never hardcode colors inline in CSS.

**Mobile-first breakpoints** via `@media` queries. Key breakpoints observed at 900px (desktop sidebar) and 480px (small mobile).

## Data Object Shape

Lesson objects follow this structure:
```javascript
{
  id: 'blink',
  title: 'Blink an LED',
  icon: '💡',
  difficulty: 'beginner',  // 'beginner' | 'intermediate' | 'advanced'
  xp: 30,
  desc: 'Short description',
  components: [],  // optional: [{type:'button',pin:2}, {type:'servo',pin:9}]
  steps: [
    {
      type: 'learn',      // 'learn' | 'run' | 'modify' | 'challenge' | 'quiz'
      title: '...',
      icon: '📖',
      content: '<h2>...</h2><p>...</p>',
      code: '// starter code',
      // For challenge steps:
      hint: 'Hint text',
      validate: (code, simState) => boolean,
      explainFn: (code, simState, errorType) => htmlString,
      // For quiz steps:
      q: 'Question text',
      opts: ['A', 'B', 'C', 'D'],
      correct: 0,
      explain: 'Explanation text',
    }
  ]
}
```

---

*Convention analysis: 2026-03-04*
