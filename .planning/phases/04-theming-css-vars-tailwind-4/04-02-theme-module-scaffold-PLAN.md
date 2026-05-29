---
phase: 04-theming-css-vars-tailwind-4
plan: 02
type: execute
wave: 1
depends_on: []
files_modified:
  - src/modules/theme/constants/themes.ts
  - src/modules/theme/types/theme.ts
  - src/modules/theme/server/validator.ts
  - src/modules/theme/interfaces/index.ts
autonomous: true
requirements: [THEME-02]
tags: [theming, scaffold, zod, types]

must_haves:
  truths:
    - "`THEME_MODES` constant deep-equals `['light', 'dark', 'system']` and is exported from `@/modules/theme/constants/themes`"
    - "`DEFAULT_THEME` equals `'system'`"
    - "Literal union `ThemeMode` resolves to `'light' | 'dark' | 'system'` and is exported from both `constants/themes.ts` and the type re-export `types/theme.ts`"
    - "`SetThemeBody` zod schema rejects values not in `THEME_MODES` with the i18n key `errors.theme_invalid`"
    - "`SetThemeBody` type (derived via `z.input<typeof SetThemeBody>`) shares the same exported name as the schema"
    - "Covers CONTEXT decisions D-19 (mirror infra shape intl/database/session), D-20 (constants/themes.ts with THEME_MODES + DEFAULT_THEME + ThemeMode), D-21 (barrel public re-exports), D-22 (zero cross-imports to domain modules), D-23 (interfaces/ empty placeholder), D-24 (Logger naming `theme/server` / `theme/actions` / `theme/queries` / `theme/client`), D-25 (eslint.config.mjs theme already in infra list — read-only), D-32 (SetThemeBody validator shape), D-33 (validate failure → Exception INVALID_REQUEST_BODY 400 with `errors.theme_invalid`)"
  artifacts:
    - path: "src/modules/theme/constants/themes.ts"
      provides: "THEME_MODES tuple + ThemeMode literal union + DEFAULT_THEME"
      contains: 'THEME_MODES = ["light", "dark", "system"] as const'
    - path: "src/modules/theme/types/theme.ts"
      provides: "type re-export of ThemeMode from constants"
      contains: 'export type { ThemeMode } from "../constants/themes"'
    - path: "src/modules/theme/server/validator.ts"
      provides: "SetThemeBody zod schema + inferred type with same name"
      contains: 'z.enum(THEME_MODES, { message: "errors.theme_invalid" })'
    - path: "src/modules/theme/interfaces/index.ts"
      provides: "placeholder per src/modules/AGENTS.md per-module convention"
      contains: "export {};"
  key_links:
    - from: "src/modules/theme/server/validator.ts"
      to: "src/modules/theme/constants/themes.ts"
      via: "import { THEME_MODES } from ../constants/themes"
      pattern: 'import \{ THEME_MODES \} from "\.\./constants/themes"'
    - from: "src/modules/theme/types/theme.ts"
      to: "src/modules/theme/constants/themes.ts"
      via: "type re-export"
      pattern: 'export type \{ ThemeMode \} from "\.\./constants/themes"'
---

<objective>
Scaffold the theme module's static foundation: the `THEME_MODES` source-of-truth tuple (consumed by `SetThemeBody` validator, `<ThemeProvider />`, `<ThemeToggle />`, `<ThemeScript />`, Mongoose user schema, and `check-foundations.ts`), the `ThemeMode` literal union, the `DEFAULT_THEME` constant, the `SetThemeBody` zod validator with i18n message keys, and the empty `interfaces/index.ts` placeholder. Mirror of Phase 3's `src/modules/intl/{constants,types,server/validator,interfaces}` layout. Satisfies THEME-02 (scaffold pieces).

Purpose: Every later plan in Phase 4 depends on these symbols — Plan 04 (server queries/actions) imports `THEME_MODES`/`DEFAULT_THEME`/`ThemeMode`, Plan 05 (provider/hook/toggle) imports `THEME_MODES`/`ThemeMode`, Plan 06 (DBUser refactor) imports `THEME_MODES` for the Mongoose enum, Plan 08 (smoke check) asserts on the exported values. Shipping these first unblocks every subsequent wave.

