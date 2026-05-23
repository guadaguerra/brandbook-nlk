---
phase: 02
plan: 08
subsystem: database
tags: [user-model, schema, mongoose, populates, with-user, db-registry, defineModel-consumer, cycle-fix]
dependency-graph:
  requires: ["02-01", "02-04", "02-05", "02-06"]
  provides: ["UserModel", "withUser", "WithUser<Path, T>", "db.Users as Model<DBUser>", "BasicUser", "FullUser", "DBCollection (leaf-extracted)"]
  affects: ["session/server/actions.ts (shimmed until 02-09)", "session/types/user.ts (import path migrated)", "database/index.ts (registry swap)", "database/types/common.ts (legacy aliases removed)"]
tech-stack:
  added: []
  patterns:
    - "Per-collection folder (users/) with model.ts + types.ts + populates/ — the convention future models clone (D-13)"
    - "Schema<DBUser> explicit single generic — type is source of truth, schema respects it (D-15)"
    - "pre('validate') hook for uid generation — runs at validate/save, keeps schema literal clean (D-32)"
    - "Plugin chain order autoIncrement → softDelete → timestamps (option) — fixed per D-32"
    - "toJSON.transform stripping _id/__v/password — defense-in-depth with serialize.ts + User type Omit"
    - "Populates helper withUser({ path, variant | select }) with XOR discriminated union — D-16..D-21"
    - "VARIANT_SELECTS inline in helper (D-19) — model-local data, not in module-wide constants/"
    - "Leaf-extracted DBCollection enum to break index.ts ↔ users/model.ts cycle (deviation Rule 1)"
key-files:
  created:
    - src/modules/database/users/types.ts
    - src/modules/database/users/model.ts
    - src/modules/database/users/populates/with-user.ts
    - src/modules/database/collection.ts
  modified:
    - src/modules/database/index.ts
    - src/modules/database/users/populates/index.ts
    - src/modules/database/types/common.ts
    - src/modules/session/server/actions.ts
    - src/modules/session/types/user.ts
  deleted:
    - src/modules/database/models/user.ts
    - src/modules/database/types/user.ts
decisions:
  - "Extract DBCollection enum to leaf src/modules/database/collection.ts to break the index.ts ↔ users/model.ts circular import (Bun ESM evaluation; surfaced via scripts/check-foundations.ts which loads database/index.ts at top-level). index.ts re-exports DBCollection from ./collection preserving the public API import { DBCollection } from '@/modules/database'. New convention: any database model that references DBCollection.X at module-eval time MUST import from ../collection (relative leaf), not from @/modules/database (which would re-create the cycle)."
  - "session/actions.ts uses 6 `@ts-expect-error — fixed by plan 02-09 (Mongoose async migration)` shims to keep tsc green while the body still uses Array methods (.find, .some, .push, .length, manual id/uid/timestamps) against a Mongoose Model. Plan 02-09 removes ALL shims atomically when it rewrites the body to Mongoose async."
  - "session/types/user.ts updated as part of this plan (not enumerated in plan files_modified) — it imports DBUser via @/modules/database/types/user which we deleted; Rule 1 fix to keep build green. Path migrated to @/modules/database/users/types with `import type`."
metrics:
  duration: "~8min"
  completed: "2026-05-23"
---

# Phase 02 Plan 08: User Model and DB Registry Summary

**One-liner:** Mongoose `UserModel` with explicit `Schema<DBUser>` + plugin chain + populate helper landed; `db.Users` swapped from mock array to `Model<DBUser>`; mock files deleted; cycle hazard between `index.ts` and `users/model.ts` resolved by extracting `DBCollection` enum to a leaf file.

## Objective

This was the biggest plan of Phase 2. It landed the real `UserModel` + populate helper, swapped the mock array in the `db` registry for the real Mongoose `Model<DBUser>`, deleted the two doomed mock files, and removed the legacy aliases that plan 02-04 created to keep wave 1 → wave 3 inter-build green. Plan 02-09 will follow to migrate the session/actions.ts body from Array methods to Mongoose async (removing the 6 `@ts-expect-error` shims this plan added).

## Files

### Created (4)

