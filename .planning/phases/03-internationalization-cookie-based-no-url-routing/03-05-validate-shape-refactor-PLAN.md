---
phase: 03-internationalization-cookie-based-no-url-routing
plan: 05
type: execute
wave: 1
depends_on: []
files_modified:
  - src/services/validate.ts
autonomous: true
requirements: [I18N-03]

must_haves:
  truths:
    - "validate() devuelve Exception.details.fields: Record<string, string> en vez de details.params: [[path, msg]]"
    - "Las keys del fields object son `path.map(String).join('.')` (dot-notation, includes numeric array indices: 'items.0.name')"
    - "First-wins policy: si dos issues tienen la misma path, gana el primero"
    - "validate.ts NO importa nada de @/modules/intl/* (boundary services -> modules preserved)"
    - "El catch fallback usa details.error (no details.params, no details.fields) para separar parser fault de validation issue"
  artifacts:
    - path: "src/services/validate.ts"
      provides: "validate<T,B>(schema, data): Promise<[Exception|null, z.infer<T>]> con shape details.fields"
      contains: "details.fields"
  key_links:
    - from: "src/services/validate.ts"
      to: "src/services/exception.ts"
      via: "Exception construction with INVALID_REQUEST_BODY/400 + { fields }"
      pattern: "new Exception\\(\"INVALID_REQUEST_BODY\", 400, \\{ fields"
---

<objective>
Refactor in-place de `src/services/validate.ts` para que el shape de `Exception.details` cambie de `{ params: [[path, msg], ...] }` a `{ fields: Record<string, string> }` con key flat por dot-notation.

Purpose: I18N-03 (server entrega keys crudas, frontend resuelve via `useTranslations()`). El refactor es shape-only — el behavior (validate retorna tupla, throw on error) queda intacto. Audit pre-implementation confirma ZERO callers de `details.params` en src/ (grep clean — la unica referencia es self-reference de validate.ts:23).
Output:
- `src/services/validate.ts` re-escrito con el shape nuevo + first-wins policy + dot-notation paths.
- Cero imports de `@/modules/intl/*` (CRITICAL boundary check).
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md
@.planning/phases/03-internationalization-cookie-based-no-url-routing/03-RESEARCH.md
@.planning/phases/03-internationalization-cookie-based-no-url-routing/03-PATTERNS.md
@AGENTS.md
@src/services/validate.ts
@src/services/exception.ts
@src/services/logger.ts
@src/modules/session/server/actions.ts

<interfaces>
Existing validate.ts CURRENT shape (lines 14-34) and the refactor target are shown below.

Current (to be replaced):
```ts
export async function validate<T extends z.ZodTypeAny, B = unknown>(schema: T, data: B): Promise<[Exception | null, z.infer<T>]> {
    try {
        const validated = await schema.safeParseAsync(data);

        if (validated.error) {
            const issues = validated.error.issues.map((issue) => [issue.path, issue.message]);
            const error = new Exception("INVALID_REQUEST_BODY", 400, { params: issues });
            if (NODE_ENV === "development") logger.warn(validate.name, error.details?.params);

            return [error, null as unknown as z.infer<T>];
        }

        return [null, validated.data];
    } catch (error) {
        const exception = new Exception("INVALID_REQUEST_BODY", 400, { params: error });
        if (NODE_ENV === "development") logger.warn(validate.name, error);
        return [exception, null as unknown as z.infer<T>];
    }
}
```

Target (per CONTEXT D-14 + D-46 + RESEARCH Pattern 4):
```ts
if (validated.error) {
    // First-wins (CONTEXT D-46): zod emite issues en schema order; el primer issue por path es el mas actionable.
    const fields: Record<string, string> = {};
    for (const issue of validated.error.issues) {
        const key = issue.path.map(String).join(".");
        if (!(key in fields)) fields[key] = issue.message;
    }
    const error = new Exception("INVALID_REQUEST_BODY", 400, { fields });
    if (NODE_ENV === "development") logger.warn(validate.name, error.details?.fields);
    return [error, null as unknown as z.infer<T>];
}

// catch fallback (separated semantic: parser fault, not validation issue)
const exception = new Exception("INVALID_REQUEST_BODY", 400, { error: String(error) });
```

