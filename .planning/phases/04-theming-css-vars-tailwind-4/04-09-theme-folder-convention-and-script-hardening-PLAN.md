---
phase: 04-theming-css-vars-tailwind-4
plan: 09
type: execute
wave: 1
depends_on: []
files_modified:
  - src/modules/theme/components/provider.tsx
  - src/modules/theme/components/theme-script.tsx
  - src/modules/theme/index.ts
  - src/modules/AGENTS.md
autonomous: true
gap_closure: true
requirements: [THEME-02]
tags: [theming, module-convention, xss-hardening, react-compiler, refactor]

must_haves:
  truths:
    - "Directory `src/modules/theme/client/` does NOT exist (folder removed entirely after git-mv)."
    - "Files `src/modules/theme/components/provider.tsx` and `src/modules/theme/components/theme-script.tsx` exist with the moved + hardened content."
    - "Directory `src/modules/theme/interfaces/` does NOT exist (placeholder folder deleted)."
    - "`src/modules/theme/index.ts` barrel re-exports `ThemeProvider` from `./components/provider` and `ThemeScript` from `./components/theme-script` (paths updated; symbol surface unchanged so smoke assertion 27 remains green)."
    - "`src/modules/AGENTS.md` documents that `client/` and `interfaces/` are NOT canonical module folders and explicitly forbids them. The canonical folders remain `server/`, `store/`, `components/`, `hooks/`, `types/`."
    - "`provider.tsx` no longer imports or uses `useCallback`; `setTheme` is declared as a plain async function inside the component body (React Compiler convention per AGENTS.md Stack table)."
    - "`provider.tsx` `useState` lazy initializer for `systemTheme` reads the resolved `data-theme` attribute from `document.documentElement` (server-paint truth) instead of `window.matchMedia`, with a `typeof document !== \"undefined\"` guard for SSR safety (WR-03 fix)."
    - "`theme-script.tsx` interpolates `THEME_STORAGE` via `JSON.stringify` (safe JS string literal) AND scrubs the final inline script body with `.replace(/<\\/script/gi, \"<\\\\/script\")` before passing it to `dangerouslySetInnerHTML` (CR-01 defense-in-depth)."
    - "`bun run check:foundations` exits 0 (94 assertions still pass — symbol surface unchanged, globals.css invariants unchanged at this point)."
    - "`bun run build` exits 0 (TypeScript + Next 16 production compile)."
    - "`bun lint` exits 0 (no boundaries violation introduced by the path change; module isolation intact)."
  artifacts:
    - path: "src/modules/theme/components/provider.tsx"
      provides: "ThemeProvider client component, React Compiler-idiomatic (no manual useCallback), hydration-safe systemTheme initializer"
      contains: "ThemeProvider"
      forbids: "useCallback"
    - path: "src/modules/theme/components/theme-script.tsx"
      provides: "Inline pre-paint script server component, XSS-hardened via JSON.stringify + </script scrub"
      contains: "JSON.stringify"
      contains_also: "<\\/script"
    - path: "src/modules/theme/index.ts"
      provides: "Module barrel exporting public surface from ./components/* (paths updated, symbol set unchanged)"
      contains: "./components/provider"
      contains_also: "./components/theme-script"
    - path: "src/modules/AGENTS.md"
      provides: "Canonical module folder list with explicit prohibition of client/ and interfaces/"
      contains: "client/"
      contains_also: "interfaces/"
  key_links:
    - from: "src/modules/theme/index.ts"
      to: "src/modules/theme/components/provider.tsx"
      via: "named export ThemeProvider"
      pattern: 'from "./components/provider"'
    - from: "src/modules/theme/index.ts"
      to: "src/modules/theme/components/theme-script.tsx"
      via: "named export ThemeScript"
      pattern: 'from "./components/theme-script"'
    - from: "src/app/layout.tsx"
      to: "@/modules/theme"
      via: "barrel import (path-transparent to consumer)"
      pattern: '@/modules/theme'
---

