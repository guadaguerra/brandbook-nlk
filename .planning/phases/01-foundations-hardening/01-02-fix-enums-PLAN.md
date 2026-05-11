---
phase: 01-foundations-hardening
plan: 02
type: execute
wave: 2
depends_on: []
files_modified:
  - src/services/exception.ts
  - src/types/global.d.ts
  - src/modules/database/index.ts
  - AGENTS.md
  - CLAUDE.md
autonomous: true
requirements: [FOUND-01, FOUND-02]
must_haves:
  truths:
    - "`ExceptionCode` emite valores en runtime (no más `declare enum`) — `Object.values(ExceptionCode).length >= 19`."
    - "`DBCollection` emite valores en runtime — `DBCollection.USERS === \"users\"`."
    - "Los 9 códigos nuevos (`INVALID_CREDENTIALS`, `EMAIL_NOT_VERIFIED`, `USER_ALREADY_EXISTS`, `INVALID_RESET_TOKEN`, `EXPIRED_RESET_TOKEN`, `WEAK_PASSWORD`, `TOKEN_INVALID`, `RATE_LIMITED`, `EMAIL_TAKEN`) están agregados al enum."
    - "`Exception.isException({ code: \"USER_NOT_FOUND\" })` devuelve `true` (regression del bug latente)."
    - "`Exception.from({ code: \"USER_NOT_FOUND\", status: 404 })` reconstruye un `Exception` con `code === \"USER_NOT_FOUND\"`."
    - "`src/types/global.d.ts` ya no contiene ningún `declare enum`."
    - "AGENTS.md y CLAUDE.md reflejan que `ExceptionCode` debe importarse explícitamente desde `@/services/exception` (D-03)."
    - "Call sites existentes que pasan `\"UNAUTHORIZED\"` / `\"USER_EXISTS\"` / `\"WRONG_CREDENTIALS\"` como string literal siguen typechequeando."
  artifacts:
    - path: "src/services/exception.ts"
      provides: "Real `enum ExceptionCode` co-located with `Exception` class + 9 new codes"
      contains: "export enum ExceptionCode"
      min_lines: 60
    - path: "src/modules/database/index.ts"
      provides: "Real `enum DBCollection` co-located with `db` registry"
      contains: "export enum DBCollection"
    - path: "src/types/global.d.ts"
      provides: "Empty placeholder (no declare-enum) reserved for future ambient types"
  key_links:
    - from: "src/services/exception.ts"
      to: "ExceptionCode (same file)"
      via: "real enum lookup `ExceptionCode[error.code as keyof typeof ExceptionCode]`"
      pattern: "ExceptionCode\\[error\\.code"
    - from: "AGENTS.md / CLAUDE.md"
      to: "src/services/exception.ts (ExceptionCode export)"
      via: "convention update: explicit import required"
      pattern: "import.+ExceptionCode.+from.+@/services/exception"
---

<objective>
Reescribir `ExceptionCode` y `DBCollection` como enums reales (no `declare enum`), co-located con su consumidor primario, agregar los 9 códigos nuevos requeridos por FOUND-02, y actualizar AGENTS.md/CLAUDE.md para reflejar que la convención "ambient enums sin import" se retira.

Purpose: Cumplir FOUND-01 (runtime emit) y FOUND-02 (códigos nuevos). El bug actual del `declare enum` es el más impactante en el codebase (PITFALLS.md Pitfall 1, severity Critical) — `Exception.isException()` y `Exception.from()` retornan `undefined` en runtime para todo objeto serializado con `code`, porque `ExceptionCode[...]` se evalúa contra un identifier que no existe en runtime.

Output: Dos enums reales co-located + ambient declarations eliminadas + AGENTS.md/CLAUDE.md actualizados + commit dedicado revisable.
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/PROJECT.md
@.planning/ROADMAP.md
@.planning/STATE.md
@.planning/phases/01-foundations-hardening/01-CONTEXT.md
@.planning/phases/01-foundations-hardening/01-PATTERNS.md
@AGENTS.md
@src/modules/AGENTS.md
@.planning/codebase/CONVENTIONS.md
@.planning/codebase/CONCERNS.md
@.planning/research/PITFALLS.md

