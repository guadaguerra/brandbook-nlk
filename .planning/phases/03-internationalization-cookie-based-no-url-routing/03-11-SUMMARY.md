---
phase: 03-internationalization-cookie-based-no-url-routing
plan: 11
subsystem: i18n
tags: [next-intl, json-catalog, i18n, en, es]

requires:
  - phase: 03-internationalization-cookie-based-no-url-routing
    provides: "IntlMessages global augmentation (03-10 D-48) that types t() against this catalog shape; next-intl plugin wire (03-08) loads these files via getRequestConfig"
provides:
  - "messages/en.json — English source-of-truth catalog (5 namespaces, 21 leaf keys)"
  - "messages/es.json — Spanish catalog with identical key structure"
  - "Catalog shape contract: 5 top-level namespaces (auth, db, errors, ui, settings) per D-36"
affects: ["03-12 (smoke-check deep-equality assertion + AGENTS.md i18n section)", "Phase 6+ (extends ui namespace)", "Phase 9 (extends settings namespace)"]

tech-stack:
  added: []
  patterns:
    - "Nested JSON catalog (NOT flat dot keys) — useTranslations(\"auth.email\").t(\"required\") works per next-intl 4"
    - "Deep key equality invariant between en.json and es.json (smoke-check enforced in 03-12)"
    - "Error messages as i18n keys (zod messages, Exception details.message) resolve from these catalogs"

key-files:
  created: []
  modified:
    - "messages/en.json — populated with 5 namespaces (was placeholder {} from 03-10 deviation)"
    - "messages/es.json — populated with Spanish translations (was placeholder {} from 03-10 deviation)"

key-decisions:
  - "Used tab indentation in JSON files to match .prettierrc useTabs:true (consistency across repo)"
  - "21 leaf keys total: 16 auth + 1 db + 2 errors + 1 ui + 1 settings (minimal Phase 3 footprint; ui/settings extended later)"

patterns-established:
  - "Nested namespace catalog: top-level groups (auth/db/errors/ui/settings) → optional sub-group → leaf string"
  - "en.json is shape source-of-truth; es.json mirrors keys exactly"

requirements-completed: [I18N-04]

duration: 5min
completed: 2026-05-26
---

# Phase 03 Plan 11: Messages Catalogs Summary

**English + Spanish JSON catalogs populated with 5 namespaces (auth/db/errors/ui/settings), 21 leaf keys each, deep key equality enforced.**

## Performance

- **Duration:** 5 min
- **Started:** 2026-05-26T04:30:00Z
- **Completed:** 2026-05-26T04:35:13Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments
- Overwrote `messages/en.json` placeholder with 5-namespace catalog (16 auth keys + db.uri.required + errors.internal/locale_invalid + ui.button.loading + settings.language.title)
- Overwrote `messages/es.json` placeholder with Spanish translations preserving identical key structure
- Verified deep key equality (21 leaf paths both sides) so smoke-check in 03-12 will pass on first run
- Build remains clean: `npx tsc --noEmit` exits 0 and `bun run build` succeeds with next-intl provider mounted

## Task Commits

1. **Task 1: Create messages/en.json with 5 namespaces nested** — `10d7d6e` (feat)
2. **Task 2: Create messages/es.json with identical structure** — `e0ebf9e` (feat)

## Files Created/Modified
- `messages/en.json` — Populated 5 namespaces; consolidates all keys consumed by zod validators in `src/modules/session/server/validator.ts`, Exception messages in `src/modules/session/server/actions.ts`, the Phase 2 D-39 masking default in `src/services/safe.ts`, and the SetLocaleBody validator in `src/modules/intl/server/validator.ts`
- `messages/es.json` — Mirror of en.json key shape with Spanish values throughout

## Decisions Made
- **Tab indentation in JSON files**: matched repo Prettier setting `useTabs: true` to avoid format-on-save churn. Plan template showed spaces but consistency with the rest of the repo wins.
- **21-key minimum surface**: stuck to exactly the keys named in plan acceptance criteria; resisted urge to pre-populate Phase 6+ UI strings (would create dead translations and ownership confusion).

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None.

## User Setup Required

None - catalogs are pure code artifacts.

## Next Phase Readiness
- Plan 03-12 (locale-switcher + AGENTS.md + smoke-check) can now extend `check-foundations.ts` with the deep key equality assertion against real catalog content (not against `{}`)
- IntlMessages augmentation in 03-10 now resolves to a real shape — typed `useTranslations()` calls in future phases will catch missing keys at compile time
- ExceptionCode→i18n mapping is complete: all 12 codes added in Phase 1 FOUND-02 have matching `auth.*` translations in both locales

## Self-Check: PASSED

- FOUND: messages/en.json (real catalog content, not placeholder)
- FOUND: messages/es.json (real catalog content, not placeholder)
- FOUND commit: 10d7d6e (Task 1)
- FOUND commit: e0ebf9e (Task 2)
- VERIFIED: `node -e "JSON.parse(...)"` succeeds for both files
- VERIFIED: deep key equality between en.json and es.json (21 leaf keys each)
- VERIFIED: `npx tsc --noEmit` exits 0
- VERIFIED: `bun run build` exits 0 (next-intl loads catalogs cleanly)

---
*Phase: 03-internationalization-cookie-based-no-url-routing*
*Completed: 2026-05-26*
