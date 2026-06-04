---
phase: 05-adapters-observability-hooks
plan: 01
subsystem: infra
tags: [async-local-storage, correlation-id, exception-codes, i18n, constants, phase-5, foundations]

requires:
  - phase: 01-foundations-hardening
    provides: ExceptionCode enum + safe.ts + services primitives baseline
  - phase: 03-internationalization-cookie-based-no-url-routing
    provides: errors.* namespace in en.json/es.json catalogs
  - phase: 04-theming-css-vars-tailwind-4
    provides: THEME_STORAGE_MAX_AGE pattern in src/constants/index.ts

provides:
  - "src/services/correlation.ts — ALS singleton exposing correlation.run<T>(id, fn) and correlation.get()"
  - "6 new ExceptionCode members: EMAIL_SEND_FAILED, EMAIL_DRIVER_NOT_REGISTERED, UPLOAD_FAILED, UPLOAD_DRIVER_NOT_REGISTERED, UPLOAD_TOO_LARGE, INVALID_MIME_TYPE"
  - "CORRELATION_HEADER ('x-request-id') and CORRELATION_ID_LENGTH (12) constants in @/constants"
  - "4 new errors.* i18n keys in en.json and es.json with catalog parity"
  - "/.dev/ gitignore rule covering email outbox and upload mock artefacts"

affects:
  - 05-02 (Logger.onLog hook — reads correlation.get() in emit())
  - 05-03 (Exception.onReport hook — constructor reads correlation.get())
  - 05-04 (email module — throws EMAIL_SEND_FAILED, EMAIL_DRIVER_NOT_REGISTERED)
  - 05-05 (upload module — throws UPLOAD_FAILED, UPLOAD_DRIVER_NOT_REGISTERED, UPLOAD_TOO_LARGE, INVALID_MIME_TYPE)
  - 05-06 (proxy.ts activation — wraps in correlation.run with CORRELATION_HEADER)
  - 05-07 (safe.ts masking/reporting decoupling — uses CORRELATION_HEADER from @/constants)
  - 05-08 (check-foundations extension — imports correlation + new ExceptionCodes for smoke tests)

tech-stack:
  added: []
  patterns:
    - "ALS primitive as leaf service: single import from node:async_hooks, no Logger/Exception deps, named export only"
    - "ExceptionCode enum extension: append after DB_URI_REQUIRED with Phase comment, no declare enum regression"
    - "SCREAMING_SNAKE_CASE static literal constants in src/constants/index.ts (no process.env)"
    - "Catalog parity: en.json and es.json always modified together, keys in lexicographic order"

key-files:
  created:
    - src/services/correlation.ts
  modified:
    - src/services/exception.ts
    - src/constants/index.ts
    - src/modules/intl/locales/en.json
    - src/modules/intl/locales/es.json
    - .gitignore

key-decisions:
  - "correlation.ts is a leaf primitive with zero app-layer deps (no Logger, no Exception) — Wave 2 wires the auto-inject, not this plan"
  - "ALS scope bridge deferred to safe.ts (Wave 3), not proxy.ts — per RESEARCH §Pattern 3 / Next.js #67305 ALS propagation caveat"
  - "6 ExceptionCodes shipped together with i18n keys in one wave so catalog parity gate never goes red mid-plan"
  - "/.dev/ gitignore anchored to repo root with leading slash to prevent matching nested .dev dirs in packages"

patterns-established:
  - "Leaf service primitives: single-import from node:*, JSDoc en español, named export only, no side effects"
  - "ExceptionCode extension: append inside existing enum block with inline Phase comment, real emit (not declare enum)"

requirements-completed: [ADPT-07]

duration: ~4min
completed: 2026-06-03
---

# Phase 5, Plan 01: Foundations — Correlation ID, Exception Codes, i18n Keys Summary

**AsyncLocalStorage correlation primitive + 6 new ExceptionCodes + CORRELATION_HEADER/LENGTH constants + 4 i18n error keys ready for Wave 2-5 consumers**

## Performance

- **Duration:** ~4 min
- **Started:** 2026-06-03T23:34:28Z
- **Completed:** 2026-06-03T23:38:22Z
- **Tasks:** 2
- **Files modified:** 6 (1 created + 5 modified)

## Accomplishments