Output:
- Module directory `src/modules/theme/` created with `constants/`, `types/`, `server/`, `interfaces/` subfolders.
- Four files: `constants/themes.ts`, `types/theme.ts`, `server/validator.ts`, `interfaces/index.ts`.
- No barrel `index.ts` yet (added in Plan 05 once provider/hook/toggle exist).
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/PROJECT.md
@.planning/ROADMAP.md
@.planning/STATE.md
@.planning/phases/04-theming-css-vars-tailwind-4/04-CONTEXT.md
@.planning/phases/04-theming-css-vars-tailwind-4/04-PATTERNS.md
@.planning/phases/04-theming-css-vars-tailwind-4/04-RESEARCH.md
@AGENTS.md
@src/modules/AGENTS.md

<interfaces>
<!-- Analog files from Phase 3 — executor mirrors their exact shape with theme renames -->

From src/modules/intl/constants/locales.ts (full file — analog for themes.ts):
```ts
/**
 * Source of truth de los locales soportados v1.
 *
 * `as const` permite reuso como tuple readonly (matcher, switcher) Y como enum runtime
 * para el schema de Mongoose (`enum: SUPPORTED_LOCALES` en users/model.ts — CONTEXT D-12).
 * Agregar un locale requiere sumar acá + crear messages/{locale}.json + un commit nada más.
 */
export const SUPPORTED_LOCALES = ["en", "es"] as const;

/**
 * Literal union derivada de SUPPORTED_LOCALES. Hoy: `"en" | "es"`.
 */
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

/**
 * Locale usado cuando el cookie está vacío, el Accept-Language no matchea, y `user.locale` es null (CONTEXT D-03 último fallback).
 */
export const DEFAULT_LOCALE: SupportedLocale = "en";
```

From src/modules/intl/server/validator.ts (full file — analog for theme/server/validator.ts):
```ts
import { z } from "zod";
import { SUPPORTED_LOCALES } from "../constants/locales";

export const SetLocaleBody = z.object({
    locale: z.enum(SUPPORTED_LOCALES, { message: "errors.locale_invalid" }),
});
export type SetLocaleBody = z.input<typeof SetLocaleBody>;
```

From src/modules/intl/types/locale.ts (full file — analog for theme/types/theme.ts):
```ts
export type { SupportedLocale } from "../constants/locales";
```
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Create constants/themes.ts and types/theme.ts</name>
  <files>src/modules/theme/constants/themes.ts, src/modules/theme/types/theme.ts</files>
  <read_first>
    - src/modules/intl/constants/locales.ts (analog — copy structure verbatim with renames)
    - src/modules/intl/types/locale.ts (analog — one-line type re-export)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-PATTERNS.md § "src/modules/theme/constants/themes.ts" lines 226-259 and § "src/modules/theme/types/theme.ts" lines 263-277
    - .planning/phases/04-theming-css-vars-tailwind-4/04-CONTEXT.md § D-20 (`THEME_MODES = ["light", "dark", "system"] as const`; `DEFAULT_THEME = "system"` because modern UX default respects OS)
    - AGENTS.md § "Estilo de código" (Tabs(4), printWidth 180, semicolons, Spanish JSDoc)
  </read_first>
  <action>
    Create `src/modules/theme/constants/themes.ts` with three exports in this order, mirroring the JSDoc Spanish style of locales.ts:
      1. `export const THEME_MODES = ["light", "dark", "system"] as const;` — JSDoc explains it's the source of truth, used as runtime enum for Mongoose schema (`THEME_MODES` consumed by `users/model.ts` in Plan 06 via `import { THEME_MODES } from "@/modules/theme/constants/themes"`).
      2. `export type ThemeMode = (typeof THEME_MODES)[number];` — JSDoc explains literal union derived from THEME_MODES.
      3. `export const DEFAULT_THEME: ThemeMode = "system";` — JSDoc explains chosen because modern user expects OS-respecting default (D-20). Explicit type annotation `: ThemeMode` (not just `= "system"`).
    Create `src/modules/theme/types/theme.ts` with exactly one line: `export type { ThemeMode } from "../constants/themes";` (no JSDoc — trivial re-export per established convention). The relative import `../constants/themes` (no extension) is intentional (TypeScript bundler resolution per tsconfig).
    Per D-20, D-24. Use tabs(4), semicolons, double-quoted strings — per .prettierrc.
  </action>
  <verify>
    <automated>test -f src/modules/theme/constants/themes.ts &amp;&amp; test -f src/modules/theme/types/theme.ts &amp;&amp; grep -E 'export const THEME_MODES = \["light", "dark", "system"\] as const;' src/modules/theme/constants/themes.ts &amp;&amp; grep -E 'export const DEFAULT_THEME: ThemeMode = "system";' src/modules/theme/constants/themes.ts &amp;&amp; grep -E 'export type ThemeMode = \(typeof THEME_MODES\)\[number\];' src/modules/theme/constants/themes.ts &amp;&amp; grep -E '^export type \{ ThemeMode \} from "\.\./constants/themes";$' src/modules/theme/types/theme.ts</automated>
  </verify>
  <acceptance_criteria>
    - File presence: `src/modules/theme/constants/themes.ts` exists and contains `export const THEME_MODES = ["light", "dark", "system"] as const;`
    - File presence: `src/modules/theme/constants/themes.ts` contains `export type ThemeMode = (typeof THEME_MODES)[number];`
    - File presence: `src/modules/theme/constants/themes.ts` contains `export const DEFAULT_THEME: ThemeMode = "system";` (with explicit `: ThemeMode` annotation)
    - File presence: `src/modules/theme/types/theme.ts` contains exactly `export type { ThemeMode } from "../constants/themes";`
    - Behavior: `bun -e 'import("./src/modules/theme/constants/themes.ts").then(m => { if (JSON.stringify(m.THEME_MODES) !== JSON.stringify(["light","dark","system"])) process.exit(1); if (m.DEFAULT_THEME !== "system") process.exit(1); console.log("OK"); })'` exits 0
    - Behavior: `bun build` completes without TypeScript errors related to these files
  </acceptance_criteria>
  <done>
    Two files exist with the three exports + one type re-export defined as specified; build passes; runtime values match `THEME_MODES === ["light","dark","system"]` and `DEFAULT_THEME === "system"`.
  </done>
