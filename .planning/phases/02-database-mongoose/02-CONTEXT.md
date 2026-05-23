# Phase 2: Database (Mongoose) - Context

**Gathered:** 2026-05-11
**Status:** Ready for planning

<domain>
## Phase Boundary

Reemplazar el módulo `database` mock por una integración real con MongoDB + Mongoose, conservando el contrato del `db` registry y la enum `DBCollection` para que los consumidores del template (hoy `session/server/actions.ts`, mañana cualquier dominio) no se enteren del swap. Establece **convención reproducible** para todos los modelos futuros: forma de identificadores (`_id` + `uid` + `id`), schema typing, populates con variants/select, helpers/plugins/constants/interfaces a nivel módulo, `model.ts` combinado por colección.

**In scope:**
- `connect()` con `globalThis`-cached promise (DB-01)
- `defineModel()` helper (DB-02)
- `serialize()` upgrade para ObjectId + cycle-guard (DB-03)
- `DBCollection` (ya existe del Phase 1) — conservar como punto de extensión documentado (DB-04)
- `UserModel` real con schema Mongoose + `toJSON` transform (DB-05)
- `MONGODB_URI` consumida desde `src/constants/environments.ts` (DB-06; stub ya declarado en Phase 1)
- **Populates pattern**: `with{Model}` helpers + `With{Model}<Path, T>` types + variants
- **Folder convention**: per-collection folder con `model.ts` + `types.ts` + `populates/`; `helpers/plugins/constants/interfaces/` module-wide
- **Migration**: reescribir los 4 call sites de `db.Users` en `session/server/actions.ts` (Array methods → Mongoose async)
- **Seed**: `scripts/seed.ts` idempotente con los 2 mock users actuales (joe.doe@, jane.doe@)
- **Local dev infra**: `docker-compose.yml` con `mongo:7` replica set + init script
- **Nuevo ExceptionCode**: `DB_URI_REQUIRED` (se suma al enum en este phase, no en Phase 1)
- **Error masking en `safe.ts`**: política de defensa-en-profundidad que enmascara errores server-side (5XX, prefijos sensibles, set explícito) como `INTERNAL_SERVER_ERROR` ante el cliente — el original queda en `Logger`. (D-38..D-42)

**Out of scope:**
- Argon2id hashing de passwords (Phase 8 — sigue con el plaintext mock por ahora, schema acepta `password: string` permisivo)
- Authorization real con session cookie (Phase 8)
- Otros modelos (tasks, projects, etc.) — Phase 2 solo entrega Users + las convenciones para que el resto se construya idéntico
- Migration tooling (rollback, change streams, etc.)

</domain>

<decisions>
## Implementation Decisions

### ID shape — hybrid (`_id` + `uid` + `id`)

- **D-01:** Cada documento Mongoose lleva tres identificadores:
  - **`_id: ObjectId`** — Mongoose default, uso interno (joins, performance). **NUNCA** sale al cliente — `toJSON` transform lo strippea.
  - **`uid: string`** — identificador público, generado server-side via `nanoid()` (12-14 chars, URL-safe). Es lo que aparece en URLs, query params, server actions.
  - **`id: number`** — autoincrement admin-friendly, para que el dueño pueda mencionar verbalmente ("user #42"). Se genera con un plugin custom de autoincrement (counter collection — sin lib externa).

- **D-02:** Type split:
  - `DBCommonID = { _id: ObjectId; uid: string; id: number }` — server-side, dentro del módulo `database/`.
  - `CommonID = { uid: string; id: number }` — client-facing, sin `_id`. Usado por types como `User = Omit<DBUser, "_id" | "password">`.

- **D-03:** El autoincrement de `id` se implementa como **plugin Mongoose custom** en `src/modules/database/plugins/auto-increment.ts`. Usa una collection `counters` (`{ _id: <collectionName>, seq: <number> }`) + `findOneAndUpdate` atómico. Sin libs externas (`mongoose-sequence` está desmantenida).

### Migration of session callers — Phase 2 owns it (D-04)

