---
phase: 02-database-mongoose
plan: 05
type: execute
wave: 2
depends_on: ["02-01", "02-03"]
files_modified:
  - src/modules/database/connect.ts
  - src/modules/database/helpers/define-model.ts
  - src/modules/database/helpers/index.ts
autonomous: true
requirements: [DB-01, DB-02, DB-06]
tags: [mongoose, connect, define-model, globalThis-cache, hmr-safe]

must_haves:
  truths:
    - "`connect()` returns the SAME `Mongoose` instance across repeat calls within a single process (globalThis cache)"
    - "Calling `connect()` when `MONGODB_URI` is unset throws `Exception(\"DB_URI_REQUIRED\", 500, { message: \"db.uri.required\" })`"
    - "HMR in Next dev (or repeated imports in Bun) reuses the cached connection — no `OverwriteModelError` (Pitfall 3) and no connection storms (Pitfall 4)"
    - "`defineModel<T>(name, schema)` returns `mongoose.models[name]` if pre-registered, otherwise compiles `mongoose.model<T>(name, schema)`"
    - "`defineModel` constrains `name` to `DBCollection` enum — typos are compile errors"
    - "Neither file uses `any` — strict TS, the `globalThis` cast is `unknown` → typed-named slot"
  artifacts:
    - path: src/modules/database/connect.ts
      provides: "globalThis-cached mongoose.connect() with bufferCommands:false + serverSelectionTimeoutMS:5000 + maxPoolSize:10"
      contains: ["import mongoose", "type Mongoose", "MONGODB_URI", "Exception(\"DB_URI_REQUIRED\"", "globalThis as unknown as", "bufferCommands: false", "serverSelectionTimeoutMS: 5_000", "maxPoolSize: 10"]
    - path: src/modules/database/helpers/define-model.ts
      provides: "defineModel<T>(name: DBCollection, schema: Schema<T>): Model<T>"
      contains: ["defineModel", "DBCollection", "mongoose.models", "mongoose.model<T>"]
    - path: src/modules/database/helpers/index.ts
      provides: "barrel re-export of defineModel"
      contains: ["export * from \"./define-model\";"]
  key_links:
    - from: src/modules/database/connect.ts
      to: src/constants/environments.ts
      via: "imports MONGODB_URI from @/constants/environments (single-source rule)"
      pattern: "import { MONGODB_URI } from \"@/constants/environments\""
    - from: src/modules/database/connect.ts
      to: src/services/exception.ts
      via: "throws Exception(\"DB_URI_REQUIRED\", 500) (plan 02-03 added the enum entry)"
      pattern: "throw new Exception\\(\"DB_URI_REQUIRED\""
    - from: src/modules/database/helpers/define-model.ts
      to: src/modules/database/index.ts
      via: "uses DBCollection enum which is exported from the database barrel"
      pattern: "import { DBCollection } from \"@/modules/database\""
    - from: src/modules/database/helpers/index.ts
      to: src/modules/database/users/model.ts
      via: "plan 02-07's UserModel imports defineModel from @/modules/database/helpers"
      pattern: "import { defineModel } from \"@/modules/database/helpers\""
---

<objective>
Land the two lifecycle primitives every Mongoose-on-Next template needs:

1. **`src/modules/database/connect.ts`** — a `globalThis`-cached `mongoose.connect()` wrapper. Solves Pitfall 3 (HMR `OverwriteModelError`) and Pitfall 4 (serverless connection storms) with the canonical Mongoose-on-Next pattern, hardened with `bufferCommands: false` (fail-fast) + `serverSelectionTimeoutMS: 5_000` (no 30-s hang in Lambda) + `maxPoolSize: 10` (Atlas-friendly).
2. **`src/modules/database/helpers/define-model.ts`** — idempotent model registration: `mongoose.models[name] ?? mongoose.model<T>(name, schema)`. Constrained by the `DBCollection` enum so typos are compile errors.
3. **`src/modules/database/helpers/index.ts`** — barrel re-export so `@/modules/database/helpers` resolves to the helper.

Purpose: Plan 02-06 (plugins) lands the schema-attached transforms. Plan 02-07 (UserModel) uses `defineModel(DBCollection.USERS, userSchema)`. Plan 02-09 (session migration) calls `await connect()` as the first line of every action that touches `db`. Plan 02-11 (seed) does the same. Plan 02-10 (smoke check) verifies the `DB_URI_REQUIRED` throw masks correctly.