</task>

<task type="auto">
  <name>Task 2: Create server/validator.ts and interfaces/index.ts placeholder</name>
  <files>src/modules/theme/server/validator.ts, src/modules/theme/interfaces/index.ts</files>
  <read_first>
    - src/modules/intl/server/validator.ts (analog — verbatim copy with renames)
    - src/modules/theme/constants/themes.ts (just created by Task 1 — confirm THEME_MODES export)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-PATTERNS.md § "src/modules/theme/server/validator.ts" lines 201-223 (verbatim adaptation)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-CONTEXT.md § D-32 (validator shape) + § D-33 (validation failure → `Exception("INVALID_REQUEST_BODY", 400, { details: { fields: { theme: "errors.theme_invalid" } } })` — that wiring lives in Plan 04's `setTheme`; the validator only contributes the i18n key)
    - AGENTS.md § "Validación con Zod" (schema and type share exact name; messages are i18n keys; type uses `z.input<typeof X>`)
  </read_first>
  <action>
    Create `src/modules/theme/server/validator.ts` mirroring `src/modules/intl/server/validator.ts:1-7` line-by-line with these renames:
      - `SUPPORTED_LOCALES` → `THEME_MODES`
      - `SetLocaleBody` → `SetThemeBody` (schema AND inferred type share the SAME name — Phase 3 / AGENTS.md convention)
      - object field `locale` → `theme`
      - i18n message key `"errors.locale_invalid"` → `"errors.theme_invalid"` (added to en.json + es.json in Plan 08)
    The file does NOT have `"use server"` directive (validator is consumed by both server actions and the future form-bridge; the analog locale validator also omits it).
    The import order is: `z` from `"zod"` first, then `THEME_MODES` from `"../constants/themes"` (relative path, no extension).
    Create `src/modules/theme/interfaces/index.ts` containing exactly one line: `export {};` — placeholder per `src/modules/AGENTS.md` per-module convention. Phase 4 does not populate this folder (D-23); the empty file satisfies the structural expectation.
  </action>
  <verify>
    <automated>test -f src/modules/theme/server/validator.ts &amp;&amp; test -f src/modules/theme/interfaces/index.ts &amp;&amp; grep -E 'export const SetThemeBody = z\.object' src/modules/theme/server/validator.ts &amp;&amp; grep -E 'theme: z\.enum\(THEME_MODES, \{ message: "errors\.theme_invalid" \}\)' src/modules/theme/server/validator.ts &amp;&amp; grep -E 'export type SetThemeBody = z\.input&lt;typeof SetThemeBody&gt;;' src/modules/theme/server/validator.ts &amp;&amp; grep -qE '^export \{\};$' src/modules/theme/interfaces/index.ts &amp;&amp; bun -e 'import("./src/modules/theme/server/validator.ts").then(async m => { const r1 = await m.SetThemeBody.safeParseAsync({ theme: "dark" }); if (!r1.success) process.exit(1); const r2 = await m.SetThemeBody.safeParseAsync({ theme: "invalid" }); if (r2.success) process.exit(1); const msg = r2.error.issues[0].message; if (msg !== "errors.theme_invalid") { console.error("bad message:", msg); process.exit(1); } console.log("OK"); })'</automated>
  </verify>
  <acceptance_criteria>
    - File presence: `src/modules/theme/server/validator.ts` contains `import { z } from "zod";` and `import { THEME_MODES } from "../constants/themes";`
    - File presence: `src/modules/theme/server/validator.ts` contains `export const SetThemeBody = z.object({ theme: z.enum(THEME_MODES, { message: "errors.theme_invalid" }) });` (exact identifiers; whitespace flexible)
    - File presence: `src/modules/theme/server/validator.ts` contains `export type SetThemeBody = z.input<typeof SetThemeBody>;`
    - File presence: `src/modules/theme/interfaces/index.ts` contains exactly `export {};`
    - Behavior: `SetThemeBody.safeParseAsync({ theme: "light" })` returns `{ success: true }`; same for `"dark"` and `"system"`
    - Behavior: `SetThemeBody.safeParseAsync({ theme: "invalid" })` returns `{ success: false }` with first issue message exactly `"errors.theme_invalid"` (i18n key, not a user-facing string)
    - Source assertion: validator file does NOT contain `"use server"` directive (mirror of intl validator)
  </acceptance_criteria>
  <done>
    Validator schema accepts `light|dark|system`, rejects everything else with the i18n key `errors.theme_invalid`; schema export name equals inferred type export name (`SetThemeBody`); placeholder `interfaces/index.ts` exists with `export {};`.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| client request → setTheme action (Plan 04) | The validator created here is the entry-point gate for any value entering the theme cookie write path. |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-04-01 | Tampering (cookie/value tampering) | `SetThemeBody` validator | mitigate | `z.enum(THEME_MODES, ...)` whitelists `["light", "dark", "system"]`; any other value fails parse and produces `Exception("INVALID_REQUEST_BODY", 400, { details: { fields: { theme: "errors.theme_invalid" } } })` in Plan 04's action handler. |
| T-04-04 | Tampering (`<html>` attribute injection via cookie) | `THEME_MODES` enum (defense layer 1 of 2; `getRequestTheme` in Plan 04 is layer 2) | mitigate | `THEME_MODES` is a `readonly` tuple consumed identically by validator, Mongoose schema (Plan 06), `getRequestTheme` cookie validation (Plan 04), and the inline script's `if (p==="light"||p==="dark")` check (Plan 05). One source of truth across all enforcement points. |
</threat_model>

<verification>
- `bun lint` passes (no boundary violations; no unused vars).
- `bun build` succeeds (TypeScript strict mode validates literal types).
- Directory structure exists: `src/modules/theme/{constants,types,server,interfaces}/`.
- `SetThemeBody` rejects `{ theme: "invalid" }`, `{ theme: 123 }`, `{ theme: null }`, `{ theme: undefined }`, `{ theme: "LIGHT" }` (uppercase — z.enum is case-sensitive per Phase 3 D-08 precedent).
- `SetThemeBody` accepts `{ theme: "light" }`, `{ theme: "dark" }`, `{ theme: "system" }`.
</verification>

<success_criteria>
- THEME-02 partially satisfied: scaffold for `constants/themes.ts` + `server/validator.ts` shipped per `src/modules/AGENTS.md` per-module structure.
- `THEME_MODES`, `ThemeMode`, `DEFAULT_THEME` exported and consumable by Plans 04, 05, 06, 08.
- `SetThemeBody` zod validator gates the `setTheme` action (Plan 04) with i18n-key error messages.
- Empty `interfaces/index.ts` placeholder honors `src/modules/AGENTS.md` per-module convention.
</success_criteria>

<output>
After completion, create `.planning/phases/04-theming-css-vars-tailwind-4/04-02-SUMMARY.md`
</output>
