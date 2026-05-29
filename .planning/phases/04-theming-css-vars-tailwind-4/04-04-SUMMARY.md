---
phase: 04-theming-css-vars-tailwind-4
plan: 04
subsystem: theming
tags: [theming, server-actions, cookies, mongoose, ssr]

# Dependency graph
requires:
  - phase: 04-theming-css-vars-tailwind-4
    provides: "Plan 01 — THEME_STORAGE + THEME_STORAGE_MAX_AGE constants in src/constants/index.ts"
  - phase: 04-theming-css-vars-tailwind-4
    provides: "Plan 02 — THEME_MODES, DEFAULT_THEME, ThemeMode type in src/modules/theme/constants/themes.ts"
  - phase: 04-theming-css-vars-tailwind-4
    provides: "Plan 02 — SetThemeBody validator in src/modules/theme/server/validator.ts"
  - phase: 03-i18n-next-intl
    provides: "Mirror analog — src/modules/intl/server/{queries,actions}.ts shape"
  - phase: 02-database-mongoose
    provides: "connect() invariant + db.Users.findOneAndUpdate contract"
provides:
  - "getUserTheme query (safe-wrapped, null today, Phase 8 TODO)"
  - "getRequestTheme query (safe-wrapped, cookie reader with THEME_MODES whitelist)"
  - "getTheme orchestrator (NOT safe-wrapped, returns ThemeMode, used by Plan 07 root layout)"
  - "setTheme server action (safe-wrapped, cookie write + opportunistic Mongo dot-notation sync + revalidatePath)"
affects: [04-05 client provider, 04-07 root layout mount, 04-06 ThemeToggle component, 08-auth user-preferences hydration]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Mirror-of-intl server layer with critical D-28 divergence (no Accept-Language fallback for theme)"
    - "Mongoose dot-notation field path 'preferences.theme' for non-clobbering subdoc updates"
    - "Orchestrator pattern: query chain user → cookie → default, getX returns non-null union member"

key-files:
  created:
    - "src/modules/theme/server/queries.ts — getUserTheme, getRequestTheme, getTheme"
    - "src/modules/theme/server/actions.ts — setTheme"
  modified: []

key-decisions:
  - "Mirror Phase 3 intl/server/* line-by-line with theme renames; preserve safe-wrapper pattern verbatim"
  - "Drop Accept-Language fallback in getRequestTheme (D-28): browser does not expose theme via header; system-detection happens client-side via prefers-color-scheme"
  - "Use Mongoose dot-notation 'preferences.theme' in findOneAndUpdate (D-31.3) to avoid clobbering preferences.locale; flat {theme} or nested {preferences:{theme}} would either miss the path or replace the entire subdoc"
  - "getTheme NOT wrapped in safe() (D-28 + RESEARCH A7): always returns ThemeMode (incl. 'system'); inner safe-wrapped helpers handle errors and fall through to DEFAULT_THEME"
  - "Cookie attrs verbatim from intl: httpOnly:false (inline ThemeScript reads), secure:NODE_ENV==='production', sameSite:'lax', path:'/'"

patterns-established:
  - "Theme module follows AGENTS.md canonical server-action shape: safe + try/catch + validate + Logger + Exception"
  - "Opportunistic DB sync gate: cookie write is unconditional, DB sync only runs when authorization() returns non-null auth (dormant in Phase 4, Phase 8-ready)"
  - "Mongo update operands targeting nested subdoc fields MUST use dot-notation string keys, never nested objects"

requirements-completed: [THEME-02]

# Metrics
duration: ~8min
completed: 2026-05-29
---

# Phase 04 Plan 04: Server Queries and Action Summary

**Theme module server layer wired: getUserTheme + getRequestTheme + getTheme orchestrator returning ThemeMode, and setTheme action writing the cookie + opportunistically syncing user.preferences.theme via Mongo dot-notation.**

## Performance

- **Duration:** ~8 min
- **Tasks:** 2
- **Files created:** 2
- **Files modified:** 0

## Accomplishments
- Three queries (`getUserTheme`, `getRequestTheme`, `getTheme`) exported from `src/modules/theme/server/queries.ts` — the read contract Plan 07 layout will consume for `<html data-theme={...}>` SSR
- One action (`setTheme`) exported from `src/modules/theme/server/actions.ts` — the write contract Plan 06 ThemeToggle will invoke
- Mongo update uses dot-notation `"preferences.theme"` (NOT flat or nested-object form), preserving sibling `preferences.locale` from Phase 3
- Build green: `bun build` compiles + Next 16 generates static pages successfully

## Task Commits

Each task was committed atomically on the worktree branch:

