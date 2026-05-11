---
phase: 01-foundations-hardening
plan: 08
type: execute
wave: 6
depends_on: [02, 06, 07]
files_modified:
  - scripts/check-foundations.ts
  - package.json
autonomous: true
requirements: []
must_haves:
  truths:
    - "`scripts/check-foundations.ts` existe y, ejecutado, valida en runtime las 4 invariantes del fix de Plan 02."
    - "El script PASA cuando todo está bien (Plan 02 aplicado correctamente) y FALLA cuando alguna invariante se rompe (regression detection)."
    - "`bun run check:foundations` ejecuta el script y exit 0."
    - "El script importa `ExceptionCode` desde `@/services/exception` (D-03) y `DBCollection` desde `@/modules/database` (D-08)."
    - "El script NO depende de Vitest ni de ningún test framework — corre con `bun run` puro."
    - "El script usa `Logger` (`new Logger(\"scripts/check-foundations\")`) per CONVENTIONS.md naming pattern."
  artifacts:
    - path: "scripts/check-foundations.ts"
      provides: "Smoke check runtime validating ExceptionCode + DBCollection emit + Exception.from/isException behavior"
      contains: "Exception.isException"
      min_lines: 30
    - path: "package.json"
      provides: "npm script `check:foundations`"
      contains: "\"check:foundations\":"
  key_links:
    - from: "scripts/check-foundations.ts"
      to: "src/services/exception.ts"
      via: "import { Exception, ExceptionCode } from \"@/services/exception\""
      pattern: "from \"@/services/exception\""
    - from: "scripts/check-foundations.ts"
      to: "src/modules/database/index.ts"
      via: "import { DBCollection } from \"@/modules/database\""
      pattern: "from \"@/modules/database\""
---

<objective>
Crear un script standalone (`scripts/check-foundations.ts`) que valide en runtime las 4 invariantes que el fix de Plan 02 debe satisfacer:
1. `ExceptionCode.USER_NOT_FOUND === "USER_NOT_FOUND"` (runtime emit existe).
2. `DBCollection.USERS === "users"` (runtime emit existe).
3. `Exception.isException({ code: "USER_NOT_FOUND" })` returns `true`.
4. `Exception.from({ code: "USER_NOT_FOUND", status: 404 })` returns un `Exception` con `code === "USER_NOT_FOUND"`.

El script es portable hasta que Phase 10 (Testing) lo migre a Vitest (D-23).

Purpose: D-22 / D-23. Phase 1 NO instala Vitest (CONTEXT.md "NO se instala Vitest en Phase 1"), pero el dueño quiere catch del bug `declare enum` en pre-commit / CI hasta que el test framework formal aterrice. El script es la red de regression más barata posible: imports + 4 asserts.

Output: Script ejecutable con `bun run check:foundations` + script registrado en `package.json` + commit dedicado.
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
@.planning/codebase/CONVENTIONS.md
@.planning/phases/01-foundations-hardening/01-02-fix-enums-PLAN.md
@.planning/phases/01-foundations-hardening/01-07-eslint-boundaries-PLAN.md

<interfaces>
**Post-Plan-02 state (consumed by this script):**
- `src/services/exception.ts` exports `enum ExceptionCode` y `class Exception` (con `isException`, `from`).
- `src/modules/database/index.ts` exports `enum DBCollection`.

**Post-Plan-07 state:**
- `eslint.config.mjs` `globalIgnores` includes `"scripts/**"` — el script NO está sujeto al boundaries lint.
- `tsconfig.json` `include` actualmente es `["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts", ".next/dev/types/**/*.ts"]` (verificable). El glob `**/*.ts` cubre `scripts/check-foundations.ts` automáticamente — TypeScript va a typechequearlo.

**Path alias:** `@/*` → `./src/*` está en `tsconfig.json:paths`. El script puede usar `@/services/exception` y `@/modules/database`.

**Logger pattern (PATTERNS.md):**
- Tag format: `"<scope>/<file>"`. Para scripts: `new Logger("scripts/check-foundations")`.
- Console output: el Logger ya escribe a `console.*` (CONCERNS.md "Logger color flags inverted, but the default output is what we actually want").

