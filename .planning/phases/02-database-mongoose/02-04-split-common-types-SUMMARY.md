---
phase: 02-database-mongoose
plan: 04
subsystem: database
tags: [types, db-common-id, common-id, db-common-metadata, db-common-enable, mongoose, types-objectid, pick-utility, server-vs-client, pitfall-a]

# Dependency graph
requires:
  - phase: 02-database-mongoose
    provides: "Plan 02-01 installed `mongoose@^8.23.1` — `Types.ObjectId` typings are now resolvable from `mongoose`."
provides:
  - "`DBCommonID = { _id: Types.ObjectId; uid: string; id: number }` — server-side ID shape (the `_id` is never allowed to cross to the client)."
  - "`CommonID = Pick<DBCommonID, \"uid\" | \"id\">` — canonical client-facing ID projection (Pick is the structural enforcement of the trust boundary)."
  - "`DBCommonMetadata` with `updatedAt: Date` (non-null per Pitfall A) + `createdAt: Date` + `deletedAt: Date | null`."
  - "`DBCommonEnable = { isEnabled: boolean }` — renamed from `CommonEnable` for DB-prefix symmetry."
  - "Two legacy aliases (`CommonMetadata = DBCommonMetadata`, `CommonEnable = DBCommonEnable`) that keep `src/modules/database/types/user.ts` (Phase 1 mock) compiling until Plan 02-07 deletes the mock."
affects: ["02-05-connect-and-define-model", "02-06-plugins-and-constants", "02-07-services-upgrade-serialize-and-masking", "02-08-user-model-and-db-registry", "02-09-migrate-session-actions"]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "DB-prefixed server type + non-prefixed client projection via `Pick<DBT, ...>` is the canonical trust-boundary pattern for every entity going forward (Users now, plus any future collection)."
    - "`import type { Types } from \"mongoose\"` — type-only imports of mongoose are erased at compile time; safe to use inside `database/` types without ANY runtime/bundle impact."
    - "Inter-wave legacy aliases as a compile-clean bridge: when a refactor splits across waves, keep `export type Old = New;` aliases in the source file until the consumer migration lands, then delete in a later plan."

key-files:
  created: []
  modified:
    - "src/modules/database/types/common.ts — full rewrite: `Types`-typed `DBCommonID`, `CommonID` Pick projection, `DBCommonMetadata` (updatedAt non-null), `DBCommonEnable`, plus two legacy aliases."

key-decisions:
  - "Kept the two legacy aliases (`CommonMetadata`, `CommonEnable`) in `common.ts` for the lifetime of Waves 1+2 — explicit decision, documented inline in JSDoc, with the removal scheduled for Plan 02-07. Wave-cross legacy aliases are now a sanctioned pattern for this codebase."
  - "Applied Pitfall A from RESEARCH § Pattern 5: `updatedAt` is `Date` not `Date | null` because Mongoose `timestamps: true` sets it on every save. The pre-existing `Date | null` shape was lying to consumers — fix is structural (no runtime change because no documents existed yet)."
  - "`CommonID` is now `Pick<DBCommonID, \"uid\" | \"id\">` (one-line projection) rather than a parallel duplicated definition — the structural relationship between client and server ID shapes is enforced at the type level. Adding `_id` to `CommonID` would require modifying the explicit Pick keys, making it a flagged code-review event (mitigates T-02-04-02)."
  - "`Types.ObjectId` is imported as a TYPE-only from mongoose. Runtime bundle is unchanged (verified by `bun run build` exit 0 with no new asset). The `database/` module is the only place outside `scripts/` and `seed` allowed to import mongoose per `eslint-plugin-boundaries` infra-bucket config (Plan 01-07)."

