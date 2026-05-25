---
phase: 02-database-mongoose
reviewed: 2026-05-22T00:00:00Z
depth: deep
files_reviewed: 20
files_reviewed_list:
  - src/services/exception.ts
  - src/services/safe.ts
  - src/services/serialize.ts
  - src/modules/database/index.ts
  - src/modules/database/collection.ts
  - src/modules/database/connect.ts
  - src/modules/database/helpers/define-model.ts
  - src/modules/database/helpers/index.ts
  - src/modules/database/plugins/auto-increment.ts
  - src/modules/database/plugins/soft-delete.ts
  - src/modules/database/plugins/index.ts
  - src/modules/database/constants/nanoid.ts
  - src/modules/database/constants/index.ts
  - src/modules/database/types/common.ts
  - src/modules/database/users/model.ts
  - src/modules/database/users/types.ts
  - src/modules/database/users/populates/with-user.ts
  - src/modules/database/users/populates/index.ts
  - src/modules/session/server/actions.ts
  - src/modules/session/types/user.ts
  - scripts/seed.ts
  - scripts/check-foundations.ts
  - docker-compose.yml
  - .env.example
  - .gitignore
  - package.json
findings:
  critical: 3
  warning: 8
  info: 6
  total: 17
  blocker: 3
status: blockers_fixed
fixed:
  - CR-01
  - CR-02
  - CR-03
fixed_at: 2026-05-23T05:32:00Z
fix_commits:
  - 611251e  # CR-01 — signUp uses toJSON() to strip password from wire
  - e129506  # CR-02 — serialize cycle-guard releases visited refs on unwind
  - 828ffa1  # CR-03 — email normalized at validator boundary (case-insensitive)
  - e4c3877  # regression assertions for CR-01/02/03 in check-foundations
warnings_deferred:
  - WR-01  # softDelete misses write-side ops (updateOne/etc)
  - WR-02
  - WR-03  # cycle-fix inconsistency (DBCollection routing via index.ts)
  - WR-04  # host.docker.internal on Linux dev machines
  - WR-05  # seed has no NODE_ENV/URI guard
  - WR-06  # masked-error logger captures details.error (potential secret leak in logs)
  - WR-07
  - WR-08
---

# Phase 2: Database (Mongoose) — Code Review Report

**Reviewed:** 2026-05-22
**Depth:** deep
**Files Reviewed:** 20+
**Status:** issues_found

## Summary

Phase 2 broadly executes the planned scope — Mongoose swap, triple-ID shape, populate
pattern, error masking, ObjectId duck-typing, idempotent seed, docker-compose with
replica set. The architecture is coherent and the `@ts-expect-error` shims from 02-08
are gone. `Exception.from` retains the prototype-pollution fixes from Phase 1.

BUT — three defects cross the BLOCKING threshold:

1. **`signUp` returns a raw Mongoose Document**, which `serialize()` converts via
   `Document.prototype.toString()` (an inspect-formatted string that includes the
   plaintext password). This is both a correctness break (client receives a string
   where it expects an object) AND a **security leak** (plaintext password emitted
   to the wire). The corresponding `signIn` path uses `.lean<DBUser>()` and is safe
   — the bug is exclusively in `signUp`'s `db.Users.create(...)` return.
2. **`serialize()`'s cycle-guard produces a structural-sharing false positive.** A
   `WeakSet` tracked across the entire walk treats any two references to the same
   object as a cycle and emits `null` for the second occurrence. This breaks every
   populate result where the same User appears under two fields (e.g. `author` +
   `lastEditor` — the canonical Phase 2 `withUser` use case). The check-foundations
   suite only covers self-cycles and misses this case entirely.
3. **Sign-in/sign-up are case-sensitive on email.** The schema applies
   `lowercase: true` on writes (so the stored email is normalized), but Mongoose
   schema setters do NOT apply to query filters. A user who registers with
   `joe@example.com` cannot then sign in with `Joe@Example.com`. Worse: a
   case-variant sign-up bypasses the manual `exists()` precheck and dies on the
   unique-index E11000, which `safe.ts` then masks as INTERNAL_SERVER_ERROR — the
   user sees a 500 instead of "user already exists".

A separate cluster of WARNING-class issues centers on:
- The autoIncrement plugin leaks the `counters` collection name as a string literal
  (DBCollection coverage break — the only place in the module bypassing the enum).
- The softDelete hook list is incomplete: `updateOne`/`updateMany`/`deleteOne`/
  `deleteMany`/`findOneAndDelete`/`replaceOne` all skip the `deletedAt: null` filter.
  The docstring only warns about `aggregate`/`bulkWrite`, leaving future model
  authors blind to the `*And*`/`update*`/`delete*` gaps.
- The cycle-fix in `collection.ts` is INCONSISTENTLY applied — `define-model.ts`
  and `with-user.ts` still import `DBCollection` from `@/modules/database` (the
  cyclic path) rather than from `../collection`.
- `docker-compose.yml` initializes the replica set with `host.docker.internal` as
  the member host. When Mongoose discovers the topology, it tries to connect to
  that hostname from the dev's host machine. On Linux without Docker Desktop, the
  name doesn't resolve. macOS/Windows users are fine; Linux users get connection
  failures with no obvious cause.
- The seed script has no NODE_ENV guard, so `bun run seed` happily inserts
  plaintext-password test users into whatever MONGODB_URI is set — including a
  production DB if the dev has it loaded for debugging.
- The `safe.ts` masked-error logger captures `exception.details`, which for
  `Error`-wrapped sources (e.g., Mongoose ValidationError) may include the
  failed input — and that input MAY include passwords. Logs become a secret-
  exposure surface.

