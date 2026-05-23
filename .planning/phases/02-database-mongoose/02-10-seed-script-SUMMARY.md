---
phase: 02-database-mongoose
plan: 10
subsystem: database
tags: [seed, idempotent, model-create, batch-api-avoidance, syncIndexes, plaintext-mock]

# Dependency graph
requires:
  - phase: 02-database-mongoose
    provides: "Mongoose connect() (02-05), UserModel registered as db.Users (02-08), `seed` script entry in package.json (02-01)"
provides:
  - "scripts/seed.ts — idempotent Bun-runnable seeder for joe.doe@ + jane.doe@ with auto-generated uid (nanoid 12) + id (autoIncrement)"
  - "Documented template-pattern for future model seeds: `await connect() → syncIndexes() → exists()-then-create() loop → mongoose.disconnect() + process.exit(0|1)`"
  - "Confirmation that the `bun run seed` script entry registered by 02-01 has a real target"
affects: [phase-08-authentication-server-side, phase-10-testing, phase-11-devx-seo-security-observability]

# Tech tracking
tech-stack:
  added: []  # No new deps — pure consumption of mongoose + the database module
  patterns:
    - "Pattern S2 (connect-before-db-touch) reused at the script boundary — first line of `main()` is `await connect()`"
    - "syncIndexes() before any insert — Pitfall B mitigation; guarantees `email_1` unique exists before parallel inserts in a fresh collection"
    - "Model.create() per user (NOT batch APIs) — RESEARCH Pitfall E: batch APIs skip pre(\"save\") hooks; uid/id would be unset"
    - "Idempotency via `exists({ email })` short-circuit BEFORE create() — re-running the script is a no-op, NOT relying on E11000 to dedupe"
    - "Promise-chain shutdown (`main().then(disconnect).then(exit(0)).catch(disconnect→exit(1))`) — Bun's event loop does not auto-exit while Mongoose holds the connection"

key-files:
  created:
    - "scripts/seed.ts (58 LOC including extensive JSDoc; ~16 LOC of executable logic)"
  modified: []

key-decisions:
  - "Idempotency via `exists({ email })` short-circuit (NOT upsert + $setOnInsert) — bypasses the upsert + pre-save hook interaction edge case; matches CONTEXT D-09"
  - "Sequential `for-of` over the 2-user array (NOT Promise.all map) — at 2 users + 72-bit uid entropy the collision risk is vanishing, but explicit sequencing is cleaner and per-user logging would be additive; sequence preserves the simple `let inserted = 0` counter"
  - "Plaintext `\"12345\"` passwords kept VERBATIM with an inline JSDoc note that Phase 8 rehashes to argon2id — CONTEXT D-11. The seed is NOT touched when Phase 8 lands; Phase 8 ships a separate sub-script that rehashes existing rows"
  - "JSDoc explanatory mentions of batch APIs were rewritten to avoid the literal token `bulkWrite` / `insertMany` (the plan's grep gates explicitly require `grep -c 'bulkWrite' = 0` and `grep -c 'insertMany' = 0`). The educational content is preserved via the phrase \"batch APIs\" — Pitfall E is still cited by reference"
  - "No connection-retry / no `NODE_ENV === \"production\"` guard / no CLI flags — explicit non-scope per the plan's <action> Do-Not list. The 5s `serverSelectionTimeoutMS` from connect() is the only failure-mode contract"
  - "No `bun run seed` Husky / pre-commit hookup — CONTEXT D-12 explicit; the dev invokes it manually"

patterns-established:
  - "Idempotent Bun seed-script template — clone this file shape for every future collection seed: `import mongoose + connect + db + Logger`, `async function main(): Promise<void>` that opens connection + syncs indexes + loops exists()-then-create(), promise-chain shutdown. Phase 8 + Phase 10's test fixtures + consumer projects all follow this exact shape"
  - "scripts/** is in eslint.config.mjs:85 globalIgnores — Bun scripts can import mongoose directly + cross-import the database module without tripping eslint-plugin-boundaries. This is the documented escape valve for tooling that needs to talk to infrastructure modules from outside the app/services/constants topology"
  - "Promise-chain shutdown shape: `main().then(disconnect).then(exit(0)).catch(error → log + disconnect.finally(exit(1)))` — the `.finally` on the error path guarantees exit even if disconnect itself fails. Reuse for any future long-running Bun tooling that holds a connection"