<interfaces>
Existing pre-fix files (verbatim):

`src/types/global.d.ts`:
```ts
declare enum DBCollection {
    USERS = "users",
}

declare enum ExceptionCode {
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
}
```

`src/services/exception.ts` (current — see PATTERNS.md for line-by-line breakdown):
```ts
export type ExceptionPrimitive = {
    code: ExceptionCode | keyof typeof ExceptionCode;
    status: number;
    details?: Record<string, unknown>;
};

export class Exception extends Error {
    constructor(
        public code: ExceptionCode | keyof typeof ExceptionCode = "INTERNAL_SERVER_ERROR",
        public status: number = 500,
        public details?: Record<string, unknown>,
    ) {
        super(code);
        this.name = code;
    }

    static from = (error: unknown) => {
        if (error instanceof Exception) return error;
        if (error instanceof Error) {
            return new Exception("INTERNAL_SERVER_ERROR", 500, { error });
        }
        if (typeof error === "object" && error !== null) {
            let code = ExceptionCode.INTERNAL_SERVER_ERROR;
            if ("code" in error && ExceptionCode[error.code as keyof typeof ExceptionCode]) {
                code = ExceptionCode[error.code as keyof typeof ExceptionCode];
            }
            const status = "status" in error ? error.status : 500;
            const details = "details" in error ? error.details : undefined;
            return new Exception(code, status as number, details as Record<string, unknown>);
        }
        return new Exception(ExceptionCode.INTERNAL_SERVER_ERROR, 500, { error });
    };

    static isException = (error: unknown): error is Exception => {
        if (error instanceof Exception) return true;
        if (typeof error === "object" && error !== null && "code" in error && ExceptionCode[error.code as keyof typeof ExceptionCode]) return true;
        return false;
    };

    toJSON(): ExceptionPrimitive { return { code: this.code, status: this.status, details: this.details }; }
    toString(): string { return JSON.stringify(this.toJSON()); }
}
```

`src/modules/database/index.ts` (current):
```ts
import { UserModel } from "./models/user"

export const db = {
    Users: UserModel
}
```

Call sites that consume ExceptionCode as string literal (verified by `grep`, must keep typechequeando):
- src/modules/session/server/actions.ts:21,22 → `"WRONG_CREDENTIALS"`
- src/modules/session/server/actions.ts:41 → `"USER_EXISTS"`
- src/modules/session/store/session.ts:45 → `"USER_NOT_FOUND"`
- src/services/validate.ts:22,30 → `"INVALID_REQUEST_BODY"`
- AGENTS.md / src/modules/AGENTS.md → `"UNAUTHORIZED"` in pattern documentation

Call sites that import `db` (must keep working):
- src/modules/session/server/actions.ts:3 → `import { db } from "@/modules/database"`
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Rewrite ExceptionCode as real enum co-located in exception.ts (with 9 new codes)</name>
  <files>src/services/exception.ts</files>
  <read_first>
    - src/services/exception.ts (current file — must preserve class/predicate shape verbatim per PATTERNS.md)
    - src/types/global.d.ts (so the new enum mirrors the old members exactly + adds the 9 new ones)
    - .planning/phases/01-foundations-hardening/01-PATTERNS.md (section "src/services/exception.ts")
    - .planning/research/PITFALLS.md Pitfall 1 (root cause + fix shape)
  </read_first>
  <action>
Per D-01, D-02, D-04 / FOUND-01 / FOUND-02 / PITFALLS.md Pitfall 1.

Reescribir `src/services/exception.ts` así:

1. **Insertar el `enum ExceptionCode` real al inicio del archivo (antes de `ExceptionPrimitive`).** Decisión D-01: enum real, NO const-object as-const. Mantener TODOS los miembros existentes verbatim y agregar los 9 nuevos al final, en el orden listado en D-04. Sin JSDoc (los nombres son autodescriptivos — PATTERNS.md "Skip JSDoc when the type or name already conveys the meaning").