<objective>
Close gaps G-01 + G-02 and the related code-review findings on the two files being moved. Rename `src/modules/theme/client/` → `src/modules/theme/components/` so the theme module mirrors the canonical folder layout used by `src/modules/intl/components/` (and documented in `src/modules/AGENTS.md`). Delete `src/modules/theme/interfaces/` (empty placeholder; convention is `types/` only). Since the two affected files (`provider.tsx`, `theme-script.tsx`) are being moved anyway, apply CR-01 (XSS hardening of the inline script), WR-01 (drop manual `useCallback` per React Compiler convention), and WR-03 (read `systemTheme` initial state from the DOM attribute set by `<ThemeScript />` rather than `window.matchMedia` during SSR) at the same time. Update the canonical module-convention document (`src/modules/AGENTS.md`) to explicitly forbid `client/` and `interfaces/` so the same feedback does not recur in future phases.

Purpose:
- Owner feedback already raised the `client/` mistake against Phase 3 work. Repeating it in Phase 4 (mechanical rewrite of the convention) is the only durable fix.
- `interfaces/` adds noise to the "every module looks identical" invariant that backs PROJECT.md's core value (audit-by-inspection).
- The inline `<script>` injection vector flagged in CR-01 is defense-in-depth, not theoretical: `JSON.stringify` + `</script` scrub is the documented Next.js pattern for `dangerouslySetInnerHTML` and survives env-var ingestion drift.
- Manual `useCallback` directly contradicts the React Compiler stance documented in CLAUDE.md and AGENTS.md Stack table; leaving it weakens the convention promise.
- The lazy `useState` initializer reading `window.matchMedia` during SSR is the textbook hydration-mismatch shape; reading the already-resolved DOM attribute closes the latent issue.

Output:
- `src/modules/theme/components/provider.tsx` — moved from `client/`, with `useCallback` removed and the `systemTheme` initializer reading `document.documentElement.dataset.theme`.
- `src/modules/theme/components/theme-script.tsx` — moved from `client/`, with `JSON.stringify(THEME_STORAGE)` substituted into the inline script body and a final `.replace(/<\/script/gi, "<\\/script")` scrub before `dangerouslySetInnerHTML`.
- `src/modules/theme/client/` folder removed (`git rm -r`).
- `src/modules/theme/interfaces/` folder removed (`git rm -r`).
- `src/modules/theme/index.ts` barrel updated to import the two moved files from `./components/`.
- `src/modules/AGENTS.md` updated with an explicit "Folder names NOT permitted" subsection forbidding `client/` and `interfaces/` and referencing the canonical list.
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
@.planning/phases/04-theming-css-vars-tailwind-4/04-VERIFICATION.md
@.planning/phases/04-theming-css-vars-tailwind-4/04-REVIEW.md
@.planning/phases/04-theming-css-vars-tailwind-4/04-05-SUMMARY.md
@./CLAUDE.md
@./AGENTS.md
@./src/modules/AGENTS.md

# Canonical analog (intl/) — the convention this gap aligns the theme module with
@./src/modules/intl/components/locale-switcher.tsx

# Current state of the files being moved + the barrel that re-exports them
@./src/modules/theme/index.ts
@./src/modules/theme/client/provider.tsx
@./src/modules/theme/client/theme-script.tsx
@./src/modules/theme/interfaces/index.ts

<interfaces>
<!-- Public symbols re-exported by the theme barrel. Symbol surface must remain unchanged
     after the move so `scripts/check-foundations.ts` invariant 27 stays green and
     `src/app/layout.tsx` (which imports from `@/modules/theme`) needs no edit. -->

From src/modules/theme/index.ts (current — pre-rename paths):
- export { THEME_MODES, DEFAULT_THEME } from "./constants/themes"
- export type { ThemeMode } from "./constants/themes"
- export { getTheme, getUserTheme, getRequestTheme } from "./server/queries"
- export { setTheme } from "./server/actions"
- export type { SetThemeBody } from "./server/validator"
- export { ThemeProvider } from "./client/provider"          <-- change to "./components/provider"
- export { ThemeScript } from "./client/theme-script"        <-- change to "./components/theme-script"
- export { ThemeToggle } from "./components/theme-toggle"    <-- unchanged (already in components/)
- export { useTheme } from "./hooks/use-theme"

From src/modules/theme/components/theme-toggle.tsx (already in components/, untouched by this plan):
- imports `useTheme` from "../hooks/use-theme" (still valid)
- imports `THEME_MODES`, `ThemeMode` from "../constants/themes" (still valid)