The XOR enforcement in `withUser`'s `WithUserOptions` IS correctly typed — both
arms forbid the other key via `?: never`, and neither-nor is also rejected.
ObjectId duck-typing is robust against the false-positive concern raised in the
prompt: `toHexString` is rarely defined on non-BSON objects in practice, and the
secondary check on `_bsontype === "ObjectId"` shrinks the false-positive surface
to "user objects with a method literally named toHexString that returns a string"
— acceptable.

## Blockers

### CR-01: `signUp` returns a Mongoose Document — `serialize()` stringifies it via `Document.prototype.toString()`, leaking plaintext password to the client

**File:** `src/modules/session/server/actions.ts:47-54`
**Issue:**
```ts
const user = await db.Users.create({
    name: data.name,
    email: data.email,
    password: data.password,
});
// ...
return { user, token, expiresAt: new Date(Date.now() + SESSION_EXPIRES_IN) };
```

`db.Users.create(...)` returns a Mongoose `Document` instance, not a lean plain
object. When `safe()` calls `serialize()` on `{ user, token, expiresAt }`:

1. The outer object IS a plain object literal → enters the `for (const key in data)`
   loop.
2. For `user`: it's an object → recurse `serialize(user, { _visited })`.
3. Inside the recursion, `user` fails `looksLikeObjectId` (no `toHexString`), fails
   the cycle check (first visit), then hits this branch in `serialize.ts:75`:
   ```ts
   if (!isPlainObject(data) && "toString" in data && typeof data.toString === "function") {
       return data.toString() as unknown as Serialized<T>;
   }
   ```
4. `isPlainObject(user)` returns `false` because `Object.getPrototypeOf(user) ===
   Document.prototype`, not `Object.prototype`.
5. `user.toString` is `Document.prototype.toString` (verified in
   `node_modules/mongoose/lib/document.js:4538-4544`), which delegates to
   `Document.prototype.inspect()` and returns an **inspect-formatted string**
   containing all document fields **including `password` in plaintext**.

Concrete consequences:
- The `Auth` shape contract (`Auth = { user: User; token: string; expiresAt: Date }`)
  is violated — `user` is a string in the wire payload, not the expected
  `User` object. Any client consumer reading `auth.user.uid` gets undefined.
- **Plaintext password leak.** The `toJSON` transform on the schema DOES strip
  `password`, but it only fires for `JSON.stringify`, not for `toString()`. The
  inspect output emits the password field verbatim. The `safe()` envelope ships
  this string back to the client. Anyone with sign-up access (i.e., any visitor)
  receives their submitted password mirrored back through the response — and
  every Phase 8 future hashed-password upgrade will inherit this same leak path
  until fixed.
- The `signIn` path correctly uses `.lean<DBUser>()` so `user` is a plain
  object — `serialize()` walks its fields and `omitedKeys` strips `password`,
  `_id`, `__v`. The bug is specific to `signUp` (and to any future action that
  returns a `Model.create(...)` document without `.lean()` / `.toObject()`).

**Fix:** Two options, in order of preference:

(a) Use `.toObject()` on the Document so `serialize()` walks the fields:
```ts
const userDoc = await db.Users.create({ name: data.name, email: data.email, password: data.password });
const user = userDoc.toObject(); // plain object — serialize walks fields, strips password via omitedKeys
return { user, token, expiresAt: new Date(Date.now() + SESSION_EXPIRES_IN) };
```

(b) Better: introduce a convention in `serialize.ts` to detect Mongoose
Documents by duck-typing on `toObject` and prefer that over `toString`:
```ts
// serialize.ts — add BEFORE the `!isPlainObject && "toString" in data` branch
if (!isPlainObject(data) && typeof (data as { toObject?: unknown }).toObject === "function") {
    return serialize((data as { toObject: () => object }).toObject(), { ...options, _visited });
}
```
This protects every future server action that forgets `.lean()` /
`.toObject()`. Combined with `omitedKeys` already covering `password`/`_id`/`__v`,
the fix is defense-in-depth.

Add a regression assertion to `scripts/check-foundations.ts`:
```ts
// Phase 2 regression — Mongoose Document must NOT be stringified via toString()
const fakeDoc = Object.create({
    toString() { return "DOCUMENT_TO_STRING_LEAK"; },
    toObject() { return { uid: "x", id: 1, name: "ok" }; },
});
fakeDoc.uid = "x"; fakeDoc.id = 1; fakeDoc.name = "ok";
const out = serialize({ user: fakeDoc });
assert((out as { user: unknown }).user !== "DOCUMENT_TO_STRING_LEAK", "serialize() must not stringify Mongoose-Document-like objects via toString");
```

---

### CR-02: `serialize()` WeakSet cycle-guard produces structural-sharing false positives — populated documents lose data on shared references

**File:** `src/services/serialize.ts:41, 47, 64-67, 71, 85`
**Issue:**
The cycle-guard tracks visited objects in a single `WeakSet` shared across the
entire recursive walk. The set is populated on entry to each non-primitive
object and never cleared. As a result, any object visited twice — whether via
a true cycle (`a.self = a`) OR via legitimate structural sharing (two siblings
pointing to the same nested object) — returns `null` on the second visit.

Reproduction (mental — no need to execute):
```ts
const user = { uid: "u1", name: "Joe" };
const post = { title: "Hi", author: user, lastEditor: user };
serialize(post);
// → { title: "Hi", author: { uid: "u1", name: "Joe" }, lastEditor: null }
//                                                       ^^^^^^^^^^^^^^^^
//                                                       silently dropped
```

