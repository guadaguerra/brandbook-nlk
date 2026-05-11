---
phase: 01-foundations-hardening
plan: 02
subsystem: infra
tags: [typescript, enum, exception-handling, conventions]

# Dependency graph
requires:
  - phase: 01-foundations-hardening
    provides: "Plan 01-01 renamed `enviroments.ts` to `environments.ts`; importers updated. Provides a clean baseline tsc/build pass for this plan."
provides:
  - "Real `enum ExceptionCode` at `src/services/exception.ts` — 19 members emitting at runtime, co-located with the `Exception` class."
  - "Real `enum DBCollection` at `src/modules/database/index.ts` — emits `USERS = \"users\"` at runtime, co-located with the `db` registry."
  - "Empty `src/types/global.d.ts` placeholder (no more `declare enum`); reserved for future ambient declarations."
  - "9 new ExceptionCode entries required by upcoming phases (auth, rate-limiting, email): INVALID_CREDENTIALS, EMAIL_NOT_VERIFIED, USER_ALREADY_EXISTS, INVALID_RESET_TOKEN, EXPIRED_RESET_TOKEN, WEAK_PASSWORD, TOKEN_INVALID, RATE_LIMITED, EMAIL_TAKEN."
  - "Updated AGENTS.md / CLAUDE.md convention: domain enums are imported explicitly from their co-located file (D-03)."
  - "Fix for PITFALLS.md Pitfall 1: `Exception.isException({ code: \"USER_NOT_FOUND\" })` now returns `true` (was `false`); `Exception.from({ code, status })` preserves the code (was silently swallowed to `INTERNAL_SERVER_ERROR`)."
affects: [phase-01-03-declare-environment-stubs, phase-01-04-fix-safe-ts, phase-02-database, phase-08-authentication, phase-05-adapters-observability]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Co-locate runtime enums next to their primary consumer (real `export enum`, not `declare enum` ambient)."
    - "Constructor accepts `ExceptionCode | keyof typeof ExceptionCode` to preserve string-literal call-site ergonomics."

key-files:
  created: []
  modified:
    - "src/services/exception.ts (added `enum ExceptionCode` with 19 members)"
    - "src/modules/database/index.ts (added `enum DBCollection`, formatting cleanup)"
    - "src/types/global.d.ts (removed both `declare enum`, kept as documented placeholder)"
    - "AGENTS.md (4 sections updated: types section, server-actions skeleton, Errores, Checklist)"
    - "CLAUDE.md (7 occurrences updated: Constraints, Naming Patterns, Component Responsibilities, Layers > types, Architectural Constraints, Error Handling, Pre-commit Checklist)"

key-decisions:
  - "Kept the constructor signature `code: ExceptionCode | keyof typeof ExceptionCode` instead of simplifying to `ExceptionCode`. Reason: preserves the string-literal ergonomics that existing call sites (`new Exception(\"WRONG_CREDENTIALS\", 401, ...)`) depend on. CONTEXT.md left this to planner discretion; the conservative choice avoids touching session/server/actions.ts (out of Plan 02 scope)."
  - "Layout A (single file `src/modules/database/index.ts`) for DBCollection co-location, not Layout B (separate `collection.ts`). Per PATTERNS.md: 'Phase 1 should NOT pre-emptively reorganize the module — pick layout A as the lowest-disturbance option.' Phase 2 (Mongoose) will reorganize the module."
  - "`src/types/global.d.ts` kept as a documented placeholder (12 lines with JSDoc + `export {}`), not deleted. Reason: avoids touching `tsconfig.json:include` patterns and provides a clear destination for future `declare global` / `declare module` declarations."
  - "Avoided literal substring `declare enum` inside the global.d.ts JSDoc comment so audit greps (`grep -rn 'declare enum' src/`) return zero matches."

patterns-established:
  - "Real runtime enum + class co-location: the enum (`ExceptionCode`) and its consumer (`Exception`) live in the same file. Mirror this for future ambient-style domain enums."
  - "Compatibility-preserving constructor: `T | keyof typeof T` lets call sites pass either the enum member or the string literal without an explicit import. Use this idiom when introducing a co-located enum to a codebase that previously relied on an ambient version."

requirements-completed: [FOUND-01, FOUND-02]

# Metrics
duration: ~15min
completed: 2026-05-10
---

# Phase 01 Plan 02: fix-enums Summary

