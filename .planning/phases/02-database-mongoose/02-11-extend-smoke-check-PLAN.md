---
phase: 02-database-mongoose
plan: 11
type: execute
wave: 4
depends_on: ["02-03", "02-07"]
files_modified:
  - scripts/check-foundations.ts
autonomous: true
requirements: [DB-03, DB-06]
tags: [smoke-check, masking, serialize, objectid, weakset, db-uri-required, audit]

must_haves:
  truths:
    - "`bun run check:foundations` validates `ExceptionCode.DB_URI_REQUIRED === \"DB_URI_REQUIRED\"` (plan 02-03 enum entry emit-check)"
    - "`bun run check:foundations` validates `serialize({ toHexString: () => \"abc\", toString: () => \"abc\" })` returns the string (ObjectId duck-type from plan 02-07)"
    - "`bun run check:foundations` validates `serialize` on a cyclic object returns without throwing / stack overflow (WeakSet from plan 02-07)"
    - "`bun run check:foundations` validates `safe(async () => throw new Exception(\"DB_URI_REQUIRED\", 500))()` returns `[{ code: \"INTERNAL_SERVER_ERROR\", status: 500, ... }, null]` (masking from plan 02-07)"
    - "`bun run check:foundations` validates `safe(async () => throw new Exception(\"INVALID_CREDENTIALS\", 401))()` returns `[{ code: \"INVALID_CREDENTIALS\", status: 401 }, null]` (passthrough — not masked)"
    - "`bun run check:foundations` validates `safe(async () => throw new Exception(\"USER_NOT_FOUND\", 404))()` passes through (not masked — 4xx, non-sensitive prefix)"
    - "All 20 Phase 1 invariants still pass"
    - "The script still exits 0 on green / 1 on red, with `OK:` and `FAIL:` log lines"
  artifacts:
    - path: scripts/check-foundations.ts
      provides: "extended smoke check with 6+ new assertions covering masking + serialize upgrade"
      contains: ["DB_URI_REQUIRED", "looksLikeObjectId", "WeakSet", "isSensitive", "INTERNAL_SERVER_ERROR", "errors.internal", "INVALID_CREDENTIALS", "USER_NOT_FOUND"]
  key_links:
    - from: scripts/check-foundations.ts
      to: src/services/safe.ts
      via: "imports safe; calls safe-wrapped throw-only async functions to assert masking output shape"
      pattern: "test the masking by invoking safe() with rigged async fns"
    - from: scripts/check-foundations.ts
      to: src/services/serialize.ts
      via: "imports serialize; calls with rigged inputs (ObjectId-like + cyclic objects) and asserts outputs"
      pattern: "test the serialize upgrade directly"
    - from: scripts/check-foundations.ts
      to: src/services/exception.ts
      via: "imports ExceptionCode; asserts DB_URI_REQUIRED emit"
      pattern: "regression for plan 02-03's enum addition"
---

<objective>
Extend `scripts/check-foundations.ts` (Phase 1 / Plan 01-08) with the Phase 2 acceptance criteria from CONTEXT D-42 and RESEARCH § Wave 0 Gaps:

1. **DB_URI_REQUIRED emit** (plan 02-03) — runtime regression check for the new enum member.
2. **serialize ObjectId duck-type** (plan 02-07) — duck-typed input returns the string form.
3. **serialize cycle-guard** (plan 02-07) — cyclic input does not throw / overflow.
4. **safe masking — sensitive (`DB_*`/`INFRA_*`/etc.) + status≥500** (plan 02-07) — masked to INTERNAL_SERVER_ERROR.
5. **safe passthrough — 4xx + non-sensitive prefix** (plan 02-07) — original code/status passes through.
6. **safe passthrough — 404 + non-sensitive code** (plan 02-07) — additional confirmation of the heuristic boundary.