This is the canonical use case for Phase 2's `withUser` populate helper. A
document like `Post` with `author` + `lastEditor` both populated as the same
`User` is exactly what `withUser` enables. Every such response would silently
drop the second field.

`scripts/check-foundations.ts:92-102` verifies cycle-tolerance with a
**self-cycle** (`cyclic.self = cyclic`), which the current implementation handles
correctly. It does NOT exercise sibling-shared references, so the bug is
invisible to the regression script.

**Fix:** Track visited objects only along the current recursion path. Add to
the WeakSet on entry, **remove on exit**:

```ts
export const serialize = <T extends object>(data: T, options: SerializedOptions = {}): Serialized<T> => {
    const { omitedKeys = ["_id", "__v", "password"], _visited = new WeakSet<object>() } = options;
    // ... primitive checks ...

    if (_visited.has(data)) return null as unknown as Serialized<T>;
    _visited.add(data);

    try {
        if (Array.isArray(data)) {
            return data.map((item) =>
                typeof item === "object" && item !== null ? serialize(item, { ...options, _visited }) : item,
            ) as Serialized<T>;
        }
        // ... rest of branches ...
        return newData as Serialized<T>;
    } finally {
        _visited.delete(data); // remove on exit so siblings can revisit
    }
};
```

Add coverage to `scripts/check-foundations.ts`:
```ts
// Phase 2 regression — structural sharing must NOT be treated as a cycle.
const shared = { uid: "u1", name: "Joe" };
const sharedHost = { author: shared, lastEditor: shared };
const sharedOut = serialize(sharedHost);
assert(
    (sharedOut as { author: { uid: string }; lastEditor: { uid: string } | null }).lastEditor !== null,
    "serialize() preserves structural sharing (not just self-cycles)",
);
```

---

### CR-03: Sign-in / sign-up are case-sensitive on email — case-variant inputs fail to authenticate and crash sign-up with a masked 500

**File:** `src/modules/session/server/actions.ts:23, 44-51`; `src/modules/database/users/model.ts:35`
**Issue:**
The user schema declares `email: { ..., lowercase: true, trim: true, unique: true, ... }`.
Mongoose schema setters (`lowercase`/`trim`) apply only to **document setters**
(on `save`/`create`), NOT to query filters. The query `db.Users.findOne({ email })`
or `db.Users.exists({ email })` is dispatched literally — no case normalization.

Consequences:

**(a) sign-in:** A user who registered with `joe@example.com` is stored as
`joe@example.com`. If they try to sign in with `Joe@Example.com`:
```ts
const user = await db.Users.findOne({ email: "Joe@Example.com" }).lean<DBUser>();
// → null (case mismatch with stored lowercase value)
if (!user) throw new Exception("WRONG_CREDENTIALS", 401, ...);
```
Sign-in fails. From the user's perspective the system rejects their valid
credentials — UX defect and support burden.

**(b) sign-up bypassed precheck → masked 500:** A new visitor submits
`JOE@Example.com` when `joe@example.com` already exists:
```ts
const userExists = Boolean(await db.Users.exists({ email: "JOE@Example.com" })); // false (case mismatch)
if (userExists) throw new Exception("USER_EXISTS", 409, ...);
const user = await db.Users.create({ email: "JOE@Example.com", ... }); // Mongoose lowercases → 'joe@example.com' → E11000
```
The duplicate-key `MongoServerError` is wrapped by `Exception.from` as
`INTERNAL_SERVER_ERROR` (status 500), then masked by `safe.ts`'s `isSensitive`
(status >= 500). The client sees a 500 instead of the intended `USER_EXISTS` /
409. This is both a UX defect (wrong error code) AND a correctness defect (the
masking path is reached by a recoverable user input error).

**Fix:** Normalize email at the validator boundary so both reads and writes
agree. The fix is a one-line transform in the Zod schema:

```ts
// src/modules/session/server/validator.ts
export const SignInBody = z.object({
    email: z.email("auth.email.required").transform((s) => s.toLowerCase().trim()),
    password: z.string().min(1, "auth.password.required"),
});
export type SignInBody = z.input<typeof SignInBody>; // input type still accepts mixed case

// Same change to SignUpBody and ForgotPasswordBody.
```

Note: `z.input<typeof SignInBody>` continues to accept mixed-case input from
the client (transform applies to the parsed output). The action receives the
normalized email in `data.email`.

Alternative: normalize in the action itself. Less defensible because every
future caller (forgot-password, etc.) has to remember to lowercase. The
validator-level fix is once-and-done.

Add regression assertions to `scripts/check-foundations.ts` or a follow-up
Vitest in Phase 10:
```ts
// Phase 2 regression — case-variant email lookups must succeed.
// (Requires a running mongo; better suited to integration tests.)
```

## Warnings

### WR-01: `softDelete` plugin's hook list is incomplete — `updateOne`/`updateMany`/`deleteOne`/`deleteMany`/`findOneAndDelete`/`replaceOne` skip the `deletedAt: null` filter

**File:** `src/modules/database/plugins/soft-delete.ts:28`
**Issue:**
```ts
const hooks = ["find", "findOne", "findOneAndUpdate", "countDocuments"] as const;
```

The list covers reads but misses:
- `findOneAndDelete`, `findOneAndReplace`, `findOneAndRemove` (deprecated alias)
- `updateOne`, `updateMany`, `replaceOne`
- `deleteOne`, `deleteMany`
- `estimatedDocumentCount` (no filter — acceptable to skip)

