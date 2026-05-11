---
phase: 01-foundations-hardening
plan: 05
type: execute
wave: 3
depends_on: [02]
files_modified:
  - src/proxy.ts
  - AGENTS.md
autonomous: true
requirements: [FOUND-04]
must_haves:
  truths:
    - "`src/proxy.ts` existe como named export `proxy(_request)` que devuelve `NextResponse.next()` (pass-through)."
    - "`src/proxy.ts` NO exporta `runtime` (Next 16 throws si Proxy declara runtime)."
    - "AGENTS.md documenta que `proxy.ts` es Node.js runtime por default y que `runtime` NO debe exportarse."
    - "`bun build` no emite warnings sobre `middleware.ts` deprecado ni sobre runtime config inválido en proxy."
    - "Phase 3 (i18n) y Phase 5 (correlation-id) pueden poner lógica en este archivo sin restructurar nada."
  artifacts:
    - path: "src/proxy.ts"
      provides: "Next 16 proxy file convention placeholder (Node.js runtime, pass-through)"
      contains: "export function proxy"
      min_lines: 15
---

<objective>
Crear `src/proxy.ts` (Next 16 file convention que reemplaza `middleware.ts`) como placeholder Node.js no-op, listo para que Phase 3 (i18n locale negotiation) y Phase 5 (correlation-id wrapper via `AsyncLocalStorage`) le agreguen lógica activa.

**Critical correction to D-13:** CONTEXT.md D-13 dice "contenido mínimo: `export const runtime = "nodejs";` + JSDoc". Esto está MAL en Next 16. Per `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md:217-219` (verbatim): _"Proxy defaults to using the Node.js runtime. The `runtime` config option is not available in Proxy files. Setting the `runtime` config option in Proxy will throw an error."_ Override D-13 con Shape A de PATTERNS.md (named export `proxy(_request)`, sin `runtime`).

Purpose: Cumplir FOUND-04. Establecer la convención Next 16 desde día uno (PITFALLS.md Pitfall 6 Critical). El archivo es no-op en Phase 1 — su único valor es existir con la firma correcta para que Next 16 lo reconozca y para que las phases siguientes lo encuentren.

Output: `src/proxy.ts` minimal pass-through + nota en AGENTS.md sobre la convención Next 16.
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
@.planning/research/PITFALLS.md

<interfaces>
**Verified facts (Next 16.2.6 docs shipped in node_modules):**

`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md:219`:
> "Proxy defaults to using the Node.js runtime. The `runtime` config option is not available in Proxy files. Setting the `runtime` config option in Proxy will throw an error."

**Decision for D-13 override:** use Shape A (named export, no `runtime`).

**Reasons:**
1. Setting `runtime` throws (verified above).
2. Named export aligns with CONVENTIONS.md "Named exports only" (default exports reserved for `src/app/page.tsx` / `src/app/layout.tsx`; `proxy.ts` is a Next file convention but not under `src/app/`).
3. Next 16 docs use the named-export form as the primary example.

**No analog file exists in repo.** `src/proxy.ts` is created from scratch using the Next 16 docs as canonical reference.

**Function called once per request.** Pass-through means returning `NextResponse.next()` so Next 16 continues normal request handling.
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Create src/proxy.ts as Node.js no-op pass-through (named proxy export)</name>
  <files>src/proxy.ts</files>
  <read_first>
    - .planning/phases/01-foundations-hardening/01-PATTERNS.md (section "src/proxy.ts" — Shape A is the chosen layout)
    - .planning/phases/01-foundations-hardening/01-CONTEXT.md (D-13 — note the override)
    - .planning/research/PITFALLS.md Pitfall 6 (middleware → proxy rename rationale)
    - node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md (lines 215-225 — runtime restriction)
  </read_first>
  <action>
Per FOUND-04 / D-13 (CORRECTED) / PITFALLS.md Pitfall 6 / PATTERNS.md "Critical correction to D-13".

Crear `src/proxy.ts` con exactamente este contenido (15 líneas, JSDoc en español + función no-op):

