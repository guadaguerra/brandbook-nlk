# Phase 2: Database (Mongoose) — Pattern Map

**Mapped:** 2026-05-22
**Files analyzed:** 24 (16 created, 6 modified, 2 deleted)
**Analogs found:** 12 in-repo / 12 RESEARCH.md-sourced — 24 of 24 have a concrete reference

---

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `src/modules/database/connect.ts` **(created)** | infrastructure / lifecycle | request-response (lazy init) | RESEARCH.md § Pattern 1 + `src/services/safe.ts` (Logger + Exception shape) | research-only |
| `src/modules/database/helpers/define-model.ts` **(created)** | utility / factory | n/a (pure compile-time) | RESEARCH.md § Pattern 2 | research-only |
| `src/modules/database/helpers/index.ts` **(created)** | barrel | n/a | none — barrel boilerplate | trivial |
| `src/modules/database/plugins/auto-increment.ts` **(created)** | plugin / hook | event-driven (`pre("save")`) | RESEARCH.md § Pattern 3 | research-only |
| `src/modules/database/plugins/soft-delete.ts` **(created)** | plugin / hook | event-driven (`pre("find*")`) | RESEARCH.md § Open Questions Q3 + Don't Hand-Roll | research-only |
| `src/modules/database/plugins/index.ts` **(created)** | barrel | n/a | none | trivial |
| `src/modules/database/constants/nanoid.ts` **(created)** | config | n/a | `src/constants/environments.ts` (named-const export shape) | role-match |
| `src/modules/database/constants/index.ts` **(created)** | barrel | n/a | `src/constants/index.ts` (re-export shape) | role-match |
| `src/modules/database/interfaces/index.ts` **(created)** | placeholder | n/a | `src/types/global.d.ts` (placeholder file with `export {};`) | role-match |
| `src/modules/database/users/model.ts` **(created)** | model / schema | CRUD | RESEARCH.md § Pattern 5 + existing `src/modules/database/models/user.ts` (shape only) | research-only |
| `src/modules/database/users/types.ts` **(created)** | types | n/a | existing `src/modules/database/types/user.ts` (current `DBUser`) | exact (relocate + extend) |
| `src/modules/database/users/populates/with-user.ts` **(created)** | helper / type-bridge | transform | RESEARCH.md § Pattern 6 (CONTEXT D-16..D-21) | research-only |
| `src/modules/database/users/populates/index.ts` **(created)** | barrel | n/a | none | trivial |
| `scripts/seed.ts` **(created)** | tooling / one-shot script | batch | `scripts/check-foundations.ts` (Bun script + Logger + exit codes) | role-match |
| `docker-compose.yml` **(created)** | infra config | n/a | RESEARCH.md § Pattern 10 | research-only |
| `.env.example` **(modified)** | config | n/a | existing `.env.example` (single-line shape) | exact |
| `src/modules/database/index.ts` **(modified)** | registry / barrel | n/a | existing `src/modules/database/index.ts` itself | exact (re-shape, same contract) |
| `src/modules/database/types/common.ts` **(modified)** | types | n/a | existing `src/modules/database/types/common.ts` itself | exact (split into DB + client) |
| `src/services/serialize.ts` **(modified)** | service primitive | transform | existing `src/services/serialize.ts` itself + RESEARCH.md § Pattern 7 | exact (extend in place) |
| `src/services/safe.ts` **(modified)** | service primitive | request-response wrapper | existing `src/services/safe.ts` itself + RESEARCH.md § Pattern 8 | exact (extend catch) |
| `src/services/exception.ts` **(modified)** | service primitive | n/a | existing `src/services/exception.ts` itself | exact (add enum member) |
| `src/modules/session/server/actions.ts` **(modified)** | server action | CRUD | existing `src/modules/session/server/actions.ts` itself | exact (4 call-site rewrites) |
| `package.json` **(modified)** | manifest | n/a | existing `package.json` (script + deps shape) | exact |
| `.gitignore` **(modified)** | config | n/a | existing `.gitignore` | exact |
| `src/modules/database/models/user.ts` **(deleted)** | — | — | — | — |
| `src/modules/database/types/user.ts` **(deleted)** | — | — | — | — |

---

## Pattern Assignments

### `src/modules/database/connect.ts` (lifecycle, lazy init)

**Analog:** No in-repo analog (first DB lifecycle file). Anchors:
- Logger naming convention from `src/modules/session/server/actions.ts:12`
- Exception throw shape from `src/modules/session/server/actions.ts:21`
- `MONGODB_URI` consumer pattern from `src/constants/environments.ts:7`

**Source pattern:** RESEARCH.md § Pattern 1 (`globalThis`-cached connect promise).

**Imports pattern** (verbatim from RESEARCH.md):

```ts
import mongoose, { type Mongoose } from "mongoose";
import { MONGODB_URI } from "@/constants/environments";
import { Exception } from "@/services/exception";
import { Logger } from "@/services/logger";

const logger = new Logger("database/connect");
```

**Core pattern — typed globalThis cache + idempotent connect** (RESEARCH.md § Pattern 1):