Purpose:
- The smoke check is the portable regression net until Phase 10 brings Vitest (CONTEXT.md STATE.md "Phase 1 smoke check is the portable regression net until Phase 10").
- The new assertions guarantee that any future drift in `safe.ts` (e.g., someone removing `isSensitive` accidentally) or `serialize.ts` (someone restoring the older serialize without duck-typing) is caught BEFORE merge.
- The script also serves as live documentation of the masking contract: a reader can run `bun run check:foundations` and read the OK lines to see "what masking actually does at runtime."

Output: One file modified, adding ~6-8 new assertions after the existing Phase 1 block. Script still exits 0 on green; the existing 20 assertions stay intact.

Out of scope:
- Vitest migration of these assertions — Phase 10 (TEST-02).
- Husky wiring (`pre-commit` runs the smoke) — Phase 11 (DEVX-02).
- Real MongoDB integration smoke (the DB connect path) — out of scope here; plan 02-10's seed is the manual end-to-end check.
- ObjectId stringification check using actual Mongoose ObjectId — we use a duck-type literal because the smoke runs without Mongo / without `connect()`.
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
@src/services/safe.ts
@src/services/serialize.ts
@src/services/exception.ts

<interfaces>
<!-- Current scripts/check-foundations.ts shape (Plan 01-08, 80 lines): -->
<!--   import { DBCollection } from "@/modules/database"; -->
<!--   import { Exception, ExceptionCode } from "@/services/exception"; -->
<!--   import { Logger } from "@/services/logger"; -->
<!--   const logger = new Logger("scripts/check-foundations"); -->
<!--   function assert(condition: unknown, message: string): asserts condition { -->
<!--     if (!condition) { logger.error(`FAIL: ${message}`); process.exit(1); } -->
<!--     logger.info(`OK:   ${message}`); -->
<!--   } -->
<!--   ... 20 Phase 1 assertions ... -->
<!--   logger.info("All foundations checks passed."); -->
<!--   process.exit(0); -->

<!-- Phase 2's new assertions plug in AFTER assertion 5 (FOUND-02 codes loop) and BEFORE the trailing -->
<!-- "All foundations checks passed." log. They get section header `// 6. Phase 2 ...`. -->

