---
phase: 03-internationalization-cookie-based-no-url-routing
plan: 06
subsystem: database
tags: [mongoose, intl, locale, dbuser, cross-infra-import, boundaries, zod]

# Dependency graph
requires:
  - phase: 03-internationalization-cookie-based-no-url-routing/02
    provides: SUPPORTED_LOCALES tuple + SupportedLocale type at src/modules/intl/constants/locales.ts
  - phase: 02-database-mongoose
    provides: DBUser type + userSchema (Phase 2 D-15 explicit Schema<DBUser>, D-19 BasicUser-as-identity, D-21 DBCollection enum)
  - phase: 01-foundation
    provides: eslint-plugin-boundaries config recognizing intl as infra (D-20)
provides:
  - "DBUser.locale?: SupportedLocale field (optional)"
  - "userSchema locale field with enum: SUPPORTED_LOCALES + default: null"
  - "First codebase-wide cross-infra import: database -> intl/constants/locales (proves Phase 1 boundaries config permits the flow)"
affects:
  - 03-07-intl-server-queries (getLocale fallback chain reads user.locale)
  - 03-09-set-locale-action (setLocale persists to user.locale via db.Users)
  - 03-10-provider-mount-and-augmentation (Phase 3 wiring of the persisted preference)
  - 08-auth-real (when real users persist, user.locale becomes source of truth)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Cross-infra import (database -> intl/constants/locales) — pattern available for future infra-to-infra dependencies (notifications, analytics, etc.)"
    - "Mongoose enum from `as const` tuple — schema enum reuses the same SUPPORTED_LOCALES tuple consumed by the validator/matcher (defense-in-depth without duplication)"

key-files:
  created: []
  modified:
    - "src/modules/database/users/types.ts — added `import type { SupportedLocale }` + `locale?: SupportedLocale` on DBUser"
    - "src/modules/database/users/model.ts — added runtime `import { SUPPORTED_LOCALES }` + schema field `locale: { type: String, enum: SUPPORTED_LOCALES, default: null }`"

key-decisions:
  - "D-16/D-17 carried: locale field is OPTIONAL on the type (`?`) and DEFAULT NULL on the schema — existing users have no migration burden; the fallback chain in getLocale (plan 03-07) reads null gracefully."
  - "D-18 honored: cross-infra import uses `@/...` alias (cross-module convention) — `import type { SupportedLocale }` in types.ts and `import { SUPPORTED_LOCALES }` (runtime) in model.ts. Type-only vs runtime distinction respects the actual usage at each call site."
  - "D-19 honored: BasicUser stays `Pick<User, 'uid' | 'id' | 'name' | 'avatar'>` — locale is NOT identity. VARIANT_SELECTS.basic in populates/with-user.ts:28 verified unchanged (still `{ uid: 1, id: 1, name: 1, avatar: 1 }`)."
  - "Defense-in-depth (T-03-06-01): Mongoose `enum: SUPPORTED_LOCALES` rejects invalid locales at the document validation layer even if a future caller bypasses validate.ts."

patterns-established:
  - "Cross-infra import pattern: `import type { X }` for types, `import { Y }` (runtime) for tuples/enums needed at schema construction. Both use the `@/...` alias."
  - "Reusing `as const` tuples for Mongoose schema enums: a single source of truth (SUPPORTED_LOCALES) drives the literal-union type, the matcher, and the schema-level constraint."

requirements-completed: [I18N-01]

# Metrics
duration: ~2min
completed: 2026-05-25
---

# Phase 03 Plan 06: dbuser-locale-extension Summary

**Extended DBUser with `locale?: SupportedLocale` and added a matching Mongoose schema field using `enum: SUPPORTED_LOCALES`, establishing the first cross-infra import (database -> intl) and proving the Phase 1 boundaries config permits infra-to-infra dependencies.**

## Performance

- **Duration:** ~2 minutes
- **Started:** 2026-05-26T00:50:15Z
- **Completed:** 2026-05-26T00:52:09Z
- **Tasks:** 3 (2 with file edits + commits; 1 verification-only, no edit)
- **Files modified:** 2

## Accomplishments