- Created `src/services/correlation.ts` — ALS singleton with `run<T>(id, fn)` and `get()` methods; JSDoc en español; no Logger/Exception deps (leaf primitive per CONTEXT D-32 verbatim)
- Extended `ExceptionCode` enum with 6 Phase 5 members: `EMAIL_SEND_FAILED`, `EMAIL_DRIVER_NOT_REGISTERED`, `UPLOAD_FAILED`, `UPLOAD_DRIVER_NOT_REGISTERED`, `UPLOAD_TOO_LARGE`, `INVALID_MIME_TYPE` — all runtime-emitting (real enum, no `declare enum`)
- Added `CORRELATION_HEADER = "x-request-id"` and `CORRELATION_ID_LENGTH = 12` to `src/constants/index.ts`
- Extended `errors.*` namespace in both catalogs with 4 keys (parity confirmed via diff check)
- Added `/.dev/` gitignore rule anchored to repo root

## Task Commits

1. **Task 1: Create src/services/correlation.ts (ALS primitive)** - `ef2ca0e` (feat)
2. **Task 2: ExceptionCodes + constants + i18n keys + .gitignore** - `bf6f0a5` (feat)

## Files Created/Modified

- `src/services/correlation.ts` — ALS singleton + correlation.run/get; zero app-layer imports; JSDoc en español
- `src/services/exception.ts` — 6 new ExceptionCode members appended after DB_URI_REQUIRED (Phase 5 D-30)
- `src/constants/index.ts` — CORRELATION_HEADER and CORRELATION_ID_LENGTH exported as static literals
- `src/modules/intl/locales/en.json` — 4 new errors.* keys in lexicographic order (email_send_failed, invalid_mime_type, upload_failed, upload_too_large)
- `src/modules/intl/locales/es.json` — mirror of en.json additions with Spanish values; catalog parity verified
- `.gitignore` — /.dev/ rule added (anchored, covers both .dev/email-outbox/ and .dev/uploads/)

## ExceptionCode Status Mapping (for downstream Wave 4/5 consumers)

| Code | Status | Client sees | Triggers onReport |
|------|--------|-------------|-------------------|
| `EMAIL_SEND_FAILED` | 424 | Yes | Yes (suffix `_FAILED`) |
| `EMAIL_DRIVER_NOT_REGISTERED` | 500 | NO (masked) | Yes (prefix `EMAIL_DRIVER_`) |
| `UPLOAD_FAILED` | 424 | Yes | Yes (suffix `_FAILED`) |
| `UPLOAD_DRIVER_NOT_REGISTERED` | 500 | NO (masked) | Yes (prefix `UPLOAD_DRIVER_`) |
| `UPLOAD_TOO_LARGE` | 413 | Yes | No (business UX) |
| `INVALID_MIME_TYPE` | 415 | Yes | No (business UX) |

## correlation Import Path (for Wave 2-5 consumers)

```ts
import { correlation } from "@/services/correlation";

// Wave 2 (Logger): correlation.get() read at emit()-time
// Wave 3 (safe.ts + proxy.ts): correlation.run(id, fn) wraps requests
// Wave 4 (email/upload mocks): throws the new ExceptionCodes above
// Wave 5 (check-foundations): imports correlation for ALS isolation tests
```

## Decisions Made

- ALS bridge to proxy.ts deferred to Wave 3 (safe.ts reads `await headers()`) per RESEARCH §Pattern 3 — Next.js #67305 confirmed ALS scope does not propagate from proxy middleware to downstream handlers
- All 5 edits of Task 2 landed atomically to keep the en.json ↔ es.json parity assertion green at all times
- `correlation.ts` intentionally has zero imports beyond `node:async_hooks` — Wave 2 wires Logger and Exception auto-inject, not this plan

## Deviations from Plan

None — plan executed exactly as written. The pre-existing ESLint boundary error in `src/types/intl.d.ts` was confirmed present before any Task 2 edits (scope boundary: not introduced by this plan, not fixed by this plan).

## Issues Encountered

**Pre-existing lint error (out of scope):** `bun lint` fails with `boundaries/element-types` error in `src/types/intl.d.ts` — `types` element importing from `infra` element. Verified pre-existing by running `git stash` + `bun lint` before Task 2 changes. Not introduced by this plan. Deferred per scope boundary rule.

## Next Phase Readiness

- Wave 2 (plan 05-02, 05-03): Logger.onLog and Exception.onReport hooks ready to import `correlation` from `@/services/correlation`
- Wave 3 (plan 05-06, 05-07): `CORRELATION_HEADER` from `@/constants` ready for proxy.ts and safe.ts wiring
- Wave 4 (plan 05-04, 05-05): All 6 ExceptionCodes importable as `new Exception("EMAIL_SEND_FAILED", 424, ...)` without TS errors
- Wave 5 (plan 05-08): `correlation.run`/`correlation.get` ready for ALS isolation smoke tests
- `check:foundations` passes (all Phase 1-4 invariants green)
- `bun run build` passes (no TypeScript errors)

---
*Phase: 05-adapters-observability-hooks*
*Completed: 2026-06-03*
