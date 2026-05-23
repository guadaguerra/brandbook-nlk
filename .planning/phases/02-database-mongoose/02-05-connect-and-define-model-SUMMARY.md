---
phase: 02-database-mongoose
plan: 05
subsystem: database
tags: [mongoose, connect, define-model, globalThis-cache, hmr-safe, lifecycle, pitfall-3, pitfall-4]

# Dependency graph
requires:
  - phase: 02-database-mongoose
    provides: "Plan 02-01 installed `mongoose@^8.23.1` and scaffolded `src/modules/database/helpers/index.ts` placeholder. Plan 02-03 added `ExceptionCode.DB_URI_REQUIRED` to the enum. The constants module already exposes `MONGODB_URI` from `src/constants/environments.ts` (Phase 1 stub, D-14)."
provides:
  - "`connect(): Promise<Mongoose>` — globalThis-cached connection wrapper. First call opens the connection; subsequent calls short-circuit on `cached.conn`. Throws `Exception(\"DB_URI_REQUIRED\", 500, { message: \"db.uri.required\" })` when `MONGODB_URI` is unset."
  - "Driver options hardened: `bufferCommands: false` (fail-fast on pre-connect queries), `serverSelectionTimeoutMS: 5_000` (no 30-s Lambda hang), `maxPoolSize: 10` (Atlas-friendly per-instance ceiling)."
  - "`defineModel<T>(name: DBCollection, schema: Schema<T>): Model<T>` — idempotent registration via `mongoose.models[name] ?? mongoose.model<T>(name, schema)`. Constrained to the `DBCollection` enum so typos are compile errors."
  - "`@/modules/database/helpers` barrel now re-exports `defineModel` (replaces the Wave-1 `export {};` placeholder)."
affects: ["02-06-plugins-and-constants", "02-07-services-upgrade-serialize-and-masking", "02-08-user-model-and-db-registry", "02-09-migrate-session-actions", "02-10-seed-script", "02-11-extend-smoke-check"]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "globalThis cache for long-lived process resources (Mongoose connection). The double-cast `globalThis as unknown as { __mongoose?: ... }` is the canonical TS-strict pattern for adding a typed slot to a built-in object (no `any`, D-21 honored)."
    - "Idempotent model registration via `mongoose.models[name] ?? mongoose.model<T>(name, schema)` — the `Model<T> | undefined` narrowing on the lookup is what makes the `??` fire (without `| undefined` TS thinks the index always returns `Model<unknown>`)."
    - "Enum-typed factory parameters as a typo barrier. Mirrors how `ExceptionCode` constrains the `Exception` ctor (FOUND-01) — `defineModel(\"user\", ...)` is now a compile error vs `defineModel(DBCollection.USERS, ...)`."
    - "ES2021 `??=` (nullish-coalescing-assignment) inside infra modules — supported by TS target ES2017 (compiled) + Next 16 + Bun. Concise one-liner for `globalThis.__mongoose` init."
    - "`bufferCommands: false` as project default — disabled Mongoose's silent query queueing so connection-issue debugging is loud (the alternative is a query that hangs indefinitely waiting on a connect that already failed)."

key-files:
  created:
    - "src/modules/database/connect.ts (60 LOC including JSDoc) — globalThis-cached `connect()` + driver-options + DB_URI_REQUIRED throw."
    - "src/modules/database/helpers/define-model.ts (20 LOC including JSDoc) — `defineModel<T>(name: DBCollection, schema: Schema<T>): Model<T>` idempotent factory."
  modified:
    - "src/modules/database/helpers/index.ts — replaced `export {};` placeholder with `export * from \"./define-model\";`."

key-decisions:
  - "Used `??=` (nullish-coalescing-assignment) for the globalThis cache slot init rather than `cached = globalForMongoose.__mongoose ?? (globalForMongoose.__mongoose = ...)`. ES2021, TS ES2017 target compiles cleanly to a conditional assignment. Half the LOC, identical semantics."
  - "Driver options frozen at `bufferCommands:false / serverSelectionTimeoutMS:5_000 / maxPoolSize:10` per RESEARCH § Pattern 1. No reconnection logic, no retry loops — Mongoose's driver heartbeat retries within `serverSelectionTimeoutMS` automatically (Don't-Hand-Roll table). Per-project tuning of `maxPoolSize` is a downstream consumer concern, not a template concern."
  - "Pitfall C honored: NO top-level `await connect()` anywhere. `connect()` is invoked per-action by consumers (plan 02-09 session migration, plan 02-11 seed) so route-segment evaluation never hangs on the connect."
  - "Used `export * from \"./define-model\"` instead of `export { defineModel } from \"./define-model\"` in the barrel. The `*` form survives future helper additions in the same directory (e.g. plan 02-06's plugins) without barrel maintenance."
  - "JSDoc cites Pitfall numbers verbatim (Pitfall 3, Pitfall 4, Pitfall C, FOUND-01, D-21) so future audits can trace each line back to a RESEARCH/CONTEXT decision without reading the plan."
  - "Did NOT add `mongoose.set(\"strictQuery\", true)` — Mongoose 8's default is already strict (verified). Setting it again is noise."
  - "Did NOT add `mongoose.set(\"debug\", ...)` — observability is Phase 5 territory; v1 default is quiet."