- `DBUser` carries an optional `locale?: SupportedLocale` field — propagates to `User`/`FullUser` via `Omit` and is deliberately excluded from `BasicUser` via `Pick`.
- `userSchema` declares `locale: { type: String, enum: SUPPORTED_LOCALES, default: null }` — DB-layer rejection of invalid locales, with `null` as the default for unset preferences.
- Cross-infra import `database -> intl/constants/locales` resolves at lint, build, and runtime — proving Phase 1 D-19 boundaries config is correctly permissive (intl is listed as infra at `eslint.config.mjs:21`, and the rule `from: "infra", allow: ["infra", ...]` at line 48 covers the flow).
- Runtime smoke confirmed that `SUPPORTED_LOCALES` emits at module-eval time (no regression of the Phase 1 `declare enum` issue) AND that the userSchema actually carries the `locale` path with `enumValues = ["en", "es"]`.
- VARIANT_SELECTS.basic remains `{ uid: 1, id: 1, name: 1, avatar: 1 }` — type-to-projection sync preserved per Phase 2 D-19 + the inline sync-comment at `populates/with-user.ts:25`.

## Task Commits

Each task was committed atomically:

1. **Task 1: Extend DBUser type with locale?: SupportedLocale** — `bd05971` (feat)
2. **Task 2: Extend userSchema with locale field (Mongoose enum + default null)** — `d8462bd` (feat)
3. **Task 3: Verify VARIANT_SELECTS.basic unchanged + smoke import resolves at runtime** — verification-only, no commit (no file edits)

**Plan metadata:** committed separately after this SUMMARY (docs commit).

## Files Created/Modified

- `src/modules/database/users/types.ts` — added type-only import of `SupportedLocale` and the `locale?: SupportedLocale` field on `DBUser`. Variants `User`/`BasicUser`/`FullUser` unchanged (locale propagates via `Omit`, is excluded from `Pick`).
- `src/modules/database/users/model.ts` — added runtime import of `SUPPORTED_LOCALES` and the schema field `locale: { type: String, enum: SUPPORTED_LOCALES, default: null }` inside the existing `new Schema<DBUser>(...)` block.

## Decisions Made

None beyond the plan — followed D-16, D-17, D-18, D-19 exactly. Type-only vs runtime import distinction (one file each) reflects the actual usage: `types.ts` needs only the type, `model.ts` needs the literal tuple for Mongoose's `enum:` option.

## Deviations from Plan

None — plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- Ready for plan 03-07 (`intl-server-queries`): `getLocale()` can read `user.locale` from the `Auth.user` shape returned by `authorization()`; the fallback chain (`user.locale ?? cookie ?? Accept-Language ?? DEFAULT_LOCALE`) is unblocked.
- Ready for plan 03-09 (`set-locale-action`): `setLocale` can persist `body.locale` to `user.locale` via `db.Users.findOneAndUpdate` once auth lands (Phase 8). For Phase 3, the action will only update the cookie — but the DB contract is in place.
- Plan 03-10 (`provider-mount-and-augmentation`) consumes `getLocale()` and is unaffected by this plan directly.

## Verification

- `npx tsc --noEmit` → exits 0
- `bun lint` → exits 0 (only pre-existing `boundaries/element-types` deprecation warnings, not introduced here)
- `bun run build` → exits 0 (`✓ Compiled successfully in 2.0s`)
- `bun run check:foundations` → "All foundations checks passed"
- Runtime smoke (`bun -e ...`) → `cross-infra import + schema field OK [ "en", "es" ]`
- `grep` acceptance assertions for all 3 tasks → match counts as specified in the plan

## Self-Check: PASSED

- FOUND: `src/modules/database/users/types.ts` contains `import type { SupportedLocale } from "@/modules/intl/constants/locales"` and `locale?: SupportedLocale`
- FOUND: `src/modules/database/users/model.ts` contains `import { SUPPORTED_LOCALES } from "@/modules/intl/constants/locales"` and `locale: { type: String, enum: SUPPORTED_LOCALES, default: null }`
- FOUND: `BasicUser = Pick<User, "uid" | "id" | "name" | "avatar">` preserved (no locale)
- FOUND: `VARIANT_SELECTS.basic` at `src/modules/database/users/populates/with-user.ts:28` is `{ uid: 1, id: 1, name: 1, avatar: 1 }` (no locale leak)
- FOUND commit bd05971 (Task 1)
- FOUND commit d8462bd (Task 2)

---
*Phase: 03-internationalization-cookie-based-no-url-routing*
*Completed: 2026-05-25*
