---
phase: 01-foundations-hardening
plan: 07
type: execute
wave: 4
depends_on: [02, 04, 05]
files_modified:
  - package.json
  - bun.lock
  - eslint.config.mjs
autonomous: true
requirements: [FOUND-06]
must_haves:
  truths:
    - "`eslint-plugin-boundaries` está instalado como devDependency."
    - "`eslint.config.mjs` declara `settings.boundaries/elements` cubriendo infra/domain/services/constants/types/app (D-18)."
    - "`eslint.config.mjs` declara `boundaries/element-types` con las reglas de D-19 (`domain → domain` denied, `infra → domain` denied, `services → modules/*` denied)."
    - "`bun lint` exit 0 sobre el codebase actual (los únicos cross-imports existentes son `infra → infra`, allowed)."
    - "Un test programático (intento de import `domain → domain`) FALLARÍA si se intentara — verificable por convención + acceptance criteria."
  artifacts:
    - path: "eslint.config.mjs"
      provides: "Boundaries enforcement vía eslint-plugin-boundaries"
      contains: "import boundaries from \"eslint-plugin-boundaries\""
    - path: "package.json"
      provides: "eslint-plugin-boundaries listed as devDependency"
      contains: "eslint-plugin-boundaries"
---

<objective>
Instalar y configurar `eslint-plugin-boundaries` para que la regla "domain modules NO importan otros domain modules" (AGENTS.md inviolable) sea machine-enforceable y no solo convención humana. Cubre la categorización completa de D-18 (infra / domain / services / constants / types / app) y las restricciones de D-19.

Purpose: Cumplir FOUND-06. CONCERNS.md "Cross-module imports … enforcement is by convention only — INTENTIONAL TEMPLATE GAP (Low)". Con boundaries lint, agregar un nuevo módulo de dominio que accidentalmente haga `import { ... } from "@/modules/otherDomain/..."` falla en `bun lint` — el guardrail que el dueño quiere para audit-by-inspection.

Output: ESLint flat config extendida + plugin instalado + lint pasa sobre el repo actual (que solo tiene `session → database`, allowed).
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
@.planning/codebase/CONCERNS.md
@.planning/codebase/CONVENTIONS.md
@.planning/research/SUMMARY.md

<interfaces>
**Current eslint.config.mjs (verbatim):**
```js
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
```

**Current cross-module imports in repo (verified by grep):**
- `src/modules/session/server/actions.ts:3` → `import { db } from "@/modules/database"` (infra → infra ✓)
- `src/modules/session/server/actions.ts:4` → `import { DBUser } from "@/modules/database/types/user"` (infra → infra ✓)
- `src/modules/session/types/user.ts:1` → `import { DBUser } from "@/modules/database/types/user"` (infra → infra ✓)
- `src/modules/session/server/queries.ts` exports `authorization()` consumed externally (infra exposing API ✓).

NO domain modules exist yet (the template ships with infra modules only: `session/`, `database/`). FOUND-06 enforcement is **proactive** — the rule must FAIL when someone in Phase 8/9 adds a domain module that imports another domain module.

**eslint-plugin-boundaries (per `.planning/research/SUMMARY.md` "Phase-1 codemods" + PATTERNS.md "Critical note for planner"):**
- Install: `bun add -D eslint-plugin-boundaries`
- Caret range (`^5` or whatever resolves) — NOT version-coupled to Next.js.
- Glob ordering matters: **infra patterns must come BEFORE the domain catch-all** because the plugin uses first-match-wins.

**Known issue with `src/proxy.ts`:** The plugin needs to know how to classify `src/proxy.ts`. Options:
1. Add a separate element type `proxy` (one entry, never depended on by anything).
2. Classify it under `app` (same composition role).
3. Exclude it from boundaries by adding to ignored paths.
**Decision (planner):** classify as `app` — it's an entry point, just like `src/app/layout.tsx`. The "from app, allow everything" rule covers it.

**Known issue with `scripts/check-foundations.ts` (Plan 08):** This file imports from `@/modules/database` (infra) and `@/services/exception` (services). Plan 08 will be added in a later wave. To avoid forcing Plan 07 to coordinate, **add `"scripts/**"` to `globalIgnores`** (the smoke check is dev tooling, not production code).
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Install eslint-plugin-boundaries</name>
  <files>package.json, bun.lock</files>
  <read_first>
    - package.json (current devDependencies block — alphabetical ordering preserved)
    - .planning/research/SUMMARY.md (section "Version-pinned package additions" — eslint-plugin-boundaries listed)
    - .planning/phases/01-foundations-hardening/01-PATTERNS.md (section "package.json")
  </read_first>
  <action>