From src/modules/theme/client/provider.tsx (BEFORE move):
- imports `setTheme as setThemeAction` from "../server/actions"  <-- becomes "../server/actions" still (same depth)
- imports `THEME_MODES`, `ThemeMode` from "../constants/themes"  <-- becomes "../constants/themes" still (same depth)
- NOTE: relative depth `..` from `client/` and from `components/` is identical; relative imports inside the moved files do NOT need editing.

From src/modules/theme/client/theme-script.tsx (BEFORE move):
- imports `THEME_STORAGE` from "@/constants"  <-- absolute alias, unchanged

From src/modules/intl/components/locale-switcher.tsx (canonical analog — this is what the
theme module must look like after the rename):
- "use client" client component lives in `components/`
- imports server action via relative path `../server/actions`
- imports types/constants from `../types/locale` and `../constants/locales`
</interfaces>
</context>

<tasks>

<task type="auto" tdd="false">
  <name>Task 1: Move theme/client/ → theme/components/ and harden the two moved files (CR-01 + WR-01 + WR-03)</name>
  <files>src/modules/theme/components/provider.tsx, src/modules/theme/components/theme-script.tsx, src/modules/theme/client/provider.tsx (deleted), src/modules/theme/client/theme-script.tsx (deleted), src/modules/theme/client/ (deleted)</files>
  <read_first>
    @./src/modules/theme/client/provider.tsx
    @./src/modules/theme/client/theme-script.tsx
    @./src/modules/intl/components/locale-switcher.tsx (canonical analog — components/ placement regardless of "use client")
    @./src/modules/AGENTS.md (Estructura estándar de un módulo + components/ rules)
    @./AGENTS.md (Stack table line stating "no manual useMemo/useCallback wiring expected" under React Compiler)
    @./CLAUDE.md (same rule restated under Tech Stack > Frameworks)
  </read_first>
  <action>
    Step 1 — Move the files preserving git history:
    - Run `git mv src/modules/theme/client/provider.tsx src/modules/theme/components/provider.tsx`.
    - Run `git mv src/modules/theme/client/theme-script.tsx src/modules/theme/components/theme-script.tsx`.
    - Confirm `src/modules/theme/components/theme-toggle.tsx` is unchanged and still resides where it already lives.
    - Run `rmdir src/modules/theme/client` to drop the now-empty source directory; if `git mv` already removed it, skip.

    Step 2 — Edit the moved `src/modules/theme/components/provider.tsx` to apply WR-01 (drop useCallback) and WR-03 (DOM-derived systemTheme initializer):
    - Remove `useCallback` from the `react` import on the top of the file. The import becomes `import { createContext, useEffect, useState, type ReactNode } from "react";`.
    - Replace the `useState<ResolvedTheme>` lazy initializer body (currently `typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"`) with a guarded read of the DOM attribute set by `<ThemeScript />`. Required logic: if `typeof document !== "undefined"`, read `document.documentElement.getAttribute("data-theme")`. If the value is exactly `"dark"` or `"light"`, return it; otherwise fall back to `"light"`. The SSR pass (no document) MUST also return `"light"` (default, stable across hydration). DO NOT call `window.matchMedia` from the initializer — the inline `<ThemeScript />` already wrote the resolved attribute pre-paint, so the DOM is the single source of truth.
    - Replace the existing `useCallback`-wrapped `setTheme` (lines 58-70 of the current file) with a plain async function declaration named `setTheme` inside the component body. The function body keeps the existing optimistic-update + rollback + rethrow logic exactly (membership check, `setThemeState(next)`, `await setThemeAction({ theme: next })`, on error `setThemeState(previous); throw error`). React Compiler will memoize the closure automatically — manual wiring contradicts AGENTS.md Stack table.
    - Keep all other state, effects, and JSX exactly as they are: the `matchMedia` listener effect (lines 45-50) stays because it tracks live OS changes after mount; the DOM-sync effect (lines 52-56) stays because consumers may flip `theme` between modes after first paint.
    - Keep the JSDoc block describing the design (D-38/D-39/D-40); update the JSDoc lines that previously referenced `useCallback` if any.

    Step 3 — Edit the moved `src/modules/theme/components/theme-script.tsx` to apply CR-01 (XSS hardening):
    - Compute the JS-safe storage-name literal as `const name = JSON.stringify(THEME_STORAGE);`. This handles double-quotes, backslashes, control chars, and unicode for free.
    - Substitute `${name}` into the script body where the cookie name binding is read (replace the current `var n="${THEME_STORAGE}";` with `var n=${name};` — note no surrounding quotes; `JSON.stringify` provides them).
    - After building the trimmed script string, apply `.replace(/<\/script/gi, "<\\/script")` so a malicious env value cannot terminate the inline `<script>` tag mid-string. The pattern is case-insensitive and matches partial fragments — exactly mirror the Next.js docs guidance referenced in CR-01.
    - Keep the existing try/catch silent-fail (D-18), the `(p === "light" || p === "dark")` strict enum check, the `setAttribute("data-theme", r)` + `style.colorScheme = r` writes, and the JSDoc block.
    - Update the Seguridad section of the JSDoc to record the new defense-in-depth measures: mention `JSON.stringify` for JS literal encoding and the `</script` scrub for HTML-envelope safety. Cite the CR-01 finding for traceability.

    Step 4 — Verify the relative imports inside both moved files still resolve. Both `provider.tsx` and `theme-script.tsx` previously sat at depth `src/modules/theme/client/<file>`; after the move they sit at `src/modules/theme/components/<file>` — the same depth. Any `../server/...`, `../constants/...`, `@/constants` imports stay correct without edits. Confirm via grep.

    Step 5 — Run `git status` to confirm the move is staged (renames detected) plus the harden edits on the moved files. Do NOT yet touch `src/modules/theme/index.ts` (Task 3) or `src/modules/AGENTS.md` (Task 4).

    Note: do NOT inline replacement code in this action — the executor will write the changes using the rules above against the freshly-read source.
  </action>
  <acceptance_criteria>
    - `test -d src/modules/theme/components && test -f src/modules/theme/components/provider.tsx && test -f src/modules/theme/components/theme-script.tsx` returns success.
    - `test ! -e src/modules/theme/client` returns success (directory removed).
    - `grep -n "useCallback" src/modules/theme/components/provider.tsx` returns no matches (WR-01 closed).
    - `grep -n "window.matchMedia" src/modules/theme/components/provider.tsx | grep -v "useEffect"` shows zero hits inside the lazy `useState` initializer (WR-03 closed); the `useEffect`-based listener (post-mount tracking) MAY still call `matchMedia` — that path is correct.
    - `grep -n "JSON.stringify(THEME_STORAGE)" src/modules/theme/components/theme-script.tsx` returns at least one match.
    - `grep -c "<\\\\/script" src/modules/theme/components/theme-script.tsx` returns ≥ 1 (the scrub is present).
    - `grep -n "data-theme" src/modules/theme/components/theme-script.tsx` shows the `setAttribute("data-theme", r)` line preserved.
    - `bun run build` exits 0.
    - `git status` shows two renames (`R` lines) for the two moved files.
  </acceptance_criteria>
  <verify>
    <automated>bun run build</automated>
  </verify>
  <done>theme module folder layout matches intl convention; the two moved files apply CR-01 XSS hardening, WR-01 React Compiler alignment, and WR-03 hydration-safe initializer; the symbol surface (named exports of `ThemeProvider`, `ThemeScript`) is unchanged so downstream consumers do not need edits at this step.</done>
