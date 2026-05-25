---
phase: 03-internationalization-cookie-based-no-url-routing
plan: 02
type: execute
wave: 1
depends_on: [01]
files_modified:
  - src/modules/intl/constants/locales.ts
  - src/modules/intl/types/locale.ts
autonomous: true
requirements: [I18N-02]

must_haves:
  truths:
    - "SUPPORTED_LOCALES es un readonly tuple en runtime con valores [\"en\", \"es\"]"
    - "SupportedLocale es una literal union TypeScript inferida del tuple"
    - "DEFAULT_LOCALE es \"en\" y typed como SupportedLocale"
    - "Los consumers pueden hacer `import { SupportedLocale } from \"@/modules/intl/types/locale\"`"
  artifacts:
    - path: "src/modules/intl/constants/locales.ts"
      provides: "SUPPORTED_LOCALES + DEFAULT_LOCALE + SupportedLocale (runtime constant + TS type)"
      exports: ["SUPPORTED_LOCALES", "DEFAULT_LOCALE", "SupportedLocale"]
    - path: "src/modules/intl/types/locale.ts"
      provides: "Re-export del tipo SupportedLocale para consumers que solo necesitan el tipo"
      exports: ["SupportedLocale"]
  key_links:
    - from: "src/modules/intl/types/locale.ts"
      to: "src/modules/intl/constants/locales.ts"
      via: "type re-export"
      pattern: "export type \\{ SupportedLocale \\}"
---

<objective>
Crear el source-of-truth de los locales soportados (runtime tuple + TS type + default) y el type re-export que consumen el resto de archivos del módulo.

Purpose: Estos tres símbolos son load-bearing para casi toda Phase 3 — el matcher (03-04), las queries (03-05), el validator (03-06), los formatters (03-07), la schema extension de DBUser (03-11) y los catálogos (03-09) los consumen. Aterrizar primero permite que todas las plans subsecuentes importen sin tener que stub-ear.
Output:
- `src/modules/intl/constants/locales.ts` con `SUPPORTED_LOCALES`, `SupportedLocale`, `DEFAULT_LOCALE`.
- `src/modules/intl/types/locale.ts` re-exportando el type.
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md
@.planning/phases/03-internationalization-cookie-based-no-url-routing/03-RESEARCH.md
@.planning/phases/03-internationalization-cookie-based-no-url-routing/03-PATTERNS.md
@AGENTS.md
@src/modules/AGENTS.md
@src/modules/database/constants/nanoid.ts
@src/modules/session/types/user.ts

<interfaces>
<!-- Analog precedents extracted from the codebase. -->

From src/modules/database/constants/nanoid.ts (role-match analog: module-local SCREAMING_SNAKE constant + JSDoc en español):
```ts
/**
 * Tamaño del `uid` público generado por `nanoid()`.
 *
 * 12 chars × alfabeto URL-safe (64 chars) ≈ 72 bits de entropía.
 * ...
 */
export const NANOID_SIZE = 12;
```

From src/modules/session/types/user.ts (analog: leanest type-only module — re-export pattern):
```ts
import type { DBUser } from "@/modules/database/users/types";

export type User = Omit<DBUser, "password">;
```