Estructura del archivo:
1. Línea 1: `import type { NextRequest } from "next/server";`
2. Línea 2: `import { NextResponse } from "next/server";`
3. Línea 3: (vacía)
4. Líneas 4-N: JSDoc block en español que cubre:
   - Rol del archivo (proxy de Next 16, rename de middleware.ts).
   - Que hoy es pass-through y qué fases agregan lógica (Phase 3 i18n locale negotiation, Phase 5 observability correlation-id).
   - Que el runtime es Node.js por default en Next 16 y que NO se debe exportar `runtime` (Next 16 lanza error).
   - Referencia inline al doc: `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md:215-225`.
   - Que NO hay matcher config en Phase 1 (corre para todas las requests).
   - Warning explícito de NO importar `@node-rs/argon2` ni librerías nativas pesadas (PITFALLS.md Pitfall 2 — argon2 NUNCA va en proxy).
5. Función exportada: `export function proxy(_request: NextRequest) { return NextResponse.next(); }` (con tabs de width 4).

Reglas obligatorias:
1. **Path:** `src/proxy.ts` (NO en root). El `tsconfig.json` ya incluye `src/`, y Next 16 detecta `proxy.ts` ahí.
2. **Named export `proxy`** (NO default export, NO función llamada `middleware`). Per CONVENTIONS.md "Named exports only" + Next 16 docs.
3. **NO `export const runtime = "nodejs"` ni `export const runtime = ...` de ningún tipo.** Next 16 throws.
4. **NO `export const config = { matcher: ... }`** en Phase 1 — sin matcher, corre para todo. Phase 3/5 lo agregarán si lo necesitan.
5. **JSDoc en español** (PATTERNS.md "Spanish JSDoc for primitive intent").
6. **Imports:** `import type { NextRequest }` (type-only — no runtime cost) + `import { NextResponse }` (runtime — necesario para `NextResponse.next()`).
7. **Underscore prefix `_request`** porque el parámetro no se usa todavía (linter convention para "intentionally unused").
8. **Tabs (width 4), printWidth 180, semicolons.**
9. **15 líneas mínimo** (must_haves.artifacts) — el JSDoc cuenta para llegar.

DO NOT crear `middleware.ts` (deprecado). DO NOT crear ambos archivos (Next 16 priority no documentado).

DO NOT agregar `import { jose }` ni `crypto` ni nada que NO sea Next 16 base — el archivo es PURO pass-through en Phase 1.

DO NOT exportar tipos auxiliares — el contrato es la signature de la función `proxy(_request)`.
  </action>
  <verify>
    <automated>test -f src/proxy.ts &amp;&amp; grep -c '^export function proxy(_request: NextRequest)' src/proxy.ts | xargs -I {} test {} -eq 1 &amp;&amp; ! grep -q 'export const runtime' src/proxy.ts &amp;&amp; ! grep -q 'export default' src/proxy.ts &amp;&amp; grep -c 'NextResponse.next()' src/proxy.ts | xargs -I {} test {} -eq 1 &amp;&amp; npx tsc --noEmit &amp;&amp; bun build</automated>
  </verify>
  <acceptance_criteria>
    - `test -f src/proxy.ts` exits `0` (file created)
    - `! test -f middleware.ts` AND `! test -f src/middleware.ts` (deprecated file NOT created)
    - `grep -c '^export function proxy(_request: NextRequest)' src/proxy.ts` returns `1` (named export, NOT default)
    - `grep -c '^export default' src/proxy.ts` returns `0` (default exports prohibited per CONVENTIONS.md)
    - `grep -c 'export const runtime' src/proxy.ts` returns `0` (Next 16 throws if proxy declares runtime)
    - `grep -c 'export const config' src/proxy.ts` returns `0` (no matcher in Phase 1)
    - `grep -c 'NextResponse.next()' src/proxy.ts` returns `1` (pass-through call present)
    - `grep -c '^import type { NextRequest } from "next/server";' src/proxy.ts` returns `1`
    - `grep -c '^import { NextResponse } from "next/server";' src/proxy.ts` returns `1`
    - `grep -c '@node-rs/argon2\|argon2\|bcrypt' src/proxy.ts` returns `0` (no native crypto imports)
    - `wc -l < src/proxy.ts` returns `>= 15` (JSDoc + imports + function)
    - `npx tsc --noEmit` exits `0`
    - `bun lint` exits `0`
    - `bun build` exits `0` and stderr does NOT contain `middleware.ts is deprecated` ni `runtime config option is not available`
  </acceptance_criteria>
  <done>`src/proxy.ts` existe con named export `proxy` no-op, sin `runtime` config, con JSDoc en español documentando la decisión, y `bun build` pasa sin warnings de proxy/middleware.</done>
