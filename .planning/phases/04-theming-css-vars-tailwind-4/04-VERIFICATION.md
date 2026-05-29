---
phase: 04-theming-css-vars-tailwind-4
verified: 2026-05-29T00:00:00Z
status: gaps_found
score: 8/9 must-haves verified mechanically, but 4 convention/structure gaps reported during human review (1 deferred to Phase 9 per D-45)
overrides_applied: 0
re_verification:
  previous_status: none
  previous_score: n/a
  gaps_closed: []
  gaps_remaining: []
  regressions: []
deferred:
  - truth: "SC #5 — /settings/theme permite cambiar tema con la misma UI que el toggle de la topbar"
    addressed_in: "Phase 9 (PAGE-10 / topbar mount per D-45)"
    evidence: "ROADMAP / D-45 explicitly defers /settings/theme route to Phase 9; PLAN 04-07 confirms <ThemeToggle /> intentionally not mounted in Phase 4; toggle is shipped exportable from @/modules/theme barrel."
human_verification:
  - test: "SSR reload on dark theme — no white flash"
    expected: "DevTools → Network → 'Disable cache'. Set cookie `${APP_NAME}:theme=dark`, reload /. view-source: shows `<html data-theme=\"dark\">`. No white flash visible between first paint and hydration."
    why_human: "Visual perception of pre-paint flicker requires a real browser render pipeline; not observable via static analysis."
  - test: "Toggle persists across navigation + reload"
    expected: "Open /, mount <ThemeToggle /> in dev fixture or use existing form. Select 'Dark'. Navigate to any route. Reload. Theme stays dark. DevTools Cookies inspector shows `${APP_NAME}:theme=dark` with maxAge ~31536000."
    why_human: "Cookie roundtrip with real browser storage; pre-paint behavior + navigation across routes only verifiable interactively."
  - test: "No flash when cookie absent + OS = dark"
    expected: "Clear cookies. Set OS dark mode. Reload /. No white flash. `<html data-theme=\"dark\">` set by inline ThemeScript before first paint (via matchMedia)."
    why_human: "Inline script timing measured in pre-paint window; only observable in a real browser."
  - test: "matchMedia listener cleanup (no leak across StrictMode remounts)"
    expected: "Run dev with React StrictMode. Use DevTools console: `getEventListeners(window)` before and after multiple mounts. Listener count must not grow across remounts."
    why_human: "React StrictMode double-mount behavior + listener accounting is browser-runtime-only."
  - test: "setTheme cookie roundtrip + DB sync (Hidden-A)"
    expected: "Manual cURL of server action with `{theme: 'dark'}`; inspect Set-Cookie response header for THEME_STORAGE; if authed session existed, Mongo query shows `user.preferences.theme === 'dark'`. (Auth mock returns null in Phase 4 so the DB branch is dormant — verify code path inspectionally; Phase 8 activates real auth.)"
    why_human: "No HTTP testing infra in Phase 4; Vitest arrives in Phase 10."
---

# Phase 4: Theming (CSS vars + Tailwind 4) Verification Report

**Phase Goal:** El usuario puede alternar entre tema claro/oscuro/system con persistencia en cookie y sin flash de pantalla blanca en navegaciones SSR.