```ts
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
```

2. **Mantener `ExceptionPrimitive`, `Exception` class, `Exception.from`, `Exception.isException`, `toJSON`, `toString` verbatim.** Per PATTERNS.md "Class header pattern to keep verbatim", "Runtime enum lookup pattern that the fix preserves", "isException predicate to keep verbatim". El bug se arregla porque `ExceptionCode` ahora SÍ existe en runtime — los lookups `ExceptionCode[error.code as keyof typeof ExceptionCode]` empiezan a devolver el valor correcto en lugar de `undefined`.

3. **Conservar la firma del constructor con `ExceptionCode | keyof typeof ExceptionCode`** (no simplificar a solo `ExceptionCode`). Razón: los call sites pasan string literals (`"WRONG_CREDENTIALS"`, `"USER_EXISTS"`, `"INVALID_REQUEST_BODY"`) y queremos preservar esa ergonomía. El `keyof typeof ExceptionCode` permite literales sin import.

4. **NO agregar JSDoc** al enum (PATTERNS.md "Skip JSDoc when the type or name already conveys the meaning"). Sí está bien agregar UN comentario de una línea que separe el bloque "FOUND-02 additions" del bloque pre-existente, como marca explícita de qué fase los agregó.

5. **NO agregar imports.** El archivo permanece import-free (PATTERNS.md "Imports pattern (current — lines 1-5, no imports today)").

6. **Indentación con tabs (width 4), printWidth 180, semicolons, double quotes en JSX** (n/a acá pero respetar `.prettierrc`).

Estructura final esperada del archivo (orden):
- `export enum ExceptionCode { ... }` (lines ~1-25)
- (línea en blanco)
- `export type ExceptionPrimitive = { ... }`
- (línea en blanco)
- `export class Exception extends Error { ... }` (sin cambios estructurales en el body)

DO NOT crear `src/services/exception-codes.ts` separado (D-02: vive en `exception.ts`, NO en archivo aparte).

DO NOT cambiar `Exception.from` body. El bracket lookup `ExceptionCode[...]` que está roto pre-fix se convierte en correcto post-fix sin tocar la línea — ese es exactamente el punto del fix.
  </action>
  <verify>
    <automated>grep -c '^export enum ExceptionCode' src/services/exception.ts | xargs -I {} test {} -eq 1 && grep -c 'EMAIL_TAKEN = "EMAIL_TAKEN"' src/services/exception.ts | xargs -I {} test {} -eq 1 && grep -c 'INVALID_CREDENTIALS = "INVALID_CREDENTIALS"' src/services/exception.ts | xargs -I {} test {} -eq 1 && grep -c 'export class Exception' src/services/exception.ts | xargs -I {} test {} -eq 1 && npx tsc --noEmit</automated>
  </verify>
  <acceptance_criteria>
    - `grep -c '^export enum ExceptionCode' src/services/exception.ts` returns `1`
    - `grep -c 'INTERNAL_SERVER_ERROR = "INTERNAL_SERVER_ERROR"' src/services/exception.ts` returns `1`
    - For each of the 9 new codes (`INVALID_CREDENTIALS`, `EMAIL_NOT_VERIFIED`, `USER_ALREADY_EXISTS`, `INVALID_RESET_TOKEN`, `EXPIRED_RESET_TOKEN`, `WEAK_PASSWORD`, `TOKEN_INVALID`, `RATE_LIMITED`, `EMAIL_TAKEN`): `grep -c '<CODE> = "<CODE>"' src/services/exception.ts` returns `1` for each
    - `grep -c '^export class Exception extends Error' src/services/exception.ts` returns `1`
    - `grep -c 'static isException' src/services/exception.ts` returns `1` (predicate preserved verbatim)
    - `grep -c 'static from' src/services/exception.ts` returns `1` (factory preserved verbatim)
    - `grep -c '^import' src/services/exception.ts` returns `0` (file is still import-free)
    - `npx tsc --noEmit` exits `0`
  </acceptance_criteria>
  <done>`exception.ts` contiene un `enum ExceptionCode` real con los 19 miembros (10 originales + 9 nuevos) co-located con la clase `Exception`, sin imports, y `tsc` compila sin errores.</done>
