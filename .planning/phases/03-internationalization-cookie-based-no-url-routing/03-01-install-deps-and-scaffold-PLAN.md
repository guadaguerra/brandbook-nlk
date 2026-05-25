---
phase: 03-internationalization-cookie-based-no-url-routing
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - package.json
  - src/constants/index.ts
  - src/modules/intl/index.ts
  - src/modules/intl/interfaces/index.ts
autonomous: true
requirements: [I18N-01, I18N-02]

must_haves:
  truths:
    - "next-intl@^4.11.1 está declarado como dependency en package.json"
    - "El comando `bun install` resuelve sin warnings"
    - "Los consumers pueden importar desde @/modules/intl sin error (barrel existe, aunque vacío hoy)"
    - "Las constantes LOCALE_COOKIE y LOCALE_COOKIE_MAX_AGE están exportadas desde @/constants"
  artifacts:
    - path: "package.json"
      provides: "next-intl pin"
      contains: "next-intl"
    - path: "src/constants/index.ts"
      provides: "LOCALE_COOKIE + LOCALE_COOKIE_MAX_AGE"
      contains: "LOCALE_COOKIE"
    - path: "src/modules/intl/index.ts"
      provides: "module barrel placeholder (poblado por plans 03-03..03-12)"
    - path: "src/modules/intl/interfaces/index.ts"
      provides: "convention placeholder per src/modules/AGENTS.md"
  key_links:
    - from: "src/constants/index.ts"
      to: "src/constants/environments.ts"
      via: "import APP_NAME"
      pattern: "import.*APP_NAME"
---

<objective>
Instalar next-intl y crear el scaffold mínimo del módulo intl (barrel + placeholder de interfaces) más las constantes derivadas de APP_NAME que el resto de Phase 3 va a consumir.

Purpose: Desbloquear toda Wave 2+ con dependencies presentes y el shared name del cookie ya pinneado. Mantener cambios atómicos para que un revert sea trivial.
Output:
- `next-intl` agregado en `package.json` + `bun.lock` actualizado.
- `LOCALE_COOKIE` + `LOCALE_COOKIE_MAX_AGE` exportados desde `@/constants`.
- `src/modules/intl/index.ts` (barrel placeholder) y `src/modules/intl/interfaces/index.ts` (convention placeholder).
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/ROADMAP.md
@.planning/STATE.md
@.planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md
@.planning/phases/03-internationalization-cookie-based-no-url-routing/03-RESEARCH.md
@.planning/phases/03-internationalization-cookie-based-no-url-routing/03-PATTERNS.md
@AGENTS.md
@src/modules/AGENTS.md
@src/constants/index.ts
@src/constants/environments.ts
@src/modules/database/interfaces/index.ts
@src/modules/database/index.ts

<interfaces>
<!-- Existing shape of src/constants/index.ts (post-Phase 2). Extend by appending. -->
From src/constants/index.ts:
```ts
import { APP_NAME } from "./environments";

export const SESSION_STORAGE = `${APP_NAME}:auth:token`;
export const SESSION_EXPIRES_IN = 1000 * 60 * 60 * 24 * 7;
```

From src/constants/environments.ts (line 2):
```ts
export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "_template";
```

From src/modules/database/interfaces/index.ts (the analog placeholder):
```ts
export {};
```
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Install next-intl@^4.11.1 and verify peer deps</name>
  <files>package.json, bun.lock</files>
  <read_first>
    - package.json (current dependency list)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-RESEARCH.md § Standard Stack (version pin rationale: 4.11.1 caret, latest 4.12.0, peer deps `react: ^19.0.0`, `next: ^16.0.0` verified)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md § Claude's Discretion (pin choice)
  </read_first>
  <action>
    Run `bun add next-intl@^4.11.1` from repo root. Verify it lands in `dependencies` (not `devDependencies`) since `next-intl` is consumed by application code at runtime. Do NOT install `@formatjs/intl-localematcher` or `negotiator` directly — they arrive transitively from next-intl and our hand-rolled matcher (plan 03-04) does not consume them. Do NOT add any `@types/*` package — next-intl ships its own types. Verify the resulting `package.json` keeps the existing alphabetical order of the `dependencies` block (mongoose, nanoid, next, next-intl, react, react-dom, zod, zustand).
  </action>
  <verify>
    <automated>grep -q '"next-intl":' package.json &amp;&amp; bun install --frozen-lockfile</automated>
  </verify>
  <acceptance_criteria>
    - `grep -c '"next-intl":' package.json` returns >= 1
    - `node -e "console.log(require('./package.json').dependencies['next-intl'])"` prints a version starting with `^4.`
    - `bun install --frozen-lockfile` exits 0 (lockfile reflects the install)
    - `ls node_modules/next-intl/dist` returns at least one file (proof package is resolvable)
    - `grep -q '"@formatjs/intl-localematcher":' package.json` returns nothing (we did NOT add it as a direct dep)
  </acceptance_criteria>
  <done>
    next-intl appears in `dependencies` with `^4.11.1` (or compatible caret like `^4.12.x` if bun resolves the latest minor), `bun.lock` updated, no direct addition of localematcher/negotiator, no `@types/next-intl` package added, alphabetical order of `dependencies` preserved.
  </done>
