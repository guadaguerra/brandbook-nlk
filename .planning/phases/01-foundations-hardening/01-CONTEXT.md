# Phase 1: Foundations & Hardening - Context

**Gathered:** 2026-05-10
**Status:** Ready for planning

<domain>
## Phase Boundary

Hacer que las primitives server-side se comporten correctamente en runtime y dejar los guardrails (boundaries lint, codemods Next 16, `ExceptionCode` / `DBCollection` con emit) en su lugar antes de construir cualquier feature encima. Phase 1 NO agrega features; solo arregla los cimientos sobre los que se construye el resto del v1.

**In scope:**
- Bug fixes en services primitives (`safe.ts`, `exception.ts`).
- Renames y declaraciones de envs/exception-codes que las fases siguientes esperan.
- Setup del Next 16 transition (codemods, `proxy.ts`, boundaries lint).
- Actualización de `AGENTS.md` cuando una convención cambia (no más ambient enums).

**Out of scope (Phase 1):**
- Cualquier feature de usuario (DB real, auth real, UI, theming, i18n, etc.).
- Mejoras al `Logger` no relacionadas con la regression del declare-enum.
- Tests (los assertions mínimos de regression se acumulan para Phase 10).

</domain>

<decisions>
## Implementation Decisions

### ExceptionCode runtime shape

- **D-01:** `ExceptionCode` se reescribe como **TypeScript enum real** (`export enum ExceptionCode { ... }`), no como `const`-object as-const ni como union type. Idiom clásico, mismas call sites siguen funcionando.
- **D-02:** Vive co-located con la clase `Exception` en `src/services/exception.ts`. **NO** queda en `src/types/global.d.ts`.
- **D-03:** Los consumidores ahora deben `import { ExceptionCode, Exception } from "@/services/exception"` — la convención "ambient enums sin import" se retira. Esto requiere actualizar `AGENTS.md` y `CLAUDE.md` para reflejarlo.
- **D-04:** Los nuevos códigos a sumar (FOUND-02) son `INVALID_CREDENTIALS`, `EMAIL_NOT_VERIFIED`, `USER_ALREADY_EXISTS`, `INVALID_RESET_TOKEN`, `EXPIRED_RESET_TOKEN`, `WEAK_PASSWORD`, `TOKEN_INVALID`, `RATE_LIMITED`, `EMAIL_TAKEN`. Se agregan en el mismo commit que el shape fix.

### DBCollection treatment

- **D-05:** `DBCollection` se arregla en **Phase 1** junto con `ExceptionCode` (mismo bug, mismo fix). Phase 2 (Mongoose) arranca con `DBCollection` ya emitiendo en runtime.
- **D-06:** Vive co-located con el `db` registry — `src/modules/database/index.ts` o `src/modules/database/collection.ts` (el planner decide el archivo concreto cuando estructure el módulo, pero **NO** queda en `src/types/global.d.ts`).
- **D-07:** Sigue siendo `export enum DBCollection { ... }` (mismo patrón que ExceptionCode para mantener consistencia).
- **D-08:** Mismos call sites: `import { DBCollection } from "@/modules/database"` desde donde se necesite.

### safe.ts redirect/notFound detection

- **D-09:** Reemplazar el cast `(error as any).digest` por una detección basada en **`isRedirectError` / `isNotFoundError` de Next.js** (path `next/dist/...` interno).
- **D-10:** Documentar inline en `safe.ts` el riesgo de path interno: "Next puede refactorear este path entre minor versions; si rompe, vendoreamos el digest-prefix check". Añadir esto como nota explícita en el código.
- **D-11:** Antes del fix, validar que los símbolos existen en Next 16.2.6 (`grep` en `node_modules/next/dist/`). Si no están disponibles bajo un path estable, caemos a un check vendoreado limpio sin `as any` (`error: unknown` → narrow → `digest.startsWith("NEXT_REDIRECT"|"NEXT_NOT_FOUND")`). Decidirlo durante research (no en plan).

### Foundations renames & adds