<!-- Phase 3 D-09 + D-11 verbatim shape to implement. -->
```ts
// src/modules/intl/constants/locales.ts
export const SUPPORTED_LOCALES = ["en", "es"] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: SupportedLocale = "en";

// src/modules/intl/types/locale.ts
export type { SupportedLocale } from "../constants/locales";
```
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Create src/modules/intl/constants/locales.ts</name>
  <files>src/modules/intl/constants/locales.ts</files>
  <read_first>
    - src/modules/database/constants/nanoid.ts (analog: SCREAMING_SNAKE + JSDoc en español + ts comment-as-unit)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md § D-09, D-12 (verbatim shape + "as const" rationale for Mongoose enum reuse)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-PATTERNS.md § `src/modules/intl/constants/locales.ts`
  </read_first>
  <action>
    Create the file containing exactly three exports in this order:

    1. `SUPPORTED_LOCALES` — `["en", "es"] as const`. Precede con JSDoc en español de 2-3 líneas que explique: "Source of truth de los locales soportados v1. `as const` permite reuso como tuple readonly (matcher, switcher) Y como enum runtime para Mongoose schema (`enum: SUPPORTED_LOCALES` en users/model.ts). Agregar un locale requiere sumar acá + crear messages/{locale}.json + un commit nada más."
    2. `SupportedLocale` — `(typeof SUPPORTED_LOCALES)[number]`. JSDoc 1 línea: "Literal union derivada de SUPPORTED_LOCALES. Hoy: 'en' | 'es'."
    3. `DEFAULT_LOCALE` — `"en"` annotated as `SupportedLocale`. JSDoc 1 línea: "Locale usado cuando el cookie está vacío, el Accept-Language no matchea, y `user.locale` es null (CONTEXT D-03 último fallback)."

    Conventions (verified against analog `nanoid.ts` + CONVENTIONS.md):
    - Tabs/4-wide indent
    - 180 col
    - Semicolons
    - Named exports only
    - JSDoc en español
    - File header NOT required (analog has no top-of-file comment beyond the per-export JSDoc)
    - No imports needed — this file is a leaf.
  </action>
  <verify>
    <automated>test -f src/modules/intl/constants/locales.ts &amp;&amp; grep -q 'SUPPORTED_LOCALES = \["en", "es"\] as const' src/modules/intl/constants/locales.ts &amp;&amp; grep -q 'export type SupportedLocale' src/modules/intl/constants/locales.ts &amp;&amp; grep -q 'DEFAULT_LOCALE: SupportedLocale = "en"' src/modules/intl/constants/locales.ts &amp;&amp; npx tsc --noEmit</automated>
  </verify>
  <acceptance_criteria>
    - `grep -c '^export const SUPPORTED_LOCALES' src/modules/intl/constants/locales.ts` returns 1
    - `grep -c '^export type SupportedLocale' src/modules/intl/constants/locales.ts` returns 1
    - `grep -c '^export const DEFAULT_LOCALE' src/modules/intl/constants/locales.ts` returns 1
    - `grep -c ' as const' src/modules/intl/constants/locales.ts` returns 1 (proves readonly tuple syntax)
    - `node -e "const m = require('./src/modules/intl/constants/locales.ts'); console.log(m.SUPPORTED_LOCALES)"` is NOT used (requires bun) — instead: `bun -e "import { SUPPORTED_LOCALES, DEFAULT_LOCALE } from './src/modules/intl/constants/locales'; if (SUPPORTED_LOCALES.length !== 2 || SUPPORTED_LOCALES[0] !== 'en' || SUPPORTED_LOCALES[1] !== 'es' || DEFAULT_LOCALE !== 'en') process.exit(1)"` exits 0
    - `npx tsc --noEmit` exits 0
    - `bun lint` exits 0
    - File contains 3 separate JSDoc blocks (one per export): `grep -c '^/\*\*' src/modules/intl/constants/locales.ts` returns 3
  </acceptance_criteria>
  <done>
    File exports the three symbols with the documented runtime + type shape; can be imported by both TS types (`SupportedLocale`) and runtime code (`SUPPORTED_LOCALES`, `DEFAULT_LOCALE`).
  </done>
</task>

