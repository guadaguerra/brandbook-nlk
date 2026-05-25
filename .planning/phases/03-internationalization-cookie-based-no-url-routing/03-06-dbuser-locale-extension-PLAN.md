---
phase: 03-internationalization-cookie-based-no-url-routing
plan: 06
type: execute
wave: 2
depends_on: [02]
files_modified:
  - src/modules/database/users/types.ts
  - src/modules/database/users/model.ts
autonomous: true
requirements: [I18N-01]

must_haves:
  truths:
    - "DBUser tiene un field opcional `locale?: SupportedLocale` (puede ser null/undefined hasta que el user setea)"
    - "El Mongoose userSchema declara `locale: { type: String, enum: SUPPORTED_LOCALES, default: null }`"
    - "FullUser (= User) automaticamente incluye `locale` via el Omit pattern"
    - "BasicUser NO incluye `locale` (no es identidad, Pick set sigue siendo `uid | id | name | avatar`)"
    - "VARIANT_SELECTS.basic en populates/with-user.ts NO agrega `locale: 1` (sync con BasicUser preserved)"
    - "El cross-infra import `database -> intl/constants/locales` pasa eslint-plugin-boundaries (ambos son infra)"
  artifacts:
    - path: "src/modules/database/users/types.ts"
      provides: "DBUser extendido con locale?: SupportedLocale"
      contains: "locale?: SupportedLocale"
    - path: "src/modules/database/users/model.ts"
      provides: "userSchema con field locale + cross-infra import"
      contains: "enum: SUPPORTED_LOCALES"
  key_links:
    - from: "src/modules/database/users/types.ts"
      to: "src/modules/intl/constants/locales.ts"
      via: "type import of SupportedLocale"
      pattern: "import type \\{ SupportedLocale \\}"
    - from: "src/modules/database/users/model.ts"
      to: "src/modules/intl/constants/locales.ts"
      via: "runtime import of SUPPORTED_LOCALES (for Mongoose schema enum)"
      pattern: "import \\{ SUPPORTED_LOCALES \\}"
---

<objective>
Extender `DBUser` con un field opcional `locale?: SupportedLocale` y el correspondiente Mongoose schema field. El sync user.locale del action `setLocale` (plan 03-09) lo consume.

Purpose: Phase 8 (auth real) usara `user.locale` como source of truth para users autenticados; Phase 3 deja el contrato listo + el cross-infra import autorizado. Tambien valida en codigo que el eslint-plugin-boundaries config (Phase 1 D-20) reconoce a `intl/` como infra y permite la flecha database -> intl/constants.
Output:
- `src/modules/database/users/types.ts` con el field nuevo + JSDoc en espanol.
- `src/modules/database/users/model.ts` con el campo en el Schema + import de SUPPORTED_LOCALES.
- BasicUser unchanged + VARIANT_SELECTS.basic unchanged (verified).
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md
@.planning/phases/03-internationalization-cookie-based-no-url-routing/03-RESEARCH.md
@.planning/phases/03-internationalization-cookie-based-no-url-routing/03-PATTERNS.md
@AGENTS.md
@src/modules/AGENTS.md
@src/modules/database/users/types.ts
@src/modules/database/users/model.ts
@src/modules/database/users/populates/with-user.ts
@src/modules/intl/constants/locales.ts
@eslint.config.mjs
@.planning/phases/02-database-mongoose/02-CONTEXT.md

<interfaces>
Current DBUser shape (src/modules/database/users/types.ts lines 1-27):
```ts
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
    };

/** Client-facing User — sin `_id` ni `password`. Lo que ven los consumidores fuera de `database/`. */
export type User = Omit<DBUser, "_id" | "password">;

export type BasicUser = Pick<User, "uid" | "id" | "name" | "avatar">;
export type FullUser = User;
```

Current userSchema (src/modules/database/users/model.ts lines 30-54):
```ts
const userSchema = new Schema<DBUser>(
    {
        uid: { type: String, required: true, unique: true, index: true },
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
        password: { type: String, required: true },
        avatar: { type: String, default: null },
        isEnabled: { type: Boolean, default: true },
        deletedAt: { type: Date, default: null },
    },
    {
        timestamps: true,
        versionKey: "__v",
        collection: DBCollection.USERS,
        toJSON: { transform: (_doc, ret) => { /* strip _id/__v/password */ return ret; } },
    },
);
```

eslint.config.mjs cross-infra rule (line 48): `{ from: "infra", allow: ["infra", "services", "constants", "types"] }` — allows database (infra) -> intl (infra). Line 21 already lists `intl/**` as infra.