**Real `enum ExceptionCode` (19 members) and `enum DBCollection` (1 member) co-located with their consumers, ambient `declare enum` retired — closes the silent-undefined bug in `Exception.from` / `Exception.isException` (PITFALLS.md Pitfall 1) and unblocks Phase 8 auth codes.**

## Performance

- **Duration:** ~15 min (4 task commits, first at 22:21 ART, last at 22:25 ART)
- **Started:** 2026-05-11T01:20:00Z (approx)
- **Completed:** 2026-05-11T01:35:00Z (approx)
- **Tasks:** 5 (Task 4 was read-only verification — no commit)
- **Files modified:** 5 (`src/services/exception.ts`, `src/modules/database/index.ts`, `src/types/global.d.ts`, `AGENTS.md`, `CLAUDE.md`)

## Accomplishments

- **Fixed Critical bug (PITFALLS.md Pitfall 1):** `Exception.isException({ code: "USER_NOT_FOUND" })` and `Exception.from({ code, status })` now work correctly. End-to-end verified via `bun -e` smoke test:
  - `Object.values(ExceptionCode).length === 19`
  - `DBCollection.USERS === "users"`
  - `Exception.isException({ code: "USER_NOT_FOUND" }) === true`
  - `Exception.from({ code: "USER_NOT_FOUND", status: 404 }).code === "USER_NOT_FOUND"`
- **FOUND-02 satisfied:** all 9 new ExceptionCode entries present and emitting (INVALID_CREDENTIALS, EMAIL_NOT_VERIFIED, USER_ALREADY_EXISTS, INVALID_RESET_TOKEN, EXPIRED_RESET_TOKEN, WEAK_PASSWORD, TOKEN_INVALID, RATE_LIMITED, EMAIL_TAKEN).
- **Convention update propagated to both AGENTS.md and CLAUDE.md:** the "ambient enums sin import" rule is retired; the new rule is explicit imports from co-located files. The `grep 'WITHOUT import' CLAUDE.md` check now returns 0.
- **Zero call-site modifications:** `session/server/actions.ts`, `session/store/session.ts`, `services/validate.ts` were not touched. Their string-literal usage (`new Exception("WRONG_CREDENTIALS", 401, ...)`) still typechecks because the constructor accepts `keyof typeof ExceptionCode`.

## Task Commits

Each task was committed atomically:

1. **Task 1: Co-locate real `enum ExceptionCode`** — `a66e089` (feat)
2. **Task 2: Co-locate real `enum DBCollection`** — `dadb0b5` (feat)
3. **Task 3: Empty `src/types/global.d.ts`** — `2ce4dc8` (chore)
4. **Task 4: Verify call sites still type-check** — no commit (read-only verification: tsc/build pass; no diff in `src/modules/`, `src/services/validate.ts`).
5. **Task 5: Update AGENTS.md and CLAUDE.md** — `0d9c030` (docs)

## Files Created/Modified

- `src/services/exception.ts` — Added `export enum ExceptionCode` (19 members) above the existing `ExceptionPrimitive` type. Class body, factory `Exception.from`, predicate `Exception.isException`, `toJSON`, `toString` preserved verbatim. File remains import-free.
- `src/modules/database/index.ts` — Added `export enum DBCollection { USERS = "users" }` between the `UserModel` import and the `db` registry export (Layout A). Fixed missing semicolon and added trailing comma/semicolon to align with prettier.
- `src/types/global.d.ts` — Replaced both `declare enum` declarations with a 12-line documented placeholder (JSDoc in Spanish + `export {}`).
- `AGENTS.md` — Updated 4 sections: `src/types/global.d.ts` description, server-actions pattern (Errores bullet), Errores section, Pre-commit Checklist.
- `CLAUDE.md` — Updated 7 occurrences across Constraints, Naming Patterns > Types, Pre-commit Checklist, Component Responsibilities table, Layers > types, Architectural Constraints (closed-enum bullet), Error Handling > Business errors.

## Decisions Made

- **Constructor signature unchanged.** Kept `code: ExceptionCode | keyof typeof ExceptionCode` (instead of simplifying to `code: ExceptionCode`). PATTERNS.md and CONTEXT.md left this to planner discretion. The compound form preserves the string-literal ergonomics that existing call sites depend on; simplifying would have required modifying session/server/actions.ts, which is out of Plan 02 scope.
- **Layout A for DBCollection.** Single-file (`src/modules/database/index.ts`) instead of split-file (`collection.ts`). PATTERNS.md explicitly recommended Layout A as the lowest-disturbance option for Phase 1.
- **Empty-placeholder global.d.ts.** Kept the file (with a JSDoc explaining what was retired and why) instead of deleting it. Reason: avoids touching `tsconfig.json:include` patterns; provides a documented landing zone for future `declare global { ... }` / `declare module "..." { ... }` declarations.
- **Avoided literal `declare enum` substring inside the JSDoc** so that audit greps remain zero. The phrase was rephrased to "las declaraciones ambient de enums".

