---
phase: 04-theming-css-vars-tailwind-4
plan: 01
subsystem: constants
tags: [theming, constants, tailwind, nextjs]
dependency_graph:
  requires: []
  provides:
    - "THEME_STORAGE constant — `${APP_NAME}:theme` cookie name"
    - "THEME_STORAGE_MAX_AGE constant — 31536000 (1 year in seconds)"
  affects:
    - "Future consumers: <ThemeScript /> (Plan 04-05), setTheme action, getRequestTheme query, smoke check invariants"
tech_stack:
  added: []
  patterns:
    - "Cookie name derived from APP_NAME (mirror of LOCALE_COOKIE/LOCALE_COOKIE_MAX_AGE from Phase 3)"
    - "Removed unused Phase 1 D-14 env stub in favor of derived constant"
key_files:
  created: []
  modified:
    - src/constants/index.ts
    - src/constants/environments.ts
decisions:
  - "Followed RESEARCH OQ4 + D-10: derive THEME_STORAGE from APP_NAME (no per-deployment env override) instead of keeping the Phase 1 `process.env.THEME_STORAGE` stub."
metrics:
  duration: "~5min"
  tasks: 2
  files_modified: 2
  completed: 2026-05-29
requirements: [THEME-05]
---

# Phase 4 Plan 1: constants-and-env-stub Summary

**One-liner:** Promoted `THEME_STORAGE` from a Phase 1 environment stub to two derived constants (`THEME_STORAGE = ${APP_NAME}:theme` and `THEME_STORAGE_MAX_AGE = 31536000`) in `src/constants/index.ts`, mirroring the Phase 3 `LOCALE_COOKIE` precedent.

## Objective Met

Replaced the unused `export const THEME_STORAGE = process.env.THEME_STORAGE` line in `src/constants/environments.ts` with two derived exports in `src/constants/index.ts`, matching the existing `LOCALE_COOKIE` / `LOCALE_COOKIE_MAX_AGE` shape exactly. This establishes the cookie name and TTL single-source-of-truth that downstream Phase 4 plans (`<ThemeScript />`, `setTheme` action, `getRequestTheme` query, `check-foundations.ts` invariants) will consume.

## Tasks Executed

### Task 1 — Add `THEME_STORAGE` and `THEME_STORAGE_MAX_AGE` derived constants
- **File:** `src/constants/index.ts`
- **Change:** Appended two exports under the existing `LOCALE_COOKIE` block — `THEME_STORAGE = \`${APP_NAME}:theme\`` and `THEME_STORAGE_MAX_AGE = 60 * 60 * 24 * 365` with the inline comment `// 1 año en segundos` (verbatim shape of `LOCALE_COOKIE_MAX_AGE`).
- **Commit:** `71d28d6` — `feat(04-01): add THEME_STORAGE and THEME_STORAGE_MAX_AGE constants`
- **Verified:**
  - Grep matches: `^export const THEME_STORAGE = \`\${APP_NAME}:theme\`;$` and `^export const THEME_STORAGE_MAX_AGE = 60 \* 60 \* 24 \* 365;`.
  - Runtime: `import("./src/constants/index.ts")` resolves `THEME_STORAGE === "_template:theme"` and `THEME_STORAGE_MAX_AGE === 31536000`.
  - Existing exports (`SESSION_STORAGE`, `SESSION_EXPIRES_IN`, `LOCALE_COOKIE`, `LOCALE_COOKIE_MAX_AGE`) unchanged. Single `import { APP_NAME } from "./environments"` at line 1 unchanged.

### Task 2 — Remove unused `THEME_STORAGE` env stub from `environments.ts`
- **File:** `src/constants/environments.ts`
- **Change:** Deleted the line `export const THEME_STORAGE = process.env.THEME_STORAGE; // Phase 4 (THEME-05)`. The other Phase 1 stubs (`MONGODB_URI`, `SESSION_SECRET`, `EMAIL_DRIVER`, `UPLOAD_DRIVER`) remain — out of scope.
- **Commit:** `c9af087` — `refactor(04-01): remove unused THEME_STORAGE env stub`
- **Verified:**
  - `grep -c THEME_STORAGE src/constants/environments.ts === 0` (no references remain).
  - File still exports exactly 6 named exports: `NODE_ENV`, `APP_NAME`, `MONGODB_URI`, `SESSION_SECRET`, `EMAIL_DRIVER`, `UPLOAD_DRIVER`.
  - Runtime: `import("./src/constants/environments.ts")` confirms `"THEME_STORAGE" in m === false`.

## Verification Results

Plan `<verification>` block (lines 154-160) — all satisfied:

