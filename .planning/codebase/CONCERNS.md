# Codebase Concerns

**Analysis Date:** 2026-03-04

## Tech Debt

**Regex-based Arduino-to-JS transpiler is fragile:**
- Issue: `ArduinoTranspiler.transpile()` performs sequential regex substitutions with no AST or parse tree. Order matters — incorrect ordering causes chained substitutions to corrupt code. Already requires special-case handling (e.g., `println` must precede `print` substitution at line 59 in `js/simulator.js`).
- Files: `js/simulator.js` lines 9–118
- Impact: Legal Arduino code patterns can produce incorrect or broken JS. Examples: variables named `min`, `max`, `abs`, `sqrt`, `random`, `map`, `round`, `floor`, `ceil`, `sin`, `cos`, `tan` will be silently replaced with `Math.*` or `sim.*` calls. String literals containing Arduino keywords will be corrupted (e.g., `"INPUT"`, `"OUTPUT"` inside strings).
- Fix approach: Introduce a tokenizer that skips string literals and comments before applying substitutions, or switch to a proper C++ subset parser.

**Challenge validation uses regex pattern-matching on source text instead of runtime behavior:**
- Issue: Most `validate` functions in `js/data.js` (30 instances) check if certain string patterns appear in source code (e.g., `code.match(/digitalWrite\s*\(\s*13\s*,\s*HIGH\s*\)/g)`). Students can pass challenges by writing syntactically matching but semantically wrong code.
- Files: `js/data.js` lines 352, 515, 719, 835, 1017, 1174, 1364, 1563, 1670, 1861 (and others)
- Impact: Undermines learning integrity. A student could type the expected token pattern without understanding it.
- Fix approach: Rely on `sim` state inspection (pin states, serial output) rather than source text matching, as already done in some later lessons (e.g., lines 927, 2028, 2161).

**`data.js` is a monolithic 4,669-line flat file:**
- Issue: All lessons, levels, achievements, reference content, and projects live in a single unstructured file with no module boundaries.
- Files: `js/data.js`
- Impact: Difficult to maintain, diff, or review individual lesson changes. Adding or editing a lesson requires navigating thousands of lines of unrelated data.
- Fix approach: Split into per-lesson files (e.g., `js/lessons/blink.js`) and a loader/index, or use JSON data files for content.

**`standalone.html` is a 306 KB generated artifact committed to the repo (then `.gitignored`):**
- Issue: `build_standalone.py` produces `standalone.html` at root and `electron/standalone.html`. The root one was committed and is 306,799 bytes. `.gitignore` now excludes the electron copy, but not the root copy.
- Files: `standalone.html`, `build_standalone.py`, `.gitignore`
- Impact: Repo contains a large generated file that can diverge silently from source files if `build_standalone.py` is not run. The Electron app uses `electron/standalone.html` (copied during build) while the web app uses the source files directly.
- Fix approach: Add `standalone.html` to `.gitignore`; document the build step.

**Global variable state — all application state is module-level variables:**
- Issue: `STATE`, `board`, `editor`, `currentLesson`, `currentStepIdx`, `stepChallengePassed`, `stepQuizAnswered`, `challengeAttempts`, `pgActiveComponents` are all file-scope `let` variables in `js/app.js`. `window._board` is set by `ArduinoBoard._render()` in `js/simulator.js` line 299.
- Files: `js/app.js` lines 14–21, `js/simulator.js` line 299
- Impact: Any function can mutate any state at any time. `window._board` creates a global side-effect on every board instantiation, including during `runForCheck()` background checks.
- Fix approach: Encapsulate state in a class or closure; pass board reference explicitly instead of using `window._board`.

## Known Bugs

**RGB LED component broken in Playground:**
- Symptoms: When "RGB LED" is added via `toggleHWComponent('rgb')`, `rebuildPlaygroundBoard()` pushes three `{type:'led', pin}` objects instead of a single `{type:'rgb', pins:{r,g,b}}` object. `ArduinoBoard._renderComponents()` checks `comp.type === 'rgb'` and sets `this._rgbPins`, which never runs.
- Files: `js/app.js` lines 863–879, `js/simulator.js` lines 346–362
- Trigger: Click "RGB LED" chip in the Playground hardware toolbar.
- Workaround: None. RGB LED rendering and `_rgbPins` mapping silently fail.

**Delay capped at 1,500 ms breaks programs that use longer delays:**
- Symptoms: Any `delay()` call over 1,500 ms is silently truncated to 1,500 ms. Programs depending on longer pauses (e.g., `delay(5000)` for a 5-second timeout) run faster than expected.
- Files: `js/simulator.js` line 179
- Trigger: Write any sketch with `delay(2000)` or longer.
- Workaround: Not communicated to the user; no warning is shown in the Serial Monitor.

