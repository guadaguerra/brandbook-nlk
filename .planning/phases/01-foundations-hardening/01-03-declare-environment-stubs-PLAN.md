---
phase: 01-foundations-hardening
plan: 03
type: execute
wave: 2
depends_on: [01]
files_modified:
  - src/constants/environments.ts
autonomous: true
requirements: []
must_haves:
  truths:
    - "`MONGODB_URI`, `SESSION_SECRET`, `EMAIL_DRIVER`, `UPLOAD_DRIVER`, `THEME_STORAGE` están exportados desde `src/constants/environments.ts` como `export const X = process.env.X`."
    - "Los exports nuevos siguen el mismo shape que `NODE_ENV`/`APP_NAME` (per-export `process.env` read, sin throws en Phase 1)."
    - "Cero accesos a `process.env` aparecen fuera de `src/constants/environments.ts` (verificable con grep)."
    - "Las fases siguientes (2/4/5/8) pueden importar estas constantes ya disponibles sin agregar nuevas reads de `process.env`."
  artifacts:
    - path: "src/constants/environments.ts"
      provides: "Single source of `process.env` reads — including stubs for Phase 2/4/5/8 env vars"
      contains: "export const MONGODB_URI"
      min_lines: 7
---

<objective>
Extender `src/constants/environments.ts` (renombrado en Plan 01) con los exports de env vars que las fases 2 / 4 / 5 / 8 esperan tener disponibles. Sin throws, sin validation — mismo shape que `NODE_ENV`/`APP_NAME` (D-14).

Purpose: D-14 / soporte para FOUND-04..05 downstream. Las fases siguientes asumen que estos identifiers ya existen en `@/constants/environments`. Declararlos en Phase 1 evita que cada fase agregue su propio export y rompa la regla "single source de `process.env`".

Output: 5 nuevos exports en `environments.ts` + commit dedicado revisable.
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
@.planning/research/SUMMARY.md
@.planning/phases/01-foundations-hardening/01-01-rename-environments-PLAN.md

<interfaces>
Post-Plan-01 state of `src/constants/environments.ts`:
```ts
export const NODE_ENV = process.env.NODE_ENV;
export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "_template";
```

Pattern to follow (PATTERNS.md "Established pattern: every export is `export const NAME = process.env.X` with optional `||` fallback"). No `dotenv` library, no `zod`-style validation. Decisión D-14: "Pendiente para planner: decidir si default-set o `throw` cuando falta en prod" — **esta decisión queda DEFERIDA a la fase consumidora**. Phase 1 solo declara los exports con el shape básico (sin throw, sin default). Las fases consumidoras decidirán según necesidad:
- Phase 2 (DB) puede agregar throw si `MONGODB_URI` falta en prod (DB es load-bearing).
- Phase 8 (Auth) puede agregar throw si `SESSION_SECRET` falta en prod.
- Phase 5 (Adapters) puede defaultear a `"mock"` si `EMAIL_DRIVER`/`UPLOAD_DRIVER` faltan.

Mappings env-var → fase consumidora (per CONTEXT.md D-14 + REQUIREMENTS.md):
| Export | Source env var | Consumer phase | REQ |
|---|---|---|---|
| `MONGODB_URI` | `process.env.MONGODB_URI` | Phase 2 | DB-06 |
| `SESSION_SECRET` | `process.env.SESSION_SECRET` | Phase 8 | AUTH-10 |
| `EMAIL_DRIVER` | `process.env.EMAIL_DRIVER` | Phase 5 | ADPT-02 |
| `UPLOAD_DRIVER` | `process.env.UPLOAD_DRIVER` | Phase 5 | ADPT-04 |
| `THEME_STORAGE` | `process.env.THEME_STORAGE` | Phase 4 | THEME-05 |
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Add five env var stubs to src/constants/environments.ts</name>
  <files>src/constants/environments.ts</files>
  <read_first>
    - src/constants/environments.ts (post-Plan-01 state)
    - .planning/phases/01-foundations-hardening/01-PATTERNS.md (section "src/constants/enviroments.ts → src/constants/environments.ts" — Phase 1 additions block)
    - .planning/phases/01-foundations-hardening/01-CONTEXT.md (D-14 — pending decision left for plan time)
  </read_first>
  <action>