Concretely: an admin action that calls `db.Users.updateMany({ isEnabled: false },
{ $set: { isEnabled: true } })` will silently re-enable soft-deleted users
because the filter doesn't include `deletedAt: null`. Same for
`deleteMany` operations on "active" criteria — they'd hard-delete soft-deleted
docs that should remain in the audit trail.

The docstring only flags `aggregate` and `bulkWrite` as known gaps, leaving
future model authors / consumer-projects unaware of the write-side coverage
holes.

`findById(id)` IS covered correctly — Mongoose's `findById` is sugar for
`findOne({ _id: id })`, so the `findOne` middleware fires. The prompt's
question about `findById` resolves favorably.

**Fix:** Expand the hook list to cover the write-side and add a separate set of
hooks for those, OR explicitly document them in the docstring with the same
"NO cubre" framing as `aggregate`/`bulkWrite`. Recommended hook list for v1:

```ts
const readHooks = ["find", "findOne", "findOneAndUpdate", "findOneAndDelete", "findOneAndReplace", "countDocuments"] as const;
const writeHooks = ["updateOne", "updateMany", "replaceOne", "deleteOne", "deleteMany"] as const;
for (const hook of [...readHooks, ...writeHooks]) {
    schema.pre(hook, function (this: Query<unknown, unknown>, next) {
        if (this.getOptions().includeSoftDeleted) return next();
        this.where({ deletedAt: null });
        next();
    });
}
```

If write-side filtering is intentionally out of scope for v1, update the
docstring's "Limitaciones conocidas" block to list the full set, not just
`aggregate`/`bulkWrite`.

---

### WR-02: `auto-increment.ts` bypasses the `DBCollection` enum for the counters collection name — magic string violates the convention the rest of the module enforces

**File:** `src/modules/database/plugins/auto-increment.ts:32-33`
**Issue:**
```ts
const Counter =
    (mongoose.models.counters as mongoose.Model<CounterDoc> | undefined) ??
    mongoose.model<CounterDoc>("counters", counterSchema);
```

`"counters"` appears twice as a string literal — once as a bracket lookup on
`mongoose.models`, once as the model name. Every other model file in the
module uses `DBCollection.USERS` (the enum) precisely to "avoid typos like
`'user'` vs `'users'`" (per the comment in `define-model.ts:11-13`). Phase 2's
own header convention (CONTEXT D-21) says "el helper `withUser` referencia
`DBCollection.USERS` (el enum), no el string `'users'` literal — coherente con
FOUND-01 (enums emit en runtime)".

The `counters` collection violates this exact convention. Risk: a future model
author who adds a second autoincrement plugin (or a different counter
strategy) could collide on the literal `"counters"` without compile-time
detection.

Documented rationale that "counters is internal, not a domain collection" is
defensible — but the module already has both `infra` and `domain` markers; an
internal collection enum slot would cost nothing.

**Fix:** Either (a) add `COUNTERS = "counters"` to `DBCollection` with a
JSDoc marking it as internal/private, OR (b) extract the literal to a module-
private constant at the top of the file:

```ts
const COUNTERS_COLLECTION = "counters" as const;
const Counter =
    (mongoose.models[COUNTERS_COLLECTION] as mongoose.Model<CounterDoc> | undefined) ??
    mongoose.model<CounterDoc>(COUNTERS_COLLECTION, counterSchema);
```

Either fix eliminates the magic-string repetition and gives future authors a
single grep target.

---

### WR-03: Cycle-fix is INCONSISTENTLY applied — `helpers/define-model.ts` and `users/populates/with-user.ts` still import `DBCollection` through the cyclic `@/modules/database` path

**File:** `src/modules/database/helpers/define-model.ts:2`; `src/modules/database/users/populates/with-user.ts:2`
**Issue:**
`collection.ts:11-12` explicitly documents the rule:
> "Los models internos importan vía `./collection` o `../collection` para evitar el ciclo."

`users/model.ts:7` follows this rule (`import { DBCollection } from "../collection"`).
But `helpers/define-model.ts:2` and `users/populates/with-user.ts:2` still
import from `@/modules/database`. The runtime currently works because of ESM
live-binding semantics (the re-export resolves to the leaf during cycle
unwind), but the entire reason `collection.ts` was extracted to a leaf was
that the cycle-tolerance is fragile in Bun's ESM evaluator (per the comment
in `index.ts:3-12` referencing the `scripts/check-foundations.ts` regression
where `DBCollection` was undefined at module-eval time).

Additionally, `define-model.ts` uses `DBCollection` only as a TYPE (`name:
DBCollection`), so a `import type { DBCollection }` would eliminate the runtime
cycle entirely. `with-user.ts` uses it at runtime (`model: DBCollection.USERS`)
and so must keep the value import — but should use `../../collection`.

**Fix:**
```ts
// src/modules/database/helpers/define-model.ts
import mongoose, { type Model, type Schema } from "mongoose";
import type { DBCollection } from "../collection"; // type-only, no cycle, no runtime dep

// src/modules/database/users/populates/with-user.ts
import type { PopulateOptions } from "mongoose";
import { DBCollection } from "../../collection"; // runtime value, but leaf path, no cycle
import type { BasicUser, FullUser } from "../types";
```

This aligns with the explicit policy in `collection.ts` and removes the
fragility once the next Bun upgrade changes module-eval ordering.

---

### WR-04: `docker-compose.yml` initializes the replica set with `host.docker.internal` as the rs member — Linux dev machines without Docker Desktop cannot connect

