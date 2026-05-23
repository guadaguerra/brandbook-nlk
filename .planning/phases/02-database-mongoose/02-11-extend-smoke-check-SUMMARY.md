---
phase: 02-database-mongoose
plan: 11
subsystem: testing
tags: [smoke-check, masking, serialize, objectid, weakset, db-uri-required, audit, regression]

# Dependency graph
requires:
  - phase: 01-foundation
    provides: "scripts/check-foundations.ts (Plan 01-08) — 25 Phase 1 assertions; assert() helper; logger-based OK/FAIL output"
  - phase: 02-database-mongoose/03
    provides: "ExceptionCode.DB_URI_REQUIRED enum entry (emits in runtime)"
  - phase: 02-database-mongoose/07
    provides: "safe() masking via SENSITIVE_PREFIXES (DB_, INFRA_, ...) + status >= 500 heuristic; serialize() ObjectId duck-type via toHexString; serialize() WeakSet cycle-guard"
provides:
  - "Smoke-check regression net for Phase 2 invariants — 37 assertions total (25 Phase 1 + 12 Phase 2)"
  - "Mongo-not-required smoke (no connect() call) — runs in-process via duck-typed fixtures"
  - "Live runtime documentation of the masking contract — readable via `bun run check:foundations`"
affects:
  - "Phase 3 (i18n) — `errors.internal` key referenced; translator must keep contract"
  - "Phase 10 (testing) — Vitest migration target for these assertions (TEST-02)"
  - "Phase 11 (devx) — Husky pre-commit wiring will gate merges on `bun run check:foundations` (DEVX-02)"

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Smoke-check assertions for masking heuristics use rigged Exception throws to exercise safe()'s branches without a real Next request context"
    - "Async assertions at top-level (Bun ESM supports top-level await)"
    - "Duck-typed fixtures (`{ toHexString, toString }`) to exercise serialize() without importing mongoose into services/ (boundary-respecting)"

key-files:
  created: []
  modified:
    - "scripts/check-foundations.ts (+52 lines: 2 imports + 6 new assertion blocks / 12 new OK lines)"

key-decisions:
  - "Cycle assertion uses try/catch + boolean flag to assert 'did not throw' (the only way to differentiate 'returned null gracefully' from 'overflowed the stack')"
  - "Each safe() invocation uses `Promise<never>` annotation on the inner async function so the SafeResult<T> generic resolves cleanly (avoids `Serialized<void>` narrowing issues)"
  - "Final log line stays 'All foundations checks passed.' — no explicit count to avoid drift; count is implicit via OK line tally"

patterns-established:
  - "Phase-end smoke extensions append new numbered sections (`// 6. Phase 2 ...`) AFTER prior phase's last block; never refactor prior assertions"

requirements-completed: [DB-03, DB-06]

# Metrics
duration: 2min
completed: 2026-05-22
---

# Phase 2 Plan 11: Extend Smoke Check Summary

**Phase 2 acceptance criteria from CONTEXT D-42 wired into `scripts/check-foundations.ts` — 12 new runtime assertions covering DB_URI_REQUIRED enum emit, serialize() ObjectId duck-type, serialize() WeakSet cycle-guard, safe() masking on sensitive prefix + 5xx, and safe() passthrough on 4xx non-sensitive codes.**

## Performance

- **Duration:** 2 min
- **Started:** 2026-05-23T02:33:53Z
- **Completed:** 2026-05-23T02:35:17Z
- **Tasks:** 1
- **Files modified:** 1

## Accomplishments

- Extended `scripts/check-foundations.ts` with 6 Phase 2 assertion blocks: DB_URI_REQUIRED emit (plan 02-03), serialize ObjectId duck-type (plan 02-07), serialize cycle-guard (plan 02-07), safe masking of DB_* + 5xx (D-42), safe passthrough of INVALID_CREDENTIALS (D-42), safe passthrough of USER_NOT_FOUND (D-42).
- Total runtime assertions: 25 → 37 (12 new OK lines).
- All four quality gates green: `npx tsc --noEmit` (0), `bun lint` (clean), `bun run check:foundations` (37 OK lines, exit 0), `bun run build` (compiled successfully in 2.4s).
- Smoke remains Mongo-not-required — every new assertion uses duck-typed fixtures or rigged `Exception` throws, runs in-process without `connect()`.

## Assertion Count Delta

| Phase    | Before plan 02-11 | After plan 02-11 |
| -------- | ----------------- | ---------------- |
| Phase 1  | 25 OK lines       | 25 OK lines (unchanged) |
| Phase 2  | 0                 | 12 OK lines      |
| **Total** | **25**           | **37**           |