Existing Exception class (UNCHANGED — already accepts arbitrary `details?: Record<string, unknown>`):
```ts
export class Exception extends Error {
    constructor(
        public code: ExceptionCode | keyof typeof ExceptionCode = "INTERNAL_SERVER_ERROR",
        public status: number = 500,
        public details?: Record<string, unknown>,
    ) { super(code); this.name = code; }
}
```
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Audit zero callers of details.params (sanity check)</name>
  <files>(read-only audit, no file write)</files>
  <read_first>
    - src/services/validate.ts (line 23 is the only self-reference)
  </read_first>
  <action>
    Run a grep to confirm the migration is safe:

    `grep -rn 'details\.params\|details?.params\|\.details\.params' src/ --include='*.ts' --include='*.tsx'`

    Expected output: only `src/services/validate.ts` self-references. If any OTHER file shows up, STOP and report — the refactor would break that caller and needs coordinated fix in the same commit.

    Verified at planning time (2026-05-25): no other consumers exist. This task is the executor freshness check at execution time in case a parallel branch landed a new consumer.
  </action>
  <verify>
    <automated>test "$(grep -rn 'details\.params\|details?.params' src/ --include='*.ts' --include='*.tsx' | grep -v 'src/services/validate.ts' | wc -l | tr -d ' ')" = "0"</automated>
  </verify>
  <acceptance_criteria>
    - `grep -rn 'details\.params\|details?.params' src/ --include='*.ts' --include='*.tsx' | grep -v 'src/services/validate.ts'` returns ZERO lines
    - If non-zero, the executor STOPS and reports — do not silently extend scope
  </acceptance_criteria>
  <done>
    Audit confirms zero external callers of `details.params`. Safe to proceed with shape refactor.
  </done>
</task>

<task type="auto">
  <name>Task 2: Refactor validate.ts to emit details.fields (dot-notation, first-wins) + catch fallback details.error</name>
  <files>src/services/validate.ts</files>
  <read_first>
    - src/services/validate.ts (current implementation, all 35 lines)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md § D-13, D-14, D-15, D-46 (shape decisions + boundary preservation)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-RESEARCH.md § Pattern 4 (full table of implementation decisions with rationale)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-PATTERNS.md § `src/services/validate.ts` (analog: itself)
    - eslint.config.mjs (line 50: `services` -> only `services/constants/types` allowed, verifies no intl import allowed)
  </read_first>
  <action>
    Rewrite `src/services/validate.ts` preserving:
    - The file-top docblock (current lines 1-13 of the JSDoc + imports — keep all 4 imports intact: NODE_ENV from environments, Logger, z, Exception).
    - The logger instantiation (`new Logger("server/services/validate")`).
    - The function signature, return tuple shape, dev-only warn logging cadence.

    Change only the THREE points inside the function body:

    1. Inner `if (validated.error)` block — Replace the `issues.map([path, message])` tuple construction with a first-wins `for...of` loop that builds `fields: Record<string, string>` with `key = issue.path.map(String).join(".")` (D-46 dot-separator, D-14 + Assumption A4 first-wins). Construct `new Exception("INVALID_REQUEST_BODY", 400, { fields })`. Update the dev-warn line to log `error.details?.fields` (not `?.params`).

    2. Catch fallback (current line 30) — Replace `{ params: error }` with `{ error: String(error) }`. Rationale (RESEARCH Pattern 4 footer + PATTERNS line 638): the catch path indicates a parser/schema fault (rare — `safeParseAsync` rarely throws); polluting `fields` with the raw error object would confuse consumers expecting `fields: Record<string, string>`. The new key `error` is semantically distinct.

    3. Add an inline comment above the first-wins block (1 line, Spanish per CONVENTIONS):
       `// First-wins (CONTEXT D-46): zod emite issues en schema order; el primer issue por path es el mas actionable (required antes que min_length).`

    INVIOLABLE (eslint-plugin-boundaries enforced — verified in eslint.config.mjs:50):
    - NO new imports. Especially NOT `@/modules/intl/...`. The file stays `import-from-services-constants-types only`. RESEARCH § Project Constraints + CONTEXT D-13: services -> modules is a hard boundary violation that the lint plugin catches.

    Indentation: tabs/4-wide (analog uses tabs; preserve). Semicolons. 180 col.

    NOTE: The JSDoc above the function (currently lines 8-13) describes the function as "Validates a request body against a Zod schema / @returns A tuple containing the exception (if any) and the validated data". Keep verbatim — accurate after the refactor (still returns the tuple; only the shape inside `Exception.details` changed).
  </action>
  <verify>
    <automated>grep -q 'fields: Record<string, string>' src/services/validate.ts &amp;&amp; grep -q '{ fields }' src/services/validate.ts &amp;&amp; grep -q '{ error: String(error) }' src/services/validate.ts &amp;&amp; test "$(grep -c '{ params:' src/services/validate.ts | tr -d ' ')" = "0" &amp;&amp; test "$(grep -c 'from "@/modules' src/services/validate.ts | tr -d ' ')" = "0" &amp;&amp; npx tsc --noEmit</automated>
  </verify>
  <acceptance_criteria>
    - `grep -c '^export async function validate' src/services/validate.ts` returns 1 (signature unchanged)
    - `grep -c 'fields: Record<string, string>' src/services/validate.ts` returns 1
    - `grep -c '{ fields }' src/services/validate.ts` returns 1
    - `grep -c 'issue.path.map(String).join' src/services/validate.ts` returns 1 (dot-notation path join)
    - `grep -c 'if (!(key in fields))' src/services/validate.ts` returns 1 (first-wins guard)
    - `grep -c 'error.details?.fields' src/services/validate.ts` returns 1 (dev warn uses new shape)
    - `grep -c '{ error: String(error) }' src/services/validate.ts` returns 1 (catch fallback)
    - `grep -c '{ params:' src/services/validate.ts` returns 0 (old shape gone)
    - `grep -c '?.params' src/services/validate.ts` returns 0 (old dev warn gone)
    - `grep -c 'from "@/modules' src/services/validate.ts` returns 0 (boundary preserved — no intl import)
    - `grep -c '^import' src/services/validate.ts` returns exactly 4 (NODE_ENV, Logger, z, Exception — unchanged from original count)
    - `npx tsc --noEmit` exits 0
    - `bun lint` exits 0 (eslint-plugin-boundaries explicitly validates services -> modules disallowed)
    - `bun build` exits 0 (proves nothing downstream broke)
  </acceptance_criteria>
  <done>
    `validate.ts` returns `Exception` with `details.fields: Record<string, string>` on validation failure and `details.error: string` on parser fault. Imports unchanged. Lint clean (no boundary violation).
  </done>
