---
phase: 05
plan: 08
subsystem: smoke-validation + docs
tags: [phase-5, docs, smoke, agents-md, validation, closure]
dependency_graph:
  requires: [05-01, 05-02, 05-03, 05-04, 05-05, 05-06, 05-07]
  provides: [phase-5-smoke-invariants, phase-5-agents-docs]
  affects: [scripts/check-foundations.ts, AGENTS.md]
tech_stack:
  added: []
  patterns:
    - Reader-injection for server-only correlation-id (CONTEXT D-36)
    - Logger.onLog / Exception.onReport pub/sub hooks documented
    - Adapter pattern (getEmailService / getUploadService) documented
key_files:
  created: []
  modified:
    - scripts/check-foundations.ts
    - AGENTS.md
decisions:
  - "Use array accumulation pattern (instead of mutable single-variable) for LogEntry captures in smoke tests to avoid TypeScript control-flow narrowing to 'never' in compound boolean expressions"
  - "Unsubscribe handlers immediately after the action under test to prevent capturedFromOnLog being overwritten by assert()'s own logger.info() call"
  - "Use `as any` casts for fake adapter objects to satisfy strict TypeScript structural type checks (EmailService / UploadService interface non-overlap)"
metrics:
  duration: ~15min
  completed: 2026-06-03
  tasks_completed: 2
  files_modified: 2
---

# Phase 5 Plan 08: Phase Closure — Smoke Invariants + AGENTS.md Docs Summary