- **D-12:** `src/constants/enviroments.ts` → `src/constants/environments.ts` (FOUND-03). Todos los imports `@/constants/enviroments` o `./enviroments` se actualizan. Commit dedicado para que el rename sea revisable.
- **D-13:** `src/proxy.ts` se crea en Phase 1 con contenido **mínimo**: `export const runtime = "nodejs";` + JSDoc en español explicando que la lógica activa la agregan Phase 3 (i18n locale negotiation) y Phase 5 (correlation-id wrapper). NADA más. Sin matcher config.
- **D-14:** Los env vars `MONGODB_URI`, `SESSION_SECRET`, `EMAIL_DRIVER`, `UPLOAD_DRIVER`, `THEME_STORAGE` se declaran en `src/constants/environments.ts` (sin valor todavía, solo el shape) durante Phase 1. Las fases posteriores los consumen ya disponibles. **Pendiente para planner:** decidir si default-set o `throw` cuando falta en prod.

### Codemods Next 16 (FOUND-05)

- **D-15:** Correr `npx @next/codemod@latest next-async-request-api` y `npx @next/codemod@latest upgrade` sobre el codebase. Commit separado para cada codemod (revisable).
- **D-16:** Post-codemod, hacer un sweep manual con `grep -rn "cookies()\|headers()\|searchParams\." src/ --include="*.ts*"` para verificar que ningún acceso sin `await` quedó. Si el codemod dejó alguno, fixearlo a mano.
- **D-17:** `bun build` debe terminar sin warnings de deprecación. Plan checker verifica esto.

### eslint-plugin-boundaries config (FOUND-06)

- **D-18:** Config basada en **categorías declaradas** vía `settings.boundaries/elements`:
  - `infra`: `src/modules/database/**`, `src/modules/session/**`, `src/modules/intl/**`, `src/modules/theme/**`, `src/modules/toast/**`, `src/modules/email/**`, `src/modules/upload/**`
  - `domain`: `src/modules/!(database|session|intl|theme|toast|email|upload)/**`
  - `services`: `src/services/**`
  - `app`: `src/app/**`
  - `constants`: `src/constants/**`
  - `types`: `src/types/**`
- **D-19:** Reglas (`rules`):
  - `domain → infra`: ✓ allowed
  - `infra → infra`: ✓ allowed
  - `domain → domain`: ✗ **denied** (este es el guardrail principal de AGENTS.md)
  - `infra → domain`: ✗ **denied** (no se permite invertir la dependencia)
  - `services → cualquier modules/*`: ✗ denied (services es transversal y no conoce features)
  - `modules → services`: ✓ allowed
  - `modules → constants`: ✓ allowed
  - `app → cualquier cosa`: ✓ allowed (app es el composer)
- **D-20:** Config se actualiza cuando se agreguen nuevos módulos infra (theme, intl, etc. se suman a la lista `infra` en su fase respectiva como parte de "cómo se entrega").

### safe.ts cleanup adicional

- **D-21:** Como parte de FOUND-07, también se limpian los `any` en `safe.ts:4` (`SafeFn<T extends (...args: any) => any>`) y `safe.ts:45` (double cast) — son concerns documentados por el codebase-mapper. Reemplazar con `unknown`/`extends (...args: unknown[]) => unknown` y un `Awaited` helper tighteneado.

### Test guardrail mínimo (no Phase 10 todavía)

- **D-22:** **NO** se instala Vitest en Phase 1 (eso es Phase 10). Pero sí se agrega un **script inline de smoke check** que se puede correr manualmente (`bun run scripts/check-foundations.ts`) que valida:
  - `Exception.isException({ code: "USER_NOT_FOUND" })` devuelve `true`
  - `Exception.from({ code: "USER_NOT_FOUND" })` instancia un `Exception` con `code: "USER_NOT_FOUND"`
  - `ExceptionCode.USER_NOT_FOUND` está definido en runtime
  - Lo mismo para `DBCollection.USERS`
- **D-23:** El script se conserva post-Phase 1; en Phase 10 se migra a Vitest formal. **Pendiente para planner:** decidir dónde vive el script (`scripts/`, `tooling/`, etc.) y si entra al lint-ignore o no.

### Claude's Discretion