Phase 2 D-19 (carry-forward): `BasicUser` is identity-only — `Pick<User, "uid" | "id" | "name" | "avatar">`. populates/with-user.ts:28 enforces sync: `basic: { uid: 1, id: 1, name: 1, avatar: 1 }`.
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Extend DBUser type with locale?: SupportedLocale</name>
  <files>src/modules/database/users/types.ts</files>
  <read_first>
    - src/modules/database/users/types.ts (current shape, 27 lines)
    - src/modules/intl/constants/locales.ts (source of SupportedLocale type — created in plan 03-02)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md § D-16, D-18, D-19 (extension + cross-infra rationale + BasicUser exclusion)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-PATTERNS.md § `src/modules/database/users/types.ts`
    - .planning/phases/02-database-mongoose/02-CONTEXT.md § D-16 (BasicUser convention background)
    - eslint.config.mjs (lines 19-27 + line 48 — verify cross-infra rule)
  </read_first>
  <action>
    Modify `src/modules/database/users/types.ts`:

    1. Add a type-only import at the top (after the existing `import type` line):
       `import type { SupportedLocale } from "@/modules/intl/constants/locales";`

       Use `@/...` alias (NOT relative) because this crosses module boundaries (database -> intl) — CONVENTIONS.md mandates alias for cross-folder. Use `import type` (not `import`) — only the TYPE is needed in this file; the runtime tuple is imported separately by model.ts in Task 2.

    2. Add a new field inside the DBUser intersection object (after `avatar`, before the closing `}`):
       `/** Preferencia de locale del usuario. \`null\`/\`undefined\` = no configurado, cae al cookie/Accept-Language. */`
       `locale?: SupportedLocale;`

       The `?` makes the field optional (CONTEXT D-16 rationale: existing users may not have set a locale; the fallback chain in `getLocale()` handles null gracefully).

    3. Do NOT modify `User`, `BasicUser`, `FullUser`:
       - `User = Omit<DBUser, "_id" | "password">` — automatically inherits `locale` (good, since client may want to display the current preference)
       - `BasicUser = Pick<User, "uid" | "id" | "name" | "avatar">` — explicitly excludes `locale` (D-19: locale is NOT identity)
       - `FullUser = User` — automatically inherits `locale`

       Leave the comment block above `BasicUser` (lines 19-23) unchanged — it documents the sync requirement with `VARIANT_SELECTS.basic` in populates/with-user.ts, which Task 3 of this plan validates is still in sync.

    Conventions:
    - Tabs/4-wide
    - JSDoc en espanol per CONVENTIONS
    - Field declaration uses semicolon (consistent with other fields in the same block)
  </action>
  <verify>
    <automated>grep -q 'import type { SupportedLocale } from "@/modules/intl/constants/locales"' src/modules/database/users/types.ts &amp;&amp; grep -q 'locale?: SupportedLocale' src/modules/database/users/types.ts &amp;&amp; grep -q 'export type BasicUser = Pick<User, "uid" | "id" | "name" | "avatar">' src/modules/database/users/types.ts &amp;&amp; npx tsc --noEmit</automated>
  </verify>
  <acceptance_criteria>
    - `grep -c 'import type { SupportedLocale }' src/modules/database/users/types.ts` returns 1
    - `grep -c 'locale?: SupportedLocale' src/modules/database/users/types.ts` returns 1
    - `grep -c 'export type BasicUser = Pick<User, "uid" | "id" | "name" | "avatar">' src/modules/database/users/types.ts` returns 1 (BasicUser shape preserved)
    - `grep -c 'export type FullUser = User' src/modules/database/users/types.ts` returns 1 (FullUser shape preserved)
    - `grep -c 'export type User = Omit<DBUser' src/modules/database/users/types.ts` returns 1 (User shape preserved)
    - `npx tsc --noEmit` exits 0
    - `bun lint` exits 0 (cross-infra import accepted by boundaries plugin)
  </acceptance_criteria>
  <done>
    DBUser has an optional `locale` field typed as SupportedLocale; User/BasicUser/FullUser variants behave per D-19; tsc clean; boundaries lint clean.
  </done>
</task>

