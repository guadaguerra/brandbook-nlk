---
phase: 01-foundations-hardening
plan: 06
type: execute
wave: 5
depends_on: [02, 04, 05, 07]
files_modified:
  - package.json
  - bun.lock
  - src/**
autonomous: true
requirements: [FOUND-05]
must_haves:
  truths:
    - "Los dos codemods Next 16 oficiales corrieron contra el repo: `next-async-request-api` y `upgrade`."
    - "Cada codemod produjo un commit dedicado revisable (separados por D-15)."
    - "`bun build` termina sin warnings de deprecación de Next 16 sobre APIs async (`cookies()`, `headers()`, `params`, `searchParams`)."
    - "`grep -rn 'cookies()\\|headers()\\|searchParams\\.\\|params\\.' src/` no encuentra accesos no-await sin justificación (sweep manual D-16)."
    - "El archivo `src/proxy.ts` creado en Plan 05 sobrevive al codemod `upgrade` (sin que lo renombre/borre)."
  artifacts:
    - path: "package.json"
      provides: "Manifest actualizado por codemod upgrade (si Next bumped patch versions)"
      contains: "\"next\":"
---

<objective>
Correr los dos codemods oficiales de Next 16 (`next-async-request-api` y `upgrade`) sobre el repo y verificar que no quedan accesos sync a `cookies()`/`headers()`/`params`/`searchParams`. Hacer un sweep manual post-codemod por las cosas que el codemod no detectó (D-16). Cada codemod va en commit separado para revisión atómica (D-15).

Purpose: Cumplir FOUND-05. Next 16 removió el shim sync-compat para request-time APIs. PITFALLS.md Pitfall 7 (Critical): cualquier `const c = cookies()` (sync) ahora devuelve `Promise<...>` y `.get(...)` falla silenciosamente a `undefined`. El estado actual del codebase NO tiene call sites de estos APIs (verificado por grep — `grep -rn "cookies()|headers()|searchParams\.|params\." src/` returns empty), pero los codemods deben correr igualmente para:
1. Aplicar otros transforms que `upgrade` haga (ej. `LayoutProps<"/"\>` ajustes, otras cosas Next 16).
2. Establecer una baseline ejecutable para que phases siguientes no caigan en patterns deprecados.
3. Setear el repo para que cualquier nuevo código que use estos APIs ya quede en la forma async.

Output: 2 commits dedicados (uno por codemod) + sweep manual + `bun build` clean.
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
@.planning/research/SUMMARY.md

<interfaces>
**Codemod inventory (per CONTEXT.md D-15 / SUMMARY.md "Phase-1 codemods"):**

```bash
# Codemod 1 — fixes async request APIs (cookies/headers/params/searchParams)
npx @next/codemod@latest next-async-request-api .

# Codemod 2 — generic upgrade transforms (middleware->proxy aliases, type renames, etc.)
npx @next/codemod@latest upgrade .
```

**Pre-codemod state (verified by grep on 2026-05-10):**
- `grep -rn "cookies()|headers()|searchParams\.|params\." src/ --include="*.ts" --include="*.tsx"` returns **zero** matches. The codebase has not yet used any of these APIs (session module's `authorization()` and `getSession()` are stubs).
- This means Codemod 1 (`next-async-request-api`) will likely make zero edits — but we run it to confirm the assumption holds and to establish the baseline.
- Codemod 2 (`upgrade`) may rewrite `package.json` (Next patch version bumps) and/or update `tsconfig.json` for typed-routes shape changes.

**Post-codemod sweep (D-16):**
After codemods, manual grep:
```bash
grep -rn 'cookies()\|headers()\|searchParams\.\|params\.' src/ --include="*.ts" --include="*.tsx" | grep -v 'await'
```
Any hit that is NOT immediately preceded by `await` is a regression — fix manually.

**`src/proxy.ts` survival check:**
Plan 05 creates `src/proxy.ts`. Codemod 2's `upgrade` may attempt to migrate `middleware.ts → proxy.ts`. Since we already created `proxy.ts`, the codemod should be a no-op for that path — verify it does NOT delete or rename the file we wrote.

**bun.lock:** if Codemod 2 bumps Next patch version (e.g. 16.2.6 → 16.2.7), `bun install` will be needed and `bun.lock` will change. Commit it.
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Run next-async-request-api codemod (commit 1)</name>
  <files>(potentially src/**, depends on what the codemod finds)</files>
  <read_first>
    - .planning/research/PITFALLS.md Pitfall 7 (rationale)
    - .planning/phases/01-foundations-hardening/01-CONTEXT.md (D-15 — separate commits per codemod)
    - src/app/layout.tsx (the only file that might touch typed routes via LayoutProps)
  </read_first>
  <action>
Per FOUND-05 / D-15 (separate commit per codemod) / PITFALLS.md Pitfall 7.

1. **Verificar que el working tree está limpio** antes del codemod (otros plans de Wave 2/3 ya commitearon):
   ```bash
   git status --porcelain
   ```
   Si hay cambios sin commitear, parar y resolver primero — el commit del codemod debe ser ATÓMICO.

2. **Correr el codemod:**
   ```bash
   npx @next/codemod@latest next-async-request-api .
   ```
   El codemod escribe directamente a los archivos que detecta. NO usa `--dry`, NO requiere prompt.

3. **Inspeccionar los cambios:**
   ```bash
   git status --porcelain
   git diff --stat
   ```
   Esperado dado el estado pre-codemod (zero call sites de los APIs): probablemente CERO archivos modificados. Si modifica algo, leer el diff y verificar que el cambio es correcto (típicamente: `cookies()` → `await cookies()`, `params` → `await params`, etc.).

4. **Si el codemod NO modifica nada** (caso esperado), igual hacer un commit "vacío" para dejar trail de que se corrió:
   ```bash
   git commit --allow-empty -m "chore(01): run next-async-request-api codemod (no changes)"
   ```

5. **Si el codemod SÍ modifica archivos**, agregar y commitear:
   ```bash
   git add -A
   git commit -m "chore(01): run next-async-request-api codemod"
   ```
   El mensaje del commit es FIJO (audit-by-inspection — codemod commits son reconocibles por mensaje).

6. **Verificar build+lint post-codemod:**
   ```bash
   bun lint
   npx tsc --noEmit
   bun build
   ```
   Todos deben exit 0. Si alguno falla, leer el output, fixear manualmente con un commit follow-up `fix(01): ...`, y NO mezclar con el commit del codemod.

DO NOT pasar `--force` ni overrides — el codemod default es idempotente y safe.

DO NOT correr `next-async-request-api` con un path distinto de `.` (root del repo). Per docs el target debe ser el directorio del proyecto.

DO NOT correr `upgrade` en este task — eso es Task 2 (separate commit per D-15).
  </action>
  <verify>
    <automated>git log --oneline -5 | grep -c 'next-async-request-api codemod' | xargs -I {} test {} -ge 1 &amp;&amp; bun lint &amp;&amp; npx tsc --noEmit &amp;&amp; bun build</automated>
  </verify>
  <acceptance_criteria>
    - `git log --oneline -5 | grep -c 'next-async-request-api codemod'` returns `>= 1` (el commit existe)
    - `bun lint` exits `0`
    - `npx tsc --noEmit` exits `0`
    - `bun build` exits `0`
    - `bun build` stderr no contiene `Sync access to cookies` ni `Sync access to headers` ni `Sync access to params` ni `Sync access to searchParams`
    - `git status --porcelain` returns empty (working tree limpio post-commit)
  </acceptance_criteria>
  <done>El codemod corrió, su efecto (cero o más cambios) está en un commit dedicado con mensaje `chore(01): run next-async-request-api codemod[ (no changes)]`, y la build/lint/tsc siguen verdes.</done>
</task>

<task type="auto">
  <name>Task 2: Run upgrade codemod (commit 2) + verify proxy.ts survived</name>
  <files>(potentially package.json, bun.lock, tsconfig.json, src/**)</files>
  <read_first>
    - src/proxy.ts (creado en Plan 05 — debe sobrevivir al codemod sin que lo renombre)
    - package.json (puede ser modificado por el upgrade)
    - .planning/phases/01-foundations-hardening/01-CONTEXT.md (D-15)
  </read_first>
  <action>
Per FOUND-05 / D-15.

1. **Verificar working tree limpio post-Task-1:**
   ```bash
   git status --porcelain
   ```

2. **Correr el codemod upgrade:**
   ```bash
   npx @next/codemod@latest upgrade .
   ```
   Este codemod es más agresivo que el async-request-api: puede bumpear versiones en `package.json`, modificar `tsconfig.json`, mover `middleware.ts` → `proxy.ts` si existe, etc.

3. **Si el codemod prompt-ea por opciones** (ej. "Update Next.js version?"), seleccionar:
   - Update Next.js: **NO** (la versión está pinneada en `16.2.6` por decisión del dueño — PROJECT.md "versiones congeladas en este v1").
   - Update React: **NO** (igual, pinneado).
   - Otros transforms: **YES** (queremos los transforms de código que ofrezca).
   Si el codemod no es interactivo en esta versión, skip al paso 4.

4. **CRITICAL — verificar que `src/proxy.ts` (creado en Plan 05) sobrevive intacto:**
   ```bash
   test -f src/proxy.ts || (echo "FAIL: codemod borró proxy.ts" &amp;&amp; exit 1)
   grep -q '^export function proxy' src/proxy.ts || (echo "FAIL: codemod alteró el export" &amp;&amp; exit 1)
   ```
   Si el codemod borró/renombró/modificó `src/proxy.ts`, restaurar con `git checkout src/proxy.ts` ANTES de commitear. El proxy de Plan 05 es la versión canónica de Phase 1.

5. **Verificar que NO se creó un `middleware.ts`** (el codemod podría haberlo agregado erróneamente):
   ```bash
   ! test -f middleware.ts &amp;&amp; ! test -f src/middleware.ts || (echo "FAIL: codemod creó middleware.ts" &amp;&amp; exit 1)
   ```
   Si existe, borrarlo: `rm middleware.ts src/middleware.ts 2>/dev/null`.

6. **Si `package.json` cambió** (versión bump no deseado), revertir solo esa línea:
   ```bash
   git diff package.json
   # Si bumpeó next/react/react-dom: git checkout package.json
   # Si agregó nuevas devDependencies útiles (ej. eslint plugins de Next 16), keep them.
   ```

7. **Inspeccionar diff completo y commitear:**
   ```bash
   git status --porcelain
   git diff --stat
   git add -A
   git commit -m "chore(01): run @next/codemod upgrade"
   # Si no hay cambios:
   # git commit --allow-empty -m "chore(01): run @next/codemod upgrade (no changes)"
   ```

8. **Verificar build+lint:**
   ```bash
   bun install --frozen-lockfile  # solo si bun.lock cambió
   bun lint
   npx tsc --noEmit
   bun build
   ```

9. **Sweep manual post-codemod (D-16):**
   ```bash
   grep -rn 'cookies()\|headers()\|searchParams\.\|params\.' src/ --include="*.ts" --include="*.tsx" | grep -v 'await' | grep -v '^\s*\*\|^\s*//'
   ```
   Esperado: cero hits (no existen call sites todavía). Si aparece alguno y NO está precedido por `await`, fixearlo a mano y commitear como `fix(01): await Next 16 async request API`.

DO NOT bumpear Next patch version sin aprobación explícita del dueño — `next: "16.2.6"` está pinneado en CLAUDE.md "Versiones congeladas en este v1".

DO NOT correr `upgrade` con `--force` flags.

DO NOT skipear el chequeo de `src/proxy.ts` survival — es la razón principal por la que este plan está en Wave 4 (después de Plan 05 que crea el archivo).
  </action>
  <verify>
    <automated>git log --oneline -5 | grep -c 'codemod upgrade' | xargs -I {} test {} -ge 1 &amp;&amp; test -f src/proxy.ts &amp;&amp; grep -q '^export function proxy' src/proxy.ts &amp;&amp; ! test -f middleware.ts &amp;&amp; ! test -f src/middleware.ts &amp;&amp; bun lint &amp;&amp; npx tsc --noEmit &amp;&amp; bun build</automated>
  </verify>
  <acceptance_criteria>
    - `git log --oneline -5 | grep -c 'codemod upgrade'` returns `>= 1`
    - `test -f src/proxy.ts` exits `0` (proxy survived)
    - `grep -c '^export function proxy(_request: NextRequest)' src/proxy.ts` returns `1` (firma intacta)
    - `! test -f middleware.ts && ! test -f src/middleware.ts` (no rebrote del archivo deprecado)
    - `grep '"next":' package.json` muestra `"16.2.6"` (versión NO bumpeada)
    - `grep '"react":' package.json` muestra `"19.2.4"` (versión NO bumpeada)
    - `bun lint` exits `0`
    - `npx tsc --noEmit` exits `0`
    - `bun build` exits `0`
    - `bun build` stderr no contiene `Sync access to` ni `middleware.ts is deprecated` ni `runtime config option`
    - Sweep manual: `grep -rn 'cookies()\|headers()\|searchParams\.\|params\.' src/ --include="*.ts" --include="*.tsx" | grep -v 'await' | grep -v '^\s*\*\|^\s*//'` returns 0 lines (excluyendo comentarios)
    - `git status --porcelain` returns empty (working tree limpio)
  </acceptance_criteria>
  <done>El codemod upgrade corrió, su efecto está en un commit dedicado, `src/proxy.ts` sobrevivió intacto, las versiones pinneadas (next 16.2.6, react 19.2.4) NO se bumpearon, y la build/lint/tsc/sweep manual están todos verdes.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| Codemod tool → repo source | El codemod tiene write access a todos los archivos del repo. Riesgo: codemod malformado introduce bugs masivos en silencio. Mitigación: cada codemod en commit separado (revisable aislado vía `git show`). |
| Network → npm registry (codemod download) | `npx @next/codemod@latest` descarga el codemod en cada run. Verificable contra el lockfile de Next mismo (la versión del codemod corresponde a Next 16.2.6 instalado). |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-01-06-01 | Tampering | codemod modifica archivos por error | mitigate | Cada codemod en commit dedicado (D-15). Si introduce regression, `git revert <sha>` restaura sin afectar otros commits de Phase 1. Acceptance criteria valida que `proxy.ts` sobrevive. |
| T-01-06-02 | Spoofing | npx descarga codemod malicioso | accept | Riesgo bajo: `@next/codemod` es paquete oficial de vercel/next.js, mismo trust que `next` itself (que ya está instalado). Mitigación: ejecutar offline tras `bun install` no es necesario para Phase 1. |
| T-01-06-03 | Information Disclosure | codemod logs file contents to stdout | accept | Codemods de Next solo printean diffs en consola; no se exfiltra nada. Run local. |
| T-01-06-04 | Denial of Service | codemod bumps Next patch version inesperadamente | mitigate | Acceptance criteria explícito: `grep '"next":' package.json` debe seguir mostrando `"16.2.6"`. Si bump, revertir manualmente. |

**Net security impact:** Cero superficie nueva. Es un cleanup automatizado con guardrails (commits aislados, version pinning enforcement).
</threat_model>

<verification>
End-to-end verification of Plan 06:

1. **Dos commits dedicados de codemod presentes:**
   - `git log --oneline -10 | grep -c 'codemod'` returns `>= 2`.

2. **Versiones pinneadas preservadas:**
   - `grep '"next":' package.json | grep '"16.2.6"'` matches.
   - `grep '"react":' package.json | grep '"19.2.4"'` matches.

3. **`src/proxy.ts` (de Plan 05) sobrevive:**
   - `test -f src/proxy.ts &amp;&amp; grep -q '^export function proxy' src/proxy.ts`.

4. **No rebrote de middleware.ts:**
   - `! test -f middleware.ts &amp;&amp; ! test -f src/middleware.ts`.

5. **Build sin warnings de async APIs:**
   - `bun build 2>&amp;1 | grep -E 'Sync access to (cookies|headers|params|searchParams)' | wc -l` returns `0`.

6. **Sweep manual D-16:**
   - `grep -rn 'cookies()\|headers()\|searchParams\.\|params\.' src/ | grep -v 'await' | grep -v 'comentario'` returns `0`.

7. **Lint/typecheck:**
   - `bun lint &amp;&amp; npx tsc --noEmit &amp;&amp; bun build` all exit `0`.
</verification>

<success_criteria>
- [ ] Dos commits con scope `01` y substring `codemod` en el log de las últimas 10 entries.
- [ ] `src/proxy.ts` existe e intacto (firma de export `proxy(_request: NextRequest)` preservada).
- [ ] No existe `middleware.ts` ni `src/middleware.ts`.
- [ ] `package.json` mantiene `next: "16.2.6"` y `react: "19.2.4"` (sin bumps no aprobados).
- [ ] `bun build` no emite warnings sobre `Sync access to ...` ni sobre `middleware.ts is deprecated`.
- [ ] Sweep manual confirma cero accesos no-await a `cookies()`/`headers()`/`searchParams.`/`params.`.
- [ ] `bun lint`, `npx tsc --noEmit`, `bun build` exit 0.
</success_criteria>

<output>
After completion, create `.planning/phases/01-foundations-hardening/01-06-SUMMARY.md`. Documentar en el SUMMARY: cuántos archivos modificó cada codemod, cualquier transform manual aplicado en el sweep D-16, y el SHA de los dos commits.
</output>