**File:** `docker-compose.yml:12`
**Issue:**
```yaml
healthcheck:
  test: |
    echo "try { rs.status() } catch (err) { rs.initiate({_id:'rs0',members:[{_id:0,host:'host.docker.internal:27017'}]}) }" | mongosh --port 27017 --quiet
```

When the host machine's Mongoose client connects to `mongodb://localhost:27017/?replicaSet=rs0`,
the driver fetches the replica-set topology, which lists
`host.docker.internal:27017` as the primary. The driver then attempts
subsequent operations through that hostname.

- On macOS / Windows Docker Desktop: `host.docker.internal` is auto-mapped
  in the host's DNS to the host IP. Works.
- On Linux Docker engine (no Docker Desktop): `host.docker.internal` does
  NOT resolve from the host machine. The driver errors with
  `ECONNREFUSED` or `EAI_AGAIN` and the connection fails.

The template promises "for local: `docker compose up -d mongo`, then `bun
run seed`, then `bun dev`" (CONTEXT D-36). Linux devs hit this wall with
no obvious diagnostic — the failure is in driver topology discovery, not
in `mongosh` or in the container itself.

**Fix:** Initialize the replica set with `localhost` as the member host:
```yaml
healthcheck:
  test: |
    echo "try { rs.status() } catch (err) { rs.initiate({_id:'rs0',members:[{_id:0,host:'localhost:27017'}]}) }" | mongosh --port 27017 --quiet
```

`localhost` works from inside the container (loopback to mongod) and from
the host (because the container ports are bound to `0.0.0.0:27017` via
the `ports:` mapping, accessible from the host as `localhost:27017`).
Drop the `extra_hosts` block since it becomes unused.

Verify the fix by running `docker compose down -v && docker compose up -d
mongo` (the `-v` is critical — the rs config is persisted in
`/data/configdb`, so a re-init is required to pick up the new hostname).

---

### WR-05: `scripts/seed.ts` has no NODE_ENV guard — `bun run seed` against a production MONGODB_URI inserts plaintext-password test users

**File:** `scripts/seed.ts:32-50`
**Issue:**
The seed script connects to whatever `MONGODB_URI` is set in the environment
and inserts `joe.doe@example.com` / `jane.doe@example.com` with literal
password `"12345"`. There is no guard against running against a non-dev
database.

Realistic scenarios:
- Dev sets `MONGODB_URI` to a staging or production URI temporarily to debug
  a data issue, forgets to revert, runs `bun run seed`. Test users with
  passwords `"12345"` end up in production. The unique constraint protects
  against re-runs but the first run pollutes.
- Future CI environment with `MONGODB_URI` pointing at a shared staging DB
  picks up the seed accidentally.

The CONTEXT (D-11) intentionally keeps `"12345"` plaintext until Phase 8.
That's defensible for dev, but the absence of a NODE_ENV check means the
intent ("dev-only seed") is not enforced.

**Fix:** Guard at the top of `main()`:
```ts
import { NODE_ENV } from "@/constants/environments";

