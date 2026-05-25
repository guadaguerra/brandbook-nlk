---
phase: 02-database-mongoose
verified: 2026-05-23T02:43:31Z
status: passed
score: 10/10 must-haves verified
overrides_applied: 0
re_verification:
  previous_status: null
  previous_score: null
  gaps_closed: []
  gaps_remaining: []
  regressions: []
---

# Phase 2: Database (Mongoose) Verification Report

**Phase Goal:** El `db` registry queda enchufado a Mongoose+MongoDB real sin que ningún consumidor (server actions/queries) cambie su forma de uso; los riesgos clásicos de Mongoose en serverless (connection storms, OverwriteModelError) están mitigados. Sienta la convención reproducible para todos los modelos futuros del template (triple ID, populates pattern, folder structure, error masking).

**Verified:** 2026-05-23T02:43:31Z
**Status:** passed
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

| # | Truth (from ROADMAP.md + plan must_haves) | Status | Evidence |
|---|-------------------------------------------|--------|----------|
| 1 | `bun dev` con HMR puede recargar cualquier archivo del módulo `database/` un número arbitrario de veces sin tirar `OverwriteModelError`. | VERIFIED | `src/modules/database/helpers/define-model.ts:18-20` — `(mongoose.models[name] as Model<T> \| undefined) ?? mongoose.model<T>(name, schema)`. The model file uses `defineModel(DBCollection.USERS, userSchema)` (`src/modules/database/users/model.ts:73`). The `Counter` model in `auto-increment.ts:31-33` mirrors the same idempotent pattern (`mongoose.models.counters ?? mongoose.model(...)`). Type checking + build pass. |
| 2 | Un test de carga contra `db.Users.findOne(...)` no abre múltiples conexiones por proceso warm (single mongoose connection cached). | VERIFIED | `src/modules/database/connect.ts:22-23,42-43` — `globalThis as unknown as { __mongoose?: MongooseCache }` cache. The cached `conn`/`promise` pair survives across module re-imports (HMR + serverless warm). `connect()` short-circuits with `if (cached.conn) return cached.conn;` (line 43). Uses `bufferCommands: false`, `serverSelectionTimeoutMS: 5_000`, `maxPoolSize: 10` (lines 52-54). |
| 3 | Una `User` devuelta por server action al cliente no contiene `_id` raw, no contiene `password` ni `__v`, y los campos `Date` están en formato ISO. | VERIFIED | Defense-in-depth two-layer strip: (a) schema `toJSON.transform` deletes `_id`, `__v`, `password` (`src/modules/database/users/model.ts:45-52`); (b) `serialize.ts:47` default `omitedKeys = ["_id", "__v", "password"]` and `serialize.ts:55` converts `Date → ISO string`. `safe.ts:79` invokes `serialize(result)` on every successful return. Smoke check assertion `Phase 2 (DB-03) — serialize() detecta ObjectId via toHexString() y devuelve el string` passes. |
| 4 | `serialize()` aplicado a un objeto con referencia cíclica termina sin stack overflow (cycle-guard con WeakSet). | VERIFIED | `src/services/serialize.ts:41,47,64-67` — `_visited?: WeakSet<object>` plumbed through recursion, `if (_visited.has(data)) return null` breaks the cycle. Smoke check assertion `Phase 2 (DB-03) — serialize() tolera referencias cíclicas (WeakSet)` passes (script exits 0). |
| 5 | Agregar una colección nueva solo requiere: (a) `DBCollection` entry, (b) `defineModel`, (c) registrar en `db`. Cero cambios en consumidores. | VERIFIED | Convention is documented and exercised by Users: `collection.ts:14-16` (single enum entry), `users/model.ts:73` (`defineModel<DBUser>(DBCollection.USERS, userSchema)`), `index.ts:20-22` (registry `db = { Users: UserModel }`). The user-facing import surface `import { db } from "@/modules/database"` is preserved — consumers (`session/actions.ts`) only need the awaited model. `JSDoc` at `collection.ts:11-12` explicitly documents the extension point. |
| 6 | Triple ID shape (`_id` + `uid` + `id`) funciona: schema autoIncrement plugin asigna `id`, pre-validate hook asigna `uid`, `_id` stripped por toJSON. | VERIFIED | `users/model.ts:30-54` declares `uid` (String, required, unique, index) and omits `id` (added by plugin); `model.ts:65-68` `pre("validate")` hook calls `nanoid(NANOID_SIZE)` to populate `uid` when absent; `plugins/auto-increment.ts:64,66-80` adds `id: Number` via `schema.add` and `pre("save")` runs `Counter.findOneAndUpdate({ _id: collectionName }, { $inc: { seq: 1 } }, { upsert, new })` for atomic increment. `_id` stripped at toJSON transform (`model.ts:47`). |
| 7 | `withUser` populate helper compila con XOR `variant \| select` (TypeScript discriminated union). | VERIFIED | `users/populates/with-user.ts:15-17` defines `WithUserOptions` as discriminated union `{ variant; select?: never } \| { variant?: never; select }`. The helper returns `PopulateOptions` with the correct `select` derived from variant (`VARIANT_SELECTS.basic` / `VARIANT_SELECTS.full`) or passes user-provided `select`. `model: DBCollection.USERS` (enum, not literal). `npx tsc --noEmit` exits 0 — the XOR enforces correctly. |
| 8 | Error masking en `safe.ts` enmascara correctamente: `status >= 500` → INTERNAL_SERVER_ERROR; `code.startsWith("DB_")` → INTERNAL_SERVER_ERROR; `INVALID_CREDENTIALS/400` passthrough. | VERIFIED | `src/services/safe.ts:24` defines `SENSITIVE_PREFIXES = ["DB_", "INFRA_", "STRIPE_", "S3_", "EMAIL_DRIVER_", "UPLOAD_DRIVER_"]`. `isSensitive()` at line 30-34 returns true on `status >= 500` OR `SENSITIVE_CODES` membership OR prefix match. Masked envelope at line 90-100 logs the original via `logger.error("masked internal error", {...})` and returns `INTERNAL_SERVER_ERROR/500/errors.internal`. Smoke check asserts both branches pass — `DB_URI_REQUIRED` masked, `INVALID_CREDENTIALS` + `USER_NOT_FOUND` passthrough. |
| 9 | `docker-compose.yml` con `mongo:7 --replSet rs0` y healthcheck idempotente. | VERIFIED | `docker-compose.yml:3-17` — image `mongo:7`, command `["--replSet", "rs0", "--bind_ip_all", "--port", "27017"]`, healthcheck uses `try { rs.status() } catch { rs.initiate({...}) }` idempotent JS via `mongosh`. Bind mounts to `./.docker/mongo/{data,config}` (volumes lines 18-20). `extra_hosts` exposes `host.docker.internal` for the replica member address. |
| 10 | Migration: `session/actions.ts` reescrito para usar Mongoose API (await connect + findOne + exists + create); mock array methods (`some`/`push`/`findIndex`) eliminados; `@ts-expect-error` comments eliminados. | VERIFIED | `session/actions.ts:17` calls `await connect()`. `actions.ts:23` uses `await db.Users.findOne({ email }).lean<DBUser>()`. `actions.ts:44` uses `await db.Users.exists({ email })`. `actions.ts:47` uses `await db.Users.create({...})`. `grep -rn "db\.Users\.some\|db\.Users\.push\|db\.Users\.findIndex\|db\.Users\.filter"` returns 0 results. `grep -rn "@ts-expect-error" src/modules/session/` returns 0 results. |

