---
phase: 01-foundations-hardening
plan: 04
type: execute
wave: 2
depends_on: []
files_modified:
  - src/services/safe.ts
autonomous: true
requirements: [FOUND-07]
must_haves:
  truths:
    - "`safe()` propaga `redirect()` (digest `NEXT_REDIRECT`) — no lo traga en el catch."
    - "`safe()` propaga `notFound()`, `forbidden()`, `unauthorized()` (digest `NEXT_HTTP_ERROR_FALLBACK`) — el digest correcto en Next 16, NO el deprecado `NEXT_NOT_FOUND`."
    - "`safe.ts` no contiene `as any` — la detección de navigation errors usa la API pública `unstable_rethrow` de `next/navigation`."
    - "`SafeFn<T>` usa `unknown[]`/`unknown` en lugar de `any` (D-21)."
    - "El call site público `safe<T>(fn: T): (...args) => Promise<SafeResult<...>>` NO cambia — todos los consumidores en `src/modules/session/server/*` siguen typechequeando sin modificación."
    - "Una server action que llama `redirect(\"/x\")` dentro de `safe()` propaga el redirect al cliente (no devuelve `[error, null]`)."
  artifacts:
    - path: "src/services/safe.ts"
      provides: "Wrapper safe() con detección correcta de Next 16 navigation errors + cero `any`"
      contains: "import { unstable_rethrow } from \"next/navigation\""
      min_lines: 30
  key_links:
    - from: "src/services/safe.ts"
      to: "next/navigation (unstable_rethrow)"
      via: "import + call inside catch"
      pattern: "unstable_rethrow\\(error\\)"
---

<objective>
Arreglar tres bugs / debt items en `src/services/safe.ts`:
1. **Bug silencioso (Critical):** el digest `NEXT_NOT_FOUND` ya no existe en Next 16. `notFound()`, `forbidden()`, `unauthorized()` ahora emiten `NEXT_HTTP_ERROR_FALLBACK`. Pre-fix, una server action que llama `notFound()` queda atrapada en el catch de `safe()` y se devuelve como `[error, null]` al cliente — la UI nunca renderiza la 404 page.
2. **Debt (D-09 corregido a Option A):** reemplazar el cast `(error as any).digest` por la API pública `unstable_rethrow` de `next/navigation`.
3. **Debt (D-21):** limpiar los `any` en la firma de `SafeFn<T>` y en el double-cast de la línea 45.

Purpose: Cumplir FOUND-07. La fix del digest es Critical — pre-fix, todo `notFound()` se traga silenciosamente. Los items 2 y 3 son cleanups que el dueño ya quería per CONCERNS.md.

Output: `safe.ts` reescrito sin `any`, con detección correcta de redirects/notFound de Next 16, y firma pública preservada al 100%.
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
@.planning/codebase/CONCERNS.md
@.planning/research/PITFALLS.md

<interfaces>
**Existing safe.ts (verbatim — pre-fix):**
```ts
import { Exception, ExceptionPrimitive } from "./exception";
import { serialize, Serialized } from "./serialize";

type SafeFn<T extends (...args: any) => any> = (...args: Parameters<T>) => ReturnType<T>;

type Awaited<T> = T extends Promise<infer U> ? U : T;

export type SafeResult<T> = [ExceptionPrimitive | null, Serialized<T>];

/**
 * Detecta si un error es un redirect o notFound de Next.js.
 * Estos errores deben propagarse sin capturar.
 */
function isNextNavigationError(error: unknown): boolean {
	if (error instanceof Error) {
		const digest = (error as any).digest as string | undefined;
		if (typeof digest === "string") {
			return digest.startsWith("NEXT_REDIRECT") || digest.startsWith("NEXT_NOT_FOUND");
		}
	}
	return false;
}

export function safe<T extends SafeFn<T>>(fn: T) {
	return async (...args: Parameters<T>): Promise<SafeResult<Awaited<ReturnType<T>>>> => {
		try {
			const result = await fn(...args);
			return [null, serialize(result as object) as Serialized<Awaited<ReturnType<T>>>];
		} catch (error) {
			// Re-throw Next.js navigation errors (redirect, notFound)
			if (isNextNavigationError(error)) throw error;
			const exception = Exception.from(error);
			return [exception.toJSON(), null as unknown as Serialized<Awaited<ReturnType<T>>>];
		}
	};
}
```