<!-- safe() at runtime returns a function. To assert its tuple shape, we:                            -->
<!--   const masked = await safe(async () => { throw new Exception("DB_URI_REQUIRED", 500); })();   -->
<!--   assert(masked[0]?.code === "INTERNAL_SERVER_ERROR" && masked[0]?.status === 500, ...);       -->
<!--   assert(masked[1] === null, ...);                                                              -->
<!-- The `safe()` wrapper internally calls `unstable_rethrow(error)`. For a non-navigation Exception, -->
<!-- it's a no-op. So inside check-foundations (no Next request context), the call just throws like -->
<!-- a normal Exception and the masking flow runs. Verified by reading src/services/safe.ts post-plan-02-07. -->
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Extend `scripts/check-foundations.ts` with 6 Phase 2 assertions (DB_URI_REQUIRED + serialize upgrade + safe masking)</name>
  <files>scripts/check-foundations.ts</files>
  <read_first>
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/scripts/check-foundations.ts — current full contents (Plan 01-08 / 80 lines)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-RESEARCH.md § Wave 0 Gaps + § Pattern 7 gotchas + § Pattern 8 acceptance criteria (lines 693-700)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-CONTEXT.md D-42 — exact assertions for masking
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/services/safe.ts (post-plan-02-07) — masking shape
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/services/serialize.ts (post-plan-02-07) — looksLikeObjectId + WeakSet cycle-guard
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/services/exception.ts (post-plan-02-03) — DB_URI_REQUIRED enum entry
  </read_first>
  <action>
    Edit `/Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/scripts/check-foundations.ts`. Two precise modifications:

    **Modification A — Add imports for `safe` and `serialize` at the top:**

    Find the existing import block:

    ```ts
    import { DBCollection } from "@/modules/database";
    import { Exception, ExceptionCode } from "@/services/exception";
    import { Logger } from "@/services/logger";
    ```

    Replace with:

    ```ts
    import { DBCollection } from "@/modules/database";
    import { Exception, ExceptionCode } from "@/services/exception";
    import { Logger } from "@/services/logger";
    import { safe } from "@/services/safe";
    import { serialize } from "@/services/serialize";
    ```

    The two new imports follow the existing alphabetical-within-group ordering (`safe.ts` and `serialize.ts` come after `logger.ts`).

    **Modification B — Append new assertion blocks BEFORE the trailing `logger.info("All foundations checks passed.")`:**

    Find the existing trailing block:

    ```ts
    // 5. Bonus: validar que los 9 nuevos códigos de FOUND-02 existen en runtime.
    const newCodes = [
    	"INVALID_CREDENTIALS",
    	...
    	"EMAIL_TAKEN",
    ] as const;
    for (const code of newCodes) {
    	assert(ExceptionCode[code] === code, `FOUND-02 — ExceptionCode.${code} declarado en runtime`);
    }

    logger.info("All foundations checks passed.");
    process.exit(0);
    ```

    Insert the new Phase 2 block AFTER the FOUND-02 loop and BEFORE `logger.info("All foundations checks passed.");`:

    ```ts
    // 6. Phase 2 (plan 02-03) — DB_URI_REQUIRED emite en runtime.
    assert(ExceptionCode.DB_URI_REQUIRED === "DB_URI_REQUIRED", "Phase 2 (D-25) — ExceptionCode.DB_URI_REQUIRED declarado en runtime");

    // 7. Phase 2 (plan 02-07) — serialize stringifica ObjectId via duck-type.
    const fakeObjectId = { toHexString: () => "abc123", toString: () => "abc123" };
    const serializedObjectId = serialize({ id: fakeObjectId, name: "test" });
    assert(
    	(serializedObjectId as { id: unknown }).id === "abc123",
    	"Phase 2 (DB-03) — serialize() detecta ObjectId via toHexString() y devuelve el string",
    );

    // 8. Phase 2 (plan 02-07) — serialize tolera ciclos sin stack overflow (WeakSet cycle-guard).
    const cyclic: { name: string; self?: unknown } = { name: "cycle" };
    cyclic.self = cyclic;
    let cycleHandled = false;
    try {
    	serialize(cyclic);
    	cycleHandled = true;
    } catch {
    	cycleHandled = false;
    }
    assert(cycleHandled, "Phase 2 (DB-03) — serialize() tolera referencias cíclicas (WeakSet)");

    // 9. Phase 2 (plan 02-07) — safe() enmascara errores sensibles (status >= 500 + prefijo DB_).
    const maskedDb = await safe(async (): Promise<never> => {
    	throw new Exception("DB_URI_REQUIRED", 500, { message: "db.uri.required" });
    })();
    assert(maskedDb[0] !== null, "Phase 2 (D-42) — safe() devolvió error envelope cuando se lanzó DB_URI_REQUIRED");
    assert(maskedDb[0]?.code === "INTERNAL_SERVER_ERROR", "Phase 2 (D-42) — safe() enmascara DB_URI_REQUIRED → INTERNAL_SERVER_ERROR");
    assert(maskedDb[0]?.status === 500, "Phase 2 (D-42) — masked error status === 500");
    assert(
    	typeof maskedDb[0]?.details === "object" && (maskedDb[0]?.details as { message?: string })?.message === "errors.internal",
    	"Phase 2 (D-42) — masked error details.message === \"errors.internal\" (Phase 3 traducirá)",
    );
    assert(maskedDb[1] === null, "Phase 2 (D-42) — masked envelope's data slot is null");

    // 10. Phase 2 (plan 02-07) — safe() deja pasar 4xx no-sensibles transparentes (INVALID_CREDENTIALS).
    const passInvalidCreds = await safe(async (): Promise<never> => {
    	throw new Exception("INVALID_CREDENTIALS", 401, { message: "auth.invalid_credentials" });
    })();
    assert(passInvalidCreds[0]?.code === "INVALID_CREDENTIALS", "Phase 2 (D-42) — safe() deja pasar INVALID_CREDENTIALS sin enmascarar");
    assert(passInvalidCreds[0]?.status === 401, "Phase 2 (D-42) — INVALID_CREDENTIALS status preservado === 401");

    // 11. Phase 2 (plan 02-07) — safe() deja pasar USER_NOT_FOUND (404, no-sensitive prefix).
    const passUserNotFound = await safe(async (): Promise<never> => {
    	throw new Exception("USER_NOT_FOUND", 404, { message: "user.not_found" });
    })();
    assert(passUserNotFound[0]?.code === "USER_NOT_FOUND", "Phase 2 (D-42) — safe() deja pasar USER_NOT_FOUND sin enmascarar");
    assert(passUserNotFound[0]?.status === 404, "Phase 2 (D-42) — USER_NOT_FOUND status preservado === 404");

    logger.info("All foundations checks passed.");
    process.exit(0);
    ```

    Critical implementation specifics:

    1. **`as const` on the FOUND-02 array** — already in the file from Plan 01-08; unchanged.

    2. **The new assertions are NUMBERED 6-11** — continues the existing `// 1.` ... `// 5.` numbering. Each block carries a phase tag (`Phase 2 (D-XX)` or `Phase 2 (plan 02-XX)`) for traceability.

    3. **`safe()` invocation pattern** — `await safe(async (): Promise<never> => { throw new Exception(...) })()`. Two important details:
       - The inner async function is annotated `Promise<never>` to satisfy TS — it never returns normally. Without the annotation, TS infers `Promise<void>` and the `safe()` generic resolves to `Serialized<void>` which complicates the type narrowing.
       - The outer `()` invokes the wrapped function — `safe()` returns a function; we call it.

    4. **Tuple access via `[0]` / `[1]`** — `safe()`'s `SafeResult<T>` is `[ExceptionPrimitive | null, Serialized<T>]`. Access `[0]?.code` (optional chain because the type allows null), `[1]` (always the data slot).

    5. **`maskedDb[0]?.details as { message?: string }`** — `ExceptionPrimitive.details` is `Record<string, unknown> | undefined`; the cast narrows to access `.message` for the assertion.

    6. **Cycle assertion uses `try/catch + boolean flag`** — the `try/catch` shape is the only way to assert "did not throw" without false-positives from a wrong return value. The assertion checks `cycleHandled`.

    7. **`(serializedObjectId as { id: unknown }).id` cast** — `Serialized<T>` type doesn't expose the inner structure directly; the cast acknowledges we know what `serialize` returns for this rigged input.

    8. **No comparison to BSON-real ObjectId** — the smoke check is purposefully test-only. The duck-type literal (`toHexString` + `toString`) is what `looksLikeObjectId` checks; real ObjectIds have both. Plan 02-10's manual end-to-end smoke (mongo + seed) covers the real-ObjectId path.

    9. **All assertions are SYNCHRONOUS or `await`-ed** — the script is procedural (no `async main()`). The new safe-related assertions ARE async (because `safe` returns a Promise); they're `await`-ed in line.
       - WAIT: the existing script does NOT have async at the top level. Bun supports top-level await in `.ts` scripts by default — verified by `bun run scripts/check-foundations.ts` working without an `async main()` wrapper today. The new `await safe(...)` calls will work.
       - If Bun's top-level await semantics ever change (unlikely), the script would need to be wrapped in `async function main() { ... } main()`. Plan 02-11 documents the current Bun behavior — if a regression occurs, the executor adapts.

    10. **Phase 1's existing 20 assertions stay verbatim** — the new assertions APPEND, never replace.

    11. **Log line shape: `OK:   <message>` and `FAIL: <message>`** — preserved (the existing `assert` function handles it).

    12. **Final logger.info "All foundations checks passed."** stays — total assertion count goes from 20 to ~28 but the summary line is the same.

    13. **No `: any`** — D-21 invariant. Use `as { message?: string }` shape casts where needed.

    14. **No Mongo connection required** — every new assertion runs in-process without `connect()`. The script remains "Mongo-not-needed" for the smoke check.

    Do NOT:
    - Add a `connect()` test — that's plan 02-10's smoke (end-to-end with Docker).
    - Add an assertion that DB_URI_REQUIRED IS in SENSITIVE_CODES (it isn't — it's caught by the prefix, not the set).
    - Bump the final log line counter ("21 invariants" → "X invariants"). The summary line just says "All foundations checks passed." (no count).
    - Modify the assert helper — it works as-is.
    - Refactor to `async function main()` unless Bun complains (it won't in current versions).
  </action>
  <verify>
    <automated>
      grep -c '^import { safe } from "@/services/safe";$' scripts/check-foundations.ts | grep -qx 1 &&
      grep -c '^import { serialize } from "@/services/serialize";$' scripts/check-foundations.ts | grep -qx 1 &&
      grep -c 'ExceptionCode.DB_URI_REQUIRED === "DB_URI_REQUIRED"' scripts/check-foundations.ts | grep -qx 1 &&
      grep -c 'toHexString: () => "abc123"' scripts/check-foundations.ts | grep -qx 1 &&
      grep -c 'cyclic.self = cyclic;' scripts/check-foundations.ts | grep -qx 1 &&
      grep -c 'await safe(async ()' scripts/check-foundations.ts | grep -qE '^[3-9]$' &&
      grep -c '"DB_URI_REQUIRED"' scripts/check-foundations.ts | grep -qE '^[2-9]$' &&
      grep -c 'INTERNAL_SERVER_ERROR' scripts/check-foundations.ts | grep -qE '^[1-9]$' &&
      grep -c 'errors.internal' scripts/check-foundations.ts | grep -qx 2 &&
      grep -c 'INVALID_CREDENTIALS' scripts/check-foundations.ts | grep -qE '^[2-9]$' &&
      grep -c 'USER_NOT_FOUND' scripts/check-foundations.ts | grep -qE '^[2-9]$' &&
      grep -c 'All foundations checks passed' scripts/check-foundations.ts | grep -qx 1 &&
      grep -c '^process.exit(0);$' scripts/check-foundations.ts | grep -qx 1 &&
      grep -cE ': any( |,|;|=|>)' scripts/check-foundations.ts | grep -qx 0 &&
      npx tsc --noEmit &&
      bun lint &&
      bun run check:foundations &&
      bun run build
    </automated>
  </verify>
  <acceptance_criteria>
    - Two new imports present (`safe`, `serialize`).
    - DB_URI_REQUIRED assertion present (one occurrence — the assert message).
    - ObjectId duck-type fixture (`toHexString: () => "abc123"`) present.
    - Cycle fixture (`cyclic.self = cyclic;`) present.
    - At least three `await safe(async () =>` invocations (the three safe-based assertions: masked DB, passthrough INVALID_CREDENTIALS, passthrough USER_NOT_FOUND).
    - `INTERNAL_SERVER_ERROR` referenced (the masked code expected by assertion).
    - `errors.internal` referenced (the masked details message — twice: once in safe.ts source string match, once in assertion check).
    - Phase 1's existing structure preserved: `// 1. ExceptionCode emite ...`, `// 2. DBCollection emite ...`, etc. up to `// 5. Bonus FOUND-02 codes loop`, then NEW `// 6. ... // 11. ...`, then trailing `logger.info("All foundations checks passed."); process.exit(0);`.
    - `bun run check:foundations` exits 0 — ALL assertions (Phase 1's 20 + Phase 2's ~10) pass.
    - The script's stdout includes new `OK:` lines for each Phase 2 assertion (visible via `bun run check:foundations 2>&1 | grep -c '^OK:'` returns ≥ 28).
    - `npx tsc --noEmit` exits 0.
    - `bun lint` exits 0.
    - `bun run build` exits 0 (the build doesn't include scripts/; this verifies no accidental cross-imports broke).
    - No `: any`.
  </acceptance_criteria>
  <done>
    `scripts/check-foundations.ts` extended with 6 Phase 2 assertion blocks (DB_URI_REQUIRED emit, serialize duck-type, serialize cycle-guard, safe masking, safe passthrough × 2). `bun run check:foundations` exits 0 with ~28 OK lines. Phase 2 acceptance criteria from CONTEXT D-42 fully validated.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| Smoke check script ↔ application code | The script imports + invokes services to verify their contract; it has no auth/data trust boundary. |
| Test fixtures ↔ runtime behavior | Rigged inputs (`fakeObjectId`, `cyclic`) exercise paths that real inputs would also hit; correct behavior is the assertion subject. |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-02-11-01 | Tampering | Test fixtures drifting from real behavior (e.g., real ObjectId not detected because the duck-type doesn't match Mongoose's actual property) | mitigate | The duck-type fixture `{ toHexString: () => ..., toString: () => ... }` matches the actual BSON ObjectId interface (verified RESEARCH § Pattern 7 — `toHexString()` is the canonical accessor). Plan 02-10's manual end-to-end smoke (seed + mongosh) exercises the real-ObjectId path. |
| T-02-11-02 | Repudiation | Future drift in safe.ts (someone removes `isSensitive`) goes undetected | mitigate | Assertions 9-11 would FAIL if `isSensitive` is removed (the masking branch wouldn't execute → INVALID_CREDENTIALS-style passthrough instead of mask). `bun run check:foundations` exits 1, blocking merge (once Husky is wired in Phase 11). |
| T-02-11-03 | DoS | Cycle assertion itself stack-overflows the smoke runner | mitigate | The whole point of the assertion: if `serialize` does NOT cycle-guard, the `try { serialize(cyclic); }` throws and `catch` sets `cycleHandled = false`, the assertion fails LOUDLY. The fixture is small (1 object referencing itself) — even if cycle-guard fails, the stack overflow is bounded by Node's default 10000 frames. |
| T-02-11-04 | Information Disclosure | `errors.internal` key changing without `safe.ts` update → smoke check + i18n drift | mitigate | The smoke explicitly asserts the literal `"errors.internal"` — any rename in `safe.ts` AND the smoke check stay in sync (both must be updated). Phase 3 translates the key; the smoke is the cross-phase contract. |
| T-02-11-05 | Tampering | Adding new sensitive prefixes without updating the smoke → coverage gap | accept | New prefixes (`STRIPE_`, etc.) would require new assertions to cover. The smoke is best-effort; full coverage comes in Phase 10's Vitest suite. For v1, the existing prefix tests (DB_) plus the heuristic (status >= 500) cover the canonical use cases. |
| T-02-11-06 | Information Disclosure | Smoke check failing in CI exposes internal masked error details in CI logs | accept | The script prints `OK:`/`FAIL:` lines, never raw masked exception details (the assertions only check shape, they don't log the original error). In v1 there's no CI (DEVX-... — Phase 11) so this is moot. |

The smoke check is regression infrastructure; it doesn't introduce attack surface, it adds it.
</threat_model>

<verification>
- All grep gates above pass.
- `bun run check:foundations` exits 0 with ~28 `OK:` log lines (count >= 28).
- `npx tsc --noEmit` exits 0.
- `bun lint` exits 0.
- `bun run build` exits 0.
- Manual: visually inspect the smoke output to confirm new Phase 2 assertion messages appear (D-42, DB-03, plan 02-07 references).
</verification>

<success_criteria>
- Phase 1's 20 invariants STILL pass (no regression).
- Six new Phase 2 assertion blocks cover: DB_URI_REQUIRED emit, serialize ObjectId duck-type, serialize cycle-guard, safe masks DB_URI_REQUIRED, safe passes through INVALID_CREDENTIALS, safe passes through USER_NOT_FOUND.
- The smoke is Mongo-not-required (no `connect()` call).
- `bun run check:foundations` exits 0.
</success_criteria>

<output>
After completion, create `.planning/phases/02-database-mongoose/02-11-extend-smoke-check-SUMMARY.md` capturing:
- Number of assertions before (20) and after (~28).
- List of new assertion messages (one per OK line introduced).
- Confirmation of all 4 gate commands (tsc, lint, check:foundations, build).
- Final phase-end status note: "Phase 2 complete — `tsc + lint + check:foundations + build` all green; `db.Users` is a Mongoose Model; masking + serialize upgrade landed; seed available via `bun run seed` after docker compose."
</output>