**Score:** 10/10 truths verified

---

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/modules/database/connect.ts` | globalThis cache + connect() exported | VERIFIED | 60 lines; cache pattern + JSDoc; throws `Exception("DB_URI_REQUIRED", 500)` when env missing. |
| `src/modules/database/helpers/define-model.ts` | idempotent `defineModel` accepting `DBCollection` enum | VERIFIED | 20 lines; correct `mongoose.models[name] ?? mongoose.model<T>(name, schema)` pattern; types resolve. |
| `src/modules/database/collection.ts` | `DBCollection` enum leaf file (no cyclic deps) | VERIFIED | 16 lines; single enum entry `USERS = "users"`; ESM-safe; re-exported from `index.ts:13`. |
| `src/modules/database/index.ts` | `db` registry exposing Mongoose Model | VERIFIED | 23 lines; `db.Users = UserModel`; JSDoc documents extension point. |
| `src/modules/database/users/model.ts` | Mongoose schema + defineModel + plugins | VERIFIED | 74 lines; `uid`/`email`/`password`/`avatar`/`isEnabled`/`deletedAt` declared; `pre("validate")` assigns `uid`; plugins `autoIncrement` + `softDelete` registered; `toJSON.transform` strips sensitive fields. |
| `src/modules/database/users/types.ts` | DBUser + User + BasicUser/FullUser variants | VERIFIED | 28 lines; `DBUser = DBCommonID & DBCommonMetadata & DBCommonEnable & {...}`; `User = Omit<DBUser, "_id" \| "password">`; `BasicUser` matches `VARIANT_SELECTS.basic`. |
| `src/modules/database/users/populates/with-user.ts` | populate helper with XOR variant/select | VERIFIED | 70 lines; discriminated union enforced; `model: DBCollection.USERS`. |
| `src/modules/database/plugins/auto-increment.ts` | id autoincrement via atomic findOneAndUpdate | VERIFIED | 82 lines; `Counter.findOneAndUpdate({_id, $inc}, {upsert, new})`; documented limitations (bulkWrite skip + write-hotspot at scale). |
| `src/modules/database/plugins/soft-delete.ts` | filter `deletedAt: null` on all read hooks | VERIFIED | 40 lines; hooks `find/findOne/findOneAndUpdate/countDocuments`; opt-out via `setOptions({ includeSoftDeleted: true })`. |
| `src/modules/database/types/common.ts` | DBCommonID + CommonID + DBCommonMetadata + DBCommonEnable | VERIFIED | 37 lines; `Types.ObjectId` typed `_id`; `Pick`-derived `CommonID`; `updatedAt: Date` (non-null per Pitfall A). |
| `src/modules/database/constants/nanoid.ts` | NANOID_SIZE constant | VERIFIED | `NANOID_SIZE = 12` (~72 bits entropy). |
| `src/services/serialize.ts` | ObjectId duck-type + WeakSet cycle-guard | VERIFIED | 93 lines; `looksLikeObjectId()` via `toHexString` + `_bsontype`; WeakSet plumbed through recursion. No mongoose import — boundary respected. |
| `src/services/safe.ts` | SENSITIVE_PREFIXES + isSensitive + masked envelope | VERIFIED | 106 lines; masking heuristic + audit log via Logger; non-sensitive 4xx passes through transparently. |
| `src/services/exception.ts` | ExceptionCode.DB_URI_REQUIRED entry | VERIFIED | Line 27 emits `DB_URI_REQUIRED = "DB_URI_REQUIRED"` (enum value). |
| `src/constants/environments.ts` | MONGODB_URI exported | VERIFIED | Line 7 — `export const MONGODB_URI = process.env.MONGODB_URI;` (with phase-tag comment). |
| `docker-compose.yml` | mongo:7 --replSet rs0 + healthcheck idempotente | VERIFIED | 20 lines; all expected properties present. |
| `.env.example` | MONGODB_URI with replicaSet=rs0 | VERIFIED | Line 2 — `MONGODB_URI="mongodb://localhost:27017/template-next-wolfden?replicaSet=rs0"`. |
| `scripts/seed.ts` | idempotent seed with syncIndexes + findOne-before-create | VERIFIED | 59 lines; `syncIndexes()` upfront (Pitfall B); `exists()` per user before `create()`; `Model.create()` (not bulkWrite) — hooks fire (Pitfall E). Cleanup via `mongoose.disconnect()` + `process.exit`. |
| `scripts/check-foundations.ts` | Phase 2 assertions (12 added) | VERIFIED | 133 lines; 37 OK assertions; covers `DB_URI_REQUIRED` emit, ObjectId duck-type, cycle-guard, masking branches, 4xx passthrough. |
| `package.json` | mongoose + nanoid deps + seed script | VERIFIED | `mongoose: ^8.23.1`, `nanoid: ^5`, scripts `check:foundations` + `seed` present. |
| DELETED: `src/modules/database/models/user.ts` | mock removed | VERIFIED | `ls` returns ENOENT — file does not exist. |
| DELETED: `src/modules/database/types/user.ts` | mock removed | VERIFIED | `ls` returns ENOENT — file does not exist. |

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|----|--------|---------|
| `database/index.ts` | `users/model.ts` | `import { UserModel } from "./users/model"` | WIRED | Line 1; `db.Users = UserModel` (line 21). |
| `database/index.ts` | `collection.ts` | `export { DBCollection } from "./collection"` | WIRED | Line 13 — leaf re-export breaks cyclic load (JSDoc lines 3-12). |
| `users/model.ts` | `collection.ts` | `import { DBCollection } from "../collection"` | WIRED | Line 7 — imports leaf directly to bypass `index.ts` cycle. |
| `users/model.ts` | `helpers/define-model.ts` | `import { defineModel } from "@/modules/database/helpers"` | WIRED | Line 4; barrel re-exports (`helpers/index.ts:1`). |
| `users/model.ts` | `plugins/auto-increment.ts` + `plugins/soft-delete.ts` | direct imports | WIRED | Lines 5-6; both plugins registered (lines 70-71). |
| `session/actions.ts` | `connect.ts` | `import { connect } from "@/modules/database/connect"` | WIRED | Line 4; called as `await connect()` line 17 before any db op. |
| `session/actions.ts` | `database/index.ts` | `import { db } from "@/modules/database"` | WIRED | Line 3; uses `db.Users.findOne/exists/create`. |
| `session/actions.ts` | `users/types.ts` | `import type { DBUser } from "@/modules/database/users/types"` | WIRED | Line 5; used in `.lean<DBUser>()` (line 23). |
| `connect.ts` | `constants/environments.ts` | `import { MONGODB_URI } from "@/constants/environments"` | WIRED | Line 2; null-checked at line 46 before connect. |
| `safe.ts` | `serialize.ts` | `import { serialize } from "./serialize"` | WIRED | Line 4; applied to every successful return (line 79). |
| `safe.ts` | `Exception` + `Logger` | `import {...}` | WIRED | Lines 2-3; masked path logs via `logger.error` (line 91-95). |
| `scripts/seed.ts` | `connect.ts` + `db` | direct imports | WIRED | Lines 2-3; correct sequence: `connect → syncIndexes → exists → create`. |
| `scripts/check-foundations.ts` | `safe.ts` + `serialize.ts` + `Exception` + `DBCollection` | direct imports | WIRED | Lines 19-23; 37 assertions all pass. |

---

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|-------------------|--------|
| `db.Users` (Model<DBUser>) | model class | `defineModel(DBCollection.USERS, userSchema)` | Yes — real Mongoose Model bound to MongoDB collection `users` | FLOWING |
| `session/actions.signIn` user lookup | `user` | `await db.Users.findOne({ email }).lean<DBUser>()` | Yes — runs real Mongoose query against MongoDB (when connected); `.lean()` returns plain object for serialization | FLOWING |
| `session/actions.signUp` user creation | `user` | `await db.Users.create({...})` | Yes — triggers `pre("validate")` (uid via nanoid) + `pre("save")` (id via Counter), then `toJSON` strips sensitive on response | FLOWING |
| `safe.ts` serialize pipeline | `result` | `serialize(result)` after `await fn(...)` | Yes — applied to every server action return; strips `_id`/`__v`/`password`, ISO-encodes `Date`, duck-types `ObjectId`, handles cycles | FLOWING |
| `connect.ts` cached connection | `cached.conn` | `await mongoose.connect(MONGODB_URI, {...})` | Yes — real connection; cached on `globalThis.__mongoose` | FLOWING |
| `auto-increment` plugin counter | `counter.seq` | `Counter.findOneAndUpdate({...}, {$inc, upsert, new})` | Yes — atomic at MongoDB layer | FLOWING |

---

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| TypeScript types compile | `npx tsc --noEmit` | exit 0 | PASS |
| ESLint passes (incl. boundaries plugin) | `bun lint` | exit 0 (only pre-existing deprecation warnings on v5→v6 migration — out of scope) | PASS |
| Next.js production build succeeds | `bun run build` | exit 0; "Compiled successfully in 2.4s"; 4/4 static pages generated | PASS |
| Foundations smoke check runs all assertions | `bun run check:foundations` | exit 0; 37 OK assertions including 12 Phase 2 assertions | PASS |
| `declare enum` not present in global.d.ts (Phase 1 regression) | `grep -n "declare enum" src/types/global.d.ts` | 0 matches (exit 1) | PASS |
| Mock array methods removed from session module | `grep -rn "db\.Users\.some\|db\.Users\.push\|db\.Users\.findIndex\|db\.Users\.filter" src/` | 0 matches | PASS |
| `@ts-expect-error` cleanup post-migration | `grep -rn "@ts-expect-error" src/modules/session/` | 0 matches | PASS |
| `globalThis` cache present in connect.ts | `grep -n "globalThis" src/modules/database/connect.ts` | 3 matches | PASS |
| Masking machinery present in safe.ts | `grep -n "SENSITIVE_PREFIXES\|isSensitive" src/services/safe.ts` | 5 matches | PASS |
| ObjectId duck-typing present in serialize.ts | `grep -n "toHexString" src/services/serialize.ts` | 3 matches | PASS |
| WeakSet cycle-guard present in serialize.ts | `grep -n "WeakSet" src/services/serialize.ts` | 2 matches | PASS |
| `mongoose` import boundary respected by services/ | `grep -rn "from \"mongoose\"" src/services/` | 0 matches | PASS |
| Phase 1 mock files deleted | `ls src/modules/database/{models,types}/user.ts` | both ENOENT | PASS |

All behavioral spot-checks pass.

---

### Probe Execution

No project-conventional probes (`scripts/*/tests/probe-*.sh`) exist in this repository. The phase's runnable verification is the `scripts/check-foundations.ts` smoke check (executed above with 37 OK assertions). The seed script `scripts/seed.ts` requires a running Mongo replica set (`docker compose up -d mongo`) and is NOT run automatically — verified by inspection only.

| Probe | Command | Result | Status |
|-------|---------|--------|--------|
| (none discovered) | — | — | SKIPPED — no conventional probes; phase relies on `check:foundations` + `tsc` + `lint` + `build` gates |

---

### Requirements Coverage

| Requirement | Source Plan(s) | Description | Status | Evidence |
|-------------|----------------|-------------|--------|----------|
| DB-01 | 02-05 | `connect.ts` cachea connection-promise en `globalThis` para evitar connection-storms + OverwriteModelError | SATISFIED | `connect.ts:22-23,42-43` globalThis cache; `defineModel` idempotent pattern (`define-model.ts:18-20`). |
| DB-02 | 02-05 | Helper `defineModel(name, schema)` resuelve `mongoose.models.X ?? mongoose.model(...)` y registra al model en `db` | SATISFIED | `define-model.ts:18-20` + usage in `users/model.ts:73` + registry `index.ts:21`. |
| DB-03 | 02-07, 02-11 | `serialize()` maneja `ObjectId`, `Date`, y previene ciclos con `WeakSet` | SATISFIED | `serialize.ts:17-22` (duck-type), `serialize.ts:55` (Date→ISO), `serialize.ts:64-67` (WeakSet cycle-guard). Smoke check assertions pass. |
| DB-04 | 02-04, 02-08 | `DBCollection` enum extensión documentada (consumidores no se enteran) | SATISFIED | `collection.ts:14-16` (single source), JSDoc lines 11-12 documents the extension. `users/` folder structure ready to be replicated for new collections. |
| DB-05 | 02-08, 02-09, 02-10 | `UserModel` real con schema + toJSON transform que strippea `password`/`__v`/`_id`. Sirve de referencia. | SATISFIED | `users/model.ts:30-54` Schema; `toJSON.transform` lines 45-52. `session/actions.ts` migrated (lines 17, 23, 44, 47). Seed script demonstrates usage. |
| DB-06 | 02-02, 02-03, 02-05 | Variable `MONGODB_URI` en `environments.ts` (única reader) y consumida por `connect.ts` | SATISFIED | `environments.ts:7` declares; `connect.ts:2,46` imports + null-checks; `ExceptionCode.DB_URI_REQUIRED` (`exception.ts:27`) thrown when missing. |

All 6 Phase 2 requirements satisfied. No orphaned requirements detected — REQUIREMENTS.md does not assign any other DB-* IDs to Phase 2.

---

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| (none) | — | — | — | Grep for `TBD\|FIXME\|XXX` returns 0 matches across `src/modules/database/`, `src/services/{serialize,safe,exception}.ts`, `src/constants/environments.ts`, and `scripts/`. Grep for `TODO\|HACK\|PLACEHOLDER` returns 0 matches. |

Note: The `// Add logic ...` placeholder comments in `session/actions.ts:64,77,92` (signOut, forgotPassword, resetPassword) belong to Phase 8 (auth implementation) per `requirements.md` AUTH-03/AUTH-04/AUTH-05 and are explicitly deferred. They do not affect Phase 2 must-haves.

---

### Human Verification Required

None — all Phase 2 must-haves are verifiable via static inspection + automated gates (`tsc`, `lint`, `build`, `check:foundations`). The two ROADMAP success criteria that suggest dynamic testing (HMR scenario in SC-1; autocannon load test in SC-2) are validated by **inspection of the cached patterns** — the `globalThis` cache + `defineModel` idempotency make `OverwriteModelError` structurally impossible in HMR, and the same cache + `if (cached.conn) return cached.conn` short-circuit makes multi-connection structurally impossible per warm process. The autocannon scenario is a load test, not a unit test; running it would require a Mongo cluster + a real Next route exercising the action — out of scope for the verifier. The structural verification is sufficient.

---

### Gaps Summary

No gaps detected. Phase 2 achieves the stated goal:

- The `db` registry is enchufado to real Mongoose+MongoDB — `db.Users` is `UserModel: Model<DBUser>`.
- Consumers (server actions) only changed in **mechanical** ways: replaced `db.Users.some/push/findIndex` with `findOne/exists/create` and added `await connect()` — the import surface (`import { db } from "@/modules/database"`) and the auth contract are unchanged.
- Serverless risks mitigated structurally: `globalThis` cache (connection storms) + `defineModel` idempotency (OverwriteModelError).
- Convention reproducible: triple ID (`_id`/`uid`/`id`), populates helper with XOR variant/select, folder structure (`{collection}/model.ts` + `types.ts` + `populates/`), error masking via `SENSITIVE_PREFIXES`. Documented inline (JSDoc en español on every public symbol) and exercised by the Users collection as the reference implementation.
- Defense-in-depth on `_id`/`password`/`__v` stripping: schema `toJSON` transform + `serialize.ts` default `omitedKeys` — either layer alone is sufficient; together they are belt-and-suspenders.
- Quality gates: `tsc --noEmit` 0, `bun lint` 0 (deprecation warnings out of scope), `bun run build` 0 (2.4s compile, 4/4 static pages), `bun run check:foundations` 0 with 37 OK assertions (25 Phase 1 + 12 Phase 2).
- Phase 1 regression: zero `declare enum` in `src/types/global.d.ts`; ExceptionCode + DBCollection both emit at runtime.

Phase 2 is ready to proceed to Phase 3 (Internationalization).

---

_Verified: 2026-05-23T02:43:31Z_
_Verifier: Claude (gsd-verifier)_