<task type="auto">
  <name>Task 2: Extend userSchema with locale field (Mongoose enum + default null)</name>
  <files>src/modules/database/users/model.ts</files>
  <read_first>
    - src/modules/database/users/model.ts (current schema definition)
    - src/modules/intl/constants/locales.ts (source of SUPPORTED_LOCALES runtime tuple)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md § D-17, D-18 (schema field spec + runtime import allowed)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-RESEARCH.md § Pitfall 8 (no data migration needed in v1 — mock is in-memory)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-PATTERNS.md § `src/modules/database/users/model.ts`
  </read_first>
  <action>
    Modify `src/modules/database/users/model.ts`:

    1. Add a runtime import at the top (alongside the existing imports — keep alphabetical-ish order; place after the existing `from "../collection"` block):
       `import { SUPPORTED_LOCALES } from "@/modules/intl/constants/locales";`

       Runtime import (no `type`) because Mongoose `enum: ...` requires the actual array at construction time. Use `@/...` alias for cross-module (CONVENTIONS).

    2. Add a new field inside the userSchema definition (after `deletedAt`, before the closing `}` of the field-spec object, BEFORE the `{ timestamps: ... }` options block):
       `locale: { type: String, enum: SUPPORTED_LOCALES, default: null },`

       The `enum: SUPPORTED_LOCALES` constrains accepted values to `"en" | "es"` at the DB layer (defense in depth — even if someone bypasses validate.ts they cannot persist a bad locale). `default: null` aligns with the `?` in the type (CONTEXT D-17).

    3. Do NOT modify the `toJSON.transform` — it strips `_id/__v/password` but does NOT strip `locale` (which is fine — `locale` is safe to expose to the client and User type includes it).

    4. Do NOT modify the `pre("validate")` hook or any plugins. Locale doesn't need pre-validate logic (no auto-generation like `uid`).

    Conventions:
    - Tabs/4-wide
    - Comma-terminated field entries (match the existing style)
    - No JSDoc on the schema field line itself (the type's JSDoc documents intent; the schema field is self-explanatory by name)
  </action>
  <verify>
    <automated>grep -q 'import { SUPPORTED_LOCALES } from "@/modules/intl/constants/locales"' src/modules/database/users/model.ts &amp;&amp; grep -q 'locale: { type: String, enum: SUPPORTED_LOCALES, default: null }' src/modules/database/users/model.ts &amp;&amp; npx tsc --noEmit</automated>
  </verify>
  <acceptance_criteria>
    - `grep -c 'import { SUPPORTED_LOCALES }' src/modules/database/users/model.ts` returns 1
    - `grep -c 'locale: { type: String, enum: SUPPORTED_LOCALES, default: null }' src/modules/database/users/model.ts` returns 1
    - `grep -c 'new Schema<DBUser>' src/modules/database/users/model.ts` returns 1 (explicit typing preserved per Phase 2 D-15)
    - `npx tsc --noEmit` exits 0
    - `bun lint` exits 0 (cross-infra runtime import accepted)
    - `bun build` exits 0 (proves the schema construction works at build time)
  </acceptance_criteria>
  <done>
    userSchema declares the locale field with the documented constraints. Cross-infra import resolves clean; lint passes; build passes.
  </done>
</task>

<task type="auto">
  <name>Task 3: Verify VARIANT_SELECTS.basic unchanged + smoke import resolves at runtime</name>
  <files>(verification only — no edits)</files>
  <read_first>
    - src/modules/database/users/populates/with-user.ts (lines 25-30 — the VARIANT_SELECTS table + the sync-comment)
    - src/modules/database/users/types.ts (Task 1 result)
    - src/modules/database/users/model.ts (Task 2 result)
  </read_first>
  <action>
    Two verifications, no file writes:

    1. Confirm `VARIANT_SELECTS.basic` in `src/modules/database/users/populates/with-user.ts:28` is STILL `{ uid: 1, id: 1, name: 1, avatar: 1 }` (i.e. no one accidentally added `locale: 1`). The sync-comment on line 25 explicitly mandates: "basic debe estar en sync con BasicUser = Pick<User, 'uid' | 'id' | 'name' | 'avatar'>" — Task 1 kept BasicUser unchanged, so basic must also stay unchanged.

       Command: `grep -n 'basic:' src/modules/database/users/populates/with-user.ts` should output exactly `28:	basic: { uid: 1, id: 1, name: 1, avatar: 1 },` (or equivalent with same field set).

    2. Bun smoke that proves the cross-infra import chain resolves at runtime (defends against the Phase 1 `declare enum` regression): import SUPPORTED_LOCALES via the database module path indirectly by triggering schema evaluation.

       ```bash
       bun -e "
       import { db } from '@/modules/database';
       import { SUPPORTED_LOCALES } from '@/modules/intl/constants/locales';
       // Schema construction already happened on import. If SUPPORTED_LOCALES were undefined
       // at module-eval time, the Mongoose schema would have crashed.
       if (!Array.isArray(SUPPORTED_LOCALES) || SUPPORTED_LOCALES.length !== 2) {
         console.error('SUPPORTED_LOCALES not emitted at runtime');
         process.exit(1);
       }
       const userSchemaPaths = (db.Users.schema as any).paths;
       if (!userSchemaPaths.locale) {
         console.error('userSchema does not have locale path');
         process.exit(1);
       }
       const enumValues = userSchemaPaths.locale.options.enum;
       if (!enumValues || enumValues[0] !== 'en' || enumValues[1] !== 'es') {
         console.error('locale enum mismatch', enumValues);
         process.exit(1);
       }
       console.log('cross-infra import + schema field OK', enumValues);
       "
       ```

       Expected: `cross-infra import + schema field OK [ 'en', 'es' ]` and exit 0.
  </action>
  <verify>
    <automated>grep -q 'basic: { uid: 1, id: 1, name: 1, avatar: 1 }' src/modules/database/users/populates/with-user.ts &amp;&amp; bun -e "import { db } from '@/modules/database'; import { SUPPORTED_LOCALES } from '@/modules/intl/constants/locales'; if (!Array.isArray(SUPPORTED_LOCALES) || SUPPORTED_LOCALES.length !== 2) process.exit(1); const p = (db.Users.schema as any).paths.locale; if (!p || p.options.enum[0] !== 'en' || p.options.enum[1] !== 'es') process.exit(1); console.log('OK')"</automated>
  </verify>
  <acceptance_criteria>
    - `grep -c 'basic: { uid: 1, id: 1, name: 1, avatar: 1 }' src/modules/database/users/populates/with-user.ts` returns 1
    - `grep -c 'locale' src/modules/database/users/populates/with-user.ts` returns 0 (no accidental addition)
    - Bun smoke exits 0 and prints OK — proves SUPPORTED_LOCALES emits at runtime AND the Mongoose schema has the locale path with the right enum
  </acceptance_criteria>
  <done>
    BasicUser projection still matches the type (no leak of locale into basic populates), and the runtime import chain works end-to-end.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| database write -> DB | `locale` field added; Mongoose enum acts as defense-in-depth |
| cross-module import (database -> intl) | First cross-infra link in the codebase that consumes intl |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-03-06-01 | T (Tampering) | Persisting an invalid locale via direct DB write | mitigate | Mongoose `enum: SUPPORTED_LOCALES` rejects invalid values at the document validation layer. If a value bypasses validate.ts (e.g. raw db.Users.create call), Mongoose throws. Defense in depth: SetLocaleBody validator (plan 03-09) also enforces the same set. |
| T-03-06-02 | I (Info disclosure) | `locale` exposed via User type | accept | Locale is presentation data, not PII. Exposing user's preferred language is industry-standard (Accept-Language header already does this for unauthenticated requests). |
| T-03-06-03 | E (EoP) | BasicUser leaking locale via populate | mitigate | Task 3 verifies VARIANT_SELECTS.basic does NOT include `locale: 1`. If a future PR adds it, the type-vs-projection sync-comment on populates/with-user.ts:25 will catch it in code review. |
| T-03-06-04 | I (Info disclosure) | Cross-infra import database -> intl proves boundary is permissive | accept | This is the intended Phase 1 D-19 design. The import is one-way (database depends on intl/constants, intl/constants depends on nothing). No risk of cycle or inversion. |
</threat_model>

<verification>
- Task 1 acceptance: type extension lands without changing BasicUser/FullUser/User shapes
- Task 2 acceptance: schema field lands with `enum: SUPPORTED_LOCALES + default: null`
- Task 3 acceptance: BasicUser projection in populates unchanged + runtime smoke proves end-to-end
- `bun lint` exits 0 (eslint-plugin-boundaries permits the cross-infra import)
- `bun build` exits 0
- `bun run check:foundations` exits 0 (Phase 2 assertions still pass — they don't touch this code path)
- `npx tsc --noEmit` exits 0
- Existing session callers (`session/server/actions.ts:23,44,50`) that use `db.Users.findOne / exists / create` keep working — they don't reference `locale` so the optional field is invisible
</verification>

<success_criteria>
- DBUser has `locale?: SupportedLocale`
- userSchema has the field with enum constraint + null default
- The cross-infra database -> intl import lints clean and resolves at runtime
- BasicUser remains identity-only (4 fields, no locale)
- VARIANT_SELECTS.basic remains in sync with BasicUser
</success_criteria>

<output>
After completion, create `.planning/phases/03-internationalization-cookie-based-no-url-routing/03-06-SUMMARY.md` documenting the type/schema additions, confirming BasicUser/VARIANT_SELECTS.basic untouched, and noting that the cross-infra import is the first one in the codebase that consumes the intl module — establishing the pattern future infra modules can follow.
</output>
