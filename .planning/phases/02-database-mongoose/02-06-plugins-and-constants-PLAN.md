---
phase: 02-database-mongoose
plan: 06
type: execute
wave: 2
depends_on: ["02-01"]
files_modified:
  - src/modules/database/constants/nanoid.ts
  - src/modules/database/constants/index.ts
  - src/modules/database/plugins/auto-increment.ts
  - src/modules/database/plugins/soft-delete.ts
  - src/modules/database/plugins/index.ts
autonomous: true
requirements: [DB-05]
tags: [mongoose, plugins, auto-increment, soft-delete, nanoid, counters]

must_haves:
  truths:
    - "`NANOID_SIZE === 12` is exported from `constants/nanoid.ts` and re-exported via `constants/index.ts` barrel"
    - "`autoIncrement(schema, { collectionName })` adds `id: { type: Number, unique: true, index: true }` to the schema and a `pre(\"save\")` hook that atomically increments the `counters` collection"
    - "`softDelete(schema)` adds `pre(\"find\"|\"findOne\"|\"findOneAndUpdate\"|\"countDocuments\")` hooks that inject `{ deletedAt: null }` filter unless `getOptions().includeSoftDeleted` is set"
    - "The `Counter` model used by `autoIncrement` is registered idempotently (mirrors `defineModel` pattern internally)"
    - "Plugins are pure — they don't instantiate `Counter` at module-load time beyond the idempotent registration; the actual `findOneAndUpdate` runs lazily inside the hook"
  artifacts:
    - path: src/modules/database/constants/nanoid.ts
      provides: "NANOID_SIZE = 12 with JSDoc explaining entropy"
      contains: ["NANOID_SIZE", "= 12"]
    - path: src/modules/database/constants/index.ts
      provides: "barrel re-export of nanoid constants"
      contains: ["export * from \"./nanoid\";"]
    - path: src/modules/database/plugins/auto-increment.ts
      provides: "autoIncrement plugin with counters collection + atomic findOneAndUpdate + isNew gate"
      contains: ["autoIncrement", "counters", "findOneAndUpdate", "$inc", "isNew", "schema.add", "schema.pre(\"save\""]
    - path: src/modules/database/plugins/soft-delete.ts
      provides: "softDelete plugin filtering deletedAt:null with includeSoftDeleted opt-out"
      contains: ["softDelete", "deletedAt", "includeSoftDeleted", "schema.pre"]
    - path: src/modules/database/plugins/index.ts
      provides: "barrel re-export of both plugins"
      contains: ["export * from \"./auto-increment\";", "export * from \"./soft-delete\";"]
  key_links:
    - from: src/modules/database/plugins/auto-increment.ts
      to: src/modules/database/users/model.ts
      via: "plan 02-07 calls userSchema.plugin(autoIncrement, { collectionName: DBCollection.USERS })"
      pattern: "plugin chain in UserModel relies on this export"
    - from: src/modules/database/plugins/soft-delete.ts
      to: src/modules/database/users/model.ts
      via: "plan 02-07 calls userSchema.plugin(softDelete)"
      pattern: "softDelete is RECOMMENDED v1 per RESEARCH Open Q3 + CONTEXT discretion"
    - from: src/modules/database/constants/nanoid.ts
      to: src/modules/database/users/model.ts
      via: "plan 02-07's `pre(\"validate\")` hook does `nanoid(NANOID_SIZE)`"
      pattern: "uid generation references NANOID_SIZE"
---

<objective>
Land the **module-wide reusable infrastructure** that every future model will compose into its schema — `nanoid` size constant, the `autoIncrement` plugin, and the `softDelete` plugin — plus barrels so consumers can write `import { autoIncrement, softDelete } from "@/modules/database/plugins"` and `import { NANOID_SIZE } from "@/modules/database/constants"`.

Purpose:
- Plan 02-07's `UserModel` uses ALL three of these (`pre("validate")` calls `nanoid(NANOID_SIZE)`; the schema gets `autoIncrement` + `softDelete` plugins). Without them landed, plan 02-07 can't compile.
- Future models in consumer projects copy-paste the same plugin chain. The implementations sitting in `plugins/` (not duplicated per model) is the audit-by-inspection invariant.

These three pieces cohabit one plan because they're all small, all module-wide infrastructure, and none of them stands alone (NANOID_SIZE is meaningless without the model that consumes it; the plugins are meaningless without a model to attach to). The total context cost is ~25% (three small files + two barrels).