</task>

<task type="auto" tdd="false">
  <name>Task 2: Delete `src/modules/theme/interfaces/` (G-02 — empty placeholder, convention is types/ only)</name>
  <files>src/modules/theme/interfaces/index.ts (deleted), src/modules/theme/interfaces/ (deleted)</files>
  <read_first>
    @./src/modules/theme/interfaces/index.ts (currently `export {};` — confirm it is the empty placeholder before deleting)
    @./src/modules/theme/types/theme.ts (the canonical types/ folder that survives)
    @./src/modules/AGENTS.md (canonical folder list lists types/, not interfaces/)
  </read_first>
  <action>
    Run `git rm -r src/modules/theme/interfaces/` to drop the entire folder and its single empty `index.ts`. Per VERIFICATION.md G-02 and REVIEW IN-01, the folder contributes no surface; the project convention is `types/` only (mirrored by `src/modules/intl/types/` and `src/modules/session/types/`). Confirm no file inside the project imports `@/modules/theme/interfaces` or `./interfaces` — run `grep -rn "modules/theme/interfaces\|theme/interfaces" src/ scripts/` BEFORE the delete to be sure. If any import exists (it should not — barrel does not re-export it), stop and surface the unexpected dependency. After deletion, confirm `test ! -e src/modules/theme/interfaces` and that nothing references the path.
  </action>
  <acceptance_criteria>
    - `grep -rn "modules/theme/interfaces\|theme/interfaces" src/ scripts/ 2>/dev/null` returns zero matches (no orphan reference).
    - `test ! -e src/modules/theme/interfaces` returns success (folder gone).
    - `git status` shows `interfaces/index.ts` as deleted.
    - `bun run build` exits 0 (no broken import).
  </acceptance_criteria>
  <verify>
    <automated>grep -rn "modules/theme/interfaces\|theme/interfaces" src scripts 2>/dev/null; test $? -eq 1 -o $? -eq 0 -a -z "$(grep -rn modules/theme/interfaces src scripts 2>/dev/null)"</automated>
  </verify>
  <done>`src/modules/theme/interfaces/` no longer exists, no source file references it, and the build is green. The theme module now mirrors the intl/session canonical shape (`server/`, `components/`, `hooks/`, `types/`, `constants/`).</done>
