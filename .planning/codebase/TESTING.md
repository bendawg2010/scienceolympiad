# Testing Patterns

**Analysis Date:** 2026-03-04

## Test Framework

**Runner:** None. No automated test framework is configured.

No test files exist anywhere in the project. There is no jest.config, vitest.config, mocha, jasmine, playwright, or any other test runner. There is no test script in any package.json.

The only package.json present is `electron/package.json`, which contains only `electron` as a devDependency:

```json
{
  "devDependencies": {
    "electron": "^40.6.1"
  }
}
```

**Run Commands:** Not applicable. No test commands exist.

## Validation Logic Embedded in Lesson Data

While no automated tests exist, the codebase contains inline validation logic embedded in lesson data objects (`js/data.js`). Each `challenge`-type step carries a `validate` function:

```javascript
// Pattern used in js/data.js lesson step definitions:
{
  type: 'challenge',
  validate: (code, simState) => {
    // simState = { pins: {...}, serialLines: [...], serialUsed: bool, pwmUsed: bool }
    return simState.pins[13]?.digital === 1;
  }
}
```

`validate` receives:
- `code` — raw string of the user's Arduino sketch
- `simState` — snapshot from `ArduinoBoard.getState()`:
  ```javascript
  {
    pins:        { [pinNumber]: { mode, digital, pwm } },
    serialLines: ['line1', 'line2'],
    serialUsed:  boolean,
    pwmUsed:     boolean,
  }
  ```

These validator functions execute inside a try/catch with silent failure:

```javascript
// js/app.js line ~521
try { passed = step.validate(code, simState); } catch(_) {}
```

## Simulation-Based In-App Verification

`ArduinoBoard` in `js/simulator.js` provides a `runForCheck(code)` method for programmatic challenge verification (distinct from the interactive `run(code)` path):

```javascript
// js/simulator.js
async runForCheck(code) {
  const prevSerial = document.getElementById('sim-serial')?.innerHTML;
  await this._execute(code, true);  // fastMode=true: 60 loops, 1ms delays
  const out = document.getElementById('sim-serial');
  if (out && prevSerial) out.innerHTML = prevSerial;  // restore serial display
}
```

This runs the transpiled code in fast mode (60 iterations, 1ms delays) without visually modifying the serial monitor output. It is used by `checkStepChallenge()` in `js/app.js` to validate user code automatically before calling `step.validate()`.

## Error Categorization in the Simulator

The simulator distinguishes three error categories, all stored in `ArduinoBoard._lastError` (string):

| Category | Trigger | Format |
|---|---|---|
| Transpile error | ArduinoTranspiler throws during regex transforms | `"Transpile error: <message>"` |
| Syntax error | `new AsyncFunction(...)` constructor fails | `"Syntax error: <message>"` |
| Runtime error | Awaited user code throws (non-'STOPPED') | `"Runtime error: <message>"` |

The 'STOPPED' sentinel is thrown by `SimObject.delay()` to abort execution when the board is stopped mid-run. It is explicitly ignored by the caller:

```javascript
// js/simulator.js
} catch (e) {
  if (e.message !== 'STOPPED') {
    this._lastError = `Runtime error: ${e.message}`;
  }
}
```

## How to Add Automated Tests

Since all logic is in global-scope vanilla JS with no module system, testing requires one of these approaches:

**Option A: Browser-based tests**
Use a runner that loads scripts in order (data.js, simulator.js, app.js) via script tags. Suitable: Jasmine browser mode, QUnit.

**Option B: Convert to ES modules**
Refactor the three JS files to use export/import. Then use Vitest or Jest with jsdom. This is the recommended path for comprehensive unit testing.

**Priority pure-function candidates** (no DOM dependency):

- `ArduinoTranspiler.transpile(code)` in `js/simulator.js` — string-in, string-out. Ideal for snapshot tests.
- `SimObject.map(val, fL, fH, tL, tH)` in `js/simulator.js` — pure math.
- `SimObject.constrain(val, lo, hi)` in `js/simulator.js` — pure math.
- `getLevel()` and `getNextLevel()` in `js/app.js` — pure state-to-level mapping.
- Achievement `cond` predicates in `js/data.js` — all pure `state => boolean`.
- Lesson `validate` functions in `js/data.js` — pure `(code, simState) => boolean`.

**Priority integration candidates** (require DOM/jsdom):

- `ArduinoBoard._execute()` in `js/simulator.js` — full transpile and run cycle.
- `checkStepChallenge()` in `js/app.js` — exercises the validate/pass/fail flow end-to-end.
- `loadState()` and `saveState()` in `js/app.js` — require localStorage mock.

## Test Coverage Gaps

All gaps are critical because zero automated tests exist.

**`ArduinoTranspiler` regex transforms** — `js/simulator.js`
- Risk: Regex substitutions can silently mangle user code in edge cases (e.g., variable names containing keyword substrings).

**Challenge `validate` functions** — `js/data.js`
- Risk: A wrong predicate lets users pass challenges with incorrect code, undermining the learning objective.

**`loadState` and `DEFAULT_STATE` merge** — `js/app.js`
- Risk: Adding new fields to `DEFAULT_STATE` without handling existing persisted states can cause missing-key bugs that corrupt progress.

**XP/level threshold logic** — `js/app.js` and `js/data.js`
- Risk: Off-by-one errors in the `LEVELS` array cause the wrong level title or XP bar state to display.

**`SimObject` STOPPED sentinel** — `js/simulator.js`
- Risk: If `sim.running` is not correctly set, the STOPPED throw never fires and the execution loop hangs.

**Service Worker cache versioning** — `sw.js`
- Risk: Forgetting to bump `CACHE_NAME` ('arduinolearn-v2') after a JS deploy causes users to receive stale cached code.

---

*Testing analysis: 2026-03-04*
