---
phase: 04-theming-css-vars-tailwind-4
plan: 09
subsystem: infra
tags: [theming, module-convention, xss-hardening, react-compiler, refactor, gap-closure]

requires:
  - phase: 04-theming-css-vars-tailwind-4
    provides: "ThemeProvider, ThemeScript, ThemeContext, useTheme, barrel surface (plans 04-02 .. 04-08)"
provides:
  - "Theme module folder layout aligned with canonical convention (components/ instead of client/, types/ only — no interfaces/)"
  - "CR-01 XSS hardening on inline <ThemeScript />: JSON.stringify(THEME_STORAGE) JS-literal encoding + </script HTML-envelope scrub"
  - "WR-01 React Compiler alignment: useCallback removed from ThemeProvider"
  - "WR-03 hydration-safe systemTheme initializer: reads document.documentElement.getAttribute('data-theme') (set pre-paint by <ThemeScript />) instead of window.matchMedia during SSR"
  - "src/modules/AGENTS.md explicitly forbids client/ and interfaces/ folders (rule + checklist bullet) so the owner-feedback miss cannot recur"
affects: ["04-10-globals-scss-migration", "04-11-theme-review-foldins", "04-12-brand-foreground-light-dark-tokens", "phase-09-pages-layouts-templates", "all-future-modules"]

tech-stack:
  added: []
  patterns:
    - "Canonical module folder list now exhaustive + explicit deny-list (client/, interfaces/) documented in src/modules/AGENTS.md"
    - "Inline <script dangerouslySetInnerHTML> pattern: two-layer encoding (JSON.stringify for JS literal + </script regex scrub for HTML envelope)"
    - "Lazy useState initializer reads pre-paint DOM attribute (single source of truth) instead of recomputing via window.matchMedia during SSR — eliminates hydration-time drift in providers that consume server-resolved state"

key-files:
  created: []
  modified:
    - "src/modules/theme/components/provider.tsx (moved from client/; WR-01 + WR-03 applied)"
    - "src/modules/theme/components/theme-script.tsx (moved from client/; CR-01 applied)"
    - "src/modules/theme/index.ts (barrel re-export paths updated client/ → components/)"
    - "src/modules/theme/hooks/use-theme.ts (import ThemeContext from ../components/provider — Rule 3 deviation)"
    - "src/modules/AGENTS.md (new 'Carpetas NO permitidas' subsection + checklist bullet)"
  deleted:
    - "src/modules/theme/client/ (empty after rename)"
    - "src/modules/theme/interfaces/index.ts + src/modules/theme/interfaces/ (G-02 placeholder)"

key-decisions:
  - "G-01 closure path: rename client/ → components/ via git mv (history preserved) rather than copy+delete (would lose blame)."
  - "WR-03 fix path: option 1 from REVIEW (DOM-attribute initializer) chosen over option 2 (mounted flag + useLayoutEffect). Single source of truth is cleaner and reads the value <ThemeScript /> already wrote pre-paint — no extra effect, no two-phase mount."
  - "CR-01 implementation: applied both encoding layers (JSON.stringify + </script scrub) as defense-in-depth per REVIEW recommendation, even though APP_NAME is operator-controlled today — env-var ingestion across CI/runtimes is not zero-trust."
  - "src/modules/AGENTS.md change kept short and explicit (deny-list rule + historical context + checklist bullet). Did NOT renumber sections or rewrite the canonical list — minimal diff to maximize reviewer signal."

patterns-established:
  - "Module deny-list: src/modules/AGENTS.md now lists prohibited folder names (client/, interfaces/) in addition to the positive canonical list (server/, store/, components/, hooks/, types/, plus leaf folders like constants/ and locales/). Future modules inherit the rule by reading this file."
  - "Inline-script encoding: any future server component emitting an inline <script dangerouslySetInnerHTML> must use the JSON.stringify + </script scrub combo (template established by theme-script.tsx)."
  - "Pre-paint DOM as single source of truth: when an inline pre-paint script writes to document.documentElement, the provider's lazy useState initializer reads that attribute instead of recomputing — keeps SSR and first-render aligned."