</task>

<task type="auto">
  <name>Task 2: Co-locate DBCollection enum in src/modules/database/index.ts</name>
  <files>src/modules/database/index.ts</files>
  <read_first>
    - src/modules/database/index.ts (current barrel — extend in place per PATTERNS.md "Layout option A — single file")
    - src/types/global.d.ts (so the new enum mirrors the existing single member `USERS = "users"`)
    - src/modules/AGENTS.md (section "database/" — confirms infra module structure does NOT add server/store/components/hooks)
    - .planning/phases/01-foundations-hardening/01-PATTERNS.md (section "src/modules/database/index.ts" — pick Layout A)
  </read_first>
  <action>
Per D-05, D-06, D-07, D-08 / FOUND-01.

Modificar `src/modules/database/index.ts` para agregar el `enum DBCollection` real co-located con el `db` registry. Usar **Layout A** (single file) per PATTERNS.md ("Phase 1 should NOT pre-emptively reorganize the module ... pick layout A as the lowest-disturbance option").

Estado destino del archivo (verbatim):

```ts
import { UserModel } from "./models/user";

export enum DBCollection {
	USERS = "users",
}

export const db = {
	Users: UserModel,
};
```

Cambios:
1. Agregar `enum DBCollection` con el ÚNICO miembro existente (`USERS = "users"` — no agregar más colecciones; Phase 2 agregará nuevas cuando aparezcan modelos reales).
2. Agregar el `;` faltante al `import { UserModel }` (typo en el archivo actual, queda alineado con el resto del codebase).
3. Agregar `,` trailing al `Users: UserModel` y `;` final (alineado con prettier — `bracketSpacing: true`, semicolons).
4. NO crear `src/modules/database/collection.ts` separado (PATTERNS.md descarta Layout B — "Phase 1 should NOT pre-emptively reorganize the module").
5. NO agregar JSDoc al enum (autodescriptivo).
6. Tabs (width 4), semicolons.

DO NOT modificar `src/modules/database/models/user.ts` ni `src/modules/database/types/*.ts` — están fuera de scope (Phase 2 los reemplaza por Mongoose real).
  </action>
  <verify>
    <automated>grep -c '^export enum DBCollection' src/modules/database/index.ts | xargs -I {} test {} -eq 1 && grep -c 'USERS = "users"' src/modules/database/index.ts | xargs -I {} test {} -eq 1 && grep -c '^export const db' src/modules/database/index.ts | xargs -I {} test {} -eq 1 && npx tsc --noEmit</automated>
  </verify>
  <acceptance_criteria>
    - `grep -c '^export enum DBCollection {' src/modules/database/index.ts` returns `1`
    - `grep -c 'USERS = "users",' src/modules/database/index.ts` returns `1`
    - `grep -c '^export const db = {' src/modules/database/index.ts` returns `1`
    - `grep -c 'Users: UserModel' src/modules/database/index.ts` returns `1`
    - `grep -c '^import { UserModel } from "./models/user";$' src/modules/database/index.ts` returns `1` (semicolon now present)
    - `! test -f src/modules/database/collection.ts` (Layout B not created)
    - `npx tsc --noEmit` exits `0`
  </acceptance_criteria>
  <done>`src/modules/database/index.ts` exporta tanto el `enum DBCollection` real como el `db` registry; `tsc` pasa.</done>
</task>

