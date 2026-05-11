---
phase: 01-foundations-hardening
plan: 03
subsystem: infra
tags: [next, typescript, env-vars, process-env, constants]

# Dependency graph
requires:
  - phase: 01-foundations-hardening
    provides: "src/constants/environments.ts (renamed by Plan 01-01) acting as the single-source process.env reader."
provides:
  - "MONGODB_URI exported as `process.env.MONGODB_URI` for Phase 2 (DB-06)."
  - "SESSION_SECRET exported as `process.env.SESSION_SECRET` for Phase 8 (AUTH-10)."
  - "EMAIL_DRIVER exported as `process.env.EMAIL_DRIVER` for Phase 5 (ADPT-02)."
  - "UPLOAD_DRIVER exported as `process.env.UPLOAD_DRIVER` for Phase 5 (ADPT-04)."
  - "THEME_STORAGE exported as `process.env.THEME_STORAGE` for Phase 4 (THEME-05)."
affects: [phase-02-database, phase-04-theming, phase-05-adapters, phase-08-authentication]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Env stub pattern: `export const X = process.env.X` with no throw/default — consumer phase decides validation policy (D-14)."

key-files:
  created: []
  modified:
    - src/constants/environments.ts

key-decisions:
  - "THEME_STORAGE placed in `src/constants/environments.ts` (not `index.ts`) per PLAN verbatim target — D-14 lists it among env-derived stubs; the runtime override is an env var, derived constants in `index.ts` are unaffected."
  - "Zero JSDoc on the new exports (the file already carries no JSDoc); the 3-line Spanish comment block above the stubs documents intent — when/why throw or default are deferred to consumer phases."
  - "No `LOCALE_STORAGE` added (RESEARCH.md mentioned it but CONTEXT.md D-14 omits it; next-intl default cookie is sufficient until Phase 3 asserts otherwise) — scope discipline."

patterns-established:
  - "Phase 1 env stubs follow `export const NAME = process.env.NAME;` shape verbatim, mirroring the pre-existing `NODE_ENV` export — no fallback string, no validation, no throw."
  - "Inline trailing comment `// Phase N (REQ-ID)` documents the downstream consumer phase + requirement ID, enabling backwards traceability when those phases consume the export."

requirements-completed: []

# Metrics
duration: ~2min
completed: 2026-05-11
---

# Phase 1 Plan 3: declare-environment-stubs Summary

**5 env var stubs (`MONGODB_URI`, `SESSION_SECRET`, `EMAIL_DRIVER`, `UPLOAD_DRIVER`, `THEME_STORAGE`) added to `src/constants/environments.ts` as `export const X = process.env.X` so Phases 2/4/5/8 inherit identifiers without growing the `process.env` audit surface.**

## Performance

- **Duration:** ~2 min
- **Started:** 2026-05-11T01:30:58Z
- **Completed:** 2026-05-11T01:32:12Z
- **Tasks:** 1
- **Files modified:** 1

## Accomplishments

- Five new exports declared with the established shape (`export const X = process.env.X`) — no validation, no fallback, no throw, in line with D-14's "decision deferred to consumer".
- Single-source `process.env` invariant preserved: `grep -rn 'process.env' src/` still yields hits exclusively inside `src/constants/environments.ts`.
- `npx tsc --noEmit` and `bun run build` exit `0` — typing remains strict and the production build is green.
- Pre-existing exports (`NODE_ENV`, `APP_NAME`) preserved verbatim; the new block sits below them with a 3-line Spanish comment header that documents the deferred validation policy.

## Task Commits

1. **Task 1: Add five env var stubs to `src/constants/environments.ts`** — `284efca` (feat)

## Files Created/Modified

- `src/constants/environments.ts` — added MONGODB_URI / SESSION_SECRET / EMAIL_DRIVER / UPLOAD_DRIVER / THEME_STORAGE exports + 3-line intent comment.

## Decisions Made

- **THEME_STORAGE location:** kept in `environments.ts` (not promoted to `src/constants/index.ts`) because D-14 lists it as an env-driven stub and its value is sourced from `process.env.THEME_STORAGE`. `index.ts` is reserved for *derived* constants (template-string composition like `SESSION_STORAGE = ${APP_NAME}:auth:token`); plain env reads belong in `environments.ts`. Phase 4 can build a derived `THEME_COOKIE_NAME = THEME_STORAGE || "${APP_NAME}:theme"` on top of this stub if/when it needs a default.
- **No JSDoc on the new exports:** the file pattern (zero JSDoc) is preserved. Intent lives in the 3-line comment block above the stubs and the inline `// Phase N (REQ-ID)` trailing comments.
- **Scope discipline — no `LOCALE_STORAGE`:** RESEARCH.md mentioned it for Phase 1 but CONTEXT.md D-14 omitted it deliberately. Adding it now would be spec creep; Phase 3 can add it if next-intl's default cookie proves insufficient.

## Deviations from Plan

None — plan executed exactly as written.

## Issues Encountered

- **Lint baseline (pre-existing):** `bun lint` reports 7 errors across `session-provider.tsx`, `safe.ts`, `serialize.ts`, `validate.ts:14`. All four files are outside this plan's scope and pre-date the change (already documented in Plan 01-01's summary as Plan 01-04 territory). Scope boundary rule applied: no auto-fix on unrelated files.
- **Acceptance criterion `grep -c 'process\.env' === 7`:** the file actually shows `8` because the plan-mandated *comment* block contains the literal text `"read directo de process.env"`. The PLAN's verbatim target block (lines 86-98 of `01-03-declare-environment-stubs-PLAN.md`) explicitly includes this comment text, so the grep heuristic is at odds with the plan's own source of truth. The security-critical assertion — zero `process.env` *reads* outside this file (`grep -rn 'process.env\.' src/ | grep -v environments\.ts` → 0 matches) — passes. Treated as a heuristic conflict, not a deviation; verbatim target wins.

## User Setup Required

None — no external services configured; the new vars are stubs only and consumer phases will document their `.env.example` entries when they wire usage.

## Next Phase Readiness

- **Wave 2 partner ready:** Plan 01-04 (fix-safe-ts) remains unblocked and will independently address the 7 pre-existing lint errors.
- **Wave 3 readiness (Plan 01-05):** the 5 stub identifiers now exist at `@/constants/environments`; Phase 2/4/5/8 plans can import them without growing `process.env` reads.
- **No new blockers:** zero new typescript / build issues introduced.

## Self-Check: PASSED

- **File exists:** `src/constants/environments.ts` — FOUND
- **Commit exists:** `284efca` — FOUND in `git log` (HEAD)
- **Required exports present** (each `grep -c '^export const X = process.env'` returned `1`):
  - `NODE_ENV` (preserved)
  - `APP_NAME` (preserved)
  - `MONGODB_URI` (new)
  - `SESSION_SECRET` (new)
  - `EMAIL_DRIVER` (new)
  - `UPLOAD_DRIVER` (new)
  - `THEME_STORAGE` (new)
- **`grep -c 'LOCALE_STORAGE' src/constants/environments.ts`** → `0` (no spec creep).
- **`process.env` outside this file:** `grep -rn 'process\.env\.' src/ --include='*.ts' --include='*.tsx' | grep -v environments.ts` → 0 matches.
- **`npx tsc --noEmit`** → exit 0.
- **`bun run build`** → exit 0 (`✓ Compiled successfully`).

---
*Phase: 01-foundations-hardening*
*Completed: 2026-05-11*
