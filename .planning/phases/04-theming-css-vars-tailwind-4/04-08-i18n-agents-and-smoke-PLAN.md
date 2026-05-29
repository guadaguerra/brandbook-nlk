---
phase: 04-theming-css-vars-tailwind-4
plan: 08
type: execute
wave: 5
depends_on: [04-01, 04-02, 04-03, 04-05, 04-06, 04-07]
files_modified:
  - src/modules/intl/locales/en.json
  - src/modules/intl/locales/es.json
  - AGENTS.md
  - scripts/check-foundations.ts
autonomous: true
requirements: [THEME-01, THEME-02, THEME-04, THEME-05]
tags: [theming, i18n, docs, smoke, validation]

must_haves:
  truths:
    - "en.json contains `errors.theme_invalid` = \"Invalid theme\""
    - "en.json contains `settings.theme.title` = \"Theme\", `settings.theme.light` = \"Light\", `settings.theme.dark` = \"Dark\", `settings.theme.system` = \"System\""
    - "es.json mirrors en.json key shape exactly with Spanish translations (Tema inválido, Tema, Claro, Oscuro, Sistema)"
    - "en.json and es.json have identical key sets when flattened (deep parity enforced by check-foundations.ts)"
    - "AGENTS.md contains a 'theming' section documenting tokens (@theme inline, brand scale, flat feedback/surface, danger naming, oklch), the cookie pattern (${APP_NAME}:theme, light|dark|system, 1-year TTL), the SSR pattern (<html data-theme> + <ThemeScript />), the module pattern (getTheme server / useTheme client), the DBUser shape (preferences.{locale,theme}), and the rejected anti-patterns (no tailwind.config.js, no next-themes, no .dark class)"
    - "scripts/check-foundations.ts asserts: THEME_STORAGE === `${APP_NAME}:theme`, THEME_STORAGE_MAX_AGE === 60*60*24*365, THEME_MODES deep-equals [\"light\",\"dark\",\"system\"], DEFAULT_THEME === \"system\", all Plan 05 barrel exports resolve, globals.css contains @theme inline + [data-theme=\"dark\"], no tailwind.config.{js,ts,mjs} exists, no next-themes import in src/ or package.json, environments.ts does not contain THEME_STORAGE, setLocale source contains 'preferences.locale' dot-notation, getUserLocale source contains preferences?.locale, SetThemeBody.safeParse({theme:'invalid'}) returns success=false with errors.theme_invalid"
    - "scripts/check-foundations.ts asserts that en.json and es.json contain the new keys errors.theme_invalid + settings.theme.{title,light,dark,system}"
    - "Covers CONTEXT decisions D-53 (errors.theme_invalid added to en/es with `Invalid theme` / `Tema inválido`), D-54 (settings.theme.{title,light,dark,system} subnamespace en/es), D-55 (type-safety auto via src/types/intl.d.ts IntlMessages augmentation — new keys autocompletado in useTranslations), D-56 (AGENTS.md theming section: tokens, naming, cookie, SSR, module pattern, DBUser shape, anti-patterns no-tailwind-config / no-next-themes / no-.dark-class)"
  artifacts:
    - path: "src/modules/intl/locales/en.json"
      provides: "en catalog with new theme keys"
      contains: "theme_invalid"
      contains_also: "theme"
    - path: "src/modules/intl/locales/es.json"
      provides: "es catalog mirrors en with Spanish translations"
      contains: "Tema inválido"
    - path: "AGENTS.md"
      provides: "documentation of theming conventions"
      contains: "@theme inline"
    - path: "scripts/check-foundations.ts"
      provides: "Phase 4 invariants asserted at boot"
      contains: "THEME_STORAGE"
  key_links:
    - from: "scripts/check-foundations.ts"
      to: "src/modules/theme"
      via: "import { THEME_MODES, DEFAULT_THEME, ThemeProvider, ThemeScript, ThemeToggle, useTheme, getTheme, setTheme } from @/modules/theme"
      pattern: 'from "@/modules/theme/constants/themes"'
    - from: "scripts/check-foundations.ts"
      to: "src/constants/index.ts"
      via: "import { THEME_STORAGE, THEME_STORAGE_MAX_AGE } from @/constants"
      pattern: 'THEME_STORAGE'