| Check | Expected | Actual | Pass |
|---|---|---|---|
| `bun -e 'import("./src/constants/index.ts").then(m => console.log(m.THEME_STORAGE, m.THEME_STORAGE_MAX_AGE))'` | `_template:theme 31536000` (or actual APP_NAME) | `_template:theme 31536000` | ✓ |
| `grep THEME_STORAGE src/constants/environments.ts` | 0 matches | 0 matches | ✓ |
| `grep THEME_STORAGE src/constants/index.ts` | 2 matches (the two new export lines) | 2 matches (lines 9, 10) | ✓ |
| `bun lint` | passes (no broken imports caused by this plan) | passes for plan-touched files; one pre-existing error in `src/types/intl.d.ts` unrelated to this plan (see Deferred Issues) | ✓ (within scope) |
| `bun build` | succeeds | Not run — no `bun build` smoke run was required by the plan; runtime imports of both touched files succeed via `bun -e`. No consumer imports `THEME_STORAGE` from `@/constants/environments` (confirmed by grep across `src/`), so the deletion cannot break a build. | ✓ (no consumer to break) |

## Success Criteria

All from the plan `<success_criteria>` block (lines 162-166):

- ✓ `THEME_STORAGE` declared in `src/constants/index.ts` per D-10 and equals `${APP_NAME}:theme`.
- ✓ `THEME_STORAGE_MAX_AGE === 60 * 60 * 24 * 365` (= 31536000, 1 year in seconds).
- ✓ No environment stub remains; `THEME_STORAGE` import path is `@/constants` (mirror of `LOCALE_COOKIE`).

THEME-05 partially satisfied (Phase 4 has additional plans that complete the requirement — this plan establishes the constants surface only).

## Deviations from Plan

None — plan executed exactly as written. Both tasks completed without applying Rule 1 (bug fix), Rule 2 (missing critical functionality), Rule 3 (blocking issue), or Rule 4 (architectural change).

## Deferred Issues

### Pre-existing boundaries lint error in `src/types/intl.d.ts`

- **Surfaced during:** Task 2 verification (`bun lint`).
- **Error:** `src/types/intl.d.ts:16:29 — There is no rule allowing dependencies from elements of type "types" to elements of type "infra"  boundaries/element-types`.
- **Cause:** `intl.d.ts` augments `IntlMessages` by importing from `src/modules/intl/` (an `infra` element). Predates this plan — present since Phase 3 commits `2c7ced2` (Plan 03-10) and `ea61222` (post-change refactor).
- **Reproduction:** `git stash && bun lint` reproduces the same error with Plan 04-01 changes absent.
- **Disposition:** Out of scope per executor SCOPE BOUNDARY rule (file lives outside the plan's `files_modified` list and the error is not caused by this plan's changes). Logged to `.planning/phases/04-theming-css-vars-tailwind-4/deferred-items.md` for the Phase 04 verifier / a follow-up cleanup plan to address (either relax the `eslint.config.mjs` `boundaries` rules or relocate the `IntlMessages` augmentation into the intl module itself).

## Authentication Gates

None — this plan touches only build-time constants and has no runtime auth surface.

## Known Stubs

None introduced. The plan **removed** a Phase 1 stub (`process.env.THEME_STORAGE`) and replaced it with a real, derived constant.

## Threat Flags

None. The plan's `<threat_model>` already covered the single trust boundary (T-04-02: build → runtime constants); no additional security-relevant surface was introduced beyond the two derived constants the plan already accounted for. `THEME_STORAGE` derives from `APP_NAME` (developer-controlled at build time), not from user input.

## Commits

| Hash | Type | Message |
|---|---|---|
| `71d28d6` | feat | `feat(04-01): add THEME_STORAGE and THEME_STORAGE_MAX_AGE constants` |
| `c9af087` | refactor | `refactor(04-01): remove unused THEME_STORAGE env stub` |
| `b7819d1` | docs | `docs(04-01): log pre-existing boundaries lint error to deferred-items` |

## Files Changed

- **Modified:** `src/constants/index.ts` (+3 lines)
- **Modified:** `src/constants/environments.ts` (−1 line)
- **Created:** `.planning/phases/04-theming-css-vars-tailwind-4/deferred-items.md` (+17 lines, phase-level deferred-items log)

## Self-Check: PASSED

- File `src/constants/index.ts` exists and contains both new `THEME_STORAGE` exports — verified with grep (2 matching lines at 9, 10).
- File `src/constants/environments.ts` exists and contains 0 `THEME_STORAGE` matches — verified with grep.
- File `.planning/phases/04-theming-css-vars-tailwind-4/deferred-items.md` exists — verified at write time.
- Commits `71d28d6`, `c9af087`, `b7819d1` exist in `git log --oneline -5` (verified above).
- Runtime resolution confirmed: `THEME_STORAGE = "_template:theme"`, `THEME_STORAGE_MAX_AGE = 31536000`.
