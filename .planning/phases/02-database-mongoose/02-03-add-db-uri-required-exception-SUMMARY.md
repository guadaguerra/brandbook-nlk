---
phase: 02-database-mongoose
plan: 03
subsystem: database
tags: [exception, enum, db-uri-required, masking-precursor, error-handling]

# Dependency graph
requires:
  - phase: 01-foundations-hardening
    provides: "real (non-ambient) `ExceptionCode` enum in `src/services/exception.ts` (Plan 01-02), `bun run check:foundations` regression smoke (Plan 01-08)"
provides:
  - "`ExceptionCode.DB_URI_REQUIRED` member that emits the string `\"DB_URI_REQUIRED\"` at compile time AND runtime"
  - "First `DB_`-prefixed code in the enum — fixture for the prefix-based masking convention plan 02-08 will codify"
  - "Audit-trail breadcrumb in `src/services/exception.ts` (Phase 2 D-25 comment) pointing forward to consumer (`connect.ts`, plan 02-05) and masker (`safe.ts`, plan 02-08)"
affects: [02-05-connect, 02-08-safe-masking, 02-10-smoke-check, 08-authentication]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Phase-tagged audit comment block inside ExceptionCode enum — mirrors FOUND-02 (D-04) block precedent at line 14. Future codes added per phase append a tagged block, not a member dropped in arbitrarily."
    - "DB_ prefix as a sensitive-error marker (consumed by plan 02-08 via SENSITIVE_PREFIXES)"

key-files:
  created: []
  modified:
    - "src/services/exception.ts — appended `DB_URI_REQUIRED = \"DB_URI_REQUIRED\"` after `EMAIL_TAKEN` with a two-line Phase 2 (D-25) audit comment"

key-decisions:
  - "Comment style mirrors FOUND-02 (D-04) precedent verbatim — short phase tag + decision id + forward pointer to consumer plan and masking plan. Two lines, Spanish."
  - "Member placed at the END of the enum (after EMAIL_TAKEN), not grouped with USER_*/auth codes — Phase 2 codes form a new audit block, future DB_ codes will append below DB_URI_REQUIRED."
  - "String value matches symbol verbatim (`DB_URI_REQUIRED = \"DB_URI_REQUIRED\"`) — required for `Exception.isException`'s `Object.values(ExceptionCode).includes(...)` duck-typing to work."
  - "Trailing comma preserved for clean future diffs."

patterns-established:
  - "Phase-tagged audit comment block per phase in ExceptionCode. Phase 2's block starts with `// Phase 2 (D-25) — ...` and may grow as future Phase 2 plans introduce more `DB_*` codes."
  - "The `DB_` prefix is a contract: codes starting with `DB_` will be auto-masked at the safe() boundary (plan 02-08). Throwers MUST NOT put env values or connection strings in `details`."

requirements-completed: []  # Plan 02-03 is a precursor for DB-06 but does NOT close it. DB-06 closes when connect.ts (Plan 02-05) consumes MONGODB_URI from src/constants/environments.ts.

# Metrics
duration: ~1min
completed: 2026-05-23
---

# Phase 2 Plan 03: Add DB_URI_REQUIRED ExceptionCode Summary

**Single-member append to `ExceptionCode` enum: `DB_URI_REQUIRED = "DB_URI_REQUIRED"` with Phase 2 (D-25) audit-trail comment — unblocks `connect.ts` (Plan 02-05) and seeds the first `DB_`-prefixed code for plan 02-08's prefix-masking.**

## Performance

- **Duration:** ~1 min
- **Started:** 2026-05-23T01:23:55Z
- **Completed:** 2026-05-23T01:24:53Z
- **Tasks:** 1
- **Files modified:** 1

## Accomplishments

- `ExceptionCode.DB_URI_REQUIRED` now exists at compile time (TypeScript) and runtime (Bun import → string `"DB_URI_REQUIRED"`).
- `Exception.isException({ code: "DB_URI_REQUIRED" })` returns true — FOUND-01 regression invariant carries over to the new code automatically (it goes through `Object.values(ExceptionCode).includes(...)`).
- Audit-trail comment cites D-25 + names consumer (`connect.ts`, plan 02-05) + names masker (`safe.ts`, plan 02-08) — anyone reading the enum can trace the code forward without grepping.
- Zero regression on the 20 Phase 1 invariants asserted by `bun run check:foundations`.

## Task Commits

Each task was committed atomically:

1. **Task 1: Append DB_URI_REQUIRED to ExceptionCode enum** - `4c07807` (feat)

**Plan metadata commit:** _to follow_ (this SUMMARY.md + STATE.md + ROADMAP.md).

