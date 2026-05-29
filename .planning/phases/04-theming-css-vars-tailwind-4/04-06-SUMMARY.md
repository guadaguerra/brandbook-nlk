---
phase: 04-theming-css-vars-tailwind-4
plan: 06
subsystem: database
tags: [database, mongoose, refactor, dbuser, dot-notation, preferences-subdoc, infra-module]

requires:
  - phase: 02-database-mongoose
    provides: "Schema<DBUser> explicit typing (D-15) + UserModel via defineModel — preserved invariants the refactor lays new field on top of"
  - phase: 03-internationalization-cookie-based-no-url-routing
    provides: "setLocale action + getUserLocale query (Phase 3 territory refactored in-phase) + SUPPORTED_LOCALES/SupportedLocale source-of-truth (untouched)"
  - phase: 04-theming-css-vars-tailwind-4
    provides: "THEME_MODES + ThemeMode (Wave 1 / 04-02) — newly imported by database/users for the preferences.theme enum + type"
provides:
  - "DBUserPreferences type ({ locale?: SupportedLocale; theme?: ThemeMode }) — new export from src/modules/database/users/types.ts"
  - "DBUser.preferences?: DBUserPreferences — replaces flat DBUser.locale?"
  - "Mongoose user schema preferences subdoc (default: () => ({}), _id: false, inner locale + theme enums) — accepts dot-notation atomic writes from both setLocale and Plan 04 setTheme without clobbering"
  - "setLocale dot-notation write path (`{ \"preferences.locale\": data.locale }`) — symmetric with Plan 04 setTheme's `{ \"preferences.theme\": data.theme }`"
  - "getUserLocale read path documented for Phase 8 as `auth?.user.preferences?.locale`"
affects: [04-04, 04-07, 04-08, database, users-model, intl-server, future-phase-8-auth]

tech-stack:
  added: []
  patterns:
    - "Mongoose typed subdoc with `type` wrapper + `default: () => ({})` + `_id: false` — guarantees subdoc auto-init for new docs and keeps wire payload clean of synthetic ObjectIds (RESEARCH § Pattern 6)"
    - "Mongo dot-notation atomic field operator (`{ \"preferences.locale\": value }`) — siblings update independently without `$set` conflicts or subdoc-replacement clobbering"
    - "Cross-infra type-only and value imports between sibling infra modules (database → theme) permitted by eslint-plugin-boundaries infra→infra rule"
    - "Variant projections via Pick/Omit auto-inherit new subdoc field shape — BasicUser excludes preferences (identity-only Pick); FullUser/User include preferences via Omit (no edit to populates/with-user.ts required)"

key-files:
  created: []
  modified:
    - "src/modules/database/users/types.ts — added DBUserPreferences type + ThemeMode import; replaced flat DBUser.locale? with DBUser.preferences?: DBUserPreferences. BasicUser/FullUser/User unchanged."
    - "src/modules/database/users/model.ts — added THEME_MODES import; replaced flat `locale` schema field with `preferences` typed subdoc (inner locale + theme enums, default null; subdoc default () => ({}); _id: false). All other schema fields, hooks, plugins, defineModel preserved."
    - "src/modules/intl/server/actions.ts — refactored setLocale Mongo update to dot-notation `{ \"preferences.locale\": data.locale }`. Inline comment updated to user.preferences.locale. All surrounding scaffolding (try/catch, validate, cookies, authorization, connect, revalidatePath, return shape, outer catch) preserved verbatim."
    - "src/modules/intl/server/queries.ts — updated getUserLocale JSDoc + Phase 8 TODO comment to reference user.preferences.locale / auth?.user.preferences?.locale. Body and signature unchanged."