</task>

<task type="auto">
  <name>Task 2: Document the proxy.ts convention in AGENTS.md</name>
  <files>AGENTS.md</files>
  <read_first>
    - AGENTS.md (current — no menciona `proxy.ts` ni `middleware.ts`)
    - .planning/research/PITFALLS.md Pitfall 6 (rationale del rename)
    - src/proxy.ts (recién creado en Task 1 — referenciar su path)
  </read_first>
  <action>
Per D-13 (corregido) / PITFALLS.md Pitfall 6 — "Document in AGENTS.md that anything that previously read 'use middleware to do X' now reads 'use proxy.ts (Node runtime)'."

En `AGENTS.md`, en la sección "Estructura del proyecto" (después del bloque que describe `src/types/`), agregar un bloque nuevo dedicado a `src/proxy.ts` (NO modificar las secciones existentes — solo agregar):

```markdown
### `src/proxy.ts` (Next 16 — antes `middleware.ts`)

Archivo de proxy de Next 16. Reemplaza al `middleware.ts` deprecado de Next ≤15.

- **Export name:** `proxy` (named export). No usar `middleware` ni `default`.
- **Runtime:** Node.js por default. **NO exportar `runtime`** — Next 16 lanza error si lo hacés
  (verificable en `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md:215-225`).
- **No importar nativos pesados:** `@node-rs/argon2`, `bcrypt`, `sharp` y similares NUNCA acá.
  El proxy corre en cada request — pagás latencia. Cookie/JWT signature verification (jose) sí está OK
  cuando la lógica lo requiera. Auth real (verify password) vive en server actions.
- **Hoy:** pass-through (`return NextResponse.next();`). Phase 3 (i18n) y Phase 5 (correlation-id)
  agregan lógica activa cuando aterricen.
```

Reglas:
1. **Insertar después de la sección `src/types/`** (esa subsección termina antes de "Path alias: `@/*` → `./src/*`."). Mantener el flow del documento.
2. **NO eliminar ni reescribir** otras secciones de AGENTS.md (Plan 02 ya las edita en su scope; este plan solo agrega el bloque nuevo de proxy).
3. **Idioma: español** — el documento es bilingüe pero las secciones técnicas están todas en español.
4. **NO duplicar info** que vaya a quedar en `src/proxy.ts` JSDoc — solo el contrato + warnings.
5. **Mencionar PITFALLS.md Pitfall 6** está OK pero NO obligatorio (el contenido es self-contained).

NO actualizar `CLAUDE.md` en este task — es regenerado por `generate-claude-profile` cuando hay drift; AGENTS.md es la fuente.
  </action>
  <verify>
    <automated>grep -c 'src/proxy.ts' AGENTS.md | xargs -I {} test {} -ge 1 &amp;&amp; grep -c 'NO exportar `runtime`' AGENTS.md | xargs -I {} test {} -eq 1 &amp;&amp; grep -c 'middleware.ts' AGENTS.md | xargs -I {} test {} -ge 1</automated>
  </verify>
  <acceptance_criteria>
    - `grep -c 'src/proxy.ts' AGENTS.md` returns `>= 1` (path mencionado)
    - `grep -c 'NO exportar `runtime`' AGENTS.md` returns `1` (warning explícito)
    - `grep -c 'middleware.ts' AGENTS.md` returns `>= 1` (relación con el archivo deprecado mencionada)
    - `grep -c '@node-rs/argon2' AGENTS.md` returns `>= 1` (warning de nativos pesados)
    - `wc -l < AGENTS.md` returns un valor ≥ que el conteo pre-task (solo se agregaron líneas, no se borraron)
  </acceptance_criteria>
  <done>AGENTS.md tiene una nueva subsección `src/proxy.ts` en "Estructura del proyecto" que documenta el contrato (named export `proxy`, sin `runtime`), las restricciones de imports nativos, y el plan futuro para Phase 3/5.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| Network → app entry (proxy.ts) | El proxy corre en cada HTTP request entrante. En Phase 1 es pass-through, sin lógica de auth/i18n. Phase 3/5/8 agregarán lógica que sí cruza este boundary. |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-01-05-01 | Denial of Service | proxy.ts pass-through latency | accept | Pass-through es ~0ms cost. Phase 5 agregará correlation-id (~50µs `AsyncLocalStorage`). Phase 8 agregará cookie verify (~1ms con `jose.jwtVerify`). Mientras tanto, proxy en Phase 1 no agrega latencia. |