- **D-05:** Phase 2 reescribe los 4 call sites de `db.Users` en `src/modules/session/server/actions.ts`:
  - `db.Users.find(u => u.email === email)` → `await db.Users.findOne({ email }).lean()`
  - `db.Users.some(u => u.email === email)` → `Boolean(await db.Users.exists({ email }))`
  - `db.Users.push(user)` → `await db.Users.create(user)`
  - Eliminar `id: db.Users.length + 1` y `uid: ...toString()` — el autoincrement plugin y `nanoid()` los generan automáticamente.
- **D-06:** Al final de Phase 2: `tsc --noEmit`, `bun run build`, `bun run check:foundations` y `bun lint` deben estar verdes. **NO** se deja deuda visible para Phase 8.
- **D-07:** Phase 8 hará el rewrite real de session (argon2id + JWT + authorization real). Phase 2 solo entrega el "compile-clean" — los actions siguen siendo el mock conceptual, pero sobre Mongoose async.

### Seed script (D-08)

- **D-09:** `scripts/seed.ts` carga los 2 mock users (joe.doe@, jane.doe@) en Mongo de forma **idempotente** (`upsert` sobre `email`). Bun script ejecutable con `bun run scripts/seed.ts`.
- **D-10:** Registrar en `package.json`: `"seed": "bun run scripts/seed.ts"`.
- **D-11:** Passwords en el seed siguen siendo `"12345"` plaintext — Phase 8 los rehashea a argon2id cuando entre auth real. Documentar inline en el seed.
- **D-12:** El seed NO se corre automáticamente en CI/dev — el dev lo invoca a mano cuando quiere data.

### Folder structure — híbrido (D-13)

```
src/modules/database/
├── index.ts                       # db registry + DBCollection enum (ya existe) + re-exports
├── connect.ts                     # globalThis-cached connect()
├── helpers/                       # MODULE-WIDE
│   ├── define-model.ts            # defineModel() helper
│   └── index.ts                   # barrel
├── plugins/                       # MODULE-WIDE
│   ├── auto-increment.ts          # autoincrement plugin para `id: number`
│   ├── soft-delete.ts             # filter por `deletedAt: null` por default (opcional v1)
│   └── index.ts
├── constants/                     # MODULE-WIDE
│   ├── nanoid.ts                  # alphabet + size de uids
│   └── index.ts
├── interfaces/                    # MODULE-WIDE
│   └── index.ts                   # ej: SchemaPluginFn, etc.
├── types/                         # MODULE-WIDE
│   └── common.ts                  # DBCommonID + DBCommonMetadata + DBCommonEnable + CommonID (client)
└── users/                         # PER-COLLECTION
    ├── model.ts                   # Schema<DBUser> + plugins + model = defineModel(DBCollection.USERS, schema)
    ├── types.ts                   # DBUser + User + BasicUser + FullUser
    └── populates/
        ├── with-user.ts           # withUser({ path, variant?, select? }) + WithUser<Path, T>
        └── index.ts               # barrel
```

- **D-14:** `model.ts` combinado (schema + plugins + compile en mismo archivo). Si crece >200 LOC en algún model futuro, el planner de ese phase puede split.
- **D-15:** Schema typing **explícito**: `new Schema<DBUser>({...})`. **No** usar `InferSchemaType<typeof schema>` — el tipo manual es source of truth y la schema lo respeta. Más alineado con audit-by-inspection.

### Populates pattern (D-16)

```ts
// src/modules/database/users/types.ts
export type DBUser = DBCommonID & DBCommonMetadata & DBCommonEnable & {
  name: string;
  email: string;
  password: string;
  avatar: string | null;
};
export type User = Omit<DBUser, "_id" | "password">;

// Variants — proyecciones predefinidas que otros models usan al populate User
export type BasicUser = Pick<User, "uid" | "id" | "name" | "avatar">;
export type FullUser  = User;
```