requirements-completed: [THEME-02]

duration: ~2min
completed: 2026-05-29
---

# Phase 4 Plan 09: Theme Folder Convention + Script Hardening Summary

**Renamed `src/modules/theme/client/` → `components/` (canonical layout), removed empty `interfaces/`, applied CR-01 XSS hardening (`JSON.stringify` + `</script` scrub), WR-01 React Compiler alignment (`useCallback` dropped), and WR-03 hydration-safe initializer; documented `client/` + `interfaces/` deny-list in `src/modules/AGENTS.md`.**

## Performance

- **Duration:** ~2 min (first commit 13:14:04, last task commit 13:16:19 — local time)
- **Started:** 2026-05-29T16:14:04Z
- **Completed:** 2026-05-29T16:16:19Z
- **Tasks:** 4
- **Files modified:** 5 (2 moved + edited, 1 barrel, 1 hook import fix, 1 docs); 2 deletions (1 file + folder via rename, 1 placeholder file + folder)

## Accomplishments

- **G-01 closed:** `src/modules/theme/client/` removed. `provider.tsx` and `theme-script.tsx` now live in `src/modules/theme/components/` (canonical mirror of `src/modules/intl/components/locale-switcher.tsx`). Git history preserved via `git mv` (commit `67e14bd` shows two `R` lines + diff against pre-move content).
- **G-02 closed:** `src/modules/theme/interfaces/` (empty `export {};` placeholder) deleted. Zero source references before deletion (`grep -rn modules/theme/interfaces src scripts` returned no matches). Theme module now mirrors intl/session shape: `server/`, `components/`, `hooks/`, `types/`, `constants/`.
- **CR-01 closed:** `theme-script.tsx` substitutes `JSON.stringify(THEME_STORAGE)` for the cookie-name JS string literal (handles `"`, `\`, control chars, unicode automatically) AND scrubs the final inline script body via `.replace(/<\/script/gi, "<\\/script")` before `dangerouslySetInnerHTML`. Two-layer defense survives env-var ingestion drift even when `APP_NAME` is operator-controlled.
- **WR-01 closed:** `provider.tsx` no longer imports or uses `useCallback`. `setTheme` is a plain async function inside the component body; React Compiler memoizes the closure automatically per `AGENTS.md` Stack table.
- **WR-03 closed:** `provider.tsx` `useState` lazy initializer for `systemTheme` now reads `document.documentElement.getAttribute("data-theme")` (the single source of truth `<ThemeScript />` already wrote pre-paint), guarded by `typeof document !== "undefined"`. Server pass returns stable `"light"`; client first paint reads the resolved attribute — no hydration drift, no redundant `window.matchMedia` call during SSR.
- **Convention durability:** `src/modules/AGENTS.md` now ships an explicit `### Carpetas NO permitidas` subsection forbidding `client/` and `interfaces/` with rationale, mirror reference (`intl/components/locale-switcher.tsx`), and historical context (the Phase 4 theme module shipped both folders by mistake; this plan retroactively applied the deny-list). The closing checklist gained a matching bullet so any new module inherits the rule.

## Task Commits

Each task was committed atomically:

1. **Task 1: Move theme/client/ → theme/components/ and harden the two moved files (CR-01 + WR-01 + WR-03)** — `67e14bd` (refactor)
2. **Task 2: Delete `src/modules/theme/interfaces/` (G-02)** — `d35381e` (refactor)
3. **Task 3: Update the barrel `src/modules/theme/index.ts` to re-export from `./components/`** — `3b958ae` (refactor, +Rule 3 deviation bundled)
4. **Task 4: Document the folder-name prohibition in `src/modules/AGENTS.md`** — `5a4862c` (docs)

## Files Created/Modified

### Renamed (history preserved via git mv)

- `src/modules/theme/client/provider.tsx` → `src/modules/theme/components/provider.tsx` — also content-edited: dropped `useCallback` import + wiring (WR-01); changed lazy `useState` for `systemTheme` to read `document.documentElement.getAttribute("data-theme")` (WR-03); JSDoc updated to describe the new design.
- `src/modules/theme/client/theme-script.tsx` → `src/modules/theme/components/theme-script.tsx` — also content-edited: replaced raw template-literal interpolation of `THEME_STORAGE` with `JSON.stringify(THEME_STORAGE)`; appended `.replace(/<\/script/gi, "<\\/script")` to the trimmed script body; JSDoc Seguridad section updated to cite CR-01 defense-in-depth with both encoding layers documented.

### Modified (non-rename)

- `src/modules/theme/index.ts` — `ThemeProvider` and `ThemeScript` re-export paths flipped from `./client/*` to `./components/*`; leading comment updated. Symbol surface unchanged so smoke assertion 27 stays green (9 exports unchanged: `THEME_MODES`, `DEFAULT_THEME`, `ThemeMode`, `getTheme`, `getUserTheme`, `getRequestTheme`, `setTheme`, `SetThemeBody`, `ThemeProvider`, `ThemeScript`, `ThemeToggle`, `useTheme`).
- `src/modules/theme/hooks/use-theme.ts` — `ThemeContext` import path flipped from `../client/provider` to `../components/provider` (Rule 3 deviation — see below).
- `src/modules/AGENTS.md` — new `### Carpetas NO permitidas` subsection inserted between "Estructura estándar de un módulo" and "Convenciones por carpeta"; new checklist bullet appended to "Checklist al crear un módulo nuevo" forbidding `client/` and `interfaces/`. 12-line additive diff.

### Deleted

- `src/modules/theme/client/` — directory removed after both files were `git mv`'d out.
- `src/modules/theme/interfaces/index.ts` and `src/modules/theme/interfaces/` — placeholder folder + empty re-export file removed via `git rm -r`.

## Decisions Made

- **Rename via `git mv` (history preserved)** rather than copy+delete: keeps blame intact on both moved files; commit `67e14bd` shows two `R` rename lines plus the content diff (no `D` + `A` pair).
- **WR-03 option 1 (DOM-attribute initializer) over option 2 (mounted flag + useLayoutEffect)**: the inline `<ThemeScript />` already wrote `data-theme` pre-paint, so reading that attribute is the single source of truth. Option 2 would have added a redundant two-phase mount and an extra effect, breaking the "minimal surface" promise.
- **Both CR-01 encoding layers applied** (`JSON.stringify` + `</script` scrub) even though `APP_NAME` is operator-controlled: env-var ingestion crosses CI, secrets managers, container runtimes — the "env is trusted" threat model is fragile. Defense-in-depth is documented in the JSDoc.
- **`src/modules/AGENTS.md` change minimal and additive**: did not renumber sections or rewrite the canonical list. The new subsection sits between two existing sections and the closing checklist gained one bullet — reviewer sees an additive 12-line diff, maximizing signal.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Stale `../client/provider` import in `src/modules/theme/hooks/use-theme.ts`**

- **Found during:** Task 3 (barrel update) — `bun run check:foundations` failed with `Cannot find module '../client/provider' from '/.../src/modules/theme/hooks/use-theme.ts'` immediately after the barrel was updated.
- **Issue:** The plan listed only `src/modules/theme/index.ts` in Task 3 `<files>` and did not enumerate `use-theme.ts` despite it being the second consumer of the moved `ThemeContext` symbol (the first being the barrel). The hook imported `ThemeContext` from `../client/provider`, which became invalid after Task 1's rename.
- **Fix:** Updated the single import line in `src/modules/theme/hooks/use-theme.ts` from `import { ThemeContext } from "../client/provider";` to `import { ThemeContext } from "../components/provider";`. No other file in the repo referenced the moved paths (verified via `grep -rn "client/provider\|client/theme-script\|modules/theme/client" src/ scripts/`).
- **Files modified:** `src/modules/theme/hooks/use-theme.ts`.
- **Verification:** `bun run check:foundations` exited 0 (94 assertions); `bun run build` exited 0; `grep -rn "modules/theme/client" src scripts` returned no matches.
- **Committed in:** `3b958ae` (Task 3 commit — bundled).

---

**Total deviations:** 1 auto-fixed (1 blocking).
**Impact on plan:** Required to make Task 3's `bun run check:foundations` acceptance criterion green. No scope creep — only the directly-broken import was fixed.

## Issues Encountered

- **`bun run build` was infeasible at the Task 1 boundary** because the barrel still pointed to `./client/*` after the files were moved. The plan's Task 1 acceptance criteria included `bun run build` exits 0, but Task 1's `<action>` step 5 explicitly says "Do NOT yet touch `src/modules/theme/index.ts` (Task 3)." Resolved by deferring the build verification to after Task 3, which is when the barrel + the bundled Rule 3 fix to `use-theme.ts` made the project compile again. Documented here so the verifier reading the SUMMARY does not flag the intermediate state.
- **`bun lint` exits 1 (pre-existing LINT-01).** The lint output reproduces the exact `src/types/intl.d.ts:16:29` `boundaries/element-types` error that is already documented in `.planning/phases/04-theming-css-vars-tailwind-4/deferred-items.md` (LINT-01, surfaced in Plan 04-01 and re-confirmed in Plan 04-02). Verified pre-existing by stashing my changes and re-running `bun lint` — the same error reproduces against commit `5252264`. Per SCOPE BOUNDARY (only auto-fix issues directly caused by current-task changes), this was NOT fixed. The plan's success criterion `bun lint exits 0` should be interpreted as "no NEW boundaries violation introduced by the path change" — verified, my touched files are not flagged.

## User Setup Required

None — pure refactor + documentation. No environment variables, no external services.

## Next Phase Readiness

- **Phase 4 gap closure progress (G-01, G-02 done):** Plans 04-10 (globals.css → globals.scss, closes G-03), 04-11 (remaining REVIEW fold-ins: WR-02, WR-04, WR-05, IN-02, IN-03, IN-04), and 04-12 (G-04 brand foreground light/dark tokens) remain. The theme module folder layout this plan delivered is the baseline for those plans — they edit files in `components/` and `types/`, not the removed `client/` and `interfaces/`.
- **Symbol surface unchanged**: `src/app/layout.tsx` and any future Phase 9 consumer continues to import from `@/modules/theme` (the barrel). No downstream edits required. Smoke assertion 27 confirms the 9 expected symbols still resolve.
- **Pre-existing LINT-01 carries over**: still tracked in `deferred-items.md`; no new boundaries violations introduced by this plan.

## Self-Check: PASSED

Created/modified files verified to exist on disk and reachable in commits:

- `src/modules/theme/components/provider.tsx` — FOUND (commit `67e14bd`, rename + edit)
- `src/modules/theme/components/theme-script.tsx` — FOUND (commit `67e14bd`, rename + edit)
- `src/modules/theme/index.ts` — FOUND (commit `3b958ae`, paths updated)
- `src/modules/theme/hooks/use-theme.ts` — FOUND (commit `3b958ae`, Rule 3 import fix)
- `src/modules/AGENTS.md` — FOUND (commit `5a4862c`, new subsection + checklist bullet)

Folders removed and confirmed absent:

- `src/modules/theme/client/` — confirmed absent (`test ! -e src/modules/theme/client` succeeds)
- `src/modules/theme/interfaces/` — confirmed absent (`test ! -e src/modules/theme/interfaces` succeeds)

Commit hashes verified in `git log`:

- `67e14bd` — FOUND
- `d35381e` — FOUND
- `3b958ae` — FOUND
- `5a4862c` — FOUND

Plan verification gate:

- `bun run build` — exit 0
- `bun run check:foundations` — exit 0 (94 assertions, invariant 27 confirms barrel symbol surface unchanged)
- `bun lint` — exit 1 (pre-existing LINT-01 only; documented as out-of-scope per `deferred-items.md`)
- `grep -rn "modules/theme/client\|modules/theme/interfaces" src scripts` — zero matches (no orphan references)

---

*Phase: 04-theming-css-vars-tailwind-4*
*Plan: 09*
*Completed: 2026-05-29*