**Bun runtime:** `bun run` ejecuta TypeScript nativamente sin transpile separado. No necesitamos `tsx`, `ts-node`, etc.

**Process exit:** `process.exit(0)` para success, `process.exit(1)` para fail. El script debe ser scripteable (CI / Husky pre-commit en Phase 11).
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Create scripts/check-foundations.ts</name>
  <files>scripts/check-foundations.ts (new file, scripts/ directory may need creation)</files>
  <read_first>
    - .planning/phases/01-foundations-hardening/01-PATTERNS.md (section "scripts/check-foundations.ts" — has the suggested shape)
    - .planning/phases/01-foundations-hardening/01-CONTEXT.md (D-22, D-23 — exact 4 assertions required)
    - src/services/exception.ts (post-Plan-02 — para conocer la firma exportada)
    - src/modules/database/index.ts (post-Plan-02 — para conocer DBCollection)
    - src/services/logger.ts (current — para conocer la API del Logger)
  </read_first>
  <action>
Per D-22 / D-23.

1. **Crear directorio `scripts/` si no existe** (verificar primero):
   ```bash
   mkdir -p scripts
   ```

2. **Crear `scripts/check-foundations.ts`** con el siguiente contenido (verbatim):

```ts
/**
 * Smoke check de las primitives foundations (FOUND-01).
 *
 * Corre con: `bun run check:foundations`
 *
 * Verifica que ExceptionCode y DBCollection emiten en runtime y que
 * Exception.isException / Exception.from funcionan sobre objetos serializados —
 * regression del bug `declare enum` que vivía en src/types/global.d.ts pre-Phase-1
 * (ver .planning/research/PITFALLS.md Pitfall 1).
 *
 * Phase 10 (Testing) migrará estos asserts a Vitest formal. Mientras tanto,
 * este script puede engancharse a Husky pre-commit (Phase 11 / DEVX) o correrse
 * manualmente al revisar cambios sobre `src/services/exception.ts`.
 *
 * Exit codes:
 *   0 — todas las invariantes pasaron.
 *   1 — al menos una invariante falló (la primera falla aborta el script).
 */
import { DBCollection } from "@/modules/database";
import { Exception, ExceptionCode } from "@/services/exception";
import { Logger } from "@/services/logger";

const logger = new Logger("scripts/check-foundations");

function assert(condition: unknown, message: string): asserts condition {
	if (!condition) {
		logger.error(`FAIL: ${message}`);
		process.exit(1);
	}
	logger.info(`OK:   ${message}`);
}

// 1. ExceptionCode emite en runtime (FOUND-01 — bug del `declare enum`).
assert(typeof ExceptionCode === "object", "ExceptionCode existe en runtime (no es undefined)");
assert(ExceptionCode.USER_NOT_FOUND === "USER_NOT_FOUND", "ExceptionCode.USER_NOT_FOUND emite en runtime con el valor correcto");

// 2. DBCollection emite en runtime (FOUND-01 — mismo bug, mismo fix).
assert(typeof DBCollection === "object", "DBCollection existe en runtime (no es undefined)");
assert(DBCollection.USERS === "users", "DBCollection.USERS emite en runtime con el valor correcto");

// 3. Exception.isException reconoce ExceptionPrimitive serializado.
assert(Exception.isException({ code: "USER_NOT_FOUND" }), "Exception.isException reconoce un primitive con `code` válido");
assert(!Exception.isException({ code: "NOT_A_REAL_CODE" }), "Exception.isException rechaza un primitive con `code` desconocido");
assert(!Exception.isException(null), "Exception.isException rechaza null");
assert(!Exception.isException("string"), "Exception.isException rechaza un string crudo");

// 4. Exception.from reconstruye con el code preservado.
const restored = Exception.from({ code: "USER_NOT_FOUND", status: 404 });
assert(restored instanceof Exception, "Exception.from devuelve una instancia de Exception sobre primitive válido");
assert(restored.code === "USER_NOT_FOUND", "Exception.from preserva el `code` original");
assert(restored.status === 404, "Exception.from preserva el `status` original");

// 5. Bonus: validar que los 9 nuevos códigos de FOUND-02 existen en runtime.
const newCodes = [
	"INVALID_CREDENTIALS",
	"EMAIL_NOT_VERIFIED",
	"USER_ALREADY_EXISTS",
	"INVALID_RESET_TOKEN",
	"EXPIRED_RESET_TOKEN",
	"WEAK_PASSWORD",
	"TOKEN_INVALID",
	"RATE_LIMITED",
	"EMAIL_TAKEN",
] as const;
for (const code of newCodes) {
	assert(ExceptionCode[code] === code, `FOUND-02 — ExceptionCode.${code} declarado en runtime`);
}

logger.info("All foundations checks passed.");
process.exit(0);
```