```ts
// src/modules/database/users/populates/with-user.ts
import type { PopulateOptions } from "mongoose";
import { DBCollection } from "@/modules/database";
import type { BasicUser, FullUser } from "../types";

type UserVariant = "basic" | "full";

type WithUserOptions =
  | { path: string; variant: UserVariant; select?: never }
  | { path: string; variant?: never; select: Record<string, 0 | 1> };

const VARIANT_SELECTS: Record<UserVariant, Record<string, 0 | 1>> = {
  basic: { uid: 1, id: 1, name: 1, avatar: 1 },
  full:  { password: 0 },
};

export function withUser(opts: WithUserOptions): PopulateOptions {
  return {
    path: opts.path,
    model: DBCollection.USERS,
    select: opts.variant ? VARIANT_SELECTS[opts.variant] : opts.select,
  };
}

// Type helper para el populate result
export type WithUser<Path extends string, T = BasicUser> = { [K in Path]: T };
```

- **D-17:** Convención inviolable: cada colección aporta en su `populates/with-{model-slug}.ts`:
  - `with{Model}(opts)` function
  - `With{Model}<Path, T>` type (default T = `Basic{Model}`)
  - `VARIANT_SELECTS` local
- **D-18:** Variants base obligatorias: `basic` (uid + id + name + avatar — o equivalentes por modelo) y `full` (todo menos secrets). Cada model puede agregar más.
- **D-19:** Variants viven en `types.ts` (son types). `VARIANT_SELECTS` (runtime) vive inline en el archivo del helper, no en `constants/` module-wide. Razón: los selects son del modelo, no transversales.
- **D-20:** XOR estricto: o `variant` o `select`, nunca ambos. TypeScript lo enforza vía discriminated union en `WithUserOptions`.
- **D-21:** El helper `withUser` referencia `DBCollection.USERS` (el enum), no el string `"users"` literal — coherente con FOUND-01 (enums emit en runtime).

### Connect + lifecycle (D-22)

- **D-22:** `src/modules/database/connect.ts` con el patrón canónico Mongoose-on-Next:
  ```ts
  const cached = (globalThis as any).mongoose ?? ((globalThis as any).mongoose = { conn: null, promise: null });
  export async function connect(): Promise<typeof mongoose> {
    if (cached.conn) return cached.conn;
    if (!cached.promise) {
      if (!MONGODB_URI) throw new Exception("DB_URI_REQUIRED", 500, { message: "db.uri.required" });
      cached.promise = mongoose.connect(MONGODB_URI, { bufferCommands: false });
    }
    cached.conn = await cached.promise;
    return cached.conn;
  }
  ```
- **D-23:** `bufferCommands: false` para evitar el patrón "query buffered until connect resolves" — preferimos fail-fast en dev si la app intenta queries antes de connect.
- **D-24:** `connect()` se invoca en cada server action **antes de tocar el `db` registry**, vía un helper interno (no se hace top-level await en `index.ts` porque Next 16 / Bun lo manejan diferente — patrón verificado en `node_modules/next/dist/...`).
- **D-25:** Sumar `DB_URI_REQUIRED` al `ExceptionCode` enum (`src/services/exception.ts`) — es un código nuevo que no estaba en Phase 1's FOUND-02 list.
- **D-26:** `i18n` key `db.uri.required` queda **anotada** para Phase 3 (i18n) — Phase 2 no agrega catálogos pero el code la usa.

### `defineModel` helper (D-27)

- **D-27:** `src/modules/database/helpers/define-model.ts`:
  ```ts
  export function defineModel<T>(name: DBCollection, schema: Schema<T>): Model<T> {
    return (mongoose.models[name] as Model<T> | undefined) ?? mongoose.model<T>(name, schema);
  }
  ```
- **D-28:** Usa `DBCollection` enum como nombre (no string literal) — consistencia.
- **D-29:** Esto previene `OverwriteModelError` en HMR (Pitfall 3 del research).

### Error masking en `safe.ts` (D-38..D-42)

Política de defensa-en-profundidad: errores que indican fault del server **NUNCA** deben leakear su código/details/etc al cliente. La heurística por status + prefijos + set explícito convierte esto en invariante del template.

