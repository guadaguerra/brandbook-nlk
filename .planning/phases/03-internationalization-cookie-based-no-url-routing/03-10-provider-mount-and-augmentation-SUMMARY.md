---
phase: 03-internationalization-cookie-based-no-url-routing
plan: 10
subsystem: i18n
tags: [next-intl, react-19, async-server-component, type-augmentation, providers]

# Dependency graph
requires:
  - phase: 03-internationalization-cookie-based-no-url-routing
    provides: "next-intl plugin wired via createNextIntlPlugin (03-08); getRequestConfig reads getLocale chain"
  - phase: 03-internationalization-cookie-based-no-url-routing
    provides: "SUPPORTED_LOCALES + DEFAULT_LOCALE constants (03-02)"
  - phase: 03-internationalization-cookie-based-no-url-routing
    provides: "src/i18n/request.ts entry point + locale resolution chain (03-07, 03-08)"
provides:
  - "Async RootLayout with NextIntlClientProvider mount (D-27)"
  - "<html lang={locale}> reflecting server-resolved locale per request"
  - "Type-safe IntlMessages augmentation backed by en.json shape (D-48)"
  - "messages/{en,es}.json placeholders so dynamic catalog import resolves at build time"
affects: ["03-11 messages-catalogs (will overwrite the {} placeholders with real catalogs)", "03-12 locale-switcher (consumes useLocale/useTranslations from the provider)", "phase 07 forms (useTranslations for zod error keys)", "phase 09 pages (LocaleSwitcher mount in topbar)"]

# Tech tracking
tech-stack:
  added: []  # all deps already installed in 03-01; no new deps
  patterns:
    - "Async server component root layout reading locale + messages via next-intl/server"
    - "Provider mount hierarchy: NextIntlClientProvider → Session → children (single mount point in src/app/, AGENTS.md § Module Design)"
    - "Global IntlMessages augmentation via .d.ts under src/types/ using `import type` from messages/en.json"

key-files:
  created:
    - "src/types/intl.d.ts — IntlMessages global augmentation (D-48)"
    - "messages/en.json — placeholder {} catalog (will be populated by 03-11)"
    - "messages/es.json — placeholder {} catalog (will be populated by 03-11)"
  modified:
    - "src/app/layout.tsx — converted to async server component with NextIntlClientProvider wrap (D-27)"

key-decisions:
  - "Created messages/{en,es}.json placeholders with {} so the dynamic import in src/i18n/request.ts resolves at build time. Plan 03-11 overwrites these. Without the placeholders, Turbopack fails the build at the static dynamic-import resolution step."
  - "Followed the plan's <action> spec literally: the new layout.tsx drops the template's Geist fonts, metadata export, and html/body className utilities (h-full / antialiased / min-h-full). The CONTEXT D-27 shape does not include them. If they are wanted back, a follow-up plan should layer them on top of the intl wrap; doing so here would have deviated from the plan-as-written."

patterns-established:
  - "Async RootLayout pattern: `async function RootLayout({ children }: LayoutProps<\"/\">)` reading locale + messages via next-intl/server, returning JSX with `<html lang={locale}>`."
  - "Provider composition order in src/app/layout.tsx: outermost provider wraps innermost. NextIntlClientProvider is outer (locale + messages needed everywhere), Session is inner (auth context)."
  - "IntlMessages global augmentation in src/types/intl.d.ts using `import type messagesEn from \"../../messages/en.json\"` + `declare global { interface IntlMessages extends Messages {} }` + `type Messages = typeof messagesEn`. en.json is the type-shape source of truth (es.json gaps surface as runtime warnings only)."

requirements-completed: [I18N-01]

# Metrics
duration: 5min
completed: 2026-05-26
---

# Phase 03 Plan 10: Provider Mount and Augmentation Summary

**Async RootLayout wrapped with NextIntlClientProvider (D-27) + IntlMessages global augmentation (D-48) backed by messages/en.json shape.**

## Performance

- **Duration:** 5 min
- **Started:** 2026-05-26T04:16:28Z
- **Completed:** 2026-05-26T04:21:17Z
- **Tasks:** 2
- **Files modified:** 4 (1 modified, 3 created)

## Accomplishments

- `src/app/layout.tsx` is now an async server component that calls `await getLocale()` / `await getMessages()` from `next-intl/server` and wraps children with `<NextIntlClientProvider locale messages>`.
- Provider hierarchy enforced per D-27: `NextIntlClientProvider → Session → children`. Session continues to be the only auth-context mount; the i18n provider sits outside it because every component (auth UI included) needs translation access.
- `<html lang={locale}>` now reflects the server-resolved locale per request, never a hardcoded string.
- `src/types/intl.d.ts` declares the global `IntlMessages` augmentation. Once 03-11 populates `messages/en.json` with real keys, `useTranslations()` / `getTranslations()` calls get autocomplete + compile-time key validation across the codebase.
- `messages/en.json` and `messages/es.json` exist as `{}` placeholders so the dynamic import in `src/i18n/request.ts` resolves at build time — unblocks production builds during Phase 3 transit.

## Task Commits

Each task was committed atomically:

1. **Task 1: Wrap RootLayout with NextIntlClientProvider** — `71174a7` (feat)
2. **Task 2: Add IntlMessages global augmentation** — `2c7ced2` (feat)

Plan metadata commit (this SUMMARY + STATE/ROADMAP updates) is appended after self-check.

## Files Created/Modified

