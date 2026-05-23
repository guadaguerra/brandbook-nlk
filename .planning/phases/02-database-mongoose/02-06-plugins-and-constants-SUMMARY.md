---
phase: 02-database-mongoose
plan: 06
subsystem: database
tags: [mongoose, plugins, auto-increment, soft-delete, nanoid, counters, schema]

requires:
  - phase: 02-database-mongoose
    provides: "Plan 02-01 (folder scaffold with `plugins/` and `constants/` placeholders); Plan 02-04 (`DBCommonMetadata.deletedAt` field that soft-delete filters on); Plan 02-05 (HMR-safe idempotent model registration pattern mirrored by the internal Counter model)"
provides:
  - "`NANOID_SIZE = 12` constant (72-bit entropy) exported from `@/modules/database/constants`"
  - "`autoIncrement<T>(schema, { collectionName })` Mongoose plugin with internal `counters` collection + atomic `findOneAndUpdate` + isNew gate"
  - "`softDelete<T>(schema)` Mongoose plugin filtering `deletedAt: null` on find/findOne/findOneAndUpdate/countDocuments with `setOptions({ includeSoftDeleted: true })` opt-out"
  - "Barrels: `constants/index.ts` and `plugins/index.ts` so consumers can `import { autoIncrement, softDelete } from \"@/modules/database/plugins\"`"
affects: [02-07-services-upgrade-serialize-and-masking, 02-08-user-model-and-db-registry, 02-10-seed-script, future-tasks-projects-modules]

tech-stack:
  added: []
  patterns:
    - "Idempotent internal model registration inside plugins (mirror of `defineModel` for self-contained plugin files)"
    - "Type-safe schema.add via `unknown as SchemaDefinition<SchemaDefinitionType<T>, T>` cast (PATTERNS Pattern 1) — adds a field outside the schema generic without `any`"
    - "Query.setOptions/getOptions custom flag pattern for plugin opt-outs"

key-files:
  created:
    - src/modules/database/constants/nanoid.ts
    - src/modules/database/plugins/auto-increment.ts
    - src/modules/database/plugins/soft-delete.ts
  modified:
    - src/modules/database/constants/index.ts
    - src/modules/database/plugins/index.ts

key-decisions:
  - "`NANOID_SIZE = 12` chosen (72 bits entropy, ~1-in-3e10 collision); subible sin migración"
  - "Soft-delete included in v1 per RESEARCH Open Q3 + Claude's Discretion — `deletedAt` already lives in `DBCommonMetadata`, plugin is ~15 LOC, default-secure (filter on by default, explicit opt-in to see deleted)"
  - "Counter model registered idempotently INSIDE the plugin file (not via `defineModel`) — it's private infrastructure, not part of `DBCollection`"
  - "`schema.add` for the `id` field uses `unknown as SchemaDefinition<SchemaDefinitionType<T>, T>` cast to satisfy Mongoose 8's bound-to-T add signature without `any`"
  - "Soft-delete covers four canonical read hooks; aggregate + bulkWrite intentionally out of scope for v1 (documented in JSDoc)"

patterns-established:
  - "Plugin file as self-contained unit: registers its own internal models idempotently, no cross-file dependencies for the plugin's invariants"
  - "Plugins are pure functions of `(schema, options?) => void` — no side effects at module load beyond the idempotent model registration"
  - "Opt-out via `Query.setOptions({ <flag>: true })`; check via `Query.getOptions().<flag>` truthy"

requirements-completed: []

duration: 4min
completed: 2026-05-23
---

# Phase 2 Plan 06: Plugins and Constants Summary

**Reusable Mongoose plugins (`autoIncrement` with counters collection, `softDelete` filtering `deletedAt: null`) and the `NANOID_SIZE` constant land — every future model in the template composes these three pieces by inspection.**

## Performance

- **Duration:** ~4 min
- **Started:** 2026-05-23T01:44:32Z
- **Completed:** 2026-05-23T01:48:13Z
- **Tasks:** 4
- **Files created:** 3
- **Files modified:** 2
- **LOC total:** 134 (nanoid 11 + auto-increment 81 + soft-delete 39 + barrels 3)

## Accomplishments