key-decisions:
  - "D-47 enacted: DBUser carries a `preferences?: DBUserPreferences` optional subdoc instead of flat `locale?`. Two preference fields (locale, theme) share the same subdoc namespace so future Phase 8 sign-up can populate either or both atomically."
  - "D-48 enacted on the Mongoose schema: typed subdoc with the `type` wrapper, `default: () => ({})` arrow function (no shared mutable reference), `_id: false` (subdocs do not need their own ObjectId), inner fields default `null` so absent preferences read as `null` not `undefined`."
  - "D-49 verified: `BasicUser = Pick<User, \"uid\" | \"id\" | \"name\" | \"avatar\">` automatically excludes `preferences` (identity-only Pick); `FullUser = User = Omit<DBUser, \"_id\" | \"password\">` automatically includes `preferences` via negative Omit. No edit to populates/with-user.ts required — VARIANT_SELECTS.basic is a positive projection `{ uid: 1, id: 1, name: 1, avatar: 1 }` (already excludes preferences) and VARIANT_SELECTS.full is a negative projection `{ password: 0 }` (already includes preferences)."
  - "D-50 enacted: setLocale now writes `{ \"preferences.locale\": data.locale }` via dot-notation atomic field operator. Symmetric with Plan 04's setTheme dot-notation write. Replacing the subdoc as a whole (`{ preferences: { locale: ... } }`) would have clobbered a concurrent setTheme write — explicitly forbidden in the inline comment."
  - "D-51 enacted: getUserLocale JSDoc + Phase 8 TODO comment reflect the new read path (`auth?.user.preferences?.locale`). Body remains `return null;` because Phase 3 mock auth is null; Phase 8 will activate the read."
  - "D-52 enacted: cross-infra imports database → theme (`import type { ThemeMode }` in types.ts, `import { THEME_MODES }` in model.ts) are permitted by eslint-plugin-boundaries infra→infra rule (eslint.config.mjs:48). `bun run build` passes — no boundary violations introduced by Plan 04-06."
  - "No data migration needed (RESEARCH § Pitfall 6): in-memory mock DB has no user.locale data; Mongoose `strict: true` strips orphan `locale` fields on next save when production data arrives in Phase 8."

patterns-established:
  - "Preferences subdoc pattern is the canonical shape for per-user opt-in preferences (locale, theme, future notification settings, etc.). Plans 04-04 (setTheme) and 04-06 (this plan) both target the same subdoc — future preference fields land here using the same dot-notation pattern."

requirements-completed: [THEME-02]

duration: ~3min
completed: 2026-05-29
---

# Phase 04 Plan 06: DBUser Preferences Refactor Summary

**Refactor flat DBUser.locale into a `preferences?: { locale?, theme? }` subdoc and migrate the Phase 3 setLocale write path + getUserLocale read documentation to dot-notation atomic field operators — making the schema, types, and write paths consistent with Plan 04's setTheme and ready for Phase 8 sign-up wiring.**

## Performance

- **Duration:** ~3 min
- **Started:** 2026-05-29T14:08Z
- **Completed:** 2026-05-29T14:12Z
- **Tasks:** 2 / 2
- **Files modified:** 4 (no files created)

## Accomplishments

- Introduced `DBUserPreferences = { locale?: SupportedLocale; theme?: ThemeMode }` as a new top-level type export from `src/modules/database/users/types.ts`. Replaces the flat `DBUser.locale?` field with `DBUser.preferences?: DBUserPreferences` per D-47.
- Refactored the Mongoose user schema: removed the flat `locale: { type: String, enum: SUPPORTED_LOCALES, default: null }` field and replaced it with the canonical typed-subdoc shape (`preferences: { type: { locale, theme }, default: () => ({}), _id: false }`) per D-48 + RESEARCH § Pattern 6. Both inner enums (`SUPPORTED_LOCALES` and `THEME_MODES`) wire to the same source-of-truth tuples used by Plan 04's `setTheme` validator and the Phase 3 `setLocale` validator.
- Migrated the Phase 3 `setLocale` action (in-phase refactor of Phase 3 territory, justified by D-47: no production data; merging the migration with the theme refactor avoids two sequential edits when Phase 8 lands) to write via Mongo dot-notation `{ "preferences.locale": data.locale }` — symmetric with Plan 04-04's `setTheme` write `{ "preferences.theme": data.theme }`. Inline comment + log labels updated to the new field path. All surrounding scaffolding (cookies, authorization, connect, revalidatePath, return shape, outer catch) preserved verbatim.
- Updated `getUserLocale` (Phase 3 query) JSDoc + Phase 8 TODO comment to reference the new path (`user.preferences.locale` / `auth?.user.preferences?.locale`). The function body remains `return null;` because Phase 3 mock auth is null; Phase 8 will activate the read.
- `populates/with-user.ts` verified read-only and untouched: `VARIANT_SELECTS.basic` (positive projection `{ uid: 1, id: 1, name: 1, avatar: 1 }`) already excludes `preferences`; `VARIANT_SELECTS.full` (negative projection `{ password: 0 }`) already includes it. Per RESEARCH Open Question 2, no edit required.
- `bun run build` passes after both tasks — TypeScript validates that `Schema<DBUser>` and `DBUser` are consistent with the new subdoc shape.

## Task Commits