patterns-established:
  - "Pattern A: DB-prefixed server type with `_id: Types.ObjectId` + client projection via `Pick<DBT, ...>`. Future entities (sessions, tasks, projects, …) MUST follow the same shape: define `DBXyzID` first, then `XyzID = Pick<DBXyzID, ...>`."
  - "Pattern B: Mongoose `timestamps: true` semantics codified in types — `createdAt: Date` and `updatedAt: Date` are always non-null. JSDoc explicitly cites Pitfall A for the audit trail."
  - "Pattern C: Wave-cross legacy aliases. When a refactor would break compile state between waves, the refactor plan owns BOTH the new types AND a `export type Old = New;` alias block whose lifetime is documented in JSDoc (`NO usar en código nuevo; eliminado por plan XX-YY`). The removal plan deletes the alias atomically with the last consumer."

requirements-completed: []

# Metrics
duration: ~2min
completed: 2026-05-23
---

# Phase 02 Plan 04: Split Common Types Summary

**Split `src/modules/database/types/common.ts` into DB-prefixed server-side types (`DBCommonID` with `_id: Types.ObjectId`) and the `Pick`-derived client-facing `CommonID`, fixing Pitfall A's `updatedAt: Date | null → Date`, and added wave-cross legacy aliases that keep `types/user.ts` compiling until Plan 02-07 deletes the Phase 1 mock.**

## Performance

- **Duration:** ~2 min
- **Started:** 2026-05-23T01:29:47Z
- **Completed:** 2026-05-23T01:31:00Z (approx)
- **Tasks:** 1
- **Files modified:** 1

## Accomplishments

- **Trust boundary codified at the type level.** `DBCommonID` (server, with `_id: Types.ObjectId`) and `CommonID = Pick<DBCommonID, "uid" | "id">` (client, no `_id`). The structural `Pick` makes `_id`-leaks a flagged code-review event (mitigates T-02-04-02). Defense-in-depth: Plan 02-07's schema `toJSON` and Plan 02-08's `serialize.ts` upgrade will add the runtime-strip layers.
- **Pitfall A resolved.** `updatedAt: Date | null → Date` with a JSDoc comment citing the pitfall. Mongoose `timestamps: true` always populates the field; the old `Date | null` shape lied to consumers and would have forced needless null-checks across the codebase.
- **DB-prefix symmetry restored.** `CommonEnable → DBCommonEnable`. All three DB shapes now share the `DB`-prefix convention; the parallel non-prefixed `CommonID` (client) is the canonical exception via `Pick`.
- **Wave-cross compile-clean state preserved.** Two legacy aliases (`CommonMetadata = DBCommonMetadata`, `CommonEnable = DBCommonEnable`) survive in the file until Plan 02-07 deletes `types/user.ts`. Without them, the Phase 1 mock at `src/modules/database/types/user.ts` would not compile during Waves 1–2.
- **Type-only mongoose import — zero runtime cost.** `import type { Types } from "mongoose"` is erased by the TypeScript/SWC pipeline; the production bundle is unchanged. Verified by `bun run build` exit 0.

## Task Commits

Each task was committed atomically:

1. **Task 1: Rewrite `src/modules/database/types/common.ts` with DB-prefixed split + legacy aliases** — `455f023` (refactor)

**Plan metadata:** (this SUMMARY commit) — `docs(02-04): complete split-common-types plan`

## Files Created/Modified

- `src/modules/database/types/common.ts` — Full rewrite. Added `import type { Types } from "mongoose"`. Replaced the trio (`CommonID`, `CommonMetadata`, `CommonEnable`) with four new types (`DBCommonID`, `CommonID`, `DBCommonMetadata`, `DBCommonEnable`) + two legacy aliases. JSDoc en español on every field citing the populating plugin or behavior. (+46/-18 diff.)

## Decisions Made

- **Legacy aliases kept inside `common.ts` (not in a separate file).** Co-locating them with the new canonical types keeps the bridge visible to future readers and gives Plan 02-07 a single file to clean up. A separate `legacy.ts` would have created two files and hidden the deprecation context.
- **`type` (not `interface`) for every export.** Matches the pre-existing file style and the rest of the codebase (e.g. `src/services/exception.ts:1-10`, `src/modules/session/types/auth.ts`). `Pick<DBCommonID, ...>` is naturally a `type` (interfaces cannot use utility-type projections without re-extension).
- **JSDoc en español preserved and extended.** The original file used Spanish JSDoc; the new file follows suit. The new comments cite Pitfall A explicitly so a future reader (LLM or human) understands why `updatedAt` is non-null and where the contract comes from.