---

<objective>
Close Phase 4 with three coupled docs/validation deliverables: (1) extend the i18n catalogs `en.json` and `es.json` with the 5 new keys consumed by `<ThemeToggle />` and the `setTheme` validator (`errors.theme_invalid`, `settings.theme.{title,light,dark,system}`); (2) extend `AGENTS.md` with a "theming" subsection documenting every convention the template establishes for theme work (tokens, cookie, SSR, module shape, DBUser subdoc, anti-patterns); (3) extend `scripts/check-foundations.ts` with the Phase 4 invariants enumerated in VALIDATION.md so the Bun smoke-test catches regressions on every plan commit. Satisfies THEME-01 (smoke gate), THEME-02 (smoke gate), THEME-04 (i18n labels), THEME-05 (smoke gate + AGENTS.md documentation of THEME_STORAGE constant).

Purpose: Phase 4's manual UAT covers the visual flicker behavior (THEME-03), but every other invariant — module structure, constant values, file presence, env stub removal, dot-notation refactor, i18n key parity — must be automatable for ongoing audit-by-inspection. `check-foundations.ts` is the existing Bun smoke harness from Phase 1 (extended in Phase 2 and Phase 3); Phase 4 extends it again with the assertions in VALIDATION.md § Wave 0. `AGENTS.md` extension makes the template self-documenting so future AI/human contributors can re-derive the patterns. The i18n keys are required by `<ThemeToggle />` (Plan 05) for `useTranslations("settings.theme")` calls; without them the toggle would render empty option labels.

Output:
- `src/modules/intl/locales/en.json` — `errors.theme_invalid` and `settings.theme.{title,light,dark,system}` added (5 keys).
- `src/modules/intl/locales/es.json` — same 5 keys with Spanish translations.
- `AGENTS.md` — new "i18n"-sibling subsection "theming" documenting the Phase 4 conventions.
- `scripts/check-foundations.ts` — Phase 4 invariant assertions appended at the end of the existing Phase 3 block.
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
@.planning/phases/04-theming-css-vars-tailwind-4/04-VALIDATION.md
@AGENTS.md

<interfaces>
<!-- Phase 3 analog catalogs — executor extends them with the 5 new theme keys -->

From src/modules/intl/locales/en.json (current — relevant snippets):
```json
{
    "errors": {
        "internal": "Something went wrong, please try again",
        "locale_invalid": "Invalid locale"
    },
    "settings": {
        "language": {
            "title": "Language"
        }
    }
}
```

From src/modules/intl/locales/es.json (current — relevant snippets):
```json
{
    "errors": {
        "internal": "Algo salió mal, intentá de nuevo",
        "locale_invalid": "Idioma inválido"
    },
    "settings": {
        "language": {
            "title": "Idioma"
        }
    }
}
```

From AGENTS.md (existing i18n section, ~lines 200-280 — Phase 3 documentation): "next-intl 4, cookie-based" subsection follows the "Validación con Zod" section and precedes "Errores". The new "theming" subsection goes AFTER the i18n section, mirroring the structural pattern (a `### theming` heading + structure/decisions/patterns/anti-patterns subsections in Spanish).

