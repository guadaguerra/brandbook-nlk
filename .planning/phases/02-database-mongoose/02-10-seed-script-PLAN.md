---
phase: 02-database-mongoose
plan: 10
type: execute
wave: 4
depends_on: ["02-01", "02-05", "02-08"]
files_modified:
  - scripts/seed.ts
autonomous: true
requirements: [DB-05]
tags: [seed, idempotent, model-create, bulkwrite-avoidance, syncIndexes]

must_haves:
  truths:
    - "`bun run seed` (against a running Mongo) creates `joe.doe@example.com` and `jane.doe@example.com` with plaintext password `\"12345\"`, auto-generated `uid` (nanoid 12) + `id` (autoincrement)"
    - "Re-running `bun run seed` is a no-op (idempotent via `await db.Users.exists({ email })` per user)"
    - "`db.Users.syncIndexes()` runs once at the top of the script (Pitfall B mitigation — guarantees `email_1` unique index exists before bulk inserts)"
    - "`Model.create()` is used per user (NOT `bulkWrite`) so `pre(\"save\")` hooks fire and uid/id are auto-generated (Pitfall E)"
    - "The script exits 0 on success, 1 on any failure (after Logger captures + Mongoose disconnects)"
    - "Inline comment cites that Phase 8 re-hashes passwords to argon2id; the v1 plaintext is mock"
  artifacts:
    - path: scripts/seed.ts
      provides: "idempotent Bun-runnable seed for 2 mock users"
      contains: ["connect", "db.Users", "syncIndexes", "exists", "create", "Logger(\"scripts/seed\")", "mongoose.disconnect", "process.exit", "joe.doe@example.com", "jane.doe@example.com", "12345"]
  key_links:
    - from: scripts/seed.ts
      to: src/modules/database/connect.ts
      via: "first line of main(): `await connect();`"
      pattern: "Pattern S2 — connect-before-db-touch"
    - from: scripts/seed.ts
      to: src/modules/database/users/model.ts
      via: "Model.create() invokes the plugin chain (autoIncrement + softDelete) and the pre(\"validate\") uid hook"
      pattern: "create() per user — bulkWrite skips hooks per Pitfall E"
    - from: scripts/seed.ts
      to: package.json
      via: "npm script `\"seed\": \"bun run scripts/seed.ts\"` registered by plan 02-01"
      pattern: "bun run seed"
---

<objective>
Land `scripts/seed.ts`, the idempotent Bun-runnable script that seeds two mock users (joe.doe@, jane.doe@) into MongoDB. Closes CONTEXT D-08..D-12.

Purpose:
- A dev who runs `docker compose up -d mongo && docker compose wait mongo && bun run seed` ends up with two users they can sign in as.
- Phase 8 (Auth) needs working sign-in flow during testing; the seed provides the fixtures.
- This script doubles as the **template for future seeds** in consumer projects — copy/paste, change the model, change the data.

Critical correctness points (each addressing a verified pitfall):
- **Pitfall B (unique index race):** call `await db.Users.syncIndexes()` ONCE at startup before any insert. Without this, the first two inserts can race on a not-yet-built `email_1` index and produce duplicates.
- **Pitfall E (bulkWrite skips hooks):** use `await Model.create(user)` per user (NOT `bulkWrite`). The plugin chain — autoIncrement (assigns `id: number`) + the pre("validate") nanoid hook (assigns `uid: string`) — runs only on `.save()` paths. `bulkWrite` would skip them, leaving uid/id unset.
- **Idempotency:** check `await db.Users.exists({ email: user.email })` BEFORE `create()`. Re-running the seed is a no-op for users that already exist.
- **Clean shutdown:** `mongoose.disconnect()` + `process.exit(0|1)` because Bun's event loop doesn't auto-exit while Mongoose holds the connection open.
- **scripts/ is in eslint globalIgnores** (`eslint.config.mjs:85`) so boundary rules don't apply here; importing `mongoose` directly is fine.

Output: one new file `scripts/seed.ts` (~40 LOC + JSDoc), zero file modifications.

Out of scope:
- Argon2id hashing of seed passwords — Phase 8 re-hashes the plaintext mock data.
- Seeding any other collection — only Users in v1.
- A "reset" script (drop+reseed) — explicitly out of scope; dev can `docker compose down -v` + `bun run seed`.
- Wiring the seed into CI — D-12 ("NO se corre automáticamente en CI/dev").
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
@scripts/check-foundations.ts
@src/modules/database/connect.ts
@src/modules/database/users/model.ts
@src/modules/database/index.ts
@package.json
@eslint.config.mjs