Per FOUND-06 / D-18.

Instalar el plugin:

```bash
bun add -D eslint-plugin-boundaries
```

Esto modifica `package.json` (agrega entry en `devDependencies`) y `bun.lock`.

Verificar el resultado:
```bash
grep -c '"eslint-plugin-boundaries"' package.json
# debe devolver 1
```

Reglas:
1. **Caret range** (PATTERNS.md "the new plugin should use a caret range it is not version-coupled to Next.js"). Bun lo resuelve por default a `^X.Y.Z` cuando no se especifica.
2. **Mantener orden alfabético** del bloque `devDependencies` (PATTERNS.md "Keep alphabetical ordering of the devDependencies block"). Bun puede o no respetar el orden; si NO respeta, reordenar manualmente para que la entry quede entre `eslint-config-next` y `tailwindcss`.
3. **NO instalar `eslint-import-resolver-typescript` ni `eslint-plugin-import`** todavía. El plugin boundaries funciona sin resolver custom para nuestro caso (path alias `@/*` ya configurado en `tsconfig.json`).

DO NOT bumpear otras dependencies en esta operación. Si `bun add` decide bumpear más, revertir manualmente y dejar SOLO la entry de `eslint-plugin-boundaries`.
  </action>
  <verify>
    <automated>grep -c '"eslint-plugin-boundaries"' package.json | xargs -I {} test {} -eq 1 &amp;&amp; bun install --frozen-lockfile</automated>
  </verify>
  <acceptance_criteria>
    - `grep -c '"eslint-plugin-boundaries"' package.json` returns `1`
    - `grep '"eslint-plugin-boundaries"' package.json` muestra una versión con caret (`^X.Y.Z`)
    - `test -f bun.lock` exits 0 (lockfile actualizado)
    - `bun install --frozen-lockfile` exits `0` (lockfile válido y consistente)
    - `node_modules/eslint-plugin-boundaries/package.json` existe (instalado físicamente)
    - `grep '"next":' package.json | grep '"16.2.6"'` matches (versión NO bumpeada)
    - `grep '"react":' package.json | grep '"19.2.4"'` matches (versión NO bumpeada)
  </acceptance_criteria>
  <done>El plugin está instalado, listado en `devDependencies` con caret range, el lockfile está sincronizado, y otras dependencies pinneadas no se movieron.</done>
</task>

<task type="auto">
  <name>Task 2: Extend eslint.config.mjs with boundaries plugin + element types + rules</name>
  <files>eslint.config.mjs</files>
  <read_first>
    - eslint.config.mjs (current config — extend in place)
    - .planning/phases/01-foundations-hardening/01-PATTERNS.md (section "eslint.config.mjs" — has the verbatim Phase 1 addition shape + the critical note about glob ordering)
    - .planning/phases/01-foundations-hardening/01-CONTEXT.md (D-18, D-19 — exact element categories + rules)
    - src/modules/AGENTS.md (section "Reglas de comunicación" — codified by the boundaries config)
  </read_first>
  <action>
Per FOUND-06 / D-18 / D-19 / PATTERNS.md "eslint.config.mjs" (verbatim addition shape).

Reescribir `eslint.config.mjs` así (estado destino completo):