Reglas:
1. **Path: `scripts/check-foundations.ts`** (NO `src/scripts/...` — vive fuera del bundle de Next, es dev tooling).
2. **JSDoc en español** (PATTERNS.md "Spanish JSDoc for primitive intent" — el `por qué` del script es non-obvious).
3. **Imports:** usar el path alias `@/*` (CONVENTIONS.md "Path Aliases — `@/*` → `src/*` is the ONLY alias").
4. **Orden de imports:** alphabetical-ish per CONVENTIONS.md (alias project imports primero — `@/modules`, `@/services`).
5. **Logger:** `new Logger("scripts/check-foundations")` (PATTERNS.md "Per-file Logger naming").
6. **`assert` helper local** con type predicate `asserts condition` (TS narrowing).
7. **5 grupos de asserts** (las 4 invariantes obligatorias + bonus FOUND-02 codes).
8. **`process.exit(0)` al final** explícito (no asumir que el process termina por sí mismo).
9. **Tabs (width 4), printWidth 180, semicolons.**
10. **NO usar `console.log` directamente** — todo va por el `Logger` para mantener consistencia con el resto del codebase.

DO NOT importar Vitest, expect, etc. — Phase 10 absorbe.

DO NOT instalar nuevas devDependencies (el script usa solo lo que ya está en `node_modules`).

DO NOT mezclar este script con `src/services/exception.ts` ni con un test cohabitante (`exception.test.ts`) — Plan 02 es estrictamente production code, este plan es dev tooling.

DO NOT agregar el script al boundaries config (Plan 07 lo excluyó vía `globalIgnores`).
  </action>
  <verify>
    <automated>test -f scripts/check-foundations.ts &amp;&amp; grep -c 'import { DBCollection } from "@/modules/database";' scripts/check-foundations.ts | xargs -I {} test {} -eq 1 &amp;&amp; grep -c 'import { Exception, ExceptionCode } from "@/services/exception";' scripts/check-foundations.ts | xargs -I {} test {} -eq 1 &amp;&amp; grep -c 'new Logger("scripts/check-foundations")' scripts/check-foundations.ts | xargs -I {} test {} -eq 1 &amp;&amp; grep -c 'Exception.isException' scripts/check-foundations.ts | xargs -I {} test {} -ge 1 &amp;&amp; grep -c 'Exception.from' scripts/check-foundations.ts | xargs -I {} test {} -ge 1 &amp;&amp; npx tsc --noEmit</automated>
  </verify>
  <acceptance_criteria>
    - `test -f scripts/check-foundations.ts` exits `0`
    - `wc -l < scripts/check-foundations.ts` returns `>= 30`
    - `grep -c '^import { DBCollection } from "@/modules/database";' scripts/check-foundations.ts` returns `1`
    - `grep -c '^import { Exception, ExceptionCode } from "@/services/exception";' scripts/check-foundations.ts` returns `1`
    - `grep -c '^import { Logger } from "@/services/logger";' scripts/check-foundations.ts` returns `1`
    - `grep -c 'new Logger("scripts/check-foundations")' scripts/check-foundations.ts` returns `1`
    - `grep -c 'function assert' scripts/check-foundations.ts` returns `1`
    - `grep -c 'asserts condition' scripts/check-foundations.ts` returns `1` (TS narrowing)
    - `grep -c 'Exception.isException' scripts/check-foundations.ts` returns `>= 4` (incluye negative cases)
    - `grep -c 'Exception.from' scripts/check-foundations.ts` returns `>= 1`
    - `grep -c 'process.exit(0)' scripts/check-foundations.ts` returns `1`
    - `grep -c 'process.exit(1)' scripts/check-foundations.ts` returns `1`
    - For each of the 9 FOUND-02 new codes, `grep -c '<CODE>' scripts/check-foundations.ts` returns `1`
    - `npx tsc --noEmit` exits `0` (script type-checks)
  </acceptance_criteria>
  <done>El script existe, importa lo correcto, valida las 4 invariantes obligatorias + bonus FOUND-02, usa Logger conforme a la convención, y typechequea.</done>