async function main(): Promise<void> {
    if (NODE_ENV === "production") {
        logger.error("seed: refusing to run against NODE_ENV=production");
        throw new Error("seed disabled in production");
    }
    // ... rest unchanged
}
```

Stronger variant: refuse to run if `MONGODB_URI` does NOT contain `localhost`
or `127.0.0.1` (catches the "I forgot to switch the URI" case even when
NODE_ENV isn't set):
```ts
if (!MONGODB_URI?.includes("localhost") && !MONGODB_URI?.includes("127.0.0.1")) {
    logger.error("seed: MONGODB_URI does not look like a local dev URI; refusing to run");
    throw new Error("seed: non-local URI detected");
}
```

Choose one; both is overkill.

---

### WR-06: `safe.ts` masked-error logger captures `exception.details`, which for `Error`-wrapped sources may contain failed input — including passwords

**File:** `src/services/safe.ts:91-95`; `src/services/exception.ts:58-60`
**Issue:**
When a native `Error` (e.g., Mongoose `ValidationError`, `MongoServerError`)
escapes a server action, `Exception.from` returns:
```ts
return new Exception("INTERNAL_SERVER_ERROR", 500, { error });
```

`safe.ts` then masks this (status >= 500) and logs:
```ts
logger.error("masked internal error", {
    code: exception.code,
    status: exception.status,
    details: exception.details,  // = { error: <ValidationError> }
});
```

Mongoose `ValidationError.errors[fieldName].value` contains the value that
failed validation. For a `signUp` that fails on a `required` rule on
`password` (unlikely — Zod would catch first) OR on a custom validator that
inspects the password (possible in Phase 8), the validation error object's
`errors.password.value` is the **plaintext password**. This ends up in the
application logs.

Logs are typically the easiest secret-exfiltration target — they tend to be
shipped to less-secure storage (Datadog, S3, etc.) than the database. A
template that bakes "passwords end up in logs" into its error pipeline
creates a footgun for every consumer project.

D-41 of CONTEXT acknowledges this in convention form: "depende del thrower
escribir details limpios". But that convention only applies to `new
Exception("...", 500, { details })` calls; the `Error → Exception` wrapping
in `Exception.from` is automatic and the wrapper does NOT scrub.

**Fix:** Add a `pickSafe(details)` filter in `safe.ts` (or in
`Exception.from`'s `Error` branch) that:
1. Extracts `error.message` and `error.name` (safe, intentional).
2. Drops the full `error` object reference (which carries
   `errors.{field}.value`, `code`, custom subclass properties).
3. Optionally collects `error.code` if it's a string (Mongo error codes are
   informational — `"E11000"` etc.).

Minimal patch:
```ts
// exception.ts
if (error instanceof Error) {
    return new Exception("INTERNAL_SERVER_ERROR", 500, {
        message: error.message,
        name: error.name,
        // intentionally NOT including `error` itself — it may carry user input
    });
}
```

This preserves the dev-side log fidelity (message + name) without putting
field values into the log envelope. Server-side debugging still has the
original Error in the Logger's call site (`logger.error("unexpected error
in sign up", error)` in actions.ts:31, etc.).

Trade-off: the original stack trace is lost from the `Exception`. Acceptable
because the catch block in actions.ts already logs the raw error
separately. If stack-preservation is needed, store `error.stack` instead of
`error`.

---

### WR-07: `Counter` model uses `"counters"` as a hard-coded singleton — if a future schema also defines a model named `counters` (e.g., a domain "Counter" feature), the second registration silently picks up the autoincrement schema and corrupts data

**File:** `src/modules/database/plugins/auto-increment.ts:31-33`
**Issue:**
```ts
const Counter =
    (mongoose.models.counters as mongoose.Model<CounterDoc> | undefined) ??
    mongoose.model<CounterDoc>("counters", counterSchema);
```

The `mongoose.models.counters ?? mongoose.model(...)` pattern is the same
idempotency trick used in `defineModel`. BUT — if a future feature legitimately
introduces a domain "Counter" model (e.g., page view counters, like counters,
etc.) and registers it with the same name `"counters"`, ONE of two things
happens depending on load order:

(a) `auto-increment.ts` loads first → `mongoose.models.counters` = the
internal counter schema. Future feature's `mongoose.model("counters", ...)`
throws `OverwriteModelError` if it doesn't use `defineModel`, OR returns
the pre-existing schema if it does.

(b) Future feature loads first → its schema is registered. `auto-increment.ts`
loads → `mongoose.models.counters` is non-undefined → returns the wrong
schema → ALL `findOneAndUpdate({_id, $inc: {seq:1}})` calls hit the
wrong collection structure → data corruption.

The plugin should at minimum use a name that's namespaced to its plugin
identity (e.g., `__autoincrement_counters` or `_counters` with an underscore
prefix to denote "internal"). This is rare in practice but the template
should not leave a footgun for downstream projects.

**Fix:** Namespace the internal collection:
```ts
const INTERNAL_COUNTER_NAME = "__autoincrement_counters" as const;
// or, MongoDB-collection-name-safe:
const INTERNAL_COUNTER_NAME = "_counters" as const;

const Counter =
    (mongoose.models[INTERNAL_COUNTER_NAME] as mongoose.Model<CounterDoc> | undefined) ??
    mongoose.model<CounterDoc>(INTERNAL_COUNTER_NAME, counterSchema);
```

If preserving the `counters` name is preferred (backward compat for fresh
projects), at minimum add a top-of-file warning so future model authors are
aware not to collide.

---

### WR-08: `with-user.ts` re-exports `FullUser` solely to suppress an unused-import warning — a workaround that masks a real design choice

**File:** `src/modules/database/users/populates/with-user.ts:3, 66-69`
**Issue:**
```ts
import type { BasicUser, FullUser } from "../types";
// ...
// Suppress unused warning for FullUser — it's part of the public surface (consumers import it as the T param).
// ESLint's no-unused-vars rule respects underscore prefix; FullUser is intentional API surface.
// Re-export to keep the import non-dead-code:
export type { FullUser };
```

The comment claims `FullUser` is "part of the public surface (consumers import
it as the T param)". But consumers can import `FullUser` directly from
`../types` (or via the populates `index.ts` barrel re-exporting it). The
re-export here exists ONLY because the file imports `FullUser` without using
it in a non-comment context (only `@example` JSDoc mentions it). That's a
code-smell workaround, not an intentional API surface choice.

Real options:
1. Remove the `FullUser` import entirely. Consumers import from `../types`
   directly when they need it.
