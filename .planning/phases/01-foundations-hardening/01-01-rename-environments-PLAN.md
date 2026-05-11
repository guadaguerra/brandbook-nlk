---
phase: 01-foundations-hardening
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/constants/enviroments.ts
  - src/constants/environments.ts
  - src/constants/index.ts
  - src/services/validate.ts
autonomous: true
requirements: [FOUND-03]
must_haves:
  truths:
    - "El archivo `src/constants/enviroments.ts` ya no existe."
    - "El archivo `src/constants/environments.ts` existe y mantiene los mismos exports verbatim (`NODE_ENV`, `APP_NAME`)."
    - "Cero importadores quedan apuntando a la ruta vieja `enviroments` (typo)."
    - "`bun lint` y `bun build` siguen pasando."
  artifacts:
    - path: "src/constants/environments.ts"
      provides: "Single source of `process.env` reads (NODE_ENV, APP_NAME)"
      contains: "export const NODE_ENV"
  key_links:
    - from: "src/constants/index.ts"
      to: "src/constants/environments.ts"
      via: "import { APP_NAME } from \"./environments\""
      pattern: "from \"\\./environments\""
    - from: "src/services/validate.ts"
      to: "src/constants/environments.ts"
      via: "import { NODE_ENV } from \"@/constants/environments\""
      pattern: "from \"@/constants/environments\""
---

<objective>
Renombrar `src/constants/enviroments.ts` → `src/constants/environments.ts` (corrige typo histórico documentado en CONCERNS.md y PITFALLS.md Pitfall 27) y actualizar los dos importadores existentes.

Purpose: Cumplir FOUND-03 antes de que cualquier fase posterior agregue nuevos importers que cementen el typo. Es el commit más chico/atómico de Phase 1 — sirve como Wave 1 que desbloquea Plan 03 (que extiende el archivo renombrado con env vars stubs).

Output: Archivo renombrado + 2 importers actualizados + commit dedicado revisable.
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
Existing file content (verbatim, pre-rename):

`src/constants/enviroments.ts`:
```ts
export const NODE_ENV = process.env.NODE_ENV;
export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "_template";
```

`src/constants/index.ts`:
```ts
import { APP_NAME } from "./enviroments";

export const SESSION_STORAGE = `${APP_NAME}:auth:token`;
export const SESSION_EXPIRES_IN = 1000 * 60 * 60 * 24 * 7;
```

`src/services/validate.ts` line 1:
```ts
import { NODE_ENV } from "@/constants/enviroments";
```

Importer audit (verified by `grep -rn 'enviroments' src/` on 2026-05-10):
- `src/constants/index.ts:1` — `import { APP_NAME } from "./enviroments";`
- `src/services/validate.ts:1` — `import { NODE_ENV } from "@/constants/enviroments";`

Total: 2 importers. NO others exist.
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Rename enviroments.ts → environments.ts (preserve content verbatim)</name>
  <files>src/constants/enviroments.ts (delete), src/constants/environments.ts (create)</files>
  <read_first>
    - src/constants/enviroments.ts (so the new file is byte-identical)
    - .planning/phases/01-foundations-hardening/01-PATTERNS.md (section "src/constants/enviroments.ts → src/constants/environments.ts")
  </read_first>
  <action>
Per D-12 / FOUND-03 / PITFALLS.md Pitfall 27.

Use `git mv` to preserve history:

```bash
git mv src/constants/enviroments.ts src/constants/environments.ts
```

DO NOT modify the contents. The file must be byte-identical to its previous state. The two existing exports stay verbatim:

```ts
export const NODE_ENV = process.env.NODE_ENV;
export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "_template";
```

This task ONLY renames. Do NOT add `MONGODB_URI`, `SESSION_SECRET`, etc. in this task — those belong to Plan 03 (declare-environment-stubs) per the audit-by-inspection commit-splitting preference (CONTEXT.md "Claude's Discretion" — orden de commits).