<task type="auto">
  <name>Task 3: Empty out src/types/global.d.ts (delete both declare enums)</name>
  <files>src/types/global.d.ts</files>
  <read_first>
    - src/types/global.d.ts (current content)
    - tsconfig.json (verify the file is still in `include` patterns)
    - .planning/phases/01-foundations-hardening/01-PATTERNS.md (section "src/types/global.d.ts → DELETE both declare enum" — recommends keep-empty placeholder)
  </read_first>
  <action>
Per D-02 / FOUND-01 / PATTERNS.md.

Reemplazar el contenido de `src/types/global.d.ts` por un placeholder vacío con un único comentario JSDoc en español que explique que el archivo está reservado para futuras declaraciones ambient. PATTERNS.md recomienda "keep the file empty-but-present to avoid breaking `tsconfig.json:include` patterns".

Estado destino del archivo (verbatim):

```ts
/**
 * Reservado para declaraciones ambient (`declare global { ... }`, `declare module "..." { ... }`).
 *
 * Los enums `ExceptionCode` y `DBCollection` ya NO viven acá — fueron movidos a:
 *   - `ExceptionCode` → `src/services/exception.ts` (co-located con la clase Exception)
 *   - `DBCollection`  → `src/modules/database/index.ts` (co-located con el registry `db`)
 *
 * Razón: `declare enum` no emite valores en runtime; los lookups por bracket fallan silenciosamente
 * (ver .planning/research/PITFALLS.md Pitfall 1).
 */

export {};
```

Notas:
- El `export {}` final convierte el archivo en un module (no ambient script). Sin él, agregar declaraciones reales acá tendría semántica distinta. Es el patrón estándar para `.d.ts` placeholder.
- DO NOT borrar el archivo entero. PATTERNS.md: "delete it entirely OR keep empty — recommend keeping the file empty-but-present" por el `tsconfig.json:include`.
- DO NOT mantener los `declare enum` por compat — el punto entero del fix es eliminarlos.
  </action>
  <verify>
    <automated>! grep -q 'declare enum' src/types/global.d.ts && grep -q 'export {}' src/types/global.d.ts && npx tsc --noEmit</automated>
  </verify>
  <acceptance_criteria>
    - `grep -c 'declare enum' src/types/global.d.ts` returns `0`
    - `grep -c 'declare enum' src/` (recursive) returns `0` — no rebrote en otros archivos
    - `grep -c '^export {}' src/types/global.d.ts` returns `1`
    - `wc -l < src/types/global.d.ts` returns a value `<= 14` (placeholder, not the original 17 lines of declare enum)
    - `test -f src/types/global.d.ts` exits `0` (file kept, not deleted)
    - `npx tsc --noEmit` exits `0`
  </acceptance_criteria>
  <done>`global.d.ts` ya no contiene `declare enum`; `tsc` pasa; el archivo sigue presente como placeholder documentado.</done>
</task>

<task type="auto">
  <name>Task 4: Verify call sites still type-check (smoke pass — no edits expected)</name>
  <files>(read-only verification across src/modules/session/, src/services/validate.ts)</files>
  <read_first>
    - src/modules/session/server/actions.ts (consume "WRONG_CREDENTIALS", "USER_EXISTS")
    - src/modules/session/store/session.ts (consume "USER_NOT_FOUND")
    - src/services/validate.ts (consume "INVALID_REQUEST_BODY")
  </read_first>
  <action>
Per CONTEXT.md "Integration Points" — verificar que los call sites existentes siguen typechequeando SIN modificación. El enum real preserva la firma `keyof typeof ExceptionCode`, entonces `new Exception("UNAUTHORIZED", 401, ...)` con string literal sigue siendo asignable.

**Esta tarea es solo verificación.** NO modificar ningún call site. Si `tsc --noEmit` falla en alguno, el fix correcto es revisitar Task 1 (verificar que la firma del constructor mantiene `ExceptionCode | keyof typeof ExceptionCode`), NO adaptar los call sites.