2. Actually USE `FullUser` in the type definition. E.g., constrain `T`:
   ```ts
   export type WithUser<Path extends string, T extends BasicUser | FullUser = BasicUser> = { [K in Path]: T };
   ```
   This makes the import semantically necessary AND tightens the API
   (consumers can't pass arbitrary types).

The third option (current state — re-export to suppress lint) creates
duplicate type entry points (both `../types` and `./with-user` export
`FullUser`) and obscures the intent.

**Fix:** Apply option 2 — tighten the `WithUser` type to constrain `T`:
```ts
export type WithUser<Path extends string, T extends BasicUser | FullUser = BasicUser> = { [K in Path]: T };
```

Then remove the `// Suppress unused warning...` block and `export type { FullUser };`
(the import becomes used).

## Info

### IN-01: `Exception.from`'s `Error` branch puts the whole Error in `details.error` — `JSON.stringify` drops `message`/`stack` and the client gets `details: { error: {} }`

**File:** `src/services/exception.ts:58-60`
**Issue:**
```ts
if (error instanceof Error) {
    return new Exception("INTERNAL_SERVER_ERROR", 500, { error });
}
```

`Error.prototype.message` and `.stack` are non-enumerable, so
`JSON.stringify(error)` returns `"{}"`. After `safe()` calls
`exception.toJSON()`, the wire payload is
`{ details: { error: {} } }` — useless for the client.

This was previously flagged as IN-05 in Phase 1's REVIEW.md (where the
masking didn't exist yet). Phase 2 now adds masking, which catches this for
500-level errors (the client gets `{ message: "errors.internal" }` instead).
But the path is still active for any errors that survive Phase 1 but get
re-thrown as a wrapped Error.

Combined with WR-06's recommendation to strip the Error object, the fix is
the same: extract `message` and `name` explicitly.

**Fix:** See WR-06 fix snippet.

---

### IN-02: `autoIncrement` plugin's `pre("save")` increments the counter even if the document save subsequently fails — `id` values have gaps

**File:** `src/modules/database/plugins/auto-increment.ts:66-80`
**Issue:**
The flow is:
1. `pre("save")` fires.
2. `Counter.findOneAndUpdate({_id, $inc: {seq:1}}, {upsert, new})` increments
   atomically — seq goes from N to N+1.
3. The plugin assigns `this.id = counter.seq`.
4. `next()` is called → Mongoose proceeds to the actual save.
5. If the save fails (e.g., E11000 on email uniqueness), the document is
   never persisted, but the counter remains at N+1.
6. The next successful save gets seq N+2.

Net result: `id` values have gaps. For `id: 1, 2, 4, 7, 8` you can infer that
attempts at id 3, 5, 6 failed but you can't easily reconstruct what.

This is "expected" for autoincrement strategies generally and not a bug per
se, but it's worth flagging because the docstring promises "admin-friendly
autoincrement" — gaps may surprise admins who expect contiguous numbering.

**Fix:** Document the gap behavior in the docstring. No code change needed
unless contiguous numbering is required (which would need a transaction +
rollback, much heavier).

```ts
/**
 * ...existing JSDoc...
 *
 * Gaps: si el `save()` falla DESPUÉS de incrementar el counter (validation
 * error, unique constraint violation, etc.), el counter queda en N+1 pero
 * ningún doc lleva ese id. La secuencia tendrá gaps. Aceptado para v1; un
 * counter contiguo requiere transaction + rollback, lo cual no compensa
 * para el use case admin-friendly del template.
 */
```

---

### IN-03: `check-foundations.ts` masks-an-Error tests don't cover the worst case: a `MongoServerError` E11000 (would-be USER_EXISTS) wrapped as INTERNAL_SERVER_ERROR

**File:** `scripts/check-foundations.ts:105-115`
**Issue:**
The Phase 2 masking assertions cover:
- Explicit `new Exception("DB_URI_REQUIRED", 500, ...)` → masked. ✓
- Explicit `new Exception("INVALID_CREDENTIALS", 401, ...)` → passed through. ✓
- Explicit `new Exception("USER_NOT_FOUND", 404, ...)` → passed through. ✓

They do NOT cover the realistic case where a native `MongoServerError` (e.g.,
E11000 on the email unique index) is thrown by Mongoose. That's the path
CR-03 exercises in the wild. A regression test would have caught the
"masked-500 instead of 409" UX issue in CR-03.

**Fix:** Add to `scripts/check-foundations.ts` (requires a mock or simulated
error, since the script doesn't need a live Mongo):
```ts
// Phase 2 — native Errors get wrapped to INTERNAL_SERVER_ERROR/500 and masked.
class FakeMongoError extends Error {
    code = 11000; // E11000 duplicate key
    constructor(message: string) { super(message); this.name = "MongoServerError"; }
}
const wrappedMongo = await safe(async (): Promise<never> => {
    throw new FakeMongoError("E11000 duplicate key error: { email: 'joe@example.com' }");
})();
assert(wrappedMongo[0]?.code === "INTERNAL_SERVER_ERROR", "Native Mongo errors wrap and mask to INTERNAL_SERVER_ERROR");
assert(wrappedMongo[0]?.status === 500, "Native Mongo errors normalized to status 500");
```

This makes future regressions visible. Bonus: when CR-03 is fixed (e.g., by
catching E11000 explicitly and re-throwing as `USER_EXISTS`/409), this
assertion needs to be updated — which is a feature, not a bug.

---

### IN-04: `signOut` action declares an empty try block and an unreachable catch — confusing for a reader skimming the file

**File:** `src/modules/session/server/actions.ts:62-70`
**Issue:**
```ts
export const signOut = safe(async () => {
    try {
        // Add logic sign out
    } catch (error) {
        if (Exception.isException(error)) throw error;
        logger.error("unexpected error in sign out", error);
        throw new Exception();
    }
});
```

The `try { } catch { }` wraps no actual code. The catch is dead code today.
A reader skimming the file may assume the boilerplate is required by the
`safe()` contract — but `safe()` ALREADY catches exceptions (it's the whole
point). The inner try/catch is a placeholder pattern matching the rest of
the file, not actual error handling.

This is consistent with the file's existing style (Phase 1's `signOut`,
`forgotPassword`, `resetPassword` all have the same pattern), so the issue
predates Phase 2. But Phase 2's migration COULD have collapsed the empty
ones to `safe(async () => {})`. The convention is unclear.

**Fix:** Either (a) collapse `signOut` to:
```ts
export const signOut = safe(async () => {
    // Add logic sign out
});
```
since the outer `safe()` provides the catch. Or (b) document the
"placeholder try/catch is the canonical shape for future implementation" in
AGENTS.md so the redundancy is intentional. Decide once and apply
consistently.

---

### IN-05: Schema's `email` field declares both `unique: true` and `index: true` — Mongoose treats `unique` as implicitly indexed; the explicit `index: true` is redundant

**File:** `src/modules/database/users/model.ts:35`; `users/model.ts:32` (same pattern on `uid`)
**Issue:**
```ts
uid: { type: String, required: true, unique: true, index: true },
// ...
email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
```

In Mongoose, `unique: true` already creates a unique index. Adding
`index: true` on the same field is redundant. The behavior is identical
(Mongoose deduplicates the index spec), but the schema is noisier than it
needs to be. Future authors reading this might infer "unique alone doesn't
index, you need both" — which is incorrect.

**Fix:** Drop `index: true` from fields that already have `unique: true`:
```ts
uid: { type: String, required: true, unique: true },
email: { type: String, required: true, unique: true, lowercase: true, trim: true },
```

The deletedAt field would benefit from an explicit index for the
softDelete plugin's filter, but that's a Phase 2.5 / Phase 7 consideration.

---

### IN-06: `serialize.ts`'s `looksLikeObjectId` accepts any object with a `toHexString` method — duck-typing false-positive risk for app objects that happen to define a `toHexString`

**File:** `src/services/serialize.ts:17-22`
**Issue:**
```ts
function looksLikeObjectId(value: object): boolean {
    return (
        typeof (value as { toHexString?: unknown }).toHexString === "function" ||
        (value as { _bsontype?: unknown })._bsontype === "ObjectId"
    );
}
```

In practice `toHexString` is rare outside of BSON types — `Buffer` has it
(returns a hex string of the buffer contents), `Decimal128` does not,
ObjectId does. So `Buffer` values get serialized to hex strings via this
path, which may or may not be desired. The prompt explicitly raised this:
"what if a non-ObjectId object happens to have a toHexString method? False
positive risk?"

The duck-type also matches user-land classes that define `toHexString`.
This is uncommon but possible — e.g., a `Color { toHexString() }` class for
rendering hex color strings. Such an object would be flattened to its hex
string by `serialize()`, losing structure.

The risk is **low** because:
- `_bsontype === "ObjectId"` is a strong positive signal (BSON-specific).
- The OR with `toHexString` is needed to be tolerant of bson < 6.x
  versions that don't set `_bsontype`.
- App code can avoid the false positive by not naming methods
  `toHexString` outside of BSON-like wrappers.

But the failure mode (data loss → flattening to string) is severe enough to
warrant a tighter check. Two-of-two duck-typing reduces false positives
substantially:

**Fix:**
```ts
function looksLikeObjectId(value: object): boolean {
    // Both signals together — too coincidental to be a false positive in practice.
    const hasToHexString = typeof (value as { toHexString?: unknown }).toHexString === "function";
    const isBsonObjectId = (value as { _bsontype?: unknown })._bsontype === "ObjectId";
    return isBsonObjectId || (hasToHexString && typeof (value as { toString?: unknown }).toString === "function" && (value as { id?: unknown }).id instanceof Uint8Array);
    // The `id instanceof Uint8Array` is ObjectId's internal byte representation —
    // a strong-enough signal that no user-land class will have it by accident.
}
```

Less aggressive alternative: rely on the `OR _bsontype === "ObjectId"` and
accept the duck-type fallback ONLY when `_bsontype` is missing AND the
value is the size of an ObjectId (24-char hex string from `toString()`).
The current code is acceptable for v1 — the false-positive risk is
documented in the JSDoc — but if a consumer project hits this, the fix is
"detect more signals."

---

## Files Reviewed

- `src/services/exception.ts` — clean (Phase 1 fixes retained; new `DB_URI_REQUIRED` enum entry is correct)
- `src/services/safe.ts` — WARNING on log-secret-leak via Error wrapping (WR-06); masking heuristic itself is correct and well-documented
- `src/services/serialize.ts` — BLOCKING on cycle-guard false positive (CR-02); INFO on `looksLikeObjectId` duck-type strictness (IN-06)
- `src/modules/database/index.ts` — clean (re-export preserves API)
- `src/modules/database/collection.ts` — clean (leaf with no imports)
- `src/modules/database/connect.ts` — clean (globalThis cache, fail-fast on missing URI, `bufferCommands: false`)
- `src/modules/database/helpers/define-model.ts` — WARNING on cyclic import bypass (WR-03)
- `src/modules/database/plugins/auto-increment.ts` — WARNING on string literal `counters` (WR-02, WR-07); INFO on gap behavior (IN-02)
- `src/modules/database/plugins/soft-delete.ts` — WARNING on incomplete hook list (WR-01)
- `src/modules/database/constants/nanoid.ts` — clean
- `src/modules/database/types/common.ts` — clean (DBCommonID/CommonID split is well-typed)
- `src/modules/database/users/model.ts` — INFO on redundant `index: true` (IN-05); BLOCKING on case-sensitivity feeds into CR-03
- `src/modules/database/users/types.ts` — clean
- `src/modules/database/users/populates/with-user.ts` — WARNING on cyclic import (WR-03); WARNING on FullUser re-export workaround (WR-08); XOR enforcement is correct
- `src/modules/session/server/actions.ts` — BLOCKING on signUp Document leak (CR-01); BLOCKING on case-sensitivity (CR-03); INFO on signOut placeholder (IN-04)
- `src/modules/session/types/user.ts` — clean (import path update is consistent)
- `scripts/seed.ts` — WARNING on missing NODE_ENV guard (WR-05)
- `scripts/check-foundations.ts` — INFO on missing E11000 coverage (IN-03); existing assertions correctly verify masking + cycle for self-cycles
- `docker-compose.yml` — WARNING on `host.docker.internal` Linux portability (WR-04)
- `.env.example` — clean
- `.gitignore` — clean
- `package.json` — clean

---

_Reviewed: 2026-05-22_
_Reviewer: Claude Opus 4.7 (gsd-code-reviewer)_
_Depth: deep_