patterns-established:
  - "Pattern P1 (globalThis cache for process-scoped lifecycle primitives): use `globalForX = globalThis as unknown as { __x?: Cache }` + `cached = globalForX.__x ??= { ... }`. Survives Next dev HMR, survives Lambda warm starts. Future analogous primitives (e.g. session secret cache, redis client, etc.) MUST follow the same shape."
  - "Pattern P2 (enum-typed factory parameter as typo barrier): when a factory needs a parameter from a closed set (collections, exception codes, locale ids, …), the parameter type MUST be the enum, not a string-literal union. Mirrors `ExceptionCode` constraining `Exception`. Documented inline."
  - "Pattern P3 (i18n-key in Exception details, NEVER the secret): the DB_URI_REQUIRED throw carries `{ message: \"db.uri.required\" }` — an i18n key, never the URI value. Plan 02-08's `safe.ts` masking is defense-in-depth (`DB_` prefix → SENSITIVE_PREFIXES). T-02-05-01 mitigation."

requirements-completed: []
# Note: DB-01, DB-02, DB-06 were marked `[x]` in REQUIREMENTS.md prematurely during Plans 02-01/02-02/02-03.
# This plan delivers the actual implementation that genuinely satisfies them — no checkbox toggle needed
# (they're already marked). The traceability table at the bottom of REQUIREMENTS.md will reflect this
# plan as the closing plan via ROADMAP.md progress sync.

# Metrics
duration: ~6min
tasks: 2
files: 3 (2 created + 1 modified)
completed: 2026-05-23
---

# Phase 02 Plan 05: Connect and Define-Model Summary

One-liner: globalThis-cached Mongoose connect with fail-fast driver options + HMR-safe `defineModel` registry — the two lifecycle primitives every Mongoose-on-Next template needs, both lint+typecheck+build clean by construction.

## What Landed

### `src/modules/database/connect.ts`

- Signature: `export async function connect(): Promise<Mongoose>`.
- Cache key: `globalThis.__mongoose` (double-underscore prefix to avoid userland collisions).
- Cache shape: `{ conn: Mongoose | null; promise: Promise<Mongoose> | null }`.
- Hot path: `if (cached.conn) return cached.conn;` — zero await after the first connect resolves.
- Cold path: assert `MONGODB_URI` truthy → throw `Exception("DB_URI_REQUIRED", 500, { message: "db.uri.required" })` if missing; otherwise `mongoose.connect(MONGODB_URI, options)` and cache the promise.
- Driver options: `bufferCommands: false`, `serverSelectionTimeoutMS: 5_000`, `maxPoolSize: 10`.
- Logger: `new Logger("database/connect")`; emits exactly one `info("opening mongoose connection")` line on first connect.
- Zero `any`. Zero `process.env`. Single source for `MONGODB_URI` is `@/constants/environments` (AGENTS.md inviolable).

### `src/modules/database/helpers/define-model.ts`

- Signature: `export function defineModel<T>(name: DBCollection, schema: Schema<T>): Model<T>`.
- Body: `return (mongoose.models[name] as Model<T> | undefined) ?? mongoose.model<T>(name, schema);`.
- The `Model<T> | undefined` cast is critical — without `| undefined` the `??` is unreachable because TS treats the indexed access as always-defined.
- `DBCollection` import from `@/modules/database` (the barrel re-exports the enum from `database/index.ts`).

### `src/modules/database/helpers/index.ts`