**Verified:** 2026-05-29
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths (mapped to ROADMAP Success Criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | SC #1: Recargar una página autenticada en tema `dark` no muestra flash blanco entre primer paint e hidratación | ? UNCERTAIN (human) | All mechanical wiring landed (`<ThemeScript />` first child of `<head>` at `src/app/layout.tsx:36-38`; SSR `<html data-theme={theme !== "system" ? theme : undefined}>` at line 35; inline script reads cookie + writes `data-theme` synchronously via `dangerouslySetInnerHTML` — `src/modules/theme/client/theme-script.tsx:28-41`). Visual confirmation that no flash occurs requires real browser. |
| 2 | SC #2: Toggle persiste elección en cookie; recargar la misma página o abrir otra ruta mantiene el tema | ? UNCERTAIN (human) | Server action `setTheme` writes cookie `THEME_STORAGE` with `maxAge: 60*60*24*365`, `httpOnly: false`, `sameSite: "lax"`, `secure: NODE_ENV === "production"`, `path: "/"` (`src/modules/theme/server/actions.ts:23-34`). Calls `revalidatePath("/", "layout")` to defense-in-depth the next nav (line 51). `getTheme` reads cookie via `getRequestTheme` on next request (`src/modules/theme/server/queries.ts:26-40`). Roundtrip requires real cookie-jar / browser nav. |
| 3 | SC #3: Sin cookie de tema y con `prefers-color-scheme: dark` en el OS, el primer render usa tema oscuro vía inline script antes del primer paint | ? UNCERTAIN (human) | Inline script falls back to `window.matchMedia("(prefers-color-scheme: dark)").matches` when no cookie (`src/modules/theme/client/theme-script.tsx:33-37`). `<html data-theme>` is omitted server-side when preference is `system` (`src/app/layout.tsx:35`, D-29). Visual confirmation in pre-paint window requires browser. |
| 4 | SC #4: Cambiar un token semántico en `@theme` actualiza visualmente todas las superficies que usan utilidades Tailwind derivadas | ✓ VERIFIED | `src/app/globals.css` declares the canonical `@theme inline { ... }` block (lines 23-92) with semantic aliases (`--color-primary`, `--color-background`, surface tokens). `[data-theme="dark"]` block (lines 114-132) overrides via the alias indirection (D-06: brand scale fixed, aliases swap). Tailwind 4 utilities derive from `@theme inline` tokens automatically — token swap propagates without component edits. Smoke assertions 28-29 confirm shape (`@theme inline {`, `[data-theme="dark"]`, no `tailwind.config.*`, no `@media (prefers-color-scheme: dark)` cascade). Pattern confirmed mechanically. |
| 5 | SC #5: `/settings/theme` permite cambiar tema con la misma UI que el toggle de la topbar y persiste igual | DEFERRED → Phase 9 | Per D-45 / D-46: Phase 4 ships `<ThemeToggle />` standalone + exportable from `@/modules/theme` barrel (`src/modules/theme/index.ts:12`); the `/settings/theme` route and topbar mount land in Phase 9 (PAGE-10). Phase 4 PLAN 04-07 SUMMARY explicitly confirms intentional non-mount. Not a gap. |

**Score:** 1/4 SCs mechanically verified, 3/4 require human visual UAT, 1 deferred to Phase 9. With deferred + human-pending items removed from the failure ledger, no truth is FAILED.

### Deferred Items

| # | Item | Addressed In | Evidence |
|---|------|-------------|----------|
| 1 | SC #5 — `/settings/theme` route | Phase 9 (PAGE-10) | D-45 / D-46 from CONTEXT explicitly defers route mount to Phase 9; toggle is shipped exportable so Phase 9 just imports + composes. PLAN 04-07 SUMMARY confirms intentional non-mount. |

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/app/globals.css` | `@theme inline { ... }` block + `[data-theme="dark"]` overrides; no `@media prefers-color-scheme: dark` cascade | ✓ VERIFIED | Lines 23-92 (`@theme inline`), 114-132 (`[data-theme="dark"]`). Tokens in `oklch()`. Smoke assertions 28-29 green. |
| `src/app/layout.tsx` | Server-resolved theme; `<ThemeScript />` first child of `<head>`; conditional `data-theme` | ✓ VERIFIED | Line 32 `await getTheme()`, line 35 conditional attr, lines 36-38 `<head><ThemeScript /></head>` first child. Mount order: NextIntlClientProvider → ThemeProvider → Session → children (D-42). |
| `src/modules/theme/index.ts` (barrel) | Exposes `getTheme`, `setTheme`, `ThemeProvider`, `ThemeScript`, `ThemeToggle`, `useTheme`, `THEME_MODES`, `DEFAULT_THEME`, `ThemeMode` | ✓ VERIFIED | All 9 symbols exported (lines 5-13). Smoke assertion 27 confirms `typeof` checks. |
| `src/modules/theme/server/queries.ts` | `getTheme`, `getUserTheme`, `getRequestTheme`; cookie+user resolution chain | ✓ VERIFIED | `getTheme` orchestrates user → cookie → DEFAULT_THEME (lines 52-60). `getUserTheme` returns null until Phase 8 (line 14-17). `getRequestTheme` normalizes lowercase, validates against THEME_MODES (lines 26-40). |
| `src/modules/theme/server/actions.ts` | `setTheme` writes cookie, dot-notation DB sync (preferences.theme), revalidatePath | ✓ VERIFIED | Validates → writes cookie (lines 23-34) → `connect()` + `db.Users.findOneAndUpdate({ uid: auth.userId }, { "preferences.theme": data.theme })` (lines 38-46) → `revalidatePath("/", "layout")` (line 51). Auth gate dormant in Phase 4; will activate in Phase 8. |
| `src/modules/theme/server/validator.ts` | Zod `SetThemeBody` with `errors.theme_invalid` key | ✓ VERIFIED | `z.enum(THEME_MODES, { message: "errors.theme_invalid" })` (line 5). Smoke assertion 34 confirms parse + i18n key surface. WR-04 from REVIEW notes readonly-vs-mutable concern — runtime works, type inference may need spread; not blocking. |
| `src/modules/theme/client/provider.tsx` | `ThemeProvider` with context, optimistic update + rollback, matchMedia listener | ✓ VERIFIED | Context (line 16), `useState` initial from prop (line 39), `matchMedia` listener with cleanup (lines 45-50), DOM sync effect (lines 52-56), optimistic `setTheme` with rollback (lines 58-70). Re-throws on rollback. WR-01/WR-02/WR-03 from REVIEW: useCallback wiring contradicts React Compiler convention; toggle does not catch the re-thrown error. Non-blocking (functional). |
| `src/modules/theme/client/theme-script.tsx` | Inline script in `<head>`, reads cookie, falls back to matchMedia, sets `data-theme` before paint | ✓ VERIFIED | Server component that emits `<script dangerouslySetInnerHTML={{ __html: script }} />` (lines 28-41). Try/catch silent fail (D-18). CR-01 from REVIEW flags interpolation of `THEME_STORAGE` without `JSON.stringify` escape — `APP_NAME` is operator-controlled but defense-in-depth is desirable. Non-blocking for the goal (script executes correctly when `APP_NAME` is a normal slug). |
| `src/modules/theme/components/theme-toggle.tsx` | `<ThemeToggle />` consumes `useTheme` + `useTranslations("settings.theme")`, exports from barrel | ✓ VERIFIED | `<select>` with `theme`/`setTheme` from hook, options mapped from `THEME_MODES`, labels via `useTranslations("settings.theme")` (line 22, 36). `useTransition` disables select during in-flight. WR-02 from REVIEW: missing try/catch around startTransition closure — silent UX failure on error. Non-blocking. |
| `src/modules/theme/hooks/use-theme.ts` | `useTheme` resolves context, throws if outside provider | ✓ VERIFIED | `use(ThemeContext)` + null-guard (lines 7-9). |
| `src/modules/theme/constants/themes.ts` | `THEME_MODES = ["light","dark","system"] as const`, `DEFAULT_THEME = "system"`, `ThemeMode` type | ✓ VERIFIED | Line 8 (as const), line 13 (literal union), line 18 (`"system"`). Smoke assertions 26 confirm. |
| `src/modules/theme/types/theme.ts` | Re-exports `ThemeMode` | ✓ VERIFIED | Single re-export from `../constants/themes`. IN-02 from REVIEW: ceremonial-only; non-blocking. |
| `src/constants/index.ts` | `THEME_STORAGE = ${APP_NAME}:theme`, `THEME_STORAGE_MAX_AGE = 60*60*24*365` | ✓ VERIFIED | Lines 9-10. Smoke assertion 25 confirms. |
| `src/constants/environments.ts` | NO `THEME_STORAGE` stub (must be removed) | ✓ VERIFIED | Grep confirms absence; smoke assertion 31 green. |
| `src/modules/database/users/types.ts` | `preferences?: { locale?, theme? }` subdoc | ✓ VERIFIED | `DBUserPreferences` (lines 13-18); `DBUser.preferences?: DBUserPreferences` (line 32). |
| `src/modules/database/users/model.ts` | Mongoose schema with `preferences` subdoc, `_id: false`, `default: () => ({})`, enum from `THEME_MODES` | ✓ VERIFIED | Lines 42-49. Enum `THEME_MODES` (line 45). Auto-init via `default: () => ({})` (line 47). `_id: false` (line 48). |
| `src/modules/intl/server/actions.ts` | `setLocale` uses dot-notation `"preferences.locale"` | ✓ VERIFIED | Line 46 (`"preferences.locale": data.locale`). Smoke assertions 32-33 green. |
| `src/modules/intl/server/queries.ts` | `getUserLocale` references `preferences?.locale` | ✓ VERIFIED | Line 16 TODO references `auth.user.preferences?.locale`. Smoke assertion 33 green. |
| `src/modules/intl/locales/en.json` | New keys `errors.theme_invalid`, `settings.theme.{title,light,dark,system}` | ✓ VERIFIED | Lines 36 (errors.theme_invalid), 47-52 (settings.theme.*). |
| `src/modules/intl/locales/es.json` | Same 5 keys, Spanish translations, identical shape to en.json | ✓ VERIFIED | Lines 36, 47-52. Smoke assertion 19 (catalog parity) green. Translations: "Tema inválido", "Tema", "Claro", "Oscuro", "Sistema". |
| `AGENTS.md` § Theming | New subsection explaining tokens, cookie, SSR strategy, anti-patterns | ✓ VERIFIED | Lines 269-329. Includes anti-pattern list (no `tailwind.config.*`, no `next-themes`, no `.dark` class, no `@media prefers-color-scheme` cascade, no `destructive` alias, no full-subdoc replace, no `data-theme="system"`). |
| `scripts/check-foundations.ts` | 11 Phase 4 invariant assertions appended (constants, barrel, css shape, anti-patterns, validator, catalogs) | ✓ VERIFIED | Assertions 25-35 (lines 268-345). All 94 total assertions pass per orchestrator confirmation. |
| `tailwind.config.*` (anti-artifact) | MUST NOT exist | ✓ VERIFIED | No tailwind.config.{js,ts,mjs} at repo root. Smoke assertion 29 green. |
| `next-themes` (anti-artifact) | MUST NOT be installed or imported | ✓ VERIFIED | Grep in `src/` finds zero matches; absent from `package.json`. Smoke assertion 30 green. |

### Key Link Verification

| From | To | Via | Status | Details |
|------|-----|-----|--------|---------|
| `src/app/layout.tsx` | `@/modules/theme` (barrel) | `import { getTheme, ThemeProvider, ThemeScript } from "@/modules/theme"` | ✓ WIRED | Line 4 import; line 32 `await getTheme()`; lines 37/41 render `<ThemeScript />` and `<ThemeProvider theme={theme}>`. |
| `<html>` SSR attribute | resolved theme value | `data-theme={theme !== "system" ? theme : undefined}` | ✓ WIRED | Line 35. React 19 strips `undefined` attrs ⇒ omitted when system. |
| `<ThemeScript />` | `<head>` first child position | JSX order in layout | ✓ WIRED | Lines 36-38: `<head><ThemeScript /></head>` before `<body>`. |
| `<ThemeScript />` | cookie reader (client-side) | inline `<script>` reads `document.cookie` via regex | ✓ WIRED | `theme-script.tsx:32` builds regex with `THEME_STORAGE` cookie name; `decodeURIComponent` parses value. |
| `<ThemeScript />` | DOM `<html data-theme>` | `setAttribute("data-theme", r)` + `style.colorScheme = r` | ✓ WIRED | `theme-script.tsx:36-37`. |
| `setTheme` (server action) | cookie write | `cookies().set(THEME_STORAGE, data.theme, { ... })` | ✓ WIRED | `actions.ts:23-34`. |
| `setTheme` (server action) | DB sync | `db.Users.findOneAndUpdate({ uid: auth.userId }, { "preferences.theme": data.theme })` | ✓ WIRED (dormant in P4) | `actions.ts:45`. Auth gate currently returns null in P4 mock; branch activates in Phase 8 when `authorization()` returns real session. |
| `setTheme` (server action) | cache invalidation | `revalidatePath("/", "layout")` | ✓ WIRED | `actions.ts:51`. |
| `<ThemeToggle />` | `useTheme` hook | `const { theme, setTheme } = useTheme();` | ✓ WIRED | `theme-toggle.tsx:21`. |
| `useTheme` hook | `ThemeContext` | `use(ThemeContext)` | ✓ WIRED | `use-theme.ts:7`. |
| `ThemeProvider` | `setTheme` action | client provider imports + calls `setThemeAction` | ✓ WIRED | `provider.tsx:4, 63`. |
| `users/model.ts` | `THEME_MODES` enum | `enum: THEME_MODES` on `preferences.theme` field | ✓ WIRED | `model.ts:45`. Infra↔infra import is allowed by `eslint-plugin-boundaries`. |
| `intl/server/actions.ts setLocale` | DB dot-notation write | `db.Users.findOneAndUpdate({ uid }, { "preferences.locale": data.locale })` | ✓ WIRED | `intl/server/actions.ts:46`. Refactored in Plan 04-06 to match Phase 4 convention. |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|---------------------|--------|
| `<html data-theme>` | `theme` from `getTheme()` | server cookie (user.preferences in P8) | Yes — cookie-driven; falls back to DEFAULT_THEME ("system") which conditionally omits attr | ✓ FLOWING |
| `<ThemeScript />` | cookie value | `document.cookie` regex | Yes — at runtime in browser; falls back to matchMedia | ✓ FLOWING |
| `<ThemeProvider theme={theme}>` | initial `theme` prop | server-resolved `getTheme()` | Yes — hydration handoff from SSR | ✓ FLOWING |
| `<ThemeToggle />` | `theme` from `useTheme()` | `ThemeContext` populated by provider | Yes — same source-of-truth as SSR + provider | ✓ FLOWING |
| `db.Users.preferences.theme` | DB write | `setTheme` action receives validated `data.theme` | Yes — dot-notation atomic op; dormant until Phase 8 auth | ✓ FLOWING (dormant) |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Foundations smoke (94 assertions, includes 11 Phase 4 invariants) | `bun run check:foundations` | exit 0 (per orchestrator) | ✓ PASS |
| Build compiles (TypeScript + Next 16) | `bun run build` | succeeds (per orchestrator) | ✓ PASS |
| `SetThemeBody.safeParseAsync({ theme: "dark" })` accepts | smoke assertion 34 | success: true | ✓ PASS |
| `SetThemeBody.safeParseAsync({ theme: "invalid" })` rejects with i18n key | smoke assertion 34 | `error.issues[0].message === "errors.theme_invalid"` | ✓ PASS |
| `THEME_MODES === ["light","dark","system"]` | smoke assertion 26 | array length 3, all three modes present | ✓ PASS |
| `DEFAULT_THEME === "system"` | smoke assertion 26 | true | ✓ PASS |
| `THEME_STORAGE.endsWith(":theme")` and TTL = 1 year | smoke assertion 25 | both true | ✓ PASS |
| Catalog parity en vs es (deep key equality) | smoke assertion 19 + new keys 35 | sorted key sets equal; all 5 new keys present in both | ✓ PASS |

### Probe Execution

No phase-specific probes declared in PLAN/SUMMARY. The smoke harness `scripts/check-foundations.ts` (executed by orchestrator) is the single probe for this phase. Result: 94 assertions pass (PASS).

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| THEME-01 | 04-03 + 04-08 | `globals.css` con `@theme` y overrides `[data-theme="dark"]`; sin `tailwind.config.js`, sin `next-themes` | ✓ SATISFIED | `src/app/globals.css` (verified above). Anti-pattern absence confirmed by smoke 29-30. |
| THEME-02 | 04-02 + 04-04 + 04-05 + 04-07 | Módulo `src/modules/theme/` con server queries/actions, client provider, components, hooks | ✓ SATISFIED | Module structure complete, barrel exports all expected symbols; mounted in root layout. |
| THEME-03 | 04-07 | SSR sin flicker: `<html data-theme>` server-side; inline script para resolver `system` antes del paint | ✓ SATISFIED (mechanically) + ? human visual | All wiring landed (layout.tsx + theme-script.tsx). Visual flash-absence requires human UAT (see human_verification). |
| THEME-04 | 04-05 | Theme switcher visible en topbar dashboard y en `/settings/theme` | DEFERRED → Phase 9 | `<ThemeToggle />` shipped + exportable (Phase 4); topbar/settings mount per D-45 land in Phase 9. |
| THEME-05 | 04-01 | Constantes `THEME_STORAGE` en `src/constants/index.ts` | ✓ SATISFIED | Lines 9-10 of `src/constants/index.ts`. Stub removed from `environments.ts` (smoke 31). |

All 5 declared requirement IDs from Phase 4 PLAN frontmatter are accounted for (4 SATISFIED, 1 partially DEFERRED for the topbar/settings mount per D-45 — toggle artifact itself shipped).

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `src/modules/theme/client/theme-script.tsx` | 31 | Inline `<script>` interpolates `THEME_STORAGE` without `JSON.stringify` escape | ⚠️ Warning (REVIEW CR-01) | If `APP_NAME` contains `"`, `\`, or `</script>`, script either breaks or allows injection. `APP_NAME` is operator-controlled (env var), so threat is theoretical for v1, but defense-in-depth is desirable. Non-blocking for goal achievement. |
| `src/modules/theme/client/provider.tsx` | 58-70 | Manual `useCallback` wiring | ⚠️ Warning (REVIEW WR-01) | Contradicts AGENTS.md Stack table: "No manual `useMemo`/`useCallback` wiring is expected" under React Compiler. Functional but stylistic drift; convention promise weakened. Non-blocking. |
| `src/modules/theme/client/provider.tsx` | 40-42 | Lazy `useState` initializer reads `window.matchMedia` during SSR | ⚠️ Warning (REVIEW WR-03) | Server returns "light", client may compute "dark" — invisible to DOM diff but downstream `resolvedTheme` consumers can hydration-mismatch. No consumer renders `resolvedTheme` text/css today; latent issue. Non-blocking. |
| `src/modules/theme/components/theme-toggle.tsx` | 25-30 | `startTransition` swallows thrown rollback | ⚠️ Warning (REVIEW WR-02) | Toggle has no try/catch; failure surfaces as unhandled rejection with no user-visible feedback. UX hole; non-blocking for goal. |
| `src/modules/theme/server/validator.ts` | 5 | `z.enum(THEME_MODES, ...)` passes readonly tuple | ⚠️ Warning (REVIEW WR-04) | Runtime parse works (smoke 34 green); inferred TS type may drift to `string` under strict mode. Verify via `tsc --noEmit`. Non-blocking. |
| `src/modules/theme/interfaces/` | — | Folder not in canonical module structure | ℹ️ Info (REVIEW IN-01) | Empty file (`export {};`). Adds noise to "all modules look identical" invariant. Recommended delete. Non-blocking. |
| `src/modules/theme/types/theme.ts` | 1 | Ceremonial re-export from `constants/themes` | ℹ️ Info (REVIEW IN-02) | Two import paths leak (`types/theme` vs `constants/themes`). Pick canonical. Non-blocking. |
| `src/app/globals.css` | 99-107 | Duplicate alias re-declaration in `:root, :root[data-theme="light"]` | ℹ️ Info (REVIEW IN-03) | Aliases identical to `@theme inline` lines 64-69; intentional documentation but creates two sources of truth. Non-blocking. |
| `src/modules/database/users/model.ts` | 7-8 | `database/` imports from `intl/` and `theme/` for enum values | ℹ️ Info (REVIEW IN-04) | Allowed by `eslint-plugin-boundaries` (all three are infra). Latent circular-import risk if `intl/constants/locales.ts` or `theme/constants/themes.ts` grow imports from `database/`. Non-blocking; add explanatory comment. |

### Human Verification Required

5 items require human / browser UAT. See `human_verification` frontmatter for full details. Summary:

1. **SSR reload on dark — no white flash** (SC #1) — DevTools Network "Disable cache" + cookie set + reload; visually confirm `<html data-theme="dark">` in view-source already + no flash.
2. **Toggle persists across nav + reload** (SC #2) — Cookie roundtrip across navigation requires real browser session.
3. **No flash when cookie absent + OS dark** (SC #3) — Pre-paint matchMedia resolution only observable in browser.
4. **matchMedia listener cleanup (StrictMode)** (Hidden-E) — `getEventListeners(window)` accounting in DevTools.
5. **setTheme cookie roundtrip + DB sync** (Hidden-A) — cURL the action + inspect Set-Cookie + DB query; auth branch dormant in Phase 4.

### Gaps Summary

**Status revised to `gaps_found` after human review (2026-05-29).** The mechanical wiring of Phase 4 is sound (build green, 94 smoke assertions pass, all SCs except visual UAT verified), but four convention / structural gaps were raised by the project owner during verification. These are blocking the phase goal of *"convenciones tan claras y replicables que cualquier IA escribe código indistinguible del que escribiría el dueño"* (PROJECT.md core value) and must be closed before Phase 4 can be marked complete.

#### Gap G-01 — `src/modules/theme/client/` folder must be renamed to `components/`

- **Where:** `src/modules/theme/client/provider.tsx`, `src/modules/theme/client/theme-script.tsx`.
- **Rule violated:** `src/modules/AGENTS.md` does not list `client/` as a canonical module folder. The intl module uses `components/` (e.g. `src/modules/intl/components/locale-switcher.tsx`) regardless of `"use client"` directive.
- **Owner feedback:** "Por que los provider.tsx y theme-script.tsx están en client, deberían estar en components. Te paso lo mismo en la fase anterior." Recurring miss — same feedback was raised against Phase 3 work.
- **Fix scope:**
  1. Rename `src/modules/theme/client/` → `src/modules/theme/components/`.
  2. Update import paths in `src/modules/theme/index.ts` (barrel) and `src/app/layout.tsx` (consumer).
  3. Re-run `bun run build` + `bun run check:foundations`.
  4. Add a note to `src/modules/AGENTS.md` explicitly forbidding `client/` so the convention is documented.

#### Gap G-02 — `src/modules/theme/interfaces/` must be removed; standardize on `types/`

- **Where:** `src/modules/theme/interfaces/index.ts` (empty placeholder).
- **Rule violated:** Modules must pick one of `interfaces/` or `types/`, never both. Project convention is `types/` (per `src/modules/intl/types/` and `src/modules/session/types/`).
- **Owner feedback:** "En el modulo de theme tambien agregaste interfaces y types. Es o una o la otra, la nomenclatura general es types."
- **Fix scope:**
  1. Delete `src/modules/theme/interfaces/` entirely.
  2. If the placeholder was meant to host future component-prop interfaces, those go in `src/modules/theme/types/` next to existing `theme.ts`.
  3. Update `src/modules/AGENTS.md` to forbid `interfaces/` explicitly.
  4. Re-run smoke gate.

#### Gap G-03 — `src/app/globals.css` should be `globals.scss`

- **Where:** `src/app/globals.css`.
- **Rule:** Project preference is SCSS for global stylesheets. Even if rarely edited, when edits happen the file should be SCSS so nesting / variables / mixins are available.
- **Owner feedback:** "Definamos el css como scss. Es poco probable que se toque css, pero si se va a hacer. Al menos hacerlo con scss."
- **Fix scope:**
  1. `git mv src/app/globals.css src/app/globals.scss`.
  2. Update import in `src/app/layout.tsx` from `./globals.css` → `./globals.scss`.
  3. `bun add -D sass` (Next 16 auto-detects the Sass loader when `sass` is installed).
  4. Verify Tailwind 4's `@import "tailwindcss";` and `@theme inline { … }` block still compile under Sass preprocessing.
  5. Update `scripts/check-foundations.ts` invariants 28-30 to read `src/app/globals.scss`.
  6. Update `AGENTS.md` theming subsection: replace `globals.css` references with `globals.scss`.
  7. Re-run `bun run build` + smoke gate.

#### Gap G-04 — Brand `*-foreground` tokens must derive from a `--color-light` / `--color-dark` pair, not from the lightest stop of the scale

- **Where:** `src/app/globals.css` (lines around 64-69 — alias block) and the `[data-theme="dark"]` override.
- **Rule violated:** Currently `--color-primary-foreground: var(--color-primary-50)` — i.e. the lightest stop of the same brand scale. The owner's intended model is:
  - Define a flat `--color-light` (close to white) and `--color-dark` (close to black) in `@theme inline`.
  - For each brand alias like `--color-primary: var(--color-primary-600)`, the foreground should be either `--color-light` or `--color-dark`, chosen so the text-on-brand pair has visible contrast against the *chosen* `--color-primary` stop (not the brand's own lightest tone, which has poor contrast when the brand stop is also light).
  - Same logic for `--color-secondary-foreground` and `--color-accent-foreground`.
- **Owner feedback:** "Está mal planteado el foreground de los brands color. Estás tomando su valor mínimo de color `--color-primary-foreground: var(--color-primary-50)`. Esto en realidad debería ser definido por un light o dark definidos en el css. Ej: Si nosotros definimos a `--color-primary-600` como el `--color-primary`, su color de foreground debe ser `--color-light` o `--color-dark` en función de si tiene un contraste visible."
- **Fix scope:**
  1. In `@theme inline`, add `--color-light: oklch(<near-white>);` and `--color-dark: oklch(<near-black>);`.
  2. For each brand family (primary, secondary, accent), set `--color-<brand>-foreground` to whichever of `--color-light` / `--color-dark` yields visible contrast against the *active* `--color-<brand>` value — both in the light and dark theme blocks.
  3. Document the rule in `AGENTS.md` theming subsection.
  4. Update VALIDATION.md / `check-foundations.ts` if any token names changed.

---

#### Open items (still non-blocking, surface in REVIEW.md):

- **Visual UAT (SCs #1, #2, #3)** — must be confirmed by a human in a real browser AFTER gap closure lands (visual outcomes may shift with the SCSS migration + foreground recompute).
- **SC #5 (`/settings/theme`)** — explicitly deferred to Phase 9 per D-45/D-46. Toggle shipped exportable; mount in Phase 9.
- **REVIEW findings (1 CR, 5 WR, 4 IN)** — improvements (XSS hardening, React Compiler alignment, hydration-time provider state, toggle error UX, validator typing). These should be rolled into the same gap-closure plan that addresses G-01..G-04, since the affected files (`provider.tsx`, `theme-script.tsx`) are moving anyway under G-01.

**Deferred LINT-01 from `deferred-items.md`** (`src/types/intl.d.ts:16:29` boundaries violation, pre-existing from Phase 3) is unrelated to Phase 4 scope; not a gap against Phase 4 goal.

---

_Verified: 2026-05-29_
_Verifier: Claude (gsd-verifier)_
