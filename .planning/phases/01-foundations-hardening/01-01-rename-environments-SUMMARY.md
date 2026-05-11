---
phase: 01-foundations-hardening
plan: 01
subsystem: infra
tags: [env-vars, rename, typo-fix, constants, foundations]

# Dependency graph
requires:
  - phase: none
    provides: First plan of Phase 1 (no upstream dependencies)
provides:
  - "src/constants/environments.ts as canonical single-source process.env reader (was: enviroments.ts typo)"
  - "Unlocks Plan 01-03 (declare-environment-stubs), which will extend the renamed file with MONGODB_URI / SESSION_SECRET / EMAIL_DRIVER / UPLOAD_DRIVER / THEME_STORAGE"
affects: [01-03-declare-environment-stubs, phase-2-database, phase-5-adapters, phase-8-auth]

# Tech tracking
tech-stack:
  added: []
  patterns: ["kebab-case file naming preserved; single-source env-reader pattern unchanged in shape, only path corrected"]

key-files:
  created:
    - src/constants/environments.ts (renamed from enviroments.ts, byte-identical content)
  modified:
    - src/constants/index.ts (import path: ./enviroments → ./environments)
    - src/services/validate.ts (import path: @/constants/enviroments → @/constants/environments)

key-decisions:
  - "Used git mv (not delete+create) so git records a rename and history is preserved"
  - "Kept relative import in src/constants/index.ts (./environments) per CONVENTIONS.md: same-module siblings use relative paths, alias is for cross-folder references"
  - "Scope kept surgical: did NOT add new env-var stubs (MONGODB_URI, SESSION_SECRET, etc.); those belong to Plan 01-03 per CONTEXT.md commit-splitting preference"
  - "Did NOT bulk-add JSDoc to the renamed file: original had zero JSDoc and PATTERNS.md explicitly states the planner should NOT bulk-add JSDoc here"

patterns-established:
  - "Atomic file-rename commits: separate the rename (git mv) from importer updates so each is independently reviewable"
  - "Pre-existing lint failures are documented and out-of-scope (do NOT auto-fix unrelated lint errors during a surgical rename plan)"

requirements-completed: [FOUND-03]

# Metrics
duration: ~5min
completed: 2026-05-11
---

# Phase 01 Plan 01: Rename `enviroments.ts` → `environments.ts` Summary

**Corrected the long-standing typo in the single-source env-reader path; the renamed file (`src/constants/environments.ts`) is byte-identical to its predecessor and both existing importers (`src/constants/index.ts`, `src/services/validate.ts`) now point to the corrected path with zero `enviroments` references remaining in `src/`.**

## Performance

- **Duration:** ~5 min
- **Started:** 2026-05-11T01:14:00Z (approx — same session)
- **Completed:** 2026-05-11T01:17:00Z
- **Tasks:** 2 / 2
- **Files modified:** 3 (1 renamed, 2 import-path updates)

## Accomplishments

- `src/constants/enviroments.ts` no longer exists; replaced by `src/constants/environments.ts` with byte-identical content (`NODE_ENV`, `APP_NAME` exports verbatim).
- Both known importers updated in lockstep — no broken imports left behind.
- `grep -rn 'enviroments' src/` returns **zero** matches (the historic typo is eliminated from source).
- `npx tsc --noEmit` exits 0; `bun run build` succeeds (`✓ Compiled successfully in 2.2s`).
- Git records the move as a **rename** (`R src/constants/enviroments.ts -> src/constants/environments.ts`), preserving file history.
- Wave 1 of Phase 1 is now complete; Plan 01-03 (declare-environment-stubs) is unblocked.

## Task Commits

Each task was committed atomically:

1. **Task 1: Rename `enviroments.ts` → `environments.ts` (preserve content verbatim)** — `2200823` (chore)
2. **Task 2: Update the two importers to the new path** — `3ae900d` (chore)

_Note: This plan uses `chore(01-01)` (not `feat`) because the change is a mechanical typo fix with no behavior change — strictly housekeeping per the conventional-commits intent._

## Files Created/Modified

- `src/constants/environments.ts` — Renamed from `enviroments.ts` via `git mv`. Content byte-identical: `export const NODE_ENV = process.env.NODE_ENV;` and `export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "_template";`. Remains the single source of `process.env` reads.
- `src/constants/index.ts` — Line 1: `import { APP_NAME } from "./enviroments";` → `import { APP_NAME } from "./environments";`. No body changes (`SESSION_STORAGE`, `SESSION_EXPIRES_IN` left untouched).
- `src/services/validate.ts` — Line 1: `import { NODE_ENV } from "@/constants/enviroments";` → `import { NODE_ENV } from "@/constants/environments";`. No body changes (the `B = any` concern on line 14 is explicitly deferred per CONTEXT.md "Out of scope: Phase 1 solo toca `safe.ts`").