```ts
type MongooseCache = { conn: Mongoose | null; promise: Promise<Mongoose> | null };

const globalForMongoose = globalThis as unknown as { __mongoose?: MongooseCache };
const cached: MongooseCache = (globalForMongoose.__mongoose ??= { conn: null, promise: null });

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

**Critical type-safety constraint** — `globalThis as unknown as { __mongoose? }` (NEVER `any`). Mirrors the audit-by-inspection invariant from Phase 1 (D-21).

**Exception throw shape — copied from** `src/modules/session/server/actions.ts:21`:

```ts
// Existing pattern (verbatim):
throw new Exception("WRONG_CREDENTIALS", 401, { message: "auth.wrong_credentials" });
// Phase 2 instance:
throw new Exception("DB_URI_REQUIRED", 500, { message: "db.uri.required" });
```

JSDoc en español (RESEARCH.md § Pattern 1) covers the rationale for `globalThis`, `bufferCommands: false`, `serverSelectionTimeoutMS`, `maxPoolSize`.

---

### `src/modules/database/helpers/define-model.ts` (factory)

**Analog:** No in-repo analog. Pure RESEARCH.md § Pattern 2.

**Imports pattern**:

```ts
import mongoose, { type Model, type Schema } from "mongoose";
import { DBCollection } from "@/modules/database";
```

**Core pattern — idempotent model registration** (RESEARCH.md § Pattern 2):

```ts
/**
 * Registra un modelo Mongoose de forma idempotente.
 *
 * Pitfall 3: en Next dev HMR, importar el archivo del model dos veces
 * dispara `OverwriteModelError`. Este helper devuelve el modelo
 * pre-existente cuando ya está registrado.
 */
export function defineModel<T>(name: DBCollection, schema: Schema<T>): Model<T> {
    return (mongoose.models[name] as Model<T> | undefined) ?? mongoose.model<T>(name, schema);
}
```

**Type-safety constraint:** `name: DBCollection` enforces the closed enum — a typo like `"user"` is a compile error (mirrors how `ExceptionCode` constrains `Exception` ctor at `src/services/exception.ts:43`).

---

### `src/modules/database/plugins/auto-increment.ts` (plugin, event-driven)

**Analog:** No in-repo analog. RESEARCH.md § Pattern 3.

**Imports + counter-schema pattern** (verbatim from RESEARCH.md § Pattern 3):

```ts
import mongoose, { type Schema } from "mongoose";

type CounterDoc = { _id: string; seq: number };

const counterSchema = new mongoose.Schema<CounterDoc>(
    {
        _id: { type: String, required: true },
        seq: { type: Number, default: 0 },
    },
    { _id: false, versionKey: false },
);

const Counter =
    (mongoose.models.counters as mongoose.Model<CounterDoc> | undefined) ??
    mongoose.model<CounterDoc>("counters", counterSchema);
```

**Core pattern — pre("save") hook with atomic findOneAndUpdate** (RESEARCH.md § Pattern 3):

```ts
/**
 * Plugin: agrega un campo `id: number` autoincremental basado en `counters`.
 *
 * Race-conditions: `findOneAndUpdate` con `$inc` es una operación atómica
 * a nivel documento — no requiere transacción incluso en replica set.
 *
 * LIMITACIÓN: `bulkWrite` / `insertMany` saltean los hooks `pre("save")` por
 * default. Si un futuro phase usa bulkWrite, debe asignar `id` manualmente
 * o llamar `Model.create()` por documento.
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

**Type safety** — `(this as unknown as { id: number }).id` cast mirrors the pattern in `src/services/exception.ts:51-69` (`unknown` + narrow), required because Mongoose's `this` inside `pre` doesn't carry the plugin-added field.

---

### `src/modules/database/plugins/soft-delete.ts` (plugin, event-driven) — RECOMMENDED v1

**Analog:** No in-repo analog. RESEARCH.md § Open Questions Q3 + Don't Hand-Roll table.

**Conceptual pattern** (RESEARCH.md § Open Questions Q3):

> The plugin is 15-20 LOC: `pre("find"|"findOne"|"findOneAndUpdate"|"countDocuments")` injecting `this.where({ deletedAt: null })` unless `this.getOptions().includeSoftDeleted` is set.

**Suggested shape** (planner to finalize):

```ts
import type { Schema, Query } from "mongoose";

/**
 * Plugin: filtra `deletedAt: null` por default en todas las queries de lectura.
 *
 * Opt-out: `.find().setOptions({ includeSoftDeleted: true })`.
 *
 * Notar que `deletedAt: Date | null` ya vive en DBCommonMetadata — el plugin
 * solo enforza el filter; el campo lo declara el type.
 */
export function softDelete<T>(schema: Schema<T>): void {
    const hooks = ["find", "findOne", "findOneAndUpdate", "countDocuments"] as const;
    for (const hook of hooks) {
        schema.pre(hook, function (this: Query<unknown, unknown>, next) {
            if (this.getOptions().includeSoftDeleted) return next();
            this.where({ deletedAt: null });
            next();
        });
    }
}
```

Planner discretion to defer; CONTEXT D-33 marks optional, RESEARCH § Open Q3 recommends including.

---

### `src/modules/database/constants/nanoid.ts` (config)

**Analog:** `src/constants/environments.ts` — named const export shape.

**Existing analog excerpt** (`src/constants/environments.ts:1-2`):

```ts
export const NODE_ENV = process.env.NODE_ENV;
export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "_template";
```

**Phase 2 instance** (RESEARCH.md § Pattern 4):

```ts
/**
 * Tamaño del uid público. 12 chars × alfabeto URL-safe (64 chars) ≈ 72 bits de entropía.
 * Probabilidad de colisión: ~1 cada 3e10 IDs (calculator: zelark.github.io/nano-id-cc).
 * Suficiente para v1; subible sin migración (los uids existentes siguen siendo válidos).
 */