</task>

<task type="auto">
  <name>Task 2: Add `check:foundations` npm script to package.json + run it to confirm green</name>
  <files>package.json</files>
  <read_first>
    - package.json (current scripts block)
    - scripts/check-foundations.ts (recién creado en Task 1)
  </read_first>
  <action>
Per D-23.

1. **Agregar entry al bloque `scripts` de `package.json`:**

Estado actual del bloque `scripts` (verbatim):
```json
"scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint"
},
```

Estado destino (agregar `check:foundations` al final, antes del `}`):
```json
"scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint",
    "check:foundations": "bun run scripts/check-foundations.ts"
},
```

Reglas:
1. **Mantener orden existente** de las 4 entries pre-existentes (dev, build, start, lint).
2. **Agregar `check:foundations`** al final del bloque, separado por coma de `lint`.
3. **Comando: `bun run scripts/check-foundations.ts`** (Bun ejecuta TS nativamente).
4. **Indentación: 4 espacios** (consistente con el bloque actual — el archivo `package.json` usa 2 ó 4 spaces, verificar y mantener el estilo del archivo).
5. **NO usar `tsx` ni `ts-node`** — `bun run` cubre el caso.
6. **NO agregar `predeploy` o `prepare` hooks** que disparen el script automáticamente — Phase 11 (Husky) decide ese wiring.

2. **Correr el script para confirmar que pasa end-to-end:**

```bash
bun run check:foundations
```

Esperado: el script imprime varias líneas `OK: ...` (una por assert) y termina con exit code 0. Si falla, debugear:
- ¿Plan 02 commiteado? (`git log --oneline | grep 'fix-enums'`)
- ¿`ExceptionCode` realmente exportado? (`grep -c '^export enum ExceptionCode' src/services/exception.ts`)
- ¿`DBCollection` realmente exportado? (`grep -c '^export enum DBCollection' src/modules/database/index.ts`)
- Si alguno falla → la regression NO es de Plan 08, es de Plan 02 → fix Plan 02 antes de continuar.

3. **Verificar que `bun lint` sigue pasando** (Plan 07 ya excluyó `scripts/**` del boundaries lint, pero el ESLint de Next puede aún querer lintar el archivo si no está en globalIgnores correctamente):

```bash
bun lint
```

Si falla en `scripts/check-foundations.ts`, verificar el `globalIgnores` del Plan 07 incluye `"scripts/**"` (debería estar). Si falla por otra razón (ej. `unused-vars` en `_request`), discriminar y fixear.

DO NOT marcar el script como dependency de `dev` o `build` — debe ser opt-in.