**`stoppage` race condition during challenge validation:**
- Symptoms: `checkStepChallenge()` calls `board.runForCheck()` which runs in `fastMode`. If the user clicks "Check My Code" rapidly, the preceding check may not have fully resolved before the next one starts, because `board.stop()` has a hard 150 ms timeout (`js/simulator.js` line 638). A second `_execute()` call while `_running` is still `true` triggers `await this.stop()` inside `_execute`, adding up to 150 ms delay silently.
- Files: `js/simulator.js` lines 557–559, 635–640, `js/app.js` lines 487–545
- Trigger: Click "Check My Code" twice in rapid succession.
- Workaround: The button is disabled while checking, partially mitigating this.

## Security Considerations

**Arbitrary code execution via `AsyncFunction` constructor:**
- Risk: User-written Arduino code is transpiled to JavaScript and executed using `new AF('sim', body)` where `AF` is the `AsyncFunction` constructor — equivalent to `eval`. The `sim` parameter is the only sandbox. The transpiled code runs in the page's JavaScript context with full access to DOM APIs, `fetch`, `localStorage`, `window`, etc. A student could write Arduino-like code that exfiltrates `localStorage` content or modifies the page.
- Files: `js/simulator.js` lines 592–595, 579–590
- Current mitigation: None beyond what the browser's same-origin policy provides. The Electron app (`electron/main.js`) sets `nodeIntegration: false` and `contextIsolation: true`, which limits Node.js access but does not restrict DOM/browser API access.
- Recommendations: Run simulation in a sandboxed `<iframe>` with a restrictive CSP, or use a Web Worker with a structured-clone communication channel. For the current educational use-case (single-user local app), risk is self-inflicted only.

**`innerHTML` set from lesson data strings without sanitization:**
- Risk: Lesson `content`, `step.hint`, `step.q`, and `step.opts` strings from `data.js` are injected via `.innerHTML` (e.g., `js/app.js` lines 404, 626, 927, 992–993). If lesson data is ever loaded from an external source or user input, this is an XSS vector.
- Files: `js/app.js` lines 177, 181, 183, 185, 300, 439, 512, 541, 992, 993
- Current mitigation: All content is currently hardcoded in `data.js`; there is no external data fetch. Error messages from `board.getLastError()` are partially escaped (line 511: `replace(/</g, '&lt;').replace(/>/g, '&gt;')`) but not fully sanitized before going into `innerHTML`.
- Recommendations: Use `textContent` for user-sourced or dynamic strings. If HTML is needed, sanitize with DOMPurify.

**`savedCodes` in `localStorage` stores raw user code indefinitely:**
- Risk: User code is saved to `localStorage.arduinolearn_state.savedCodes` on every lesson completion with no size cap. Across 31 lessons, each with multi-line sketches, this could approach the 5 MB localStorage limit on some browsers.
- Files: `js/app.js` lines 675–680
- Current mitigation: None.
- Recommendations: Cap `savedCodes` to last N lessons, or truncate code above a character limit.

## Performance Bottlenecks

**`checkAchievements()` called on every XP gain and quiz answer:**
- Problem: `checkAchievements()` iterates all 12 `ACHIEVEMENTS` and evaluates each `cond(STATE)` function. It is called from `addXP()`, `handleStepQuiz()`, `checkStepChallenge()`, and the DOMContentLoaded bootstrap. Some cond functions call `Object.values(s.quizScores)` and `.some()`.
- Files: `js/app.js` lines 88–99, 34–43
- Cause: No memoization or early-exit once all achievements are earned.
- Improvement path: Skip evaluation for already-earned achievements (already done), but also short-circuit entirely when `STATE.achievements.length === ACHIEVEMENTS.length`.

**`_resetAllPins()` does direct DOM queries for every pin on every run:**
- Problem: On each simulation run, `_resetAllPins()` queries DOM elements for pins 2–12 individually via `getElementById` in a loop.
- Files: `js/simulator.js` lines 654–681
- Cause: Pin elements are not cached after initial render.
- Improvement path: Cache element references in `_render()` and reuse them.

## Fragile Areas

**`ArduinoTranspiler` keyword replacement corrupts variable names that match Arduino keywords:**
- Files: `js/simulator.js` lines 44–97
- Why fragile: `\bHIGH\b`, `\bLOW\b`, `\bOUTPUT\b`, `\bINPUT\b`, etc. are replaced globally, including inside string literals and comments. A sketch containing `Serial.println("LOW voltage detected")` will become `Serial.println("0 voltage detected")`.
- Safe modification: Any addition of new keyword replacements must account for string literals. Test with edge-case sketches before adding substitution rules.
- Test coverage: No automated tests exist for the transpiler.