Per D-14.

Estado destino del archivo (verbatim):

```ts
export const NODE_ENV = process.env.NODE_ENV;
export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "_template";

// Stubs declarados en Phase 1 (D-14) — consumidos por phases siguientes.
// Mismo shape que NODE_ENV/APP_NAME: read directo de process.env, sin validation ni throw.
// La fase consumidora decide si agregar default o throw cuando se vuelva load-bearing.
export const MONGODB_URI = process.env.MONGODB_URI;        // Phase 2 (DB-06)
export const SESSION_SECRET = process.env.SESSION_SECRET;  // Phase 8 (AUTH-10)
export const EMAIL_DRIVER = process.env.EMAIL_DRIVER;      // Phase 5 (ADPT-02)
export const UPLOAD_DRIVER = process.env.UPLOAD_DRIVER;    // Phase 5 (ADPT-04)
export const THEME_STORAGE = process.env.THEME_STORAGE;    // Phase 4 (THEME-05)
```

Reglas:
1. **Mantener `NODE_ENV` y `APP_NAME` verbatim** — son los exports pre-existentes.
2. **Una línea en blanco** entre el bloque pre-existente y el nuevo.
3. **Comentario inline en español** (3 líneas) explicando el por qué (PATTERNS.md "Established pattern: JSDoc en español cuando aporta intent" — acá aporta porque la decisión de dejar sin default/throw es no-obvia).
4. **Comentario al final de cada línea** apuntando a la fase consumidora y al REQ id.
5. **NO agregar `LOCALE_STORAGE`** — RESEARCH.md SUMMARY lo menciona en "Phase 1" pero CONTEXT.md D-14 no lo lista. La cookie name de locale (`NEXT_LOCALE`) no es env-driven en Phase 3 (i18n usa default cookie name). Si Phase 3 lo necesita, lo agrega entonces. **No spec creep en Phase 1.**
6. **NO agregar `NEXT_PUBLIC_*` variants** — los nuevos vars son todos server-only (no se exponen al bundle del cliente).
7. **NO agregar throws / defaults / validation** — D-14 explícitamente difiere esa decisión.
8. **NO importar zod ni dotenv** — el patrón actual no usa libraries para env.
9. Indentación tabs (width 4), printWidth 180, semicolons, double quotes.

DO NOT crear `src/constants/environments-validate.ts` o similar — el shape "todo en un solo archivo" es la convención (PATTERNS.md).