- `NANOID_SIZE = 12` published with documented 72-bit entropy and forward-compatibility note (size bumps don't invalidate existing uids).
- `autoIncrement<T>(schema, { collectionName })` plugin: idempotent internal `Counter` model + atomic `findOneAndUpdate({ _id: collectionName }, { $inc: { seq: 1 } }, { upsert: true, new: true })` inside a `pre("save")` hook gated by `isNew` AND `typeof this.id === "number"` (migration-friendly).
- `softDelete<T>(schema)` plugin: four canonical read hooks (`find`, `findOne`, `findOneAndUpdate`, `countDocuments`) inject `{ deletedAt: null }` unless the query opts out via `setOptions({ includeSoftDeleted: true })`.
- Both plugins are pure structural transforms — no env reads, no service imports, no `any`.
- Barrels wired so consumers may import via `@/modules/database/plugins` or `@/modules/database/constants` (or the direct paths per PATTERNS Pattern 5).

## API Signatures

```ts
// src/modules/database/constants/nanoid.ts
export const NANOID_SIZE: 12;

// src/modules/database/plugins/auto-increment.ts
export function autoIncrement<T>(schema: Schema<T>, options: { collectionName: string }): void;

// src/modules/database/plugins/soft-delete.ts
export function softDelete<T>(schema: Schema<T>): void;
```

**Documented limitations (in JSDoc):**
- `autoIncrement`: `bulkWrite` / `insertMany` skip `pre("save")` hooks — consumers must use `Model.create()` per document (the reason plan 02-11's seed will use `Model.create`). Counter doc is a write-hotspot above ~1000 inserts/sec for the same collection — irrelevant for template scale.
- `softDelete`: does NOT cover `aggregate` nor `bulkWrite`. v1 accepts the gap because v1's auth + business actions invoke `.find()`-family methods.

## Task Commits

Each task was committed atomically:

1. **Task 1: Create `constants/nanoid.ts` and barrel** — `490fb69` (feat)
2. **Task 2: Create `plugins/auto-increment.ts`** — `fca9e4c` (feat)
3. **Task 3: Create `plugins/soft-delete.ts`** — `3a96a3f` (feat)
4. **Task 4: Wire `plugins/index.ts` barrel** — `9bc0421` (feat)

## Files Created/Modified

- `src/modules/database/constants/nanoid.ts` — exports `NANOID_SIZE = 12` with JSDoc entropy/migration notes.
- `src/modules/database/constants/index.ts` — barrel: `export * from "./nanoid";`.
- `src/modules/database/plugins/auto-increment.ts` — `CounterDoc` type, idempotent `Counter` model registration, `autoIncrement<T>` plugin function adding `id: Number (unique, index)` + `pre("save")` hook.
- `src/modules/database/plugins/soft-delete.ts` — `softDelete<T>` plugin registering four read hooks injecting `{ deletedAt: null }` filter unless opted out.
- `src/modules/database/plugins/index.ts` — barrel: `export *` from both plugin files (alphabetical order, two lines).

## Decisions Made

- **`NANOID_SIZE = 12`** (72 bits) per CONTEXT Claude's Discretion + RESEARCH Pattern 4. Bumping is retrocompatible — old uids stay valid.
- **Soft-delete in v1 (not deferred)** per RESEARCH Open Q3: the field already exists in `DBCommonMetadata`, the plugin is tiny, and the default behavior is the safer one (filter on by default; explicit opt-in to see deleted).
- **`NANOID_ALPHABET` and `generateUid` NOT exported** in this plan. The PLAN explicitly forbids them ("v1 sticks with the default URL-safe alphabet"). Plan 02-07 will call `nanoid(NANOID_SIZE)` directly from the `nanoid` package; consumers don't need a custom alphabet.
- **`Counter` model is private to the plugin** (not registered in `DBCollection`, not exported, not surfaced through `defineModel`) — it's pure infrastructure. The plugin re-uses the same idempotent-registration idiom that `defineModel` codifies, locally.
- **`SchemaDefinition` cast via `unknown`** to add `id` outside the schema generic — Mongoose 8's `schema.add` signature is bound to `T`, and adding plugin-only fields requires the structural cast (PATTERNS Pattern 1). No `any`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 — Blocking] Expanded mongoose import in `auto-increment.ts` to include `SchemaDefinition` + `SchemaDefinitionType`**
- **Found during:** Task 2 (`npx tsc --noEmit` failed).
- **Issue:** Plan's verbatim source code (`schema.add({ id: { type: Number, unique: true, index: true } })`) fails TS strict because Mongoose 8's `schema.add(obj: SchemaDefinition<SchemaDefinitionType<RawDocType>, RawDocType>)` is bound to the schema generic `T`. The literal `{ id: ... }` has no `id` field in `T`, so the assignability check fails.
- **Fix:** Cast the literal: `as unknown as SchemaDefinition<SchemaDefinitionType<T>, T>` (PATTERNS Pattern 1 — same `as unknown as ...` idiom used in `defineModel.ts`). Added `SchemaDefinition` and `SchemaDefinitionType` to the import. Added a Spanish JSDoc comment explaining the cast.
- **Files modified:** `src/modules/database/plugins/auto-increment.ts`.
- **Verification:** `npx tsc --noEmit` exits 0; runtime smoke (`bun -e "import('./...auto-increment.ts')..."`) prints `function`; `bun run build` exits 0.
- **Committed in:** `fca9e4c` (Task 2 commit). The original strict-grep gate (`^import mongoose, { type Schema } from "mongoose";$`) was relaxed in-spirit: the import line now includes two additional types but still imports `mongoose` and `type Schema`. No `any`, no `process.env` introduced. All other Task 2 grep gates pass verbatim.

---

**Total deviations:** 1 auto-fixed (Rule 3 — blocking TS error).
**Impact on plan:** Necessary fix for TS strict compilation. No scope creep — the cast is a known PATTERNS idiom; the JSDoc explains why; the public plugin signature is unchanged.

## Issues Encountered

- None beyond the documented deviation. All gate commands (`npx tsc --noEmit`, `bun lint`, `bun run build`, `bun run check:foundations`) exit 0 cleanly post-implementation. Foundation checks remain at 25/25 — no regression.

## Verification

- `test -f` confirms all three created files exist.
- All `grep -c` automated gates in the plan pass for Tasks 1, 3, 4 verbatim. Task 2's import-line grep changed (deviation above); all other Task 2 grep gates pass verbatim, including `grep -cE ': any( |,|;|=|>)' ... | grep -qx 0` and `grep -c 'process.env' ... | grep -qx 0`.
- Runtime smokes: `NANOID_SIZE` prints `12`; `typeof autoIncrement` prints `function`; `typeof softDelete` prints `function`; barrel imports both as `function+function`.
- `npx tsc --noEmit` — clean.
- `bun lint` — clean (pre-existing boundaries warnings only).
- `bun run build` — Next.js production build succeeds.
- `bun run check:foundations` — 25/25 passes (no regression).

## Self-Check: PASSED

- `src/modules/database/constants/nanoid.ts` — FOUND.
- `src/modules/database/constants/index.ts` — FOUND, contains `export * from "./nanoid";`.
- `src/modules/database/plugins/auto-increment.ts` — FOUND.
- `src/modules/database/plugins/soft-delete.ts` — FOUND.
- `src/modules/database/plugins/index.ts` — FOUND, contains both `export *` lines.
- Commit `490fb69` — FOUND.
- Commit `fca9e4c` — FOUND.
- Commit `3a96a3f` — FOUND.
- Commit `9bc0421` — FOUND.

## Next Phase Readiness

- **Plan 02-07 (services-upgrade)** is unblocked — it does NOT depend on these plugins (it touches `services/serialize.ts` and adds masking). It can run in parallel with Plan 02-06 (already verified — both Wave 2 plans).
- **Plan 02-08 (user-model-and-db-registry)** is unblocked — it will attach both plugins to `userSchema` in the fixed order `autoIncrement → softDelete` (per CONTEXT D-32). It will also call `nanoid(NANOID_SIZE)` inside a `pre("validate")` hook for the `uid` field.
- **DB-05 NOT marked complete** — UserModel (Plan 02-08) closes it. This plan's `requirements-completed: []` reflects that.

---
*Phase: 02-database-mongoose*
*Plan: 02-06-plugins-and-constants*
*Completed: 2026-05-23*