The two files cohabit one plan because they're both ~30-line lifecycle primitives in the same module, both lint-clean by construction, and one is meaningless without the other (UserModel needs both). Splitting them would be artificial overhead.

Output:
- `src/modules/database/connect.ts` (~30 LOC + JSDoc).
- `src/modules/database/helpers/define-model.ts` (~15 LOC + JSDoc).
- `src/modules/database/helpers/index.ts` populated with one re-export line (replacing the wave-1 `export {};` placeholder).

Out of scope:
- Wiring `connect()` into session/server/actions — plan 02-09.
- Calling `defineModel` from any model — plan 02-07.
- Throwing `DB_URI_REQUIRED` from anywhere besides `connect.ts`.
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
@src/constants/environments.ts
@src/services/exception.ts
@src/services/logger.ts
@src/modules/database/index.ts
@src/modules/database/helpers/index.ts

<interfaces>
<!-- Existing imports / API contracts the executor will rely on: -->

<!-- src/constants/environments.ts (line 7): -->
<!--   export const MONGODB_URI = process.env.MONGODB_URI; -->
<!--   Phase 1 stub. No default, no throw. Reading it gives `string | undefined`. -->

<!-- src/services/exception.ts (plan 02-03 added DB_URI_REQUIRED): -->
<!--   export enum ExceptionCode { ..., DB_URI_REQUIRED = "DB_URI_REQUIRED" } -->
<!--   export class Exception extends Error { -->
<!--     constructor(code: ExceptionCode | keyof typeof ExceptionCode = "INTERNAL_SERVER_ERROR", -->
<!--                 status: number = 500, -->
<!--                 details?: Record<string, unknown>); -->
<!--     ...                                                                                  -->
<!--   }                                                                                      -->

<!-- src/services/logger.ts:                                                                  -->
<!--   export class Logger {                                                                  -->
<!--     constructor(tag: string);                                                            -->
<!--     log/info/warn/error(...args: unknown[]): void;                                       -->
<!--     timer(label: string): { end(): void };                                               -->
<!--   }                                                                                      -->

<!-- src/modules/database/index.ts (current shape, plan 02-07 modifies later):                -->
<!--   import { UserModel } from "./models/user";                                             -->
<!--   export enum DBCollection { USERS = "users" }                                           -->
<!--   export const db = { Users: UserModel };                                                -->
<!-- For Wave 2, `DBCollection.USERS` is the only enum member; defineModel's `name`          -->
<!-- parameter constrains to this enum at compile time.                                       -->

<!-- mongoose 8 public typings (verified RESEARCH § Standard Stack + Pattern 1):              -->
<!--   import mongoose, { type Mongoose, type Model, type Schema } from "mongoose";          -->
<!--   mongoose.connect(uri, options?): Promise<Mongoose>                                    -->
<!--   mongoose.models: { [name: string]: Model<unknown> }                                    -->
<!--   mongoose.model<T>(name, schema): Model<T>                                              -->