| File | Purpose |
|------|---------|
| `src/modules/database/users/types.ts` | `DBUser` (intersection of `DBCommonID & DBCommonMetadata & DBCommonEnable & {...}`), `User = Omit<DBUser, "_id" \| "password">`, `BasicUser = Pick<User, "uid" \| "id" \| "name" \| "avatar">`, `FullUser = User` |
| `src/modules/database/users/model.ts` | `Schema<DBUser>` (uid/name/email/password/avatar/isEnabled/deletedAt) + `timestamps: true` + `collection: DBCollection.USERS` + `toJSON.transform` stripping `_id`/`__v`/`password` + `pre("validate")` uid hook + plugin chain (`autoIncrement` → `softDelete`) + `UserModel = defineModel<DBUser>(...)` export |
| `src/modules/database/users/populates/with-user.ts` | `withUser({ path, variant \| select })` returning `PopulateOptions`; `WithUser<Path, T = BasicUser>` type helper; `VARIANT_SELECTS` inline (basic: `{uid:1, id:1, name:1, avatar:1}`, full: `{password:0}`); `FullUser` re-exported for public API surface |
| `src/modules/database/collection.ts` | Leaf-extracted `DBCollection` enum (cycle-fix deviation). Re-exported from `index.ts` to preserve public API |

### Modified (5)