**Soft-delete inclusion (D-33 + RESEARCH Open Q3):** CONTEXT D-33 marks soft-delete as "opcional para v1." RESEARCH Open Q3 + Claude's Discretion both recommend including it because (a) `deletedAt: Date | null` already exists in `DBCommonMetadata` (plan 02-04), (b) the plugin is ~15 LOC, (c) consumers expect `deletedAt` to be respected by default. This plan **includes** soft-delete.

Output:
- `constants/nanoid.ts` (single export, 12, JSDoc).
- `constants/index.ts` re-exports nanoid.
- `plugins/auto-increment.ts` (~40 LOC including Counter model + plugin + JSDoc).
- `plugins/soft-delete.ts` (~25 LOC).
- `plugins/index.ts` re-exports both plugins.

Out of scope:
- Wiring the plugins into `UserModel` — plan 02-07.
- Pre-seeding the `counters` collection — `autoIncrement` self-bootstraps via `upsert: true`.
- A `defineModel`-style helper for the `Counter` model — the plugin uses inline `mongoose.models.counters ?? mongoose.model(...)` because the model is private to the plugin (no consumer reaches into it).
- Pre/post hooks for `aggregate` — out of scope for v1 (PITFALLS-research lists it as future bottleneck; consumer projects can add).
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
@src/modules/database/constants/index.ts
@src/modules/database/plugins/index.ts

<interfaces>
<!-- Mongoose 8 typings the plugins rely on (RESEARCH § Pattern 3 + Pattern 5 verifications): -->
<!--   import mongoose, { type Schema, type Query } from "mongoose"; -->
<!--   - Schema<T>.prototype.add(definition): Schema -->
<!--   - Schema<T>.prototype.plugin(fn, options?): Schema -->
<!--   - Schema<T>.prototype.pre("save", fn): Schema  // fn is `this` = the Document being saved -->
<!--   - Schema<T>.prototype.pre("find"|"findOne"|"findOneAndUpdate"|"countDocuments", fn) -->
<!--     // fn is `this` = the Query<unknown, unknown> being executed -->
<!--   - Model<T>.findOneAndUpdate(filter, update, options): Query<T | null, T> -->
<!--   - Document.isNew: boolean — true only for inserts. -->
<!--   - Query.getOptions(): object — Mongoose 8 exposes custom-set option flags via getOptions(). -->
<!--   - Query.where(condition): Query — adds to the WHERE clause. -->

<!-- DBCollection (already exported from src/modules/database/index.ts, Phase 1): -->
<!--   export enum DBCollection { USERS = "users" } -->
<!-- The autoIncrement plugin takes `collectionName: string` (NOT `DBCollection`) because the -->
<!-- counters collection's _id is the name of the host collection; in v1 it'll always come -->
<!-- from a DBCollection enum value (UserModel passes `DBCollection.USERS`), but typing the -->
<!-- option as plain `string` keeps the plugin reusable for non-DBCollection cases. -->
<!-- (RESEARCH § Pattern 3 verbatim takes `{ collectionName: string }`.) -->