</task>

<task type="auto" tdd="false">
  <name>Task 3: Update the barrel `src/modules/theme/index.ts` to re-export the moved files from `./components/`</name>
  <files>src/modules/theme/index.ts</files>
  <read_first>
    @./src/modules/theme/index.ts (current barrel — lines 10-11 re-export from `./client/...`)
  </read_first>
  <action>
    Edit the two re-export lines so the paths point to the moved files:
    - The line currently reading `export { ThemeProvider } from "./client/provider";` becomes `export { ThemeProvider } from "./components/provider";`.
    - The line currently reading `export { ThemeScript } from "./client/theme-script";` becomes `export { ThemeScript } from "./components/theme-script";`.
    - Leave every other export exactly as is (THEME_MODES, DEFAULT_THEME, ThemeMode type, getTheme/getUserTheme/getRequestTheme, setTheme, SetThemeBody, ThemeToggle, useTheme).
    - The leading comment block can stay; if it mentions `client/`, update those words to `components/` for accuracy.
    - Confirm `src/app/layout.tsx` continues to import from `@/modules/theme` only (the barrel surface). Because consumers go through the barrel, no consumer edit is needed in this plan — that is the point of consolidating re-exports here.
  </action>
  <acceptance_criteria>
    - `grep -n '\./client/' src/modules/theme/index.ts` returns no matches (no stale path).
    - `grep -n '\./components/provider' src/modules/theme/index.ts` returns exactly one match.
    - `grep -n '\./components/theme-script' src/modules/theme/index.ts` returns exactly one match.
    - `bun run check:foundations` exits 0 — invariant 27 verifies all eight barrel symbols (`getTheme`, `setTheme`, `useTheme`, `ThemeProvider`, `ThemeScript`, `ThemeToggle`, `getUserTheme`, `getRequestTheme`) resolve as functions; the typeof checks pass because the symbol set is unchanged.
    - `bun run build` exits 0 (TypeScript resolves the new module paths).
  </acceptance_criteria>
  <verify>
    <automated>bun run check:foundations</automated>
  </verify>
  <done>Barrel paths reflect the new folder layout; smoke gate is green; consumers (`src/app/layout.tsx`, future Phase 9 pages) keep importing from `@/modules/theme` with zero edit required.</done>
</task>

