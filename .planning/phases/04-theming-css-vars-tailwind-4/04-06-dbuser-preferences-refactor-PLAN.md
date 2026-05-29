---
phase: 04-theming-css-vars-tailwind-4
plan: 06
type: execute
wave: 3
depends_on: [04-02]
files_modified:
  - src/modules/database/users/types.ts
  - src/modules/database/users/model.ts
  - src/modules/intl/server/actions.ts
  - src/modules/intl/server/queries.ts
autonomous: true
requirements: [THEME-02]
tags: [database, mongoose, refactor, dbuser, dot-notation]

must_haves:
  truths:
    - "DBUser type carries `preferences?: DBUserPreferences` subdoc where `DBUserPreferences = { locale?: SupportedLocale; theme?: ThemeMode }`"
    - "The flat `locale?: SupportedLocale` field on DBUser is removed (Phase 3 territory refactored)"
    - "Mongoose Schema<DBUser> defines `preferences` as a typed subdoc with `default: () => ({})` and `_id: false`, with inner `locale` enum SUPPORTED_LOCALES and inner `theme` enum THEME_MODES"
    - "`setLocale` (intl/server/actions.ts) writes via dot-notation `{ \"preferences.locale\": data.locale }` instead of flat `{ locale: data.locale }`"
    - "`getUserLocale` (intl/server/queries.ts) TODO comment + JSDoc reference `auth?.user.preferences?.locale` instead of `auth?.user.locale`"
    - "BasicUser variant remains identity-only (no `preferences`); FullUser/User include `preferences` transitively via Omit<DBUser, ...> — no edit to populates/with-user.ts required (verified via VARIANT_SELECTS positive/negative projection semantics)"
    - "Covers CONTEXT decisions D-47 (DBUser shape new — `preferences?: DBUserPreferences` subdoc), D-48 (Mongoose schema with `_id: false` + `default: () => ({})` + nested enum types), D-49 (variant updates: BasicUser excludes preferences, FullUser/User include), D-50 (refactor setLocale to dot-notation `{ 'preferences.locale': data.locale }` in Phase 3 territory), D-51 (refactor getUserLocale read path to `auth?.user.preferences?.locale`), D-52 (cross-infra import `THEME_MODES` from `@/modules/theme/constants/themes` allowed by eslint-plugin-boundaries infra→infra)"
  artifacts:
    - path: "src/modules/database/users/types.ts"
      provides: "DBUser with preferences subdoc; DBUserPreferences type"
      contains: "preferences?: DBUserPreferences"
    - path: "src/modules/database/users/model.ts"
      provides: "Mongoose schema with preferences subdoc (locale + theme enums)"
      contains: 'preferences:'
    - path: "src/modules/intl/server/actions.ts"
      provides: "setLocale with dot-notation 'preferences.locale' Mongo update"
      contains: '"preferences.locale": data.locale'
    - path: "src/modules/intl/server/queries.ts"
      provides: "getUserLocale TODO + JSDoc referencing user.preferences.locale"
      contains: "preferences?.locale"
  key_links:
    - from: "src/modules/database/users/model.ts"
      to: "src/modules/theme/constants/themes.ts"
      via: "import { THEME_MODES } from @/modules/theme/constants/themes"
      pattern: 'import \{ THEME_MODES \} from "@/modules/theme/constants/themes"'
    - from: "src/modules/database/users/types.ts"
      to: "src/modules/theme/constants/themes.ts"
      via: "import type { ThemeMode } from @/modules/theme/constants/themes"
      pattern: 'import type \{ ThemeMode \} from "@/modules/theme/constants/themes"'
---

<objective>
Refactor `DBUser` from a flat `locale?: SupportedLocale` field (Phase 3) to a `preferences?: { locale?, theme? }` subdoc (D-47), and update the Phase 3 `setLocale` action + `getUserLocale` query to use the new path with Mongo dot-notation for atomic field-level writes (D-50, D-51). The Mongoose schema gets `preferences` as a typed subdoc with `default: () => ({})` and `_id: false` (D-48, RESEARCH § Pattern 6). This is an in-phase retroactive refactor of Phase 3 territory justified by D-47: Phase 3 is not yet consumed by real auth (still mock), no production data exists, and merging the migration with the theme refactor avoids two sequential edits when Phase 8 lands. Satisfies THEME-02 (DB sync surface ready).