- **D-38:** `safe.ts` extiende su `catch` con un check `isSensitive(exception)`:
  ```ts
  const SENSITIVE_PREFIXES = ["DB_", "INFRA_", "STRIPE_", "S3_", "EMAIL_DRIVER_", "UPLOAD_DRIVER_"] as const;
  const SENSITIVE_CODES = new Set<ExceptionCode>([
    // Edge cases que escapan a status/prefix — agregar a futuro si aparecen
  ]);

  function isSensitive(exception: Exception): boolean {
    if (exception.status >= 500) return true;                                 // heurística por status
    if (SENSITIVE_CODES.has(exception.code as ExceptionCode)) return true;    // override explícito
    return SENSITIVE_PREFIXES.some((p) => String(exception.code).startsWith(p)); // families
  }
  ```
- **D-39:** En el `catch` de `safe()`:
  ```ts
  const exception = Exception.from(error);
  if (isSensitive(exception)) {
    logger.error("masked internal error", { code: exception.code, status: exception.status, details: exception.details });
    return [new Exception().toJSON(), null]; // default: INTERNAL_SERVER_ERROR/500
  }
  return [exception.toJSON(), null];
  ```
- **D-40:** Los prefijos y el set viven en `src/services/safe.ts` (mismo archivo que el wrapper). Razón: la política es transversal, no de un módulo. Si en el futuro crece, se moverá a `src/services/error-masking.ts` (planner del phase futuro decide).
- **D-41:** Cuando se enmascara, el `Logger.error` captura `{ code, status, details }` originales para debugging. **Nunca** se loguea `password`, `MONGODB_URI`, ni nada de `details` si la propia `details` contiene secrets — depende del thrower escribir details limpios (convención).
- **D-42:** Acceptance criteria adicionales para Phase 2:
  - `safe(async () => { throw new Exception("DB_URI_REQUIRED", 500); })()` devuelve `[{ code: "INTERNAL_SERVER_ERROR", status: 500 }, null]` al consumidor.
  - `safe(async () => { throw new Exception("INVALID_CREDENTIALS", 401); })()` devuelve `[{ code: "INVALID_CREDENTIALS", status: 401 }, null]` (no enmascarado, status < 500 + sin prefix sensible + no en set).
  - El `Logger` capturó la entrada original con el code real cuando hubo masking.
  - Sumar al `scripts/check-foundations.ts` un assertion para cada caso.

### `serialize.ts` upgrade (D-30)

- **D-30:** `src/services/serialize.ts` se extiende para:
  - Detectar `ObjectId` (`value instanceof mongoose.Types.ObjectId` o duck-typing si Mongoose no se quiere importar en services) → stringificar.
  - `WeakSet` para tracking de objetos visitados → previene stack overflow con referencias cíclicas.
  - Mantener el comportamiento actual: strip `_id`/`__v`/`password`, ISO-encode `Date`.
- **D-31:** Duck-typing preferred: chequear `typeof value.toHexString === "function"` para detectar ObjectId sin import de mongoose (services es transversal — no debe acoplarse al ORM).

### Schema details — UserModel (D-32)

- **D-32:** `src/modules/database/users/model.ts`:
  - `Schema<DBUser>({ name: { type: String, required: true }, email: { type: String, required: true, unique: true, lowercase: true, trim: true }, password: { type: String, required: true }, avatar: { type: String, default: null } })`
  - Plugins en orden: `autoIncrement(DBCollection.USERS)` → `softDelete()` (opcional, ver D-33) → built-in `timestamps: true` para `createdAt`/`updatedAt`.
  - `toJSON` transform: strippea `_id`, `__v`, `password`. NO toca `uid` ni `id` (son públicos).
  - `uid` se genera en `pre("validate")` hook: si `!this.uid`, asignar `nanoid()`.