```js
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import boundaries from "eslint-plugin-boundaries";

const eslintConfig = defineConfig([
	...nextVitals,
	...nextTs,
	{
		// Wolfden module-boundary enforcement. Codifica las reglas de
		// `src/modules/AGENTS.md` § "Reglas de comunicación".
		// Plugin docs: https://github.com/javierbrea/eslint-plugin-boundaries
		plugins: { boundaries },
		settings: {
			"boundaries/elements": [
				// Infra modules: importables desde cualquier módulo. NO pueden importar domain.
				// CRITICAL: deben ir ANTES del domain catch-all (first-match-wins en globs).
				{ type: "infra", pattern: "src/modules/database/**" },
				{ type: "infra", pattern: "src/modules/session/**" },
				{ type: "infra", pattern: "src/modules/intl/**" },
				{ type: "infra", pattern: "src/modules/theme/**" },
				{ type: "infra", pattern: "src/modules/toast/**" },
				{ type: "infra", pattern: "src/modules/email/**" },
				{ type: "infra", pattern: "src/modules/upload/**" },
				// Domain modules: cualquier otra cosa bajo src/modules/. NO importan siblings.
				{ type: "domain", pattern: "src/modules/*/**" },
				// Capas transversales.
				{ type: "services", pattern: "src/services/**" },
				{ type: "constants", pattern: "src/constants/**" },
				{ type: "types", pattern: "src/types/**" },
				// App composer + Next 16 file conventions.
				{ type: "app", pattern: "src/app/**" },
				{ type: "app", pattern: "src/proxy.ts" },
			],
		},
		rules: {
			"boundaries/element-types": [
				"error",
				{
					default: "disallow",
					rules: [
						// app/ y proxy.ts componen todo
						{ from: "app", allow: ["app", "infra", "domain", "services", "constants", "types"] },
						// domain → infra/services/constants/types (NO siblings de domain)
						{ from: "domain", allow: ["infra", "services", "constants", "types"] },
						// infra → infra/services/constants/types (NO domain — invierte la dependencia)
						{ from: "infra", allow: ["infra", "services", "constants", "types"] },
						// services son transversales — no conocen modules
						{ from: "services", allow: ["services", "constants", "types"] },
						// constants/types son leaves
						{ from: "constants", allow: ["constants", "types"] },
						{ from: "types", allow: ["types"] },
					],
				},
			],
		},
	},
	// Override default ignores of eslint-config-next + ignore dev scripts.
	globalIgnores([
		".next/**",
		"out/**",
		"build/**",
		"next-env.d.ts",
		"scripts/**",
	]),
]);

export default eslintConfig;
```

Cambios respecto al pre-fix:
1. **Nuevo import:** `import boundaries from "eslint-plugin-boundaries";` (después de `nextTs`).
2. **Nuevo bloque entre `...nextTs` y `globalIgnores(...)`** con `plugins`, `settings.boundaries/elements`, `rules.boundaries/element-types`.
3. **Element ordering CRITICAL:** los 7 patterns de `infra` van ANTES del catch-all `{ type: "domain", pattern: "src/modules/*/**" }` (PATTERNS.md "Critical note for planner: ... Place infra entries BEFORE the domain catch-all").
4. **`src/proxy.ts` clasificado como `app`** (decisión planner — es entry point como `src/app/layout.tsx`; "from app, allow everything" cubre cualquier import que necesite).
5. **`scripts/**` agregado a `globalIgnores`** para que el smoke check de Plan 08 (que importa de `@/modules/database` + `@/services/exception`) no rompa el lint.
6. **Indentación con tabs** (consistencia con el resto del codebase — el archivo actual usa 2 espacios pero el `.prettierrc` dice tabs width 4; reformatear).
7. **Comentarios en español** explicando cada bloque (PATTERNS.md "Spanish JSDoc for primitive intent" — boundaries config es primitive de governance).

DO NOT cambiar el orden de `...nextVitals` y `...nextTs` (Next 16 espera ese orden).

DO NOT remover ninguno de los 4 globalIgnores existentes (`.next/**`, `out/**`, `build/**`, `next-env.d.ts`).

DO NOT cambiar `defineConfig` por export array directo — la wrapper preserva tipos.