**Critical correction surfaced during pattern mapping (validated against Next 16.2.6 source):**

Confirmed via `grep` against `node_modules/next/dist/client/components/`:
- `redirect-error.d.ts:2`: `export declare const REDIRECT_ERROR_CODE = "NEXT_REDIRECT";` — **prefix correcto en current safe.ts**.
- `http-access-fallback/http-access-fallback.d.ts:6`: `export declare const HTTP_ERROR_FALLBACK_ERROR_CODE = "NEXT_HTTP_ERROR_FALLBACK";` — **el digest emitido por `notFound()/forbidden()/unauthorized()` en Next 16. El prefix `NEXT_NOT_FOUND` que usa el current safe.ts:18 NO existe en Next 16. Pre-fix, todo `notFound()` se traga silenciosamente.**
- `unstable-rethrow.server.d.ts` y `unstable-rethrow.browser.d.ts` confirman que `unstable_rethrow` es exportado desde `next/navigation` como API pública. Es el equivalente directo de "throw if this is a Next navigation/dynamic signal, ignore otherwise".

**Override D-09:** CONTEXT.md propone `isRedirectError`/`isNotFoundError` desde `next/dist/...` (path interno). PATTERNS.md "Critical correction surfaced during pattern mapping" recomienda Option A (`unstable_rethrow` de `next/navigation`) por ser API pública. **Decisión:** seguir Option A. El path `next/navigation` es el subpath documentado oficialmente; `unstable_rethrow` es exportado intencionalmente como pública porque cubre EXACTAMENTE este use case (detectar y rethrow navegación + dynamic signals). Documentar el override inline en JSDoc.