</task>

<task type="auto">
  <name>Task 2: Add LOCALE_COOKIE + LOCALE_COOKIE_MAX_AGE constants</name>
  <files>src/constants/index.ts</files>
  <read_first>
    - src/constants/index.ts (current SESSION_STORAGE precedent)
    - src/constants/environments.ts (APP_NAME source)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md § D-01, D-02, D-10 (cookie naming + TTL + derivation pattern)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-PATTERNS.md § Constants Derived from APP_NAME (verbatim shape)
  </read_first>
  <action>
    Append two new exports to `src/constants/index.ts` per D-10. The file keeps its existing imports and SESSION_STORAGE/SESSION_EXPIRES_IN exports intact; only add the new lines after them. Required final shape:

    - `export const LOCALE_COOKIE = \`${APP_NAME}:locale\`;` (template literal, namespaced by APP_NAME, mirror del SESSION_STORAGE precedent — D-01).
    - `export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;` followed by the inline comment `// 1 año en seconds` to disambiguate the unit (Next 16 `cookies().set({ maxAge })` espera seconds; el precedent `SESSION_EXPIRES_IN` es ms — la unidad diverge a propósito).

    Identifiers en SCREAMING_SNAKE_CASE per project convention. Tabs/4-wide indent, semicolons, 180 col. No JSDoc — los nombres + comment inline ya transmiten intent (CONVENTIONS minimalism rule).
  </action>
  <verify>
    <automated>grep -q 'LOCALE_COOKIE = `${APP_NAME}:locale`' src/constants/index.ts &amp;&amp; grep -q 'LOCALE_COOKIE_MAX_AGE = 60 \* 60 \* 24 \* 365' src/constants/index.ts &amp;&amp; npx tsc --noEmit</automated>
  </verify>
  <acceptance_criteria>
    - `grep -c '^export const LOCALE_COOKIE = ' src/constants/index.ts` returns 1
    - `grep -c '^export const LOCALE_COOKIE_MAX_AGE = ' src/constants/index.ts` returns 1
    - `grep -c '// 1 año en seconds' src/constants/index.ts` returns 1
    - `grep -c '^export const SESSION_STORAGE' src/constants/index.ts` returns 1 (existing export untouched)
    - `grep -c '^export const SESSION_EXPIRES_IN' src/constants/index.ts` returns 1 (existing export untouched)
    - `npx tsc --noEmit` exits 0
    - `bun lint` exits 0
  </acceptance_criteria>
  <done>
    `LOCALE_COOKIE` and `LOCALE_COOKIE_MAX_AGE` are importable from `@/constants`, hold the documented values, do not mutate existing exports.
  </done>
</task>