<task type="auto">
  <name>Task 2: Create src/modules/intl/types/locale.ts (type re-export)</name>
  <files>src/modules/intl/types/locale.ts</files>
  <read_first>
    - src/modules/intl/constants/locales.ts (the source-of-truth file created in Task 1)
    - src/modules/session/types/user.ts (leanest type-only module analog)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md § D-11 (rationale: consumers que solo necesitan el tipo importan desde `types/locale.ts` para no traer el runtime constant)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-PATTERNS.md § `src/modules/intl/types/locale.ts`
  </read_first>
  <action>
    Create the file with a single export (verbatim from D-11 and PATTERNS):

    ```ts
    export type { SupportedLocale } from "../constants/locales";
    ```

    Use `export type { ... }` (not `export { ... }`) so the import is erased at runtime (type-only re-export — does NOT pull the runtime `SUPPORTED_LOCALES` tuple into the consumer's bundle when only the type is needed). No JSDoc required — the export name conveys intent.

    Pure relative import (`../constants/locales`) — analog `src/modules/session/types/user.ts` uses `@/...` alias because it crosses modules; within the same module use relative paths per CONVENTIONS.md.
  </action>
  <verify>
    <automated>test -f src/modules/intl/types/locale.ts &amp;&amp; grep -q 'export type { SupportedLocale } from "../constants/locales"' src/modules/intl/types/locale.ts &amp;&amp; npx tsc --noEmit</automated>
  </verify>
  <acceptance_criteria>
    - `wc -l src/modules/intl/types/locale.ts` shows 1 line (single re-export, no JSDoc, no blank trailing line beyond the editor default)
    - `grep -c '^export type { SupportedLocale }' src/modules/intl/types/locale.ts` returns 1
    - `grep -c 'from "../constants/locales"' src/modules/intl/types/locale.ts` returns 1 (relative import within the module, NOT `@/...`)
    - `npx tsc --noEmit` exits 0
    - `bun lint` exits 0
  </acceptance_criteria>
  <done>
    `SupportedLocale` is importable from `@/modules/intl/types/locale` as a type-only re-export. Runtime tree-shake friendly: consuming `import type { SupportedLocale } from "@/modules/intl/types/locale"` does not pull `SUPPORTED_LOCALES` into the bundle.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| build-time → runtime | `SUPPORTED_LOCALES` becomes a literal in compiled JS |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-03-02-01 | T (Tampering) | SUPPORTED_LOCALES tuple | accept | The tuple is build-time static. To extend (add a locale), a developer must edit this file + create `messages/{locale}.json` + commit. No runtime/external input path. |
| T-03-02-02 | I (Info disclosure) | DEFAULT_LOCALE value | accept | Public — the default locale is observable in HTTP responses (`Set-Cookie`, `<html lang>`) regardless of where it's defined. |
</threat_model>

<verification>
- `npx tsc --noEmit` exits 0
- `bun lint` exits 0
- `bun -e "import { SUPPORTED_LOCALES, DEFAULT_LOCALE } from './src/modules/intl/constants/locales'; if (!Array.isArray(SUPPORTED_LOCALES)) throw new Error('not array')"` exits 0 (runtime emit verified — guards against the Phase 1 `declare enum` regression)
- `grep -rn 'SUPPORTED_LOCALES' src/modules/intl/` returns the constants file only (no other consumer yet — that comes in later plans)
</verification>

<success_criteria>
- `SUPPORTED_LOCALES` is a runtime readonly tuple `["en", "es"]`
- `SupportedLocale` resolves to `"en" | "es"` (verifiable by intentionally typing a wrong value: `const x: SupportedLocale = "fr"` would fail tsc — out-of-scope check; covered indirectly when downstream plans use the type)
- `DEFAULT_LOCALE === "en"` at runtime
- Module evaluation has no side effects (file body is pure declaration)
- `bun build` exits 0
</success_criteria>

<output>
After completion, create `.planning/phases/03-internationalization-cookie-based-no-url-routing/03-02-SUMMARY.md` listing the three exported symbols, their types/runtime values, and the fact that `intl/types/locale.ts` is a type-only re-export (no runtime emit). Document that any plan that needs only the type should prefer `@/modules/intl/types/locale` to keep tree-shake clean.
</output>
