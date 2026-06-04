---
phase: 05-adapters-observability-hooks
plan: 03
subsystem: infra
tags: [phase-5, exception, observability, pub-sub, correlation-id]

requires:
  - phase: 05-adapters-observability-hooks
    plan: 01
    provides: "src/services/correlation.ts with correlation.run/get + 6 new ExceptionCodes"

provides:
  - "Exception.onReport(handler) static — pub-sub registry for observability transport wiring"
  - "Exception.dispatchReport(exception, context) static — called by safe.ts (plan 05-04) from catch path BEFORE masking"
  - "ExceptionReportContext interface + ExceptionReportHandler type — exported from src/services/exception.ts"
  - "Constructor auto-injects details.correlationId from correlation.get() when ALS scope is active"
  - "Round-trip safety: Exception.from(primitive) preserves existing details.correlationId (Wave-0 invariant C)"

affects:
  - 05-04 (safe.ts — calls Exception.dispatchReport before masking, Wave 3)
  - 05-08 (check-foundations smoke — registers Exception.onReport handler; asserts Wave-0 A/B/C invariants)

tech-stack:
  added: []
  patterns:
    - "Static pub-sub registry with per-handler try/catch + async-rejection .catch (mirror of Logger.onLog pattern)"
    - "Constructor correlation injection: inboundId ?? activeId — inbound wins (round-trip safety)"
    - "Class field declaration for details when removing public from constructor param"

key-files:
  created: []
  modified:
    - src/services/exception.ts

decisions:
  - "dispatchReport is a static method called only from safe.ts catch path (CONTEXT D-27) — constructor must NOT call it to avoid firing on every Exception built by validate()"
  - "details becomes a class field (not public constructor param) to allow conditional assignment in constructor body"
  - "console.warn fallback in dispatchReport loop (never new Logger(...)) to avoid anti-recursion"
  - "Turbopack intermittent build error in session-provider.tsx confirmed pre-existing via git stash test; TypeScript tsc --noEmit passes cleanly"

metrics:
  duration: ~6min
  completed: 2026-06-03
  tasks: 2
  files_modified: 1
---

# Phase 5, Plan 03: Exception.onReport Hook + Correlation Constructor Injection Summary

**Exception pub-sub registry (onReport/dispatchReport statics) + constructor auto-inject of correlation-id into details with round-trip safety**

## Performance

- **Duration:** ~6 min
- **Completed:** 2026-06-03
- **Tasks:** 2
- **Files modified:** 1

## Accomplishments

### Task 1: ExceptionReportContext/Handler types + static onReport/dispatchReport

Added to `src/services/exception.ts`:

- `import { correlation } from "./correlation"` at top of file
- `ExceptionReportContext` interface: `{ correlationId?: string; source: "safe-catch"; capturedAt: Date }`
- `ExceptionReportHandler` type: `(exception: ExceptionPrimitive, context: ExceptionReportContext) => void | Promise<void>`
- `private static reportHandlers: ExceptionReportHandler[]` array on the class
- `static onReport(handler)` — pushes handler, returns idempotent unsubscribe function
- `static dispatchReport(exception, context)` — iterates handlers with per-handler `try/catch`; async rejections caught via `.catch(console.warn)`; raw `console.warn` fallback (never `new Logger(...)` to avoid anti-recursion)

`dispatchReport` is intentionally a static method only callable from `safe.ts` catch path (CONTEXT D-27). The constructor must NOT call it — doing so would fire on every `Exception` built by `validate()`, including ones that are tupled without throwing.

### Task 2: Constructor correlation injection with round-trip safety

Modified constructor body (signature unchanged, `details` removed from `public` — declared as class field instead):

```ts
const inboundId = typeof details?.correlationId === "string" ? details.correlationId : undefined;
const activeId = correlation.get();
const finalId = inboundId ?? activeId;
this.details = finalId !== undefined ? { ...details, correlationId: finalId } : details;
```