DO NOT agregar reglas custom de boundaries más allá de `boundaries/element-types`. El plugin tiene `boundaries/external` y `boundaries/no-private` pero ninguno aplica al guardrail principal.
  </action>
  <verify>
    <automated>grep -c '^import boundaries from "eslint-plugin-boundaries";' eslint.config.mjs | xargs -I {} test {} -eq 1 &amp;&amp; grep -c '"boundaries/element-types"' eslint.config.mjs | xargs -I {} test {} -eq 1 &amp;&amp; grep -c 'pattern: "src/modules/database/\*\*"' eslint.config.mjs | xargs -I {} test {} -eq 1 &amp;&amp; grep -c 'pattern: "src/proxy.ts"' eslint.config.mjs | xargs -I {} test {} -eq 1 &amp;&amp; grep -c '"scripts/\*\*"' eslint.config.mjs | xargs -I {} test {} -eq 1 &amp;&amp; bun lint</automated>
  </verify>
  <acceptance_criteria>
    - `grep -c '^import boundaries from "eslint-plugin-boundaries";' eslint.config.mjs` returns `1`
    - `grep -c 'plugins: { boundaries }' eslint.config.mjs` returns `1`
    - `grep -c '"boundaries/elements"' eslint.config.mjs` returns `1`
    - `grep -c '"boundaries/element-types"' eslint.config.mjs` returns `1`
    - All 7 infra patterns present (one match each):
      - `database`, `session`, `intl`, `theme`, `toast`, `email`, `upload`
    - `grep -c 'pattern: "src/modules/\*/\*\*"' eslint.config.mjs` returns `1` (domain catch-all)
    - `grep -c 'pattern: "src/proxy.ts"' eslint.config.mjs` returns `1` (proxy classified as app)
    - `grep -c '"scripts/\*\*"' eslint.config.mjs` returns `1` (smoke check ignored)
    - **Glob ordering correct:** the line containing `src/modules/database/**` appears BEFORE the line containing `src/modules/*/**` in the file. Verify with: `awk '/src\/modules\/database/{a=NR} /src\/modules\/\*\/\*\*/{b=NR} END{exit !(a&amp;&amp;b&amp;&amp;a&lt;b)}' eslint.config.mjs` exits `0`.
    - `bun lint` exits `0` (current codebase has only allowed cross-imports — `session → database` is `infra → infra`)
    - `npx tsc --noEmit` exits `0` (eslint config compiles, types valid)
  </acceptance_criteria>
  <done>`eslint.config.mjs` extiende la flat config con el plugin de boundaries, declara los 7 elementos infra antes del catch-all domain, classifica `src/proxy.ts` como `app`, ignora `scripts/**`, y `bun lint` pasa sobre el codebase actual.</done>
</task>

<task type="auto">
  <name>Task 3: Document the boundaries enforcement in AGENTS.md</name>
  <files>AGENTS.md</files>
  <read_first>
    - AGENTS.md (post-Plan-05 — Plan 05 ya agregó subsección de proxy.ts)
    - src/modules/AGENTS.md (sección "Reglas de comunicación")
  </read_first>
  <action>
Agregar una nota corta en AGENTS.md sobre el enforcement automático de las reglas de boundary.

En la sección "Patrones obligatorios" (después del bloque "Acceso a datos" o similar), agregar:

```markdown
### Module boundaries (enforcement automático)

Las reglas de `src/modules/AGENTS.md` § "Reglas de comunicación" se enforzan vía
`eslint-plugin-boundaries` (`eslint.config.mjs`). En particular:

- `domain → domain` import → **lint error**.
- `infra → domain` import → **lint error** (invierte la dependencia).
- `services → modules/*` import → **lint error** (services son transversales).
- `app → cualquier cosa` → ✓ (composer).

Cuando agregues un módulo nuevo de infra (ej: `notifications/`, `analytics/`), agregalo
a la lista `infra` en `eslint.config.mjs` `settings."boundaries/elements"`. Si lo dejás
fuera, cae en el catch-all `domain` y NO podrá ser importado por otros módulos —
lo que típicamente NO es lo que querés para un módulo de infraestructura.
```

Reglas:
1. Insertar como subsección dentro de "Patrones obligatorios", después del bloque existente sobre data access.
2. Idioma español, consistente con el resto del documento.
3. Cross-reference a `src/modules/AGENTS.md` (no duplicar las reglas, solo enforzarlas).
4. Mencionar que agregar nuevo módulo infra requiere update del config.

NO actualizar `src/modules/AGENTS.md` — ese documento ya es la spec, AGENTS.md (top-level) referencia.
NO actualizar `CLAUDE.md` — regenerado por tooling.
  </action>
  <verify>
    <automated>grep -c 'eslint-plugin-boundaries' AGENTS.md | xargs -I {} test {} -ge 1 &amp;&amp; grep -c 'enforcement automático' AGENTS.md | xargs -I {} test {} -eq 1</automated>
  </verify>
  <acceptance_criteria>
    - `grep -c 'eslint-plugin-boundaries' AGENTS.md` returns `>= 1`
    - `grep -c 'enforcement automático' AGENTS.md` returns `1`
    - `grep -c 'domain → domain' AGENTS.md` returns `>= 1`
    - `grep -c 'eslint.config.mjs' AGENTS.md` returns `>= 1`
  </acceptance_criteria>
  <done>AGENTS.md tiene una subsección "Module boundaries (enforcement automático)" en "Patrones obligatorios" que apunta al config y resume las reglas enforced.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| Developer / IA write → repo source | El plugin de boundaries actúa como guardrail en el momento del lint (CI / pre-commit). Cualquier intento de cross-import prohibido falla en lint y bloquea el merge. Trust shift: "convención humana" → "lint-enforced rule". |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-01-07-01 | Tampering | Cross-domain import bypass por developer/IA | mitigate | `boundaries/element-types: error` falla la lint si una regla se viola. Se enforza machine-side. ASVS L1 V1.4 (Architecture, Trust Boundaries) — boundaries explícitas codificadas. |
| T-01-07-02 | Information Disclosure | Domain module leaks via accidental import to infra | mitigate | Regla `infra → domain: denied`. Si `database/` quisiera importar de `tasks/` (módulo de dominio futuro), lint falla. Cierra el patrón "infra invierte la dependencia y empieza a saber de features". |
| T-01-07-03 | Spoofing | dependency con scope diferente | accept | El plugin no detecta si un módulo nuevo ESCAPA del classification (no agregado a settings). Ese nuevo módulo cae en `domain` y no puede ser importado — el "fail closed" default de la plugin lo cubre. |
| T-01-07-04 | DoS | scripts/check-foundations.ts no puede correr porque lint lo bloquea | mitigate | `globalIgnores(["scripts/**"])` excluye explícitamente. Plan 08 puede correr el script sin warnings. |

**Net security impact:** POSITIVO. Codifica un guardrail Architectural (CONCERNS.md "Cross-module imports … enforcement is by convention only"). ASVS L1 V1.4 cumplido.
</threat_model>

<verification>
End-to-end verification of Plan 07:

1. **Plugin instalado:**
   - `grep -c '"eslint-plugin-boundaries"' package.json` returns `1`.
   - `test -d node_modules/eslint-plugin-boundaries` exits `0`.

2. **Config extendida correctamente:**
   - `grep -c '^import boundaries from "eslint-plugin-boundaries";' eslint.config.mjs` returns `1`.
   - `grep -c '"boundaries/element-types"' eslint.config.mjs` returns `1`.
   - Glob ordering: infra patterns before domain catch-all (verifiable with `awk` test in acceptance criteria).
   - `src/proxy.ts` classified as `app`.
   - `scripts/**` in `globalIgnores`.

3. **Lint pasa sobre repo actual:**
   - `bun lint` exits `0`. (Current cross-imports are all `infra → infra`, allowed.)

4. **AGENTS.md actualizado:**
   - `grep -c 'eslint-plugin-boundaries' AGENTS.md` returns `>= 1`.

5. **Lockfile coherente:**
   - `bun install --frozen-lockfile` exits `0`.

6. **Versiones pinneadas preservadas:**
   - `next` y `react` siguen en sus versiones originales.
</verification>

<success_criteria>
- [ ] `eslint-plugin-boundaries` listed en `package.json` `devDependencies` con caret range.
- [ ] `eslint.config.mjs` importa el plugin y declara `settings.boundaries/elements` (12 entries: 7 infra + 1 domain catch-all + 3 transversal + 2 app) y `rules.boundaries/element-types` con disposiciones de D-19.
- [ ] Glob ordering correcto: infra patterns antes del catch-all domain.
- [ ] `src/proxy.ts` está classificado como `app`.
- [ ] `scripts/**` en `globalIgnores`.
- [ ] `bun lint` exit 0 sobre el codebase actual.
- [ ] AGENTS.md tiene subsección "Module boundaries (enforcement automático)".
- [ ] Versiones pinneadas (next 16.2.6, react 19.2.4) NO se bumpearon.
</success_criteria>

<output>
After completion, create `.planning/phases/01-foundations-hardening/01-07-SUMMARY.md`. Documentar la versión exacta de `eslint-plugin-boundaries` que `bun add` resolvió (para que phases siguientes sepan contra qué version están operando).
</output>
