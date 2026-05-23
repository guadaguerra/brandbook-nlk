---
phase: 02-database-mongoose
plan: 07
subsystem: services
tags: [services, serialize, objectid, weakset, error-masking, safe, sensitive-prefixes, defense-in-depth, security]

requires:
  - phase: 01-foundations-hardening
    provides: "safe(), Exception, ExceptionCode, Logger primitives + unstable_rethrow contract"
  - phase: 02-database-mongoose
    provides: "DB_URI_REQUIRED enum member (plan 02-03) — first sensitive-prefix code that masking will catch"
provides:
  - "serialize() handles BSON ObjectId via duck-typing (no mongoose import in services/)"
  - "serialize() prevents stack overflow on cyclic populated docs via WeakSet"
  - "safe() masks sensitive errors (status≥500, DB_/INFRA_/STRIPE_/S3_/EMAIL_DRIVER_/UPLOAD_DRIVER_ prefixes, SENSITIVE_CODES set) into generic INTERNAL_SERVER_ERROR/500"
  - "Logger captures original { code, status, details } on every mask — audit trail"
  - "errors.internal i18n key anchored for Phase 3 translation"
affects: [02-09, 02-10, 02-11, 03-i18n, 05-adapters]

tech-stack:
  added: []
  patterns:
    - "ObjectId duck-typing (toHexString || _bsontype === 'ObjectId') — defense vs eslint-plugin-boundaries blocking services → modules"
    - "WeakSet cycle-guard via internal _visited field propagated through recursion"
    - "Catch-block order: unstable_rethrow → Exception.from → isSensitive → mask/passthrough"
    - "Two-layer defense-in-depth: schema toJSON strips at ORM layer; serialize() strips at service layer; safe() masks at boundary"

key-files:
  created: []
  modified:
    - "src/services/serialize.ts — looksLikeObjectId helper + WeakSet cycle-guard + _visited propagation"
    - "src/services/safe.ts — SENSITIVE_PREFIXES + SENSITIVE_CODES + isSensitive + masking branch in catch"

key-decisions:
  - "Duck-typing over `import { Types } from \"mongoose\"` (D-31): keeps services transversal; eslint-plugin-boundaries enforces the boundary."
  - "Cycle returns null vs throw (RESEARCH § A3): graceful degradation — server keeps running; client sees missing nested object."
  - "SENSITIVE_PREFIXES list (D-39): six entries — DB_, INFRA_, STRIPE_, S3_, EMAIL_DRIVER_, UPLOAD_DRIVER_. Locked in CONTEXT."
  - "SENSITIVE_CODES empty in v1 (D-38): extension point reserved; populate as edge cases emerge."
  - "Masked envelope keeps details.message = 'errors.internal' (A4): i18n key for Phase 3 translation; not stripped to empty."
  - "Catch-block ordering non-negotiable (Pitfall G): unstable_rethrow MUST run before masking, otherwise Next nav signals get eaten."
  - "SENSITIVE_PREFIXES inlined in safe.ts vs separate file (D-40): defer split until \"futuro phase decide\"."

patterns-established:
  - "Boundary primitive duck-typing: when a service needs to recognize a type owned by a forbidden upstream module, duck-type instead of importing."
  - "WeakSet recursion options: pass cycle-guard state via spread `{ ...options, _visited }` to avoid resetting at each recursion level."
  - "Sensitive error masking: heuristic-driven (status OR prefix OR explicit set) with audit log preserving the original."

requirements-completed: [DB-03]

duration: 3min
completed: 2026-05-22
---

# Phase 02 Plan 07: Services Upgrade — Serialize + Masking Summary

**`serialize()` now stringifies BSON ObjectId via duck-typing and survives cyclic refs; `safe()` masks all `status≥500` errors and sensitive-prefixed codes into generic `INTERNAL_SERVER_ERROR/500` with `errors.internal` i18n key, while the Logger captures the original — primary v1 security control of Phase 2 in two surgical edits.**

