---
phase: 02-database-mongoose
plan: 03
type: execute
wave: 1
depends_on: []
files_modified:
  - src/services/exception.ts
autonomous: true
requirements: [DB-06]
tags: [exception, enum, db-uri-required, masking-precursor]

must_haves:
  truths:
    - "`ExceptionCode.DB_URI_REQUIRED` exists at compile time and emits `\"DB_URI_REQUIRED\"` at runtime"
    - "`new Exception(\"DB_URI_REQUIRED\", 500, { message: \"db.uri.required\" })` typechecks without `as` casts"
    - "`Exception.isException({ code: \"DB_URI_REQUIRED\" })` returns true (FOUND-01 regression invariant carries over)"
    - "Phase 1's smoke check (`scripts/check-foundations.ts`) still passes — no regression"
  artifacts:
    - path: src/services/exception.ts
      provides: "`ExceptionCode` enum with `DB_URI_REQUIRED` appended after `EMAIL_TAKEN`"
      contains: ["DB_URI_REQUIRED = \"DB_URI_REQUIRED\""]
  key_links:
    - from: src/services/exception.ts
      to: src/modules/database/connect.ts
      via: "plan 02-05 throws new Exception(\"DB_URI_REQUIRED\", 500, ...)"
      pattern: "consumer waits on this plan's enum entry"
    - from: src/services/exception.ts
      to: src/services/safe.ts
      via: "plan 02-08 wires `SENSITIVE_PREFIXES` to mask any code starting with `DB_`"
      pattern: "the `DB_` prefix is the masking trigger that hides `DB_URI_REQUIRED` from the client"
---

<objective>
Add the single new ExceptionCode member that Phase 2 introduces: `DB_URI_REQUIRED`. Per CONTEXT D-25, this code was deliberately deferred from Phase 1's FOUND-02 batch and is added here, in Phase 2, **before** any plan throws it. This satisfies the AGENTS.md invariant: "Códigos de `Exception` que usás existen en `ExceptionCode`."

Purpose: Unblock plan 02-05 (connect.ts throws `DB_URI_REQUIRED` when `MONGODB_URI` is missing) and provide the first `DB_`-prefixed code that plan 02-08's error masking will use as its primary test fixture.

The Phase 1 plan 01-02 already converted `ExceptionCode` from `declare enum` to a real `export enum`, so this task is a single-line append plus a comment — no migration work.

Output: `src/services/exception.ts` with one new enum member, traceable by a comment tagging D-25.

Out of scope:
- Wiring `DB_URI_REQUIRED` into masking (`SENSITIVE_PREFIXES`) — plan 02-08 owns `src/services/safe.ts`.
- Throwing it from `connect.ts` — plan 02-05 owns that file.
- Updating `check-foundations.ts` smoke check to include this code — plan 02-10 owns the smoke-check extension.
- Adding an i18n key `db.uri.required` to message catalogs — Phase 3 (i18n) owns catalogs.
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/PROJECT.md
@.planning/STATE.md
@.planning/phases/02-database-mongoose/02-CONTEXT.md
@.planning/phases/02-database-mongoose/02-PATTERNS.md
@AGENTS.md
@src/services/exception.ts

<interfaces>
<!-- Current src/services/exception.ts ExceptionCode block (verbatim lines 1-24): -->
<!--
export enum ExceptionCode {
    INTERNAL_SERVER_ERROR = "INTERNAL_SERVER_ERROR",
    INVALID_REQUEST_BODY = "INVALID_REQUEST_BODY",
    UNAUTHORIZED = "UNAUTHORIZED",
    FORBIDDEN = "FORBIDDEN",
    NOT_FOUND = "NOT_FOUND",
    BAD_REQUEST = "BAD_REQUEST",

    USER_NOT_FOUND = "USER_NOT_FOUND",
    USER_INACTIVE = "USER_INACTIVE",
    USER_EXISTS = "USER_EXISTS",
    WRONG_CREDENTIALS = "WRONG_CREDENTIALS",