## Deviations from Plan

None — plan executed exactly as written. All 9 grep gates returned the expected counts (1/1 for positive checks, 0 for the negative `updatedAt: Date | null` check, 1 for the positive `updatedAt: Date;` check). `npx tsc --noEmit`, `bun lint`, `bun run check:foundations` (25/25 invariants), and `bun run build` all exited 0 on the first run.

**Total deviations:** 0
**Impact on plan:** None.

## Issues Encountered

None.

## Pitfall A — for future model authors

**Mongoose `timestamps: true` makes `createdAt` and `updatedAt` NON-NULL on every document.** Do NOT declare them as `Date | null` in a DB type. If you ever insert a document outside Mongoose (raw `MongoClient`), you would lose this guarantee — but Plan 02-09 et seq. mandate that all writes go through Mongoose models registered in `db`, so the invariant holds. The original mock-era `Date | null` shape conflated "field optional in the source-of-truth" with "may be missing at read time" — they are not the same in the Mongo + Mongoose model.

## Verification Summary

| Gate | Result |
|------|--------|
| 9× grep gates from PLAN.md | All pass (1/1 positive, 0 negative) |
| `npx tsc --noEmit` | exit 0 |
| `bun lint` | exit 0 (only pre-existing v5→v6 `boundaries` deprecation warnings — Phase 1 known issue) |
| `bun run check:foundations` | 25/25 OK — `ExceptionCode`, `DBCollection`, `Exception.from/isException`, FOUND-02 codes all healthy |
| `bun run build` | exit 0 — `✓ Compiled successfully in ~1.5s`, both `/` and `/_not-found` routes prerendered, `ƒ Proxy (Middleware)` registered |

## Requirements

- **DB-04 NOT marked complete.** DB-04 closes when `DBUser` is composed from `DBCommonID & DBCommonMetadata & DBCommonEnable` in `src/modules/database/users/types.ts` (Plan 02-07/02-08). This plan only provides the building blocks.
- **DB-05 NOT marked complete.** DB-05 closes when `serialize.ts` strips `_id`/`__v` at the service boundary (Plan 02-07/02-08), giving the runtime layer of defense-in-depth that pairs with the structural `Pick` introduced here.

The PLAN.md frontmatter lists `[DB-04, DB-05]` as the requirements this plan participates in, but neither is satisfied solely by these types. They each require additional plans to close. This SUMMARY explicitly leaves both unmarked.

## Threat Flags

None. The trust-boundary surface introduced by `DBCommonID` is captured in the plan's existing `<threat_model>` (T-02-04-01..04). No new attack surface beyond what the planner documented.

## Self-Check: PASSED

- File `src/modules/database/types/common.ts` exists ✓
- Commit `455f023` exists on `main` ✓
- All four new types + two legacy aliases exported ✓
- `import type { Types } from "mongoose"` present ✓
- `updatedAt: Date | null` removed from type-code lines (0 occurrences) ✓
- `tsc/lint/build/check:foundations` all exit 0 ✓

## Next Phase Readiness

- **Plan 02-05 (connect + define-model) unblocked.** `DBCommonID`/`DBCommonMetadata`/`DBCommonEnable` are the building blocks for the User schema's TypeScript shape that 02-05 will register with Mongoose.
- **Plan 02-06 (plugins + constants) unblocked.** The auto-increment plugin populates `id: number` and the nanoid plugin populates `uid: string` — both fields are now typed in `DBCommonID`.
- **Plan 02-07 (services upgrade — serialize.ts) unblocked.** `serialize()` will strip `_id` based on the type-level contract introduced here.
- **Plan 02-08 (user model + db registry) unblocked.** `DBUser = DBCommonID & DBCommonMetadata & DBCommonEnable & { name, email, password, avatar }` is the target shape.
- **No blockers.** Wave 1 closes with this plan. Wave 2 (02-05/02-06/02-07) can start in parallel.

---
*Phase: 02-database-mongoose*
*Completed: 2026-05-23*