## Performance

- **Duration:** 3 min
- **Started:** 2026-05-23T01:54:07Z
- **Completed:** 2026-05-23T01:56:49Z
- **Tasks:** 2 / 2
- **Files modified:** 2

## Accomplishments

- Extended `src/services/serialize.ts` with `looksLikeObjectId` duck-type (toHexString callable OR `_bsontype === "ObjectId"`) and a WeakSet-based cycle-guard. Public signature unchanged; existing `safe.ts:43` call site keeps working.
- Extended `src/services/safe.ts` with the v1 error-masking control: `SENSITIVE_PREFIXES` (six entries), `SENSITIVE_CODES` (empty in v1), and `isSensitive(exception)`. The catch block runs `unstable_rethrow → Exception.from → isSensitive → mask/passthrough` in that exact order. Logger tag `"services/safe"` captures every mask with the original `{ code, status, details }`.
- Closed requirement **DB-03** (DB-related errors hidden behind generic INTERNAL_SERVER_ERROR) — defense-in-depth at the `safe()` boundary AND the `serialize()` boundary.
- All Phase 1 invariants intact: 25/25 `check-foundations` assertions green; build green; lint green.

## Task Commits

Each task was committed atomically:

1. **Task 1: Extend `src/services/serialize.ts` with ObjectId duck-typing + WeakSet cycle-guard** — `991afaa` (feat)
2. **Task 2: Extend `src/services/safe.ts` with isSensitive masking in the catch block** — `2b9382d` (feat)

**Plan metadata:** _pending final commit (this summary + STATE.md + ROADMAP.md)_

## Files Created/Modified

- `src/services/serialize.ts` — Added `looksLikeObjectId` helper, internal `_visited: WeakSet<object>` option, cycle-guard branch returning `null`, `{ ...options, _visited }` propagation through array + object recursion. JSDoc in Spanish explains WHY duck-typing over a mongoose import.
- `src/services/safe.ts` — Added `ExceptionCode` + `Logger` imports, `const logger = new Logger("services/safe")`, `SENSITIVE_PREFIXES` (`as const`), `SENSITIVE_CODES = new Set<ExceptionCode>([])`, `isSensitive(exception)` (3 heuristics), and rewrote the catch to mask when sensitive — `Exception("INTERNAL_SERVER_ERROR", 500, { message: "errors.internal" }).toJSON()` envelope. JSDoc on `safe()` extended with masking policy paragraph.

### Diff stats

```
 src/services/safe.ts      | 59 ++++++++++++++++++++++++++++++++++++++++++++---
 src/services/serialize.ts | 50 ++++++++++++++++++++++++++++++++++++---
 2 files changed, 103 insertions(+), 6 deletions(-)
```

## Sensitive-Prefix Inventory (As Landed)

| Prefix          | Reserved For                          |
| --------------- | ------------------------------------- |
| `DB_`           | Database errors (DB_URI_REQUIRED, future DB_CONNECTION_LOST, DB_DUPLICATE_KEY) |
| `INFRA_`        | Infrastructure / container / network errors |
| `STRIPE_`       | Payments vendor (future Phase) |
| `S3_`           | Object storage vendor |
| `EMAIL_DRIVER_` | Mail provider driver errors (future Phase 5) |
| `UPLOAD_DRIVER_`| File upload driver errors (future Phase 5) |

`SENSITIVE_CODES` is the typed `Set<ExceptionCode>` extension point — **empty in v1** (D-38). Adding a member later is `SENSITIVE_CODES.add(ExceptionCode.WRONG_CREDENTIALS)` — typechecked because the Set is generic over the closed enum.

## Mongoose Import Audit

`grep -c 'from "mongoose"' src/services/serialize.ts` → **0**
`grep -c 'mongoose' src/services/serialize.ts` → **0**

`services/` stays free of mongoose per D-31 + AGENTS.md "Acceso a datos: única vía `@/modules/database`" + eslint-plugin-boundaries enforcement.