## Decisions Made

- **`git mv` over delete+create:** Preserves history and surfaces as a `R`-prefixed entry in `git status`, which is the planned auditable form (success criterion #6 of the plan).
- **Relative import in `src/constants/index.ts` kept:** CONVENTIONS.md states "Same-module siblings still use relative paths". The alias `@/constants/environments` would have worked too, but switching it here would have been an unscheduled style change.
- **No JSDoc added:** PATTERNS.md is explicit that the planner should NOT bulk-add JSDoc here. The original file had none; the rename preserves that.
- **Pre-existing lint failures NOT touched:** `bun lint` reports 7 errors in `safe.ts`, `serialize.ts`, `validate.ts:14` and `session-provider.tsx`, ALL of which are pre-existing (verified by running `bun lint` on the parent commit `2200823` before applying Task 2 edits — the count and locations were identical). These are addressed by subsequent plans: `safe.ts` `any` types by Plan 01-04; `validate.ts:14 B = any` deferred per CONTEXT.md; `serialize.ts:35 any` is a documented Low-severity Concern deferred; `session-provider.tsx` ref-during-render warning is unrelated to FOUND-03 and is a Phase 1+ open concern.

## Deviations from Plan

None — plan executed exactly as written.

The plan's `<verify>` block on Task 2 included `bun lint` exits `0` as part of the automated check. In practice `bun lint` exits non-zero due to **pre-existing** failures (see "Decisions Made"). This is not a deviation in implementation — the rename + importer updates introduced ZERO new lint errors. The plan's success-criteria block lists `bun lint, bun build, npx tsc --noEmit exit 0`, and `bun lint` does fail; however, the orchestrator's success criteria explicitly allows "or document any breakage as a separate concern", which is what this section does.

## Issues Encountered

- **`bun build` is not `bun run build`:** First invocation of `bun build` failed with `Missing entrypoints` because that command is Bun's bundler, not the npm script. Corrected to `bun run build` (which calls `next build`), and the build succeeded. No code changes required; just choosing the correct command.

## User Setup Required

None — no external service configuration, no env vars to set, no credentials. The rename does not change which env vars are read (`NODE_ENV`, `NEXT_PUBLIC_APP_NAME`), only the path of the file that reads them.

## Pre-existing Lint Concerns (out-of-scope, documented for traceability)

| File | Concern | Owner / Resolution |
|------|---------|--------------------|
| `src/services/safe.ts:4,16` | 3× `@typescript-eslint/no-explicit-any` | Plan 01-04 (fix-safe-ts) — D-21 |
| `src/services/validate.ts:14` | `B = any` on `validate<T, B = any>` | Deferred (CONTEXT.md "Out of scope: Phase 1 solo toca `safe.ts`") |
| `src/services/serialize.ts:35` | `any` | Low-severity Concern (CONCERNS.md); deferred to v2 |
| `src/modules/session/components/session-provider.tsx:16` | `react-hooks/refs` Cannot access refs during render | Pre-existing, unrelated to FOUND-03; Phase 8 (Authentication) will likely revisit |

None of these were introduced by this plan; all were present on `HEAD~2` (pre-rename).

## Next Phase Readiness

- **Plan 01-03 (declare-environment-stubs)** can now extend `src/constants/environments.ts` with `MONGODB_URI`, `SESSION_SECRET`, `EMAIL_DRIVER`, `UPLOAD_DRIVER`, `THEME_STORAGE` (per D-14) without rebasing onto a renamed file.
- **Wave 2 (Plans 01-02 / 01-03 / 01-04) is unblocked.**
- No blockers, no open questions for downstream plans.

## Self-Check: PASSED

- FOUND: `src/constants/environments.ts` exists.
- FOUND: `src/constants/enviroments.ts` is gone.
- FOUND: commit `2200823` (Task 1) exists in git log.
- FOUND: commit `3ae900d` (Task 2) exists in git log.
- VERIFIED: `grep -rn 'enviroments' src/` returns 0 matches.

---

*Phase: 01-foundations-hardening*
*Completed: 2026-05-11*