<!-- nanoid usage (plan 02-07's pre("validate") hook): -->
<!--   import { nanoid } from "nanoid"; -->
<!--   import { NANOID_SIZE } from "@/modules/database/constants"; -->
<!--   if (!this.uid) this.uid = nanoid(NANOID_SIZE); -->
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Create `constants/nanoid.ts` (NANOID_SIZE = 12) and re-export from `constants/index.ts`</name>
  <files>
    src/modules/database/constants/nanoid.ts,
    src/modules/database/constants/index.ts
  </files>
  <read_first>
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-RESEARCH.md § Pattern 4 ("nanoid for uid field") — verbatim source for the JSDoc
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-PATTERNS.md § `src/modules/database/constants/nanoid.ts (config)` — exact target shape including JSDoc en español
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-CONTEXT.md Claude's Discretion ("nanoid size — 12") + D-32 (`pre("validate")` consumer)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/constants/environments.ts — analog for "named const export shape"
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/constants/index.ts — wave-1 placeholder (`export {};`)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/AGENTS.md § Estilo de código — tabs, JSDoc en español, SCREAMING_SNAKE_CASE for module-level constants
  </read_first>
  <action>
    Step A — create `/Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/constants/nanoid.ts`:

    ```ts
    /**
     * Tamaño del `uid` público generado por `nanoid()`.
     *
     * 12 chars × alfabeto URL-safe (64 chars) ≈ 72 bits de entropía.
     * Probabilidad de colisión: ~1 cada 3e10 IDs (calculator: zelark.github.io/nano-id-cc).
     * Suficiente para v1; subible sin migración (los uids existentes siguen válidos).
     *
     * Cambiar este número es retrocompatible: nuevos documentos usan el size nuevo,
     * los viejos siguen siendo lookup-able sin alteración.
     */
    export const NANOID_SIZE = 12;
    ```

    Step B — replace `/Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/constants/index.ts` placeholder contents with:

    ```ts
    export * from "./nanoid";
    ```

    Naming compliance (CONVENTIONS § Naming):
    - File `nanoid.ts` (lowercase, single word — consistent with `src/constants/environments.ts`).
    - Exported constant `NANOID_SIZE` (SCREAMING_SNAKE_CASE — matches `SESSION_EXPIRES_IN`, `NODE_ENV`, etc.).
    - JSDoc en español (CONVENTIONS § Comments § JSDoc).

    Do NOT:
    - Add `NANOID_ALPHABET` constant — v1 sticks with the default URL-safe alphabet (RESEARCH Pattern 4 gotcha "Default alphabet is URL-safe A-Za-z0-9_-. Skip customAlphabet for v1"). Adding it now is overscope.
    - Wrap with `customAlphabet` or `nanoid` import — this file is just the **size**. The actual `nanoid()` call lives in `users/model.ts` (plan 02-07).
    - Export `NANOID_SIZE: number` annotation — TypeScript infers `12` as a number literal, which is even tighter. The literal type is what makes `nanoid(NANOID_SIZE)` benefit from the call-time-known size.
  </action>
  <verify>
    <automated>
      test -f src/modules/database/constants/nanoid.ts &&
      grep -c '^export const NANOID_SIZE = 12;$' src/modules/database/constants/nanoid.ts | grep -qx 1 &&
      grep -c '^export \* from "./nanoid";$' src/modules/database/constants/index.ts | grep -qx 1 &&
      grep -c 'export {};' src/modules/database/constants/index.ts | grep -qx 0 &&
      npx tsc --noEmit
    </automated>
  </verify>
  <acceptance_criteria>
    - `nanoid.ts` exports `NANOID_SIZE = 12` as a single named export.
    - `constants/index.ts` has the single re-export line (placeholder `export {};` gone).
    - Barrel import smoke: `bun -e "import('./src/modules/database/constants').then(m => process.stdout.write(m.NANOID_SIZE + '\n'))"` prints `12`.
    - `npx tsc --noEmit` exits 0.
  </acceptance_criteria>
  <done>
    `NANOID_SIZE` constant defined + barrel re-export wired. Plan 02-07's `pre("validate")` hook can import `nanoid` and `NANOID_SIZE` from their respective sources.
  </done>
</task>

<task type="auto">
  <name>Task 2: Create `plugins/auto-increment.ts` (Counter model + isNew-gated atomic findOneAndUpdate)</name>
  <files>src/modules/database/plugins/auto-increment.ts</files>
  <read_first>
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-RESEARCH.md § Pattern 3 (FULL — Counter schema + plugin + 7 gotchas including bulkWrite limitation) + § Pitfall E (bulkWrite skips hooks) + § Don't Hand-Roll table
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-PATTERNS.md § `src/modules/database/plugins/auto-increment.ts (plugin, event-driven)` — verbatim shape
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-CONTEXT.md D-03 ("`mongoose-sequence` desmantelada" — inline implementation REQUIRED)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/helpers/define-model.ts — analog for "`mongoose.models[name] as Model | undefined ?? mongoose.model(...)`" pattern (plan 02-05 created it)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/AGENTS.md § Patrones obligatorios + § Estilo de código (tabs, JSDoc en español, no `any`)
  </read_first>
  <action>
    Create `/Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/plugins/auto-increment.ts` verbatim from PATTERNS § auto-increment + RESEARCH § Pattern 3:

    ```ts
    import mongoose, { type Schema } from "mongoose";

    /**
     * Documento de la colección `counters`. Una sola colección compartida para
     * todos los autoincrements del proyecto; el `_id` es el nombre de la
     * colección que crea el id (`"users"`, futuro `"tasks"`, etc.).
     */
    type CounterDoc = { _id: string; seq: number };

    /**
     * Schema interno para `counters`.
     *
     * - `_id: string` (no ObjectId) → el _id ES el collectionName, lookup directo.
     * - `_id: false` en options NO aplica acá — usamos un `_id` custom, no la
     *   pluma default. La forma `{ _id: { type: String, required: true } }` lo expresa.
     * - `versionKey: false` → no `__v`; el counter es transaccional, no necesita versionKey.
     */
    const counterSchema = new mongoose.Schema<CounterDoc>(
    	{
    		_id: { type: String, required: true },
    		seq: { type: Number, default: 0 },
    	},
    	{ _id: false, versionKey: false },
    );

    /**
     * Registro idempotente del modelo `Counter` (mirror de `defineModel` para mantener
     * el archivo autocontenido — el plugin se importa desde múltiples model files y
     * Next dev HMR re-evalúa). NO se exporta — es privado del plugin.
     */
    const Counter =
    	(mongoose.models.counters as mongoose.Model<CounterDoc> | undefined) ??
    	mongoose.model<CounterDoc>("counters", counterSchema);

    /**
     * Plugin Mongoose que agrega un campo `id: number` autoincremental a un schema.
     *
     * Race-conditions: `findOneAndUpdate({ _id }, { $inc: { seq: 1 } }, { upsert, new })`
     * es atómica a nivel documento — MongoDB serializa writes al mismo `_id` en el
     * primary del replica set. Dos `save()` concurrentes obtienen `seq` distintos
     * sin transacción explícita.
     *
     * LIMITACIÓN (RESEARCH § Pitfall E): `bulkWrite` / `insertMany` SALTEAN los hooks
     * `pre("save")` por default. Si un futuro phase usa bulkWrite, debe asignar
     * `id` a mano o llamar `Model.create()` por documento. Es la razón por la que
     * el seed (plan 02-11) usa `Model.create()` y no `bulkWrite`.
     *
     * Hotspot a escala: el doc `{ _id: collectionName }` se vuelve un write-hotspot
     * con > 1000 inserts/sec. Para el template (hobby/SMB) es irrelevante; consumers
     * de alta concurrencia tienen que medir y, si hace falta, romper la colección
     * en counters por shard.
     *
     * Usage:
     *   schema.plugin(autoIncrement, { collectionName: DBCollection.USERS });
     */
    export function autoIncrement<T>(
    	schema: Schema<T>,
    	options: { collectionName: string },
    ): void {
    	schema.add({ id: { type: Number, unique: true, index: true } });

    	schema.pre("save", async function (next) {
    		// Solo asigna en creación; updates conservan el `id` existente.
    		if (!this.isNew || typeof (this as unknown as { id?: number }).id === "number") {
    			return next();
    		}

    		const counter = await Counter.findOneAndUpdate(
    			{ _id: options.collectionName },
    			{ $inc: { seq: 1 } },
    			{ upsert: true, new: true },
    		);

    		(this as unknown as { id: number }).id = counter.seq;
    		next();
    	});
    }
    ```

    Critical implementation specifics (every one is verified against RESEARCH Pattern 3 / Pitfalls):

    1. **`Counter` registered idempotently** — same pattern as `defineModel`. The plugin file is imported from every model file that uses it; without idempotency, HMR / repeated imports would `OverwriteModelError` on `counters`.

    2. **`counterSchema` config `{ _id: false, versionKey: false }`** — the `_id: false` in options DISABLES Mongoose's auto-ObjectId `_id`. We provide our own `_id: { type: String, required: true }`. `versionKey: false` removes `__v` (no optimistic concurrency needed — `findOneAndUpdate` IS the concurrency control).

    3. **`schema.add({ id: { type: Number, unique: true, index: true } })`** — adds the field at plugin attach time. Verified pattern (RESEARCH Pattern 5 gotcha 8). `unique: true` creates a uniqueness index; `index: true` is redundant alongside `unique: true` but explicit (matches verbatim source).

    4. **`isNew` check** — Mongoose's `this.isNew` is `true` only when the document is being inserted via `.save()`. Updates skip the hook body. Without this gate, `findOne({ _id }).then(doc => doc.save())` would re-fetch a new counter — wrong.

    5. **`typeof (this as unknown as { id?: number }).id === "number"`** — second gate. If a consumer passes `id` explicitly (e.g. data migration), don't overwrite. The cast through `unknown` to a structural `{ id?: number }` is the audit-by-inspection-safe TS-strict pattern (PATTERNS Pattern 1 + § Pattern 3 gotcha "Type safety").

    6. **`findOneAndUpdate(..., { upsert: true, new: true })`** —
       - `upsert: true`: the counter document for a brand-new collection (`counters/_id: "users"`) doesn't exist yet; upsert creates it with `seq: 1` (initial 0 + `$inc: 1`).
       - `new: true`: return the POST-update document. Without this you'd get the previous `seq` value, then the NEW seq would have been 1 — but you'd write `id = previousSeq = 0` to the user. Bug.

    7. **No transaction** — atomicity is at the single-document level (`{ _id: collectionName }`). MongoDB guarantees this without `session.startTransaction()`. Transactions WOULD be needed if `id` had to be coordinated with another collection's write; v1 doesn't.

    8. **No JSDoc on `next` param** — Mongoose 8 typings infer it. Calling `next()` without arguments signals "all good"; calling with an error would reject the save.

    9. **Plugin signature** — `(schema, options): void` matches Mongoose's plugin contract. Returning anything is ignored. `void` is the explicit return type for audit clarity.

    10. **Generic `<T>`** — `autoIncrement<T>(schema: Schema<T>, ...)` lets the plugin attach to any schema while preserving `T` for the caller's type inference. The plugin doesn't touch `T` internally (it only adds `id: number` via `schema.add`, which Mongoose tracks separately from `T`).

    Do NOT:
    - Add a `defineModel`-style `Counter` export — the model is private (no consumer needs to reach into it).
    - Pre-seed the counter (`{ _id: "users", seq: 0 }`) — `upsert: true` handles bootstrap.
    - Add post-save hooks — no rollback semantics needed (the counter is the source of truth even if the host doc save fails after the counter was incremented — there's a small `id` gap, but `id`s are admin-friendly identifiers, not contracts).
    - Use `any`.
    - Read `process.env`.
    - Import from `services/` or `constants/` — the plugin is pure schema-level, no env/Logger needed.
  </action>
  <verify>
    <automated>
      test -f src/modules/database/plugins/auto-increment.ts &&
      grep -c '^import mongoose, { type Schema } from "mongoose";$' src/modules/database/plugins/auto-increment.ts | grep -qx 1 &&
      grep -c 'type CounterDoc = { _id: string; seq: number };' src/modules/database/plugins/auto-increment.ts | grep -qx 1 &&
      grep -c 'mongoose.models.counters' src/modules/database/plugins/auto-increment.ts | grep -qx 1 &&
      grep -c 'export function autoIncrement<T>' src/modules/database/plugins/auto-increment.ts | grep -qx 1 &&
      grep -c 'schema.add({ id: { type: Number' src/modules/database/plugins/auto-increment.ts | grep -qx 1 &&
      grep -c 'schema.pre("save"' src/modules/database/plugins/auto-increment.ts | grep -qx 1 &&
      grep -c 'this.isNew' src/modules/database/plugins/auto-increment.ts | grep -qx 1 &&
      grep -c 'findOneAndUpdate' src/modules/database/plugins/auto-increment.ts | grep -qx 1 &&
      grep -c '\$inc: { seq: 1 }' src/modules/database/plugins/auto-increment.ts | grep -qx 1 &&
      grep -c 'upsert: true' src/modules/database/plugins/auto-increment.ts | grep -qx 1 &&
      grep -c 'new: true' src/modules/database/plugins/auto-increment.ts | grep -qx 1 &&
      grep -cE ': any( |,|;|=|>)' src/modules/database/plugins/auto-increment.ts | grep -qx 0 &&
      grep -c 'process.env' src/modules/database/plugins/auto-increment.ts | grep -qx 0 &&
      npx tsc --noEmit
    </automated>
  </verify>
  <acceptance_criteria>
    - File exists with imports, `CounterDoc` type, idempotent `Counter` model registration, `autoIncrement<T>` plugin function.
    - `schema.add({ id: ... })` + `schema.pre("save", ...)` both present.
    - `isNew` guard present.
    - `findOneAndUpdate` with `$inc`, `upsert: true`, `new: true` all present.
    - No `: any`.
    - No `process.env`.
    - `npx tsc --noEmit` exits 0.
    - `bun lint` exits 0.
    - Runtime smoke: `bun -e "import('./src/modules/database/plugins/auto-increment.ts').then(m => process.stdout.write(typeof m.autoIncrement + '\n'))"` prints `function`.
  </acceptance_criteria>
  <done>
    `autoIncrement` plugin exists, registers `Counter` idempotently, gates on `isNew`, atomically increments via `findOneAndUpdate`, and has the documented limitations (bulkWrite, hotspot) in the JSDoc.
  </done>
</task>

<task type="auto">
  <name>Task 3: Create `plugins/soft-delete.ts` (filter deletedAt:null on read queries unless opted out)</name>
  <files>src/modules/database/plugins/soft-delete.ts</files>
  <read_first>
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-RESEARCH.md § Open Questions Q3 ("Soft-delete plugin: include in v1 or defer?") + § Don't Hand-Roll table (soft-delete row) + § Architecture (`deletedAt` already in DBCommonMetadata)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-PATTERNS.md § `src/modules/database/plugins/soft-delete.ts (plugin, event-driven)` — suggested shape (planner to finalize)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-CONTEXT.md D-33 ("opcional para v1") + Claude's Discretion ("Recommendation: incluirlo en v1")
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/types/common.ts (post plan 02-04) — `DBCommonMetadata.deletedAt: Date | null` is the field this plugin filters on
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/AGENTS.md § Estilo de código — tabs, JSDoc en español
  </read_first>
  <action>
    Create `/Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/plugins/soft-delete.ts`:

    ```ts
    import type { Schema, Query } from "mongoose";

    /**
     * Plugin Mongoose que enforza el filter `deletedAt: null` por default en TODAS las
     * queries de lectura del modelo (find / findOne / findOneAndUpdate / countDocuments).
     *
     * Opt-out por query: `Model.find().setOptions({ includeSoftDeleted: true })`.
     * Útil para vistas de admin o herramientas de auditoría que necesitan ver
     * documentos eliminados.
     *
     * Diseño:
     *   - El campo `deletedAt: Date | null` ya vive en `DBCommonMetadata`
     *     (plan 02-04). Este plugin SOLO inyecta el filter; no agrega el campo.
     *   - El soft-delete real (setear `deletedAt = new Date()`) lo hace el
     *     consumer business-logic — no exponemos un método `Model.softRemove()`
     *     porque cada feature decide su flujo (CONTEXT D-33 + RESEARCH § Don't Hand-Roll).
     *
     * Limitaciones conocidas:
     *   - NO cubre `aggregate` ni `bulkWrite` (Mongoose no expone hooks por default;
     *     v1 lo acepta — consumer business-logic invoca `.find()` para reads).
     *   - El cast `this as Query<unknown, unknown>` es necesario porque la firma
     *     del callback de `pre()` no se infiere de la lista de hook names.
     *
     * Usage:
     *   userSchema.plugin(softDelete);
     */
    export function softDelete<T>(schema: Schema<T>): void {
    	const hooks = ["find", "findOne", "findOneAndUpdate", "countDocuments"] as const;
    	for (const hook of hooks) {
    		schema.pre(hook, function (this: Query<unknown, unknown>, next) {
    			if (this.getOptions().includeSoftDeleted) {
    				next();
    				return;
    			}
    			this.where({ deletedAt: null });
    			next();
    		});
    	}
    }
    ```

    Critical implementation specifics:

    1. **Four hooks** — `find`, `findOne`, `findOneAndUpdate`, `countDocuments`. RESEARCH Open Q3 names this exact set as "the plugin's contract." `findOneAndDelete`, `findOneAndReplace`, `updateMany`, etc. are intentionally omitted — they target documents the consumer explicitly addressed (often by `_id`), and the semantics of "treat as deleted" are unclear for those operations. v1 keeps the surface narrow.

    2. **`this: Query<unknown, unknown>`** — Mongoose 8 typings sometimes infer `this` as too narrow. Explicit annotation removes ambiguity and gives `.where(...)` + `.getOptions()` the right shape. Both `unknown` slots are intentional — the plugin works for ANY model, so the result type and `getFilter` type are intentionally erased.

    3. **`this.getOptions().includeSoftDeleted`** — Mongoose 8 exposes custom query options via `setOptions()` → `getOptions()`. The flag `includeSoftDeleted: true` (the consumer sets) is the opt-out. The flag is NOT typed on `QueryOptions` (it's a custom extension), but reading it works because Mongoose stores options as `Record<string, unknown>`. The `.getOptions().includeSoftDeleted` access returns `unknown` → truthy-check is the only safe operation.

    4. **`as const` on the hook array** — narrows the array to a tuple of string literals so each call to `schema.pre(hook, ...)` typechecks against Mongoose's overloaded signatures (each hook name has its own overload). Without `as const`, TS widens to `string[]` and the `pre` call fails type resolution.

    5. **`next()` then `return`** in the opt-out branch — Mongoose's pre middleware expects `next()` to be called exactly once. `return next()` would also work syntactically (the callback is `void`-returning anyway), but `next(); return;` matches the explicit-control-flow style of the rest of the codebase.

    6. **No exported helpers** — `softDeleteOne(model, filter)` or similar live with the consumer's business logic (see CONTEXT D-33 "el comportamiento se define en Phase 2 o se difiere"; the business-logic helpers are deferred to consumer features).

    7. **No JSDoc on `next`** — Mongoose's typings provide it.

    Do NOT:
    - Cover `aggregate` (out of scope).
    - Cover `bulkWrite` (out of scope — same reason as autoIncrement's limitation).
    - Add a `restore()` static — overscope.
    - Filter the `_id` field — soft-delete only touches `deletedAt`.
    - Use `any`.
    - Import the `DBCommonMetadata` type — the plugin is purely structural (knows about `deletedAt`); coupling to the type would create an unnecessary cross-file dependency.
  </action>
  <verify>
    <automated>
      test -f src/modules/database/plugins/soft-delete.ts &&
      grep -c '^import type { Schema, Query } from "mongoose";$' src/modules/database/plugins/soft-delete.ts | grep -qx 1 &&
      grep -c 'export function softDelete<T>' src/modules/database/plugins/soft-delete.ts | grep -qx 1 &&
      grep -c 'const hooks = \["find", "findOne", "findOneAndUpdate", "countDocuments"\] as const' src/modules/database/plugins/soft-delete.ts | grep -qx 1 &&
      grep -c 'includeSoftDeleted' src/modules/database/plugins/soft-delete.ts | grep -qx 2 &&
      grep -c 'this.where({ deletedAt: null })' src/modules/database/plugins/soft-delete.ts | grep -qx 1 &&
      grep -cE ': any( |,|;|=|>)' src/modules/database/plugins/soft-delete.ts | grep -qx 0 &&
      npx tsc --noEmit
    </automated>
  </verify>
  <acceptance_criteria>
    - File exists with `softDelete<T>(schema)` exported.
    - Four hooks loop over `["find", "findOne", "findOneAndUpdate", "countDocuments"] as const`.
    - `getOptions().includeSoftDeleted` opt-out present.
    - `this.where({ deletedAt: null })` filter present in the default branch.
    - No `: any`.
    - `npx tsc --noEmit` exits 0.
    - `bun lint` exits 0.
    - Runtime smoke: `bun -e "import('./src/modules/database/plugins/soft-delete.ts').then(m => process.stdout.write(typeof m.softDelete + '\n'))"` prints `function`.
  </acceptance_criteria>
  <done>
    `softDelete` plugin exists, covers the four canonical read hooks, has an `includeSoftDeleted` opt-out, leaves the field declaration to `DBCommonMetadata`, and matches Mongoose 8 typings without `any`.
  </done>
</task>

<task type="auto">
  <name>Task 4: Replace `plugins/index.ts` placeholder with barrel re-exports of both plugins</name>
  <files>src/modules/database/plugins/index.ts</files>
  <read_first>
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/plugins/index.ts — current `export {};` placeholder (from plan 02-01)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-CONTEXT.md § Folder structure (D-13) — barrel scaffold (plugins/index.ts ↔ both plugins)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-CONTEXT.md Claude's Discretion ("barrel files: sí")
  </read_first>
  <action>
    Replace `/Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/plugins/index.ts` placeholder contents with:

    ```ts
    export * from "./auto-increment";
    export * from "./soft-delete";
    ```

    Two lines, no blank lines between them, no JSDoc (barrel is structurally obvious). Alphabetical order to keep diff sanity if a future plugin lands between them.

    Plan 02-07's UserModel imports both via either:
    - `import { autoIncrement, softDelete } from "@/modules/database/plugins"` (uses this barrel), or
    - `import { autoIncrement } from "@/modules/database/plugins/auto-increment"` (direct).

    The PATTERNS § Pattern 5 sample uses the direct path. Plan 02-07 follows that convention. The barrel is provided for ergonomics if consumer projects prefer shorter imports.

    Do NOT:
    - Replace with `export { autoIncrement, softDelete } from "..."` named re-exports — the `*` is more diff-resilient for future additions.
    - Keep the `export {};` placeholder alongside (TS treats both `export {}` and `export * from` as side-effect-free; both don't conflict, but leaving the placeholder is noise).
  </action>
  <verify>
    <automated>
      grep -c '^export \* from "./auto-increment";$' src/modules/database/plugins/index.ts | grep -qx 1 &&
      grep -c '^export \* from "./soft-delete";$' src/modules/database/plugins/index.ts | grep -qx 1 &&
      grep -c 'export {};' src/modules/database/plugins/index.ts | grep -qx 0 &&
      wc -l < src/modules/database/plugins/index.ts | awk '$1 <= 3 { exit 0 } { exit 1 }' &&
      npx tsc --noEmit
    </automated>
  </verify>
  <acceptance_criteria>
    - Two re-export lines exist (auto-increment + soft-delete).
    - Placeholder `export {};` removed.
    - File is ≤ 3 lines (the two `export *` lines + possibly a trailing newline).
    - Barrel import smoke (both): `bun -e "import('./src/modules/database/plugins').then(m => process.stdout.write([typeof m.autoIncrement, typeof m.softDelete].join('+') + '\n'))"` prints `function+function`.
    - `npx tsc --noEmit` exits 0.
    - `bun lint` exits 0.
  </acceptance_criteria>
  <done>
    `plugins/index.ts` re-exports both plugins; the barrel resolves at runtime; nothing else changes.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| Schema/plugin layer ↔ application data | Plugins mutate Document state (`id` assignment) and query state (`deletedAt` filter) — affects what data is read/written. |
| `counters` collection ↔ host collection | The atomic `findOneAndUpdate` on `counters` is the only coordination point between concurrent inserts; its correctness is load-bearing. |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-02-06-01 | Tampering | Race condition producing duplicate `id` across concurrent inserts | mitigate | `findOneAndUpdate({ _id: collectionName }, { $inc: { seq: 1 } }, { upsert, new })` is atomic at MongoDB document-level. Verified in RESEARCH § Pattern 3 against MongoDB docs + 2026 community references. Replica set primary serializes writes to the same `_id`. |
| T-02-06-02 | DoS | Counter hotspot at extreme scale (> 1000 inserts/sec to one collection) | accept | Template scale (hobby/SMB). Documented in plugin JSDoc as "Hotspot a escala." Consumer projects with high throughput must shard the counter. |
| T-02-06-03 | Information Disclosure | Soft-deleted records returned to consumers that didn't ask for them | mitigate | `softDelete` plugin's default-behavior is `deletedAt: null` filter on every `find/findOne/findOneAndUpdate/countDocuments`. Consumer must EXPLICITLY opt in via `setOptions({ includeSoftDeleted: true })` to see deleted records. This makes "see soft-deleted" an audit-by-inspection event. |
| T-02-06-04 | Tampering | Consumer bypasses soft-delete by using `aggregate` | accept | Documented limitation in soft-delete JSDoc. Consumer code review enforces; v2 may add aggregate support. The v1 template's auth + business actions don't use aggregate. |
| T-02-06-05 | Information Disclosure | `uid` collision producing two users at the same public URL | mitigate | NANOID_SIZE = 12 → 72 bits entropy → 1-in-3e10 collision rate. RESEARCH Pattern 4 verified. Subible without migration (existing uids still valid). |
| T-02-06-06 | Information Disclosure | NANOID_SIZE constant changed to a tiny number by an attacker patch | mitigate | The constant lives in `src/modules/database/constants/nanoid.ts`; any change requires PR review; the audit comment cites the entropy calculation. Defense: code review (process), not code (no runtime check). |
| T-02-06-07 | Tampering | `autoIncrement` plugin assigning `id` to a document that explicitly set `id` (e.g. data migration) | mitigate | The plugin's second gate `typeof this.id === "number"` returns early if `id` is already set. Migration paths can pass an explicit `id` without being overwritten. |
| T-02-06-08 | Repudiation | Counter incremented but host doc save failed → `id` "gap" in the sequence | accept | `id` is admin-friendly, not a contract. Gaps are documented in plugin JSDoc. Auditability isn't impacted because `_id` (ObjectId) + `createdAt` are the source of truth. |
| T-02-06-09 | NoSQL injection via `includeSoftDeleted` option | mitigate | `includeSoftDeleted` is a flag the SERVER-side code sets; client input never reaches `setOptions`. Even if it did, `if (this.getOptions().includeSoftDeleted)` is a truthy check on an object property — no query smuggling possible. |

The plan introduces schema-level transforms that are deliberately conservative (soft-delete covers only canonical reads; autoIncrement gates on `isNew`). No new client-facing inputs.
</threat_model>

<verification>
- All files exist; grep gates above pass.
- `npx tsc --noEmit` exits 0.
- `bun lint` exits 0.
- `bun run build` exits 0.
- `bun run check:foundations` exits 0.
- Three runtime smokes (`autoIncrement`, `softDelete`, barrel) print `function`.
</verification>

<success_criteria>
- `NANOID_SIZE = 12` exported from `constants/nanoid.ts`; barrel re-exports it.
- `autoIncrement(schema, { collectionName })` plugin exists, idempotently registers `Counter`, gates on `isNew`, atomically increments via `findOneAndUpdate`.
- `softDelete(schema)` plugin exists, filters `deletedAt: null` on four read hooks, supports `includeSoftDeleted` opt-out.
- `plugins/index.ts` re-exports both plugins (placeholder gone).
- `constants/index.ts` re-exports nanoid (placeholder gone).
- No `any`, no `process.env`, no boundary violations.
- Build/lint/typecheck/smoke green.
</success_criteria>

<output>
After completion, create `.planning/phases/02-database-mongoose/02-06-plugins-and-constants-SUMMARY.md` capturing:
- Files created, sizes (LOC).
- `NANOID_SIZE` value + entropy note.
- `autoIncrement` & `softDelete` API signatures (one-line each) + documented limitations.
- Confirmation of all gate commands.
- Note: "Plan 02-07 will attach both plugins to UserModel in fixed order: autoIncrement → softDelete (per D-32)."
</output>