DO NOT pre-emptivamente agregar exports para Phase 11 (DEVX/SEO/SEC/OBS) — esa fase tiene su propio plan-phase y declarará sus env vars cuando aparezcan.
  </action>
  <verify>
    <automated>grep -c '^export const MONGODB_URI = process.env.MONGODB_URI;' src/constants/environments.ts | xargs -I {} test {} -eq 1 && grep -c '^export const SESSION_SECRET = process.env.SESSION_SECRET;' src/constants/environments.ts | xargs -I {} test {} -eq 1 && grep -c '^export const EMAIL_DRIVER = process.env.EMAIL_DRIVER;' src/constants/environments.ts | xargs -I {} test {} -eq 1 && grep -c '^export const UPLOAD_DRIVER = process.env.UPLOAD_DRIVER;' src/constants/environments.ts | xargs -I {} test {} -eq 1 && grep -c '^export const THEME_STORAGE = process.env.THEME_STORAGE;' src/constants/environments.ts | xargs -I {} test {} -eq 1 && grep -c '^export const NODE_ENV = process.env.NODE_ENV;' src/constants/environments.ts | xargs -I {} test {} -eq 1 && grep -c '^export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "_template";' src/constants/environments.ts | xargs -I {} test {} -eq 1 && npx tsc --noEmit</automated>
  </verify>
  <acceptance_criteria>
    - All 7 exports present (each `grep -c '^export const X' src/constants/environments.ts` returns `1`):
      - `NODE_ENV` (preserved)
      - `APP_NAME` (preserved)
      - `MONGODB_URI` (new)
      - `SESSION_SECRET` (new)
      - `EMAIL_DRIVER` (new)
      - `UPLOAD_DRIVER` (new)
      - `THEME_STORAGE` (new)
    - `grep -c 'process\.env\.LOCALE_STORAGE' src/constants/environments.ts` returns `0` (NOT pre-emptively added)
    - `grep -c 'process\.env' src/constants/environments.ts` returns `7` (one per export, no extras)
    - `grep -rn 'process\.env\.' src/ --include='*.ts' --include='*.tsx' | grep -v '^src/constants/environments\.ts:'` returns NO matches (regla AGENTS.md preservada)
    - `npx tsc --noEmit` exits `0`
    - `bun lint` exits `0`
    - `bun build` exits `0`
  </acceptance_criteria>
  <done>Los 5 exports nuevos están presentes con el shape correcto, los 2 pre-existentes están preservados, el grep de `process.env` fuera de este archivo sigue devolviendo cero matches, y la build/lint sigue verde.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| OS / process env → application | `process.env.X` reads load runtime configuration. En Phase 1 los exports devuelven `undefined` cuando la var no está seteada — la decisión de throw/default queda diferida a la fase consumidora. |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-01-03-01 | Information Disclosure | `SESSION_SECRET` export shape | mitigate | Phase 1 declara el export pero NO lo expone al bundle del cliente (no usa el prefijo `NEXT_PUBLIC_*`). Phase 8 (Auth) consume el export desde server actions exclusivamente. ESLint boundaries (Plan 07) restringe imports de `@/constants` a server contexts (modules → constants ✓ allowed; constants → infra/services solo). |
| T-01-03-02 | Tampering | env var reads sin validation | accept | D-14 explícitamente difiere validation a la fase consumidora. Phase 8 puede throw si `SESSION_SECRET` está vacío. Riesgo en Phase 1: ninguno (los exports no se consumen aún). |
| T-01-03-03 | Information Disclosure | grep audit de `process.env` | mitigate | Acceptance criteria incluye `grep -rn 'process.env' src/ | grep -v environments.ts` returns 0. AGENTS.md "regla inviolable: cero acceso a `process.env` fuera de `src/constants/environments.ts`" se mantiene auditeable. |
| T-01-03-04 | Spoofing | `EMAIL_DRIVER` / `UPLOAD_DRIVER` value injection | accept | Phase 5 (Adapters) implementará un allow-list (`mock | resend | mailgun | nodemailer`) que rechaza valores no reconocidos. Phase 1 solo declara el export. |

**Net security impact:** Cero superficie nueva. Plan 03 declara identifiers que aún no se consumen. La auditabilidad ("solo `environments.ts` lee `process.env`") se preserva.
</threat_model>

<verification>
End-to-end verification of Plan 03:

1. **5 nuevos exports presentes** con el shape exacto `export const X = process.env.X` (sin trailing fallback, sin validation).
2. **2 exports pre-existentes preservados** (`NODE_ENV`, `APP_NAME`) — no se modificaron.
3. **Grep audit de `process.env`** confirma single-source: solo `environments.ts` contiene reads.
4. **Build/lint health:**
   - `npx tsc --noEmit` exits `0`.
   - `bun lint` exits `0`.
   - `bun build` exits `0`.
5. **No spec creep:** `LOCALE_STORAGE` NO está agregado (no estaba en D-14).
</verification>

<success_criteria>
- [ ] `src/constants/environments.ts` tiene 7 exports totales (2 pre-existentes + 5 nuevos).
- [ ] Cada export nuevo sigue el shape `export const X = process.env.X` sin fallback ni throw.
- [ ] `grep -rn 'process.env' src/` muestra TODOS los hits dentro de `src/constants/environments.ts`.
- [ ] `npx tsc --noEmit`, `bun lint`, `bun build` pasan.
- [ ] Phase 2/4/5/8 plans pueden importar estas constantes sin agregar nuevas reads de `process.env`.
</success_criteria>

<output>
After completion, create `.planning/phases/01-foundations-hardening/01-03-SUMMARY.md`.
</output>