DO NOT bumpear ninguna otra entry del `scripts` block.
  </action>
  <verify>
    <automated>grep -c '"check:foundations": "bun run scripts/check-foundations.ts"' package.json | xargs -I {} test {} -eq 1 &amp;&amp; bun run check:foundations &amp;&amp; bun lint &amp;&amp; npx tsc --noEmit</automated>
  </verify>
  <acceptance_criteria>
    - `grep -c '"check:foundations": "bun run scripts/check-foundations.ts"' package.json` returns `1`
    - `grep -c '"dev": "next dev"' package.json` returns `1` (preserved)
    - `grep -c '"build": "next build"' package.json` returns `1` (preserved)
    - `grep -c '"start": "next start"' package.json` returns `1` (preserved)
    - `grep -c '"lint": "eslint"' package.json` returns `1` (preserved)
    - `bun run check:foundations` exits `0` (script PASSES end-to-end)
    - `bun run check:foundations` stdout contains the strings `OK:` AT LEAST 12 veces (4 ExceptionCode/DBCollection asserts + 4 isException asserts + 3 from asserts + 9 FOUND-02 codes asserts → 20 OK lines)
    - `bun run check:foundations` stdout contains the string `All foundations checks passed.`
    - `bun lint` exits `0` (no broken por el script)
    - `npx tsc --noEmit` exits `0`
    - `bun build` exits `0`
  </acceptance_criteria>
  <done>El script `check:foundations` está registrado en `package.json`, ejecuta sin errores, imprime ≥20 líneas `OK:`, y todos los chequeos de health del repo (lint, tsc, build) siguen verdes.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| Pre-commit / CI hook → repo source | Phase 11 (DEVX) podrá enganchar este script a Husky pre-commit. Un developer/IA que rompa Plan 02 (ej: revierte el `enum ExceptionCode` a `declare enum`) verá fail en pre-commit antes de poder commitear. |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-01-08-01 | Tampering | Regression del fix de Plan 02 después de Phase 1 | mitigate | Smoke check captura las 4 invariantes en runtime. Falla con exit 1 + log explícito si alguna se rompe. Phase 11 enchufa el script a pre-commit. |
| T-01-08-02 | Repudiation | logging del script no estructurado | accept | El `Logger` actual escribe a `console.*` con prefix coloreado. Es suficiente para developer/CI feedback. Phase 5 (Adapters) podrá agregar transports. |
| T-01-08-03 | Information Disclosure | El script imprime el path interno (`USER_NOT_FOUND`) | accept | Estos códigos son el contrato público del API de errors — no son secrets. Imprimirlos es esperado. |

**Net security impact:** POSITIVO. Crea un canary mínimo para regression detection del bug Critical (Pitfall 1). Sin nueva superficie runtime de producción (script vive en `scripts/`, fuera del bundle).
</threat_model>

<verification>
End-to-end verification of Plan 08:

1. **Script existe y typechequea:**
   - `test -f scripts/check-foundations.ts`.
   - `npx tsc --noEmit` exits `0`.

2. **Script ejecuta y pasa:**
   - `bun run check:foundations` exits `0`.
   - Stdout contiene 20 líneas `OK:` y termina con `All foundations checks passed.`.

3. **Package.json tiene el script:**
   - `grep -c '"check:foundations":' package.json` returns `1`.

4. **Health del repo intacto:**
   - `bun lint` exits `0`.
   - `bun build` exits `0`.

5. **Regression detection probada (manual sanity):**
   - Si un developer borra `INVALID_CREDENTIALS` del enum, `bun run check:foundations` exits `1` con `FAIL: FOUND-02 — ExceptionCode.INVALID_CREDENTIALS declarado en runtime`. (No verificable automáticamente sin romper Plan 02; demonstrable conceptualmente.)
</verification>

<success_criteria>
- [ ] `scripts/check-foundations.ts` existe (≥30 líneas) y typechequea.
- [ ] El script importa `ExceptionCode` desde `@/services/exception` y `DBCollection` desde `@/modules/database` (D-03 / D-08).
- [ ] El script usa `new Logger("scripts/check-foundations")`.
- [ ] El script declara un helper `assert` con type predicate `asserts condition`.
- [ ] El script valida ≥20 invariantes (4 enum runtime + 4 isException + 3 from + 9 FOUND-02 codes).
- [ ] `package.json` tiene `"check:foundations": "bun run scripts/check-foundations.ts"`.
- [ ] `bun run check:foundations` exits `0` con stdout `All foundations checks passed.`.
- [ ] `bun lint`, `npx tsc --noEmit`, `bun build` siguen exit 0.
- [ ] Las 4 entries pre-existentes de `scripts` (dev/build/start/lint) están preservadas.
</success_criteria>

<output>
After completion, create `.planning/phases/01-foundations-hardening/01-08-SUMMARY.md`. Documentar el output completo de `bun run check:foundations` en el SUMMARY (capturar las 20 líneas `OK:` como evidencia de que Phase 1 está saneado end-to-end).
</output>