| File | Change |
|------|--------|
| `src/modules/database/index.ts` | `UserModel` imported from `./users/model` (was `./models/user`); `DBCollection` re-exported from `./collection`; `db.Users` is now `Model<DBUser>`; JSDoc en español on both exports |
| `src/modules/database/users/populates/index.ts` | Placeholder (`export {};`) replaced with `export * from "./with-user"` |
| `src/modules/database/types/common.ts` | Legacy aliases `CommonMetadata = DBCommonMetadata` and `CommonEnable = DBCommonEnable` removed (plan 02-04's wave-1 → wave-3 shim is no longer needed). `DBCommonID`/`CommonID`/`DBCommonMetadata`/`DBCommonEnable` preserved |
| `src/modules/session/server/actions.ts` | Import path: `import type { DBUser } from "@/modules/database/users/types"` (was non-type import from old path). 6 `@ts-expect-error — fixed by plan 02-09 (Mongoose async migration)` shims added at lines 20, 23, 27, 43, 47, 60 — body still uses Array methods against a Mongoose Model |
| `src/modules/session/types/user.ts` | Import path migrated from `@/modules/database/types/user` to `@/modules/database/users/types` (Rule 1 fix — this file was not enumerated in the plan but is broken by the type/user.ts deletion) |

### Deleted (2)

| File | Reason |
|------|--------|
| `src/modules/database/models/user.ts` | Mock array (`UserModel: DBUser[]`) replaced by real Mongoose Model in `users/model.ts`. Empty `models/` directory removed |
| `src/modules/database/types/user.ts` | Type relocated to `users/types.ts` with the new DBUser shape (DB-prefixed primitives) |

## Decisions Made

### D-1: Extract `DBCollection` enum to a leaf file to break circular import (deviation Rule 1)

The plan's pattern `users/model.ts` imports `DBCollection` from `@/modules/database` (= `database/index.ts`), but `database/index.ts` imports `UserModel` from `./users/model`. Under Bun ESM evaluation (used by `scripts/check-foundations.ts`), this circular path left `DBCollection` undefined at module-eval time when `users/model.ts` tried to read `DBCollection.USERS` in the schema definition body. The build (Next/Turbopack) tolerated the cycle, but the smoke check threw `TypeError: undefined is not an object (evaluating 'DBCollection.USERS')`.

Fix: extract the enum to `src/modules/database/collection.ts` (a leaf with zero cross-imports). `index.ts` re-exports it preserving the public API surface (`import { DBCollection } from "@/modules/database"` still works for consumers). `users/model.ts` imports `DBCollection` via `"../collection"` to bypass the cycle. New repo convention: any database model that references `DBCollection.X` at module-eval time MUST import from `../collection` (relative leaf), not from `@/modules/database`.

Other consumers verified cycle-safe:
- `helpers/define-model.ts` imports `DBCollection` only as a TYPE parameter (erased at runtime) → no cycle hazard
- `users/populates/with-user.ts` uses `DBCollection.USERS` inside a function body (not at module-eval time) → no cycle hazard

### D-2: 6 `@ts-expect-error` shims in session/actions.ts (planned escape valve)

The plan's Task 4 documents the shim approach as the v1 escape valve: with the registry swap making `db.Users` a Mongoose `Model<DBUser>`, the legacy body using `db.Users.find((u) => ...)`, `.some(...)`, `.push(user)`, and a manually-constructed `DBUser` literal no longer typechecks. The plan explicitly authorizes adding `// @ts-expect-error — fixed by plan 02-09 (Mongoose async migration)` shims to maintain the phase-end invariant (D-06: build green) until plan 02-09 rewrites the body atomically.

Six shims landed at lines 20 (`.find`), 23 (`user.password` on the Query), 27 (`return { user, ... }`), 43 (`.some`), 47 (the object literal missing `_id` for `DBUser`), 60 (`.push`). Plan 02-09's first task removes ALL shims by `grep -n '@ts-expect-error.*plan 02-09' src/modules/session/server/actions.ts` and replacing each block with the Mongoose async equivalent.

### D-3: Relative import path correction in users/types.ts (deviation Rule 1)

The plan's `<action>` block specified `import type { ... } from "../../types/common"` (two levels up). From `src/modules/database/users/types.ts`, `../..` resolves to `src/modules/`, which has no `types/common.ts`. The correct path is `../types/common` (one level up to `database/`, then into `types/`). Fixed at write time.

## Verification

All four phase-end gate commands exit 0:

| Command | Result |
|---------|--------|
| `npx tsc --noEmit` | exit 0 |
| `bun lint` | exit 0 (only pre-existing v5→v6 boundaries deprecation warnings — Phase 1 known issue) |
| `bun run check:foundations` | 25/25 invariants pass (including `DBCollection.USERS === "users"`) |
| `bun run build` | `✓ Compiled successfully`, all 4 static pages generated, Proxy middleware registered |

Runtime smoke: `bun -e "import('./src/modules/database').then(m => process.stdout.write([m.DBCollection.USERS, typeof m.db.Users.findOne].join('+') + '\n'))"` prints `users+function` — confirms the swap (`UserModel.findOne` is a Mongoose Model method, not an Array method).

## Plugin Chain Order Confirmation

```ts
userSchema.plugin(autoIncrement, { collectionName: DBCollection.USERS });
userSchema.plugin(softDelete);
```

Order per D-32: `autoIncrement` (adds `id: number` via `schema.add(...)` + `pre("save")` hook with atomic counter increment) → `softDelete` (injects `deletedAt: null` filter in find/findOne/findOneAndUpdate/countDocuments unless `setOptions({ includeSoftDeleted: true })`). Schema option `timestamps: true` is applied by Mongoose itself (auto-managed `createdAt` + `updatedAt`).

## Schema Fields, Indexes, Security Normalizations

| Field | Type | Options | Notes |
|-------|------|---------|-------|
| `uid` | String | required, unique, index | Generated via `pre("validate")` + `nanoid(NANOID_SIZE)` when missing |
| `id` | Number | (added by `autoIncrement` plugin) unique, index | Atomic increment via `counters` collection |
| `name` | String | required, trim | |
| `email` | String | required, unique, lowercase, trim, index | Case-variance enumeration prevention (T-02-08-04) |
| `password` | String | required | Plaintext v1; Phase 8 introduces argon2id |
| `avatar` | String | default null | Nullable until user uploads |
| `isEnabled` | Boolean | default true | |
| `deletedAt` | Date | default null | Soft-delete sentinel (filtered by `softDelete` plugin) |
| `createdAt` | Date | (managed by `timestamps: true`) | |
| `updatedAt` | Date | (managed by `timestamps: true`) | |
| `__v` | (versionKey) | explicit `"__v"` | Stripped by `toJSON.transform` |

`toJSON.transform` removes `_id`, `__v`, `password` on serialization (defense-in-depth with `serialize.ts` `omitedKeys` and the `User` type's `Omit<DBUser, "_id" | "password">`).

## `db.Users` Underlying Type Before/After

| State | Type | Methods |
|-------|------|---------|
| Before (plan 02-08) | `DBUser[]` (mock array) | Array methods: `.find`, `.some`, `.push`, `.length`, `.map`, etc. |
| After (plan 02-08) | `Model<DBUser>` (Mongoose) | Model methods: `.findOne`, `.exists`, `.create`, `.findOneAndUpdate`, `.find`, `.countDocuments`, etc. |

Public name `db.Users` unchanged. Consumers (session/actions.ts) shimmed until plan 02-09 rewrites the body.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Wrong relative import path in plan literal for users/types.ts**
- **Found during:** Task 1
- **Issue:** Plan said `import type { ... } from "../../types/common"` but `../..` from `users/types.ts` resolves to `src/modules/`, not `src/modules/database/`. The correct path is `../types/common` (one level up).
- **Fix:** Used `../types/common` in the import statement.
- **Files modified:** `src/modules/database/users/types.ts`
- **Commit:** `fefb563`

**2. [Rule 1 - Bug] Circular import between `database/index.ts` and `users/model.ts`**
- **Found during:** Task 5 verification (`bun run check:foundations` threw `TypeError: undefined is not an object (evaluating 'DBCollection.USERS')`)
- **Issue:** `database/index.ts` imports `UserModel` from `./users/model` (top-level); `users/model.ts` imports `DBCollection` from `@/modules/database` (= same `index.ts`) and reads `DBCollection.USERS` at module-eval time inside the `new Schema<DBUser>(...)` call. Bun ESM evaluation surfaces this cycle as `DBCollection` undefined when `users/model.ts` is loaded as part of `index.ts`'s initialization.
- **Fix:** Extracted `DBCollection` enum to `src/modules/database/collection.ts` (a leaf file with zero cross-imports). `index.ts` re-exports it preserving the public API. `users/model.ts` imports `DBCollection` from the relative `../collection` path to bypass the cycle.
- **Files modified:** `src/modules/database/index.ts` (re-export shape), `src/modules/database/users/model.ts` (import path), `src/modules/database/collection.ts` (new file)
- **Commit:** `dfaba8b`
- **New repo convention captured:** any database model that references `DBCollection.X` at module-eval time MUST import from `../collection` (relative leaf), not from `@/modules/database` (which would re-create the cycle). Models that only use `DBCollection` as a TYPE parameter (erased) or inside function bodies (lazy-evaluated) can keep using the alias path.

**3. [Rule 1 - Bug] `session/types/user.ts` broken by `database/types/user.ts` deletion**
- **Found during:** Task 4 verification (tsc reported `Cannot find module '@/modules/database/types/user'`)
- **Issue:** `src/modules/session/types/user.ts` imports `DBUser` from `@/modules/database/types/user` which was deleted in this plan. Not enumerated in the plan's `files_modified` but blocking the build.
- **Fix:** Updated import path to `@/modules/database/users/types` with `import type` (it's used only as a type annotation).
- **Files modified:** `src/modules/session/types/user.ts`
- **Commit:** `ed1228f`

### Planned Shims (documented in plan Task 4 as the v1 escape valve)

The plan explicitly authorizes adding `// @ts-expect-error — fixed by plan 02-09 (Mongoose async migration)` shims in `session/actions.ts` to maintain the phase-end build green invariant until plan 02-09 rewrites the body atomically. Six shims landed (lines 20, 23, 27, 43, 47, 60). These are NOT deviations — they are the documented mechanism.

## Known Stubs

None. The schema, model, populate helper, and registry are all real (not placeholder). The shims in `session/actions.ts` are tracked deviations bound to plan 02-09.

## Threat Flags

None new. All threats from the plan's `<threat_model>` (T-02-08-01 through T-02-08-12) are addressed by the schema's `toJSON.transform`, `VARIANT_SELECTS`, `email lowercase+unique+trim`, and the layered defense (schema + serialize + types). No new attack surface introduced.

## Self-Check

### Files exist
- src/modules/database/users/types.ts → FOUND
- src/modules/database/users/model.ts → FOUND
- src/modules/database/users/populates/with-user.ts → FOUND
- src/modules/database/users/populates/index.ts → FOUND (modified from placeholder)
- src/modules/database/collection.ts → FOUND
- src/modules/database/index.ts → FOUND (modified)
- src/modules/database/types/common.ts → FOUND (modified, legacy aliases removed)
- src/modules/session/server/actions.ts → FOUND (modified)
- src/modules/session/types/user.ts → FOUND (modified)

### Files deleted
- src/modules/database/models/user.ts → DELETED
- src/modules/database/types/user.ts → DELETED
- src/modules/database/models/ (directory) → DELETED (empty)

### Commits
- fefb563 (Task 1) → FOUND
- 3be347b (Task 2) → FOUND
- a5cf81e (Task 3) → FOUND
- dfaba8b (Task 5 + cycle fix) → FOUND
- ed1228f (Task 4 — deletions + shims) → FOUND

## Self-Check: PASSED