<!-- Existing Logger naming convention (PATTERNS § Pattern S3):                                -->
<!--   src/modules/database/connect.ts → `new Logger("database/connect")`                    -->
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Create `src/modules/database/connect.ts` with globalThis-cached mongoose.connect() + fail-fast on missing URI</name>
  <files>src/modules/database/connect.ts</files>
  <read_first>
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-RESEARCH.md § Pattern 1 (full verbatim) + § Pitfall C (do NOT move connect to module top-level await) + § Architecture Patterns ("globalThis cache" rationale)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-PATTERNS.md § `src/modules/database/connect.ts (lifecycle, lazy init)` — exact imports + code shape + JSDoc
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-CONTEXT.md D-22..D-26 — locked decisions (bufferCommands:false, throw DB_URI_REQUIRED, i18n key db.uri.required)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/services/safe.ts — analog for "unknown + named slot type guard, NEVER any" (D-21 invariant from Phase 1)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/services/exception.ts — confirms `DB_URI_REQUIRED` enum member exists (plan 02-03 prerequisite)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/services/logger.ts — Logger constructor signature
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/AGENTS.md § "Acceso a env" — MONGODB_URI imported from `@/constants/environments`, NEVER `process.env.MONGODB_URI`
  </read_first>
  <action>
    Create `/Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/connect.ts`. The file content is taken verbatim from RESEARCH § Pattern 1 / PATTERNS § `src/modules/database/connect.ts` with two minor adjustments for in-repo conventions (Logger tag and JSDoc tone):

    ```ts
    import mongoose, { type Mongoose } from "mongoose";
    import { MONGODB_URI } from "@/constants/environments";
    import { Exception } from "@/services/exception";
    import { Logger } from "@/services/logger";

    const logger = new Logger("database/connect");

    /**
     * Cache global de la connection-promise.
     *
     * En Next dev HMR (Pitfall 3 — `OverwriteModelError`) el módulo se re-importa
     * cada vez que un archivo cambia; usar `globalThis` evita re-conectar y
     * registrar el modelo dos veces. En serverless (Pitfall 4 — connection storms)
     * cada Lambda warm reusa la misma connection en vez de abrir un pool nuevo
     * por invocación.
     *
     * Type-safety: `globalThis as unknown as { __mongoose? }` — D-21 invariant
     * (NUNCA `as any`). El cast en dos pasos satisface `strict: true`.
     */
    type MongooseCache = { conn: Mongoose | null; promise: Promise<Mongoose> | null };

    const globalForMongoose = globalThis as unknown as { __mongoose?: MongooseCache };
    const cached: MongooseCache = (globalForMongoose.__mongoose ??= { conn: null, promise: null });

    /**
     * Establece (o devuelve la cached) connection a MongoDB via Mongoose.
     *
     * Llamar como `await connect()` al principio de cada server action/query que
     * toque el `db` registry. La idempotencia de Mongoose + el cache global
     * hacen que el costo después de la primera invocación sea efectivamente cero
     * (un `if (cached.conn) return cached.conn` que no awaita nada nuevo).
     *
     * Throws `Exception("DB_URI_REQUIRED", 500, { message: "db.uri.required" })`
     * cuando `MONGODB_URI` no está en el environment. El error queda enmascarado
     * por `safe.ts` (prefijo `DB_` → `SENSITIVE_PREFIXES`, plan 02-08) antes de
     * cruzar al cliente — internamente el Logger captura el original.
     *
     * Pitfall C (RESEARCH): NUNCA mover este `await connect()` a top-level await
     * en `database/index.ts`. En Next 16 + Bun congelaría el route segment hasta
     * que Mongo responda (5s) o timeout (30s default → 5s con `serverSelectionTimeoutMS`).
     */
    export async function connect(): Promise<Mongoose> {
    	if (cached.conn) return cached.conn;

    	if (!cached.promise) {
    		if (!MONGODB_URI) {
    			throw new Exception("DB_URI_REQUIRED", 500, { message: "db.uri.required" });
    		}

    		logger.info("opening mongoose connection");
    		cached.promise = mongoose.connect(MONGODB_URI, {
    			bufferCommands: false,
    			serverSelectionTimeoutMS: 5_000,
    			maxPoolSize: 10,
    		});
    	}

    	cached.conn = await cached.promise;
    	return cached.conn;
    }
    ```

    Critical implementation specifics (each is non-negotiable per CONTEXT / RESEARCH):

    1. **`bufferCommands: false`** (D-23, RESEARCH Pitfall 4) — disables Mongoose's silent query queueing. Without this, a query issued before the connection promise resolves gets queued; if the connect ultimately fails the query waits indefinitely. With `false`, the query throws immediately ("MongooseError: ... bufferCommands = false") which is a much louder dev-time signal.

    2. **`serverSelectionTimeoutMS: 5_000`** (RESEARCH Pattern 1 gotcha) — default is 30 seconds. In serverless that wastes the entire Lambda timeout on a dead Mongo. 5 s is the documented sensible default for Next.js. Using the numeric separator `5_000` for readability.

    3. **`maxPoolSize: 10`** (RESEARCH Pattern 1 gotcha) — sensible per-instance ceiling. Atlas free tier 500-conn cap × 10 = ~50 concurrent Lambdas without contention. Tunable per consumer project.

    4. **`globalThis as unknown as { __mongoose?: MongooseCache }`** (RESEARCH Pattern 1 + PATTERNS S5 + D-21 invariant) — NEVER `as any`. The double cast through `unknown` is the canonical TS-strict pattern for adding a typed slot to a built-in object. The slot key `__mongoose` is double-underscore-prefixed so it doesn't collide with userland globals.

    5. **`cached.conn` check FIRST**, then `cached.promise` — short-circuit when the connection is fully resolved. The promise check is only relevant during the (small) window where two parallel callers race to first-connect.

    6. **`??=` (nullish-coalescing-assignment)** — ES2021, supported by Next 16 + Bun + TS target ES2017 (compiled). If `globalForMongoose.__mongoose` is already set (HMR scenario), reuse; otherwise initialize and assign.

    7. **`logger.info("opening mongoose connection")`** — exactly one log line on first connect. Subsequent calls in the same process never reach this branch. Logger tag `"database/connect"` (PATTERNS S3).

    8. **JSDoc en español** (PATTERNS S5) — every exported symbol gets one, citing the specific Pitfall numbers. The JSDoc is part of the audit trail. It cites D-21 (no `any`), Pitfall C (no module-top-level await), Pitfall 3 (HMR), Pitfall 4 (serverless), and explicitly states the masking behavior (forward-looking to plan 02-08).

    9. **No `connect.disconnect()`** — server-side processes (Next dev, Vercel functions, Bun) own their lifecycle. The seed script (plan 02-11) calls `mongoose.disconnect()` directly because it's a one-shot CLI; we don't export a helper for the same operation from `connect.ts` because the contract should be "connect, hold the connection, let the process kill it."

    Do NOT:
    - Read `process.env.MONGODB_URI` directly (AGENTS.md inviolable rule). Only `MONGODB_URI` from `@/constants/environments`.
    - Use `any` anywhere (D-21 from Phase 1; PATTERNS § Pattern 1 critical type-safety constraint).
    - Top-level `await connect()` (Pitfall C).
    - Add reconnection logic, retry loops, etc. — Mongoose's driver heartbeat retries within `serverSelectionTimeoutMS` automatically (Don't Hand-Roll table).
    - Add `mongoose.set("strictQuery", true)` — Mongoose 8's default is already strict (verified). Setting it again is noise.
    - Add `mongoose.set("debug", ...)` — observability is Phase 5 territory.

    Eslint-boundaries (Phase 1 FOUND-06) classifies `src/modules/database/**` as `infra`; `infra → services/constants/types` is allowed; `infra → mongoose` (third-party) is allowed; `infra → infra` is allowed. This file's three imports all fit.
  </action>
  <verify>
    <automated>
      test -f src/modules/database/connect.ts &&
      grep -c '^import mongoose, { type Mongoose } from "mongoose";$' src/modules/database/connect.ts | grep -qx 1 &&
      grep -c 'import { MONGODB_URI } from "@/constants/environments";' src/modules/database/connect.ts | grep -qx 1 &&
      grep -c 'import { Exception } from "@/services/exception";' src/modules/database/connect.ts | grep -qx 1 &&
      grep -c 'new Logger("database/connect")' src/modules/database/connect.ts | grep -qx 1 &&
      grep -c 'globalThis as unknown as' src/modules/database/connect.ts | grep -qx 1 &&
      grep -c 'bufferCommands: false' src/modules/database/connect.ts | grep -qx 1 &&
      grep -c 'serverSelectionTimeoutMS: 5_000' src/modules/database/connect.ts | grep -qx 1 &&
      grep -c 'maxPoolSize: 10' src/modules/database/connect.ts | grep -qx 1 &&
      grep -c 'new Exception("DB_URI_REQUIRED"' src/modules/database/connect.ts | grep -qx 1 &&
      grep -c 'export async function connect()' src/modules/database/connect.ts | grep -qx 1 &&
      grep -cE ': any( |,|;|=|>)' src/modules/database/connect.ts | grep -qx 0 &&
      grep -c 'process.env' src/modules/database/connect.ts | grep -qx 0 &&
      npx tsc --noEmit
    </automated>
  </verify>
  <acceptance_criteria>
    - File exists with the imports, logger, cache types, and exported `connect` function as specified.
    - No `: any` annotation anywhere in the file (D-21 invariant). Allowed: `unknown` casts via `as unknown as`.
    - No `process.env` literal anywhere (AGENTS.md inviolable).
    - `MONGODB_URI` imported from `@/constants/environments`.
    - `Exception("DB_URI_REQUIRED", 500, ...)` is the throw shape — status 500, code DB_URI_REQUIRED (matches plan 02-03's enum).
    - `bufferCommands: false`, `serverSelectionTimeoutMS: 5_000`, `maxPoolSize: 10` all present.
    - `npx tsc --noEmit` exits 0.
    - `bun lint` exits 0 (no boundary violation — `database` (infra) importing `services`/`constants`/`mongoose` is all green per `eslint.config.mjs:48`).
    - `bun run build` exits 0 (Next 16 compiles the module — verifies Bun + mongoose import resolves).
    - `bun run check:foundations` exits 0 (no regression).
    - Runtime smoke (no Mongo needed): the import does not throw at load. `bun -e "import('./src/modules/database/connect.ts').then(m => process.stdout.write(typeof m.connect + '\n'))"` prints `function`.
  </acceptance_criteria>
  <done>
    `connect()` exists, is typed, uses `MONGODB_URI` from constants, throws DB_URI_REQUIRED with the right shape, caches on `globalThis.__mongoose`, configures the recommended driver options, and lints+typechecks clean.
  </done>
</task>

<task type="auto">
  <name>Task 2: Create `helpers/define-model.ts` (idempotent mongoose.model registration) and re-export from barrel</name>
  <files>
    src/modules/database/helpers/define-model.ts,
    src/modules/database/helpers/index.ts
  </files>
  <read_first>
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-RESEARCH.md § Pattern 2 (full verbatim) + § Don't Hand-Roll table
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-PATTERNS.md § `src/modules/database/helpers/define-model.ts (factory)` — verbatim shape + JSDoc
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-CONTEXT.md D-27..D-29 — `name: DBCollection`, prevents OverwriteModelError, uses enum not string literal
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/index.ts — confirms `DBCollection` is exported from the barrel (Phase 1)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/helpers/index.ts — wave-1 placeholder (`export {};`) to be replaced
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/AGENTS.md § Estilo de código (tabs, PascalCase types, camelCase functions, JSDoc en español)
  </read_first>
  <action>
    Step A — create `/Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/helpers/define-model.ts` verbatim:

    ```ts
    import mongoose, { type Model, type Schema } from "mongoose";
    import { DBCollection } from "@/modules/database";

    /**
     * Registra un modelo Mongoose de forma idempotente.
     *
     * Pitfall 3 (RESEARCH): en Next dev HMR, importar el archivo del model dos
     * veces dispara `OverwriteModelError`. Este helper devuelve el modelo
     * pre-existente cuando ya está registrado, evitando recompile + re-register.
     *
     * Constraint del enum: `name: DBCollection` evita typos como `"user"` vs
     * `"users"` — son compile errors. Aprende de cómo `ExceptionCode` constrains
     * el ctor de `Exception` (FOUND-01).
     *
     * Usage:
     *   export const UserModel = defineModel<DBUser>(DBCollection.USERS, userSchema);
     */
    export function defineModel<T>(name: DBCollection, schema: Schema<T>): Model<T> {
    	return (mongoose.models[name] as Model<T> | undefined) ?? mongoose.model<T>(name, schema);
    }
    ```

    Critical specifics:

    1. **`name: DBCollection`** (D-28, PATTERNS Pattern 2) — constrains to the enum. Plan 02-07's UserModel call site `defineModel(DBCollection.USERS, userSchema)` typechecks; a hypothetical `defineModel("user", ...)` would be a compile error. This is the runtime+compile-time enforcement of the closed-collection invariant.

    2. **`mongoose.models[name] as Model<T> | undefined`** — `mongoose.models` is typed as `{ [name: string]: Model<unknown> }`; the cast to `Model<T> | undefined` narrows. The `| undefined` is critical — without it the `??` would never fire because TS thinks the lookup always returns `Model<unknown>`.

    3. **`?? mongoose.model<T>(name, schema)`** — fallback if the model isn't registered yet. The first call compiles+registers; subsequent calls (HMR re-imports, repeated module-load) hit the cached `mongoose.models[name]` branch.

    4. **Return type `Model<T>`** — Mongoose 8's public model type. Consumers (plan 02-07's `users/model.ts` and the eventual `db` registry in `database/index.ts`) annotate against this.

    5. **JSDoc en español** (PATTERNS S5) — three blocks: rationale, the typing constraint, usage example. The usage example documents the exact call shape plan 02-07 will use.

    6. **Imports** — `mongoose` (default + named types) and `DBCollection` from the database barrel. The DBCollection import looks like a self-import (`@/modules/database/helpers/define-model.ts` importing from `@/modules/database`), but TypeScript resolves the barrel to `src/modules/database/index.ts` which re-exports the enum. Cyclic? Yes, structurally; but `import { DBCollection }` is an enum constant — by the time any consumer evaluates this module, the parent barrel has already evaluated the enum. Mongoose's `mongoose.models` lookup happens at call time, not at module-load time, so there's no initialization race.

    Step B — replace `/Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/helpers/index.ts` contents (currently `export {};` from plan 02-01) with a single re-export line:

    ```ts
    export * from "./define-model";
    ```

    Verb-by-verb: `export *` re-exports every named export from `./define-model`; today that's just `defineModel`. Future helpers in this directory would be added to this barrel either via additional `export * from "./other-helper";` lines or by changing this to `export { defineModel } from "./define-model";` if explicit naming becomes warranted.

    Naming compliance (CONVENTIONS § Naming + PATTERNS § Pattern S6):
    - File `define-model.ts` (kebab-case).
    - Exported function `defineModel` (camelCase).
    - Imported `Model<T>` / `Schema<T>` / `DBCollection` are PascalCase types/enums.

    Eslint-boundaries: `database → mongoose` allowed; `database → database` (the self-barrel import for `DBCollection`) — `infra → infra` is allowed by `eslint.config.mjs:48`. The barrel `helpers/index.ts` is also `infra`; the re-export is `infra → infra`, allowed.

    Do NOT:
    - Use `any` (D-21).
    - Use a string-literal type instead of `DBCollection` (D-28).
    - Add a default export (CONVENTIONS § Exports: named exports only outside Next entry points).
    - Add other helpers in this file — single-responsibility (plan 02-06 plans handle plugins).
    - Add explicit re-export `{ defineModel }` instead of `*` — the `*` form survives future helper additions in the same file without barrel maintenance.
  </action>
  <verify>
    <automated>
      test -f src/modules/database/helpers/define-model.ts &&
      grep -c '^import mongoose, { type Model, type Schema } from "mongoose";$' src/modules/database/helpers/define-model.ts | grep -qx 1 &&
      grep -c '^import { DBCollection } from "@/modules/database";$' src/modules/database/helpers/define-model.ts | grep -qx 1 &&
      grep -c 'export function defineModel<T>(name: DBCollection, schema: Schema<T>): Model<T>' src/modules/database/helpers/define-model.ts | grep -qx 1 &&
      grep -c 'mongoose.models\[name\]' src/modules/database/helpers/define-model.ts | grep -qx 1 &&
      grep -cE ': any( |,|;|=|>)' src/modules/database/helpers/define-model.ts | grep -qx 0 &&
      grep -c '^export \* from "./define-model";$' src/modules/database/helpers/index.ts | grep -qx 1 &&
      grep -c 'export {};' src/modules/database/helpers/index.ts | grep -qx 0 &&
      npx tsc --noEmit
    </automated>
  </verify>
  <acceptance_criteria>
    - `define-model.ts` exports a function `defineModel<T>(name: DBCollection, schema: Schema<T>): Model<T>`.
    - The body uses `mongoose.models[name]` + `?? mongoose.model<T>(name, schema)`.
    - No `: any` anywhere.
    - `helpers/index.ts` contains exactly one non-blank line: `export * from "./define-model";` — the `export {};` placeholder is gone.
    - `npx tsc --noEmit` exits 0.
    - `bun lint` exits 0.
    - `bun run build` exits 0.
    - `bun run check:foundations` exits 0.
    - Runtime import smoke: `bun -e "import('./src/modules/database/helpers/define-model.ts').then(m => process.stdout.write(typeof m.defineModel + '\n'))"` prints `function`.
    - Barrel import smoke: `bun -e "import('./src/modules/database/helpers').then(m => process.stdout.write(typeof m.defineModel + '\n'))"` prints `function` (confirms the barrel re-export works).
  </acceptance_criteria>
  <done>
    `defineModel` exists, is typed against `DBCollection`, is HMR-safe, lives in `helpers/define-model.ts`, and re-exports through `helpers/index.ts`. No `any`, no `process.env`, no boundary violations.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| Server-side process ↔ MongoDB driver | `connect()` opens a network connection to Mongo; the driver authenticates if `MONGODB_URI` has credentials (none in v1 dev — see plan 02-02 threat model). |