- Replaces Wave-1 `export {};` placeholder with `export * from "./define-model";`.
- Consumers (plan 02-07's UserModel, future entity models) import `defineModel` from `@/modules/database/helpers`.

## Verification — All Gates Green

| Gate | Result |
|------|--------|
| Grep gates Task 1 (11 patterns) | All exit count 1, `any` count 0, `process.env` count 0 |
| Grep gates Task 2 (7 patterns) | All exit count 1, `any` count 0, placeholder count 0 |
| `npx tsc --noEmit` | exit 0 |
| `bun lint` | exit 0 (only pre-existing v5→v6 `boundaries` plugin deprecation warnings — Phase 1 known issue) |
| `bun run build` | exit 0 — `✓ Compiled successfully in 2.3s` |
| `bun run check:foundations` | exit 0 — `All foundations checks passed.` (25 invariants) |
| `bun -e import connect.ts` | prints `function` |
| `bun -e import define-model.ts` | prints `function` |
| `bun -e import helpers (barrel)` | prints `function` (confirms re-export) |

## Pitfall Compliance

- **Pitfall 3 (OverwriteModelError on HMR):** Mitigated by BOTH the globalThis cache for the connection AND the `mongoose.models[name]` lookup in `defineModel`. Either alone is partial; both together = no OverwriteModelError under any HMR re-import order.
- **Pitfall 4 (connection storms in serverless):** Mitigated by the globalThis cache — warm Lambda invocations reuse `cached.conn`. Cold-start pays the connect once.
- **Pitfall C (do NOT move connect to top-level await):** Honored — `connect()` invoked per-action by consumers (plan 02-09 + 02-11), not at module-load.
- **D-21 (zero `any`):** Both files use `unknown` + named-slot type guards. The `globalThis as unknown as { __mongoose? }` double cast is the canonical TS-strict pattern.

## Threat Mitigations Applied

| Threat ID | Mitigation in this plan |
|-----------|------------------------|
| T-02-05-01 (URI leaks via Exception details) | Throw carries `{ message: "db.uri.required" }` (i18n key) — NOT the URI value. Plan 02-08's `safe.ts` masking is defense-in-depth (`DB_` prefix → `SENSITIVE_PREFIXES`). |
| T-02-05-02 (connection storm) | globalThis cache survives warm Lambda invocations. |
| T-02-05-03 (dead Mongo → 30-s Lambda hang) | `serverSelectionTimeoutMS: 5_000` caps the wait at 5 s. |
| T-02-05-04 (OverwriteModelError crashes dev) | Both cache layers cover it (connection + model registry). |
| T-02-05-06 (Mongoose debug logging leaks payloads) | NOT enabling `mongoose.set("debug", true)` — v1 default = quiet. |

T-02-05-05 (adversary writes to `globalThis.__mongoose`) and T-02-05-07 (NoSQL injection from consumers) are accepted per the plan threat register — neither is in scope for v1 lifecycle primitives.

## Deviations from Plan

None. Plan executed exactly as written. Both tasks one-shot — no retries, no auto-fixes needed.

## Auth Gates

None. Plan is pure file creation + module-internal logic; no external auth or human verification required.

## Known Stubs

None. Both files are production-shape (`connect.ts` throws the documented Exception on the documented condition; `defineModel` is a complete idempotent factory). The barrel `helpers/index.ts` now exposes the helper publicly.

## Commits

| Hash | Subject |
|------|---------|
| 0dde12e | feat(02-05): add globalThis-cached mongoose connect() with fail-fast on missing URI |
| ad2823c | feat(02-05): add defineModel helper for HMR-safe mongoose.model registration |

## Closes / Unblocks

- **Closes (real fulfillment):** DB-01 (globalThis cache for connection-promise), DB-02 (`defineModel` factory), DB-06 (`MONGODB_URI` consumed by `connect()`). All three were checkbox-closed in earlier Wave-1 plans but ONLY land structurally in this plan — the audit-trail of when the requirement was actually satisfied is preserved here for future review.
- **Unblocks:**
  - Plan 02-06 (plugins + constants) — can now share the `helpers/` barrel.
  - Plan 02-07 (services upgrade) — orthogonal but lands the masking that `connect.ts` relies on for `DB_URI_REQUIRED` defense-in-depth.
  - Plan 02-08 (UserModel + db registry) — will call `defineModel(DBCollection.USERS, userSchema)`.
  - Plan 02-09 (session actions migration) — will `await connect()` at the top of every action.
  - Plan 02-10 (seed script) — will `await connect()` then `mongoose.disconnect()` at end.
  - Plan 02-11 (extend smoke check) — will verify the `DB_URI_REQUIRED` throw shape end-to-end.

## Self-Check: PASSED

- src/modules/database/connect.ts — FOUND
- src/modules/database/helpers/define-model.ts — FOUND
- src/modules/database/helpers/index.ts — FOUND (modified)
- commit 0dde12e — FOUND in git log
- commit ad2823c — FOUND in git log