- **D-33:** `softDelete` plugin es **opcional para v1**. Si el planner decide incluirlo en Phase 2 (filter `deletedAt: null` por default), lo agrega. Si no, queda diferido. Razón: `deletedAt` ya existe en `DBCommonMetadata` pero hoy el mock no respeta soft-delete — el comportamiento se define en Phase 2 o se difiere.

### Local dev story — Docker compose replica set (D-34)

- **D-34:** `docker-compose.yml` en repo root con servicio `mongo`:
  ```yaml
  services:
    mongo:
      image: mongo:7
      command: ["mongod", "--replSet", "rs0", "--bind_ip_all"]
      ports: ["27017:27017"]
      volumes: ["./.docker/mongo:/data/db"]
      healthcheck:
        test: mongosh --quiet --eval "try { rs.status() } catch { rs.initiate() }"
        interval: 5s
  ```
- **D-35:** `.env.example` se actualiza con `MONGODB_URI="mongodb://localhost:27017/template-next-wolfden?replicaSet=rs0"`.
- **D-36:** README o AGENTS.md documentan: "Para arrancar local: `docker compose up -d mongo`, luego `bun run seed`, luego `bun dev`". Atlas free tier queda mencionado como alternativa para devs sin Docker.
- **D-37:** `.docker/` se agrega a `.gitignore` (volumen persistente).

### Claude's Discretion

- **Schema `unique` index naming** — Mongoose autogenera `email_1`. No cambiamos.
- **`nanoid` size** — default 21 chars es overkill para URLs. Bajamos a **12** (suficiente entropía para v1 scale; subible después). Vive en `src/modules/database/constants/nanoid.ts`.
- **Counter collection name** — `counters` (singular) para mantener consistencia con Mongoose convention de pluralizar a `counters`. Una colección compartida para todas las secuencias.
- **`barrel` files (`index.ts` en cada subfolder)** — sí, los exportamos para que el import sea `import { withUser } from "@/modules/database/users/populates"` en vez de path largo.
- **Orden de commits sugerido** (planner puede ajustar):
  1. `feat(02-X): scaffold database folder structure (helpers/plugins/constants/interfaces/types)`
  2. `feat(02-X): add connect() with globalThis-cached promise`
  3. `feat(02-X): add defineModel() helper`
  4. `feat(02-X): add auto-increment plugin (counters collection)`
  5. `feat(02-X): add ExceptionCode.DB_URI_REQUIRED`
  6. `feat(02-X): add UserModel with Schema + toJSON transform`
  7. `feat(02-X): add withUser populate helper + WithUser type`
  8. `chore(02-X): upgrade serialize() for ObjectId + cycle-guard`
  9. `refactor(02-X): migrate session/server/actions.ts callers to Mongoose async`
  10. `feat(02-X): add scripts/seed.ts + bun run seed`
  11. `chore(02-X): add docker-compose.yml + .env.example update`
- **`tsconfig.json` paths** — `@/modules/database` debe seguir resolviendo a `src/modules/database`. No cambia.
- **`bun lint` warnings de v5→v6 boundaries plugin** — siguen ahí (WR-04 de Phase 1, diferido). Si el planner tiene ciclos libres, puede migrar a `boundaries/dependencies` — caso contrario lo mantiene.
- **Soft delete plugin** — D-33 lo marca opcional. Recomendación: incluirlo en v1 porque `deletedAt` ya existe en `DBCommonMetadata` y los consumidores lo van a esperar respetado.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project-level decisions

- `AGENTS.md` — convenciones inviolables; en particular: `safe()`/`Exception`/`Logger`/`validate` mandatorio en server actions; **`MONGODB_URI` solo se lee desde `src/constants/environments.ts`**; cero data access fuera de `@/modules/database`.
- `src/modules/AGENTS.md` — estructura per-module obligatoria. Phase 2 establece la primera implementación REAL de un módulo de infra real (sin mock) — sienta precedente.
- `.planning/PROJECT.md` — `Vendor lock-in: minimizar` — refuerza la elección de Docker compose sobre Atlas como default.
- `.planning/REQUIREMENTS.md` § Database — DB-01..06 son los reqs que Phase 2 cumple. Phase 2 también satisface implícitamente parte de DEVX-06 (`.env.example` extendido).
- `.planning/phases/01-foundations-hardening/01-CONTEXT.md` D-06/D-07/D-08 — `DBCollection` enum ya existe en `src/modules/database/index.ts`. Phase 2 NO duplica.