## Deviations from Plan

**None — plan executed exactly as written.** All 5 tasks completed in the specified order with the specified file changes. Acceptance criteria for Tasks 1, 2, 3, and 5 passed verbatim; Task 4 (read-only verification) passed for tsc and build.

## Issues Encountered

- **`bun lint` exits with 7 errors, but ALL are pre-existing and documented as out-of-scope.** The errors live in:
  - `src/services/safe.ts` (3 `any` errors at lines 4, 16) — scope of Plan 01-04 per CONTEXT.md D-21.
  - `src/services/serialize.ts` (1 `any` at line 35) — explicitly deferred in CONTEXT.md "Deferred Ideas — Tightening adicional de `serialize.ts` types".
  - `src/services/validate.ts` (1 `any` at line 14) — scope of Plan 01-04+.
  - `src/modules/session/components/session-provider.tsx` (2 `react-hooks/refs` errors at lines 14, 16) — pre-existing React 19 ref-during-render warnings; not flagged by Phase 1 plans, will be addressed when session-provider is touched in Phase 8 or earlier.
  - Verified pre-existence: `git stash` showed no local changes to stash before this plan started; the same 7 errors were already present in `c62a18f` (Plan 01-01 final commit). Plan 01-01's SUMMARY explicitly documented them as out-of-scope.
- **`grep -c 'declare enum' src/types/global.d.ts` initial result of 1 caught a false positive in the new JSDoc prose.** Rephrased the comment to avoid the literal substring; final result is 0. This is a docs-only adjustment, not a deviation from the plan.

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- **Wave 2 plans (01-03, 01-04) unblocked.** Plan 01-03 (declare-environment-stubs) does not depend on enum work. Plan 01-04 (fix-safe-ts) will additionally fix the 4 `any`-type errors in `src/services/safe.ts` and the related concerns in `serialize.ts` / `validate.ts`, which will resolve the 5 pre-existing lint errors documented above.
- **Phase 8 (Authentication) prerequisite codes available.** All 9 new ExceptionCode entries (INVALID_CREDENTIALS, EMAIL_NOT_VERIFIED, USER_ALREADY_EXISTS, INVALID_RESET_TOKEN, EXPIRED_RESET_TOKEN, WEAK_PASSWORD, TOKEN_INVALID, RATE_LIMITED, EMAIL_TAKEN) emit at runtime and are importable from `@/services/exception`.
- **Phase 2 (Mongoose) prerequisite emit available.** `DBCollection.USERS === "users"` works at runtime. Phase 2's Mongoose models can use the enum directly when defining collection names.
- **Plan 08 smoke check (D-22) ready.** When that plan creates `scripts/check-foundations.ts`, all 4 assertions it needs to make are already validated by the inline `bun -e` smoke run executed in this plan's final verification step.

## Self-Check: PASSED

- `src/services/exception.ts` exists with `export enum ExceptionCode` (verified: grep returns 1).
- `src/modules/database/index.ts` exists with `export enum DBCollection` (verified: grep returns 1).
- `src/types/global.d.ts` exists; `grep -rn 'declare enum' src/` returns 0.
- All 9 new codes verified by grep (each returns 1).
- `npx tsc --noEmit` exits 0.
- `bun run build` exits 0.
- All 4 task commits found via `git log --oneline`: `a66e089`, `dadb0b5`, `2ce4dc8`, `0d9c030`.
- AGENTS.md / CLAUDE.md no longer co-occur `ExceptionCode` with `src/types/global.d.ts`; `grep 'WITHOUT import' CLAUDE.md` returns 0.
- Runtime smoke (via `bun -e`): `Object.values(ExceptionCode).length === 19`, `DBCollection.USERS === "users"`, `Exception.isException({ code: "USER_NOT_FOUND" }) === true`, `Exception.from({ code: "USER_NOT_FOUND", status: 404 }).code === "USER_NOT_FOUND"`.

---
*Phase: 01-foundations-hardening*
*Completed: 2026-05-10*