Decisión deferida (CONTEXT.md "Claude's Discretion"): el dueño dejó al planner si simplificar `ExceptionCode | keyof typeof ExceptionCode` a solo `ExceptionCode`. **Decisión:** mantener la firma compuesta para preservar la ergonomía de los call sites existentes. Si Phase 8 (Auth) decide que prefiere imports explícitos, se simplifica entonces, no ahora.

Pasos:
1. Ejecutar `npx tsc --noEmit` y verificar que pasa.
2. Ejecutar `bun lint` y verificar que pasa.
3. Ejecutar `bun build` y verificar que pasa sin errores nuevos. (Warnings de Next 16 sobre async APIs son scope de Plan 06 — codemods. Si aparecen acá, NO arreglar; documentarlos en el SUMMARY del plan.)

NO importar `ExceptionCode` explícitamente en los call sites en esta tarea. La convención (D-03) cambia para CÓDIGO NUEVO post-Phase-1; el código existente keep-as-is hasta que se reescriba por otra razón.
  </action>
  <verify>
    <automated>npx tsc --noEmit && bun lint</automated>
  </verify>
  <acceptance_criteria>
    - `npx tsc --noEmit` exits `0`
    - `bun lint` exits `0`
    - `bun build` exits `0`
    - `git diff --stat src/modules/ src/services/validate.ts` returns empty (no files modified outside Plan 02 scope)
  </acceptance_criteria>
  <done>Todos los call sites existentes (sin modificar) siguen typechequeando con el nuevo enum real.</done>
</task>

<task type="auto">
  <name>Task 5: Update AGENTS.md and CLAUDE.md to retire the "ambient enums" convention (D-03)</name>
  <files>AGENTS.md, CLAUDE.md</files>
  <read_first>
    - AGENTS.md (section "Errores" — currently says "Códigos válidos viven en `ExceptionCode` (`src/types/global.d.ts`)")
    - CLAUDE.md (section "ExceptionCode is a closed enum")
    - .planning/codebase/CONVENTIONS.md (line 47 — "Global ambient enums live in `src/types/global.d.ts` and are referenced WITHOUT import" — this convention is being retired)
    - .planning/phases/01-foundations-hardening/01-CONTEXT.md (D-03 — explicit instruction to update both docs)
  </read_first>
  <action>
Per D-03 / FOUND-01.

Actualizar AGENTS.md y CLAUDE.md para reflejar la nueva convención: `ExceptionCode` y `DBCollection` se importan explícitamente desde sus archivos co-located.

**En `AGENTS.md`:**

1. En la sección "### Errores", reemplazar la línea:
   - FROM: `Códigos válidos viven en \`ExceptionCode\` (\`src/types/global.d.ts\`). Agregá ahí cualquier código nuevo antes de usarlo.`
   - TO: `Códigos válidos viven en \`ExceptionCode\` (\`src/services/exception.ts\` — co-located con la clase \`Exception\`). Agregá ahí cualquier código nuevo antes de usarlo. Importalo explícitamente: \`import { ExceptionCode, Exception } from "@/services/exception";\` cuando uses la forma enum (el constructor también acepta string literals via \`keyof typeof ExceptionCode\` para compat).`

2. En el Pre-commit Checklist, reemplazar:
   - FROM: `[ ] Códigos de \`Exception\` que usás existen en \`ExceptionCode\` (\`src/types/global.d.ts\`).`
   - TO: `[ ] Códigos de \`Exception\` que usás existen en \`ExceptionCode\` (\`src/services/exception.ts\`).`

**En `CLAUDE.md`:**

1. Buscar y reemplazar TODAS las menciones de `src/types/global.d.ts` que se refieran a `ExceptionCode` o `DBCollection`:
   - Sección "### `ExceptionCode` is a closed enum": cambiar la referencia a `src/services/exception.ts`.
   - Sección "Errores": idem.
   - Sección "Pre-commit Checklist": cambiar la línea del checklist.
   - Sección "Architecture > Layers > types": actualizar para decir que `global.d.ts` está reservado para futuras declaraciones ambient (ya no contiene los enums).
   - Sección "Naming Patterns > Types > Global ambient enums": cambiar el bullet completo a documentar la nueva convención (import explícito desde archivos co-located).