**Call sites públicos sensibles (must NOT break):**
- `src/modules/session/server/actions.ts` líneas 14, 33, 76, 91 — todas usan `export const xxx = safe(async (...) => { ... })`.
- `src/modules/session/server/queries.ts` líneas 9, 19 — idem.
- `src/services/serialize.ts` no se toca (CONTEXT.md "Out of scope: Phase 1 solo toca `safe.ts`").
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Rewrite safe.ts with unstable_rethrow + cero `any`</name>
  <files>src/services/safe.ts</files>
  <read_first>
    - src/services/safe.ts (current — preserve outer wrapper shape verbatim)
    - .planning/phases/01-foundations-hardening/01-PATTERNS.md (sections "src/services/safe.ts" + "Typed predicate over `as any` cast")
    - .planning/phases/01-foundations-hardening/01-CONTEXT.md (D-09, D-10, D-11, D-21 + corrections #1 #3)
    - .planning/research/PITFALLS.md Pitfall 26 (digest check rationale)
    - node_modules/next/dist/client/components/unstable-rethrow.server.d.ts (confirm signature)
    - node_modules/next/dist/client/components/redirect-error.d.ts (confirm REDIRECT_ERROR_CODE = "NEXT_REDIRECT")
    - node_modules/next/dist/client/components/http-access-fallback/http-access-fallback.d.ts (confirm HTTP_ERROR_FALLBACK_ERROR_CODE = "NEXT_HTTP_ERROR_FALLBACK")
    - src/modules/session/server/actions.ts (consumers — must keep typechequeando without modification)
  </read_first>
  <action>
Per FOUND-07 / D-09 (overridden to Option A) / D-10 / D-21 / PATTERNS.md "Critical correction" / PITFALLS.md Pitfall 26.

Reescribir `src/services/safe.ts` completo. Estado destino (verbatim):

```ts
import { unstable_rethrow } from "next/navigation";
import { Exception, ExceptionPrimitive } from "./exception";
import { serialize, Serialized } from "./serialize";

type SafeFn<T extends (...args: unknown[]) => unknown> = (...args: Parameters<T>) => ReturnType<T>;

type AwaitedResult<T> = T extends Promise<infer U> ? U : T;

export type SafeResult<T> = [ExceptionPrimitive | null, Serialized<T>];

/**
 * Wrapper para ejecutar funciones de forma segura.
 * Captura errores y los convierte en Exception, serializa la respuesta.
 * Útil para Server Actions y Queries.
 *
 * Nota: los redirects (`redirect()`), `notFound()`, `forbidden()` y `unauthorized()` de Next.js
 * se propagan automáticamente — `unstable_rethrow` los re-lanza si detecta un signal de navegación
 * o de dynamic-render bailout, y devuelve `void` en cualquier otro caso.
 *
 * Override de D-09 (CONTEXT.md):
 *   D-09 originalmente propuso `isRedirectError` / `isNotFoundError` desde `next/dist/...` (path interno).
 *   El planner cambió a `unstable_rethrow` (API pública desde `next/navigation`) por dos razones:
 *     1. Es API pública (subpath documentado), no interna — menos riesgo de break en upgrades.
 *     2. Cubre además `forbidden()` / `unauthorized()` (Next 16 emite digest "NEXT_HTTP_ERROR_FALLBACK"
 *        para los tres helpers HTTP-fallback — `NEXT_NOT_FOUND` ya NO existe).
 *   Si Next refactorea `unstable_rethrow` en una minor (es estable pero el `unstable_` prefix avisa),
 *   vendoreamos un check tipado equivalente acá. El comentario sirve de marcador.
 *
 * @example
 * const getUsers = safe(async () => {
 *   const users = await db.users.many();
 *   return users;
 * });
 *
 * const [error, users] = await getUsers();
 * if (error) handleError(error);
 */
export function safe<T extends SafeFn<T>>(fn: T) {
	return async (...args: Parameters<T>): Promise<SafeResult<AwaitedResult<ReturnType<T>>>> => {
		try {
			const result = await fn(...args);
			return [null, serialize(result as object) as Serialized<AwaitedResult<ReturnType<T>>>];
		} catch (error) {
			// Re-throw Next.js navigation y dynamic-render signals.
			// `unstable_rethrow` throws si el error es un signal de Next; si no, devuelve void.
			unstable_rethrow(error);

			const exception = Exception.from(error);
			return [exception.toJSON(), null as unknown as Serialized<AwaitedResult<ReturnType<T>>>];
		}
	};
}
```

Cambios respecto al pre-fix:
1. **Nuevo import:** `import { unstable_rethrow } from "next/navigation";` al inicio (orden de imports per CONVENTIONS.md: third-party `next/*` antes de relative `./exception`).
2. **`SafeFn` type:** `(...args: any) => any` → `(...args: unknown[]) => unknown` (D-21).
3. **`Awaited` rename → `AwaitedResult`:** TypeScript tiene un built-in `Awaited<T>` desde TS 4.5; el alias local lo shadowea y confunde. Renombrar a `AwaitedResult` evita la colisión sin perder el alias local (decisión planner per PATTERNS.md "Note: TypeScript's lib already exports a built-in `Awaited<T>`. ... Both options are clean; the existing code prefers explicit local types"). Aplicar en TODAS las menciones (3 ocurrencias).
4. **Borrar `function isNextNavigationError`:** reemplazado por `unstable_rethrow` directo en el catch.
5. **Catch block:** el `if (isNextNavigationError(error)) throw error;` se reemplaza por `unstable_rethrow(error);` (una línea, sin `if`). `unstable_rethrow` es void en el happy path, throw en el path de signal — el `Exception.from(error)` post-rethrow solo corre si NO era un signal.
6. **Wrapper outer shape preserved:** `export function safe<T extends SafeFn<T>>(fn: T)` IDÉNTICO. La firma pública NO cambia.
7. **JSDoc en español expandido** explicando el override de D-09 (PATTERNS.md "Spanish JSDoc for primitive intent" + D-10 "Documentar inline el riesgo").
8. **Cero `as any` en el archivo final.** El `as object` en `serialize(result as object)` y el `null as unknown as Serialized<...>` se preservan (PATTERNS.md "Double-cast cleanup ... preferred direction is keeping `serialize` untouched in Phase 1") — esos NO son `as any`, son casts tipados aceptables hasta que `serialize` se tightenee en Phase 2.
9. Tabs (width 4), printWidth 180, semicolons.

DO NOT importar de `next/dist/client/components/...` — paths internos. La API pública es `next/navigation`.

DO NOT modificar `serialize.ts` — out of scope per CONTEXT.md "Out of scope: Phase 1 solo toca `safe.ts`" + CONCERNS.md "Tightening adicional de `serialize.ts` types — Concern Low ... diferido".

DO NOT cambiar el shape de `SafeResult<T>` — call sites dependen de él.

DO NOT borrar el JSDoc del wrapper — el `@example` block es la única doc del primitive y la usan otros agentes.

Verificación inline: después de editar, leer el archivo completo y confirmar:
- Línea 1: `import { unstable_rethrow } from "next/navigation";`
- `grep -c "as any" src/services/safe.ts` returns `0`.
- `grep -c "isNextNavigationError" src/services/safe.ts` returns `0` (helper eliminado).
- `grep -c "unstable_rethrow" src/services/safe.ts` returns `2` (1 import + 1 call).
- `grep -c "NEXT_NOT_FOUND" src/services/safe.ts` returns `0` (digest deprecado eliminado).
- `grep -c "AwaitedResult" src/services/safe.ts` returns `3`.
  </action>
  <verify>
    <automated>! grep -q "as any" src/services/safe.ts && ! grep -q "NEXT_NOT_FOUND" src/services/safe.ts && grep -c 'unstable_rethrow' src/services/safe.ts | xargs -I {} test {} -eq 2 && grep -c '^import { unstable_rethrow } from "next/navigation";' src/services/safe.ts | xargs -I {} test {} -eq 1 && ! grep -q "isNextNavigationError" src/services/safe.ts && grep -c '(\.\.\.args: unknown\[\]) => unknown' src/services/safe.ts | xargs -I {} test {} -eq 1 && npx tsc --noEmit && bun lint</automated>
  </verify>
  <acceptance_criteria>
    - `grep -c "as any" src/services/safe.ts` returns `0` (cero casts a any)
    - `grep -c "NEXT_NOT_FOUND" src/services/safe.ts` returns `0` (digest deprecado eliminado)
    - `grep -c "isNextNavigationError" src/services/safe.ts` returns `0` (helper interno eliminado)
    - `grep -c '^import { unstable_rethrow } from "next/navigation";' src/services/safe.ts` returns `1`
    - `grep -c "unstable_rethrow(error)" src/services/safe.ts` returns `1`
    - `grep -c '(\.\.\.args: unknown\[\]) => unknown' src/services/safe.ts` returns `1` (D-21 cleanup)
    - `grep -c "AwaitedResult" src/services/safe.ts` returns `3` (alias renombrado, 3 usos)
    - `grep -c '^export function safe<T extends SafeFn<T>>(fn: T)' src/services/safe.ts` returns `1` (firma pública preservada)
    - `grep -c '^export type SafeResult<T>' src/services/safe.ts` returns `1` (tipo público preservado)
    - `npx tsc --noEmit` exits `0`
    - `bun lint` exits `0`
    - `bun build` exits `0`
    - `git diff --stat src/modules/` returns empty (consumers NO modificados)
    - `git diff --stat src/services/serialize.ts src/services/exception.ts src/services/validate.ts` returns empty (otros services NO tocados — exception.ts es Plan 02, no este plan)
  </acceptance_criteria>
  <done>`safe.ts` usa `unstable_rethrow`, cubre tanto `NEXT_REDIRECT` como `NEXT_HTTP_ERROR_FALLBACK` (vía la API pública), no tiene `as any`, y los call sites en `src/modules/session/server/*` siguen typechequeando sin modificación.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| Server action body → safe() catch → client | Errores que NO sean signals de Next deben serializarse a `ExceptionPrimitive`. Errores que SÍ son signals (`redirect`, `notFound`, `forbidden`, `unauthorized`, dynamic bailouts) deben re-thrown sin tocar para que Next los maneje. Pre-fix, los 3 últimos signals (HTTP fallback) se tragaban silenciosamente porque el digest prefix estaba desactualizado. |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-01-04-01 | Information Disclosure | `safe()` swallowing `notFound()` / `forbidden()` / `unauthorized()` | mitigate | Pre-fix: una server action que llamaba `notFound()` quedaba atrapada en el catch, devolvía `[exception, null]` con un `Exception` genérico (`INTERNAL_SERVER_ERROR`). El cliente nunca veía la 404 page → potencialmente exponía información indirectamente (un 500 genérico vs un 404 tipado puede leak presence/absence vs failure semantics). Post-fix: `unstable_rethrow` propaga el signal correcto, Next renderiza 404/403/401 page. ASVS L1 V8.1 (Logging Fundamentals) cumplido — los signals de auth-fallback se preservan para que su logging Next-level funcione. |
| T-01-04-02 | Denial of Service | `unstable_rethrow` API future break | accept | El `unstable_` prefix señala que la API puede cambiar. PATTERNS.md y JSDoc inline documentan el fallback: vendorear un check tipado contra `NEXT_REDIRECT` y `NEXT_HTTP_ERROR_FALLBACK` digest prefixes. La detección es estable mientras `unstable_rethrow` exista — Next 16.2.6 lo exporta. Si rompe en 16.x.y futuro, swap es 1 archivo, 5 líneas. |
| T-01-04-03 | Tampering | digest prefix injection (attacker provides Error con digest = "NEXT_REDIRECT;...") | mitigate | `unstable_rethrow` valida el shape interno (Error instance + digest type pattern), no solo la string prefix. Más robusto que el check pre-fix que solo hacía `digest.startsWith(...)`. ASVS L1 V5.1 (Input Validation) — el shape check del digest es validation server-side. |
| T-01-04-04 | Repudiation | `Exception.from` chain | accept | Las exceptions caen al `logger.error` del catch en el call site del module — Phase 5 (ADPT-07) agregará correlation-id. Phase 1 keeps as-is. |

**Net security impact:** POSITIVO. Cierra un bug Critical (digest swallow) que afectaba la integridad del flujo HTTP-fallback en Next 16. Reduce superficie de `as any` (CONCERNS.md "safe.ts any types — Low"). Sin nuevos imports de paths internos.
</threat_model>

<verification>
End-to-end verification of Plan 04:

1. **Detección correcta de redirects/notFound:**
   - `grep -c "unstable_rethrow" src/services/safe.ts` returns `2` (1 import + 1 call).
   - `grep -c "NEXT_NOT_FOUND" src/services/safe.ts` returns `0` (digest deprecado eliminado).

2. **Cleanup de any:**
   - `grep -c "as any" src/services/safe.ts` returns `0`.
   - `grep -c '(\.\.\.args: unknown\[\]) => unknown' src/services/safe.ts` returns `1`.

3. **API pública preservada:**
   - `grep -c '^export function safe' src/services/safe.ts` returns `1`.
   - `grep -c '^export type SafeResult' src/services/safe.ts` returns `1`.
   - `git diff --stat src/modules/session/server/` returns empty (sin cambios en consumers).

4. **Build/lint health:**
   - `npx tsc --noEmit` exits `0`.
   - `bun lint` exits `0`.
   - `bun build` exits `0`.

5. **Behavioral test (cubierto por Plan 08 smoke check, no Phase 1 self-test):**
   - Una `safe(async () => redirect("/x"))()` debe throw `RedirectError` con digest `NEXT_REDIRECT;...`. (Validable manualmente o vía Phase 10 Vitest test.)
   - Una `safe(async () => notFound())()` debe throw `HTTPAccessFallbackError` con digest `NEXT_HTTP_ERROR_FALLBACK;404;...`. (Idem.)
</verification>

<success_criteria>
- [ ] `src/services/safe.ts` importa `unstable_rethrow` desde `next/navigation`.
- [ ] El catch block llama `unstable_rethrow(error)` en lugar del check vendoreado.
- [ ] Cero ocurrencias de `as any` en el archivo.
- [ ] `SafeFn<T>` usa `unknown[]`/`unknown` en lugar de `any`/`any`.
- [ ] El digest deprecado `NEXT_NOT_FOUND` no aparece en el archivo.
- [ ] La firma pública `safe<T extends SafeFn<T>>(fn: T)` y el tipo `SafeResult<T>` están preservados.
- [ ] `npx tsc --noEmit`, `bun lint`, `bun build` pasan.
- [ ] `git diff --stat` muestra que SOLO `src/services/safe.ts` cambió en este plan.
- [ ] Los call sites en `src/modules/session/server/*` siguen typechequeando sin modificación.
</success_criteria>

<output>
After completion, create `.planning/phases/01-foundations-hardening/01-04-SUMMARY.md`.
</output>
