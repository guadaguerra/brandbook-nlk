---
phase: 04-theming-css-vars-tailwind-4
plan: 02
subsystem: theming
tags: [theming, scaffold, zod, types, infra-module]

requires:
  - phase: 03-internationalization-cookie-based-no-url-routing
    provides: "intl module mirror (constants/locales.ts, types/locale.ts, server/validator.ts) — exact analog cloned with theme renames per D-19"
provides:
  - "THEME_MODES readonly tuple (single source of truth for theme enum across validator, Mongoose schema, provider, toggle, inline script)"
  - "ThemeMode literal union (typeof THEME_MODES)[number]"
  - "DEFAULT_THEME = 'system' constant with explicit ThemeMode annotation"
  - "SetThemeBody zod schema + inferred type sharing the same export name"
  - "Empty src/modules/theme/interfaces/index.ts placeholder per src/modules/AGENTS.md per-module convention"
affects: [04-03, 04-04, 04-05, 04-06, 04-08, theming, theme-module, validator]

tech-stack:
  added: []
  patterns:
    - "Infra module scaffold mirrors intl: constants/<name>.ts owns the readonly tuple + literal union + default constant"
    - "Validator type and schema share the same exported name with z.input<typeof X> (AGENTS.md zod convention)"
    - "i18n key as zod message (`errors.theme_invalid`) — never user-facing strings (AGENTS.md validate convention)"
    - "interfaces/index.ts placeholder (`export {};`) preserves per-module structural expectation when the folder has no current content (D-23)"

key-files:
  created:
    - "src/modules/theme/constants/themes.ts — THEME_MODES tuple + ThemeMode union + DEFAULT_THEME"
    - "src/modules/theme/types/theme.ts — one-line ThemeMode re-export"
    - "src/modules/theme/server/validator.ts — SetThemeBody schema + inferred type"
    - "src/modules/theme/interfaces/index.ts — placeholder export {} stub"
  modified: []

key-decisions:
  - "Mirrored src/modules/intl/{constants,types,server}/ structure line-by-line with theme renames — zero design liberties taken (D-19)"
  - "Used relative imports (`../constants/themes`) inside the module per Phase 3 convention; alias `@/*` reserved for cross-folder references"
  - "Omitted `use server` directive in validator.ts (mirror of intl validator — validator is consumed by both server actions and future client-form bridges)"
  - "Explicit `: ThemeMode` annotation on DEFAULT_THEME (not bare `= \"system\"`) — communicates intent at the export site"

patterns-established:
  - "Theme module structural scaffold: constants → types (re-export) → server/validator → interfaces placeholder. Plans 04-04 (server queries/actions) and 04-05 (provider/hook/toggle) layer on top without touching the foundation."

requirements-completed: [THEME-02]

duration: ~12min
completed: 2026-05-29
---

# Phase 04 Plan 02: Theme Module Scaffold Summary

**Theme infra module scaffold: THEME_MODES + ThemeMode + DEFAULT_THEME + SetThemeBody validator + interfaces placeholder, mirroring the intl module layout 1:1**

## Performance

- **Duration:** ~12 min
- **Started:** 2026-05-29T13:58Z
- **Completed:** 2026-05-29T14:10Z
- **Tasks:** 2 / 2
- **Files created:** 4

## Accomplishments

- Created `src/modules/theme/constants/themes.ts` exporting `THEME_MODES` (`["light", "dark", "system"] as const`), the derived `ThemeMode` literal union, and `DEFAULT_THEME` (`"system"`) — the single source of truth consumed by Plan 04 (`setTheme`), Plan 05 (provider/toggle/inline script), Plan 06 (Mongoose user.theme enum), and Plan 08 (foundations smoke check).
- Created `src/modules/theme/types/theme.ts` as a one-line re-export of `ThemeMode` from `../constants/themes`, matching the established intl pattern.
- Created `src/modules/theme/server/validator.ts` with `SetThemeBody` (zod schema using `z.enum(THEME_MODES, { message: "errors.theme_invalid" })`) and the inferred type sharing the same exported name via `z.input<typeof SetThemeBody>`.
- Created `src/modules/theme/interfaces/index.ts` placeholder (`export {};`) per `src/modules/AGENTS.md` per-module convention (D-23).
- All four files committed atomically (2 commits, one per task). `bun run build` passes; runtime checks confirm the validator accepts `light|dark|system` and rejects `invalid`, `123`, `null`, `undefined`, and `LIGHT` (case-sensitive) with the i18n key `errors.theme_invalid`.

## Task Commits

1. **Task 1: Create constants/themes.ts and types/theme.ts** — `38e83dd` (feat)
2. **Task 2: Create server/validator.ts and interfaces/index.ts placeholder** — `864ee73` (feat)

_Plan metadata commit (SUMMARY.md) follows as the final commit per worktree convention._

## Files Created/Modified

### Created