## New Assertion Messages (12 OK lines)

1. `Phase 2 (D-25) — ExceptionCode.DB_URI_REQUIRED declarado en runtime`
2. `Phase 2 (DB-03) — serialize() detecta ObjectId via toHexString() y devuelve el string`
3. `Phase 2 (DB-03) — serialize() tolera referencias cíclicas (WeakSet)`
4. `Phase 2 (D-42) — safe() devolvió error envelope cuando se lanzó DB_URI_REQUIRED`
5. `Phase 2 (D-42) — safe() enmascara DB_URI_REQUIRED → INTERNAL_SERVER_ERROR`
6. `Phase 2 (D-42) — masked error status === 500`
7. `Phase 2 (D-42) — masked error details.message === "errors.internal" (Phase 3 traducirá)`
8. `Phase 2 (D-42) — masked envelope's data slot is null`
9. `Phase 2 (D-42) — safe() deja pasar INVALID_CREDENTIALS sin enmascarar`
10. `Phase 2 (D-42) — INVALID_CREDENTIALS status preservado === 401`
11. `Phase 2 (D-42) — safe() deja pasar USER_NOT_FOUND sin enmascarar`
12. `Phase 2 (D-42) — USER_NOT_FOUND status preservado === 404`

## Quality Gate Confirmation

| Gate                       | Command                       | Result        |
| -------------------------- | ----------------------------- | ------------- |
| TypeScript                 | `npx tsc --noEmit`            | exit 0        |
| Lint                       | `bun lint`                    | clean (only pre-existing `boundaries/element-types` deprecation warnings — out of scope) |
| Smoke check                | `bun run check:foundations`   | exit 0, 37 OK lines |
| Build                      | `bun run build`               | Compiled successfully in 2.4s; static pages 4/4 |

## Task Commits

1. **Task 1: Extend `scripts/check-foundations.ts` with 6 Phase 2 assertions** — `93f595a` (feat)

**Plan metadata:** _to be added by final commit_ (docs: complete plan)

## Files Created/Modified

- `scripts/check-foundations.ts` — Added `safe` + `serialize` imports; appended 6 new assertion blocks (sections // 6 through // 11) BEFORE the trailing `logger.info("All foundations checks passed.")`. Phase 1 structure preserved verbatim.

## Decisions Made

- **`Promise<never>` annotation on safe-throw fixtures:** without it, TS infers `Promise<void>` on the inner fn and `SafeResult<void>` complicates narrowing. With `Promise<never>` the data slot is `Serialized<never>` and the assertions read cleanly.
- **Cycle assertion via try/catch boolean:** distinguishes "graceful null return" from "stack overflow" — the only meaningful way to assert "did not throw" in a smoke-check context.
- **Duck-typed ObjectId literal vs. real mongoose ObjectId:** services/ cannot import mongoose (eslint-plugin-boundaries blocks `services → modules`). The fixture `{ toHexString: () => "abc123", toString: () => "abc123" }` matches the BSON ObjectId surface that `looksLikeObjectId` checks. Real-ObjectId path is covered by plan 02-10's manual seed (mongosh end-to-end).
- **Bun top-level await is stable** in current Bun versions; the smoke does NOT need an `async function main()` wrapper. If Bun regresses, the executor adapts (documented in plan text).

## Deviations from Plan

None — plan executed exactly as written. All grep gates passed verbatim, all quality gates green on first run.

## Issues Encountered

None.

## User Setup Required

None — no external service configuration required. The smoke check runs in-process; Phase 2's MongoDB integration was already gated to the seed script (plan 02-10) and is not exercised here.

## Next Phase Readiness

**Phase 2 complete — `tsc + lint + check:foundations + build` all green; `db.Users` is a Mongoose Model; masking + serialize upgrade landed; seed available via `bun run seed` after docker compose.**

- All 11 Phase 2 plans executed and committed.
- The smoke check is the portable regression net until Phase 10's Vitest migration (TEST-02).
- Phase 11's Husky integration (DEVX-02) can now gate pre-commit on `bun run check:foundations` exit code.
- Phase 3 (i18n) inherits the `"errors.internal"` key as the masked-message contract — translator must keep it.

## Self-Check: PASSED

- File `scripts/check-foundations.ts`: FOUND (modified, +52 lines).
- Commit `93f595a` for Task 1: FOUND via `git log`.
- Smoke check exit 0 with 37 OK lines: verified.
- All four quality gates green: verified.

---
*Phase: 02-database-mongoose*
*Plan: 11*
*Completed: 2026-05-22*