- **Logger `supportColors` flag rename**: NO se hace en Phase 1. Está fuera de scope (no es bug, es mejora de naming). Diferido a v2.
- **Orden de los commits en Phase 1**: el planner decide. Recomiendo: (1) rename `enviroments → environments`, (2) fix ExceptionCode + DBCollection + add new codes, (3) `proxy.ts` placeholder + env vars stub, (4) `safe.ts` digest fix + any-cleanup, (5) Next 16 codemods (1 commit por codemod), (6) eslint-boundaries setup + sweep de violations existentes. Cada commit verificable por separado.
- **Inline JSDoc en castellano**: como `serialize.ts` y `safe.ts` ya lo tienen, el patrón continúa. Las primitives nuevas (`environments.ts` exports, `proxy.ts`, smoke check script) llevan JSDoc en español si aporta intent.
- **`unknown[]` strictness**: si el tightening de `safe.ts` rompe call sites existentes (typeshape de `signIn`/`signUp` actuales), el planner decide entre reducir strictness o adaptar call sites. Preferencia del dueño: adaptar call sites (mantener strictness máximo).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project-level decisions

- `AGENTS.md` — Convenciones inviolables del proyecto. **Hay que actualizarlo** en Phase 1 para reflejar D-03 (ExceptionCode deja de ser ambient).
- `src/modules/AGENTS.md` — Estructura per-module obligatoria. Aplica al setup del `src/modules/database/` (D-06).
- `.planning/PROJECT.md` — Core value y constraints. Phase 1 debe respetar "kebab-case", "minimize vendor lock-in", "safe()+Exception+Logger+validate everywhere".
- `.planning/REQUIREMENTS.md` § Foundations — Los 7 REQ-IDs (FOUND-01..07) que Phase 1 cumple. **Mapeo:** D-01..04 → FOUND-01,02. D-05..08 → ampliación de FOUND-01 a DBCollection. D-09..11,21 → FOUND-07. D-12 → FOUND-03. D-13 → FOUND-04. D-14 → soporta phases siguientes (no es REQ explícito de Phase 1, pero los planner lo necesita). D-15..17 → FOUND-05. D-18..20 → FOUND-06.

### Research (consumido por planner y researcher)

- `.planning/research/SUMMARY.md` § Phase 1 — Lista exhaustiva de los fixes/codemods. Contiene los nombres exactos de codemods y la sequence sugerida.
- `.planning/research/PITFALLS.md` § Pitfall 1 (`declare enum`) — Detalle del bug, fix sugerido y por qué.
- `.planning/research/PITFALLS.md` § Pitfall 6 (`middleware.ts` → `proxy.ts`) — Justificación de runtime nodejs y rename.
- `.planning/research/PITFALLS.md` § Pitfall 7 (async `cookies()`/`headers()`/`params`/`searchParams`) — Lista de APIs Next 16 a auditar.
- `.planning/research/PITFALLS.md` § Pitfall 26 (`safe.ts` redirect digest) — Detalle de por qué el cast y los tipos hay que limpiarlos.
- `.planning/research/STACK.md` § Husky/lint section + § Bun — `eslint-plugin-boundaries` versionado.
- `.planning/research/ARCHITECTURE.md` § "Module boundary enforcement" — Detalle de cómo se configura `eslint-plugin-boundaries`.

### Codebase intel (Phase 1 toca lo siguiente)

- `.planning/codebase/CONCERNS.md` § "Exception.from / isException — REAL CONCERN (High)" — Detalle del bug latente y fix approach sugerido.
- `.planning/codebase/CONCERNS.md` § "safe.ts `any` types" — Concerns alineados con D-21.
- `.planning/codebase/ARCHITECTURE.md` § "Pattern Overview" + "Architectural Constraints" — Las reglas que `eslint-plugin-boundaries` codifica.
- `.planning/codebase/CONVENTIONS.md` — Naming, import paths, prettier settings que Phase 1 debe respetar al editar.

### Code files que Phase 1 modifica (cargar antes de planear)

- `src/services/exception.ts` — Reescribir constructor + agregar `enum ExceptionCode` + ajustar `Exception.from`/`isException`.
- `src/services/safe.ts` — Reemplazar `(error as any).digest`, limpiar `any` types, integrar `isRedirectError`/`isNotFoundError`.
- `src/types/global.d.ts` — **Eliminar** los dos `declare enum` (sustituidos por exports reales).
- `src/constants/enviroments.ts` → `src/constants/environments.ts` — Rename + agregar exports nuevos.
- `src/modules/database/index.ts` (existente) — Acomodar `DBCollection` real.
- `eslint.config.mjs` — Añadir `eslint-plugin-boundaries` con la config de D-18/D-19.
- `package.json` — Sumar `eslint-plugin-boundaries` como devDependency.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets

- **`Logger` (`src/services/logger.ts`)**: Phase 1 puede usar `new Logger("services/foundations")` o similar si el smoke check script (D-22) necesita logs. Patrón ya establecido.
- **`safe()` wrapper**: la fixea Phase 1 pero la conserva idéntica en interfaz pública — todos los call sites (`src/modules/session/server/actions.ts`, `queries.ts`) NO deben cambiar.
- **`serialize()` (`src/services/serialize.ts`)**: invocada por `safe()`; Phase 1 no la toca, pero el planner debe asegurar que el cleanup de `safe.ts` no rompe la serialización tipada que `serialize` devuelve.

### Established Patterns

- **kebab-case para archivos**: el rename `enviroments → environments` lo respeta. Si Phase 1 crea un nuevo archivo (ej. `exception-codes.ts` aparte), también va en kebab-case.
- **`Exception.from()` / `Exception.isException()` consumen `ExceptionCode`**: el shape elegido (D-01) preserva esa API. No hay refactor downstream salvo updates de imports.
- **`new Logger("modulo/archivo")` por archivo**: si Phase 1 introduce un nuevo archivo server-side (smoke check script), sigue ese naming.
- **JSDoc en español cuando aporta intent**: `serialize.ts` y `safe.ts` ya tienen. El planner aplica al nuevo `proxy.ts` y al script de smoke check.

### Integration Points

- **`src/services/exception.ts:25,27,34`**: ya consumen `ExceptionCode.INTERNAL_SERVER_ERROR` como object access — al cambiar a enum real, estos call sites siguen funcionando sin tocar.
- **`src/services/exception.ts:9`**: tipo del constructor (`ExceptionCode | keyof typeof ExceptionCode`) — al pasar a enum real, el `keyof typeof` ya no es necesario (los valores string son asignables al enum). El planner decide si simplificar o conservar para compat.
- **`src/modules/session/server/actions.ts:21-22,41`**: usa `"UNAUTHORIZED"`, `"USER_EXISTS"` como strings — siguen funcionando porque enum string-values son asignables a su literal type.
- **`src/modules/database/index.ts`**: hoy es mock; Phase 1 no lo refactorea (eso es Phase 2). Solo agrega `DBCollection` real co-located.

</code_context>

<specifics>
## Specific Ideas

- **Riesgo conocido y aceptado en D-09/D-10**: el path interno de Next puede romper en upgrades. La preferencia del dueño es priorizar simplicidad ("usa lo que Next mismo usa") y aceptar la deuda de monitoreo, no añadir abstracción defensiva preventivamente.
- **El smoke check (D-22) es el único "test" en Phase 1**: el dueño quiere catch del bug declare-enum en pre-commit o CI de proyecto consumidor; el script es portable hasta que Phase 10 lo migre a Vitest.
- **El planner debe proponer un orden de commits revisable**: la preferencia del dueño es "audit-by-inspection" — commits chicos y atómicos preferidos sobre un mega-commit "Phase 1: foundations".

</specifics>

<deferred>
## Deferred Ideas

- **`Logger.supportColors` rename / invert** — Mencionado en research como mejora pero no es bug. Diferido a v2 o "cuando alguien lo toque".
- **Test formal para FOUND-01 (Vitest)** — Phase 10 lo absorbe; en Phase 1 va como smoke check inline.
- **`mongodb-memory-server` setup** — Phase 10 (testing).
- **Husky pre-commit hook que corra el smoke check de D-22** — Phase 11 (DevX). En Phase 1 el script existe pero NO se enchufa a Husky aún (Husky ni siquiera está instalado).
- **CI workflow que falle si hay async access sin `await`** — diferido a v2 (no hay GitHub Actions en v1).
- **Tightening adicional de `serialize.ts` types** — Concern Low del codebase map; diferido. Phase 1 solo toca `safe.ts`.

</deferred>

---

*Phase: 1-Foundations & Hardening*
*Context gathered: 2026-05-10*
