---
phase: 02-database-mongoose
plan: 07
type: execute
wave: 2
depends_on: ["02-03"]
files_modified:
  - src/services/serialize.ts
  - src/services/safe.ts
autonomous: true
requirements: [DB-03]
tags: [services, serialize, objectid, weakset, error-masking, safe, sensitive-prefixes, defense-in-depth]

must_haves:
  truths:
    - "`serialize()` stringifies a BSON `ObjectId` via duck-typed `toHexString()` (no `import { Types } from \"mongoose\"`)"
    - "`serialize()` handles cyclic references via WeakSet without stack overflow"
    - "Existing `serialize` call sites (`safe.ts:43`) keep working — public signature unchanged"
    - "`safe()` masks any thrown `Exception` whose `status >= 500` OR whose `code` starts with a sensitive prefix (`DB_`, `INFRA_`, `STRIPE_`, `S3_`, `EMAIL_DRIVER_`, `UPLOAD_DRIVER_`) OR whose `code` is in `SENSITIVE_CODES`"
    - "When masked, the client receives `{ code: \"INTERNAL_SERVER_ERROR\", status: 500, details: { message: \"errors.internal\" } }` and the Logger captures `{ code, status, details }` of the original error"
    - "`unstable_rethrow(error)` STILL runs FIRST in the catch block — Next navigation signals propagate before masking logic (Pitfall G)"
    - "Non-sensitive 4xx errors (`USER_NOT_FOUND` 404, `INVALID_CREDENTIALS` 401) pass through transparently"
  artifacts:
    - path: src/services/serialize.ts
      provides: "extended serialize with ObjectId duck-typing + WeakSet cycle-guard"
      contains: ["looksLikeObjectId", "toHexString", "_bsontype", "WeakSet", "_visited"]
    - path: src/services/safe.ts
      provides: "extended safe() with isSensitive masking after unstable_rethrow"
      contains: ["SENSITIVE_PREFIXES", "SENSITIVE_CODES", "isSensitive", "masked internal error", "errors.internal"]
  key_links:
    - from: src/services/safe.ts
      to: src/services/exception.ts
      via: "imports ExceptionCode for typed SENSITIVE_CODES set + new Exception(\"INTERNAL_SERVER_ERROR\", 500, ...)"
      pattern: "SENSITIVE_CODES = new Set<ExceptionCode>"
    - from: src/services/safe.ts
      to: src/services/logger.ts
      via: "logger.error(\"masked internal error\", { code, status, details }) captures the original"
      pattern: "new Logger(\"services/safe\")"
    - from: src/services/serialize.ts
      to: src/modules/database/users/model.ts
      via: "Mongoose ObjectId emitted by `.lean()` reads gets stringified at the safe boundary without coupling services to mongoose"
      pattern: "duck-typing via toHexString — eslint-plugin-boundaries blocks services → modules"
---

<objective>
Land the two services upgrades that close the Phase 2 client-facing contract:

1. **`src/services/serialize.ts`** — extend with **ObjectId duck-typing** (no mongoose import, eslint-boundaries blocks services → modules) and **WeakSet cycle-guard** (prevents stack overflow on cyclic populated docs). Closes DB-03.

2. **`src/services/safe.ts`** — extend the catch block to **mask sensitive errors** (status ≥ 500, sensitive-prefixed codes, or explicit SENSITIVE_CODES set) into a generic `INTERNAL_SERVER_ERROR/500` envelope while the Logger captures the original. Closes the v1 security control of Phase 2 (CONTEXT D-38..D-42 + RESEARCH § Security Domain V7.1).

Both files are in `src/services/` (transversal), both are extended in place (no new files), and both already exist with the right shape — these are surgical extensions, not rewrites.

Purpose:
- Plan 02-09's session migration calls `.findOne().lean<DBUser>()` which returns a POJO carrying `_id: ObjectId`. Without `serialize`'s ObjectId handling, the client receives `{ _id: { _bsontype: "ObjectId", id: <Buffer> } }` (garbage). With it: `_id` is stripped by `omitedKeys`, AND any embedded ObjectId elsewhere stringifies cleanly.
- Plan 02-05's `connect()` throws `Exception("DB_URI_REQUIRED", 500, ...)` when `MONGODB_URI` is missing. Without masking, the client learns the template uses MongoDB AND that env config is broken. With masking, the client sees the same generic 500 regardless of the underlying failure.
- Plan 02-10's smoke check extends `scripts/check-foundations.ts` to verify both behaviors.

This plan can land in parallel with plan 02-05 (connect) and 02-06 (plugins) — distinct files, no conflict. Only depends on plan 02-03 (the `DB_URI_REQUIRED` enum member that `SENSITIVE_PREFIXES` will mask).