Phase 5 closed with 28 Phase 5 smoke assertions (16 required + 2 D-51 #2 upload mirror + 2 D-51 #2 warn audit + 2 bonus D-34) and three canonical AGENTS.md sub-sections covering the Adapters, Observability, and Correlation-ID patterns.

## What Was Built

### Task 1: scripts/check-foundations.ts — Phase 5 smoke section (16 required invariants + extras)

Extended the smoke harness with a new Phase 5 section. All 16 required invariants from CONTEXT D-51 (#1-#10) and RESEARCH Wave-0 (A-F) are present and green. Additional coverage:

- **D-51 #1** (ADPT-01 + ADPT-03): `getEmailService()` / `getUploadService()` return mocks without throwing when `EMAIL_DRIVER`/`UPLOAD_DRIVER` are unset.
- **D-51 #2** (ADPT-02 + ADPT-04 + T-V10): `registerEmailDriver` / `registerUploadDriver` bust cache on re-register; `Logger.warn` fires for auditable override.
- **D-51 #3 + #4** (ADPT-05): `Logger.onLog` handler receives `{level, tag, timestamp, messages}`; returned unsubscribe removes the handler cleanly.
- **D-51 #5** (ADPT-06 + D-29): `Exception.onReport` fires for `EMAIL_SEND_FAILED` (`_FAILED` suffix) AND `EMAIL_DRIVER_NOT_REGISTERED` (sensitive prefix) — dispatch with REAL code BEFORE masking.
- **D-51 #6** (ADPT-06 negative): `Exception.onReport` does NOT fire for `WRONG_CREDENTIALS` (4xx, no `_FAILED`, not sensitive prefix).
- **D-51 #7 + #8** (ADPT-07): `correlation.run("X-abc-test", ...)` → `LogEntry.correlationId === "X-abc-test"`; outside scope → `correlationId === undefined`.
- **D-51 #9** (ADPT-07 + T-V5): Two parallel `correlation.run` blocks interleaved via `setImmediate` are ALS-isolated — no cross-contamination.
- **D-51 #10** (D-30 status table): `EMAIL_SEND_FAILED` (424) visible to client; `EMAIL_DRIVER_NOT_REGISTERED` (500) masked to `INTERNAL_SERVER_ERROR/500`.
- **Wave-0 A**: `Exception` constructor reads `correlation.get()` and writes `details.correlationId` when scope is active.
- **Wave-0 B**: Outside `correlation.run`, `new Exception()` omits `correlationId` from details.
- **Wave-0 C**: `Exception.from(primitive)` preserves serialized `details.correlationId` (inbound wins over active scope — round-trip safety).
- **Wave-0 D** (T-V5): `nanoid(CORRELATION_ID_LENGTH)` output matches inbound regex `/^[\w-]{1,128}$/` and has exactly 12 chars.
- **Wave-0 E**: `EmailTemplate` discriminated union compile-only assertion — `Extract<EmailTemplate, { template: "_placeholder" }>["data"]` is `Record<string, never>`.
- **Wave-0 F** (T-V10): Importing `@/modules/email` / `@/modules/upload` side-effect registers mock; `getEmailService()` / `getUploadService()` return cached same instance.

New imports added to the script: `CORRELATION_HEADER`, `CORRELATION_ID_LENGTH`, `getEmailService`, `registerEmailDriver`, `MOCK_DRIVER as EMAIL_MOCK_DRIVER`, `EmailTemplate` (type), `getUploadService`, `registerUploadDriver`, `correlation`, `LogEntry` (type).

### Task 2: AGENTS.md — Three new sub-sections under Patrones obligatorios

Three H3 sub-sections inserted after `### Theming (CSS vars + Tailwind 4)` and before `### Errores`, each with Patrones + Anti-patterns:

1. **`### Adapters`** — `getEmailService`/`getUploadService` consumption pattern, `instrumentation.ts` wire-up template, adapter implementer convention, mock eager-register behavior, email/upload type shapes, `PutInput.key` trust model, anti-patterns (deep-import, vendor SDK in core, FS in prod).

2. **`### Observability`** — `Logger.onLog` / `Exception.onReport` pub/sub hooks, masking-vs-reporting decoupling (D-28/D-29): handler receives REAL code before masking. `shouldReport` rule (`isSensitive OR _FAILED`). Consumer `instrumentation.ts` snippet. Anti-patterns (console.* in modules, mutable exception in handler, onReport from constructor).

3. **`### Correlation-ID`** — ALS primitive (`correlation.run/get`), **reader-injection convention** (CONTEXT D-36): `correlation.ts` self-registers via `Logger.setCorrelationReader` / `Exception.setCorrelationReader` as module side-effect — keeps `node:async_hooks` out of client bundle. Header bridge: `proxy.ts` sanitizes/generates id → writes to request headers → `safe.ts` reads via `await headers()` → wraps in `correlation.run`. Anti-patterns prominently include: **no `correlation.run` in `proxy.ts`** (RESEARCH §Pitfall 1 — ALS scope does not propagate proxy→server-actions in Next 16: vercel/next.js#67305, #69298).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] TS control-flow narrowing to `never` for `let captured: LogEntry | null` in compound expressions**
- **Found during:** Task 1 — `bun run build` type-check
- **Issue:** TypeScript narrows `captured3` to `never` after `captured3 !== null &&` in the same expression, making property access `captured3.level` error.
- **Fix:** Replaced single-variable `let captured: LogEntry | null = null` pattern with `LogEntry[]` array accumulation. `const entry = entries[0]` extracted before assertions.
- **Files modified:** scripts/check-foundations.ts
- **Commit:** 372f63c

**2. [Rule 1 - Bug] `capturedFromOnLog` overwritten by `assert()` own logger.info() between warn capture and assertion check**
- **Found during:** Task 1 — `bun run check:foundations` (first run)
- **Issue:** `assert()` calls `logger.info("OK: ...")` on success. When the FIRST assert passed (before the warn-capture assertion), it overwrote `capturedFromOnLog` with an INFO entry from `scripts/check-foundations`, causing the tag check `=== "email/factory"` to fail.
- **Fix:** Switched to filtered array accumulator (`emailWarnEntries: LogEntry[]` collecting only `warn` level) and unsubscribed before calling `assert()`. Used `entries.find()` to locate the specific warn.
- **Files modified:** scripts/check-foundations.ts
- **Commit:** 372f63c

**3. [Rule 1 - Bug] TypeScript structural type non-overlap error for fake adapter objects**
- **Found during:** Task 1 — `bun run build` type-check
- **Issue:** `assert(resolvedUploadSvc === fakeUploadSvc, ...)` triggered "This comparison appears to be unintentional because the types 'UploadService' and `{ ... }` have no overlap."
- **Fix:** Added `as any` casts to fake service objects and `const resolved: any = getXService()` to bypass strict structural comparison.
- **Files modified:** scripts/check-foundations.ts
- **Commit:** 372f63c

## Cross-Plan Reference

This plan closes the Phase 5 dependency chain. Every prior plan's primary deliverable is asserted by at least one Phase 5 smoke invariant:

| Prior Plan | Deliverable | Invariant |
|-----------|-------------|-----------|
| 05-01 | ExceptionCode Phase 5 members (`EMAIL_SEND_FAILED`, etc.) | D-51 #5, #6, #10 |
| 05-02 | `Logger.onLog` + `LogEntry.correlationId` | D-51 #3, #4, #7, #8, #9 |
| 05-03 | `Exception.onReport` + `Exception.correlationReader` | D-51 #5, #6; Wave-0 A, B, C |
| 05-04 | `safe.ts` ALS bridge + report-before-mask ordering | D-51 #5, #6, #10 |
| 05-05 | `proxy.ts` INBOUND_REGEX + `CORRELATION_HEADER` | Wave-0 D |
| 05-06 | email factory eager-register + warn-on-duplicate | D-51 #1, #2; Wave-0 F |
| 05-07 | upload factory eager-register + warn-on-duplicate | D-51 #1, #2; Wave-0 F |

## Phase-Closure Note

Manual M1-M5 verifications (05-VALIDATION.md) are the executor's pre-`/gsd-verify-work` checklist. They exercise the live dev server + curl flows that the offline smoke script cannot:

- **M1**: ALS scope propagation through proxy → server action → Logger entry → Exception details (running dev server)
- **M2**: Inbound `x-request-id` respected / rejected via curl
- **M3**: `.dev/` artifacts git-ignored
- **M4**: Mock route handler returns 404 in production build
- **M5**: Two concurrent requests get distinct ids (multi-curl isolation)

## Known Stubs

None — this is a docs/smoke plan. No UI, no data, no stubs.

## Threat Flags

None — `scripts/check-foundations.ts` runs offline in trusted dev context; `AGENTS.md` is documentation (no secrets surface).

## Recommendation for Phase 6

- Consumer's `instrumentation.ts` template (Sentry/Axiom snippets using `Logger.onLog` + `Exception.onReport`) remains deferred to the consumer side — the template does not ship vendor-specific observability code.
- Phase 6 (UI Primitives & Toast) can safely import `Exception` from `@/services/exception` in client components — the reader-injection pattern keeps `node:async_hooks` out of the client bundle.

## Self-Check: PASSED

- [x] `scripts/check-foundations.ts` exists and exits 0 with all 16 Phase 5 invariants (+ extras)
- [x] `AGENTS.md` has `### Adapters`, `### Observability`, `### Correlation-ID` sections after Theming, before Errores
- [x] `bun run build` exits 0
- [x] Commits 372f63c (Task 1) and ecad983 (Task 2) exist in git log