| Server-side process ↔ environment | `MONGODB_URI` is read by way of `@/constants/environments` (single-source rule); the credential is in the env. |
| Server-side process ↔ globalThis | The cache slot `__mongoose` lives on globalThis; ONLY this module writes to it. |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-02-05-01 | Information Disclosure | `MONGODB_URI` (which may contain credentials in prod) leaking via `Exception` details | mitigate | The throw is `new Exception("DB_URI_REQUIRED", 500, { message: "db.uri.required" })` — `details.message` is an i18n key, NOT the URI value. Plan 02-08's error masking ALSO masks any `DB_*` code to a generic 500 with no details visible to the client (defense-in-depth). |
| T-02-05-02 | DoS | Connection storm in serverless if cache isn't shared across invocations | mitigate | The globalThis cache survives within a single warm Lambda instance. Cold-start pays the connect once; warm invocations reuse. This is THE canonical Mongoose-on-Next pattern (verified mongoosejs.com/docs/nextjs.html). |
| T-02-05-03 | DoS | Dead Mongo causes 30s Lambda hang | mitigate | `serverSelectionTimeoutMS: 5_000` caps the wait. After 5 s the connect rejects, the Exception propagates, the client sees a masked 500. No Lambda hang. |
| T-02-05-04 | DoS | OverwriteModelError crashes dev server | mitigate | The globalThis cache for `connect()` AND the `defineModel` idempotency together cover HMR — neither the connection nor the schema re-register. |
| T-02-05-05 | Tampering | Adversary writes to `globalThis.__mongoose` from a different module | accept | All other modules import `connect()` and use its `Mongoose` instance; they don't reach into `__mongoose`. The slot is double-underscore-prefixed by convention. A genuinely hostile in-bundle module could overwrite, but the threat model for v1 is "everything in `src/` is trusted." |
| T-02-05-06 | Information Disclosure | Mongoose verbose logging (`mongoose.set("debug", true)`) leaking queries/payloads | mitigate | This file does NOT set `debug: true`. v1 default = quiet. Phase 5 (Adapters & Observability) decides on opt-in logging. |
| T-02-05-07 | NoSQL injection via Mongoose driver | (out of scope) | accept | `connect()` does not perform queries; consumers (plan 02-09 session migration) do. Zod (`validate()`) at the action boundary already parses inputs to strings; this is the v1 mitigation. |

