---
phase: 04-theming-css-vars-tailwind-4
plan: 07
subsystem: ui
tags: [theming, layout, ssr, integration, keystone, next-intl, react-19, hydration]

# Dependency graph
requires:
  - phase: 04-theming-css-vars-tailwind-4
    provides: "Plan 04-02 (ThemeMode/THEME_STORAGE), Plan 04-03 (globals.css [data-theme=\"dark\"] selectors), Plan 04-04 (getTheme query), Plan 04-05 (ThemeProvider/ThemeScript/useTheme + barrel)"
provides:
  - "Root layout server-resolves theme alongside locale (await getTheme())"
  - "SSR <html data-theme={...}> renders explicit preference; omits attribute when system (D-29)"
  - "<ThemeScript /> mounted as first child of <head> for pre-paint sync resolution (D-14)"
  - "<ThemeProvider theme={theme}> wraps <Session> inside <NextIntlClientProvider> (D-42 mount order)"
  - "Phase 4 keystone landed — SC #1/#2/#3 mechanically observable end-to-end"
affects:
  - "Phase 9 (settings/topbar) — ThemeToggle mount expected to consume the ThemeProvider context already mounted here"
  - "Future client components anywhere in the tree — useTheme() now resolvable from any client component under <body>"

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Async server-component root layout that awaits multiple infra resolvers (getLocale + getMessages + getTheme) sequentially"
    - "Conditional ssr attribute via {undefined} to opt out of hydration mismatch (React 19 strips undefined attributes)"
    - "Mount order convention outer→inner: intl → theme → session → children (translatable strings outermost, closest-to-children context innermost)"

key-files:
  created: []
  modified:
    - "src/app/layout.tsx — server-resolves theme, conditional <html data-theme>, <head><ThemeScript />, <ThemeProvider> wraps <Session> inside <NextIntlClientProvider>"

key-decisions:
  - "Confirmed D-13 SSR strategy at the mount site: getTheme() server-side, conditional data-theme via {undefined}"
  - "Confirmed D-14 placement: <ThemeScript /> is the FIRST and ONLY child of the manual <head> (no <title>/<meta>); the documented exception to Next 16's '<head> for metadata only' guidance"
  - "Confirmed D-29 hydration safety: data-theme={theme !== 'system' ? theme : undefined} — never null, never empty string"
  - "Confirmed D-42 mount order: NextIntlClientProvider → ThemeProvider → Session → children"
  - "<ThemeToggle /> intentionally NOT mounted in Phase 4 (D-45/D-46) — deferred to Phase 9"

patterns-established:
  - "Pattern: SSR + inline-script flicker prevention — server renders data-theme for explicit preferences, omits it for system, inline script resolves system before first paint"
  - "Pattern: Async root layout composes multiple infra resolvers sequentially; each returned value flows into the matching client provider as a prop"

requirements-completed: [THEME-02, THEME-03]

# Metrics
duration: 12min
completed: 2026-05-29
---

# Phase 4 Plan 07: Root Layout Mount Summary

**Theme module wired end-to-end through `src/app/layout.tsx` — server-resolves theme, conditional `<html data-theme>`, inline `<ThemeScript />` first child of `<head>`, and `<ThemeProvider>` wraps `<Session>` inside `<NextIntlClientProvider>` per D-42**

## Performance

- **Duration:** ~12 min
- **Started:** 2026-05-29T14:14:00Z
- **Completed:** 2026-05-29T14:26:17Z
- **Tasks:** 1
- **Files modified:** 1

## Accomplishments
- Phase 4 keystone landed: every previously-shipped piece (Plan 02 types/constants, Plan 03 globals.css selectors, Plan 04 server query, Plan 05 client provider + script + barrel, Plan 06 DBUser preferences) is now reachable via the request lifecycle.
- `await getTheme()` runs alongside `await getLocale()` / `await getMessages()` in the root layout.
- `<html lang={locale} data-theme={theme !== "system" ? theme : undefined}>` ships the conditional attribute that prevents hydration mismatch (D-29) — React 19 strips `undefined` attrs so when the cookie is `system` (or absent), the inline script alone decides the rendered value.
- `<head><ThemeScript /></head>` becomes the first child of `<html>`, executing before any framework-injected stylesheet and before `<body>`.
- `<ThemeProvider theme={theme}>` wraps `<Session>` inside `<NextIntlClientProvider>` per D-42 mount order — every client component under `<body>` can now call `useTheme()`.

## Task Commits

Each task was committed atomically:

1. **Task 1: Integrate getTheme + ThemeScript + ThemeProvider into root layout** — `916837a` (feat)