Output:
- Extended `src/services/serialize.ts` (~85 LOC after extension).
- Extended `src/services/safe.ts` (~85 LOC after extension).

Out of scope:
- Adding `serialize` tests to smoke check — plan 02-10.
- Adding masking assertions to smoke check — plan 02-10.
- Moving `SENSITIVE_PREFIXES` to its own file (`src/services/error-masking.ts`) — CONTEXT D-40 explicitly defers until "futuro phase decide."
- i18n catalog for `errors.internal` and `db.uri.required` — Phase 3.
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
@src/services/serialize.ts
@src/services/safe.ts
@src/services/exception.ts
@src/services/logger.ts
@eslint.config.mjs

<interfaces>
<!-- Current src/services/serialize.ts (verbatim, plan 02-07 EXTENDS this):                          -->
<!--                                                                                                 -->
<!-- function isPlainObject(value: object): boolean { ... }                                          -->
<!-- type SerializedOptions = { omitedKeys?: string[]; };                                            -->
<!-- export type Serialized<T> = T extends null ? null : ... Omit<T, "_id" | "__v"> : T;             -->
<!-- export const serialize = <T extends object>(data: T, options: SerializedOptions = {}): Serialized<T> => { -->
<!--   const { omitedKeys = ["_id", "__v", "password"] } = options;                                  -->
<!--   if (data === null) return null as ...;                                                        -->
<!--   ... base cases ...                                                                            -->
<!--   if (Array.isArray(data)) return data.map((item) => serialize(item, options)) as ...;          -->
<!--   if (!isPlainObject(data) && "toString" in data && typeof data.toString === "function") {     -->
<!--     return data.toString() as ...;                                                              -->
<!--   }                                                                                             -->
<!--   const newData: Record<string, unknown> = {};                                                  -->
<!--   for (const key in data) { ... };                                                              -->
<!--   return newData as ...;                                                                        -->
<!-- };                                                                                              -->
<!--                                                                                                 -->
<!-- Current src/services/safe.ts (verbatim, plan 02-07 EXTENDS the catch):                          -->
<!--                                                                                                 -->
<!-- import { unstable_rethrow } from "next/navigation";                                             -->
<!-- import { Exception, ExceptionPrimitive } from "./exception";                                    -->
<!-- import { serialize, Serialized } from "./serialize";                                            -->
<!-- type SafeFn<T extends (...args: never[]) => unknown> = (...args: Parameters<T>) => ReturnType<T>; -->
<!-- type AwaitedResult<T> = T extends Promise<infer U> ? U : T;                                     -->
<!-- export type SafeResult<T> = [ExceptionPrimitive | null, Serialized<T>];                         -->
<!-- export function safe<T extends SafeFn<T>>(fn: T) {                                              -->
<!--   return async (...args: Parameters<T>): Promise<SafeResult<...>> => {                          -->
<!--     try {                                                                                       -->
<!--       const result = await fn(...args);                                                        -->
<!--       return [null, serialize(result as object) as Serialized<...>];                             -->
<!--     } catch (error) {                                                                            -->
<!--       unstable_rethrow(error);                                                                   -->
<!--       const exception = Exception.from(error);                                                   -->
<!--       return [exception.toJSON(), null as ...];                                                 -->
<!--     }                                                                                            -->
<!--   };                                                                                              -->
<!-- }                                                                                                 -->

<!-- eslint.config.mjs (line 50): { from: "services", allow: ["services", "constants", "types"] }   -->
<!-- This is why serialize CANNOT `import { Types } from "mongoose"` — mongoose is matched by       -->
<!-- the `infra` element pattern (`src/modules/database/**`), but services can only reach           -->
<!-- services/constants/types AND third-party packages NOT matched by any element pattern.          -->
<!-- mongoose is a third-party package; checking the rule shape: third-party imports are            -->
<!-- implicitly allowed (eslint-plugin-boundaries only governs internal patterns). HOWEVER          -->
<!-- the project convention (AGENTS.md "Acceso a datos: única vía @/modules/database") forbids      -->
<!-- importing mongoose from services. Duck-typing keeps the convention.                             -->