DO NOT add JSDoc to the file. The existing file has zero JSDoc and per PATTERNS.md "Note on JSDoc" the planner should NOT bulk-add JSDoc here.
  </action>
  <verify>
    <automated>test -f src/constants/environments.ts && ! test -f src/constants/enviroments.ts && diff <(echo 'export const NODE_ENV = process.env.NODE_ENV;
export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "_template";') src/constants/environments.ts</automated>
  </verify>
  <acceptance_criteria>
    - `test -f src/constants/environments.ts` exits 0
    - `test -f src/constants/enviroments.ts` exits 1 (file gone)
    - `wc -l < src/constants/environments.ts` returns `2`
    - `grep -c '^export const NODE_ENV = process.env.NODE_ENV;$' src/constants/environments.ts` returns `1`
    - `grep -c '^export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "_template";$' src/constants/environments.ts` returns `1`
    - `git status --porcelain | grep -E 'R.+enviroments\.ts.*environments\.ts'` returns one line (rename detected)
  </acceptance_criteria>
  <done>El archivo renombrado existe en `src/constants/environments.ts` con contenido byte-identical y `git` registra un rename.</done>
</task>

<task type="auto">
  <name>Task 2: Update the two importers to the new path</name>
  <files>src/constants/index.ts, src/services/validate.ts</files>
  <read_first>
    - src/constants/index.ts (current importer #1)
    - src/services/validate.ts (current importer #2)
    - .planning/codebase/CONVENTIONS.md (section "Import Organization → Order", section "Path Aliases")
  </read_first>
  <action>
Update the only two existing importers (verified by `grep` per PATTERNS.md):

In `src/constants/index.ts`, change line 1:
- FROM: `import { APP_NAME } from "./enviroments";`
- TO:   `import { APP_NAME } from "./environments";`

In `src/services/validate.ts`, change line 1:
- FROM: `import { NODE_ENV } from "@/constants/enviroments";`
- TO:   `import { NODE_ENV } from "@/constants/environments";`

DO NOT touch any other line in either file. The body of `index.ts` (`SESSION_STORAGE`, `SESSION_EXPIRES_IN`) and the body of `validate.ts` (the entire `validate` function) are out of scope for this plan — Plan 04 will touch `safe.ts` separately, and the `validate.ts` `B = any` concern is documented in CONCERNS.md but explicitly DEFERRED (see CONTEXT.md "Out of scope: Phase 1 solo toca `safe.ts`").

DO NOT use the `@/constants/environments` alias in `index.ts` — it currently uses the relative path `./enviroments` and the convention (CONVENTIONS.md "Path Aliases") is "Same-module siblings still use relative paths". Keep the relative form.
  </action>
  <verify>
    <automated>grep -rn 'enviroments' src/ | grep -v '^#' | wc -l | xargs -I {} test {} -eq 0 && grep -c 'from "\./environments"' src/constants/index.ts | xargs -I {} test {} -eq 1 && grep -c 'from "@/constants/environments"' src/services/validate.ts | xargs -I {} test {} -eq 1</automated>
  </verify>
  <acceptance_criteria>
    - `grep -rn 'enviroments' src/ | grep -v '^#'` returns NO matches (zero hits — typo eliminated)
    - `grep -c 'from "\./environments"' src/constants/index.ts` returns `1`
    - `grep -c 'from "@/constants/environments"' src/services/validate.ts` returns `1`
    - `wc -l < src/constants/index.ts` returns `4` (no body changes)
    - `bun lint` exits `0`
    - `npx tsc --noEmit` exits `0` (no broken imports)
    - `bun build` exits `0`
  </acceptance_criteria>
  <done>Los dos importadores apuntan a `environments` (sin typo), `bun lint`/`bun build`/`tsc --noEmit` siguen verdes, y un grep recursivo de `enviroments` en `src/` devuelve cero matches.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| (none added) | Este plan es un rename de archivo + actualización de import paths. No introduce ni modifica trust boundaries. |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-01-01-01 | Tampering | `src/constants/environments.ts` | accept | Bajo riesgo: el archivo solo lee `process.env` (no escribe). El rename no introduce nueva superficie. ASVS L1 no requiere mitigación adicional. |
| T-01-01-02 | Information Disclosure | Importadores actualizados | accept | El cambio es puramente sintáctico (import path). Ningún valor secreto se logea, expone, ni se mueve a un nuevo bundle. |

**Net security impact:** Cero. Phase 1 Plan 01 es un rename mecánico sin nueva superficie de ataque (low-risk plan per `<security_threat_model_required>`).
</threat_model>

<verification>
End-to-end verification of Plan 01:

1. **Filesystem state:**
   - `test -f src/constants/environments.ts && ! test -f src/constants/enviroments.ts` exits 0.
2. **Zero remaining typo references in source:**
   - `grep -rn 'enviroments' src/ --include='*.ts' --include='*.tsx' | wc -l` returns `0`.
3. **Build/lint health unchanged:**
   - `bun lint` exits `0`.
   - `bun build` exits `0`.
   - `npx tsc --noEmit` exits `0`.
4. **Git rename recognized:**
   - `git status --porcelain` shows `R` (rename) prefix for the constants file, not `D` + `??`.
</verification>

<success_criteria>
- [ ] `src/constants/enviroments.ts` no existe.
- [ ] `src/constants/environments.ts` existe con contenido byte-identical al original (2 líneas, 2 exports verbatim).
- [ ] Los dos importadores (`src/constants/index.ts:1`, `src/services/validate.ts:1`) usan la ruta nueva.
- [ ] `grep -rn 'enviroments' src/` devuelve 0 matches.
- [ ] `bun lint`, `bun build`, `npx tsc --noEmit` exit 0.
- [ ] `git status` muestra el cambio como rename (no add+delete).
</success_criteria>

<output>
After completion, create `.planning/phases/01-foundations-hardening/01-01-SUMMARY.md`.
</output>