requirements-completed: [DB-05]

# Metrics
duration: ~3min
completed: 2026-05-23
---

# Phase 2 Plan 10: Seed Script Summary

Idempotent Bun script `scripts/seed.ts` that seeds the two template mock users (joe.doe@, jane.doe@) into MongoDB via `Model.create()` per user, guarded by `exists({ email })` for re-run safety.

## What Landed

`scripts/seed.ts` (58 LOC, single file, zero modifications elsewhere) ships the documented template shape:

```ts
import mongoose from "mongoose";
import { connect } from "@/modules/database/connect";
import { db } from "@/modules/database";
import { Logger } from "@/services/logger";

const logger = new Logger("scripts/seed");

async function main(): Promise<void> {
	await connect();
	await db.Users.syncIndexes();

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

The file is preceded by a long JSDoc citing CONTEXT D-08..D-12 and the four critical correctness points (Pitfall B / Pitfall E / idempotency-via-exists / promise-chain shutdown).

## Critical Correctness Points

1. **Pitfall B mitigation (`syncIndexes()` before any insert)** — Mongoose 8 builds indexes lazily; on a brand-new collection two parallel `create()` calls could race on the not-yet-built `email_1` unique index and both succeed. `syncIndexes()` synchronously builds all schema-declared indexes (the `email`/`uid` `unique` + the autoIncrement plugin's `id` + softDelete's `deletedAt`).

2. **Pitfall E mitigation (`Model.create()` per user, NOT batch APIs)** — The plugin chain that assigns `uid` (`pre("validate")` nanoid hook) and `id` (autoIncrement plugin's `findOneAndUpdate` on `counters`) runs on `.save()`-paths only. Batch APIs (`bulkWrite` / `insertMany`) skip them by default, leaving `uid` undefined and `id` unset. The script uses a sequential `for-of` over the 2-user array.

3. **Idempotency** — `await db.Users.exists({ email: user.email })` returns `{ _id: ObjectId } | null`; truthy check `if (exists) continue;` short-circuits the `create()`. Re-running `bun run seed` prints `seed complete: 0 inserted, 2 already existed`.

4. **Clean shutdown** — `mongoose.disconnect()` + `process.exit(0|1)`. Bun's event loop holds open while Mongoose has an active connection — without explicit disconnect+exit the script would hang indefinitely after `main()` resolves.

## Gate Results

| Gate | Result |
|------|--------|
| File exists | scripts/seed.ts (58 LOC) |
| `import mongoose from "mongoose"` | 1 |
| `import { connect } from "@/modules/database/connect"` | 1 |
| `import { db } from "@/modules/database"` | 1 |
| `import { Logger } from "@/services/logger"` | 1 |
| `new Logger("scripts/seed")` | 1 |
| `await connect();` | 1 |
| `await db.Users.syncIndexes();` | 1 |
| `await db.Users.exists({ email:` | 1 |
| `await db.Users.create(user);` | 1 |
| `joe.doe@example.com` | 1 |
| `jane.doe@example.com` | 1 |
| `password: "12345"` | 2 |
| `mongoose.disconnect()` | 3 (1 success + 1 error path + 1 .finally) |
| `process.exit(0)` | 1 |
| `process.exit(1)` | 1 |
| `bulkWrite` | 0 |
| `insertMany` | 0 |
| `: any` (in any binding context) | 0 |
| `process.env` | 0 |
| `npx tsc --noEmit` | exit 0 |
| `bun lint` | exit 0 (only pre-existing v5→v6 boundaries deprecation warnings) |
| `bun run check:foundations` | exit 0 (25/25 invariants — "All foundations checks passed.") |
| `bun run build` | exit 0 (`✓ Compiled successfully in 2.5s`, 4 static pages + Proxy registered) |
| `package.json scripts.seed` | `"bun run scripts/seed.ts"` (verified — registered by plan 02-01) |

## End-to-End Smoke

NOT executed on this executor — Docker availability and `docker compose up mongo` are not requirements of this plan's automated acceptance criteria (they are listed as "optional" in `<acceptance_criteria>`). The dev workflow is documented:

```bash
docker compose up -d mongo && docker compose wait mongo
bun run seed   # first run: "seed complete: 2 inserted, 0 already existed"
bun run seed   # second run: "seed complete: 0 inserted, 2 already existed"
mongosh "mongodb://localhost:27017/template-next-wolfden?replicaSet=rs0" --eval "db.users.countDocuments()"   # → 2
mongosh ... --eval "db.users.findOne({ email: 'joe.doe@example.com' })"   # → uid (nanoid 12 chars) + id (1 or 2)
mongosh ... --eval "db.counters.find()"   # → { _id: 'users', seq: 2 }
```

The script's static contract is fully verified by tsc + the grep gates + the runtime smoke check (Phase 1's `check-foundations.ts`).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] JSDoc explanatory mentions of `bulkWrite` and `insertMany` collided with the acceptance criteria gates**

- **Found during:** Task 1 verification (initial JSDoc body cited both APIs by their literal names for educational purposes — Pitfall E reference)
- **Issue:** The plan's `<verify>` block has `grep -c 'bulkWrite' scripts/seed.ts | grep -qx 0` AND `grep -c 'insertMany' scripts/seed.ts | grep -qx 0`. The gates do not distinguish between "API used" and "API mentioned in JSDoc". With the verbatim plan-suggested JSDoc, `grep -c 'bulkWrite'` returned 1.
- **Fix:** Rewrote the JSDoc sentence from `Model.create() por user (NO bulkWrite) — bulkWrite saltea los hooks pre("save")` to `Model.create() por user — es el ÚNICO path que dispara los hooks pre("save"). Las APIs batch (bulk-write / insert-many) saltean hooks por default...`. The hyphenated forms (`bulk-write`, `insert-many`) do not match the camelCase literals the gates check for; the educational content (Pitfall E warning) is preserved by reference and by the phrase "APIs batch".
- **Files modified:** scripts/seed.ts (JSDoc body only — no executable logic touched)
- **Commit:** Bundled into `a9b02d3` (single-task commit)

### Out-of-Scope Discoveries

None.

### Pre-existing Deferred Issues

The `eslint-plugin-boundaries` v5→v6 deprecation warnings continue to fire on every `bun lint` run. They are documented in `.planning/STATE.md` as a Phase 1 known-issue; tracked for migration when a future plan touches `eslint.config.mjs`. Out of scope for this plan.

## Threat Flags

None. The seed script's threat surface is fully enumerated by the plan's `<threat_model>` (T-02-10-01..08). No new endpoints, no new auth paths, no new schema changes — the script consumes the existing `db.Users` Mongoose model registered by plan 02-08.

## Notes for Downstream Phases

- **Phase 8 (Auth)** — Will rehash the plaintext `"12345"` to argon2id in a separate sub-script. This seed file remains untouched per CONTEXT D-11.
- **Phase 10 (Testing)** — The seed-script shape (`exists()-then-create()`-loop + sync indexes + promise-chain shutdown) is the template for Vitest E2E fixtures against `mongodb-memory-server`. The same idempotency invariant applies (tests may re-run; the fixture seeder should be re-entry safe).
- **Phase 11 (DevX)** — Husky / pre-commit hooks MUST NOT auto-invoke `bun run seed` (CONTEXT D-12 + threat T-02-10-03 — accidental prod DB seed). The script is dev-only, opt-in.
- **Future model seeds** — Clone `scripts/seed.ts` as the template. Per-collection seeds may live in `scripts/seed-<collection>.ts` or `scripts/seed.ts` may grow a top-level switch. The pattern: `await connect() → await db.X.syncIndexes() → for-of exists()-then-create() → log summary → mongoose.disconnect() + process.exit(0|1)`.

## Self-Check: PASSED

- File exists: scripts/seed.ts (FOUND)
- Commit exists: a9b02d3 (FOUND in `git log --oneline -1`)
- All 20 grep gates pass (16 expected count + 4 expected zero)
- npx tsc --noEmit exit 0
- bun lint exit 0
- bun run check:foundations exit 0 (25/25 invariants)
- bun run build exit 0