Purpose: Plan 04's `setTheme` action writes `{ "preferences.theme": data.theme }`. That write would silently no-op (or worse, fail) if the underlying schema didn't accept the subdoc shape. This plan makes the schema, type, and Phase 3 write/read paths consistent with the subdoc model so all three Mongo update paths (setLocale, setTheme, future Phase 8 sign-up) coexist without clobbering each other.

Output:
- `src/modules/database/users/types.ts` — DBUserPreferences type + DBUser shape refactor (flat locale removed; preferences subdoc added).
- `src/modules/database/users/model.ts` — schema `locale` field replaced by `preferences` subdoc with locale + theme enums.
- `src/modules/intl/server/actions.ts` — `findOneAndUpdate` write becomes `{ "preferences.locale": data.locale }` (single-line change at line 43).
- `src/modules/intl/server/queries.ts` — `getUserLocale` JSDoc + TODO comment reference `user.preferences?.locale` instead of `user.locale`.
- `src/modules/database/users/populates/with-user.ts` — verified READ-ONLY (no change required per Open Question 2: `basic` is a positive projection that already excludes `preferences`; `full` is a negative projection that already includes it).
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/PROJECT.md
@.planning/ROADMAP.md
@.planning/STATE.md
@.planning/phases/04-theming-css-vars-tailwind-4/04-CONTEXT.md
@.planning/phases/04-theming-css-vars-tailwind-4/04-PATTERNS.md
@.planning/phases/04-theming-css-vars-tailwind-4/04-RESEARCH.md
@.planning/phases/02-database-mongoose/02-CONTEXT.md
@.planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md
@AGENTS.md

<interfaces>
<!-- Current files (the refactor targets) — executor edits these specific lines -->

From src/modules/database/users/types.ts (current; full file — locale flat field to be replaced):
```ts
import type { SupportedLocale } from "@/modules/intl/constants/locales";
import type { DBCommonEnable, DBCommonID, DBCommonMetadata } from "../types/common";

export type DBUser = DBCommonID &
    DBCommonMetadata &
    DBCommonEnable & {
        /** Nombre del usuario */
        name: string;
        /** Email del usuario (unique, lowercase, trim — enforzados por el schema). */
        email: string;
        /** Password hasheada. v1 plaintext ("12345"); Phase 8 introduce argon2id. */
        password: string;
        /** URL de la imagen de perfil; `null` por default hasta que el user suba avatar. */
        avatar: string | null;
        /** Preferencia de locale del usuario. `null`/`undefined` = no configurado, cae al cookie/Accept-Language. */
        locale?: SupportedLocale;
    };

/** Client-facing User — sin `_id` ni `password`. Lo que ven los consumidores fuera de `database/`. */
export type User = Omit<DBUser, "_id" | "password">;

/**
 * Variant para populates ligeros (`withUser({ variant: "basic" })`).
 * ...
 */
export type BasicUser = Pick<User, "uid" | "id" | "name" | "avatar">;

/** Variant para populates completos (`withUser({ variant: "full" })`). Igual a `User`. */
export type FullUser = User;
```

From src/modules/database/users/model.ts (current — the `locale` schema field at line 41 to be replaced):
```ts
import { Schema } from "mongoose";
import { nanoid } from "nanoid";
import { NANOID_SIZE } from "@/modules/database/constants";
import { defineModel } from "@/modules/database/helpers";
import { autoIncrement } from "@/modules/database/plugins/auto-increment";
import { softDelete } from "@/modules/database/plugins/soft-delete";
import { SUPPORTED_LOCALES } from "@/modules/intl/constants/locales";
import { DBCollection } from "../collection";
import type { DBUser } from "./types";
// ...
const userSchema = new Schema<DBUser>(
    {
        uid: { type: String, required: true, unique: true, index: true },
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
        password: { type: String, required: true },
        avatar: { type: String, default: null },
        isEnabled: { type: Boolean, default: true },
        deletedAt: { type: Date, default: null },
        locale: { type: String, enum: SUPPORTED_LOCALES, default: null },  // ← line 41, REPLACE
    },
    // ... { timestamps, versionKey, collection, toJSON }
);
```

From src/modules/intl/server/actions.ts (the line 43 to be refactored to dot-notation):
```ts
await db.Users.findOneAndUpdate({ uid: auth.userId }, { locale: data.locale });
```