</task>

<task type="auto">
  <name>Task 3: Smoke-test the new shape end-to-end</name>
  <files>(no file changes, runtime verification)</files>
  <read_first>
    - src/services/validate.ts (post-refactor)
    - src/services/exception.ts (Exception shape)
  </read_first>
  <action>
    Run a bun one-liner that builds a small schema (mirrors `SignInBody` style), validates failing input, and asserts the resulting Exception:

    ```bash
    bun -e "
    import { z } from 'zod';
    import { validate } from './src/services/validate';
    const Schema = z.object({
      email: z.string().min(1, 'auth.email.required'),
      items: z.array(z.object({ name: z.string().min(1, 'item.name.required') })).optional(),
    });
    const [err1] = await validate(Schema, {});
    if (!err1) { console.error('FAIL: expected error for empty body'); process.exit(1); }
    if (err1.code !== 'INVALID_REQUEST_BODY') { console.error('FAIL: code', err1.code); process.exit(1); }
    if (err1.status !== 400) { console.error('FAIL: status', err1.status); process.exit(1); }
    const fields = (err1.details as { fields?: Record<string, string> })?.fields;
    if (!fields || fields.email !== 'auth.email.required') { console.error('FAIL: fields', fields); process.exit(1); }
    if ((err1.details as { params?: unknown })?.params !== undefined) { console.error('FAIL: params still present'); process.exit(1); }

    const [err2] = await validate(Schema, { email: 'x', items: [{ name: '' }] });
    const fields2 = (err2!.details as { fields: Record<string, string> }).fields;
    if (fields2['items.0.name'] !== 'item.name.required') { console.error('FAIL: dot-notation', fields2); process.exit(1); }
    console.log('validate.ts refactor smoke OK', fields, fields2);
    "
    ```

    Expected output: `validate.ts refactor smoke OK { email: 'auth.email.required' } { 'items.0.name': 'item.name.required' }`. Exit code 0.
  </action>
  <verify>
    <automated>bun -e "import { z } from 'zod'; import { validate } from './src/services/validate'; const S = z.object({ email: z.string().min(1, 'auth.email.required'), items: z.array(z.object({ name: z.string().min(1, 'item.name.required') })).optional() }); const [e1] = await validate(S, {}); const f1 = (e1.details as any).fields; if (f1.email !== 'auth.email.required' || (e1.details as any).params !== undefined) process.exit(1); const [e2] = await validate(S, { email: 'x', items: [{ name: '' }] }); if ((e2.details as any).fields['items.0.name'] !== 'item.name.required') process.exit(1); console.log('OK')"</automated>
  </verify>
  <acceptance_criteria>
    - Bun smoke command exits 0
    - The smoke proves: (a) details.fields exists with the right shape, (b) details.params is undefined, (c) dot-notation path join works for nested array elements (`items.0.name`), (d) first-wins works for the single-issue case
  </acceptance_criteria>
  <done>
    Runtime verification confirms the new shape works end-to-end. Ready to enable downstream consumers (Phase 7 form bridge in particular) without re-doing the audit.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| client -> server action | The body is attacker-controlled; validate is the first gate |