2. **CRITICAL:** la línea `Global ambient enums live in src/types/global.d.ts and are referenced WITHOUT import: DBCollection, ExceptionCode.` debe ELIMINARSE o reemplazarse por: `Domain enums (\`ExceptionCode\`, \`DBCollection\`) live co-located with their primary consumer and MUST be imported explicitly: \`import { ExceptionCode } from "@/services/exception"\`, \`import { DBCollection } from "@/modules/database"\`.`

NO agregar nuevas secciones — solo reemplazar las existentes para que reflejen la nueva realidad.

NO actualizar `.planning/codebase/CONVENTIONS.md` (ese es un artifact de codebase analysis, no convención canónica del proyecto — se regenera cuando se vuelve a correr `/gsd-codebase-map`).
  </action>
  <verify>
    <automated>! grep -E 'ExceptionCode.*src/types/global\.d\.ts|src/types/global\.d\.ts.*ExceptionCode' AGENTS.md CLAUDE.md && grep -c 'src/services/exception\.ts' AGENTS.md | xargs -I {} test {} -ge 1 && grep -c 'src/services/exception\.ts' CLAUDE.md | xargs -I {} test {} -ge 1</automated>
  </verify>
  <acceptance_criteria>
    - `grep -c 'src/services/exception\.ts' AGENTS.md` returns `>= 1` (new convention referenced)
    - `grep -c 'src/services/exception\.ts' CLAUDE.md` returns `>= 1` (idem)
    - `grep 'ExceptionCode' AGENTS.md | grep 'src/types/global\.d\.ts'` returns NO matches (old convention removed)
    - `grep 'ExceptionCode' CLAUDE.md | grep 'src/types/global\.d\.ts'` returns NO matches (old convention removed)
    - `grep -c 'WITHOUT import' CLAUDE.md` returns `0` (the "ambient enums sin import" line is gone)
  </acceptance_criteria>
  <done>AGENTS.md y CLAUDE.md reflejan que `ExceptionCode` vive en `src/services/exception.ts` y `DBCollection` en `src/modules/database/index.ts`, ambos requieren import explícito (con compat de string literal).</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| Server boundary → Client (serialized errors) | Server actions throw `Exception`, `safe()` serializes to `ExceptionPrimitive` JSON, cliente reconstruye via `Exception.from`. Pre-fix, errores con `code` foreigner se misclasificaban silenciosamente (Pitfall 1). |
| External system → server (untrusted error shapes) | Cualquier consumer downstream (Phase 8 auth, Phase 5 adapters) que reciba `{ code: string }` de un sistema externo — `Exception.isException` debe rechazar codes que NO estén en el enum. |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-01-02-01 | Spoofing | `Exception.isException` runtime check | mitigate | Post-fix, `ExceptionCode[error.code]` rechaza códigos no declarados (devuelve `undefined`, predicate retorna `false`). Pre-fix esto era trivialmente bypasseable porque `ExceptionCode` no existía en runtime — todo `{ code: "ANYTHING" }` pasaba el check. La fix CIERRA un agujero de validation. |
| T-01-02-02 | Tampering | `Exception.from` factory | mitigate | Idem T-01-02-01 — `Exception.from({ code: "ARBITRARY" })` ahora devuelve `Exception` con `code: INTERNAL_SERVER_ERROR` (el default) en vez de preservar el código foreigner. Esto evita que un attacker controle el `code` de la excepción a través de un error shape malicioso, lo que podría haber causado lógica de branching incorrecta downstream. |
| T-01-02-03 | Information Disclosure | `Exception.toJSON` serialization | accept | El `toJSON` no cambia. Sigue serializando `details` raw — Phase 5 (Adapters & Observability) introducirá redaction si emerge la necesidad. Documentado como Phase 5 work. |
| T-01-02-04 | Denial of Service | Enum runtime emit (bundle size) | accept | Los 19 valores de `ExceptionCode` agregan ~600 bytes al bundle. Insignificante. |
| T-01-02-05 | Repudiation | Logging de errores en `safe()` | accept | Phase 5 agregará correlation-id (ADPT-07). En Phase 1, el `Logger.error` existente sigue siendo el único trail. |
| T-01-02-06 | Elevation of Privilege | n/a | n/a | Plan 02 no toca authn/authz. Auth gate cambios viven en Phase 8. |