<!-- Pitfall G ordering (RESEARCH):                                                                  -->
<!-- 1. unstable_rethrow(error)  ← navigation/dynamic signals propagate                              -->
<!-- 2. Exception.from(error)    ← normalize to Exception                                            -->
<!-- 3. isSensitive(exception)?  ← mask if sensitive                                                 -->
<!-- 4. log + return masked      OR    return passthrough                                            -->
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Extend `src/services/serialize.ts` with ObjectId duck-typing + WeakSet cycle-guard</name>
  <files>src/services/serialize.ts</files>
  <read_first>
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/services/serialize.ts — current full contents
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-RESEARCH.md § Pattern 7 (FULL — ObjectId duck-typing + WeakSet cycle-guard, exact shape) + § Pitfall D (defense-in-depth password stripping)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-PATTERNS.md § `src/services/serialize.ts (modified — ObjectId duck-typing + WeakSet)` — verbatim shape, three additions enumerated
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-CONTEXT.md D-30, D-31 — duck-typing required (NOT `import { Types } from "mongoose"`)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/eslint.config.mjs line 50 — services → modules denied (this is WHY duck-typing is required)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/AGENTS.md § "Acceso a datos" — única vía `@/modules/database` (services CANNOT import mongoose)
  </read_first>
  <action>
    Edit `/Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/services/serialize.ts` IN PLACE. Three precise additions, preserving every existing line:

    **Addition 1 — `looksLikeObjectId` helper (above `isPlainObject`):**

    Insert this block immediately before the existing `function isPlainObject` (top of file, with one blank line separator after):

    ```ts
    /**
     * Duck-type para detectar `ObjectId` (u otros tipos BSON con representación string).
     *
     * Por qué NO `value instanceof mongoose.Types.ObjectId`:
     *   `src/services/` es transversal. `eslint-plugin-boundaries` (eslint.config.mjs:50)
     *   bloquea `services → modules`, y `mongoose` se importa solamente desde `@/modules/database`
     *   (AGENTS.md § "Acceso a datos"). Importar mongoose acá viola la convención.
     *
     * Heurística:
     *   - `toHexString()` es el accessor canónico del BSON spec — vive desde BSON 1.0 y
     *     sobrevive renames internos del driver bson.
     *   - `_bsontype === "ObjectId"` lo agrega bson 6.x; redundancia útil como signal extra.
     *
     * Cualquier objeto que pase este check se stringifica con `.toString()` (ObjectId imprime
     * 24 hex chars; mismo formato que `_id.toHexString()`).
     */
    function looksLikeObjectId(value: object): boolean {
    	return (
    		typeof (value as { toHexString?: unknown }).toHexString === "function" ||
    		(value as { _bsontype?: unknown })._bsontype === "ObjectId"
    	);
    }
    ```

    **Addition 2 — extend `SerializedOptions` with internal `_visited` field:**

    Replace the existing:

    ```ts
    type SerializedOptions = {
    	omitedKeys?: string[];
    };
    ```

    with:

    ```ts
    type SerializedOptions = {
    	omitedKeys?: string[];
    	/**
     	* Set interno para cycle-guard: tracking de objetos ya visitados durante el walk recursivo.
     	* Prefijado con `_` para señalar "no la pases vos; el serializer la mantiene".
     	* Cuando un objeto se encuentra dos veces (referencia cíclica), `serialize` devuelve `null`
     	* en vez de overflow del call stack.
     	*/
    	_visited?: WeakSet<object>;
    };
    ```

    **Addition 3 — rework `serialize` body to detect ObjectId + cycle-guard + propagate `_visited` through recursion.**

    Replace the existing `serialize` body (every line from `const { omitedKeys = ...` through the final `return newData as Serialized<T>;`) with:

    ```ts
    	const { omitedKeys = ["_id", "__v", "password"], _visited = new WeakSet<object>() } = options;

    	if (data === null) return null as unknown as Serialized<T>;
    	if (data === undefined) return undefined as unknown as Serialized<T>;
    	if (typeof data === "string") return data;
    	if (typeof data === "number") return data;
    	if (typeof data === "boolean") return data;
    	if (typeof data === "bigint") return data;
    	if (data instanceof Date) return data.toISOString() as unknown as Serialized<T>;

    	// ObjectId / BSON primitive con representación string (duck-typed — sin import de mongoose).
    	if (looksLikeObjectId(data)) {
    		return (data as { toString(): string }).toString() as unknown as Serialized<T>;
    	}

    	// Cycle-guard: si ya visitamos este objeto, devolvemos null para romper el ciclo y
    	// preservar el call stack. RESEARCH § A3: graceful degradation > throw.
    	if (_visited.has(data)) {
    		return null as unknown as Serialized<T>;
    	}
    	_visited.add(data);

    	if (Array.isArray(data)) {
    		return data.map((item) =>
    			typeof item === "object" && item !== null ? serialize(item, { ...options, _visited }) : item,
    		) as Serialized<T>;
    	}

    	if (!isPlainObject(data) && "toString" in data && typeof data.toString === "function") {
    		return data.toString() as unknown as Serialized<T>;
    	}

    	const newData: Record<string, unknown> = {};
    	for (const key in data) {
    		if (omitedKeys.includes(key)) continue;

    		const item = data[key];
    		if (typeof item === "object" && item !== null) {
    			newData[key] = serialize(item, { ...options, _visited });
    			continue;
    		}

    		newData[key] = item;
    	}

    	return newData as Serialized<T>;
    ```

    The exported `Serialized<T>` type stays unchanged — backwards-compatible for `safe.ts` and any other consumer.

    Critical implementation specifics:

    1. **ObjectId check is INSERTED BEFORE the existing `!isPlainObject(data) && "toString" in data` block** (RESEARCH Pattern 7 specifies this ordering). Without it, the generic `toString` fallback would also stringify ObjectIds — correct outcome but unclear intent. Explicit duck-typing makes the audit traceable: "we knew about ObjectId and handled it on purpose."

    2. **WeakSet cycle-guard added BEFORE Array/object recursion** (RESEARCH Pattern 7 + PITFALLS § Pitfall 23). The `_visited.has(data)` check returns `null` on cycle. RESEARCH § A3 documents the choice over throwing (graceful degradation).

    3. **`{ ...options, _visited }` propagation** — the WeakSet is passed through recursion via the options bag. CRITICAL: passing `options` directly would mean a NEW WeakSet at each recursion level (because `_visited = new WeakSet()` is the default when the key is absent). Spreading + explicit `_visited` is the only correct propagation.

    4. **`_visited.add(data)` BEFORE recursion** — ensures the current node is marked before any child walk, so a child re-pointing back to us hits the cycle-guard.

    5. **No new imports** — `WeakSet` is a built-in, no third-party dep. Mongoose stays excluded (eslint-boundaries enforces).

    6. **Public signature unchanged** — `serialize<T extends object>(data: T, options?: SerializedOptions): Serialized<T>`. Existing call site `safe.ts:43` (`serialize(result as object)`) keeps working because the second parameter is optional and defaults to `{}`.

    7. **`omitedKeys` default still includes `password`** — defense-in-depth + RESEARCH § Pitfall D (two-layer defense: schema `toJSON` strips at the ORM layer, `serialize.ts` strips at the service layer).

    8. **`isPlainObject` unchanged** — still drops to `toString` for non-plain non-ObjectId objects. ObjectId is now handled explicitly above; Date is handled in its own branch above; cycle is handled in its own branch above.

    9. **JSDoc en español** — added on both new helpers + on `_visited` field. CONVENTIONS § Comments § JSDoc.

    10. **Indentation: tabs** (Prettier config). The existing file uses tabs — preserve.

    Do NOT:
    - Import mongoose (eslint-boundaries blocks; AGENTS.md inviolable).
    - Throw on cycle (RESEARCH § A3 recommended return-null).
    - Add a new `cycleStrategy: "throw" | "null"` option — overscope; A3 + D-30 chose return-null.
    - Modify `Serialized<T>` type — backwards-compat is critical.
    - Use `any`.
    - Add a `serializeMany` or `deserialize` helper — overscope.
  </action>
  <verify>
    <automated>
      grep -c '^function looksLikeObjectId(value: object): boolean {$' src/services/serialize.ts | grep -qx 1 &&
      grep -c 'toHexString' src/services/serialize.ts | grep -qx 2 &&
      grep -c '_bsontype' src/services/serialize.ts | grep -qx 2 &&
      grep -c 'WeakSet<object>' src/services/serialize.ts | grep -qx 2 &&
      grep -c '_visited' src/services/serialize.ts | grep -qE '^[5-9]$|^[1-9][0-9]+$' &&
      grep -c 'if (looksLikeObjectId(data))' src/services/serialize.ts | grep -qx 1 &&
      grep -c 'if (_visited.has(data))' src/services/serialize.ts | grep -qx 1 &&
      grep -c 'from "mongoose"' src/services/serialize.ts | grep -qx 0 &&
      grep -c 'import.*mongoose' src/services/serialize.ts | grep -qx 0 &&
      grep -cE ': any( |,|;|=|>)' src/services/serialize.ts | grep -qx 0 &&
      npx tsc --noEmit
    </automated>
  </verify>
  <acceptance_criteria>
    - `function looksLikeObjectId(value: object): boolean` defined.
    - Body of `looksLikeObjectId` references both `toHexString` (callable) AND `_bsontype === "ObjectId"`.
    - `WeakSet<object>` is mentioned at least twice (in the type and as the default value).
    - `_visited` appears multiple times: in the type definition, in the destructured default, in the `.has(data)` check, in the `.add(data)` call, and in the two recursion call sites (`{ ...options, _visited }`).
    - `if (looksLikeObjectId(data))` branch present.
    - `if (_visited.has(data))` branch present.
    - NO mongoose import anywhere (`grep -c 'mongoose' src/services/serialize.ts` returns 0).
    - No `: any` annotation.
    - Public `serialize` signature unchanged (still `<T extends object>(data: T, options?: SerializedOptions): Serialized<T>`).
    - `npx tsc --noEmit` exits 0.
    - `bun lint` exits 0 — boundaries check passes (no `services → modules` import).
    - `bun run check:foundations` exits 0.
    - Runtime smoke (ObjectId duck-type): `bun -e "import('./src/services/serialize.ts').then(m => process.stdout.write(m.serialize({ id: { toHexString: () => 'abc123', toString: () => 'abc123' } }).id + '\n'))"` prints `abc123` (or the whole object serializes such that the inner ObjectId mock stringifies to "abc123" — exact shape depends on `omitedKeys`; for a non-`_id` key the value passes through `looksLikeObjectId` and stringifies).
    - Runtime smoke (cycle): a script that builds `const a: any = {}; a.self = a;` then `serialize(a)` returns without throwing and without exceeding the call stack. Plan 02-10 enshrines this as a `check-foundations` assertion.
  </acceptance_criteria>
  <done>
    `serialize` handles `ObjectId` via duck-typing, prevents stack overflow on cycles, keeps the public API unchanged, lints clean, typechecks clean, and does not regress the Phase 1 smoke check.
  </done>
