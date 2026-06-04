---
phase: 05-adapters-observability-hooks
plan: 04
subsystem: infra
tags: [phase-5, safe, masking, reporting, correlation-id, als-bridge]

requires:
  - phase: 05-adapters-observability-hooks
    plan: 01
    provides: "src/services/correlation.ts with correlation.run/get + CORRELATION_HEADER constant"
  - phase: 05-adapters-observability-hooks
    plan: 03
    provides: "Exception.dispatchReport static + ExceptionReportContext type + constructor correlation injection"

provides:
  - "safe() wraps work fn in correlation.run(id, work) when x-request-id header is readable via await headers()"
  - "shouldReport() helper — gate for dispatchReport: sensitive prefixes OR _FAILED suffix (CONTEXT D-28)"
  - "Exception.dispatchReport() fires BEFORE isSensitive() masking in catch path (CONTEXT D-29)"
  - "ALS bridge: every Logger entry and Exception inside a safe()-wrapped action carries correlationId automatically"

affects:
  - 05-05 (proxy.ts — must inject x-request-id header so this bridge picks it up end-to-end)
  - 05-08 (check-foundations smoke — verifies ordering invariants D-51 #5/#6/#10)

tech-stack:
  added: []
  patterns:
    - "ALS header-bridge: read x-request-id via await headers() inside try/catch; wrap work in correlation.run()"
    - "shouldReport() = isSensitive() || endsWith('_FAILED') — independent of masking (D-28)"
    - "dispatchReport BEFORE masking — handlers see real code, not INTERNAL_SERVER_ERROR (D-29)"

key-files:
  created: []
  modified:
    - src/services/safe.ts

decisions:
  - "RESEARCH §Pattern 3 (header-bridge in safe.ts) supersedes CONTEXT D-33 (correlation.run in proxy.ts): Next 16 does not propagate ALS from proxy to Server Actions (vercel/next.js #67305, #69298)"
  - "shouldReport is module-private (not exported) — sole gate for dispatchReport, no consumer needs to call it directly"
  - "The try/catch around await headers() is mandatory: outside Next request scope (scripts, build) headers() throws — caught silently, correlationId=undefined, work() runs without ALS wrap"
  - "correlationId ? correlation.run(correlationId, work) : work() ternary — honest: no id means no scope"
  - "TS80007 hint on await headers() is benign: the type declaration is Promise<ReadonlyHeaders> (verified in node_modules/next/dist/server/request/headers.d.ts), Next 16 doc confirms async, build passes clean"

metrics:
  duration: ~8min
  completed: 2026-06-03
  tasks: 1
  files_modified: 1
---

# Phase 5, Plan 04: safe() ALS Bridge + shouldReport + dispatchReport-before-masking Summary

**ALS correlation-id bridge in safe.ts: reads x-request-id header, wraps work in correlation.run(), dispatches Exception reports before masking**

## Performance

- **Duration:** ~8 min
- **Completed:** 2026-06-03
- **Tasks:** 1
- **Files modified:** 1

## Accomplishments

### Task 1: Add ALS bridge + shouldReport helper + dispatchReport-before-masking in safe()

Three precision changes to `src/services/safe.ts`:

**Block 1 — New imports:**

```ts
import { headers } from "next/headers";
import { CORRELATION_HEADER } from "@/constants";
import { correlation } from "./correlation";
```

The `import { correlation }` is load-bearing: as a module side-effect it triggers `correlation.ts`'s self-registration of the reader into `Logger` and `Exception` (Wave-2 integration fix).

**Block 2 — `shouldReport()` helper (after `isSensitive`, before `type SafeFn`):**

```ts
function shouldReport(exception: Exception): boolean {
    if (isSensitive(exception)) return true;
    return String(exception.code).endsWith("_FAILED");
}
```

Independent of masking per CONTEXT D-28: sensitive exceptions are always reported (sensitive ⊆ report), plus any `_FAILED` suffix exception (EMAIL_SEND_FAILED, UPLOAD_FAILED, future STRIPE_PAYMENT_FAILED). Module-private — not exported.

**Block 3 — Wrapper body rewrite (RESEARCH §Pattern 3):**

Full catch-path ordering invariants (four steps, verified by plan 05-08 smoke D-51 #5/#6/#10):

1. `unstable_rethrow(error)` — FIRST, preserves Next navigation/HTTP signal propagation
2. `Exception.from(error)` — normalization upstream of both shouldReport and masking
3. `Exception.dispatchReport(exception.toJSON(), { correlationId: correlation.get(), source: "safe-catch", capturedAt: new Date() })` — BEFORE masking (D-29), handlers receive real code (EMAIL_SEND_FAILED, EMAIL_DRIVER_NOT_REGISTERED), not masked INTERNAL_SERVER_ERROR
4. `if (isSensitive(exception))` — masking branch, unchanged from Phase 4 in shape

ALS bridge pattern:

```ts
let correlationId: string | undefined;
try {
    const requestHeaders = await headers();
    correlationId = requestHeaders.get(CORRELATION_HEADER) ?? undefined;
} catch {
    correlationId = undefined;
}
// ...
return correlationId ? correlation.run(correlationId, work) : work();
```

The `try/catch` around `await headers()` is required: outside Next request scope (scripts, bun run scripts/check-foundations.ts), `headers()` throws — caught silently, `correlationId = undefined`, `work()` runs without ALS wrap. This keeps Phase 1-4 script invariants green.

## RESEARCH Override Applied

**CONTEXT D-33 is superseded by RESEARCH §Pattern 3:**

- D-33 described wrapping `NextResponse.next()` in `correlation.run` inside `proxy.ts`
- RESEARCH confirmed (vercel/next.js #67305, #69298; proxy.md line 19) that ALS does NOT propagate from proxy middleware to Server Actions / Route Handlers / RSC in Next 16
- This plan implements Pattern 3: `safe.ts` reads the inbound `x-request-id` header (set by proxy.ts in plan 05-05) and opens a fresh `correlation.run` scope around every `safe()`-wrapped action invocation

**Consequence for plan 05-05 (proxy.ts):** proxy.ts MUST NOT call `correlation.run`. Its only job is to inject the `x-request-id` header via `NextResponse.next({ request: { headers } })`.

## Dependency Chain for End-to-End ALS

1. plan 05-05 (proxy.ts) ships → every request gets `x-request-id` header injected
2. plan 05-04 (this plan) ships → `safe()` reads that header and opens `correlation.run(id, work)`
3. Every `Logger.emit()` inside the action sees `correlationId` via `Logger.correlationReader`
4. Every `new Exception(...)` inside the action auto-injects `details.correlationId` via `Exception.correlationReader`
5. The HTTP response carries `x-request-id` (plan 05-05) — client can correlate log entries to request

Manual M1 (plan 05-08 validation) verifies the full chain end-to-end.

## Task Commits

1. **Task 1: ALS bridge + shouldReport + dispatchReport-before-masking in safe()** — `051a372`

## Files Modified

- `src/services/safe.ts` — three import additions + shouldReport helper + wrapper body rewrite (82 insertions, 23 deletions — full wrapper body was replaced; all existing JSDoc preserved and extended)

## Verification Results

- `bun run build` — exits 0, TypeScript strict passes, Next 16 compile clean
- `bun run check:foundations` — all Phase 1-4 invariants green; script runs without Next request scope, `headers()` throws, caught silently, `correlationId = undefined`, work runs identical to Phase 4 for exception-shape assertions
- `bun lint` — pre-existing `boundaries/element-types` error in `src/types/intl.d.ts` (confirmed pre-existing in plans 05-01 and 05-03 SUMMARY; not introduced by this plan)
- Ordering gate (AWK): `Exception.dispatchReport` line < `if (isSensitive(exception))` line — PASSED
- All acceptance criteria greps: 11/11 return `1`
- TS80007 hint: `await headers()` hint is benign — type is `Promise<ReadonlyHeaders>` per Next 16 type declaration; `await` is correct per docs ("headers is an asynchronous function that returns a promise")

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

None — this plan modifies a server primitive with no UI rendering or data flow stubs.

## Threat Surface Scan

No new network endpoints introduced. The `x-request-id` header is trusted (proxy.ts sanitizes at the request boundary per T-05-04-03). `Exception.dispatchReport` is fire-and-forget — its result is not awaited, not stored, and cannot affect the client envelope (T-05-04-02 mitigated).

## Self-Check: PASSED

- `src/services/safe.ts` — FOUND
- Commit `051a372` (Task 1) — FOUND
- `05-04-SUMMARY.md` — FOUND
