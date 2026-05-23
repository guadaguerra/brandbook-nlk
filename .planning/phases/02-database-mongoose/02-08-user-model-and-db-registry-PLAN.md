---
phase: 02-database-mongoose
plan: 08
type: execute
wave: 3
depends_on: ["02-01", "02-04", "02-05", "02-06"]
files_modified:
  - src/modules/database/users/types.ts
  - src/modules/database/users/model.ts
  - src/modules/database/users/populates/with-user.ts
  - src/modules/database/users/populates/index.ts
  - src/modules/database/index.ts
  - src/modules/database/types/common.ts
  - src/modules/database/models/user.ts
  - src/modules/database/types/user.ts
autonomous: true
requirements: [DB-04, DB-05]
tags: [user-model, schema, mongoose, populates, with-user, db-registry, defineModel-consumer]

must_haves:
  truths:
    - "`DBUser = DBCommonID & DBCommonMetadata & DBCommonEnable & {...}` and `User = Omit<DBUser, \"_id\" | \"password\">` are exported from `src/modules/database/users/types.ts`"
    - "`BasicUser` (uid+id+name+avatar) and `FullUser` (= User) variants exist for `withUser` populates"
    - "`UserModel = defineModel<DBUser>(DBCollection.USERS, userSchema)` exported from `src/modules/database/users/model.ts`"
    - "userSchema has `pre(\"validate\")` hook that assigns `nanoid(NANOID_SIZE)` to `uid` when missing"
    - "userSchema applies plugins in the fixed order autoIncrement → softDelete; `timestamps: true` is applied via schema options"
    - "userSchema's `toJSON.transform` strips `_id`, `__v`, `password`"
    - "`withUser({ path, variant? | select? })` returns a `PopulateOptions` referencing `DBCollection.USERS`; XOR enforced at type level"
    - "`WithUser<Path, T = BasicUser>` type helper exported"
    - "`db.Users` in `src/modules/database/index.ts` is `UserModel` (a Mongoose `Model<DBUser>`) — replaces the mock array; public name `db.Users` unchanged"
    - "`src/modules/database/models/user.ts` and `src/modules/database/types/user.ts` are DELETED"
    - "Legacy aliases `CommonMetadata`/`CommonEnable` are REMOVED from `src/modules/database/types/common.ts` (they only existed to keep wave-1 → wave-3 inter-build green)"
  artifacts:
    - path: src/modules/database/users/types.ts
      provides: "DBUser + User + BasicUser + FullUser types"
      contains: ["DBCommonID", "DBCommonMetadata", "DBCommonEnable", "DBUser", "export type User", "BasicUser", "FullUser"]
    - path: src/modules/database/users/model.ts
      provides: "userSchema with pre-validate uid hook + autoIncrement + softDelete + toJSON; UserModel via defineModel"
      contains: ["Schema<DBUser>", "nanoid", "NANOID_SIZE", "autoIncrement", "softDelete", "toJSON", "transform", "delete (ret as", "defineModel<DBUser>(DBCollection.USERS"]
    - path: src/modules/database/users/populates/with-user.ts
      provides: "withUser helper + WithUser type + VARIANT_SELECTS"
      contains: ["withUser", "WithUser<Path", "VARIANT_SELECTS", "PopulateOptions", "DBCollection.USERS"]
    - path: src/modules/database/users/populates/index.ts
      provides: "barrel re-export of with-user"
      contains: ["export * from \"./with-user\";"]
    - path: src/modules/database/index.ts
      provides: "db registry pointing at the real UserModel + DBCollection enum preserved"
      contains: ["UserModel", "./users/model", "DBCollection", "USERS = \"users\"", "db = {"]
    - path: src/modules/database/types/common.ts
      provides: "legacy aliases removed; only DB-prefixed + CommonID survive"
      contains: ["DBCommonID", "Pick<DBCommonID"]
  key_links:
    - from: src/modules/database/index.ts
      to: src/modules/session/server/actions.ts
      via: "session/actions still imports `db` from `@/modules/database`; the contract `db.Users` survives (now Model<DBUser>)"
      pattern: "callers untouched until plan 02-09 migrates them to async API"
    - from: src/modules/database/users/types.ts
      to: src/modules/session/server/actions.ts
      via: "DBUser import path changes from `@/modules/database/types/user` to `@/modules/database/users/types` — plan 02-09 updates the import"
      pattern: "type path move is owned by plan 02-09"
    - from: src/modules/database/users/model.ts
      to: src/modules/database/users/populates/with-user.ts
      via: "withUser references DBCollection.USERS, BasicUser, FullUser — all sourced from this plan"
      pattern: "populate target types defined alongside the model"
---

<objective>
This is the **biggest plan of Phase 2**. It lands the real `UserModel` + populate helper, swaps the mock array in the `db` registry for the real Mongoose `Model<DBUser>`, deletes the two doomed mock files, and removes the legacy aliases that plan 02-04 created to keep wave 1 → wave 3 inter-build green.

Plan boundary:
1. Create `src/modules/database/users/types.ts` (DBUser, User, BasicUser, FullUser).
2. Create `src/modules/database/users/model.ts` (Schema<DBUser> + plugins + uid hook + toJSON + defineModel call → UserModel export).
3. Create `src/modules/database/users/populates/with-user.ts` (withUser function + WithUser type + VARIANT_SELECTS).
4. Replace `src/modules/database/users/populates/index.ts` placeholder with barrel re-export.
5. Update `src/modules/database/index.ts` to import UserModel from the new path; keep DBCollection enum + `db` registry contract identical (`db.Users` is now `Model<DBUser>`).
6. Remove the legacy aliases from `src/modules/database/types/common.ts` (`CommonMetadata = DBCommonMetadata` / `CommonEnable = DBCommonEnable`). Those only existed to keep the build green during waves 1-2.
7. DELETE `src/modules/database/models/user.ts` and `src/modules/database/types/user.ts`.

Why this is one plan, not five: Steps 1-7 are **atomic** with respect to the inter-build invariant. The moment step 7 deletes `models/user.ts`, `src/modules/database/index.ts` MUST already import from `users/model.ts` (step 5) — otherwise the next file save breaks the dev server. Similarly, session/server/actions.ts (plan 02-09) imports DBUser; deleting `types/user.ts` requires the legacy alias removal in step 6 to be coordinated. The whole set lands together; the executor's job is to apply them in the right order within ONE commit pass and confirm at the end that `tsc/lint/build/check:foundations` are all green.

This plan also DELETES the legacy aliases (step 6) — at this point session/actions.ts still imports `DBUser` from `@/modules/database/types/user`, which we're about to delete. The build will be RED for a brief window between steps 7 and plan 02-09. To keep this plan's tasks independently verifiable, we'll handle that with a temporary `// @ts-expect-error — fixed by plan 02-09` shim (described in the action). Plan 02-09 removes the shim atomically when it migrates the consumer.

Output: 5 new files, 3 modified files, 2 deleted files. The result: a fully working Mongoose UserModel that `db.Users` exposes, with `withUser` available for future models that reference users.