## Verification Gates (All Green)

| Gate                                | Result |
| ----------------------------------- | ------ |
| `npx tsc --noEmit`                  | ✓ exit 0 |
| `bun lint`                          | ✓ exit 0 (boundaries clean; only legacy-selector deprecation warnings inherited from earlier plans) |
| `bun run build`                     | ✓ Compiled successfully in 1920ms |
| `bun run check:foundations`         | ✓ 25/25 assertions; "All foundations checks passed." |
| Runtime smoke: ObjectId duck-type   | ✓ `{ ref: { toHexString: () => "abc123" } }` → `{ ref: "abc123" }` |
| Runtime smoke: `_bsontype` duck-type| ✓ `{ ref: { _bsontype: "ObjectId", toString: () => "deadbeef" } }` → `{ ref: "deadbeef" }` |
| Runtime smoke: cycle                | ✓ `const a={}; a.self=a; serialize(a)` → `{ self: null }` (no overflow) |
| Runtime smoke: omitedKeys strip     | ✓ `{ _id, password, name }` → `{ name }` |
| Runtime smoke: Date ISO             | ✓ `new Date("2026-01-01T00:00:00Z")` → `"2026-01-01T00:00:00.000Z"` |
| Runtime smoke: DB_URI_REQUIRED mask | ✓ `{ code: "INTERNAL_SERVER_ERROR", status: 500, details: { message: "errors.internal" } }` |
| Runtime smoke: status≥500 mask      | ✓ `INTERNAL_SERVER_ERROR/500` regardless of code; debug field in original `details` NOT leaked |
| Runtime smoke: 401 passthrough      | ✓ `INVALID_CREDENTIALS/401` passes through with original details |
| Runtime smoke: 404 passthrough      | ✓ `USER_NOT_FOUND/404` passes through with original details |

## Deviations from Plan

None — plan executed exactly as written. No Rule 1/2/3 fixes needed; no Rule 4 architectural questions. Plan was surgically precise (the action blocks were ready-to-paste TypeScript).

## Threat Flags

None — no new security-relevant surface introduced beyond what the threat model already enumerated. The plan IS the v1 security control of Phase 2 (RESEARCH § Security Domain V7.1).

## Known Stubs

None — both files extended in place; no placeholders, no TODO/FIXME markers, no empty data wired to UI.

## Notes Forward

- Plan **02-10** will add four assertions to `scripts/check-foundations.ts` validating these behaviors:
  - serialize stringifies an ObjectId-shaped duck (toHexString callable)
  - serialize returns null on cycle (no overflow)
  - safe masks an `Exception("DB_URI_REQUIRED", 500, ...)` to `INTERNAL_SERVER_ERROR` with `details.message === "errors.internal"`
  - safe passes through `Exception("INVALID_CREDENTIALS", 401, ...)` unchanged
- **No mongoose import landed in `serialize.ts`** — duck-typing per D-31 + eslint-boundaries enforcement.
- The `errors.internal` i18n key is now in the codebase ready for Phase 3 to translate. Until Phase 3 ships catalogs, the client sees the literal key (acceptable v1 UX papercut, not a secret leak).
- `SENSITIVE_PREFIXES` stays inlined in `safe.ts` per D-40 (deferred split). Promotion to `src/services/error-masking.ts` is a future-phase decision.

## Self-Check: PASSED

Files verified to exist on disk:

- `src/services/serialize.ts` — **FOUND** (93 lines)
- `src/services/safe.ts` — **FOUND** (106 lines)
- `.planning/phases/02-database-mongoose/02-07-services-upgrade-serialize-and-masking-SUMMARY.md` — **FOUND** (this file)

Commits verified in git log:

- `991afaa` — **FOUND** (`feat(02-07): extend serialize with ObjectId duck-typing + WeakSet cycle-guard`)
- `2b9382d` — **FOUND** (`feat(02-07): mask sensitive errors in safe() catch block (CONTEXT D-38..D-42)`)