1. **Task 1: Refactor DBUser type and Mongoose schema (preferences subdoc)** — `9e95dee` (refactor)
2. **Task 2: Refactor Phase 3 setLocale + getUserLocale to use preferences subdoc paths** — `cdb7079` (refactor)

_The orchestrator owns the metadata commit (SUMMARY.md + STATE.md + ROADMAP.md) after the wave completes — Plan 04-06 emits only the per-task commits above per worktree convention._

## Files Created/Modified

### Created

None.

### Modified

- **`src/modules/database/users/types.ts`** — Added `import type { ThemeMode } from "@/modules/theme/constants/themes";`. Exported new `DBUserPreferences` type (Spanish JSDoc explaining the subdoc rationale and dot-notation invariant). Replaced flat `locale?: SupportedLocale` field on `DBUser` with `preferences?: DBUserPreferences`. The `SupportedLocale` import remains (used by `DBUserPreferences.locale`). `User`, `BasicUser`, `FullUser` declarations unchanged — they auto-inherit the new shape via existing Pick/Omit operations.
- **`src/modules/database/users/model.ts`** — Added `import { THEME_MODES } from "@/modules/theme/constants/themes";`. Replaced the flat `locale: { type: String, enum: SUPPORTED_LOCALES, default: null }` schema field with the typed-subdoc shape:
  ```ts
  preferences: {
      type: {
          locale: { type: String, enum: SUPPORTED_LOCALES, default: null },
          theme: { type: String, enum: THEME_MODES, default: null },
      },
      default: () => ({}),
      _id: false,
  },
  ```
  All other schema fields (`uid`, `name`, `email`, `password`, `avatar`, `isEnabled`, `deletedAt`), the `pre("validate")` hook, the `autoIncrement`/`softDelete` plugins, `toJSON.transform`, and the `defineModel` export are unchanged. `new Schema<DBUser>(...)` explicit typing (D-15) preserved.
- **`src/modules/intl/server/actions.ts`** — Migrated the `findOneAndUpdate` write in the opportunistic-sync branch from the flat shape `{ locale: data.locale }` to the dot-notation atomic-field shape `{ "preferences.locale": data.locale }` (D-50). Updated the inline comment on the surrounding branch ("sync user.locale" → "sync user.preferences.locale") and added a new inline comment on the write line explaining why subdoc replacement (`{ preferences: { locale: ... } }`) is forbidden. The action's return value (`return { locale: data.locale }`) is unchanged — the action's payload is independent of the DB persistence shape.
- **`src/modules/intl/server/queries.ts`** — Updated the `getUserLocale` JSDoc from `Lee user.locale desde la session si existe.` to `Lee user.preferences.locale desde la session si existe.` and the Phase 8 TODO comment from `if (auth?.user.locale) return auth.user.locale;` to `if (auth?.user.preferences?.locale) return auth.user.preferences.locale;` (D-51). Function signature, `safe` wrapper, and `return null;` body unchanged. `getRequestLocale` and `getLocale` orchestrator untouched.

## Decisions Made

- **In-phase retroactive refactor of Phase 3 territory (D-47).** The `setLocale` action and `getUserLocale` query were both authored in Phase 3 with the flat `locale` field. The refactor lands in Phase 4 (not as a sequential Phase 3 patch) because: (1) Phase 3 is still mock — no production data uses the field; (2) merging the migration with the Plan 04 theme refactor avoids two sequential commits/PRs on the same files when Phase 8 sign-up wiring lands; (3) the Wave 1 `THEME_MODES` constant becomes a prerequisite, so the refactor naturally belongs to Wave 3 after `04-02` ships.
- **`default: () => ({})` arrow function (not bare `{}`).** Mongoose canonical pattern: a bare object literal as `default` would be a shared mutable reference across all new docs; the arrow returns a fresh object each time. Documented inline as part of the schema decision per RESEARCH § Pattern 6.
- **`_id: false` on the subdoc.** Mongoose auto-generates an ObjectId on every subdoc by default; for a preferences subdoc that ObjectId has no business meaning, bloats the wire payload, and would surface in `toJSON` output. Explicit disable per D-48.
- **Inner fields default `null` (not `undefined`).** Reads of an unset preference return `null` (Mongo-native absent value) which is distinguishable from "subdoc not yet initialized." Consistent with the rest of the User schema (`avatar`, `deletedAt`).
- **Inline comment on the dot-notation write line documents the clobbering invariant.** Future maintainers reading the action see the rule at the call site, not only in this SUMMARY or in RESEARCH. Encodes the T-04-04 mitigation (sibling-field clobbering) where the threat is realized.
- **No edit to `populates/with-user.ts`.** Verified by Open Question 2 in 04-RESEARCH: `VARIANT_SELECTS.basic` is positive (lists fields → `preferences` automatically excluded); `VARIANT_SELECTS.full` is negative (lists field exclusions → `preferences` automatically included). The variant projection types (`BasicUser`, `FullUser`) follow the same logic via Pick/Omit. The refactor is transparent to the populate helpers.
- **No edit to `scripts/seed.ts`.** Per RESEARCH § Pitfall 6, the seed sets only `email`, `name`, `password`. Mongoose's subdoc default (`default: () => ({})`) auto-initializes `preferences` to `{}` for each seeded user — no seed changes required.