## Files Created/Modified

- `src/services/exception.ts` — appended one enum member (`DB_URI_REQUIRED = "DB_URI_REQUIRED"`) after `EMAIL_TAKEN`, preceded by a two-line Spanish audit comment tagged `Phase 2 (D-25)`. Zero other changes. `git diff --stat` shows `+4 -0`.

## Decisions Made

- **Comment block shape:** mirrored the existing FOUND-02 (D-04) precedent verbatim — phase tag + decision id + forward pointer. The plan stipulated this and we followed it; no override.
- **Placement at end of enum:** chose append (after `EMAIL_TAKEN`) over interleaving inside the FOUND-02 block. Rationale: future Phase 2 plans may add more `DB_*` codes (e.g., `DB_CONNECT_FAILED` if migration tooling ever surfaces it), and grouping them under the Phase 2 comment keeps the audit trail readable per phase.
- **No `as` casts in callsite preview:** verified `new Exception("DB_URI_REQUIRED", 500, { message: "db.uri.required" })` typechecks because the constructor signature is `ExceptionCode | keyof typeof ExceptionCode` (Plan 01-02 decision). No need to extend the signature.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## Verification Results

| Gate | Command | Outcome |
|------|---------|---------|
| Single-member append | `grep -c 'DB_URI_REQUIRED = "DB_URI_REQUIRED",' src/services/exception.ts` | `1` |
| Audit comment present | `grep -c 'Phase 2 (D-25)' src/services/exception.ts` | `1` |
| EMAIL_TAKEN preserved | `grep -c 'EMAIL_TAKEN = "EMAIL_TAKEN",' src/services/exception.ts` | `1` |
| Single enum block | `grep -c '^export enum ExceptionCode {$' src/services/exception.ts` | `1` |
| Typecheck | `npx tsc --noEmit` | exit 0 |
| Lint | `bun lint` | exit 0 (only pre-existing v5→v6 `boundaries` deprecation warnings — Phase 1 known issue, out of scope) |
| Phase 1 regression | `bun run check:foundations` | 20/20 invariants OK, "All foundations checks passed." |
| Production build | `bun run build` | exit 0 (compiled in 2.3s, TypeScript 1196ms, static gen 4/4, `Proxy (Middleware)` route present) |
| Runtime emit smoke | `bun -e "import('./src/services/exception.ts').then(m => process.stdout.write(m.ExceptionCode.DB_URI_REQUIRED + '\n'))"` | prints `DB_URI_REQUIRED` |
| `isException` smoke | `bun -e "import('./src/services/exception.ts').then(m => process.exit(m.Exception.isException({ code: 'DB_URI_REQUIRED' }) ? 0 : 1))"` | exit 0 |
| No accidental deletions | `git diff --diff-filter=D --name-only HEAD~1 HEAD` | empty |

## User Setup Required

None.

## Next Phase Readiness

**Consumers waiting on this code (forward-pointers):**

- **Plan 02-05 (`connect.ts`)** — will `throw new Exception("DB_URI_REQUIRED", 500, { message: "db.uri.required" })` when `MONGODB_URI` is missing. Now safe to do so without breaking the `ExceptionCode`-membership invariant.
- **Plan 02-08 (`safe.ts` masking)** — will introduce `SENSITIVE_PREFIXES = ["DB_", ...]` and use `DB_URI_REQUIRED` as the primary test fixture for prefix-based masking. The `DB_` prefix is now seeded in the enum.
- **Plan 02-10 (`check-foundations.ts` extension)** — will add a Phase 2 invariant block asserting `ExceptionCode.DB_URI_REQUIRED === "DB_URI_REQUIRED"`. The runtime smoke this plan ran by hand will become a permanent fixture there.

**Reminder for plan 02-05 author:** when throwing `DB_URI_REQUIRED`, pass only `{ message: "db.uri.required" }` in `details` — D-41 prohibits env values / connection strings in `Exception.details` (information disclosure mitigation per threat T-02-03-02).

**Requirement status:** DB-06 NOT closed by this plan — it closes when `MONGODB_URI` is *consumed* by `connect()` in Plan 02-05.

## Self-Check

- [x] `src/services/exception.ts` exists and contains `DB_URI_REQUIRED = "DB_URI_REQUIRED"` (verified by grep)
- [x] Commit `4c07807` exists in git history (verified by `git rev-parse --short HEAD` immediately after commit)
- [x] No accidental file deletions
- [x] All acceptance criteria gates green

## Self-Check: PASSED

---
*Phase: 02-database-mongoose*
*Completed: 2026-05-23*