- `src/modules/theme/constants/themes.ts` — Source-of-truth tuple, literal union, and default theme. Spanish JSDoc explains runtime/enum dual-use, derivation, and why `"system"` is the default (modern UX expects OS-respecting default — D-20).
- `src/modules/theme/types/theme.ts` — Single-line `export type { ThemeMode } from "../constants/themes";`. No JSDoc — trivial re-export per established convention.
- `src/modules/theme/server/validator.ts` — `SetThemeBody = z.object({ theme: z.enum(THEME_MODES, { message: "errors.theme_invalid" }) })` + `export type SetThemeBody = z.input<typeof SetThemeBody>;`. No `"use server"` directive (consumed by both server actions and the future form bridge).
- `src/modules/theme/interfaces/index.ts` — `export {};` placeholder.
- `.planning/phases/04-theming-css-vars-tailwind-4/deferred-items.md` — Log of out-of-scope discoveries (see Issues Encountered).

### Modified

None.

## Decisions Made

- **Mirror intl 1:1.** Per D-19, the theme module is infra and mirrors `src/modules/intl/` shape. The executor read `intl/constants/locales.ts`, `intl/types/locale.ts`, and `intl/server/validator.ts` and rewrote them with theme renames — no design liberties taken.
- **Relative imports inside the module.** `validator.ts` and `types/theme.ts` import from `../constants/themes` (no extension, bundler resolution). The `@/*` alias is reserved for cross-folder references (AGENTS.md path alias convention).
- **No `"use server"` in validator.ts.** Validators are pure schemas consumed by both server actions and future client-side form bridges. Matches intl precedent.
- **Explicit `: ThemeMode` annotation on `DEFAULT_THEME`.** Communicates contract at the export site and makes future Plan 06 (Mongoose `default: DEFAULT_THEME`) type-safe.

## Deviations from Plan

None — plan executed exactly as written. Both tasks landed verbatim; the only auxiliary file is `deferred-items.md`, which logs a pre-existing out-of-scope lint error (see Issues Encountered).

**Total deviations:** 0
**Impact on plan:** None.

## Issues Encountered

- **Pre-existing lint error in `src/types/intl.d.ts:16:29`** — `boundaries/element-types` reports "There is no rule allowing dependencies from elements of type \"types\" to elements of type \"infra\"". Confirmed via `git stash` baseline check that the error pre-existed our changes (last modified in `ea61222 refactor(03-postchange)` — Phase 3). Out of scope for Plan 04-02 (only the theme module was touched). Logged to `.planning/phases/04-theming-css-vars-tailwind-4/deferred-items.md` for follow-up. The plan acceptance criteria require `bun build` (passes) — `bun lint` is a `<verification>` line, and the failure is unrelated to plan-scoped files.

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- **Plan 04-03 (CSS vars + Tailwind tokens):** independent of these symbols — can proceed in parallel.
- **Plan 04-04 (server queries/actions: `getRequestTheme`, `setTheme`):** unblocked. Imports `THEME_MODES`, `DEFAULT_THEME`, `ThemeMode` from `@/modules/theme/constants/themes` and `SetThemeBody` from `@/modules/theme/server/validator`. Will wire the validator error to `Exception("INVALID_REQUEST_BODY", 400, { details: { fields: { theme: "errors.theme_invalid" } } })` per D-33.
- **Plan 04-05 (provider/hook/toggle/inline script):** unblocked. Imports `THEME_MODES` and `ThemeMode`. Will reuse the tuple as the second defense layer for `<html>` attribute injection (T-04-04 mitigation).
- **Plan 04-06 (DBUser refactor):** unblocked. Mongoose enum reads `THEME_MODES` directly.
- **Plan 04-08 (foundations smoke check):** unblocked. `check-foundations.ts` will assert on `THEME_MODES`, `DEFAULT_THEME`, and `SetThemeBody` runtime behavior.

## Self-Check

- `src/modules/theme/constants/themes.ts` — FOUND
- `src/modules/theme/types/theme.ts` — FOUND
- `src/modules/theme/server/validator.ts` — FOUND
- `src/modules/theme/interfaces/index.ts` — FOUND
- `.planning/phases/04-theming-css-vars-tailwind-4/deferred-items.md` — FOUND
- Commit `38e83dd` (Task 1) — FOUND
- Commit `864ee73` (Task 2) — FOUND
- `bun run build` — PASSED (Compiled successfully + TypeScript validated)
- Runtime check: `THEME_MODES === ["light","dark","system"]` and `DEFAULT_THEME === "system"` — PASSED
- Runtime check: `SetThemeBody` accepts `light|dark|system`, rejects `invalid|123|null|undefined|LIGHT` with message `errors.theme_invalid` — PASSED

## Self-Check: PASSED

---
*Phase: 04-theming-css-vars-tailwind-4*
*Plan: 02*
*Completed: 2026-05-29*