## Deviations from Plan

None — plan executed exactly as written. Both tasks landed verbatim per the plan's action sections.

**Total deviations:** 0
**Impact on plan:** None.

## Issues Encountered

- **Pre-existing lint error in `src/types/intl.d.ts:16:29`** (LINT-01) — `boundaries/element-types` reports "There is no rule allowing dependencies from elements of type \"types\" to elements of type \"infra\"". Confirmed via `git show HEAD:src/types/intl.d.ts` that the offending import (`import type messagesEn from "../modules/intl/locales/en.json";`) pre-existed Plan 04-06 (originates in Phase 3, see deferred-items.md entry from Plan 04-01). Out of scope per executor SCOPE BOUNDARY rule: my changes only touch `src/modules/database/users/{types,model}.ts` and `src/modules/intl/server/{actions,queries}.ts`. None of those files contribute new lint violations. Already tracked in `.planning/phases/04-theming-css-vars-tailwind-4/deferred-items.md` § LINT-01 — no additional logging needed.

## User Setup Required

None — no external service configuration required.

## Next Phase Readiness

- **Plan 04-04 (server queries/actions for theme — running in parallel in Wave 2):** unblocked retroactively. Plan 04-04's `setTheme` write target (`{ "preferences.theme": data.theme }`) now lands on a schema that accepts the subdoc shape, with the sibling `preferences.locale` write path already migrated to the same atomic-field pattern. No clobbering risk between the two writes.
- **Plan 04-07 (root layout mount — Wave 4):** unaffected by this plan directly, but indirectly: the layout's locale + theme resolution chain will read from a user document whose `preferences` subdoc is the source of truth. The chain currently falls back to cookie + Accept-Language because authorization() is still mock; Phase 8 will activate user.preferences.locale and user.preferences.theme reads transparently.
- **Plan 04-08 (foundations smoke check — Wave 5):** unblocked. The smoke check can now assert `new UserModel({ email, name, password }).preferences === {}` (auto-init from default factory), and that sequential `findOneAndUpdate` calls with `"preferences.theme"` and `"preferences.locale"` produce `user.preferences === { theme, locale }` (no clobbering).
- **Phase 8 (auth real):** ready to consume the new shape. Sign-up handler will write `preferences: { locale: <accept-language match>, theme: <default-or-cookie> }` on user creation; sign-in will hydrate `user.preferences` into the AuthPayload so `getUserLocale` and a future `getUserTheme` can return live data.

## Self-Check

- `src/modules/database/users/types.ts` — FOUND
- `src/modules/database/users/model.ts` — FOUND
- `src/modules/intl/server/actions.ts` — FOUND
- `src/modules/intl/server/queries.ts` — FOUND
- Commit `9e95dee` (Task 1: types + model refactor) — FOUND
- Commit `cdb7079` (Task 2: setLocale + getUserLocale path refactor) — FOUND
- `bun run build` (post-Task-1) — PASSED (Compiled successfully, TypeScript validated)
- `bun run build` (post-Task-2) — PASSED (Compiled successfully, TypeScript validated)
- Source assertions Task 1 (DBUserPreferences exported, preferences? on DBUser, ThemeMode import, THEME_MODES import, `_id: false`, `default: () => ({})`, enum THEME_MODES, enum SUPPORTED_LOCALES, flat `locale` field removed from both files) — PASSED
- Source assertions Task 2 (`"preferences.locale": data.locale` in actions.ts, `auth?.user.preferences?.locale` in queries.ts JSDoc/TODO, flat `findOneAndUpdate({...}, { locale: data.locale })` removed) — PASSED
- `populates/with-user.ts` — UNCHANGED (verified via `git status` — not in modified list)

## Self-Check: PASSED

---
*Phase: 04-theming-css-vars-tailwind-4*
*Plan: 06*
*Completed: 2026-05-29*