1. **Task 1: Create server/queries.ts (getUserTheme, getRequestTheme, getTheme)** — `b6ff8db` (feat)
2. **Task 2: Create server/actions.ts (setTheme)** — `14d2c54` (feat)

## Files Created/Modified
- `src/modules/theme/server/queries.ts` — three server queries; `getUserTheme` and `getRequestTheme` are `safe()`-wrapped, `getTheme` is a plain `async function` orchestrator returning `DEFAULT_THEME` as final fallback. NO `headers` import / no `matchAcceptLanguage` (D-28 divergence from intl).
- `src/modules/theme/server/actions.ts` — `setTheme` server action: `validate(SetThemeBody)` → cookie write with five-attr config → conditional auth-gated `await connect(); await db.Users.findOneAndUpdate({ uid }, { "preferences.theme": data.theme })` → `revalidatePath("/", "layout")` → return `{ theme: data.theme }`.

## Decisions Made
- All plan-prescribed decisions (D-12, D-26, D-27, D-28, D-29, D-31, D-34, D-35) implemented verbatim. The dot-notation Mongo update was the most consequential — it prevents Phase 3's `preferences.locale` from being wiped when Phase 8 activates the opportunistic sync branch.
- The TODO comment in `getUserTheme` references the exact Phase 8 activation: `auth?.user.preferences?.theme` (matches the schema shape — D-26).

## Deviations from Plan

None — plan executed exactly as written. The two analog files in `src/modules/intl/server/{queries,actions}.ts` provided line-by-line guidance; theme renames + the D-28 divergence (no Accept-Language fallback) + the D-31.3 dot-notation key were the only structural differences and all are explicitly called out in the plan.

## Issues Encountered

- `bun lint` reports a pre-existing error in `src/types/intl.d.ts` (boundaries rule: types → infra). This was present before Plan 04-04 and is outside the scope of this plan (Phase 3 / Phase 03-postchange artifact). Per executor scope-boundary rules: noted, not fixed. Linting the two new files (`queries.ts`, `actions.ts`) directly via `bun run lint <file>` returns zero errors — the new code does not introduce any boundary violations.

## Verification

- `bun build` succeeds (Next 16 Turbopack — compiled + TypeScript + static page generation green)
- `bun run lint src/modules/theme/server/queries.ts` — no errors
- `bun run lint src/modules/theme/server/actions.ts` — no errors
- Source assertions per plan acceptance criteria:
  - `queries.ts` starts with `"use server";`, imports `{ THEME_STORAGE }` from `@/constants`, imports `{ DEFAULT_THEME, THEME_MODES, type ThemeMode }` from `../constants/themes`, declares `new Logger("theme/queries")`, exports `getUserTheme = safe(...)`, `getRequestTheme = safe(...)`, `getTheme` as plain `async function`, returns `DEFAULT_THEME` as final fallback, contains TODO referencing `auth?.user.preferences?.theme`, contains NO `headers` import and NO `matchAcceptLanguage` reference.
  - `actions.ts` starts with `"use server";`, imports `{ THEME_STORAGE, THEME_STORAGE_MAX_AGE }` + `{ NODE_ENV }` + `{ SetThemeBody }`, declares `new Logger("theme/actions")`, exports `setTheme = safe(...)`, calls `validate(SetThemeBody, body)`, writes cookie with all five attrs (maxAge / httpOnly:false / secure:NODE_ENV==='production' / sameSite:'lax' / path:'/'), calls `authorization()` + `connect()` before `findOneAndUpdate`, Mongo update uses dot-notation `"preferences.theme": data.theme` (NOT flat, NOT nested-object), calls `revalidatePath("/", "layout")`, returns `{ theme: data.theme }`, catch shape re-throws `Exception.isException(error)` and wraps unknown in `new Exception()` with `logger.error("unexpected error in set theme", error)`.

## Next Phase Readiness

- THEME-02 satisfied (server layer complete). Ready for downstream waves:
  - **Plan 05 (client provider)** consumes `getTheme()` for hydration and `setTheme` for store mutations.
  - **Plan 06 (ThemeToggle)** binds to `setTheme` via the client store.
  - **Plan 07 (root layout)** invokes `getTheme()` server-side to render `<html data-theme={...}>` (omitting the attr when `getTheme()` returns `"system"` per D-29).
  - **Phase 8 (auth real)** activates two code paths that are dormant today: the `getUserTheme` body (replace `return null` with the TODO line) and the `setTheme` opportunistic DB sync branch.

## Self-Check: PASSED

- `src/modules/theme/server/queries.ts` — FOUND
- `src/modules/theme/server/actions.ts` — FOUND
- Commit `b6ff8db` — FOUND in git log
- Commit `14d2c54` — FOUND in git log

---
*Phase: 04-theming-css-vars-tailwind-4*
*Completed: 2026-05-29*