### Research

- `.planning/research/SUMMARY.md` § Phase 3 (Database real) — versión Mongoose 8.23.1, `globalThis`-cached promise, `defineModel`, `bufferCommands: false`, `.lean()` default.
- `.planning/research/STACK.md` — pinned `mongoose@^8.23.1`, NO v9 (releaseada Nov 2025, breaking changes). Bun runtime, Node-only para connect.
- `.planning/research/ARCHITECTURE.md` § Mongoose integration — el patrón canónico de connect + define-model.
- `.planning/research/PITFALLS.md` § Pitfall 3 (`OverwriteModelError` en HMR), § Pitfall 4 (connection storms en serverless), § Pitfall 5 (`Document` vs `.lean()` leakage).

### Codebase intel

- `.planning/codebase/STRUCTURE.md` — convención per-module folder.
- `.planning/codebase/CONVENTIONS.md` — naming (kebab-case files, camelCase identifiers), TS strict, imports vía `@/*`.
- `.planning/codebase/CONCERNS.md` — el mock de DB es un `INTENTIONAL TEMPLATE GAP` que Phase 2 cierra; passwords plaintext es otro gap que cierra Phase 8 (no Phase 2).

### Code files que Phase 2 modifica o reemplaza

- `src/modules/database/index.ts` — re-export `db` registry (que ahora apunta a Mongoose Models), `DBCollection` ya existe del Phase 1.
- `src/modules/database/models/user.ts` — **eliminado** (era array mock). Reemplazado por `src/modules/database/users/model.ts`.
- `src/modules/database/types/user.ts` — **movido** a `src/modules/database/users/types.ts`, refactoreado para shape nueva (DBUser + User + BasicUser + FullUser).
- `src/modules/database/types/common.ts` — refactoreado: `CommonID` se split en `DBCommonID` (server, con `_id`) + `CommonID` (client, sin `_id`).
- `src/modules/session/server/actions.ts` — 4 call sites reescritos a Mongoose async (D-05).
- `src/services/serialize.ts` — extendido para ObjectId + WeakSet (D-30).
- `src/services/exception.ts` — sumar `DB_URI_REQUIRED` al enum (D-25).
- `src/constants/environments.ts` — ya tiene `MONGODB_URI` stub del Phase 1; Phase 2 lo consume.
- `package.json` — `mongoose@^8.23.1`, `nanoid@^5`, `"seed": "bun run scripts/seed.ts"` script.
- `docker-compose.yml` — nuevo, en repo root.
- `.env.example` — actualizar con `MONGODB_URI` example.
- `.gitignore` — agregar `.docker/`.

### External docs (verificar al planear)

- `node_modules/mongoose/lib/...` — verificar API exacta de `mongoose.connect`, `Schema<T>`, `model<T>`, `PopulateOptions`, `Types.ObjectId` en v8.
- `node_modules/next/dist/...` — verificar que el cached-promise pattern sigue siendo correcto en Next 16 + Bun.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets

- **`Logger("database/connect")`** — patrón ya establecido. `connect.ts` debe instanciar su propio logger.
- **`Exception`** — usar para errores de DB (`DB_URI_REQUIRED`, futuros: `DB_CONNECTION_FAILED`, etc.).
- **`safe()`** — todos los server actions que consumen `db` siguen envueltos en `safe()`. Phase 2 no cambia el contrato.
- **`serialize()`** — invocado automáticamente por `safe()`. Phase 2 lo extiende pero no cambia call sites.
- **`DBCollection.USERS`** — ya existe del Phase 1, se usa en `defineModel`, en `withUser` (referencia `model: DBCollection.USERS`), en el seed.

### Established Patterns