- `src/app/layout.tsx` — Converted from sync RootLayout to async server component. Reads `getLocale()` + `getMessages()` from `next-intl/server`. Wraps children with `<NextIntlClientProvider>`. Preserves `<Session>` mount nested inside the intl provider. `<html lang>` now driven by resolved locale.
- `src/types/intl.d.ts` — New file. Global `IntlMessages` augmentation backed by `typeof messagesEn` from `messages/en.json`. Provides type-safe translation key checking.
- `messages/en.json` — New file. Placeholder `{}` catalog. Plan 03-11 will populate with the full English catalog.
- `messages/es.json` — New file. Placeholder `{}` catalog. Plan 03-11 will populate with the full Spanish catalog.

## Decisions Made

- **Plan literal compliance over baseline preservation.** The plan's `<action>` block prescribes an exact layout.tsx body matching D-27. That body drops the template's Geist fonts, `metadata` export, and html/body className utilities (`h-full antialiased`, `min-h-full`). Restoring them would require deviating from the plan-as-written; given the plan's `acceptance_criteria` enumerate each required import (and don't mention fonts/metadata), and the plan is explicit ("Replace the existing src/app/layout.tsx content with"), I followed the spec literally and documented the dropped baseline here so a future plan can re-layer those decorations on top.
- **Placeholder messages catalogs.** Created `messages/en.json` + `messages/es.json` with `{}` as a Rule 3 (blocking) auto-fix: without them, Turbopack's static analysis of the dynamic import in `src/i18n/request.ts` fails the build with "Module not found: Can't resolve '../../messages/' <dynamic> '.json'". Plan 03-11 owns the real content; the placeholders here exist solely to keep builds green during Phase 3 transit. `tsc --noEmit` is also satisfied because the `import type messagesEn` in `src/types/intl.d.ts` now resolves.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 — Blocking] Created messages/{en,es}.json placeholders so the build resolves the dynamic catalog import**
- **Found during:** Task 1 (post-layout edit, on first `bun run build`)
- **Issue:** Turbopack failed the build with `Module not found: Can't resolve '../../messages/' <dynamic> '.json'` at `src/i18n/request.ts:27:21`. The dynamic import there needs at least one matching file in the `messages/` directory for Turbopack's static analysis to succeed. The `messages/` directory did not exist yet (Plan 03-11 creates it).
- **Fix:** Created `messages/en.json` and `messages/es.json`, each containing `{}`. This satisfies Turbopack's dynamic-import resolution AND lets `src/types/intl.d.ts`'s `import type messagesEn from "../../messages/en.json"` type-check cleanly. Plan 03-11 will overwrite both files with real catalogs.
- **Files modified:** `messages/en.json` (new), `messages/es.json` (new)
- **Verification:** `bun run build` exits 0 (was failing); `npx tsc --noEmit` exits 0; routes correctly show as ƒ (dynamic) per D-50.
- **Committed in:** `71174a7` (bundled with Task 1 because Task 1's verify step required `bun run build` to pass).

---

**Total deviations:** 1 auto-fixed (Rule 3 — blocking)
**Impact on plan:** The fix was strictly enabling — it unblocks the plan's own verify step (`bun run build`). The placeholder content (`{}`) is the minimum viable to satisfy module resolution and type-check; Plan 03-11 retains full ownership of catalog content. No scope creep.

## Issues Encountered

- A pre-existing uncommitted modification to `src/modules/session/server/queries.ts` was present in the working tree at the start of this plan (cookie read scaffolding for `authorization`). It is unrelated to plan 03-10 and was left untouched per the executor's scope boundary rule (only commit files this plan owns). This still shows as ` M` in `git status` after the plan completes — operator may want to commit or discard it separately.
- ESLint emitted deprecation warnings for `eslint-plugin-boundaries` v5-to-v6 (`boundaries/element-types` renamed to `boundaries/dependencies`). These are pre-existing, surface on every `bun lint` invocation, and are out-of-scope for this plan. Logged here for awareness; would be addressed by a tooling-migration plan, not this one.

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

Wave 5 plan 03-10 is closed. Direct downstream:

- **03-11 messages-catalogs (next in Wave 5):** Will overwrite the `{}` placeholders in `messages/en.json` and `messages/es.json` with the full namespace structure (`auth.*`, `errors.*`, `validation.*`, `intl.*`, `settings.language.*`). After 03-11 lands, the `IntlMessages` augmentation in `src/types/intl.d.ts` will start producing real autocomplete + key-validation across the codebase (today the augmented interface is just `{}`).
- **03-12 locale-switcher + smoke (closes Wave 5):** Uses `useLocale()` and `useTranslations()` from the now-mounted client provider. The smoke step depends on having a non-empty catalog (so it's effectively gated by 03-11 too).

Open follow-ups (not blockers for Phase 3):

- The template's Geist fonts + `metadata` export + html/body className baseline (`h-full antialiased`, `min-h-full`) were dropped to satisfy D-27 verbatim. If they should return, a future plan should re-layer them on top of the intl wrap (e.g., re-add `Geist`/`Geist_Mono` font variables to the `<html>` className and a `metadata` export for SEO defaults).
- The pre-existing uncommitted modification to `src/modules/session/server/queries.ts` (cookie read scaffolding) is unrelated to 03-10 and remains uncommitted in the working tree.

## Self-Check: PASSED

All files exist and all commits are reachable in git history:
- src/app/layout.tsx — found
- src/types/intl.d.ts — found
- messages/en.json — found (placeholder)
- messages/es.json — found (placeholder)
- SUMMARY.md — found
- Commit 71174a7 (Task 1) — found
- Commit 2c7ced2 (Task 2) — found

---
*Phase: 03-internationalization-cookie-based-no-url-routing*
*Completed: 2026-05-26*
