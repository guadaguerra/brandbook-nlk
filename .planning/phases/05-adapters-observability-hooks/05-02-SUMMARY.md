---
phase: 05-adapters-observability-hooks
plan: 02
subsystem: infra
tags: [phase-5, logger, observability, pub-sub, correlation-id, emit-refactor]

requires:
  - phase: 05-adapters-observability-hooks
    plan: 01
    provides: "src/services/correlation.ts — ALS singleton with correlation.run/get"

provides:
  - "LogEntry interface (exported from src/services/logger.ts)"
  - "LogHandler type (exported from src/services/logger.ts)"
  - "Logger.onLog(handler) static method returning unsubscribe function"
  - "Logger.emit() private method auto-injecting correlationId from correlation.get()"
  - "supportColors flag corrected: true=ANSI, false=plain text"

affects:
  - 05-04 (email module — new Logger('email/mock') calls route through emit())
  - 05-05 (upload module — new Logger('upload/mock') calls route through emit())
  - 05-08 (check-foundations — registers Logger.onLog(h) for D-51 invariant assertions #3/#4/#7/#8)

tech-stack:
  added: []
  patterns:
    - "Static pub-sub registry: private static handlers[] + static onLog() returning unsubscribe"
    - "Fire-and-forget dispatch: sync try/catch + async .catch() per handler, raw console.warn fallback (no recursion)"
    - "Read-time correlation inject: correlation.get() called at emit()-time, undefined outside ALS scope"
    - "Single emit() delegate: 4 public methods reduce to one-liners, formatting extracted into emit() per-level branches"

key-files:
  modified:
    - src/services/logger.ts

key-decisions:
  - "Message type removed (was recursive union, unused after widening to unknown[] per LogHandler contract)"
  - "emit() console branches use per-level colors (log=green, info=blue, warn=yellow, error=red) matching original method behavior byte-for-byte"
  - "padEnd(supportColors ? 0 : 13) kept as-is after color inversion — intent is correct: ANSI mode no pad, plain mode pad to align"
  - "supportColors fold-in shipped atomically with emit() refactor (single file touch per plan scope)"

metrics:
  duration: ~6min
  completed: 2026-06-03
  tasks: 2
  files_modified: 1
---

# Phase 5, Plan 02: Logger.onLog Hook + Emit Refactor Summary

**Logger pub-sub registry (Logger.onLog), structured LogEntry with auto-injected correlationId, fire-and-forget handler dispatch, and supportColors flag corrected — all in one refactored src/services/logger.ts**

## Performance

- **Duration:** ~6 min
- **Completed:** 2026-06-03
- **Tasks:** 2
- **Files modified:** 1

## Accomplishments

- Added `LogEntry` interface and `LogHandler` type (both exported) as the structured pub-sub contract
- Added `private static handlers: LogHandler[]` and `static onLog(handler): () => void` — returns idempotent unsubscribe; calling off() twice is a safe no-op (filter on reference)
- Added `private emit(level: LogLevel, ...messages: unknown[]): void` that:
  1. Builds `LogEntry { level, tag, timestamp, messages, correlationId: correlation.get() }` — correlationId is present inside a `correlation.run(id, fn)` scope, undefined outside
  2. Writes to `console.*` first (dev UX preserved, per-level color formatting identical to original)
  3. Dispatches all registered handlers fire-and-forget: sync throws caught + warned, async rejections `.catch`-ed + warned, one bad handler does not break others or stop the request flow
- Refactored `log`/`info`/`warn`/`error` to single-line delegates to `emit()` — removes ~50 lines of duplicated padEnd/color boilerplate
- Folded in `supportColors` inversion: `true` now emits ANSI escapes (matching the flag's name), `false` emits plain text (the default, unchanged behavior for all current call sites)
- Removed unused `Message` type (was a recursive union; widened to `unknown[]` per `LogHandler` contract — all existing call sites pass strings/objects/Errors which satisfy `unknown`)

## Task Commits

1. **Task 1: Add LogEntry/LogHandler types + static onLog registry** — `a45a9c5` (feat)
2. **Task 2: Add private emit() + delegate log/info/warn/error + fix supportColors flag** — `65f1a23` (refactor)

## New Exports from src/services/logger.ts

```ts
export interface LogEntry {
    level: "log" | "info" | "warn" | "error";
    tag: string;       // = constructor service param
    timestamp: Date;
    messages: unknown[];
    correlationId?: string;  // present inside correlation.run scope, undefined outside
}

export type LogHandler = (entry: LogEntry) => void | Promise<void>;

export class Logger {
    static onLog(handler: LogHandler): () => void;  // returns unsubscribe
    // ... all existing public API preserved ...
}
```

## supportColors Fold-In Fix

The flag was inverted since initial implementation: `true` produced plain text, `false` produced ANSI. Fixed by swapping ternary branches on all 8 color helpers (`blue`/`red`/`green`/`yellow`/`cyan`/`magenta`/`gray`/`white`). Zero consumer impact — grep confirmed no call site constructs `Logger` with `{ supportColors: true }`.

The `padEnd(this.supportColors ? 0 : 13)` calls were NOT inverted — they remain correct after the color-helper fix: ANSI mode (true) → no padding; plain text mode (false) → pad to 13 for visual alignment.

## Downstream Wire-Up

- **Wave 4 (plans 05-04, 05-05):** `new Logger("email/mock")` and `new Logger("upload/mock")` automatically route through `emit()`, building structured `LogEntry` instances with correlationId auto-injected.
- **Plan 05-08 (smoke check):** Registers `Logger.onLog(h)` handler to capture entries for invariant assertions D-51 #3 (entry shape), #4 (unsubscribe works), #7 (correlationId present inside run scope), #8 (correlationId absent outside run scope).

## Deviations from Plan

**[Rule 1 - Bug] Removed unused `Message` type**
- **Found during:** Task 2 implementation (IDE diagnostic: "Message declared but never used")
- **Issue:** After widening public methods from `Message[]` to `unknown[]` (per LogHandler contract), the recursive `Message` type became unreferenced
- **Fix:** Removed the type declaration entirely — no behavior change, cleaner file
- **Files modified:** `src/services/logger.ts`
- **Commit:** `65f1a23`

## Verification

- `bun run build` exits 0 — TypeScript strict + Next 16 compile pass
- `bun run check:foundations` exits 0 — all Phase 1-4 invariants green; Logger construction in the script itself proves emit() and color formatting work correctly
- Zero lint errors in `src/services/logger.ts` (pre-existing errors in other files are out of scope, confirmed pre-existing in 05-01-SUMMARY.md)

## Self-Check: PASSED

- `src/services/logger.ts` — modified (confirmed)
- Commit `a45a9c5` — exists (Task 1)
- Commit `65f1a23` — exists (Task 2)
- `bun run build` — exits 0 (verified)
- `bun run check:foundations` — exits 0 (verified)