export const NANOID_SIZE = 12;
```

JSDoc en español, SCREAMING_SNAKE_CASE for module-level constants (CONVENTIONS.md § Variables).

---

### `src/modules/database/users/model.ts` (model + schema)

**Analog:**
- Existing `src/modules/database/models/user.ts` (current shape — to be replaced):
  ```ts
  // Lines 1-6 — mock array, doomed:
  import { DBUser } from "../types/user";
  export const UserModel: DBUser[] = [
      { id: 1, uid: "1", createdAt: ..., name: "Joe Doe", email: "joe.doe@example.com", password: "12345", ... },
      ...
  ]
  ```
- Real-shape source: RESEARCH.md § Pattern 5

**Imports pattern** (RESEARCH.md § Pattern 5):

```ts
import { Schema } from "mongoose";
import { nanoid } from "nanoid";
import { DBCollection } from "@/modules/database";
import { defineModel } from "@/modules/database/helpers";
import { autoIncrement } from "@/modules/database/plugins/auto-increment";
import { softDelete } from "@/modules/database/plugins/soft-delete";
import { NANOID_SIZE } from "@/modules/database/constants";
import type { DBUser } from "./types";
```

**Core pattern — explicit Schema<T> + toJSON transform + pre("validate") for uid + plugin chain** (RESEARCH.md § Pattern 5, verbatim):

```ts
const userSchema = new Schema<DBUser>(
    {
        uid: { type: String, required: true, unique: true, index: true },
        // `id: number` is added by the autoIncrement plugin — NOT declared here.
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
        password: { type: String, required: true },
        avatar: { type: String, default: null },
        isEnabled: { type: Boolean, default: true },
        deletedAt: { type: Date, default: null },
    },
    {
        timestamps: true,            // createdAt + updatedAt automáticos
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

userSchema.pre("validate", function (next) {
    if (!this.uid) this.uid = nanoid(NANOID_SIZE);
    next();
});

userSchema.plugin(autoIncrement, { collectionName: DBCollection.USERS });
userSchema.plugin(softDelete);

export const UserModel = defineModel<DBUser>(DBCollection.USERS, userSchema);
```

**Plugin order is fixed** — D-32: autoIncrement → softDelete → (timestamps is option, applied by Mongoose itself).

---

### `src/modules/database/users/types.ts` (types)

**Analog:** existing `src/modules/database/types/user.ts` (current DBUser shape):

```ts
// src/modules/database/types/user.ts (current — to be moved + extended):
import { CommonEnable, CommonID, CommonMetadata } from "./common"

export type DBUser = CommonID & CommonMetadata & CommonEnable & {
    /** Nombre del usuario */
    name: string
    /** Email del usuario */
    email: string
    /** Password hasheada */
    password: string
    /** url de la imagen de perfil */
    avatar: string | null
}
```

**Phase 2 target shape** (CONTEXT D-02, D-16):

```ts
import type { DBCommonEnable, DBCommonID, DBCommonMetadata } from "../types/common";

export type DBUser = DBCommonID & DBCommonMetadata & DBCommonEnable & {
    /** Nombre del usuario */
    name: string;
    /** Email del usuario */
    email: string;
    /** Password hasheada (Phase 8 introduce argon2id; v1 plaintext) */
    password: string;
    /** URL de la imagen de perfil */
    avatar: string | null;
};

/** Client-facing User — sin `_id` ni `password`. */
export type User = Omit<DBUser, "_id" | "password">;

/** Variant para populates ligeros (`withUser({ variant: "basic" })`). */
export type BasicUser = Pick<User, "uid" | "id" | "name" | "avatar">;

/** Variant para populates completos (`withUser({ variant: "full" })`). */
export type FullUser = User;
```

JSDoc en español preserved (`CommonMetadata` pattern from `src/modules/database/types/common.ts:1-20`).

---

### `src/modules/database/users/populates/with-user.ts` (helper + type bridge)

**Analog:** No in-repo analog. RESEARCH.md § Pattern 6 + CONTEXT D-16..D-21.

**Imports pattern**:

```ts
import type { PopulateOptions } from "mongoose";
import { DBCollection } from "@/modules/database";
import type { BasicUser, FullUser } from "../types";
```

**Core pattern — XOR variant|select + runtime helper + type helper** (RESEARCH.md § Pattern 6 + CONTEXT D-17..D-21):

```ts
type UserVariant = "basic" | "full";

type WithUserOptions =
    | { path: string; variant: UserVariant; select?: never }
    | { path: string; variant?: never; select: Record<string, 0 | 1> };

const VARIANT_SELECTS: Record<UserVariant, Record<string, 0 | 1>> = {
    basic: { uid: 1, id: 1, name: 1, avatar: 1 },
    full: { password: 0 },
};

/**
 * Helper para `populate` de un campo que referencia User.
 *
 * Convención: cada modelo aporta su `with{Model}` + `With{Model}<Path, T>` type.
 * XOR estricto entre `variant` y `select` — TypeScript enforza.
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
 * Default T = BasicUser; pasarle FullUser cuando se usó variant: "full".
 *
 * Ej:
 *   type PostWithAuthor = DBPost & WithUser<"author">;          // BasicUser default
 *   type PostWithAuthorFull = DBPost & WithUser<"author", FullUser>;
 */
export type WithUser<Path extends string, T = BasicUser> = { [K in Path]: T };
```

**Mandatory constraint:** `model: DBCollection.USERS` uses the enum (not the literal `"users"`) per D-21.

---

### `scripts/seed.ts` (tooling, batch)

**Analog:** `scripts/check-foundations.ts` — established pattern for Bun-runnable scripts.

**Existing analog excerpt** (`scripts/check-foundations.ts:18-31`):

```ts
import { DBCollection } from "@/modules/database";
import { Exception, ExceptionCode } from "@/services/exception";
import { Logger } from "@/services/logger";

const logger = new Logger("scripts/check-foundations");

function assert(condition: unknown, message: string): asserts condition {
    if (!condition) {
        logger.error(`FAIL: ${message}`);
        process.exit(1);
    }
    logger.info(`OK:   ${message}`);
}
```

**Phase 2 instance** (RESEARCH.md § Pattern 9 — recommended idempotent shape):

```ts
import mongoose from "mongoose";
import { connect } from "@/modules/database/connect";
import { db } from "@/modules/database";
import { Logger } from "@/services/logger";

const logger = new Logger("scripts/seed");

/**
 * Seed idempotente para los 2 mock users del template.
 *
 * - Idempotencia: `exists({ email })` antes de `create()` — no duplica.
 * - Passwords PLAIN TEXT ("12345") porque Phase 8 introduce argon2id.
 *   No tocar este seed cuando Phase 8 aterrice — Phase 8 reescribe los
 *   passwords con un sub-script de re-hash.
 * - `bulkWrite` saltea hooks (`pre("save")` no corre) → uid/id no se generan.
 *   Por eso usamos `Model.create()` por user.
 *
 * Usage: bun run seed
 */
async function main() {
    await connect();
    await db.Users.syncIndexes(); // Pitfall B — garantiza email unique antes de inserts.

    const users = [
        { email: "joe.doe@example.com", name: "Joe Doe", password: "12345" },
        { email: "jane.doe@example.com", name: "Jane Doe", password: "12345" },
    ];

    let inserted = 0;
    for (const user of users) {
        const exists = await db.Users.exists({ email: user.email });
        if (exists) continue;
        await db.Users.create(user);
        inserted += 1;
    }
    logger.info(`seed complete: ${inserted} inserted, ${users.length - inserted} already existed`);
}

main()
    .then(() => mongoose.disconnect())
    .then(() => process.exit(0))
    .catch((error) => {
        logger.error("seed failed", error);
        return mongoose.disconnect().finally(() => process.exit(1));
    });
```

Note: `scripts/` is in `eslint.config.mjs:85` globalIgnores — boundaries lint doesn't apply, so the cross-module mongoose import is fine here.

---

### `docker-compose.yml` (infra config)

**Analog:** No in-repo analog. RESEARCH.md § Pattern 10 (verbatim, verified against anthonysimmon.com).

**Source pattern**:

```yaml
services:
  mongo:
    image: mongo:7
    container_name: template-mongo
    command: ["--replSet", "rs0", "--bind_ip_all", "--port", "27017"]
    ports:
      - "27017:27017"
    extra_hosts:
      - "host.docker.internal:host-gateway"
    healthcheck:
      test: |
        echo "try { rs.status() } catch (err) { rs.initiate({_id:'rs0',members:[{_id:0,host:'host.docker.internal:27017'}]}) }" | mongosh --port 27017 --quiet
      interval: 5s
      timeout: 30s
      start_period: 0s
      start_interval: 1s
      retries: 30
    volumes:
      - ./.docker/mongo/data:/data/db
      - ./.docker/mongo/config:/data/configdb
```

**Critical:** `extra_hosts: host.docker.internal:host-gateway` is required for the replica-set member to resolve from inside the container AND from the host.

---

### `.env.example` (modified)

**Analog:** existing `.env.example` (single line today):

```
NEXT_PUBLIC_APP_NAME="wolfden"
```

**Phase 2 addition** (CONTEXT D-35):

```
NEXT_PUBLIC_APP_NAME="wolfden"
MONGODB_URI="mongodb://localhost:27017/template-next-wolfden?replicaSet=rs0"
```

---

### `src/modules/database/index.ts` (modified — registry)

**Analog:** existing `src/modules/database/index.ts` itself (the contract `db.Users` STAYS — only the underlying type swaps from array to Mongoose `Model<DBUser>`).

**Current** (lines 1-9):

```ts
import { UserModel } from "./models/user";

export enum DBCollection {
    USERS = "users",
}

export const db = {
    Users: UserModel,
};
```

**Phase 2 target** (CONTEXT § Code files):

```ts
import { UserModel } from "./users/model";

export enum DBCollection {
    USERS = "users",
}

export const db = {
    Users: UserModel, // Now Model<DBUser>, was DBUser[]
};
```

**Invariant:** the public surface (`db.Users`, `DBCollection`) is unchanged — only consumers' call sites change (Array methods → Mongoose async). The `import { UserModel }` source path moves from `./models/user` to `./users/model`.

---

### `src/modules/database/types/common.ts` (modified — split)

**Analog:** existing `src/modules/database/types/common.ts` itself.

**Current** (verbatim, lines 1-20):

```ts
export type CommonID = {
    /** ID autoincremental autogenerado por la base de datos  */
    id: number
    /** UID autogenerado por la base de datos */
    uid: string;
}

export type CommonMetadata = {
    /** Fecha de creación */
    createdAt: Date;
    /** Fecha de última actualización */
    updatedAt: Date | null;
    /** Fecha de eliminación */
    deletedAt: Date | null;
}

export type CommonEnable = {
    /** Estado de habilitación */
    isEnabled: boolean;
}
```

**Phase 2 target** (CONTEXT D-02 + RESEARCH § Pitfall A — `updatedAt` MUST be `Date` not `Date | null` because `timestamps: true` always sets it):

```ts
import type { Types } from "mongoose";

/** Server-side ID shape (incluye `_id`). NUNCA sale al cliente. */
export type DBCommonID = {
    /** Mongoose ObjectId — uso interno (joins, performance). */
    _id: Types.ObjectId;
    /** UID público URL-safe generado por `nanoid()`. */
    uid: string;
    /** ID autoincremental admin-friendly (plugin `auto-increment`). */
    id: number;
};

/** Client-facing ID shape — sin `_id`. */
export type CommonID = Pick<DBCommonID, "uid" | "id">;

export type DBCommonMetadata = {
    /** Fecha de creación (Mongoose `timestamps: true` — siempre no-null). */
    createdAt: Date;
    /** Fecha de última actualización (Mongoose `timestamps: true` — siempre no-null). */
    updatedAt: Date;
    /** Fecha de eliminación (soft-delete sentinel — null = activo). */
    deletedAt: Date | null;
};

export type DBCommonEnable = {
    /** Estado de habilitación. */
    isEnabled: boolean;
};
```

**Critical type change:** `updatedAt: Date | null` → `updatedAt: Date` (RESEARCH § Pitfall A — Mongoose `timestamps: true` always sets, never null). Audit-by-inspection invariant.

---

### `src/services/serialize.ts` (modified — ObjectId duck-typing + WeakSet)

**Analog:** existing `src/services/serialize.ts` itself.

**Current core pattern** (verbatim, lines 1-49):

```ts
/**
 * Detecta objetos que no son plain objects y deben convertirse a primitivos.
 * Ej: ObjectId, Date, Buffer, Decimal128, etc.
 */
function isPlainObject(value: object): boolean {
    const proto = Object.getPrototypeOf(value);
    return proto === Object.prototype || proto === null;
}

type SerializedOptions = {
    omitedKeys?: string[];
};

export type Serialized<T> = T extends null ? null : T extends undefined ? undefined : T extends Array<infer U> ? Serialized<U>[] : T extends object ? Omit<T, "_id" | "__v"> : T;

export const serialize = <T extends object>(data: T, options: SerializedOptions = {}): Serialized<T> => {
    const { omitedKeys = ["_id", "__v", "password"] } = options;
    // ... base cases (null/undefined/primitives/Date) ...

    if (Array.isArray(data)) {
        return data.map((item) => serialize(item, options)) as Serialized<T>;
    }

    if (!isPlainObject(data) && "toString" in data && typeof data.toString === "function") {
        return data.toString() as unknown as Serialized<T>;
    }
    // ... recursive walk ...
};
```

**Phase 2 extension** (RESEARCH.md § Pattern 7) — three additions:

1. **`looksLikeObjectId` duck-type** (NO `import { Types } from "mongoose"` — eslint-plugin-boundaries blocks `services → modules` per `eslint.config.mjs:50`):

```ts
/**
 * Duck-type para ObjectId u otros tipos BSON con representación string.
 * NO importamos `mongoose.Types.ObjectId` porque `services/` es transversal
 * y `eslint-plugin-boundaries` bloquea `services → modules`.
 *
 * Heurística: ObjectId expone `toHexString()` (BSON canonical) y/o
 * `_bsontype === "ObjectId"`. El primero es más resistente a renames del driver.
 */
function looksLikeObjectId(value: object): boolean {
    return (
        typeof (value as { toHexString?: unknown }).toHexString === "function" ||
        (value as { _bsontype?: unknown })._bsontype === "ObjectId"
    );
}
```

2. **Insert ObjectId check BEFORE the existing generic `toString()` fallback** — the existing `if (!isPlainObject(data) && "toString" in data ...)` would catch ObjectId too, but adding the explicit duck-type before makes intent clear and survives future BSON refactors.

```ts
if (looksLikeObjectId(data)) {
    return (data as { toString(): string }).toString() as unknown as Serialized<T>;
}
```

3. **WeakSet cycle-guard via internal `_visited` option**:

```ts
type SerializedOptions = {
    omitedKeys?: string[];
    _visited?: WeakSet<object>;  // internal — underscore-prefixed
};

export const serialize = <T extends object>(data: T, options: SerializedOptions = {}): Serialized<T> => {
    const { omitedKeys = ["_id", "__v", "password"], _visited = new WeakSet<object>() } = options;
    // ... existing base cases ...

    // Cycle-guard: si ya visitamos este objeto, devolvemos null para romper el ciclo.
    if (_visited.has(data)) {
        return null as unknown as Serialized<T>;
    }
    _visited.add(data);

    // Propagate _visited through recursion
    if (Array.isArray(data)) {
        return data.map((item) =>
            typeof item === "object" && item !== null ? serialize(item, { ...options, _visited }) : item,
        ) as Serialized<T>;
    }
    // ... rest, passing `{ ...options, _visited }` instead of `options` ...
};
```

**Backward-compat guarantee:** existing call sites (`safe.ts:43`) pass no options — `_visited` defaults to a fresh WeakSet each top-level call.

---

### `src/services/safe.ts` (modified — error masking)

**Analog:** existing `src/services/safe.ts` itself.

**Current core pattern** (verbatim, lines 38-53):

```ts
export function safe<T extends SafeFn<T>>(fn: T) {
    return async (...args: Parameters<T>): Promise<SafeResult<AwaitedResult<ReturnType<T>>>> => {
        try {
            const result = await fn(...args);
            return [null, serialize(result as object) as Serialized<AwaitedResult<ReturnType<T>>>];
        } catch (error) {
            // Re-throw Next.js navigation y dynamic-render signals.
            unstable_rethrow(error);

            const exception = Exception.from(error);
            return [exception.toJSON(), null as unknown as Serialized<AwaitedResult<ReturnType<T>>>];
        }
    };
}
```

**Phase 2 extension** (RESEARCH.md § Pattern 8 + CONTEXT D-38..D-42):

1. **Add imports** (Logger + ExceptionCode):

```ts
import { Exception, ExceptionCode, ExceptionPrimitive } from "./exception";
import { Logger } from "./logger";

const logger = new Logger("services/safe");
```

2. **Add `SENSITIVE_PREFIXES` + `SENSITIVE_CODES` + `isSensitive` helper** (CONTEXT D-38, verbatim):

```ts
const SENSITIVE_PREFIXES = ["DB_", "INFRA_", "STRIPE_", "S3_", "EMAIL_DRIVER_", "UPLOAD_DRIVER_"] as const;
const SENSITIVE_CODES = new Set<ExceptionCode>([
    // Edge cases que escapan a status/prefix. Vacío en v1; sumar a futuro si aparecen.
]);

function isSensitive(exception: Exception): boolean {
    if (exception.status >= 500) return true;
    if (SENSITIVE_CODES.has(exception.code as ExceptionCode)) return true;
    return SENSITIVE_PREFIXES.some((prefix) => String(exception.code).startsWith(prefix));
}
```

3. **Modify the catch block** — insert masking AFTER `unstable_rethrow` and AFTER `Exception.from()` (ORDER IS CRITICAL per RESEARCH § Pitfall G):

```ts
} catch (error) {
    // 1. Propaga signals de Next (redirect/notFound/forbidden/unauthorized/bailout).
    unstable_rethrow(error);

    // 2. Normaliza a Exception.
    const exception = Exception.from(error);

    // 3. Política de masking (D-38..D-42):
    //    errores sensibles → cliente recibe INTERNAL_SERVER_ERROR genérico.
    //    El original queda en Logger para debugging.
    if (isSensitive(exception)) {
        logger.error("masked internal error", {
            code: exception.code,
            status: exception.status,
            details: exception.details,
        });
        return [
            new Exception("INTERNAL_SERVER_ERROR", 500, { message: "errors.internal" }).toJSON(),
            null as unknown as Serialized<AwaitedResult<ReturnType<T>>>,
        ];
    }

    // 4. Errores de cliente (4xx no-sensible) pasan transparentes.
    return [exception.toJSON(), null as unknown as Serialized<AwaitedResult<ReturnType<T>>>];
}
```

**RESEARCH § A4** — the masked Exception carries `{ message: "errors.internal" }` so Phase 3 (i18n) has a key to translate. CONTEXT D-42 doesn't explicitly say this; planner decision.

---

### `src/services/exception.ts` (modified — add DB_URI_REQUIRED)

**Analog:** existing `src/services/exception.ts` itself.

**Current enum** (verbatim, lines 1-24):

```ts
export enum ExceptionCode {
    INTERNAL_SERVER_ERROR = "INTERNAL_SERVER_ERROR",
    INVALID_REQUEST_BODY = "INVALID_REQUEST_BODY",
    UNAUTHORIZED = "UNAUTHORIZED",
    FORBIDDEN = "FORBIDDEN",
    NOT_FOUND = "NOT_FOUND",
    BAD_REQUEST = "BAD_REQUEST",

    USER_NOT_FOUND = "USER_NOT_FOUND",
    USER_INACTIVE = "USER_INACTIVE",
    USER_EXISTS = "USER_EXISTS",
    WRONG_CREDENTIALS = "WRONG_CREDENTIALS",

    // FOUND-02 (D-04) — códigos requeridos por phases siguientes (auth, rate limiting, email).
    INVALID_CREDENTIALS = "INVALID_CREDENTIALS",
    ...
    EMAIL_TAKEN = "EMAIL_TAKEN",
}
```

**Phase 2 addition** (CONTEXT D-25 — add ONE member):

```ts
// After EMAIL_TAKEN, add:

// Phase 2 (D-25) — disparado por connect.ts cuando MONGODB_URI falta.
// Será enmascarado por safe.ts (prefijo DB_ → SENSITIVE_PREFIXES).
DB_URI_REQUIRED = "DB_URI_REQUIRED",
```

**Convention pattern** — matches the FOUND-02 comment block at `src/services/exception.ts:14`. New phase-tagged comment for traceability.

---

### `src/modules/session/server/actions.ts` (modified — 4 call-site rewrites)

**Analog:** existing `src/modules/session/server/actions.ts` itself.

**Site 1 — line 20 (`signIn`):**

```ts
// CURRENT (sync Array.find on mock):
const user = db.Users.find((user) => user.email === email);
if (!user) throw new Exception("WRONG_CREDENTIALS", 401, { message: "auth.wrong_credentials" });
if (user.password !== password) throw new Exception("WRONG_CREDENTIALS", 401, { message: "auth.wrong_credentials" });

// TARGET (Mongoose async + .lean<DBUser>()):
const user = await db.Users.findOne({ email }).lean<DBUser>();
if (!user) throw new Exception("WRONG_CREDENTIALS", 401, { message: "auth.wrong_credentials" });
if (user.password !== password) throw new Exception("WRONG_CREDENTIALS", 401, { message: "auth.wrong_credentials" });
```

**Site 2 — line 40 (`signUp` existence check):**

```ts
// CURRENT:
const userExists = db.Users.some((user) => user.email === email);
if (userExists) throw new Exception("USER_EXISTS", 409, { message: "auth.user_exists" });

// TARGET:
const userExists = Boolean(await db.Users.exists({ email }));
if (userExists) throw new Exception("USER_EXISTS", 409, { message: "auth.user_exists" });
```

**Sites 3 & 4 — lines 43-55 (`signUp` user creation):**

```ts
// CURRENT — manual id/uid + push:
const user: DBUser = {
    id: db.Users.length + 1,
    uid: (db.Users.length + 1).toString(),
    createdAt: new Date(),
    updatedAt: new Date(),
    name: data.name,
    email: data.email,
    password: data.password,
    isEnabled: true,
    deletedAt: null,
    avatar: null,
};
db.Users.push(user);

// TARGET — let plugins + nanoid + timestamps do their job:
const user = await db.Users.create({
    name: data.name,
    email: data.email,
    password: data.password,
});
// uid, id, createdAt, updatedAt, isEnabled (default), deletedAt (default), avatar (default) are auto.
```

**Import adjustment** — `DBUser` import path changes:

```ts
// CURRENT (line 4):
import { DBUser } from "@/modules/database/types/user";

// TARGET (the type moves):
import type { DBUser } from "@/modules/database/users/types";
// OR drop the import entirely if not referenced after the rewrite — `create()` returns a typed doc.
```

**Anti-pattern check** (RESEARCH § Anti-Patterns): every read MUST use `.lean<DBUser>()` to return a POJO and avoid Document overhead.

---

### `package.json` (modified)

**Analog:** existing `package.json` (lines 5-11 scripts, 12-18 deps).

**Phase 2 changes** (CONTEXT § Code files):

```jsonc
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint",
    "check:foundations": "bun run scripts/check-foundations.ts",
    "seed": "bun run scripts/seed.ts"  // NEW
  },
  "dependencies": {
    "mongoose": "^8.23.1",  // NEW
    "nanoid": "^5",         // NEW
    "next": "16.2.6",
    "react": "19.2.4",
    "react-dom": "19.2.4",
    "zod": "^4.4.3",
    "zustand": "^5.0.13"
  }
}
```

Versions verified in RESEARCH § Standard Stack: `mongoose@^8.23.1` resolves to `8.24.0`, NOT v9. `nanoid@^5` resolves to `5.1.11`.

---

### `.gitignore` (modified)

**Analog:** existing `.gitignore`.

**Phase 2 addition** (CONTEXT D-37):

Append after `.vercel`:

```
# docker compose mongo volume
.docker/
```

---

## Shared Patterns

### Pattern S1 — Server Action Skeleton (`safe + Exception + Logger + validate + authorization`)

**Source:** `src/modules/session/server/actions.ts:14-31` (the canonical example).
**Apply to:** `session/server/actions.ts` after migration (the skeleton stays — only the `db.Users.X` call sites swap to Mongoose async).

**Existing analog excerpt** (verbatim, `src/modules/session/server/actions.ts:14-31`):

```ts
export const signIn = safe(async (body: SignInBody): Promise<Auth> => {
    try {
        const [error, data] = await validate(SignInBody, body);
        if (error) throw error;
        const { email, password } = data;

        // ... business logic ...

        return { user, token, expiresAt: new Date(Date.now() + SESSION_EXPIRES_IN) };
    } catch (error) {
        if (Exception.isException(error)) throw error;
        logger.error("unexpected error in sign in", error);
        throw new Exception();
    }
});
```

**Phase 2 invariant:** EVERY rewritten action keeps this exact catch shape. Only the body inside `try` mutates.

---

### Pattern S2 — Connect-Before-DB-Touch

**Source:** RESEARCH.md § Architecture Patterns ("`connect()` is the FIRST line in every action that touches the DB").
**Apply to:** ALL server actions/queries in `src/modules/session/server/actions.ts` after Phase 2 migration. Future Phases inherit.

**Pattern shape** (apply inside the `try` block, AFTER auth gate, BEFORE validate or directly before DB calls):

```ts
export const signIn = safe(async (body: SignInBody): Promise<Auth> => {
    try {
        await connect(); // <-- ADD as first line that precedes any db.X call

        const [error, data] = await validate(SignInBody, body);
        if (error) throw error;
        // ... db.Users.findOne(...).lean() ...
```

**Critical:** the cached promise makes this effectively free after the first call (RESEARCH § Pitfall C — DO NOT move `connect()` to module top-level await).

---

### Pattern S3 — Logger naming `"module/file"`

**Source:** `src/modules/session/server/actions.ts:12`, `src/modules/session/server/queries.ts:7`, `src/services/validate.ts:6`.

**Existing analog excerpts** (verbatim):

```ts
const logger = new Logger("session/actions");      // src/modules/session/server/actions.ts:12
const logger = new Logger("session/query");        // src/modules/session/server/queries.ts:7
const logger = new Logger("server/services/validate"); // src/services/validate.ts:6
const logger = new Logger("scripts/check-foundations"); // scripts/check-foundations.ts:23
```

**Phase 2 instances:**

| New file | Logger tag |
|----------|------------|
| `src/modules/database/connect.ts` | `"database/connect"` |
| `src/modules/database/plugins/auto-increment.ts` | `"database/plugins/auto-increment"` (if needed) |
| `src/services/safe.ts` (added) | `"services/safe"` |
| `scripts/seed.ts` | `"scripts/seed"` |
| `src/modules/database/users/model.ts` | (none required — no log call sites) |

---

### Pattern S4 — Exception throw with i18n-key in `details.message`

**Source:** `src/modules/session/server/actions.ts:21, 22, 41`.

**Existing analog excerpts** (verbatim):

```ts
throw new Exception("WRONG_CREDENTIALS", 401, { message: "auth.wrong_credentials" }); // line 21
throw new Exception("USER_EXISTS", 409, { message: "auth.user_exists" });              // line 41
```

**Phase 2 instances:**

| Throw site | Exception |
|-----------|-----------|
| `connect.ts` — missing URI | `new Exception("DB_URI_REQUIRED", 500, { message: "db.uri.required" })` |
| `safe.ts` — masking default | `new Exception("INTERNAL_SERVER_ERROR", 500, { message: "errors.internal" })` |
| `session/actions.ts` — unchanged | (existing throws stay as-is) |

---

### Pattern S5 — JSDoc en español on primitives

**Source:** `src/services/safe.ts:11-37` (15-line block), `src/services/serialize.ts:1-4`, `src/modules/database/types/common.ts:1-20`.

**Existing analog excerpt** (`src/services/safe.ts:11-37`):

```ts
/**
 * Wrapper para ejecutar funciones de forma segura.
 * Captura errores y los convierte en Exception, serializa la respuesta.
 * Útil para Server Actions y Queries.
 *
 * Nota: los redirects (`redirect()`), `notFound()`, `forbidden()` y `unauthorized()` de Next.js
 * se propagan automáticamente — `unstable_rethrow` los re-lanza si detecta un signal de navegación
 * o de dynamic-render bailout, y devuelve `void` en cualquier otro caso.
 * ...
 */
```

**Apply to:** `connect.ts`, `define-model.ts`, `auto-increment.ts`, `soft-delete.ts`, `with-user.ts`, `constants/nanoid.ts`, `scripts/seed.ts`. RESEARCH.md § Pattern excerpts already include the suggested JSDoc.

---

### Pattern S6 — `kebab-case` files / `camelCase` identifiers / `PascalCase` types

**Source:** CONVENTIONS.md § Naming Patterns + existing repo files.

**Phase 2 files** (all kebab-case):

| File | Identifier exported |
|------|---------------------|
| `connect.ts` | `connect` (camelCase fn) |
| `define-model.ts` | `defineModel` (camelCase fn) |
| `auto-increment.ts` | `autoIncrement` (camelCase fn) |
| `soft-delete.ts` | `softDelete` (camelCase fn) |
| `with-user.ts` | `withUser` (camelCase fn) + `WithUser` (PascalCase type) |
| `nanoid.ts` | `NANOID_SIZE` (SCREAMING_SNAKE_CASE const) |
| `users/model.ts` | `UserModel` (PascalCase — Mongoose `Model<T>` instance, follows DB convention from STRUCTURE.md § Exports) |
| `users/types.ts` | `DBUser`, `User`, `BasicUser`, `FullUser` (PascalCase types) |
| `types/common.ts` | `DBCommonID`, `CommonID`, `DBCommonMetadata`, `DBCommonEnable` (PascalCase types) |

---

### Pattern S7 — Path alias `@/*`

**Source:** CONVENTIONS.md § Import Organization + `tsconfig.json` (the ONLY alias).

**Existing analog excerpt** (`src/modules/session/server/actions.ts:1-10`):

```ts
"use server";
import { SESSION_EXPIRES_IN } from "@/constants";
import { db } from "@/modules/database";
import { DBUser } from "@/modules/database/types/user";
import { Exception } from "@/services/exception";
import { Logger } from "@/services/logger";
import { safe } from "@/services/safe";
import { validate } from "@/services/validate";
import { Auth } from "../types/auth";
import { ForgotPasswordBody, ResetPasswordBody, SignInBody, SignUpBody } from "./validator";
```

**Rule:** cross-folder imports use `@/...`; same-module siblings (`./validator`, `../types`) use relative paths.

---

### Pattern S8 — eslint-plugin-boundaries enforcement

**Source:** `eslint.config.mjs:15-58`.

**Critical for Phase 2:** `services` is bucket `services` (`eslint.config.mjs:29`), allowed to import only `services | constants | types` (line 50). This means:

- `src/services/serialize.ts` MUST use ObjectId duck-typing, NOT `import { Types } from "mongoose"`. (RESEARCH § Pattern 7 enforces this.)
- `src/services/safe.ts` MUST NOT import any module — only `services` + `constants` + `types` are allowed.

**Allowed cross-imports in Phase 2:**

- `session/server/actions.ts` (infra) → `database` (infra) → ✓ (line 48: `infra → infra/services/constants/types`).
- `database/connect.ts` (infra) → `services/exception`, `services/logger`, `constants/environments` → ✓.
- `database/users/populates/with-user.ts` (infra) → `database` (infra) → ✓.
- `scripts/seed.ts` → anything → ✓ (lines 78-86: `scripts/**` is in globalIgnores, boundaries don't apply).

---

## No Analog Found

Files with no in-repo analog (planner uses RESEARCH.md verbatim):

| File | Role | Data Flow | Source |
|------|------|-----------|--------|
| `src/modules/database/connect.ts` | lifecycle | request-response | RESEARCH.md § Pattern 1 |
| `src/modules/database/helpers/define-model.ts` | factory | n/a | RESEARCH.md § Pattern 2 |
| `src/modules/database/plugins/auto-increment.ts` | plugin | event-driven | RESEARCH.md § Pattern 3 |
| `src/modules/database/plugins/soft-delete.ts` | plugin | event-driven | RESEARCH.md § Open Q3 (skeleton in this doc) |
| `src/modules/database/users/model.ts` | model | CRUD | RESEARCH.md § Pattern 5 |
| `src/modules/database/users/populates/with-user.ts` | helper | transform | RESEARCH.md § Pattern 6 + CONTEXT D-16..D-21 |
| `docker-compose.yml` | infra | n/a | RESEARCH.md § Pattern 10 |

All seven have verbatim code excerpts in RESEARCH.md verified against external sources (Mongoose 8 docs, anthonysimmon.com, MongoDB docs, bson spec). Planner should copy those excerpts directly, adjusting only the Logger tag / JSDoc tone per S5.

---

## Metadata

**Analog search scope:**
- `src/modules/database/` (all current files)
- `src/modules/session/server/`, `src/modules/session/types/`
- `src/services/` (all 5 primitives)
- `src/constants/`
- `scripts/`
- `src/types/`, repo-root `.env.example`, `.gitignore`, `package.json`, `eslint.config.mjs`

**Files scanned:** 18 in-repo + 2 RESEARCH/CONTEXT (full)

**Verification anchors used:**
- RESEARCH.md § Pattern 1-10 (Mongoose 8.24.0 verified against npm registry; nanoid 5.1.11 verified)
- CONVENTIONS.md (Phase 1 finalized — kebab-case files, camelCase ids, PascalCase types)
- STRUCTURE.md (`DB`-prefixed types, `XModel` export convention)
- AGENTS.md (`safe + Exception + Logger + validate` invariant)
- `eslint.config.mjs:15-58` (boundary rules — forces duck-typing in `serialize.ts`)

**Pattern extraction date:** 2026-05-22