**Wave-0 invariants satisfied:**

| Invariant | Scenario | Result |
|-----------|----------|--------|
| A | `correlation.run("abc", () => new Exception("X", 400))` | `exc.details === { correlationId: "abc" }` |
| B | `new Exception("X", 400)` outside any scope | `exc.details === undefined` (key absent, not `undefined` value) |
| C | `Exception.from({ code: "X", status: 400, details: { correlationId: "EXISTING" } })` inside scope "abc" | `exc.details.correlationId === "EXISTING"` (inbound wins) |

`static from`, `static isException`, `toJSON`, `toString` — all unchanged.

## Task Commits

1. **Task 1: ExceptionReportContext/Handler types + static onReport/dispatchReport** — `f3706a6`
2. **Task 2: Exception constructor auto-injects correlation-id with round-trip safety** — `6950336`

## Files Modified

- `src/services/exception.ts` — correlation import + ExceptionReportContext/Handler types + static onReport/dispatchReport + constructor correlation injection (40 insertions Task 1, 12 insertions Task 2)

## New Exported Surface

```ts
// From src/services/exception.ts

export interface ExceptionReportContext {
    correlationId?: string;
    source: "safe-catch";
    capturedAt: Date;
}

export type ExceptionReportHandler = (
    exception: ExceptionPrimitive,
    context: ExceptionReportContext,
) => void | Promise<void>;

export class Exception extends Error {
    static onReport(handler: ExceptionReportHandler): () => void;
    static dispatchReport(exception: ExceptionPrimitive, context: ExceptionReportContext): void;
    // constructor now auto-injects details.correlationId from correlation.get()
    // existing API: static from, static isException, toJSON, toString — unchanged
}
```

## Downstream Wire-Up

- **Plan 05-04 (safe.ts Wave 3):** calls `Exception.dispatchReport(exception.toJSON(), { correlationId: correlation.get(), source: "safe-catch", capturedAt: new Date() })` inside the catch path, BEFORE the `isSensitive` masking check (D-29 ordering critical — handlers see the real code like `EMAIL_DRIVER_NOT_REGISTERED`, not the masked `INTERNAL_SERVER_ERROR`)
- **Plan 05-08 (check-foundations smoke):** registers `Exception.onReport(handler)` and asserts handlers fire for `EMAIL_SEND_FAILED` and `EMAIL_DRIVER_NOT_REGISTERED` (both trigger `shouldReport`); verifies Wave-0 invariants A/B/C against the new constructor behavior

## Verification Results

- `tsc --noEmit` — passes with zero errors
- `bun run check:foundations` — all Phase 1-4 invariants green (constructor change backward-compatible for outside-scope execution context)
- `bun lint` — pre-existing `boundaries/element-types` error in `src/types/intl.d.ts` (confirmed pre-existing in plan 05-01 SUMMARY; not introduced by this plan)
- Turbopack intermittent build error in `session-provider.tsx` confirmed pre-existing via `git stash` + clean build test

## Deviations from Plan

None — plan executed exactly as written.

The `correlation` import was placed at the top of the file (line 1) as specified. The `details` field was declared as `public details?: Record<string, unknown>` class field (required to allow conditional assignment in constructor body after removing `public` from the constructor parameter).

## Known Stubs

None — this plan adds behavior to an existing service primitive with no UI rendering or data flow stubs.

## Threat Surface Scan

No new network endpoints, auth paths, file access patterns, or schema changes introduced. The `Exception.reportHandlers` static array is process-global — consumer `instrumentation.ts` files are responsible for not leaking sensitive exception details to client-readable queues (T-05-03-03, documented anti-pattern per threat model).

## Self-Check: PASSED

- `src/services/exception.ts` — FOUND
- Commit `f3706a6` (Task 1) — FOUND
- Commit `6950336` (Task 2) — FOUND
- `05-03-SUMMARY.md` — FOUND