<interfaces>
<!-- scripts/check-foundations.ts (Plan 01-08) — analog for "Bun script + Logger + exit codes": -->
<!--   import { DBCollection } from "@/modules/database"; -->
<!--   import { Exception, ExceptionCode } from "@/services/exception"; -->
<!--   import { Logger } from "@/services/logger"; -->
<!--   const logger = new Logger("scripts/check-foundations"); -->
<!--   function assert(condition, message) { if (!condition) { logger.error(...); process.exit(1); } logger.info(...); } -->
<!--   ... assertions ... -->
<!--   process.exit(0); -->

<!-- Mongoose 8 typings the seed uses: -->
<!--   import mongoose from "mongoose";                                            -->
<!--   Model<DBUser>.syncIndexes(options?): Promise<{ ... }>                       -->
<!--   Model<DBUser>.exists(filter): Promise<{ _id: ObjectId } | null>             -->
<!--   Model<DBUser>.create(doc): Promise<HydratedDocument<DBUser>>                -->
<!--   mongoose.disconnect(): Promise<void>                                        -->

<!-- D-11 inline comment requirement: passwords stay "12345" plaintext until Phase 8 rehashes. -->
<!-- D-09 idempotency: `exists({ email })` then `create()` — NOT `bulkWrite + $setOnInsert` -->
<!-- (because bulkWrite skips hooks; see PATTERNS § Pattern 9 — RESEARCH-recommended shape). -->
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Create `scripts/seed.ts` (idempotent Bun-runnable seed for 2 mock users)</name>
  <files>scripts/seed.ts</files>
  <read_first>
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-PATTERNS.md § `scripts/seed.ts (tooling, batch)` — verbatim shape (recommended idempotent + syncIndexes)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-RESEARCH.md § Pattern 9 (atomic seed script, full gotcha set) + § Pitfall B (syncIndexes) + § Pitfall E (bulkWrite skips hooks) + § Pitfall F (cold-start timing)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-CONTEXT.md D-08..D-12 — locked decisions (idempotent, plaintext "12345" with comment, NOT auto-run)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/scripts/check-foundations.ts — analog (Bun script + Logger + exit codes)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/connect.ts — `connect()` signature
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/index.ts — `db.Users` is `Model<DBUser>` (post plan 02-08)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/eslint.config.mjs:85 — `scripts/**` in globalIgnores (boundary rules don't apply)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/AGENTS.md § Estilo de código — tabs, JSDoc en español
  </read_first>
  <action>
    Create `/Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/scripts/seed.ts`. Verbatim from PATTERNS § Pattern 9 (the recommended idempotent shape, NOT the bulkWrite version):

    ```ts
    import mongoose from "mongoose";
    import { connect } from "@/modules/database/connect";
    import { db } from "@/modules/database";
    import { Logger } from "@/services/logger";

    const logger = new Logger("scripts/seed");

    /**
     * Seed idempotente para los 2 mock users del template.
     *
     * Uso: `bun run seed` (después de `docker compose up -d mongo && docker compose wait mongo`).
     *
     * Decisiones (CONTEXT D-08..D-12 + RESEARCH § Pattern 9 + Pitfalls B/E):
     *   - Idempotencia: `exists({ email })` antes de `create()` — re-ejecutar no duplica.
     *   - `Model.create()` por user (NO `bulkWrite`) — bulkWrite saltea los hooks
     *     `pre("save")` de Mongoose por default, lo que dejaría `uid`/`id` sin generar
     *     (Pitfall E del research). create() corre la cadena: pre("validate") asigna uid,
     *     plugin autoIncrement asigna id, timestamps:true setea createdAt/updatedAt.
     *   - `syncIndexes()` arriba (Pitfall B): garantiza el unique `email_1` antes de los
     *     inserts. Sin esto, dos creates en paralelo en una colección "fresca" podrían
     *     race y ambos succeed.
     *   - Passwords PLAIN TEXT ("12345") — Phase 8 introduce argon2id (@node-rs/argon2).
     *     NO tocar este seed cuando Phase 8 aterrice — Phase 8 reescribe los passwords
     *     existentes con un sub-script de re-hash. Documentado en CONTEXT D-11.
     *   - Cleanup explícito: `mongoose.disconnect()` + `process.exit(0|1)` porque
     *     Bun's event loop no termina solo con la connection abierta.
     *
     * Trayendo el seed a CI o pre-commit: NO. D-12 explícito — el dev lo invoca a mano
     * cuando quiere data. Husky setup en Phase 11 NO lo enchufa.
     */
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

    Critical implementation specifics (each cross-referenced to verified gotchas):

    1. **Imports** — `mongoose` (for `disconnect()`), `connect` (the cached connector), `db` (the registry), `Logger` (for logs + exit codes). The path-alias `@/...` resolves in Bun scripts the same way as in Next.js (Bun reads `tsconfig.json` paths) — verified by `scripts/check-foundations.ts` precedent (Phase 1).

    2. **Logger tag `"scripts/seed"`** — matches PATTERNS S3 + the existing `scripts/check-foundations.ts` precedent (`"scripts/check-foundations"`).

    3. **`async function main(): Promise<void>`** — return type explicit; helps audit-by-inspection.

    4. **`await connect();`** — Pattern S2. First line. The cached promise + Mongoose's idempotency mean repeat invocations are free.

    5. **`await db.Users.syncIndexes();`** — Pitfall B mitigation. Guarantees `email_1` (and `uid_1`, `id_1` from the autoIncrement plugin's schema add) exist before bulk inserts. Without this, the dev's first `bun run seed` may race because indexes are lazy in Mongoose 8.

    6. **`users` array literal** — exact emails + names + password "12345" per CONTEXT D-09 / D-11. The seed creates new records by ONLY providing these three fields; everything else (uid, id, isEnabled, deletedAt, avatar, createdAt, updatedAt) is auto.

    7. **`for-of` per-user create** — `Model.create()` invokes the plugin hooks. NOT `users.map((u) => db.Users.create(u))` parallel — sequential to avoid uid collision race (vanishingly unlikely at 2 users + 72-bit entropy, but explicit sequencing is clearer). NOT `bulkWrite` (Pitfall E).

    8. **`await db.Users.exists({ email: user.email })`** — returns `{ _id: ObjectId } | null`. The truthy check `if (exists) continue;` is the idempotency gate.

    9. **`inserted` counter** + final log line — gives the dev visible feedback: "seed complete: 2 inserted, 0 already existed" on first run, "0 inserted, 2 already existed" on repeat runs.

    10. **`main().then(...).then(process.exit(0)).catch(...)`** — Promise chain that ensures cleanup on both success and failure:
       - Success: disconnect → exit 0.
       - Failure: log error → disconnect → exit 1 (via finally).
       - The `.finally(() => process.exit(1))` guarantees exit even if disconnect itself fails.

    11. **No `.lean()` on `exists` or `create`** — `exists` returns the BSON `{ _id }` shape (uninteresting for the check), `create` returns a HydratedDocument (we don't use the return value). `.lean()` only matters for reads we care about; this script doesn't.

    12. **JSDoc en español** — extensive, lists every decision + pitfall + Phase 8 carryforward. Audit-by-inspection on the seed shape.

    13. **No `assert()` helper** — `scripts/check-foundations.ts` uses `assert()` because it's a SMOKE check; this is a SEED — failure modes are caught by try/catch + `process.exit(1)`.

    14. **No connection retry** — `connect()` already configures `serverSelectionTimeoutMS: 5_000`. If Mongo's down, the script fails after 5 s, which is informative.

    15. **The seed does NOT pre-create the `counters` collection** — the autoIncrement plugin's `upsert: true` on its `findOneAndUpdate` self-bootstraps. Plan 02-06 enshrined this; the seed verifies it.

    16. **`for (const user of users)` instead of `for (let i = 0; ...)`** — TS lint-clean idiom; matches the codebase style (compare against `scripts/check-foundations.ts` `for (const code of newCodes)`).

    Do NOT:
    - Use `bulkWrite` (Pitfall E).
    - Use `$setOnInsert` or `upsert` on `create()` (bypasses the idempotency-by-exists pattern).
    - Use `Model.insertMany([...])` — also bypasses hooks.
    - Hash the passwords with argon2 / bcrypt — explicit Phase 8 territory (D-11).
    - Add a third user (e.g., "admin") — scope is 2 users (D-09).
    - Wire `bun run seed` into Husky / pre-commit (D-12).
    - Add CLI flags (e.g., `--reset`) — overscope.
    - Log "User X created with uid Y, id Z" per user — `mongoose.set("debug", true)` is the dev escape valve; the seed's log is summary-only.
    - Add `process.env.MONGODB_URI` reading — `connect()` handles it.
    - Use `any`.
  </action>
  <verify>
    <automated>
      test -f scripts/seed.ts &&
      grep -c '^import mongoose from "mongoose";$' scripts/seed.ts | grep -qx 1 &&
      grep -c '^import { connect } from "@/modules/database/connect";$' scripts/seed.ts | grep -qx 1 &&
      grep -c '^import { db } from "@/modules/database";$' scripts/seed.ts | grep -qx 1 &&
      grep -c '^import { Logger } from "@/services/logger";$' scripts/seed.ts | grep -qx 1 &&
      grep -c 'new Logger("scripts/seed")' scripts/seed.ts | grep -qx 1 &&
      grep -c 'await connect();' scripts/seed.ts | grep -qx 1 &&
      grep -c 'await db.Users.syncIndexes();' scripts/seed.ts | grep -qx 1 &&
      grep -c 'await db.Users.exists({ email:' scripts/seed.ts | grep -qx 1 &&
      grep -c 'await db.Users.create(user);' scripts/seed.ts | grep -qx 1 &&
      grep -c 'joe.doe@example.com' scripts/seed.ts | grep -qx 1 &&
      grep -c 'jane.doe@example.com' scripts/seed.ts | grep -qx 1 &&
      grep -c 'password: "12345"' scripts/seed.ts | grep -qx 2 &&
      grep -c 'mongoose.disconnect()' scripts/seed.ts | grep -qE '^[2-9]$' &&
      grep -c 'process.exit(0)' scripts/seed.ts | grep -qx 1 &&
      grep -c 'process.exit(1)' scripts/seed.ts | grep -qx 1 &&
      grep -c 'bulkWrite' scripts/seed.ts | grep -qx 0 &&
      grep -c 'insertMany' scripts/seed.ts | grep -qx 0 &&
      grep -cE ': any( |,|;|=|>)' scripts/seed.ts | grep -qx 0 &&
      grep -c 'process.env' scripts/seed.ts | grep -qx 0 &&
      npx tsc --noEmit
    </automated>
  </verify>
  <acceptance_criteria>
    - File exists with the four-import block, single Logger, async `main`, and the post-`main` Promise chain.
    - `await connect();` appears exactly once (first line of `main`).
    - `await db.Users.syncIndexes();` appears exactly once.
    - `await db.Users.exists({ email:` appears exactly once.
    - `await db.Users.create(user);` appears exactly once.
    - Both mock users present (`joe.doe@example.com`, `jane.doe@example.com`), both with `password: "12345"`.
    - `mongoose.disconnect()` appears at least twice (success path + error path).
    - `process.exit(0)` and `process.exit(1)` each appear once.
    - ZERO `bulkWrite` / `insertMany` / `process.env` references.
    - No `: any`.
    - `npx tsc --noEmit` exits 0.
    - `bun lint` exits 0 — `scripts/**` is in globalIgnores (eslint.config.mjs:85), so boundary rules are skipped; the script can import mongoose + db + services freely.
    - `bun run check:foundations` exits 0 (no regression).
    - `bun run build` exits 0 (Next 16 build doesn't include `scripts/**`; verifies no accidental imports from scripts back into src).
    - Static check: `package.json` `scripts.seed` is `"bun run scripts/seed.ts"` (plan 02-01 landed this — verify it's still there).
    - Optional end-to-end smoke (skip if Docker unavailable on executor):
      - `docker compose up -d mongo && docker compose wait mongo`
      - `bun run seed` — first run prints `seed complete: 2 inserted, 0 already existed` and exits 0.
      - `bun run seed` — second run prints `seed complete: 0 inserted, 2 already existed` and exits 0.
      - `mongosh "mongodb://localhost:27017/template-next-wolfden?replicaSet=rs0" --eval "db.users.countDocuments()"` returns `2`.
      - `mongosh ... --eval "db.users.findOne({ email: 'joe.doe@example.com' })"` shows a user with auto-generated `uid` (12 nanoid chars) and `id: 1` (or `2` — depends on insert order).
      - `mongosh ... --eval "db.counters.find()"` shows `{ _id: 'users', seq: 2 }`.
  </acceptance_criteria>
  <done>
    `scripts/seed.ts` exists, is idempotent, syncIndexes-first, uses Model.create() per user (no bulkWrite), exits cleanly, and works against the running Mongo. `bun run seed` is the documented dev workflow.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| Seed script (dev machine) ↔ MongoDB | Writes plaintext passwords; dev-only operation; no prod execution. |
| `scripts/` ↔ src/ | The script imports from `src/` via `@/...`; this is one-way (src/ does not import scripts). |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-02-10-01 | Information Disclosure | Plaintext password `"12345"` committed in `scripts/seed.ts` and reaching prod DB | mitigate | Documented in JSDoc + CONTEXT D-11 that v1 mock plaintext is rehashed by Phase 8. Defense-in-depth: README (Phase 11) warns "do not run seed in prod"; `bun run seed` is opt-in (D-12). Consumer projects deploy without running it. |
| T-02-10-02 | Tampering | Re-running seed produces duplicate users (uniqueness break) | mitigate | `await db.Users.exists({ email })` check before each `create`. The unique `email_1` index is a backstop (E11000 if both checks slip). |
| T-02-10-03 | DoS | Seed connects to prod DB by accident (env var pointing at prod) | accept | `MONGODB_URI` is dev-config; in prod environments the env var is set differently. The seed running against a real prod DB is a deployment-pipeline-level mistake; v1 doesn't add a `if (NODE_ENV === "production") throw` guard because that's the consumer's call. |
| T-02-10-04 | Tampering | `bulkWrite` accidentally re-introduced bypassing plugin hooks → uid/id null | mitigate | Acceptance criteria explicitly grep for `bulkWrite` and `insertMany` (must return 0). Plus the autoIncrement plugin's JSDoc warns about this. |
| T-02-10-05 | DoS | `syncIndexes()` deadlock if other ops are running on the collection | accept | Seed is a one-shot dev script; no other ops in the dev environment. Production never runs the seed. |
| T-02-10-06 | Repudiation | Seed succeeds but log gets lost — no record of what was inserted | mitigate | `logger.info("seed complete: ...")` final summary line. Logger output goes to stdout in v1; Phase 5 adds remote sinks if needed. |
| T-02-10-07 | Information Disclosure | `mongoose.disconnect()` failing → connection leak across re-runs | accept | Bun process exits after `process.exit(0|1)`; OS cleans up FDs. Connection leak is per-invocation, not accumulating. |
| T-02-10-08 | Tampering | An attacker with shell access modifies seed users (e.g., adds backdoor admin) | accept | v1 dev-only; threat model out of scope for template. Production hardening is consumer responsibility. |

The script's net risk is "plaintext passwords in repo" (T-02-10-01), mitigated by Phase 8's rehash and the explicit non-CI policy.
</threat_model>

<verification>
- `scripts/seed.ts` exists; all grep gates pass.
- `npx tsc --noEmit` exits 0.
- `bun lint` exits 0 (scripts/ in globalIgnores).
- `bun run check:foundations` exits 0.
- `bun run build` exits 0.
- Optional manual smoke (if Docker available): two-pass seed → counts confirm 2 users with auto-generated uid/id, counter shows `seq: 2`.
</verification>

<success_criteria>
- `scripts/seed.ts` exists and runs (`bun run seed`) idempotently against the docker-compose Mongo.
- `Model.create()` per user — plugins fire, uid + id auto-generated.
- `syncIndexes()` ensures unique email index before inserts (Pitfall B).
- Plaintext "12345" passwords + JSDoc note (Phase 8 rehashes).
- Clean exit (0 or 1) + mongoose disconnect.
- Build/lint/typecheck/Phase 1 smoke all green.
</success_criteria>

<output>
After completion, create `.planning/phases/02-database-mongoose/02-10-seed-script-SUMMARY.md` capturing:
- Script LOC + structure.
- Confirmation of all gate commands.
- Whether the docker-up + `bun run seed` end-to-end smoke was run on the executor's machine (record yes/no + insert counts).
- Note: "Phase 8 will rehash these passwords with argon2id; this seed remains untouched per D-11."
</output>