<task type="auto" tdd="false">
  <name>Task 4: Document the folder-name prohibition in `src/modules/AGENTS.md`</name>
  <files>src/modules/AGENTS.md</files>
  <read_first>
    @./src/modules/AGENTS.md (entire file — verify the existing "Estructura estándar de un módulo" section near lines 29-52 and the "Convenciones por carpeta" section near lines 58-211)
  </read_first>
  <action>
    Append a new subsection (under "Estructura estándar de un módulo" but before "Convenciones por carpeta") titled `### Carpetas NO permitidas`. Content rules:
    - State the canonical list explicitly: the only folders permitted inside a module are `server/`, `store/`, `components/`, `hooks/`, `types/`, and module-specific leaf folders like `constants/` and `locales/` where the existing infra modules already use them.
    - Forbid `client/` explicitly with rationale: "Cualquier component cliente (con `\"use client\"`) vive en `components/`. El mirror canónico es `src/modules/intl/components/locale-switcher.tsx`. NO usar `client/` aunque el archivo sea exclusivamente client-side — la carpeta indica rol semántico (UI component), no runtime."
    - Forbid `interfaces/` explicitly with rationale: "La convención del template para tipos es `types/`. Tener `interfaces/` y `types/` en paralelo crea dos sources of truth para el mismo concepto y rompe la promesa de auditoría por inspección."
    - Mention the historical context briefly: the theme module shipped Phase 4 mistakenly created both `client/` and `interfaces/`; the rule was retroactively applied via gap closure to avoid drift.
    - Cross-reference the closing checklist at the bottom of the file: add a new bullet to "Checklist al crear un módulo nuevo" reading "Cero carpetas `client/` o `interfaces/` — components viven en `components/` (con o sin `\"use client\"`); tipos viven en `types/`."
  </action>
  <acceptance_criteria>
    - `grep -n "Carpetas NO permitidas" src/modules/AGENTS.md` returns one match.
    - `grep -n "\`client/\`" src/modules/AGENTS.md` and `grep -n "\`interfaces/\`" src/modules/AGENTS.md` both return matches (rule explicitly documented).
    - `grep -n "Cero carpetas \`client/\` o \`interfaces/\`" src/modules/AGENTS.md` returns one match in the closing checklist (or an equivalent phrasing — the executor may rephrase as long as both folder names are negated by the bullet).
    - `bun run build` exits 0 (docs-only change; smoke gate not affected).
  </acceptance_criteria>
  <verify>
    <automated>grep -q "Carpetas NO permitidas" src/modules/AGENTS.md && grep -q "client/" src/modules/AGENTS.md && grep -q "interfaces/" src/modules/AGENTS.md</automated>
  </verify>
  <done>The canonical module convention document forbids both `client/` and `interfaces/` so the same owner feedback cannot recur. Any future module created by Claude or by a human contributor inherits the rule by reading this file.</done>
</task>

</tasks>

<verification>
After all four tasks:
- `bun run build` exits 0 (TypeScript + Next 16 production compile resolves the new `./components/*` paths).
- `bun run check:foundations` exits 0 (94 assertions; invariant 27 confirms barrel symbol surface unchanged).
- `bun lint` exits 0 (no boundaries violation introduced by the path change; `src/modules/theme/components/*` is still inside the `theme` infra module).
- `grep -rn "modules/theme/client\|modules/theme/interfaces" src scripts` returns zero matches (no orphan references to the removed folders).
- `git status` shows two renames (the two moved files) + one barrel edit + one src/modules/AGENTS.md edit + one deletion (`interfaces/index.ts`).
</verification>

<success_criteria>
- M-G01 closed: `src/modules/theme/client/` removed; `src/modules/theme/components/{provider.tsx,theme-script.tsx}` exist; barrel re-exports updated; `src/modules/AGENTS.md` explicitly forbids `client/`.
- M-G02 closed: `src/modules/theme/interfaces/` removed; `src/modules/AGENTS.md` explicitly forbids `interfaces/`.
- CR-01 closed: `theme-script.tsx` uses `JSON.stringify(THEME_STORAGE)` for the JS literal and scrubs `</script` from the inline HTML envelope.
- WR-01 closed: `provider.tsx` no longer imports or invokes `useCallback`.
- WR-03 closed: `provider.tsx` lazy `useState` initializer reads `document.documentElement.dataset.theme` (or `getAttribute("data-theme")`) instead of `window.matchMedia`, guarded by `typeof document !== "undefined"`.
- Inherited invariants from Phase 4 remain green: `bun run build` exits 0, `bun run check:foundations` exits 0 (94 assertions).
</success_criteria>

<output>
After completion, create `.planning/phases/04-theming-css-vars-tailwind-4/04-09-SUMMARY.md` summarizing:
- Which files moved (with `git mv` traceability).
- Which folders were deleted.
- The exact CR-01 / WR-01 / WR-03 edits applied to each moved file.
- The src/modules/AGENTS.md additions (new subsection + checklist bullet).
- Confirmation that `bun run build`, `bun run check:foundations`, and `bun lint` all exit 0.
</output>