Out of scope:
- Migrating `src/modules/session/server/actions.ts` callers — plan 02-09 (also wave 3 / Wave 4 — but ordered AFTER this plan because of the file dependency).
- Adding a `users/server/queries.ts` or `users/server/actions.ts` — the `database/` module deliberately has no server actions (it's the data layer; session/auth/tasks own their actions; see `src/modules/AGENTS.md` § "database/").
- Building actual indexes (`syncIndexes`) — happens lazily at first query, OR explicitly in the seed (plan 02-11) via `await db.Users.syncIndexes()` (RESEARCH § Pitfall B).
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/PROJECT.md
@.planning/STATE.md
@.planning/phases/02-database-mongoose/02-CONTEXT.md
@.planning/phases/02-database-mongoose/02-RESEARCH.md
@.planning/phases/02-database-mongoose/02-PATTERNS.md
@AGENTS.md
@src/modules/AGENTS.md
@src/modules/database/index.ts
@src/modules/database/types/common.ts
@src/modules/database/types/user.ts
@src/modules/database/models/user.ts
@src/modules/database/helpers/define-model.ts
@src/modules/database/plugins/auto-increment.ts
@src/modules/database/plugins/soft-delete.ts
@src/modules/database/constants/nanoid.ts
@src/modules/session/server/actions.ts

<interfaces>
<!-- Source: PATTERNS.md § `src/modules/database/users/types.ts` (verbatim target) + § `users/model.ts` (verbatim from RESEARCH Pattern 5) + § `users/populates/with-user.ts` (verbatim from RESEARCH Pattern 6) + § `src/modules/database/index.ts (modified — registry)` -->

<!-- Mongoose 8 typings the plan relies on (RESEARCH § Pattern 5 + 6 verifications): -->
<!--   import { Schema } from "mongoose";                              -->
<!--   new Schema<DBUser>(definition, options): Schema<DBUser>          -->
<!--   schema.pre("validate", fn): Schema                                -->
<!--   schema.plugin(fn, options?): Schema                               -->
<!--   import type { PopulateOptions, Model } from "mongoose";          -->

<!-- nanoid v5 ESM-only (RESEARCH § Pattern 4 — Bun handles ESM natively): -->
<!--   import { nanoid } from "nanoid";                                  -->
<!--   nanoid(size: number): string                                      -->

<!-- Current src/modules/database/index.ts (verbatim, plan 02-08 modifies): -->
<!--   import { UserModel } from "./models/user";                        -->
<!--   export enum DBCollection { USERS = "users" }                      -->
<!--   export const db = { Users: UserModel };                           -->
<!-- After this plan:                                                    -->
<!--   import { UserModel } from "./users/model";                        -->
<!--   export enum DBCollection { USERS = "users" }                      -->
<!--   export const db = { Users: UserModel };                           -->
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Create `src/modules/database/users/types.ts` with DBUser + User + BasicUser + FullUser</name>
  <files>src/modules/database/users/types.ts</files>
  <read_first>
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-PATTERNS.md § `src/modules/database/users/types.ts (types)` — verbatim target shape with JSDoc preserved
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/types/user.ts — current DBUser (the analog being relocated + extended)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-CONTEXT.md D-02, D-16, D-18 — DBUser shape + variants base obligatorias (basic + full)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/types/common.ts — plan 02-04 made this `DBCommonID & DBCommonMetadata & DBCommonEnable`-compatible (with temporary legacy aliases that this plan removes later)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/AGENTS.md § Estilo de código — tabs, JSDoc en español, PascalCase types
  </read_first>
  <action>
    Create `/Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/users/types.ts`. Content exactly as in PATTERNS § `users/types.ts`:

    ```ts
    import type { DBCommonEnable, DBCommonID, DBCommonMetadata } from "../../types/common";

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

    /**
     * Variant para populates ligeros (`withUser({ variant: "basic" })`).
     * Default del helper `withUser` y del type `WithUser<Path>`.
     * Mantener este conjunto en sync con `VARIANT_SELECTS.basic` en `populates/with-user.ts`.
     */
    export type BasicUser = Pick<User, "uid" | "id" | "name" | "avatar">;

    /** Variant para populates completos (`withUser({ variant: "full" })`). Igual a `User`. */
    export type FullUser = User;
    ```

    Critical specifics:

    1. **Import path** — `../../types/common` (two levels up: `users/` → `database/` → `types/`). NOT `../types/common` and NOT `@/modules/database/types/common`. The path-alias would resolve fine but the project convention (CONVENTIONS § Import Organization § Path Aliases) reserves `@/` for cross-folder imports; same-module siblings use relative paths. Since `users/` and `types/` are both inside `database/`, relative is the right choice.

    2. **Intersection composes the four parts**: `DBCommonID` (_id + uid + id) & `DBCommonMetadata` (createdAt + updatedAt + deletedAt) & `DBCommonEnable` (isEnabled) & user-specific fields. The current `types/user.ts` does the same pattern with OLD names — this is the new shape using the DB-prefixed types from plan 02-04.

    3. **Field-level JSDoc** — preserves the existing convention from `types/common.ts` (every field gets a one-liner that explains intent beyond the type). The `password` field's JSDoc explicitly notes "v1 plaintext; Phase 8 argon2id" — audit-by-inspection for future migrators.

    4. **`User = Omit<DBUser, "_id" | "password">`** — the canonical client shape. `_id` is server-only (only `database/` sees the ObjectId), `password` never leaves the server. Two layers of defense (schema toJSON + serialize), plus the type-level guarantee that the public `User` shape never carries either.

    5. **`BasicUser = Pick<User, "uid" | "id" | "name" | "avatar">`** — must match `VARIANT_SELECTS.basic` in Task 3 EXACTLY: `{ uid: 1, id: 1, name: 1, avatar: 1 }`. The convention is documented in the JSDoc.

    6. **`FullUser = User`** — alias for the all-but-secrets shape. Matches CONTEXT D-18 ("variants base obligatorias: `basic` ... y `full` (todo menos secrets)").

    Do NOT:
    - Include `_id` in `User`/`BasicUser`/`FullUser` — defeats the split's purpose.
    - Include `password` in any variant — even `full` excludes secrets.
    - Use `interface` instead of `type` — the file is type-aliases-only; matches the original `types/user.ts` convention.
    - Add additional variants (e.g., `MinimalUser`, `AdminUser`) — overscope. Variants emerge from consumer needs in later phases.
    - Re-export `DBCommonID` etc. — consumers import from `types/common.ts` directly.
  </action>
  <verify>
    <automated>
      test -f src/modules/database/users/types.ts &&
      grep -c 'import type { DBCommonEnable, DBCommonID, DBCommonMetadata } from "../../types/common";' src/modules/database/users/types.ts | grep -qx 1 &&
      grep -c '^export type DBUser = DBCommonID &$' src/modules/database/users/types.ts | grep -qx 1 &&
      grep -c '^export type User = Omit<DBUser, "_id" | "password">;$' src/modules/database/users/types.ts | grep -qx 1 &&
      grep -c '^export type BasicUser = Pick<User, "uid" | "id" | "name" | "avatar">;$' src/modules/database/users/types.ts | grep -qx 1 &&
      grep -c '^export type FullUser = User;$' src/modules/database/users/types.ts | grep -qx 1 &&
      npx tsc --noEmit
    </automated>
  </verify>
  <acceptance_criteria>
    - File exists with all four exports (`DBUser`, `User`, `BasicUser`, `FullUser`).
    - `DBUser` intersection mentions `DBCommonID`, `DBCommonMetadata`, `DBCommonEnable` (one mention each).
    - `User` is `Omit<DBUser, "_id" | "password">`.
    - `BasicUser` is `Pick<User, "uid" | "id" | "name" | "avatar">`.
    - Import path is relative (`../../types/common`).
    - `npx tsc --noEmit` exits 0 (depends on plan 02-04 + 02-01 having landed).
  </acceptance_criteria>
  <done>
    Types file created with the four user-shape exports; types compose from plan 02-04's DB-prefixed primitives; client shapes deliberately exclude `_id` and `password`.
  </done>
</task>

<task type="auto">
  <name>Task 2: Create `src/modules/database/users/model.ts` (Schema<DBUser> + plugins + uid hook + toJSON + UserModel export)</name>
  <files>src/modules/database/users/model.ts</files>
  <read_first>
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-RESEARCH.md § Pattern 5 (FULL — Schema<DBUser> + toJSON + plugin order + pre-validate uid + 8 gotchas)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-PATTERNS.md § `src/modules/database/users/model.ts` — verbatim shape with imports
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-CONTEXT.md D-15 (Schema<T> explicit typing, NO InferSchemaType), D-32 (full schema field map + plugin order + toJSON behavior + pre-validate uid)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/helpers/define-model.ts — plan 02-05 created
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/plugins/auto-increment.ts — plan 02-06 created
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/plugins/soft-delete.ts — plan 02-06 created
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/constants/nanoid.ts — plan 02-06 created
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/users/types.ts — Task 1 created (this plan)
  </read_first>
  <action>
    Create `/Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/users/model.ts`. Verbatim shape from PATTERNS § `users/model.ts` / RESEARCH § Pattern 5:

    ```ts
    import { Schema } from "mongoose";
    import { nanoid } from "nanoid";
    import { DBCollection } from "@/modules/database";
    import { NANOID_SIZE } from "@/modules/database/constants";
    import { defineModel } from "@/modules/database/helpers";
    import { autoIncrement } from "@/modules/database/plugins/auto-increment";
    import { softDelete } from "@/modules/database/plugins/soft-delete";
    import type { DBUser } from "./types";

    /**
     * Schema Mongoose para la colección `users`.
     *
     * Decisiones (CONTEXT D-15, D-32, plan 02-08):
     *   - `Schema<DBUser>` explicit (D-15) — NO `InferSchemaType`. El tipo `DBUser`
     *     es source of truth; la schema lo respeta. Audit-by-inspection wins.
     *   - `uid` se genera en `pre("validate")` cuando falta — el plugin nunca lo sobreescribe.
     *   - `id: number` lo agrega el plugin `autoIncrement` (no se declara acá).
     *   - `email` unique + lowercase + trim — el unique enforce + lowercase prevent
     *     enumeration via case variance (security: prevents `JOE@Example.com` vs
     *     `joe@example.com` both succeeding).
     *   - Plugin order: `autoIncrement` → `softDelete` → built-in `timestamps`.
     *     Order is fixed (D-32); changing it cambia semantics (autoIncrement adds `id`
     *     que softDelete debería poder leer indirectamente; ambos antes de los timestamps
     *     que solo agregan createdAt/updatedAt).
     *   - `toJSON.transform` strippea `_id`, `__v`, `password` — defense-in-depth con
     *     `serialize.ts` (Pitfall D — two-layer defense).
     *   - `collection: DBCollection.USERS` explicit (D-21) — evita ambigüedad con
     *     la pluralization default de Mongoose.
     */
    const userSchema = new Schema<DBUser>(
    	{
    		uid: { type: String, required: true, unique: true, index: true },
    		// `id: number` lo agrega el plugin `autoIncrement` — NO se declara acá.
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
    		toJSON: {
    			transform: (_doc, ret) => {
    				delete (ret as Record<string, unknown>)._id;
    				delete (ret as Record<string, unknown>).__v;
    				delete (ret as Record<string, unknown>).password;
    				return ret;
    			},
    		},
    	},
    );

    /**
     * Hook pre-validate: asigna `uid` con `nanoid(NANOID_SIZE)` cuando falta.
     *
     * Por qué `pre("validate")` y NO `default: () => nanoid(NANOID_SIZE)` en el schema:
     *   - El `default` corre en construcción (`new Model()`); el `pre("validate")` corre
     *     en `validate()`/`save()`. Para un uid ambos son equivalentes.
     *   - El hook keeps el schema literal limpio — el factory en `default` requiere
     *     typing extra que no aporta intent (CONTEXT D-32).
     */
    userSchema.pre("validate", function (next) {
    	if (!this.uid) this.uid = nanoid(NANOID_SIZE);
    	next();
    });

    userSchema.plugin(autoIncrement, { collectionName: DBCollection.USERS });
    userSchema.plugin(softDelete);

    export const UserModel = defineModel<DBUser>(DBCollection.USERS, userSchema);
    ```

    Critical implementation specifics (each cross-referenced to RESEARCH § Pattern 5 gotchas):

    1. **`Schema<DBUser>`** — explicit single generic (RESEARCH gotcha 1). One arg only. Audit-by-inspection: the type IS the contract.

    2. **`uid` declared in schema, `id` NOT declared** — `id: number` is added by the `autoIncrement` plugin via `schema.add(...)` (plan 02-06). Declaring it in both places would conflict.

    3. **`email: { ..., unique: true, lowercase: true, trim: true }`** — security: case-normalization prevents enumeration via case variance (RESEARCH § Security Domain "NoSQL injection" + Phase 2 STRIDE T-02-08-04). `unique: true` creates `email_1` index (lazy at first query/write; seed in plan 02-11 calls `syncIndexes()` explicitly).

    4. **`isEnabled: { type: Boolean, default: true }`** — every new user is enabled by default. The schema's default fires when the field is omitted (which the seed and signUp action both do).

    5. **`deletedAt: { type: Date, default: null }`** — explicitly nullable. The `softDelete` plugin filters on this. Default `null` = active.

    6. **`timestamps: true`** — Mongoose auto-manages `createdAt`/`updatedAt` (RESEARCH gotcha 6). Combined with `DBCommonMetadata.updatedAt: Date` (non-null, plan 02-04 + Pitfall A), the schema/type pair is consistent — `updatedAt` is always present, never null.

    7. **`versionKey: "__v"`** — explicit even though Mongoose's default is also `"__v"`. Audit-by-inspection: surfaces the field name that `toJSON.transform` strips.

    8. **`collection: DBCollection.USERS`** — explicit even though `mongoose.model("users", ...)` would also use `"users"` (lowercase-pluralized from the model name). Removes ambiguity; lines up with the enum.

    9. **`toJSON.transform` strips `_id`, `__v`, `password`** — three layers of defense (schema, serialize, type). The triple `delete (ret as Record<string, unknown>).X` cast satisfies TS strict on `delete` operator (RESEARCH gotcha 3).

    10. **`pre("validate")` body — `if (!this.uid) this.uid = nanoid(NANOID_SIZE);`** — guard against overwriting an explicit uid (e.g., migration import). The default behavior: empty uid → nanoid-generated; existing uid → preserved.

    11. **Plugin order — `autoIncrement` → `softDelete` → (timestamps via schema options applied first by Mongoose)** — fixed order per D-32. autoIncrement's `schema.add({ id })` mutates the schema; softDelete's hooks query against that schema. timestamps is implicit (Mongoose option).

    12. **`defineModel<DBUser>(DBCollection.USERS, userSchema)`** — single call site of the helper for v1; future models do `defineModel<DBTask>(DBCollection.TASKS, ...)`. The generic `<DBUser>` propagates the type into the returned `Model<DBUser>`.

    13. **No `mongoose.set("strictQuery", true)`** — Mongoose 8 default IS strict.

    14. **No `mongoose.set("debug", true)`** — observability is Phase 5.

    15. **No Logger needed** — this file declares schema/model only; no log call sites.

    16. **Imports use `@/modules/database/...` path alias** — cross-folder (CONVENTIONS § Import Organization). Self-folder (`./types`) uses relative.

    17. **`as Record<string, unknown>` triple cast** — satisfies the `delete` operator under TS strict for non-optional fields. `ret` is typed by Mongoose as a partial Document; the cast acknowledges the runtime allows arbitrary property deletion.

    Do NOT:
    - Use `InferSchemaType<typeof userSchema>` (D-15).
    - Declare `id: { type: Number, ... }` in the schema (the plugin handles it).
    - Add `default: () => nanoid(...)` on the `uid` field (D-32 chose `pre("validate")`).
    - Strip additional fields in `toJSON.transform` (the three are the contract — `password` for secrets, `_id` for server-only, `__v` for Mongoose internal).
    - Add `virtuals` (none needed for v1; future models can).
    - Set `discriminatorKey` (no inheritance in v1).
    - Use `any`.
    - Read `process.env`.
  </action>
  <verify>
    <automated>
      test -f src/modules/database/users/model.ts &&
      grep -c '^import { Schema } from "mongoose";$' src/modules/database/users/model.ts | grep -qx 1 &&
      grep -c '^import { nanoid } from "nanoid";$' src/modules/database/users/model.ts | grep -qx 1 &&
      grep -c '^import { DBCollection } from "@/modules/database";$' src/modules/database/users/model.ts | grep -qx 1 &&
      grep -c '^import { NANOID_SIZE } from "@/modules/database/constants";$' src/modules/database/users/model.ts | grep -qx 1 &&
      grep -c '^import { defineModel } from "@/modules/database/helpers";$' src/modules/database/users/model.ts | grep -qx 1 &&
      grep -c '^import { autoIncrement } from "@/modules/database/plugins/auto-increment";$' src/modules/database/users/model.ts | grep -qx 1 &&
      grep -c '^import { softDelete } from "@/modules/database/plugins/soft-delete";$' src/modules/database/users/model.ts | grep -qx 1 &&
      grep -c '^import type { DBUser } from "./types";$' src/modules/database/users/model.ts | grep -qx 1 &&
      grep -c 'new Schema<DBUser>' src/modules/database/users/model.ts | grep -qx 1 &&
      grep -c 'email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true }' src/modules/database/users/model.ts | grep -qx 1 &&
      grep -c 'timestamps: true' src/modules/database/users/model.ts | grep -qx 1 &&
      grep -c 'collection: DBCollection.USERS' src/modules/database/users/model.ts | grep -qx 1 &&
      grep -c 'delete (ret as Record<string, unknown>)._id;' src/modules/database/users/model.ts | grep -qx 1 &&
      grep -c 'delete (ret as Record<string, unknown>).__v;' src/modules/database/users/model.ts | grep -qx 1 &&
      grep -c 'delete (ret as Record<string, unknown>).password;' src/modules/database/users/model.ts | grep -qx 1 &&
      grep -c 'userSchema.pre("validate"' src/modules/database/users/model.ts | grep -qx 1 &&
      grep -c 'nanoid(NANOID_SIZE)' src/modules/database/users/model.ts | grep -qx 1 &&
      grep -c 'userSchema.plugin(autoIncrement' src/modules/database/users/model.ts | grep -qx 1 &&
      grep -c 'userSchema.plugin(softDelete);' src/modules/database/users/model.ts | grep -qx 1 &&
      grep -c 'export const UserModel = defineModel<DBUser>(DBCollection.USERS, userSchema);' src/modules/database/users/model.ts | grep -qx 1 &&
      grep -cE ': any( |,|;|=|>)' src/modules/database/users/model.ts | grep -qx 0 &&
      grep -c 'process.env' src/modules/database/users/model.ts | grep -qx 0
    </automated>
  </verify>
  <acceptance_criteria>
    - File exists with all 8 imports listed verbatim (Schema, nanoid, DBCollection, NANOID_SIZE, defineModel, autoIncrement, softDelete, DBUser).
    - Schema uses explicit `Schema<DBUser>` generic.
    - `email` field carries all five security/normalization options: `required`, `unique`, `lowercase`, `trim`, `index`.
    - Schema options block includes `timestamps: true`, `versionKey: "__v"`, `collection: DBCollection.USERS`.
    - `toJSON.transform` strips all three fields (`_id`, `__v`, `password`).
    - `pre("validate")` hook calls `nanoid(NANOID_SIZE)` only when `!this.uid`.
    - Plugins applied in order: `autoIncrement(..., { collectionName: DBCollection.USERS })` then `softDelete`.
    - `export const UserModel = defineModel<DBUser>(DBCollection.USERS, userSchema);` is the SINGLE export.
    - No `: any`.
    - No `process.env`.
    - Note: `npx tsc --noEmit` is run as part of Task 5 once `index.ts` is updated; see Task 5 verify.
  </acceptance_criteria>
  <done>
    `users/model.ts` exists with the canonical schema; UserModel is exported via defineModel; plugins + hooks + toJSON all wired per D-32.
  </done>
</task>

<task type="auto">
  <name>Task 3: Create `src/modules/database/users/populates/with-user.ts` (XOR variant|select + WithUser type)</name>
  <files>
    src/modules/database/users/populates/with-user.ts,
    src/modules/database/users/populates/index.ts
  </files>
  <read_first>
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-RESEARCH.md § Pattern 6 (FULL — withUser + WithUser<Path, T> + VARIANT_SELECTS + 7 typing gotchas)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-PATTERNS.md § `src/modules/database/users/populates/with-user.ts` — verbatim shape
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-CONTEXT.md D-16..D-21 — XOR strict, `model: DBCollection.USERS` referenced via enum, VARIANT_SELECTS lives inline in helper (D-19)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/users/types.ts — Task 1 created; BasicUser + FullUser sourced here
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/users/populates/index.ts — wave-1 placeholder (`export {};`)
  </read_first>
  <action>
    Step A — create `/Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/users/populates/with-user.ts` verbatim:

    ```ts
    import type { PopulateOptions } from "mongoose";
    import { DBCollection } from "@/modules/database";
    import type { BasicUser, FullUser } from "../types";

    type UserVariant = "basic" | "full";

    /**
     * Opciones del helper `withUser`. XOR estricto entre `variant` y `select`:
     *   - `variant`: usa una proyección predefinida (`basic` | `full`). Default convention.
     *   - `select`: proyección ad-hoc (Record<key, 0 | 1>). Para casos especiales.
     *
     * El XOR se enforza via discriminated union — TypeScript rechaza pasar ambos
     * o ninguno (CONTEXT D-20).
     */
    type WithUserOptions =
    	| { path: string; variant: UserVariant; select?: never }
    	| { path: string; variant?: never; select: Record<string, 0 | 1> };

    /**
     * Proyecciones predefinidas para populates de User.
     *
     * Convención (CONTEXT D-19): `VARIANT_SELECTS` vive INLINE en el archivo del helper,
     * NO en `constants/` module-wide. Los selects son específicos del modelo, no transversales.
     *
     * `basic` debe estar en sync con `BasicUser = Pick<User, "uid" | "id" | "name" | "avatar">`.
     */
    const VARIANT_SELECTS: Record<UserVariant, Record<string, 0 | 1>> = {
    	basic: { uid: 1, id: 1, name: 1, avatar: 1 },
    	full: { password: 0 },
    };

    /**
     * Helper para `populate` de un campo que referencia User.
     *
     * Convención inviolable (CONTEXT D-17): cada colección aporta `with{Model}(opts)` +
     * `With{Model}<Path, T>` type + `VARIANT_SELECTS` local. Esto es el "User"
     * implementation — el patrón a copiar para futuros modelos.
     *
     * `model: DBCollection.USERS` referencia el enum (NO el literal `"users"`) — D-21.
     *
     * @example
     *   const post = await Post.findById(id)
     *     .populate<WithUser<"author">>(withUser({ path: "author", variant: "basic" }))
     *     .lean<DBPost & WithUser<"author">>();
     */
    export function withUser(opts: WithUserOptions): PopulateOptions {
    	return {
    		path: opts.path,
    		model: DBCollection.USERS,
    		select: opts.variant ? VARIANT_SELECTS[opts.variant] : opts.select,
    	};
    }

    /**
     * Type helper para describir el resultado de un populate de User.
     *
     * Default `T = BasicUser` (la convención: si no pasás T, asumimos populate liviano).
     * Pasar `FullUser` cuando se usó `variant: "full"`.
     *
     * @example
     *   type PostWithAuthor = DBPost & WithUser<"author">;              // BasicUser default
     *   type PostWithAuthorFull = DBPost & WithUser<"author", FullUser>; // FullUser explicit
     */
    export type WithUser<Path extends string, T = BasicUser> = { [K in Path]: T };

    // Suppress unused warning for FullUser — it's part of the public surface (consumers import it as the T param).
    // ESLint's no-unused-vars rule respects underscore prefix; FullUser is intentional API surface.
    // Re-export to keep the import non-dead-code:
    export type { FullUser };
    ```

    Step B — replace `/Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/users/populates/index.ts` placeholder contents with:

    ```ts
    export * from "./with-user";
    ```

    Critical specifics:

    1. **`PopulateOptions` from `"mongoose"` as type-only import** — public Mongoose 8 type (RESEARCH gotcha 1). The runtime doesn't import mongoose; only the type is referenced.

    2. **`UserVariant = "basic" | "full"`** — the closed set per D-18. Adding a new variant requires editing this file (compile-checked).

    3. **Discriminated union for XOR (RESEARCH gotcha 6, D-20)** — `select?: never` in the variant arm + `variant?: never` in the select arm. TypeScript rejects `withUser({ path, variant: "basic", select: {...} })` at compile time. Runtime still works either way.

    4. **`VARIANT_SELECTS` inline (D-19)** — NOT in `constants/`. The selects are model-local data.

    5. **`basic` select MUST match `BasicUser`** — both pick `uid`, `id`, `name`, `avatar`. JSDoc explicit.

    6. **`full: { password: 0 }`** — projection EXCLUDES password (Mongoose: `0` = exclude). Everything else flows through; combined with the schema's toJSON transform, password is doubly stripped at the Mongoose layer.

    7. **`model: DBCollection.USERS` (D-21)** — string-literal `"users"` would also work at runtime (Mongoose's model lookup is by string), but the enum reference makes typos compile errors.

    8. **`FullUser` re-export** — Task 1's `users/types.ts` exports `FullUser`; this helper imports it for the JSDoc example and the WithUser type's generic default. We re-export to ensure the import doesn't become "unused" under TS strict (a `lint warning`). Pattern alternative: pass it through as part of the barrel anyway, since the JSDoc example references it. The cleanest path: explicit `export type { FullUser }` re-export.

    9. **JSDoc en español** — three blocks (option type, VARIANT_SELECTS map, withUser fn, WithUser type). All cite D-XX decisions. Audit-by-inspection.

    10. **`Record<string, 0 | 1>`** — Mongoose's projection accepts numeric 0/1 (exclude/include). Boolean projections also work but the project chooses the numeric convention for explicitness. Matches PATTERNS verbatim.

    11. **Barrel re-export** — `export * from "./with-user"` re-exports both `withUser` function and `WithUser` type (+ `FullUser` alias). Same pattern as plan 02-05 / 02-06 barrels.

    Do NOT:
    - Add `WithUser<Path, T>` overloads with `T = FullUser` — the default-with-explicit-override pattern is sufficient.
    - Remove the `FullUser` re-export — it's load-bearing for `users/types` import non-deadness.
    - Make `select` optional in the select arm — both arms have required fields (variant or select).
    - Import mongoose's runtime — type-only.
  </action>
  <verify>
    <automated>
      test -f src/modules/database/users/populates/with-user.ts &&
      grep -c '^import type { PopulateOptions } from "mongoose";$' src/modules/database/users/populates/with-user.ts | grep -qx 1 &&
      grep -c '^import { DBCollection } from "@/modules/database";$' src/modules/database/users/populates/with-user.ts | grep -qx 1 &&
      grep -c '^import type { BasicUser, FullUser } from "../types";$' src/modules/database/users/populates/with-user.ts | grep -qx 1 &&
      grep -c 'type UserVariant = "basic" | "full";' src/modules/database/users/populates/with-user.ts | grep -qx 1 &&
      grep -c 'VARIANT_SELECTS' src/modules/database/users/populates/with-user.ts | grep -qE '^[2-9]$' &&
      grep -c 'basic: { uid: 1, id: 1, name: 1, avatar: 1 }' src/modules/database/users/populates/with-user.ts | grep -qx 1 &&
      grep -c 'full: { password: 0 }' src/modules/database/users/populates/with-user.ts | grep -qx 1 &&
      grep -c 'export function withUser(opts: WithUserOptions): PopulateOptions' src/modules/database/users/populates/with-user.ts | grep -qx 1 &&
      grep -c 'model: DBCollection.USERS' src/modules/database/users/populates/with-user.ts | grep -qx 1 &&
      grep -c 'export type WithUser<Path extends string, T = BasicUser>' src/modules/database/users/populates/with-user.ts | grep -qx 1 &&
      grep -c 'export type { FullUser };' src/modules/database/users/populates/with-user.ts | grep -qx 1 &&
      grep -c '^export \* from "./with-user";$' src/modules/database/users/populates/index.ts | grep -qx 1 &&
      grep -c 'export {};' src/modules/database/users/populates/index.ts | grep -qx 0 &&
      grep -cE ': any( |,|;|=|>)' src/modules/database/users/populates/with-user.ts | grep -qx 0
    </automated>
  </verify>
  <acceptance_criteria>
    - `with-user.ts` has all listed exports (`UserVariant` type internal, `VARIANT_SELECTS` const internal, `withUser` fn exported, `WithUser` type exported, `FullUser` re-exported).
    - `VARIANT_SELECTS.basic` is `{ uid: 1, id: 1, name: 1, avatar: 1 }` (matches `BasicUser`).
    - `VARIANT_SELECTS.full` is `{ password: 0 }`.
    - `withUser` returns `PopulateOptions` referencing `DBCollection.USERS`.
    - `WithUser<Path extends string, T = BasicUser>` exported.
    - `populates/index.ts` re-exports via `*` (placeholder gone).
    - No `: any`.
    - Note: full `npx tsc --noEmit` happens in Task 5 with all files in place.
  </acceptance_criteria>
  <done>
    Populates helper + type + variants exist; barrel re-exports them; the convention is documented for future models to copy.
  </done>
</task>

<task type="auto">
  <name>Task 4: Remove legacy aliases from `types/common.ts` and DELETE `models/user.ts` + `types/user.ts`; add session/actions.ts shim</name>
  <files>
    src/modules/database/types/common.ts,
    src/modules/database/models/user.ts,
    src/modules/database/types/user.ts,
    src/modules/session/server/actions.ts
  </files>
  <read_first>
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/types/common.ts — plan 02-04 added legacy aliases; this task removes them
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/models/user.ts — mock array, deletion target
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/types/user.ts — mock DBUser, deletion target
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/session/server/actions.ts — current import path `@/modules/database/types/user`; plan 02-09 migrates the body; this task adds a temp shim to keep compile green
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-CONTEXT.md § Code files — confirms `models/user.ts` and `types/user.ts` are deleted, `users/types.ts` replaces both
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-RESEARCH.md § Runtime State Inventory — confirms no data migration needed (mock is in-memory)
  </read_first>
  <action>
    Four coordinated edits to keep the build green throughout Wave 3.

    **Edit A — Remove legacy aliases from `src/modules/database/types/common.ts`:**

    Delete the trailing block plan 02-04 added:

    ```ts
    /**
     * Aliases legacy para sobrevivir el período Wave 1 → Wave 3:
     *   ...
     */
    export type CommonMetadata = DBCommonMetadata;
    export type CommonEnable = DBCommonEnable;
    ```

    After deletion, the file ends with the `DBCommonEnable` definition. `CommonID` (the `Pick<DBCommonID, ...>` client-facing one) STAYS — it's the new public client type, not a legacy alias.

    **Edit B — Update `src/modules/session/server/actions.ts` import path (TEMP SHIM):**

    Plan 02-09 will rewrite the body of this file (4 call sites + import path) atomically. This task does ONLY the minimal import-path change so the file keeps compiling after Edit C deletes `types/user.ts`. Find the line:

    ```ts
    import { DBUser } from "@/modules/database/types/user";
    ```

    Replace with:

    ```ts
    import type { DBUser } from "@/modules/database/users/types";
    ```

    Two changes: (1) `import type` (it's used only as a type annotation in the file), (2) new path `users/types`.

    Body of the file remains untouched in this task. The current body still uses the mock-style `db.Users.find(...)` + `db.Users.push(...)` — those are array methods that will fail at runtime against a Mongoose Model. **That's acceptable because:**
    - Plan 02-09 (the very next plan in Wave 3 ordering) rewrites the body to use Mongoose async.
    - The build (`tsc`) doesn't catch this because TypeScript's narrowing on `Model<DBUser>` includes `find` (it's a Mongoose method — different signature, but the call `db.Users.find((u) => u.email === email)` will pass type-check by mismatched but still-assignable means OR fail with a type error).

    Sub-decision: if `bun lint` or `npx tsc --noEmit` REJECTS the old call-site body after Edit C, the executor MUST proceed to plan 02-09 IMMEDIATELY in the same wave commit cluster — DO NOT widen the type or add `// @ts-expect-error` here. The intent is "plan 02-08 + plan 02-09 land together; together they keep the green invariant." If the executor is running plans strictly sequentially (one task per commit), this task PROVIDES the type-only import path swap, and the actions-body rewrite happens in plan 02-09's first task.

    **If the build fails after Edit C** (because the actions.ts body uses array methods on a Mongoose Model and tsc complains), the executor adds a SINGLE temporary line `// @ts-expect-error — fixed by plan 02-09 (Mongoose async migration)` immediately above each red statement in `session/server/actions.ts`. Plan 02-09's first task removes ALL `@ts-expect-error` directives as part of the migration.

    Decision algorithm at execution time:
    1. Apply Edit A + Edit B + Edit C (D).
    2. Run `npx tsc --noEmit`.
    3. If clean: no shim needed, proceed to Task 5.
    4. If errors are exclusively in `src/modules/session/server/actions.ts`: add `@ts-expect-error` shims above the offending lines (max 4-5 locations: line 20 `find`, line 40 `some`, line 44 `length + 1`, line 45 `length + 1`, line 55 `push`). Re-run tsc — must exit 0. Each shim has the comment `// @ts-expect-error — fixed by plan 02-09 (Mongoose async migration)` so plan 02-09 can grep-remove them.

    The shim approach is the v1 escape valve; it's documented in the plan to make the decision auditable. The "preferred" route is for the executor to chain plan 02-09 immediately and skip the shims. Either path leaves the phase-end build green.

    **Edit C — Delete `src/modules/database/models/user.ts`:**

    `rm /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/models/user.ts`

    The folder `src/modules/database/models/` is then empty. Plan 02-08 doesn't explicitly remove the directory (Git tracks files, not empty dirs); whether it stays or gets cleaned up is at the executor's discretion. The PATTERNS.md classification calls this file "deleted." After deletion, `src/modules/database/users/model.ts` (created in Task 2) is the canonical source for `UserModel`.

    **Edit D — Delete `src/modules/database/types/user.ts`:**

    `rm /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/types/user.ts`

    `types/common.ts` survives (Edit A trimmed the legacy aliases but kept the DB-prefixed types + CommonID).

    Order of operations (important):
    - Edit A first (removes legacy aliases, which were the load-bearing fix for the wave-1 inter-build state — they're no longer needed because by the time this task runs, types/user.ts is about to be deleted anyway).
    - Edit B second (re-points the consumer's type import to the new location).
    - Edit C third (delete mock model — `database/index.ts` modified in Task 5 will re-point UserModel; that happens in the same wave step).
    - Edit D fourth (delete mock types).

    Actually the safe order is: Task 5 (update `database/index.ts` import path) BEFORE Edit C+D in this task. The executor runs Task 5's import-path swap, THEN comes back to Task 4 to delete the mocks. Or: do them in parallel as one atomic commit. Either way, between the file deletions and the index.ts update, the `import { UserModel } from "./models/user"` line in `database/index.ts` MUST get swapped to `"./users/model"` — that's Task 5.

    For executor clarity: TASK 4 and TASK 5 should be applied as a single atomic edit-and-delete pass. The verify command runs ALL gates at the end with the full Wave 3 state.

    Do NOT:
    - Use `git rm` (the executor should use plain `rm` plus `git add` later in commit; `git mv` doesn't apply because the new files have different content).
    - Leave the empty `models/` directory tracked (Git doesn't track empty dirs anyway).
    - Modify any body line of `session/server/actions.ts` except the single import — plan 02-09 owns the migration.
  </action>
  <verify>
    <automated>
      ls src/modules/database/models/user.ts 2>/dev/null; test $? -ne 0 &&
      ls src/modules/database/types/user.ts 2>/dev/null; test $? -ne 0 &&
      grep -c '^export type CommonMetadata = DBCommonMetadata;$' src/modules/database/types/common.ts | grep -qx 0 &&
      grep -c '^export type CommonEnable = DBCommonEnable;$' src/modules/database/types/common.ts | grep -qx 0 &&
      grep -c '^export type DBCommonID = {$' src/modules/database/types/common.ts | grep -qx 1 &&
      grep -c '^export type DBCommonMetadata = {$' src/modules/database/types/common.ts | grep -qx 1 &&
      grep -c '^export type DBCommonEnable = {$' src/modules/database/types/common.ts | grep -qx 1 &&
      grep -c 'import type { DBUser } from "@/modules/database/users/types";' src/modules/session/server/actions.ts | grep -qx 1 &&
      grep -c 'from "@/modules/database/types/user"' src/modules/session/server/actions.ts | grep -qx 0
    </automated>
  </verify>
  <acceptance_criteria>
    - `src/modules/database/models/user.ts` does NOT exist.
    - `src/modules/database/types/user.ts` does NOT exist.
    - `src/modules/database/types/common.ts` does NOT contain `CommonMetadata = DBCommonMetadata` or `CommonEnable = DBCommonEnable`.
    - `src/modules/database/types/common.ts` STILL contains `DBCommonID`, `CommonID = Pick<DBCommonID, ...>`, `DBCommonMetadata`, `DBCommonEnable`.
    - `src/modules/session/server/actions.ts` imports `DBUser` from `@/modules/database/users/types` (TYPE-only import via `import type`).
    - `src/modules/session/server/actions.ts` no longer references the path `@/modules/database/types/user`.
    - Note: full `npx tsc --noEmit` gate is in Task 5; after applying Edits A-D + Task 5 + (optional shims if needed), tsc must exit 0.
  </acceptance_criteria>
  <done>
    Legacy aliases removed, mock files deleted, session/actions.ts type import re-pointed. Plan 02-09 immediately follows to migrate the actions body.
  </done>
</task>

<task type="auto">
  <name>Task 5: Update `src/modules/database/index.ts` — import UserModel from users/model; db.Users now a Mongoose Model</name>
  <files>src/modules/database/index.ts</files>
  <read_first>
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/index.ts — current 9-line shape
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-PATTERNS.md § `src/modules/database/index.ts (modified — registry)` — verbatim target
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-CONTEXT.md D-04, D-21 — DBCollection enum preserved, db.Users contract identical, just underlying type swaps to Mongoose Model
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/users/model.ts — Task 2 created
  </read_first>
  <action>
    Edit `/Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/index.ts`. The complete new contents:

    ```ts
    import { UserModel } from "./users/model";

    /**
     * Enum de colecciones del proyecto. Punto de extensión documentado (DB-04):
     * agregar una colección nueva = (a) sumar entry acá, (b) crear `users/`-style
     * folder con `model.ts` + `types.ts` + `populates/`, (c) registrar el model
     * en `db` abajo. Los consumidores no se enteran (siguen usando `db.X` igual).
     */
    export enum DBCollection {
    	USERS = "users",
    }

    /**
     * Registry centralizado de modelos. Plan 02-08 swap del mock array a Mongoose Model.
     * El contrato `db.Users` se preserva — solo el tipo subyacente cambia de `DBUser[]`
     * (sync) a `Model<DBUser>` (async). Consumers (session/actions.ts) se ajustan en plan 02-09.
     */
    export const db = {
    	Users: UserModel,
    };
    ```

    Diff vs current:
    - Line 1: import source changes from `"./models/user"` to `"./users/model"`.
    - DBCollection enum: unchanged structurally, JSDoc added per PATTERNS S5.
    - `db` registry: unchanged value (`Users: UserModel`), JSDoc added.

    Critical specifics:

    1. **`DBCollection` enum unchanged** — `USERS = "users"` matches the schema's `collection: DBCollection.USERS`, the `defineModel` registration, and the `withUser` helper's `model: DBCollection.USERS`. All four references are consistent.

    2. **`db.Users` contract preserved** — the public name and shape (`db.Users.X(...)`) survive. The underlying type changes from `DBUser[]` to `Model<DBUser>`. Plan 02-09 migrates the consumers.

    3. **JSDoc en español on both exports** — cites DB-04 + plan 02-08/02-09 for traceability.

    4. **No barrel export of helpers/plugins/types/populates** — consumers continue importing directly from `@/modules/database/helpers`, `@/modules/database/plugins`, etc. Not re-exporting from `database/index.ts` is intentional: it keeps the surface explicit and the tree-shake-friendly. Future helper additions don't force `index.ts` edits.

    5. **No `export const db` shape change** — `{ Users: UserModel }` is the same object literal as today; consumers reading `db.Users.X(...)` get the Mongoose Model.

    Do NOT:
    - Add `export const Users = UserModel` (alternate spelling) — `db.Users` is the contract.
    - Add a `connect()` re-export here — `import { connect } from "@/modules/database/connect"` is the explicit path (plan 02-09 + 02-11 follow that).
    - Re-export the populate helpers (`withUser`) — they live under `@/modules/database/users/populates`; consumers import from there. Re-exporting from the barrel hides where they live.

    After this task lands, run the FULL gate suite (this is the Wave 3 atomic-merge point):

    ```bash
    npx tsc --noEmit
    bun lint
    bun run check:foundations
    bun run build
    ```

    All four must exit 0. If `npx tsc --noEmit` shows red lines in `src/modules/session/server/actions.ts`, follow Task 4's shim escape valve OR jump immediately to plan 02-09. The phase-end invariant (D-06) is what we're protecting.
  </action>
  <verify>
    <automated>
      grep -c '^import { UserModel } from "./users/model";$' src/modules/database/index.ts | grep -qx 1 &&
      grep -c '^import { UserModel } from "./models/user";$' src/modules/database/index.ts | grep -qx 0 &&
      grep -c '^export enum DBCollection {$' src/modules/database/index.ts | grep -qx 1 &&
      grep -c 'USERS = "users",' src/modules/database/index.ts | grep -qx 1 &&
      grep -c '^export const db = {$' src/modules/database/index.ts | grep -qx 1 &&
      grep -c 'Users: UserModel,' src/modules/database/index.ts | grep -qx 1 &&
      npx tsc --noEmit &&
      bun lint &&
      bun run check:foundations &&
      bun run build
    </automated>
  </verify>
  <acceptance_criteria>
    - `src/modules/database/index.ts` imports UserModel from `./users/model` (NOT `./models/user`).
    - `DBCollection.USERS = "users"` preserved.
    - `export const db = { Users: UserModel }` preserved (object literal contract).
    - Phase-end gate suite all green:
      - `npx tsc --noEmit` exits 0.
      - `bun lint` exits 0.
      - `bun run check:foundations` exits 0 (Phase 1's 20 invariants STILL pass — DBCollection emit included).
      - `bun run build` exits 0.
    - Runtime import smoke: `bun -e "import('./src/modules/database').then(m => process.stdout.write([m.DBCollection.USERS, typeof m.db.Users.findOne].join('+') + '\n'))"` prints `users+function` — confirms the swap (`UserModel.findOne` is a Mongoose Model method, not an Array method).
  </acceptance_criteria>
  <done>
    `db.Users` is a Mongoose `Model<DBUser>`; the public name + shape are preserved; full gate suite green.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| Database `db.Users` ↔ session/auth callers | The Model's API surface (`findOne`, `exists`, `create`, etc.) is what consumers see; plan 02-09 maps the old array methods onto these. |
| Schema `password` field ↔ wire | Stripped by `toJSON.transform` AND by `serialize.ts` (plan 02-07) AND excluded from `User` / `BasicUser` / `FullUser` types. Three layers. |
| Schema `email` field ↔ enumeration attack | `lowercase: true` + `trim: true` + `unique: true` prevent `JOE@ex.com` vs `joe@ex.com` succeeding twice. |
| `nanoid(12)` uid ↔ public URL | 72 bits entropy; collision rate ~1/3e10 (RESEARCH Pattern 4 + plan 02-06 NANOID_SIZE). |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-02-08-01 | Information Disclosure | `password` field leaking via API response | mitigate | Three-layer defense: schema `toJSON.transform` deletes `password`, `serialize.ts` `omitedKeys` deletes `password`, `User`/`BasicUser`/`FullUser` types exclude `password` via `Omit`/`Pick`. |
| T-02-08-02 | Information Disclosure | `_id: ObjectId` leaking to client | mitigate | Three-layer: schema `toJSON.transform` deletes `_id`, `serialize.ts` strips `_id` AND duck-types ObjectId for stringification, `User` type omits `_id`. |
| T-02-08-03 | Tampering | NoSQL injection via raw `{ email: req.body.email }` smuggling `{ $ne: null }` | mitigate | `validate(Schema, body)` in every server action parses `email` as `string` BEFORE Mongoose. Already enforced by Phase 1. Plan 02-09 maintains this convention in the migrated actions. |
| T-02-08-04 | Information Disclosure | Account enumeration via case variance (`JOE@ex.com` + `joe@ex.com`) | mitigate | Schema `email: { ..., lowercase: true, trim: true, unique: true }`. Mongoose normalizes on save; the unique index is on the lowercased form. No case-variance bypass. |
| T-02-08-05 | Tampering | Mass assignment via spread `db.Users.create({ ...body })` allowing arbitrary fields | mitigate | Schema `strictQuery` (Mongoose 8 default) AND `Schema<DBUser>` typing + Zod validation upstream. Plan 02-09 destructures explicitly. |
| T-02-08-06 | DoS | `unique: true` index race during seed | mitigate | Seed (plan 02-11) calls `await db.Users.syncIndexes()` first (RESEARCH § Pitfall B). |
| T-02-08-07 | Information Disclosure | `uid` collision producing two users at the same public URL | accept | NANOID_SIZE = 12 → 72 bits entropy → 1-in-3e10 collision rate at v1 scale. Subible. |
| T-02-08-08 | Tampering | Soft-deleted user's email being re-used to sign up | accept | Mongoose `unique: true` is at the schema level, includes soft-deleted records. v1 accepts: a deleted user's email is "consumed forever" until DB cleanup. Phase 8/Phase 9 may add unique-among-non-deleted via partial indexes; out of scope here. |
| T-02-08-09 | Repudiation | `password` plaintext in seed/actions makes attacker reading DB see plaintext creds | mitigate | The schema declares `password: string` permissively; v1 acknowledges this is mock (`Phase 8 introduce argon2id` — JSDoc + seed comment). Phase 8 closes the gap with `@node-rs/argon2`. |
| T-02-08-10 | DoS | Population recursion causing stack overflow | mitigate | `serialize.ts` WeakSet cycle-guard (plan 02-07) handles this at the wire boundary. |
| T-02-08-11 | Information Disclosure | `withUser({ variant: "full" })` returning password despite the schema's projection-exclusion | mitigate | `VARIANT_SELECTS.full = { password: 0 }` ALSO excludes at the Mongoose query layer. Plus schema toJSON transform strips. Plus User type omits. |
| T-02-08-12 | DoS | `bulkWrite` skipping `pre("save")` hooks → uid/id not generated → schema validation failure | mitigate | Documented in `autoIncrement` plugin JSDoc (plan 02-06) + seed uses `Model.create()` per user (plan 02-11). v1 has no `bulkWrite` consumers. |

The plan introduces the **real data model** of the template; defense-in-depth is the design principle (three layers per sensitive field).
</threat_model>

<verification>
- All five files exist (or are deleted per spec) with the documented shape.
- Phase-end gate suite all green:
  - `npx tsc --noEmit` exits 0.
  - `bun lint` exits 0.
  - `bun run check:foundations` exits 0.
  - `bun run build` exits 0.
- Runtime smoke confirms `db.Users.findOne` is a function (Mongoose Model API replaces the array).
- Runtime smoke confirms `DBCollection.USERS === "users"`.
</verification>

<success_criteria>
- `UserModel` exists, schema is explicit `Schema<DBUser>`, plugins applied in order, uid auto-generated, toJSON strips secrets.
- `db.Users` is a Mongoose `Model<DBUser>`; the public contract `db.Users` is unchanged.
- Mock files (`models/user.ts`, `types/user.ts`) deleted; legacy aliases removed.
- `users/types.ts` exports `DBUser`, `User`, `BasicUser`, `FullUser`.
- `withUser` helper + `WithUser` type + `VARIANT_SELECTS` landed under `users/populates/`.
- Build/lint/typecheck/Phase 1 smoke all green.
- Note: actions.ts body is still mock-style; plan 02-09 migrates it.
</success_criteria>

<output>
After completion, create `.planning/phases/02-database-mongoose/02-08-user-model-and-db-registry-SUMMARY.md` capturing:
- Files created (5) / modified (3) / deleted (2).
- Plugin chain order confirmation.
- Schema fields, indexes, security normalizations.
- `db.Users` underlying type before/after.
- Confirmation of all 4 gate commands.
- Whether `@ts-expect-error` shims were used in `session/actions.ts` (plan 02-09 to remove).
- Note: "plan 02-09 is the next step; it removes any shims and migrates the actions body."
</output>