- **kebab-case** para archivos: `with-user.ts`, `define-model.ts`, `auto-increment.ts`.
- **`new Logger("modulo/archivo")`** por archivo: `Logger("database/connect")`, `Logger("database/users/model")`, `Logger("scripts/seed")`.
- **camelCase** para identifiers: `withUser`, `defineModel`, `autoIncrement`.
- **Tipos PascalCase**: `WithUser`, `BasicUser`, `DBUser`, `DBCommonID`.
- **DB-prefixed types** ya es convención (`DBUser`, `DBCollection`); Phase 2 extiende a `DBCommonID`, `DBCommonMetadata`, `DBCommonEnable` (split del client-facing).
- **JSDoc en español** cuando aporta intent. `connect.ts`, `define-model.ts`, `auto-increment.ts`, `with-user.ts` se benefician.
- **Server actions return raw data, `safe()` serializa+tupla** — Phase 2 conserva 100%.

### Integration Points

- **`src/modules/database/index.ts`** — el `db` registry pasa de `{ Users: UserModel: DBUser[] }` a `{ Users: Model<DBUser> }`. Cualquier consumidor que use `db.Users.X` se ajusta.
- **`src/modules/session/server/actions.ts:20,40,44,55`** — los 4 call sites a migrar (D-05).
- **`src/services/serialize.ts`** — el `safe()` wrapper invoca `serialize()`. Si la extensión de Phase 2 rompe el output shape, todos los server actions cambian de output. CUIDADO.
- **eslint-plugin-boundaries** (Phase 1, FOUND-06) — `database` está en categoría `infra`, así que `session` puede importar de `database` ✓. Y `services` NO puede importar de `database` (services es transversal) — eso refuerza la decisión D-31 (duck-typing en serialize sin import de mongoose).
- **AGENTS.md sección "Acceso a datos"** — single-source via `@/modules/database`. Phase 2 conserva el contrato exterior; los consumidores siguen importando `db` desde `@/modules/database`.

</code_context>

<specifics>
## Specific Ideas

- El dueño quiere los **tres identificadores** (`_id` + `uid` + `id`) específicamente para que `id` numérico sirva en conversación administrativa ("buscame el user #42"). Esto NO es típico de Mongoose templates — es una decisión deliberada del owner. Mantenerla incluso si parece redundante.
- El **populate API** con `variant` vs `select` (XOR) es una abstracción propia del template — no copiar de ninguna lib. Cada modelo va a llevar 2 variants base obligatorias (`basic` y `full`) más las que tengan sentido en su dominio.
- **`scripts/seed.ts`** entra como template-pattern: cuando algún proyecto consumidor agregue nuevos modelos, va a clonar el shape de este seed.
- **`docker-compose.yml`** explícitamente con replica set para que futuras phases puedan usar `session.startTransaction()` sin tener que rearmar el setup local.

</specifics>

<deferred>
## Deferred Ideas

- **Argon2id password hashing** — Phase 8 (Auth). Seed sigue con plaintext "12345" + comentario inline.
- **`authorization()` real** — Phase 8. Phase 2 conserva el mock que devuelve `null`.
- **Migration tooling** (rollback, change streams, schema versioning) — diferido a v2 / al primer proyecto consumidor que lo necesite.
- **TypeScript schema strict** (validar que `Schema<DBUser>` y los actual schema fields no diverjan en build-time) — diferido. La schema explicit-typing ya da garantía suficiente para v1.
- **Soft delete plugin** — D-33 lo marca como discretion. Recomendado pero el planner decide.
- **Index strategy más allá del default `unique` en email** — diferido al phase que agregue queries específicas (ej. Phase 7/9 cuando aterricen forms y dashboard).
- **`mongodb-memory-server`** para tests — Phase 10 (testing). Phase 2 no instala la dep.
- **`mongoose` v9 evaluation** — diferido a v2 (research lo marca; v9 es de Nov 2025 con breaking changes).

</deferred>

---

*Phase: 2-Database (Mongoose)*
*Context gathered: 2026-05-11*