| T-01-05-02 | Elevation of Privilege | proxy.ts NO autentica | accept | Phase 1: el proxy NO es un auth gate. Auth real vive en `authorization()` server query (Phase 8). Documentado en AGENTS.md updated en Task 2. |
| T-01-05-03 | Tampering | export const runtime declarado por error | mitigate | Acceptance criteria block: `grep -c 'export const runtime' src/proxy.ts` returns `0`. Pre-emptive prevention de un error que Next 16 throws en build (cierra el bug antes de que ocurra). |
| T-01-05-04 | Information Disclosure | argon2 / native crypto leaked al proxy bundle | mitigate | Acceptance criteria: `grep -c '@node-rs/argon2\|argon2\|bcrypt' src/proxy.ts` returns `0`. AGENTS.md update prohibe explícitamente la práctica. ASVS L1 V14.1 (Build & Deploy) — restricción de imports en archivos request-time-critical. |
| T-01-05-05 | Spoofing | NextRequest cookies validation | n/a | Phase 1 no lee cookies — pass-through. Phase 8 implementará validation. |

**Net security impact:** Cero superficie nueva de runtime. Pre-emptive prevention de dos errores comunes (declarar `runtime`, importar argon2). Establece la convención Next 16 antes de que cualquier código ataque incorrectamente la primitive.
</threat_model>

<verification>
End-to-end verification of Plan 05:

1. **proxy.ts existe con shape correcto:**
   - `test -f src/proxy.ts` exits `0`.
   - `grep -c '^export function proxy(_request: NextRequest)' src/proxy.ts` returns `1`.
   - `grep -c 'export const runtime' src/proxy.ts` returns `0`.
   - `grep -c 'NextResponse.next()' src/proxy.ts` returns `1`.

2. **No hay middleware.ts deprecado:**
   - `! test -f middleware.ts && ! test -f src/middleware.ts`.

3. **Build/lint health:**
   - `npx tsc --noEmit` exits `0`.
   - `bun lint` exits `0`.
   - `bun build` exits `0` y stderr no contiene `middleware.ts is deprecated` ni `runtime config option`.

4. **AGENTS.md documenta la convención:**
   - `grep -c 'src/proxy.ts' AGENTS.md` returns `>= 1`.
   - `grep -c 'NO exportar `runtime`' AGENTS.md` returns `1`.

5. **Phase 3/5 readiness:**
   - El archivo existe en el path esperado por el `proxy.ts` file convention de Next 16.
   - La firma del named export `proxy(_request)` permite que Phase 3 expanda a `proxy(request)` y use el `request.cookies` API.
</verification>

<success_criteria>
- [ ] `src/proxy.ts` existe (15+ líneas) con named export `proxy(_request: NextRequest)` que devuelve `NextResponse.next()`.
- [ ] Cero `export const runtime` / `export default` / `import @node-rs/argon2` en el archivo.
- [ ] AGENTS.md tiene una nueva subsección documentando la convención.
- [ ] `npx tsc --noEmit`, `bun lint`, `bun build` exit 0.
- [ ] `bun build` stderr no contiene warnings sobre middleware deprecado o runtime config inválido.
- [ ] Override de D-13 documentado en JSDoc del archivo + en SUMMARY del plan.
</success_criteria>

<output>
After completion, create `.planning/phases/01-foundations-hardening/01-05-SUMMARY.md`. Documentar el override de D-13 en el SUMMARY (CONTEXT.md decía `runtime = "nodejs"`, plan corrige a no-runtime per Next 16 docs).
</output>