| validate -> consumer (server action) | The shape of the returned Exception flows back to the client via safe() |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-03-05-01 | I (Info disclosure) | Exception.details.fields exposes schema structure | accept | Field paths (`email`, `items.0.name`) ARE the schema shape — that's their intent. Server-side messages are i18n keys (not user-facing strings), so leaked keys reveal namespace structure (`auth.*`, `item.*`) — already public by virtue of being in client-side messages.json catalogs. |
| T-03-05-02 | I (Info disclosure) | Catch-fallback `details.error: String(error)` may leak Error.message internals | mitigate | `String(error)` is intentional (vs `error` raw object) — coerces Error instances to their `.message` which the developer wrote. Long-tail risk: a zod internal error message could leak schema regex internals. Acceptable since this code path is rare (catch only fires when safeParseAsync itself throws — schema construction bug, not user input). |
| T-03-05-03 | T (Tampering) | First-wins policy could mask important errors | accept | RESEARCH Pattern 4: zod emits issues in schema order; first-per-path is the most actionable (`required` before `min_length`). Documented decision. Alternative (last-wins or multi-message arrays) is more complex and Phase 7 form bridge expects single-string-per-field. |
| T-03-05-04 | E (EoP) | services -> modules boundary violation | mitigate | Hard mitigation: eslint-plugin-boundaries (configured in eslint.config.mjs line 50) blocks any `import { X } from "@/modules/..."` from `services/`. `bun lint` fails the build if violated. Plan Task 2 acceptance includes `grep -c 'from "@/modules' src/services/validate.ts` returns 0 as a redundant guard. |
</threat_model>

<verification>
- `bun lint` exits 0 (especially boundaries plugin: no services -> modules import)
- `npx tsc --noEmit` exits 0
- `bun build` exits 0
- `bun run check:foundations` exits 0 (Phase 2 assertions still pass — they don't touch validate.ts)
- Task 3 bun smoke prints `OK` and exits 0
- `grep -rn 'details.params' src/ --include='*.ts'` returns ZERO matches across the WHOLE repo (no leftover refs)
</verification>

<success_criteria>
- `Exception.details.fields` shape verified for both simple field (`email`) and nested array element (`items.0.name`)
- `Exception.details.params` removed everywhere in src/
- Boundary preserved: services/validate.ts has the same 4 imports as before (no `@/modules/intl/*` added)
- Existing session callers (`session/server/actions.ts` lines 19, 40, 78, 93) keep working — they only consume the tuple `[error, data]`, never read `details.params` (verified pre-Task 1)
- Phase 7 (FORM-03) will downstream-consume this shape; Phase 3 leaves the contract pinned
</success_criteria>

<output>
After completion, create `.planning/phases/03-internationalization-cookie-based-no-url-routing/03-05-SUMMARY.md` documenting: (1) the audit confirmed zero external callers, (2) the new shape examples for both simple and nested-path validation failures, (3) the boundary check (zero new imports), (4) the catch-fallback semantic change to `details.error`. Note that the smoke check extension in plan 03-11 will lift the Task 3 assertions into `scripts/check-foundations.ts`.
</output>