## Files Created/Modified
- `src/app/layout.tsx` — Modified. Added the theme barrel import (`getTheme`, `ThemeProvider`, `ThemeScript` from `@/modules/theme`); added `const theme = await getTheme();`; switched `<html>` to `<html lang={locale} data-theme={theme !== "system" ? theme : undefined}>`; inserted `<head><ThemeScript /></head>` as the first child of `<html>`; wrapped `<Session>` with `<ThemeProvider theme={theme}>` inside `<NextIntlClientProvider>`; extended JSDoc (Spanish, per AGENTS.md) to document the new mount order and the three theme decisions (D-13, D-14, D-29).

## Decisions Made

- **JSDoc kept and extended (not rewritten).** The existing Spanish JSDoc block documenting the intl mount order was preserved and extended with a "Tema" section that records D-13/D-14/D-29 at the source — matches AGENTS.md style (JSDoc in Spanish, only when it documents intent not derivable from the code).
- **No `<title>` / `<meta>` introduced.** Per PLAN guidance and RESEARCH Pattern 2 caveat, the manual `<head>` contains only `<ThemeScript />`; metadata is the Metadata API's job, not this layout's.
- **No `<ThemeToggle />` mount.** Per D-45/D-46 the toggle ships standalone for now and lands in Phase 9 alongside the topbar and `/settings/theme`.

## Deviations from Plan

None — plan executed exactly as written. The target shape spelled out in the PLAN `<interfaces>` block and PATTERNS § "src/app/layout.tsx (MODIFY)" was reached verbatim, with the addition of an extended Spanish JSDoc the PLAN explicitly authorized.

## Issues Encountered

- **`bun lint` surfaces a pre-existing failure** in `src/types/intl.d.ts:16:29` (boundaries rule violation: `types → infra`). This is **NOT caused by this plan** — `src/app/layout.tsx` is the only file touched. Already tracked as `LINT-01` in `.planning/phases/04-theming-css-vars-tailwind-4/deferred-items.md` and confirmed pre-existing in earlier plans (04-01, 04-02). Per executor SCOPE BOUNDARY rule, not fixed here. `bun run build` succeeds end-to-end (TypeScript validates the new theme flow; static pages generate cleanly).

## User Setup Required

None — no external service configuration required. The plan is a pure code-change inside the existing repo.

## Next Phase Readiness

- **Plan 04-08 (i18n AGENTS + smoke test)** can now exercise the rendered HTML against the three branches (cookie=light, cookie=dark, cookie absent + OS dark) per the manual UAT script in PLAN `<verification>`.
- **Phase 4 verifier** can mechanically confirm THEME-02 (theme module integrated end-to-end) and THEME-03 (SSR flicker prevention shipped) — both requirements are now observable in `view-source:/` output.
- **Phase 9 (topbar + /settings/theme)** can drop `<ThemeToggle />` anywhere under `<body>` and it will resolve the `ThemeProvider` context shipped here. No additional mounting needed.

## Self-Check: PASSED

Source pattern checks (verified by reading the file at lines 1-49):
- FOUND: `import { getTheme, ThemeProvider, ThemeScript } from "@/modules/theme";` (line 4)
- FOUND: `const theme = await getTheme();` (line 32)
- FOUND: `data-theme={theme !== "system" ? theme : undefined}` (line 35)
- FOUND: `<head>` element as first child of `<html>` (lines 36–38) — appears before `<body>` (line 39)
- FOUND: `<ThemeScript />` inside `<head>` (line 37)
- FOUND: `<ThemeProvider theme={theme}>` (line 41) wrapping `<Session>` (line 42), inside `<NextIntlClientProvider>` (line 40)
- FOUND: `</ThemeProvider>` (line 43)
- ABSENT: `<ThemeToggle` (intentional per D-45/D-46)
- ABSENT: `<title>` / `<meta>` (intentional per RESEARCH Pattern 2 caveat)
- ABSENT: `data-theme=""` / `data-theme={null}` (intentional per D-29)

Order checks (from line numbers):
- `<head>` (36) before `<body>` (39) ✓
- `<NextIntlClientProvider>` (40) before `<ThemeProvider>` (41) ✓
- `<ThemeProvider>` (41) before `<Session>` (42) ✓

Build / lint checks:
- `bun run build` → completes successfully (Compiled in 2.0s; TypeScript finishes; 4/4 static pages generated).
- `bun lint` → 1 pre-existing error in `src/types/intl.d.ts` (LINT-01, tracked). No new errors introduced by this plan.

Commit existence check:
- FOUND: `916837a feat(04-07): mount theme module in root layout` in `git log`.

---
*Phase: 04-theming-css-vars-tailwind-4*
*Completed: 2026-05-29*