    // FOUND-02 (D-04) — códigos requeridos por phases siguientes (auth, rate limiting, email).
    INVALID_CREDENTIALS = "INVALID_CREDENTIALS",
    EMAIL_NOT_VERIFIED = "EMAIL_NOT_VERIFIED",
    USER_ALREADY_EXISTS = "USER_ALREADY_EXISTS",
    INVALID_RESET_TOKEN = "INVALID_RESET_TOKEN",
    EXPIRED_RESET_TOKEN = "EXPIRED_RESET_TOKEN",
    WEAK_PASSWORD = "WEAK_PASSWORD",
    TOKEN_INVALID = "TOKEN_INVALID",
    RATE_LIMITED = "RATE_LIMITED",
    EMAIL_TAKEN = "EMAIL_TAKEN",
}
-->

<!-- Comment convention precedent: the FOUND-02 block (line 14) uses                              -->
<!--   `// FOUND-02 (D-04) — códigos requeridos por phases siguientes (auth, rate limiting, email).` -->
<!-- New block follows the same shape: short phase tag + reference to the locked decision id.       -->
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Append `DB_URI_REQUIRED` to the `ExceptionCode` enum with phase-tagged comment</name>
  <files>src/services/exception.ts</files>
  <read_first>
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/services/exception.ts — current enum and class, exact line numbers
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-CONTEXT.md D-25 — "Sumar DB_URI_REQUIRED al ExceptionCode enum (src/services/exception.ts) — es un código nuevo que no estaba en Phase 1's FOUND-02 list"
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-PATTERNS.md § `src/services/exception.ts (modified — add DB_URI_REQUIRED)` — verbatim shape including comment style
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-CONTEXT.md D-38..D-42 — DB_URI_REQUIRED will be masked by safe.ts (DB_ prefix); this informs the comment text but doesn't require code changes here
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/AGENTS.md § Errores — every new ExceptionCode must exist BEFORE use; same convention enforced in CLAUDE.md
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/scripts/check-foundations.ts — current smoke check; this task must NOT break it
  </read_first>
  <action>
    Edit `/Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/services/exception.ts`. Find the line `EMAIL_TAKEN = "EMAIL_TAKEN",` (currently the last member, around line 23). After it, insert a blank line, then a phase-tagged comment, then the new enum member, all inside the existing `export enum ExceptionCode { ... }` block — BEFORE the closing `}`.

    Concrete insertion. The current block ends like (line numbers approximate):

    ```ts
        RATE_LIMITED = "RATE_LIMITED",
        EMAIL_TAKEN = "EMAIL_TAKEN",
    }
    ```

    Replace with:

    ```ts
        RATE_LIMITED = "RATE_LIMITED",
        EMAIL_TAKEN = "EMAIL_TAKEN",

        // Phase 2 (D-25) — disparado por connect.ts cuando MONGODB_URI falta.
        // Será enmascarado por safe.ts (prefijo DB_ → SENSITIVE_PREFIXES, plan 02-08).
        DB_URI_REQUIRED = "DB_URI_REQUIRED",
    }
    ```

    Style discipline (matches the FOUND-02 comment block precedent at line 14):
    - Indentation: tabs (4-wide), same as the existing enum members. The file uses `useTabs: true` per `.prettierrc`.
    - Comment in Spanish (JSDoc-en-español convention from CONVENTIONS.md). The two-line comment cites the decision id (D-25) AND points to the consumer (`connect.ts`) AND the masking plan (`02-08`). This is a deliberate audit-trail breadcrumb so anyone reading the enum later sees why this code exists and where it gets used.
    - Trailing comma after the new value — preserves diff cleanliness if a future plan adds another code below it.
    - Double-quoted string literal — matches all 19 existing entries.
    - The value MUST be `"DB_URI_REQUIRED"` (string mirrors the symbol — same convention as every other entry; this is what makes the duck-typing in `Exception.isException` work).

    Do NOT:
    - Reorder existing members (zero-risk move; would explode the diff).
    - Change the `ExceptionPrimitive`, `Exception` class, `isKnownExceptionCode`, `toJSON`, or any other code in this file. This task is a one-member append.
    - Add new helpers like `isDbException()` — overscope.
    - Update `AGENTS.md` or `CLAUDE.md` — those docs already describe the convention generally; D-25 doesn't promise doc updates here.

    Validation step inside the action: after writing, manually scan the diff to confirm exactly one new enum member was added and zero other lines changed.
  </action>
  <verify>
    <automated>
      grep -c 'DB_URI_REQUIRED = "DB_URI_REQUIRED",' src/services/exception.ts | grep -qx 1 &&
      grep -c 'Phase 2 (D-25)' src/services/exception.ts | grep -qx 1 &&
      grep -c 'EMAIL_TAKEN = "EMAIL_TAKEN",' src/services/exception.ts | grep -qx 1 &&
      npx tsc --noEmit &&
      bun lint &&
      bun run check:foundations
    </automated>
  </verify>
  <acceptance_criteria>
    - `grep 'DB_URI_REQUIRED = "DB_URI_REQUIRED",' src/services/exception.ts` returns 1 match.
    - `grep 'Phase 2 (D-25)' src/services/exception.ts` returns 1 match (audit-trail comment present).
    - `grep 'EMAIL_TAKEN = "EMAIL_TAKEN",' src/services/exception.ts` still returns 1 match (existing line preserved).
    - `grep -c '^export enum ExceptionCode {$' src/services/exception.ts` returns 1 (single enum block).
    - `npx tsc --noEmit` exits 0.
    - `bun lint` exits 0 — Phase 1 left this file lint-clean; the addition must not regress.
    - `bun run check:foundations` exits 0 — none of the 20 Phase 1 invariants regress; the new code is purely additive.
    - Runtime smoke (`bun -e "import('./src/services/exception.ts').then(m => process.stdout.write(m.ExceptionCode.DB_URI_REQUIRED + '\n'))"`) prints `DB_URI_REQUIRED` (regression for FOUND-01 — confirms the new value emits at runtime, not just at compile time).
    - `bun -e "import('./src/services/exception.ts').then(m => process.exit(m.Exception.isException({ code: 'DB_URI_REQUIRED' }) ? 0 : 1))"` exits 0 (the new code is recognized by `Exception.isException`'s `Object.values(ExceptionCode).includes(...)` check).
  </acceptance_criteria>
  <done>
    `ExceptionCode.DB_URI_REQUIRED` exists in `src/services/exception.ts`, emits at runtime, is recognized by `Exception.isException`, has the phase-tagged audit comment, and breaks zero Phase 1 invariants.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| Exception value ↔ wire (client) | `Exception.code` ends up in the response envelope; revealing it to the client is what plan 02-08 will mask. |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-02-03-01 | Information Disclosure | `DB_URI_REQUIRED` leaking to client reveals "uses MongoDB" + reveals env-config issue | mitigate | Plan 02-08 wires `SENSITIVE_PREFIXES = ["DB_", ...]` so this code is automatically masked to `INTERNAL_SERVER_ERROR` at the `safe()` boundary. The prefix convention is the reason this code is `DB_URI_REQUIRED` instead of `MONGO_URI_MISSING` or similar. |
| T-02-03-02 | Information Disclosure | An action throwing `Exception("DB_URI_REQUIRED", 500, { uri: MONGODB_URI })` leaking the URI in details | mitigate | D-41 convention: throwers never put env values in details. Reinforced in connect.ts plan 02-05 by passing only `{ message: "db.uri.required" }` (an i18n key) — never the URI value. Code review enforces; plan 02-10 smoke check validates the masked output shape. |
| T-02-03-03 | Tampering | Future drift — someone removes the enum member without checking consumers | mitigate | TypeScript closed-enum semantics: any consumer with `Exception("DB_URI_REQUIRED", ...)` becomes a compile error if the member is removed. plan 02-10 also asserts `ExceptionCode.DB_URI_REQUIRED === "DB_URI_REQUIRED"` at runtime. |

Net new risk this plan introduces: zero. The enum addition is inert until plan 02-05 wires the throw.
</threat_model>

<verification>
- `grep` gates above all pass.
- `npx tsc --noEmit` exits 0.
- `bun lint` exits 0.
- `bun run check:foundations` exits 0 (no regression).
- Two runtime-smoke `bun -e` invocations pass.
</verification>

<success_criteria>
- One new ExceptionCode member, `DB_URI_REQUIRED`, exists at compile time AND runtime.
- The addition follows the existing tab-indented + phase-tag-comment convention.
- No other code in `src/services/exception.ts` changes.
- All Phase 1 invariants stay green.
</success_criteria>

<output>
After completion, create `.planning/phases/02-database-mongoose/02-03-add-db-uri-required-exception-SUMMARY.md` capturing:
- One-line diff confirmation (single enum member added).
- Confirmation of `tsc`, `lint`, `check:foundations`, runtime-smoke results.
- Heads-up that plan 02-05 (connect.ts) and plan 02-08 (masking) will consume this code; plan 02-10 will smoke-check it.
</output>