The plan is a lifecycle primitive; net new attack surface is the `connect()` failure mode (mitigated by D-41 + error masking) and the globalThis slot (accepted).
</threat_model>

<verification>
- Both files exist, all grep gates above pass.
- `npx tsc --noEmit` exits 0.
- `bun lint` exits 0.
- `bun run build` exits 0.
- `bun run check:foundations` exits 0.
- Runtime smoke `bun -e` for both `connect` and `defineModel` imports exits 0 printing `function`.
</verification>

<success_criteria>
- `connect()` caches on `globalThis.__mongoose`, throws `DB_URI_REQUIRED` when URI is missing, configures `bufferCommands:false / serverSelectionTimeoutMS:5_000 / maxPoolSize:10`.
- `defineModel<T>(name: DBCollection, schema)` is idempotent and constrained by the enum.
- `helpers/index.ts` re-exports `defineModel` (placeholder gone).
- No `any`, no `process.env` outside constants, no boundary violations.
- Build/lint/typecheck/smoke green.
</success_criteria>

<output>
After completion, create `.planning/phases/02-database-mongoose/02-05-connect-and-define-model-SUMMARY.md` capturing:
- Both file paths and one-line shape of each export.
- Confirmation of all 5 gate commands.
- One-line note: "Pitfall C honored — connect() invoked per-action by consumers (plan 02-09 + 02-11), not top-level."
- Any deviation (none expected — verified pattern).
</output>