</task>

<task type="auto">
  <name>Task 2: Extend `src/services/safe.ts` with isSensitive masking in the catch block</name>
  <files>src/services/safe.ts</files>
  <read_first>
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/services/safe.ts — current full contents (plan 01-04 from Phase 1 finalized the unstable_rethrow shape)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-RESEARCH.md § Pattern 8 (FULL — isSensitive + SENSITIVE_PREFIXES + SENSITIVE_CODES + catch reorder) + § Pitfall G (ORDER: unstable_rethrow → Exception.from → isSensitive → mask/passthrough)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-PATTERNS.md § `src/services/safe.ts (modified — error masking)` — three additions enumerated + final catch shape
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-CONTEXT.md D-38..D-42 — locked decisions (prefixes list, SENSITIVE_CODES empty in v1, masked default Exception default)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/services/exception.ts — `ExceptionCode` type + `Exception` constructor signature (`code | keyof typeof ExceptionCode`)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/services/logger.ts — Logger constructor + `.error(...args: unknown[])`
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-RESEARCH.md § A4 — Phase 2 adds `details: { message: "errors.internal" }` to the masked Exception so Phase 3 (i18n) has a key to translate
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/AGENTS.md § Patrones obligatorios — safe + Exception + Logger + validate skeleton
  </read_first>
  <action>
    Edit `/Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/services/safe.ts` IN PLACE. Three precise additions:

    **Addition 1 — extend the imports + add a file-level `logger`:**

    Find the existing top-of-file imports:

    ```ts
    import { unstable_rethrow } from "next/navigation";
    import { Exception, ExceptionPrimitive } from "./exception";
    import { serialize, Serialized } from "./serialize";
    ```

    Replace with:

    ```ts
    import { unstable_rethrow } from "next/navigation";
    import { Exception, ExceptionCode, ExceptionPrimitive } from "./exception";
    import { Logger } from "./logger";
    import { serialize, Serialized } from "./serialize";

    const logger = new Logger("services/safe");
    ```

    Two changes:
    - Added `ExceptionCode` to the `./exception` import (needed for typed `SENSITIVE_CODES` set).
    - Added `Logger` import + file-level instance with tag `"services/safe"` (PATTERNS S3 convention; matches `Logger("session/actions")`, `Logger("database/connect")`).

    **Addition 2 — add masking constants + `isSensitive` helper (between imports and `type SafeFn`):**

    Insert this block AFTER `const logger = new Logger("services/safe");` and BEFORE `type SafeFn<T extends ...`:

    ```ts
    /**
     * Política de error masking (CONTEXT D-38..D-42).
     *
     * Defense-in-depth: errores que indican fault del server NUNCA deben leakear
     * su code/details al cliente. Tres heurísticas activan masking:
     *   1. `exception.status >= 500` — todo internal-server-error genérico.
     *   2. `exception.code` empieza con uno de los `SENSITIVE_PREFIXES` —
     *      familias de errores backend (DB, infra, vendors).
     *   3. `exception.code ∈ SENSITIVE_CODES` — override explícito para edge cases
     *      que no caen en (1) ni (2). Vacío en v1; se suma a futuro si aparecen.
     *
     * Si aplica masking: el `Logger` captura `{ code, status, details }` original
     * (audit trail) y el cliente recibe `Exception("INTERNAL_SERVER_ERROR", 500,
     * { message: "errors.internal" })`. La key `errors.internal` queda anotada
     * para que Phase 3 (i18n) la traduzca.
     */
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

    Critical specifics:
    - `as const` on the prefixes array narrows the element type to the union of literal strings. Required for the `.startsWith(prefix)` call to typecheck against `String.prototype.startsWith(searchString: string, ...)` since each element is now a known literal.
    - `new Set<ExceptionCode>([])` — typed Set explicitly against the closed enum. Empty in v1 (D-38 verbatim "Vacío en v1; sumar a futuro"). Adding a member later is `SENSITIVE_CODES.add(ExceptionCode.WRONG_CREDENTIALS)` — typechecked.
    - `exception.code as ExceptionCode` cast — the `Exception.code` type is `ExceptionCode | keyof typeof ExceptionCode`. For the Set.has check we need to coerce to one variant; the runtime values are identical strings (the keys are the values), so the cast is safe AND audit-by-inspection: any reader sees we acknowledged the union and chose the value side for set membership.
    - `String(exception.code)` — handles both variants of the union without a typeguard. `code` is always a string at runtime.

    **Addition 3 — rewrite the `catch` block in `safe()`:**

    Find the existing catch block:

    ```ts
    } catch (error) {
    	// Re-throw Next.js navigation y dynamic-render signals.
    	// `unstable_rethrow` throws si el error es un signal de Next; si no, devuelve void.
    	unstable_rethrow(error);

    	const exception = Exception.from(error);
    	return [exception.toJSON(), null as unknown as Serialized<AwaitedResult<ReturnType<T>>>];
    }
    ```

    Replace with:

    ```ts
    } catch (error) {
    	// 1. Propaga signals de Next (redirect/notFound/forbidden/unauthorized/bailout).
    	//    DEBE ir antes que cualquier otra lógica (Pitfall G — RESEARCH § Pattern 8).
    	unstable_rethrow(error);

    	// 2. Normaliza a Exception.
    	const exception = Exception.from(error);

    	// 3. Masking (D-38..D-42): si el error es sensible, el cliente recibe genérico
    	//    `INTERNAL_SERVER_ERROR/500` y el Logger guarda el original.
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

    Order is **non-negotiable** (Pitfall G + RESEARCH § Pattern 8 gotchas):
    1. `unstable_rethrow(error)` — Next signal preservation. If we ran masking first on a `redirect()` signal (which has `digest: "NEXT_REDIRECT;..."` shape), we'd lose the navigation.
    2. `Exception.from(error)` — normalize untyped throws to Exception.
    3. `isSensitive(exception)` — sensitivity check.
    4. Mask: log original + return generic 500.
    5. Passthrough: 4xx + non-sensitive code → return as-is.

    Critical specifics:

    - **`logger.error("masked internal error", { code, status, details })`** — the exact log string `"masked internal error"` is part of the audit-by-inspection contract; plan 02-10's smoke check (and future grep-based ops debugging) relies on it. Don't rephrase.

    - **`new Exception("INTERNAL_SERVER_ERROR", 500, { message: "errors.internal" }).toJSON()`** — RESEARCH § A4 + PATTERNS § Pattern S4. The `details.message = "errors.internal"` is an i18n key that Phase 3 will translate. v1 client UIs that resolve i18n keys get "Algo salió mal" / "Something went wrong"; UIs without i18n see the key directly (acceptable v1).

    - **`unstable_rethrow` already imported from `next/navigation`** — Phase 1 plan 01-04 finalized this. Don't change the import.

    - **No new `SafeFn` / `SafeResult` / `AwaitedResult` type changes** — D-21 (Phase 1) finalized them.

    - **JSDoc preserved** — the existing `/** Wrapper para ejecutar funciones... */` JSDoc above `safe` STAYS. Add a single sentence at the end of that JSDoc citing masking: append after the existing `@example` block:

    ```
    *
    * Política de masking: errores con `status >= 500`, code prefijado con
    * `DB_`/`INFRA_`/`STRIPE_`/`S3_`/`EMAIL_DRIVER_`/`UPLOAD_DRIVER_`, o en
    * `SENSITIVE_CODES`, se enmascaran como `INTERNAL_SERVER_ERROR` ante el
    * cliente. El `Logger` captura el original (CONTEXT D-38..D-42).
    ```

    Do NOT:
    - Move `SENSITIVE_PREFIXES` to its own file (D-40 defers to a future phase).
    - Add `INVALID_CREDENTIALS` to `SENSITIVE_CODES` — D-38 leaves the set empty in v1.
    - Strip `details` entirely from the masked Exception — D-42 + A4 say `details: { message: "errors.internal" }` for i18n.
    - Log secrets — D-41 makes thrower responsible for clean `details`.
    - Change `safe`'s public signature (existing consumers MUST keep working without modification).
    - Refactor `unstable_rethrow` handling (Phase 1 plan 01-04 finalized).
  </action>
  <verify>
    <automated>
      grep -c 'import { Exception, ExceptionCode, ExceptionPrimitive } from "./exception";' src/services/safe.ts | grep -qx 1 &&
      grep -c 'import { Logger } from "./logger";' src/services/safe.ts | grep -qx 1 &&
      grep -c 'new Logger("services/safe")' src/services/safe.ts | grep -qx 1 &&
      grep -c 'SENSITIVE_PREFIXES' src/services/safe.ts | grep -qE '^[2-9]$' &&
      grep -c 'SENSITIVE_CODES' src/services/safe.ts | grep -qE '^[2-9]$' &&
      grep -c 'function isSensitive(exception: Exception): boolean' src/services/safe.ts | grep -qx 1 &&
      grep -c 'exception.status >= 500' src/services/safe.ts | grep -qx 1 &&
      grep -c 'masked internal error' src/services/safe.ts | grep -qx 1 &&
      grep -c 'errors.internal' src/services/safe.ts | grep -qx 1 &&
      grep -c 'unstable_rethrow(error);' src/services/safe.ts | grep -qx 1 &&
      grep -cE 'isSensitive(exception)' src/services/safe.ts | grep -qx 1 &&
      grep -cE ': any( |,|;|=|>)' src/services/safe.ts | grep -qx 0 &&
      npx tsc --noEmit
    </automated>
  </verify>
  <acceptance_criteria>
    - Import line for `./exception` now includes `ExceptionCode` (3-item destructure).
    - `import { Logger } from "./logger";` present.
    - `const logger = new Logger("services/safe");` present (file-level instance).
    - `SENSITIVE_PREFIXES` array literal present with all 6 entries `"DB_"`, `"INFRA_"`, `"STRIPE_"`, `"S3_"`, `"EMAIL_DRIVER_"`, `"UPLOAD_DRIVER_"` — verify with `grep`:
      - `grep -c '"DB_", "INFRA_", "STRIPE_", "S3_", "EMAIL_DRIVER_", "UPLOAD_DRIVER_"' src/services/safe.ts` returns 1.
    - `SENSITIVE_CODES = new Set<ExceptionCode>([` present, body of set literal contains only the v1-empty comment (no enum members).
    - `function isSensitive(exception: Exception): boolean` present with the three checks (status, codes set, prefixes some).
    - In catch block: `unstable_rethrow(error);` appears EXACTLY ONCE and BEFORE the masking logic (verify order: line number of `unstable_rethrow` is < line number of `isSensitive(exception)` is < line number of `"masked internal error"`).
    - The masked-return Exception is `new Exception("INTERNAL_SERVER_ERROR", 500, { message: "errors.internal" })`.
    - The log call uses the literal string `"masked internal error"` and passes `{ code, status, details }` object.
    - No `: any` annotation.
    - Public `safe` signature unchanged.
    - `npx tsc --noEmit` exits 0.
    - `bun lint` exits 0 — eslint-plugin-boundaries allows services → services + constants + types; Logger + Exception + Serialized are all services.
    - `bun run build` exits 0.
    - `bun run check:foundations` exits 0 — Phase 1's 20 invariants STILL pass.
    - Runtime smoke (sensitive mask): `bun -e` script that creates a `safe(async () => { throw new Exception("DB_URI_REQUIRED", 500, { message: "db.uri.required" }); })()`, awaits, and asserts the returned envelope is `[{ code: "INTERNAL_SERVER_ERROR", status: 500, details: { message: "errors.internal" } }, null]`. Plan 02-10 enshrines this as a formal `check-foundations` assertion.
    - Runtime smoke (passthrough): the same `safe()` shape but throwing `Exception("INVALID_CREDENTIALS", 401, ...)` returns `[{ code: "INVALID_CREDENTIALS", status: 401, ... }, null]` (not masked).
  </acceptance_criteria>
  <done>
    `safe.ts` extends its catch with masking AFTER `unstable_rethrow`; `SENSITIVE_PREFIXES`, `SENSITIVE_CODES`, `isSensitive` all present; Logger captures originals; masked envelope carries `errors.internal` i18n key; signature unchanged; Phase 1 invariants intact.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| Server action ↔ client | The catch block of `safe()` IS the boundary; everything that crosses is `[ExceptionPrimitive, null]`. |
| Exception detail payload ↔ client | `details` field can carry context — must NOT carry secrets. Plan addresses by stripping during mask. |
| Mongoose document ↔ client (ObjectId stringification) | `serialize` is the boundary primitive — must convert ObjectId without leaking BSON internals. |
| Cyclic populated docs ↔ JSON serializer | A cycle would crash the server (stack overflow); WeakSet guards it. |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-02-07-01 | Information Disclosure | `DB_URI_REQUIRED` (and any `DB_*`, `INFRA_*`, vendor `*_DRIVER_*` codes) leaking to client → reveals stack + config issue | mitigate | `SENSITIVE_PREFIXES` matches all six families; any throw with such a code is masked to `INTERNAL_SERVER_ERROR/500` with only `details.message = "errors.internal"`. This is the v1 ASVS V7.1 control. |
| T-02-07-02 | Information Disclosure | 500-status internal errors leaking stack/code | mitigate | `status >= 500` heuristic masks ALL 500-class errors regardless of code. Defense-in-depth — even if a thrower forgets to use a sensitive prefix. |
| T-02-07-03 | Information Disclosure | `BSON ObjectId` raw object leaking via `JSON.stringify` (shape `{ _bsontype, id: <Buffer> }`) | mitigate | `serialize` strips `_id` via `omitedKeys` AND duck-typed-stringifies any other ObjectId via `toHexString()`. Two paths covered. |
| T-02-07-04 | DoS | Cyclic document (populate-of-populate-of-parent) crashes server with stack overflow | mitigate | `WeakSet` cycle-guard returns `null` on the second visit. Server keeps running; client sees a missing nested object. |
| T-02-07-05 | Information Disclosure | Original error code/status/details written to `Logger` reaching a remote sink in prod | accept | The Logger in v1 is `console`-only (Phase 5 introduces sinks). The log captures debugging info; the convention is "don't log raw secrets in details" (D-41). Phase 5 adds redaction if/when needed. |
| T-02-07-06 | Tampering | Adversary spoofs an error code starting with `DB_` to force the mask | accept | The mask makes errors LESS informative to the client, not more. Spoofing the prefix is "self-DoS" at worst — the client gets a generic 500. No exploit. |
| T-02-07-07 | Tampering | `unstable_rethrow` removed accidentally → masking eats Next signals (redirect/notFound/forbidden) | mitigate | Pitfall G + acceptance criteria gate: `unstable_rethrow` MUST appear EXACTLY ONCE and BEFORE the `isSensitive` check. The `npx tsc --noEmit` + smoke check + Phase 1 plan 01-04's audit notes are belt + braces. |
| T-02-07-08 | Information Disclosure | `errors.internal` i18n key reaching client without translation (Phase 3 not landed yet) | accept | Until Phase 3 ships catalogs, the client sees the literal key. Not a secret leak; just a UX papercut. |
| T-02-07-09 | Information Disclosure | `serialize` recursion leaking a function reference or class instance via `toString()` | mitigate | The `!isPlainObject(data) && "toString" in data` fallback stringifies; `toString` for most class instances is `[object Constructor]` — uninformative. ObjectId's `toString` IS informative (24 hex chars) and is exactly what we want. |
| T-02-07-10 | NoSQL injection at serialization | (not applicable) | accept | `serialize` is output-only; it operates on data already inside the application boundary. |

The plan adds the **primary security control of Phase 2** (RESEARCH § Security Domain V7.1 "Generic error to client"). Defense-in-depth at the `safe()` boundary + the `serialize()` boundary.
</threat_model>

<verification>
- Both files extended; all grep gates pass.
- `npx tsc --noEmit` exits 0.
- `bun lint` exits 0.
- `bun run build` exits 0.
- `bun run check:foundations` exits 0 (Phase 1 invariants intact).
- Two runtime smokes (sensitive mask, passthrough) behave as documented; plan 02-10 codifies them.
</verification>

<success_criteria>
- `serialize.ts` handles ObjectId duck-typed AND cycles via WeakSet without importing mongoose.
- `safe.ts` masks sensitive errors (status >= 500, sensitive prefixes, sensitive codes set) AFTER `unstable_rethrow`, BEFORE return.
- `Logger("services/safe")` captures the original code/status/details on every mask.
- Masked envelope is `Exception("INTERNAL_SERVER_ERROR", 500, { message: "errors.internal" }).toJSON()`.
- Non-sensitive 4xx errors pass through transparently.
- Both files' public APIs unchanged.
- Build/lint/typecheck/Phase 1 smoke all green.
</success_criteria>

<output>
After completion, create `.planning/phases/02-database-mongoose/02-07-services-upgrade-serialize-and-masking-SUMMARY.md` capturing:
- The exact `SENSITIVE_PREFIXES` list as landed.
- Confirmation that `SENSITIVE_CODES` is empty (v1).
- One-line diff stats for both files (`git diff --stat`).
- Confirmation of all 5 gate commands.
- Note: "plan 02-10 will add four assertions to `scripts/check-foundations.ts` validating these behaviors."
- Note: "no mongoose import landed in `serialize.ts` — duck-typing per D-31 + eslint-boundaries."
</output>