From src/modules/intl/server/queries.ts (lines 11-18 — the JSDoc + TODO comment to be updated):
```ts
/**
 * Lee `user.locale` desde la session si existe. Phase 3 mock siempre devuelve null;
 * Phase 8 (auth real) lo populará leyendo la cookie de sesión + hydratando User desde db.
 */
export const getUserLocale = safe(async (): Promise<SupportedLocale | null> => {
    // TODO Phase 8: const [err, auth] = await authorization(); if (auth?.user.locale) return auth.user.locale;
    return null;
});
```
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Refactor DBUser type and Mongoose schema (preferences subdoc)</name>
  <files>src/modules/database/users/types.ts, src/modules/database/users/model.ts</files>
  <read_first>
    - src/modules/database/users/types.ts (current shape with flat `locale`)
    - src/modules/database/users/model.ts (current shape with flat `locale` enum field at line 41)
    - src/modules/theme/constants/themes.ts (Plan 02 — confirm `THEME_MODES` + `type ThemeMode` exports)
    - src/modules/intl/constants/locales.ts (Phase 3 — confirm `SUPPORTED_LOCALES` + `type SupportedLocale` exports for use in subdoc)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-PATTERNS.md § "src/modules/database/users/types.ts" lines 584-633 + § "src/modules/database/users/model.ts" lines 637-673
    - .planning/phases/04-theming-css-vars-tailwind-4/04-RESEARCH.md § "Pattern 6: Mongoose preferences subdoc" lines 451-478 (full Schema<T> excerpt + rationale for `_id: false` and `default: () => ({})`)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-CONTEXT.md § D-47 (DBUser shape: DBUserPreferences type + preferences? optional field), § D-48 (schema subdoc shape: type wrapper, default: () => ({}), _id: false, inner fields default null), § D-49 (variants: BasicUser excludes preferences by Pick; FullUser includes via Omit), § D-52 (cross-infra import allowed: database imports theme/constants)
    - .planning/phases/02-database-mongoose/02-CONTEXT.md § D-15 (`Schema<DBUser>` explicit typing — preserved)
  </read_first>
  <action>
    Edit `src/modules/database/users/types.ts`:
    1. Add a top-level import: `import type { ThemeMode } from "@/modules/theme/constants/themes";` (cross-infra import allowed per D-52 + eslint-plugin-boundaries config). Existing import of `SupportedLocale` from `@/modules/intl/constants/locales` stays.
    2. Add a new exported type ABOVE the `DBUser` declaration: `export type DBUserPreferences = { locale?: SupportedLocale; theme?: ThemeMode; };` with a Spanish JSDoc explaining this is the user-preferences subdoc.
    3. Inside the `DBUser` intersection type body: REMOVE the line `/** Preferencia de locale del usuario. ... */` followed by `locale?: SupportedLocale;`. REPLACE it with `/** Preferencias del usuario (subdoc Mongo-idiomatic). */` followed by `preferences?: DBUserPreferences;`.
    4. Leave the `User = Omit<DBUser, "_id" | "password">` declaration unchanged — `preferences` flows through transitively.
    5. Leave `BasicUser = Pick<User, "uid" | "id" | "name" | "avatar">` unchanged — `preferences` is NOT picked, identity-only per D-49.
    6. Leave `FullUser = User` unchanged.

    Edit `src/modules/database/users/model.ts`:
    1. Add a top-level import after the existing `SUPPORTED_LOCALES` import: `import { THEME_MODES } from "@/modules/theme/constants/themes";`. Cross-infra import is permitted (D-52 + boundaries config infra→infra).
    2. At line 41 (the current `locale: { type: String, enum: SUPPORTED_LOCALES, default: null }` line): REPLACE the entire line with a `preferences` subdoc per RESEARCH § Pattern 6 lines 461-468:
       ```
       preferences: {
           type: {
               locale: { type: String, enum: SUPPORTED_LOCALES, default: null },
               theme: { type: String, enum: THEME_MODES, default: null },
           },
           default: () => ({}),
           _id: false,
       },
       ```
       Use the literal source above (tabs(4), trailing comma on the outer line). Per D-48 + RESEARCH Pattern 6:
       - `_id: false` prevents auto-generation of an ObjectId on the subdoc (keeps wire payload clean).
       - `default: () => ({})` arrow function (not bare `{}`) guarantees every new user document has `preferences: {}` ready for dot-notation writes; arrow form avoids a shared mutable reference (Mongoose canonical pattern).
       - Inner `locale` and `theme` both `default: null` so `user.preferences.locale === null` (not undefined) when absent.
    3. Leave the rest of the schema unchanged: `uid`, `name`, `email`, `password`, `avatar`, `isEnabled`, `deletedAt` fields, the `pre("validate")` hook, plugin registrations, `defineModel` export. Schema typing `new Schema<DBUser>(...)` per D-15 (Phase 2 invariant) preserved.

    No data migration script needed (per RESEARCH § Pitfall 6: existing seeded users don't have `locale` populated; the schema change retroactively defaults new writes to `preferences: {}` and Mongoose `strict: true` will strip orphan `locale` fields on next save).
  </action>
  <verify>
    <automated>grep -q 'import type \{ ThemeMode \} from "@/modules/theme/constants/themes";' src/modules/database/users/types.ts &amp;&amp; grep -q 'export type DBUserPreferences = ' src/modules/database/users/types.ts &amp;&amp; grep -q 'preferences?: DBUserPreferences;' src/modules/database/users/types.ts &amp;&amp; ! grep -E '^\s*locale\?: SupportedLocale;\s*$' src/modules/database/users/types.ts &amp;&amp; grep -q 'import \{ THEME_MODES \} from "@/modules/theme/constants/themes";' src/modules/database/users/model.ts &amp;&amp; grep -q 'preferences:' src/modules/database/users/model.ts &amp;&amp; grep -q '_id: false' src/modules/database/users/model.ts &amp;&amp; grep -q 'default: () =&gt; (\{\})' src/modules/database/users/model.ts &amp;&amp; grep -q 'enum: THEME_MODES' src/modules/database/users/model.ts &amp;&amp; grep -q 'enum: SUPPORTED_LOCALES' src/modules/database/users/model.ts &amp;&amp; ! grep -E '^\s*locale: \{ type: String, enum: SUPPORTED_LOCALES, default: null \},' src/modules/database/users/model.ts &amp;&amp; bun build &amp;&amp; bun lint</automated>
  </verify>
  <acceptance_criteria>
    - Source assertion: src/modules/database/users/types.ts contains `import type { ThemeMode } from "@/modules/theme/constants/themes";`
    - Source assertion: types.ts contains `export type DBUserPreferences = { locale?: SupportedLocale; theme?: ThemeMode; };` (whitespace flexible)
    - Source assertion: types.ts DBUser intersection contains `preferences?: DBUserPreferences;`
    - Source removal: types.ts does NOT contain `locale?: SupportedLocale;` as a top-level field of DBUser (it remains only inside DBUserPreferences)
    - Source retention: types.ts still exports `User`, `BasicUser`, `FullUser` with their existing definitions
    - Source assertion: src/modules/database/users/model.ts contains `import { THEME_MODES } from "@/modules/theme/constants/themes";`
    - Source assertion: model.ts schema contains a `preferences: { type: { ... }, default: () => ({}), _id: false }` subdoc with inner `locale` (enum SUPPORTED_LOCALES) and `theme` (enum THEME_MODES) fields
    - Source removal: model.ts does NOT contain the previous flat `locale: { type: String, enum: SUPPORTED_LOCALES, default: null }` line
    - Source retention: `new Schema<DBUser>(...)` typing preserved (D-15 invariant); `uid`, `name`, `email`, `password`, `avatar`, `isEnabled`, `deletedAt`, plugins, hooks, `toJSON.transform`, `defineModel` all unchanged
    - Behavior: `bun build` completes (TypeScript validates DBUser ↔ Schema<DBUser> consistency)
    - Behavior: `bun lint` passes (eslint-plugin-boundaries permits infra → infra cross-imports per `eslint.config.mjs:48`)
  </acceptance_criteria>
  <done>
    DBUser carries the `preferences` subdoc with optional `locale`/`theme`; Mongoose schema accepts subdoc shape with default `{}` and no auto-generated `_id`; build + lint green; no flat `locale` field remains anywhere on DBUser.
  </done>
</task>

<task type="auto">
  <name>Task 2: Refactor Phase 3 setLocale + getUserLocale to use preferences subdoc paths</name>
  <files>src/modules/intl/server/actions.ts, src/modules/intl/server/queries.ts</files>
  <read_first>
    - src/modules/intl/server/actions.ts (line 43 — the flat `{ locale: data.locale }` Mongo update path)
    - src/modules/intl/server/queries.ts (lines 11-17 — JSDoc + TODO comment referencing `user.locale`)
    - src/modules/database/users/types.ts (Task 1 just refactored — confirm new shape with `preferences?.locale`)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-PATTERNS.md § "src/modules/intl/server/actions.ts (REFACTOR line 43)" lines 697-713 + § "src/modules/intl/server/queries.ts (REFACTOR TODO comment line 16)" lines 717-739
    - .planning/phases/04-theming-css-vars-tailwind-4/04-CONTEXT.md § D-50 (setLocale dot-notation `'preferences.locale'`), § D-51 (getUserLocale TODO comment update)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-RESEARCH.md § "Pattern 6: dot-notation atomic field operator" lines 478 (rationale: prevents clobbering preferences.theme)
  </read_first>
  <action>
    Edit `src/modules/intl/server/actions.ts`:
    1. Locate the `findOneAndUpdate` call (currently at line 43 per the source map). The full line reads:
       `await db.Users.findOneAndUpdate({ uid: auth.userId }, { locale: data.locale });`
    2. Replace it with dot-notation per D-50:
       `await db.Users.findOneAndUpdate({ uid: auth.userId }, { "preferences.locale": data.locale });`
       The key must be the quoted string `"preferences.locale"` (Mongo dot-notation atomic field operator). NEVER use `{ preferences: { locale: data.locale } }` — that would replace the entire `preferences` subdoc and clobber `preferences.theme` if a sibling `setTheme` write happened. This is the same invariant Plan 04's `setTheme` enforces for the reverse direction.
    3. The surrounding scaffolding (try/catch, `validate`, cookie write, `authorization`, `connect`, `revalidatePath`, `return { locale: data.locale }`, outer catch) remains unchanged.
    4. The comment on line 34 referring to "user.locale" (if present) can be updated to "user.preferences.locale" for accuracy, but is optional — focus on the functional change at the findOneAndUpdate line.

    Edit `src/modules/intl/server/queries.ts`:
    1. Locate the `getUserLocale` JSDoc and body (currently lines 11-18 per the source map).
    2. Update the JSDoc comment text from `Lee \`user.locale\` desde la session si existe.` to `Lee \`user.preferences.locale\` desde la session si existe.` (whitespace/exact wording flexible, but the new path `user.preferences.locale` must appear in the JSDoc).
    3. Update the TODO line (currently line 16) from `// TODO Phase 8: const [err, auth] = await authorization(); if (auth?.user.locale) return auth.user.locale;` to `// TODO Phase 8: const [err, auth] = await authorization(); if (auth?.user.preferences?.locale) return auth.user.preferences.locale;` per D-51.
    4. The `return null;` body stays unchanged (Phase 8 will activate the read; Phase 4 leaves the function dormant).
    5. The rest of the file (`getRequestLocale`, `getLocale` orchestrator) remains untouched.

    Do NOT touch `src/modules/database/users/populates/with-user.ts` — per RESEARCH Open Question 2, `VARIANT_SELECTS.basic` is a positive projection (`{ uid: 1, id: 1, name: 1, avatar: 1 }`) that automatically excludes `preferences`; `VARIANT_SELECTS.full` is a negative projection (`{ password: 0 }`) that automatically includes `preferences`. No edit required.

    Do NOT touch `scripts/seed.ts` — per RESEARCH § Pitfall 6, the seed only sets `email`, `name`, `password` (no `locale` field); the schema change is transparent for seeding.
  </action>
  <verify>
    <automated>grep -q 'db.Users.findOneAndUpdate(\{ uid: auth.userId \}, \{ "preferences.locale": data.locale \})' src/modules/intl/server/actions.ts &amp;&amp; ! grep -qE 'findOneAndUpdate\(\{ uid: auth\.userId \}, \{ locale: data\.locale \}\)' src/modules/intl/server/actions.ts &amp;&amp; grep -q 'auth?.user.preferences?.locale' src/modules/intl/server/queries.ts &amp;&amp; grep -q 'preferences\.locale' src/modules/intl/server/queries.ts &amp;&amp; ! grep -qE '// TODO Phase 8: const \[err, auth\] = await authorization\(\); if \(auth\?\.user\.locale\) return auth\.user\.locale;' src/modules/intl/server/queries.ts &amp;&amp; bun build &amp;&amp; bun lint</automated>
  </verify>
  <acceptance_criteria>
    - Source assertion: src/modules/intl/server/actions.ts contains the literal string `"preferences.locale": data.locale` inside a findOneAndUpdate call
    - Source removal: src/modules/intl/server/actions.ts does NOT contain `{ locale: data.locale }` as the update document of findOneAndUpdate (the flat form is gone)
    - Source removal: src/modules/intl/server/actions.ts does NOT contain `{ preferences: { locale: ... } }` shape (sub-doc replacement form — never use this)
    - Source retention: surrounding setLocale scaffolding intact — `await validate`, `await cookies`, `cookieStore.set(LOCALE_COOKIE, ...)`, `await authorization()`, `if (!authError && auth) { await connect(); ... }`, `revalidatePath("/", "layout")`, `return { locale: data.locale }`, outer catch with `Exception.isException` re-throw
    - Source assertion: src/modules/intl/server/queries.ts JSDoc of getUserLocale references `user.preferences.locale` (or equivalent backtick/code-fenced path)
    - Source assertion: TODO comment line in getUserLocale references `auth?.user.preferences?.locale` (optional-chain through preferences)
    - Source removal: TODO comment does NOT reference `auth?.user.locale` (the flat path)
    - Source retention: `export const getUserLocale = safe(...)` signature and `return null;` body unchanged
    - File NOT modified: src/modules/database/users/populates/with-user.ts (read-only verification only — VARIANT_SELECTS projections correctly handle `preferences` without edits per RESEARCH OQ2)
    - Behavior: `bun build` completes
    - Behavior: `bun lint` passes
  </acceptance_criteria>
  <done>
    setLocale writes via dot-notation `"preferences.locale"`; getUserLocale JSDoc + TODO reflect the new path; setTheme (Plan 04) and setLocale share the same `preferences.*` subdoc without clobbering each other.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| setLocale action → Mongo DB | The write path now uses dot-notation; the atomic field operator semantics prevent concurrent setTheme writes from racing with setLocale writes (separate fields, no $set conflict). |
| setTheme action → Mongo DB | Already enforced in Plan 04 to use dot-notation `"preferences.theme"`. This plan ensures the schema accepts that path and that the sibling `"preferences.locale"` write also uses dot-notation symmetrically. |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-04-04 | Tampering (sibling field clobbering) | setLocale Mongo update | mitigate | Dot-notation `"preferences.locale": data.locale` is an atomic field update — no path exists for it to overwrite `preferences.theme`. Symmetric with the Plan 04 setTheme write enforcement. |
</threat_model>

<verification>
- `bun lint` passes (no boundary violations; cross-infra import database → theme allowed).
- `bun build` completes (TypeScript validates DBUser shape consistency with Schema<DBUser>).
- Manual: instantiate `new UserModel({ email: "x@y.z", name: "X", password: "p" })` and assert `user.preferences` is `{}` (auto-initialized from `default: () => ({})`).
- Manual: `db.Users.findOneAndUpdate({ uid: "X" }, { "preferences.theme": "dark" })` followed by `db.Users.findOneAndUpdate({ uid: "X" }, { "preferences.locale": "es" })` results in `user.preferences === { theme: "dark", locale: "es" }` (no clobbering between the two writes).
- Phase 3 smoke checks unaffected (e.g. `LOCALE_COOKIE === ${APP_NAME}:locale`, `SUPPORTED_LOCALES` contents, en/es catalog parity all remain valid).
- `populates/with-user.ts` untouched; manual confirmation that calling `withUser({ variant: "basic" })` excludes `preferences` and `withUser({ variant: "full" })` includes it (covered by Plan 08 smoke check assertions if needed).
</verification>

<success_criteria>
- THEME-02 partially satisfied: the DB sync surface for `setTheme` is wired and consistent with the existing `setLocale` write path.
- DBUser carries the `preferences` subdoc; Mongoose schema accepts the shape with auto-init and `_id: false`.
- Phase 3 `setLocale` migrated to dot-notation symmetrically with Plan 04's `setTheme`; both writes coexist atomically.
- Variant shapes (`BasicUser`, `FullUser`) remain semantically correct per D-49.
- No data migration script needed (mock DB has no `locale` data; production DB will be wired in Phase 8).
</success_criteria>

<output>
After completion, create `.planning/phases/04-theming-css-vars-tailwind-4/04-06-SUMMARY.md`
</output>