<task type="auto">
  <name>Task 3: Scaffold src/modules/intl/ folder with barrel + interfaces placeholder</name>
  <files>src/modules/intl/index.ts, src/modules/intl/interfaces/index.ts</files>
  <read_first>
    - src/modules/AGENTS.md § Módulos de infraestructura (intl será 3er infra module después de database + session)
    - src/modules/database/interfaces/index.ts (`export {};` placeholder analog)
    - src/modules/database/index.ts (barrel analog with explicit named exports, NOT `export *`)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md § D-20, D-21, D-23 (module structure rationale)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-PATTERNS.md § Module Barrel Re-Export
  </read_first>
  <action>
    Create the directory `src/modules/intl/` and two files. The remaining subfolders (`server/`, `client/`, `constants/`, `helpers/`, `types/`) are created by later plans (03-03 to 03-12) — do NOT pre-create empty subfolders, ESLint and tsc will complain about unused module roots.

    1. `src/modules/intl/index.ts` — PLACEHOLDER barrel. Initial content is a single-line comment plus an empty export so the file parses while later plans populate it:

       ```ts
       // Public surface — populated by plans 03-03 (constants), 03-04..03-07 (helpers/queries),
       // 03-06 (setLocale action), 03-12 (LocaleSwitcher). Keeps the import path
       // `@/modules/intl` valid from day one (allows tests / dev imports to compile).
       export {};
       ```

       Do NOT export anything yet. Later plans will REPLACE this file's content with the real named-export barrel (D-21 final shape lists getLocale, setLocale, LocaleSwitcher, SupportedLocale, helpers). Leaving the placeholder explicit avoids the broken-import trap if a future plan forgets to land its export.

    2. `src/modules/intl/interfaces/index.ts` — mirror del analog (`src/modules/database/interfaces/index.ts:1`):

       ```ts
       export {};
       ```

       Placeholder per src/modules/AGENTS.md convention; Phase 5 puede usarlo para transport hooks (D-23).
  </action>
  <verify>
    <automated>test -f src/modules/intl/index.ts &amp;&amp; test -f src/modules/intl/interfaces/index.ts &amp;&amp; grep -q '^export {};$' src/modules/intl/interfaces/index.ts &amp;&amp; npx tsc --noEmit</automated>
  </verify>
  <acceptance_criteria>
    - `test -d src/modules/intl` exits 0
    - `test -f src/modules/intl/index.ts` exits 0
    - `test -f src/modules/intl/interfaces/index.ts` exits 0
    - `grep -c '^export {};$' src/modules/intl/interfaces/index.ts` returns 1 (verbatim placeholder)
    - `grep -c 'Public surface' src/modules/intl/index.ts` returns 1 (placeholder comment present)
    - No additional empty subfolders exist under `src/modules/intl/` (only `interfaces/` for now)
    - `npx tsc --noEmit` exits 0
    - `bun lint` exits 0
  </acceptance_criteria>
  <done>
    Module folder scaffold exists; placeholder barrel + interfaces file present; consumers can write `import {} from "@/modules/intl"` without resolution error.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| npm-registry → local | Untrusted dependency code lands in node_modules |
| build-time → runtime | Constants compiled into the bundle |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-03-01-01 | T (Tampering) | next-intl supply chain | accept | Pin caret `^4.11.1`; verified version against npm registry on 2026-05-25 (RESEARCH § Standard Stack). Future bumps reviewed before lockfile change. |
| T-03-01-02 | I (Info disclosure) | LOCALE_COOKIE name in client bundle | accept | Cookie NAME is public by design (every cookie is named in HTTP responses). Value is a 2-char locale code — no PII. APP_NAME prefix discloses brand which is already public. |
| T-03-01-03 | D (DoS) | next-intl bundle size impact | accept | next-intl 4 is ~50KB minified+gzipped per maintainer; on a dynamic-rendering template the cost is negligible. No mitigation needed. |
</threat_model>

<verification>
- `bun install --frozen-lockfile` exits 0
- `npx tsc --noEmit` exits 0
- `bun lint` exits 0
- No file under `src/modules/intl/` references next-intl yet (provider mount comes in plan 03-08; the placeholder barrel is intentionally empty)
- Existing `SESSION_STORAGE` / `SESSION_EXPIRES_IN` exports unchanged (regression check: `grep -c '^export const SESSION_' src/constants/index.ts` returns 2)
</verification>

<success_criteria>
- next-intl installed as `dependency` (not devDependency), version pin `^4.11.1` compatible
- `LOCALE_COOKIE` resolves to `${APP_NAME}:locale` at runtime, `LOCALE_COOKIE_MAX_AGE` resolves to `31536000` (1 year in seconds)
- `src/modules/intl/` exists with barrel + interfaces placeholders
- All existing tests / smoke checks pass: `bun run check:foundations` exits 0
- `bun build` exits 0 (proves the new constants + empty module don't break the build path)
</success_criteria>

<output>
After completion, create `.planning/phases/03-internationalization-cookie-based-no-url-routing/03-01-SUMMARY.md` documenting the next-intl version actually installed (post `bun add` resolution), confirmation that `bun.lock` was updated, and confirmation that `src/modules/intl/` is the third infra module in the codebase.
</output>