scripts/check-foundations.ts is a Bun-runner smoke script (existing from Phase 1, extended in Phases 2 + 3). The Phase 3 assertions at lines 184-192 + 222-232 (LOCALE_COOKIE, SUPPORTED_LOCALES, catalog parity) are the analog pattern.
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Extend en.json + es.json with new theme i18n keys</name>
  <files>src/modules/intl/locales/en.json, src/modules/intl/locales/es.json</files>
  <read_first>
    - src/modules/intl/locales/en.json (current full file — preserve all existing keys; add 5 new keys)
    - src/modules/intl/locales/es.json (current full file — same shape, add Spanish translations)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-PATTERNS.md § "src/modules/intl/locales/en.json + es.json" lines 742-802 (verbatim additions + parity invariant)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-CONTEXT.md § D-53 (errors.theme_invalid: en "Invalid theme" / es "Tema inválido"), § D-54 (settings.theme.{title,light,dark,system}: en Theme/Light/Dark/System; es Tema/Claro/Oscuro/Sistema), § D-55 (type-safety auto via Phase 3's `src/types/intl.d.ts` augmentation — no extra typing work)
  </read_first>
  <action>
    Edit `src/modules/intl/locales/en.json`:
    1. Inside the `errors` object, after `"locale_invalid": "Invalid locale"`, add `"theme_invalid": "Invalid theme"`. JSON requires trailing-comma discipline — verify the closing `}` of `errors` follows the new line and that `"locale_invalid"` retains its trailing comma.
    2. Inside the `settings` object, after the existing `"language": { "title": "Language" }`, add a sibling `"theme"` object: `"theme": { "title": "Theme", "light": "Light", "dark": "Dark", "system": "System" }`. Preserve the closing brace of `settings`.

    Edit `src/modules/intl/locales/es.json`:
    1. Inside the `errors` object, after `"locale_invalid": "Idioma inválido"`, add `"theme_invalid": "Tema inválido"`.
    2. Inside the `settings` object, after `"language": { "title": "Idioma" }`, add `"theme": { "title": "Tema", "light": "Claro", "dark": "Oscuro", "system": "Sistema" }`.

    Both files MUST have identical key shape after the edits (D-55 + check-foundations.ts:222-229 enforces deep parity by flattening and string-comparing the sorted key list). The values differ; the structure must match exactly.

    Preserve tabs(4) indentation per .prettierrc, no trailing whitespace, single final newline.
  </action>
  <verify>
    <automated>node -e 'const en = require("./src/modules/intl/locales/en.json"); const es = require("./src/modules/intl/locales/es.json"); if (en.errors.theme_invalid !== "Invalid theme") process.exit(1); if (es.errors.theme_invalid !== "Tema inválido") process.exit(1); if (en.settings.theme.title !== "Theme") process.exit(1); if (en.settings.theme.light !== "Light") process.exit(1); if (en.settings.theme.dark !== "Dark") process.exit(1); if (en.settings.theme.system !== "System") process.exit(1); if (es.settings.theme.title !== "Tema") process.exit(1); if (es.settings.theme.light !== "Claro") process.exit(1); if (es.settings.theme.dark !== "Oscuro") process.exit(1); if (es.settings.theme.system !== "Sistema") process.exit(1); const flat = (o, p="") =&gt; Object.keys(o).flatMap(k =&gt; typeof o[k] === "object" ? flat(o[k], p+k+".") : [p+k]); const ek = flat(en).sort(); const sk = flat(es).sort(); if (JSON.stringify(ek) !== JSON.stringify(sk)) { console.error("parity mismatch:", ek, sk); process.exit(1); } console.log("OK");'</automated>
  </verify>
  <acceptance_criteria>
    - Source assertion: en.json contains `"theme_invalid": "Invalid theme"` inside the `errors` object
    - Source assertion: en.json contains a `"theme"` object inside `settings` with keys `title` ("Theme"), `light` ("Light"), `dark` ("Dark"), `system` ("System")
    - Source assertion: es.json contains `"theme_invalid": "Tema inválido"` inside `errors`
    - Source assertion: es.json contains a `"theme"` object inside `settings` with keys `title` ("Tema"), `light` ("Claro"), `dark` ("Oscuro"), `system` ("Sistema")
    - Source assertion: en.json and es.json have identical flattened key sets (sorted deep keys deep-equal)
    - Source retention: every previously existing key in both catalogs is preserved (no auth/db/ui/errors.internal/settings.language deletions)
    - Behavior: both files parse as valid JSON; `bun build` succeeds (next-intl picks up the new keys at compile time)
    - Behavior: `useTranslations("settings.theme").t("light")` resolves correctly when invoked from `<ThemeToggle />` in dev mode
  </acceptance_criteria>
  <done>
    Both catalogs carry the 5 new keys with deep parity preserved; `<ThemeToggle />` renders translated option labels (Light/Dark/System or Claro/Oscuro/Sistema depending on active locale).
  </done>
</task>

<task type="auto">
  <name>Task 2: Extend AGENTS.md with the "theming" subsection</name>
  <files>AGENTS.md</files>
  <read_first>
    - AGENTS.md (current file — locate the "i18n" subsection that ends before "Errores"; the new "theming" subsection mirrors the i18n structure and goes after it)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-CONTEXT.md § D-56 (full content checklist: tokens, naming, dark = data-theme (no .dark), cookie name + values + TTL, SSR pattern, module pattern, DBUser subdoc, anti-patterns)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-PATTERNS.md (structural mirror of how Phase 3 added the i18n section after Plan 03-12)
  </read_first>
  <action>
    Insert a new subsection in `AGENTS.md` after the existing "i18n (next-intl 4, cookie-based)" subsection (the new section appears BEFORE "Errores"). Use the exact section header `### Theming (CSS vars + Tailwind 4)` (sibling-level of "i18n"). Write the content in Spanish per AGENTS.md style. Per D-56, the section MUST document:

    1. **Sistema de tokens**: `@theme inline` block en `src/app/globals.css`; brand scale `50..950` para primary/secondary/accent; flat para feedback (success/warning/danger/info) + sus `*-foreground`; flat para surface (background/foreground/muted/border/ring/card/popover) + sus `*-foreground`. Naming: `danger` (NO `destructive`). Color format: `oklch(L C H)` (Tailwind 4 idiomatic).
    2. **Dark mode strategy**: `[data-theme="dark"]` selector. NO `.dark` class. NO `@media (prefers-color-scheme: dark)` cascade — el inline script resuelve `system`.
    3. **Cookie**: nombre `${APP_NAME}:theme`, valores `"light" | "dark" | "system"`, TTL 1 año, attrs `{ httpOnly: false, sameSite: "lax", secure: NODE_ENV === "production", path: "/" }`. Mirror del precedent Phase 3 `LOCALE_COOKIE`.
    4. **SSR pattern**: en `src/app/layout.tsx`, `await getTheme()` resuelve preferencia; `<html data-theme={theme !== "system" ? theme : undefined}>` (omite el attr cuando es `"system"` para evitar hydration mismatch); `<ThemeScript />` (server component) renderea inline `<script>` en `<head>` que resuelve `system` antes del primer paint (matchMedia + cookie regex + setAttribute).
    5. **Patrones server / client**: `getTheme()`, `getUserTheme()`, `getRequestTheme()` para server; `useTheme()` cliente devuelve `{ theme, resolvedTheme, systemTheme, setTheme }`. `setTheme` server action espeja `setLocale`: validate → cookie write → opportunistic `db.Users.findOneAndUpdate({ uid }, { "preferences.theme": data.theme })` (dot-notation) → `revalidatePath("/", "layout")`.
    6. **DBUser shape**: `preferences?: { locale?, theme? }` subdoc Mongo-idiomatic (NO flat `user.locale`/`user.theme`). Writes usan dot-notation (`"preferences.locale"`, `"preferences.theme"`) para evitar clobbering atómico entre setLocale/setTheme.
    7. **Anti-patterns**: NO `tailwind.config.js` (Tailwind 4 es CSS-first). NO `next-themes` (vendor lock-in mínimo + custom impl). NO clase `.dark`. NO `@media (prefers-color-scheme: dark)` cascade (script resuelve). NO `process.env` fuera de `src/constants/environments.ts`. NO replace del subdoc `preferences` completo via `{ preferences: { ... } }` (rompe sibling).

    Format: Spanish prose + minimal bullet lists, mirror the i18n section's verbose-but-scannable style. Keep section terse — under ~80 lines.

    Do NOT modify any other section of AGENTS.md. Do NOT touch the "Checklist antes de mandar código" list (the existing checklist line about `process.env` already covers theme; no new line needed). Do NOT delete or shorten the i18n section.
  </action>
  <verify>
    <automated>grep -qE '^### Theming' AGENTS.md &amp;&amp; grep -q '@theme inline' AGENTS.md &amp;&amp; grep -q 'data-theme="dark"' AGENTS.md &amp;&amp; grep -q '${APP_NAME}:theme' AGENTS.md &amp;&amp; grep -q 'ThemeScript' AGENTS.md &amp;&amp; grep -q 'getTheme' AGENTS.md &amp;&amp; grep -q 'useTheme' AGENTS.md &amp;&amp; grep -q 'preferences.theme' AGENTS.md &amp;&amp; grep -q 'preferences.locale' AGENTS.md &amp;&amp; grep -q 'danger' AGENTS.md &amp;&amp; ! grep -qE '`destructive`' AGENTS.md &amp;&amp; grep -q 'next-themes' AGENTS.md &amp;&amp; grep -q 'oklch' AGENTS.md</automated>
  </verify>
  <acceptance_criteria>
    - Source assertion: AGENTS.md contains a `### Theming` heading (or equivalent sibling-level "theming" section header)
    - Source assertion: section mentions `@theme inline`, the `[data-theme="dark"]` strategy, the cookie name `${APP_NAME}:theme`, the SSR pattern (`ThemeScript`), the server query (`getTheme`), the client hook (`useTheme`), the DBUser subdoc path (`preferences.theme`, `preferences.locale`), the naming `danger`, the rejection of `next-themes`, and the `oklch` color format
    - Source removal: section does NOT recommend `destructive` as an alias for `danger`
    - Source retention: every prior AGENTS.md section (Stack, Estructura, Routing, Patrones obligatorios — including the existing "i18n" subsection, "Errores", "Logging", "Acceso a datos", "Module boundaries", "Estilo de código", "Checklist") preserved in full
    - Behavior: AGENTS.md is well-formed Markdown (no broken heading hierarchy; no half-closed code fences)
    - Behavior: `bun build` / `bun lint` unaffected (AGENTS.md is doc-only)
  </acceptance_criteria>
  <done>
    AGENTS.md has a new "theming" subsection in Spanish documenting tokens, cookie, SSR, module pattern, DBUser subdoc, and anti-patterns per D-56; existing sections untouched.
  </done>
</task>

<task type="auto">
  <name>Task 3: Extend scripts/check-foundations.ts with Phase 4 invariants</name>
  <files>scripts/check-foundations.ts</files>
  <read_first>
    - scripts/check-foundations.ts (current file — locate the Phase 3 assertions block to append after; existing assertions at lines 184-192 cover LOCALE_COOKIE + SUPPORTED_LOCALES, lines 222-232 cover catalog parity)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-PATTERNS.md § "scripts/check-foundations.ts (EXTEND)" lines 912-972 (Phase 4 additions snippet — assertion bodies verbatim)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-VALIDATION.md § "Wave 0 Requirements" lines 60-74 (full list of assertions Phase 4 ships)
    - src/constants/index.ts (Plan 01 — `THEME_STORAGE`, `THEME_STORAGE_MAX_AGE`)
    - src/modules/theme/constants/themes.ts (Plan 02 — `THEME_MODES`, `DEFAULT_THEME`)
    - src/modules/theme/index.ts (Plan 05 — barrel exports list)
    - src/app/globals.css (Plan 03 — `@theme inline` + `[data-theme="dark"]` blocks)
    - src/modules/intl/server/actions.ts (Plan 06 — dot-notation `"preferences.locale"`)
    - src/modules/intl/server/queries.ts (Plan 06 — `auth?.user.preferences?.locale` TODO)
    - src/modules/theme/server/validator.ts (Plan 02 — `SetThemeBody` schema)
  </read_first>
  <action>
    Edit `scripts/check-foundations.ts` to APPEND Phase 4 invariants AFTER the existing Phase 3 assertions block. Do NOT remove or modify any Phase 1/2/3 assertion. Add the following imports near the top of the file (alongside the existing Phase 3 imports):

      - `import { THEME_STORAGE, THEME_STORAGE_MAX_AGE } from "@/constants";`
      - `import { THEME_MODES, DEFAULT_THEME } from "@/modules/theme/constants/themes";`
      - `import { ThemeProvider, ThemeScript, ThemeToggle, useTheme, getTheme, getUserTheme, getRequestTheme, setTheme } from "@/modules/theme";` — note: importing TS module gives compile-time check. For runtime resolution check, the assertions below use `typeof X === "function"` / presence checks.
      - `import { SetThemeBody } from "@/modules/theme/server/validator";`

    Add the following Phase 4 assertions in a clearly-labeled block, mirroring the Phase 3 assertion style at lines 184-192:

    1. `assert(typeof THEME_STORAGE === "string" && THEME_STORAGE.endsWith(":theme"), "Phase 4 (D-10) — THEME_STORAGE derivado de APP_NAME y termina en :theme");`
    2. `assert(typeof THEME_STORAGE_MAX_AGE === "number" && THEME_STORAGE_MAX_AGE === 60 * 60 * 24 * 365, "Phase 4 (D-10) — THEME_STORAGE_MAX_AGE === 1 año en seconds");`
    3. `assert(Array.isArray(THEME_MODES) && THEME_MODES.length === 3, "Phase 4 (D-20) — THEME_MODES tiene 3 modos");`
    4. `assert((THEME_MODES as readonly string[]).includes("light") && (THEME_MODES as readonly string[]).includes("dark") && (THEME_MODES as readonly string[]).includes("system"), "Phase 4 (D-20) — THEME_MODES contiene light, dark, system");`
    5. `assert(DEFAULT_THEME === "system", "Phase 4 (D-20) — DEFAULT_THEME === 'system'");`
    6. Barrel export presence — each of the symbols `ThemeProvider`, `ThemeScript`, `ThemeToggle`, `useTheme`, `getTheme`, `getUserTheme`, `getRequestTheme`, `setTheme` is `typeof X === "function"` (since imports above resolve, this also catches missing barrel re-exports at compile time): `assert(typeof getTheme === "function" && typeof setTheme === "function" && typeof useTheme === "function" && typeof ThemeProvider === "function" && typeof ThemeScript === "function" && typeof ThemeToggle === "function" && typeof getUserTheme === "function" && typeof getRequestTheme === "function", "Phase 4 (D-21) — @/modules/theme barrel expone getTheme/setTheme/useTheme/ThemeProvider/ThemeScript/ThemeToggle/getUserTheme/getRequestTheme");`

    7. `globals.css` content assertion. Use `await Bun.file("src/app/globals.css").text()` (or `fs.readFileSync`) to read and grep:
        - `assert(/@theme inline\s*\{/.test(css), "Phase 4 (THEME-01, D-09) — globals.css contiene bloque @theme inline");`
        - `assert(/\[data-theme="dark"\]/.test(css), "Phase 4 (THEME-01, D-09) — globals.css contiene selector [data-theme=\"dark\"]");`
        - `assert(!/@media \(prefers-color-scheme: dark\)/.test(css), "Phase 4 (D-17) — globals.css NO contiene @media (prefers-color-scheme: dark) cascade");`

    8. Anti-pattern absence:
        - `assert(!(await Bun.file("tailwind.config.js").exists()) && !(await Bun.file("tailwind.config.ts").exists()) && !(await Bun.file("tailwind.config.mjs").exists()), "Phase 4 (THEME-01) — no existe tailwind.config.{js,ts,mjs}");`
        - For `next-themes` absence: read `package.json` and grep for the string `"next-themes"` in dependencies blocks; assert no match. `assert(!JSON.stringify(pkg.dependencies || {}).includes("next-themes") && !JSON.stringify(pkg.devDependencies || {}).includes("next-themes"), "Phase 4 (THEME-01) — no se instaló next-themes");`

    9. Stub removal:
        - `assert(!(await Bun.file("src/constants/environments.ts").text()).includes("THEME_STORAGE"), "Phase 4 (THEME-05, RESEARCH OQ4) — environments.ts no contiene stub THEME_STORAGE");`

    10. Dot-notation refactor verification (Plan 06):
        - `const setLocaleSrc = await Bun.file("src/modules/intl/server/actions.ts").text();`
        - `assert(setLocaleSrc.includes('"preferences.locale": data.locale'), "Phase 4 (D-50) — setLocale usa dot-notation 'preferences.locale'");`
        - `assert(!/\{ locale: data\.locale \}/.test(setLocaleSrc), "Phase 4 (D-50) — setLocale ya NO usa el shape flat { locale: data.locale }");`
        - `const getUserLocaleSrc = await Bun.file("src/modules/intl/server/queries.ts").text();`
        - `assert(getUserLocaleSrc.includes("preferences?.locale"), "Phase 4 (D-51) — getUserLocale TODO referencia user.preferences?.locale");`

    11. Validator behavior:
        - `const okParse = await SetThemeBody.safeParseAsync({ theme: "dark" });`
        - `assert(okParse.success === true, "Phase 4 (D-32) — SetThemeBody acepta theme: dark");`
        - `const badParse = await SetThemeBody.safeParseAsync({ theme: "invalid" });`
        - `assert(badParse.success === false, "Phase 4 (D-32) — SetThemeBody rechaza theme: invalid");`
        - `assert(badParse.success === false && badParse.error.issues[0].message === "errors.theme_invalid", "Phase 4 (D-32, D-53) — SetThemeBody surfaces i18n key errors.theme_invalid");`

    12. Catalog deltas. Reuse the existing flatten function (or import the en/es JSON modules at the top alongside Phase 3 assertions). Then assert the new keys exist in BOTH catalogs:
        - `assert(enKeys.includes("errors.theme_invalid") && esKeys.includes("errors.theme_invalid"), "Phase 4 (D-53) — errors.theme_invalid presente en en + es");`
        - `assert(enKeys.includes("settings.theme.title") && esKeys.includes("settings.theme.title"), "Phase 4 (D-54) — settings.theme.title presente en en + es");`
        - Same shape for `settings.theme.light`, `settings.theme.dark`, `settings.theme.system`.

    Keep the existing Phase 3 deep-parity assertion (catalog flattened key sets equal) untouched — the new keys reinforce it because they're added symmetrically.

    Use Spanish-style assertion messages with the format `"Phase 4 (D-XX) — descripción corta"` to mirror the existing style at lines 184-192.
  </action>
  <verify>
    <automated>bun run check:foundations</automated>
  </verify>
  <acceptance_criteria>
    - Behavior: `bun run check:foundations` exits 0 (no failed assertions)
    - Source assertion: scripts/check-foundations.ts contains the imports `THEME_STORAGE`, `THEME_STORAGE_MAX_AGE`, `THEME_MODES`, `DEFAULT_THEME`, theme barrel symbols, `SetThemeBody`
    - Source assertion: file contains a Phase 4 assertion block with messages matching the format `"Phase 4 (D-XX) — ..."`
    - Source assertion: file asserts `THEME_STORAGE.endsWith(":theme")`, `THEME_STORAGE_MAX_AGE === 60*60*24*365`, `THEME_MODES.length === 3` + content, `DEFAULT_THEME === "system"`
    - Source assertion: file reads `src/app/globals.css` and asserts presence of `@theme inline {` and `[data-theme="dark"]` and absence of `@media (prefers-color-scheme: dark)`
    - Source assertion: file asserts no `tailwind.config.{js,ts,mjs}` exists at repo root
    - Source assertion: file asserts `next-themes` is NOT in package.json dependencies/devDependencies
    - Source assertion: file asserts `src/constants/environments.ts` does not contain `THEME_STORAGE`
    - Source assertion: file reads `src/modules/intl/server/actions.ts` and asserts presence of `"preferences.locale": data.locale` AND absence of the flat `{ locale: data.locale }` form
    - Source assertion: file reads `src/modules/intl/server/queries.ts` and asserts presence of `preferences?.locale`
    - Source assertion: file asserts `SetThemeBody.safeParseAsync({ theme: "invalid" })` returns success=false with message `"errors.theme_invalid"`
    - Source assertion: file asserts en/es catalogs contain the 5 new keys
    - Source retention: every prior assertion in scripts/check-foundations.ts (Phase 1, 2, 3) preserved unchanged
    - Behavior: `bun lint` passes (scripts/ is ignored by boundaries config per eslint.config.mjs:85, so cross-imports are unrestricted)
  </acceptance_criteria>
  <done>
    `bun run check:foundations` runs the full Phase 1+2+3+4 invariant suite and exits 0; any future regression on Phase 4 invariants (renamed export, dropped key, undone dot-notation, restored env stub) trips an assertion.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| developer commit → check-foundations gate | The smoke script runs before merging plans; it codifies the security-relevant invariants of Phase 4 (no `THEME_STORAGE` leak via env stub, dot-notation prevents Mongo subdoc clobbering, validator enforces enum). |
| AGENTS.md → future contributors (human + AI) | Documentation is the audit-by-inspection surface; if it's wrong, future agents reproduce the wrong patterns. |
| i18n catalogs → client UI | Catalogs are served as static JSON to the browser; values must not contain secrets/PII (verified — all values are static UI strings). |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-04-04 | Tampering (dot-notation regression) | scripts/check-foundations.ts assertion 10 | mitigate | The smoke script asserts both presence of `"preferences.locale": data.locale` AND absence of the flat `{ locale: data.locale }` form in `setLocale`. A regression that reverts to flat-update would trip the second assertion immediately. |
| T-04-01 | Tampering (catalog key drift) | scripts/check-foundations.ts assertion 12 + Phase 3 parity check (lines 222-229) | mitigate | en.json and es.json deep-equal key sets enforced; new keys added symmetrically; CI fails if either catalog drifts. |
</threat_model>

<verification>
- `bun run check:foundations` exits 0 with all Phase 1+2+3+4 assertions green.
- `bun build` succeeds (catalog and AGENTS.md changes do not affect compilation).
- `bun lint` passes (scripts/ exempt; AGENTS.md is doc; catalogs are JSON).
- Manual: `<ThemeToggle />` renders translated option labels when wired into a temp page during local dev.
- Manual: `AGENTS.md` previews correctly in a Markdown reader; heading hierarchy preserved.
- Manual UAT for THEME-01..05 success criteria (per VALIDATION.md § Manual-Only Verifications) completes successfully:
  - No flash with `${APP_NAME}:theme=dark` cookie (THEME-03 SC #1)
  - Token swap in globals.css propagates (THEME-04 SC #4)
  - `<ThemeToggle />` mounted in a temp page persists across reload (THEME-03 SC #2 surrogate — full SC#5 verification deferred to Phase 9)
</verification>

<success_criteria>
- THEME-01 smoke gate: `globals.css` content shape (`@theme inline` + `[data-theme="dark"]`), absence of `tailwind.config.*`, absence of `next-themes` enforced by smoke.
- THEME-02 smoke gate: `@/modules/theme` barrel exposes all 8 functional symbols; environments.ts stub removed; dot-notation refactor enforced.
- THEME-04 satisfied: `<ThemeToggle />` renders translated labels via the new i18n keys; the toggle was already shipped in Plan 05 but only becomes functional once `useTranslations("settings.theme")` has resolvable keys, which this plan provides.
- THEME-05 smoke gate: `THEME_STORAGE === ${APP_NAME}:theme`, `THEME_STORAGE_MAX_AGE === 60*60*24*365` enforced.
- AGENTS.md documents the full theming convention so audit-by-inspection works for future contributors.
- en.json + es.json maintain deep parity (Phase 3 invariant preserved).
</success_criteria>

<output>
After completion, create `.planning/phases/04-theming-css-vars-tailwind-4/04-08-SUMMARY.md`
</output>