**Net security impact:** POSITIVO. Cierra un bug Critical (PITFALLS.md Pitfall 1) que permitía a errores serializados foreigner ser misclasificados como `Exception` validas o reconstruidos con codes incorrectos. ASVS L1 V14.1 (Application Server Configuration) cumplido — lookup table de codes ahora es autoritativo.
</threat_model>

<verification>
End-to-end verification of Plan 02:

1. **ExceptionCode emite en runtime:**
   - `node -e "const { ExceptionCode } = require('./src/services/exception.ts'); console.log(Object.values(ExceptionCode).length);"` (vía `bun -e` o `tsx`) imprime `19`. (En execución real, smoke check de Plan 08 valida esto.)
   - `grep -c '"USER_NOT_FOUND"' src/services/exception.ts` returns `>= 1`.

2. **DBCollection emite en runtime:**
   - Idem — Plan 08 valida `DBCollection.USERS === "users"`.

3. **Sin `declare enum` en `global.d.ts`:**
   - `grep -rn 'declare enum' src/` returns `0` matches.

4. **9 códigos nuevos presentes:**
   - `for code in INVALID_CREDENTIALS EMAIL_NOT_VERIFIED USER_ALREADY_EXISTS INVALID_RESET_TOKEN EXPIRED_RESET_TOKEN WEAK_PASSWORD TOKEN_INVALID RATE_LIMITED EMAIL_TAKEN; do grep -c "$code = \"$code\"" src/services/exception.ts; done` cada uno returns `1`.

5. **Build/lint health:**
   - `npx tsc --noEmit` exits `0`.
   - `bun lint` exits `0`.
   - `bun build` exits `0`.

6. **Documentación actualizada:**
   - `grep -c 'src/services/exception\.ts' AGENTS.md` >= `1`.
   - `grep 'src/types/global\.d\.ts.*ExceptionCode' AGENTS.md CLAUDE.md` returns NO matches.

7. **Validación end-to-end del bug fix** (cubierta por Plan 08 — smoke check script):
   - `Exception.isException({ code: "USER_NOT_FOUND" })` returns `true` (pre-fix: false).
   - `Exception.from({ code: "USER_NOT_FOUND", status: 404 })` returns `Exception` with `code === "USER_NOT_FOUND"` (pre-fix: code becomes "INTERNAL_SERVER_ERROR" silently).
</verification>

<success_criteria>
- [ ] `src/services/exception.ts` exporta `enum ExceptionCode` real con 19 miembros (10 originales + 9 nuevos).
- [ ] `src/modules/database/index.ts` exporta `enum DBCollection` real con `USERS = "users"`.
- [ ] `src/types/global.d.ts` ya no contiene `declare enum` (placeholder vacío con JSDoc explicativo + `export {}`).
- [ ] `grep -rn 'declare enum' src/` returns `0`.
- [ ] AGENTS.md y CLAUDE.md actualizados — convención "ambient enums sin import" retirada, nueva convención (import explícito desde archivo co-located) documentada.
- [ ] `npx tsc --noEmit`, `bun lint`, `bun build` exit 0.
- [ ] Cero modificaciones a call sites existentes (preservados por la firma `keyof typeof ExceptionCode`).
- [ ] Plan 08 (smoke check) podrá importar `ExceptionCode` y `DBCollection` desde sus nuevas ubicaciones sin error.
</success_criteria>

<output>
After completion, create `.planning/phases/01-foundations-hardening/01-02-SUMMARY.md`.
</output>