**`_addAutoButton()` diverges from `_renderComponents()` button markup:**
- Files: `js/simulator.js` lines 437–462 vs. 312–323
- Why fragile: Buttons added via `_addAutoButton` (dynamically when `pinMode(n, INPUT_PULLUP)` is called in user code) use different DOM structure than buttons added at board creation. `setButtonPress()` targets `.comp-button[data-pin]` and works for both, but any future styling or behavior added to one code path must be duplicated in the other.
- Safe modification: Extract shared button HTML into a helper function.

**`board` and `editor` are reassigned on every navigation:**
- Files: `js/app.js` lines 371, 820, 878
- Why fragile: `board` (global) is replaced without checking whether the old board is still running async operations. The `stop()` call in `navigate()` (line 168) and `rebuildPlaygroundBoard()` (line 864) provides partial protection, but not in `renderLesson()` (line 371) which directly assigns `new ArduinoBoard(...)`.
- Safe modification: Always `await board.stop()` before replacing the `board` reference.

## Scaling Limits

**`data.js` lesson data:**
- Current capacity: 31 lessons, ~4,669 lines, 175 KB unminified.
- Limit: Browser parse time increases linearly. Already the largest file in the project. Loading is synchronous and blocks page render.
- Scaling path: Lazy-load lesson data on demand using dynamic `import()` or `fetch()` against split JSON files.

**`localStorage` state:**
- Current capacity: All progress stored in a single `arduinolearn_state` key.
- Limit: Default browser localStorage limit is typically 5–10 MB. Saving full editor code for 31 lessons could accumulate ~100–300 KB depending on sketch length.
- Scaling path: Add a max character budget to `savedCodes`, or store codes in IndexedDB.

## Dependencies at Risk

**CodeMirror 5 loaded from CDN (`cdnjs.cloudflare.com`):**
- Risk: CodeMirror 5 is in long-term maintenance mode; version 6 is current. The CDN URL is hardcoded in `index.html` lines 26–27 and in `build_standalone.py` lines 16–17.
- Impact: If the CDN is unavailable and the service worker cache is cold (first load), the editor will fall back to a plain `<textarea>` (`js/app.js` lines 359–369). This fallback lacks syntax highlighting but is functional.
- Migration plan: Bundle CodeMirror 6 locally or vendor CodeMirror 5 in the repo to eliminate CDN dependency.

**Google Fonts loaded from CDN:**
- Risk: `fonts.googleapis.com` and `fonts.gstatic.com` are external dependencies loaded in `index.html` line 25. The service worker caches them after first use (`sw.js` lines 20–24) but not on install.
- Impact: First load without network shows system fonts.
- Migration plan: Self-host Inter and JetBrains Mono fonts.

## Missing Critical Features

**No deep-link / URL routing support:**
- Problem: `manifest.json` shortcuts reference `?screen=lesson&id=intro` and `?screen=playground` but `js/app.js` never reads `window.location.search`. Navigating directly to these URLs lands on the home screen.
- Blocks: PWA shortcuts are broken. Sharing a direct link to a lesson is impossible.

**No keyboard navigation for quiz options:**
- Problem: Quiz answer options in `renderStep()` use click-only `addEventListener('click')`. There is no `keydown` handler or `tabindex` attribute.
- Files: `js/app.js` lines 457–461
- Blocks: Keyboard-only and screen-reader users cannot answer quizzes.

**`Serial.read()` / `Serial.available()` are stubs:**
- Problem: `SimObject.serialRead()` always returns `-1` and `serialAvailable()` always returns `0`. Any Arduino sketch that reads from Serial (e.g., interactive command parsing) will behave incorrectly in the simulator.
- Files: `js/simulator.js` lines 205–206
- Blocks: Teaching Serial input patterns is not possible with the current simulator.

## Test Coverage Gaps

**No automated tests of any kind:**
- What's not tested: The entire application — transpiler logic, challenge validation, board state, XP/level calculations, achievement conditions, navigation, and UI rendering.
- Files: All of `js/`
- Risk: Regressions in transpiler substitution rules, validate functions, or state mutations are undetectable without running the app manually.
- Priority: High. The transpiler (`js/simulator.js`) and validate functions (`js/data.js`) are the most logic-dense and are the most likely to break silently.

**Missing PWA icon assets (`icon-192.png`, `icon-512.png`):**
- What's not tested: `manifest.json` references `icons/icon-192.png` and `icons/icon-512.png` but only `icons/icon.svg` exists on disk.
- Files: `manifest.json` lines 13–22, `icons/` directory
- Risk: PWA installation on Android and some desktop browsers will fail or show a blank icon. iOS uses the `apple-touch-icon` which also points to `icons/icon.svg` — this may render incorrectly depending on the device.
- Priority: Medium.

---

*Concerns audit: 2026-03-04*
