---
phase: 04-theming-css-vars-tailwind-4
plan: 05
type: execute
wave: 3
depends_on: [04-02, 04-04]
files_modified:
  - src/modules/theme/client/provider.tsx
  - src/modules/theme/client/theme-script.tsx
  - src/modules/theme/hooks/use-theme.ts
  - src/modules/theme/components/theme-toggle.tsx
  - src/modules/theme/index.ts
autonomous: true
requirements: [THEME-02, THEME-04]
tags: [theming, client, react, ssr, matchmedia]

must_haves:
  truths:
    - "ThemeProvider is a 'use client' component that accepts { theme: ThemeMode; children: ReactNode } props and exposes { theme, resolvedTheme, systemTheme, setTheme } via ThemeContext"
    - "ThemeProvider mounts a single matchMedia('(prefers-color-scheme: dark)') listener on mount and removes it on unmount (always-mounted per D-38, listener never depends on theme state)"
    - "ThemeProvider syncs <html data-theme> and style.colorScheme whenever resolvedTheme changes"
    - "setTheme(next) performs an optimistic local state update, calls the server action, and rolls back local state + rethrows on error"
    - "ThemeScript is a SERVER component (no 'use client' directive) that renders <script dangerouslySetInnerHTML={{ __html: SCRIPT }} /> with the cookie name interpolated from THEME_STORAGE (NOT process.env)"
    - "The inline script wraps everything in try { ... } catch (_) { /* silent */ } so cookies-disabled / no-matchMedia envs degrade gracefully"
    - "The inline script sets BOTH data-theme attribute and style.colorScheme (D-16) so native scrollbars/form controls respect the theme"
    - "useTheme() reads ThemeContext via use(), throws 'useTheme must be used within a ThemeProvider' when context is null, returns the full context value"
    - "ThemeToggle is a 'use client' component that uses useTheme() + useTranslations('settings.theme'), renders a <select> with options light|dark|system, and calls setTheme(next) from the hook (NOT the server action directly)"
    - "Barrel src/modules/theme/index.ts re-exports THEME_MODES, DEFAULT_THEME, type ThemeMode, getTheme, getUserTheme, getRequestTheme, setTheme, type SetThemeBody, ThemeProvider, ThemeScript, ThemeToggle, useTheme"
    - "Covers CONTEXT decisions D-14 (ThemeScript server component path `src/modules/theme/client/theme-script.tsx`, mounted in `<head>` BEFORE NextIntlClientProvider and Session), D-15 (inline script form — cookie regex match, system fallback via matchMedia, setAttribute data-theme + style.colorScheme), D-18 (script wraps everything in try/catch — degrades silently), D-36 (ThemeProvider 'use client' with `{ theme: ThemeMode; children }` props), D-37 (provider state: useState theme + systemTheme; resolvedTheme derived), D-39 (DOM sync effect on resolvedTheme change), D-40 (optimistic setTheme + rollback on error + rethrow), D-41 (useTheme + null guard throw `<useTheme> must be used within a <ThemeProvider>`), D-43 (ThemeToggle simple v1 — no `variant` prop, mirror LocaleSwitcher shape), D-44 (i18n labels via `useTranslations('settings.theme')`)"
  artifacts:
    - path: "src/modules/theme/client/provider.tsx"
      provides: "ThemeProvider client component + ThemeContext"
      exports: ["ThemeProvider", "ThemeContext"]
    - path: "src/modules/theme/client/theme-script.tsx"
      provides: "ThemeScript server component emitting inline <script>"
      exports: ["ThemeScript"]
    - path: "src/modules/theme/hooks/use-theme.ts"
      provides: "useTheme hook returning { theme, resolvedTheme, systemTheme, setTheme }"
      exports: ["useTheme"]
    - path: "src/modules/theme/components/theme-toggle.tsx"
      provides: "ThemeToggle simple <select> component"
      exports: ["ThemeToggle"]
    - path: "src/modules/theme/index.ts"
      provides: "module public barrel"
      exports: ["THEME_MODES", "DEFAULT_THEME", "ThemeMode", "getTheme", "getUserTheme", "getRequestTheme", "setTheme", "SetThemeBody", "ThemeProvider", "ThemeScript", "ThemeToggle", "useTheme"]
  key_links:
    - from: "src/modules/theme/client/provider.tsx"
      to: "src/modules/theme/server/actions.ts"
      via: "import { setTheme as setThemeAction } from ../server/actions"
      pattern: 'import \{ setTheme as setThemeAction \} from "\.\./server/actions"'
    - from: "src/modules/theme/client/theme-script.tsx"
      to: "src/constants/index.ts"
      via: "import { THEME_STORAGE } from @/constants"
      pattern: 'import \{ THEME_STORAGE \} from "@/constants"'
    - from: "src/modules/theme/hooks/use-theme.ts"
      to: "src/modules/theme/client/provider.tsx"
      via: "import { ThemeContext } from ../client/provider"
      pattern: 'import \{ ThemeContext \} from "\.\./client/provider"'
    - from: "src/modules/theme/components/theme-toggle.tsx"
      to: "src/modules/theme/hooks/use-theme.ts"
      via: "import { useTheme } from ../hooks/use-theme"
      pattern: 'import \{ useTheme \} from "\.\./hooks/use-theme"'
---

<objective>
Ship the theme module's client surface: (1) ThemeProvider client component with matchMedia listener + DOM sync + optimistic setTheme; (2) ThemeScript server component that emits an inline <script> resolving theme before first paint; (3) useTheme hook with use(Context) + null guard; (4) ThemeToggle client component mirroring LocaleSwitcher shape with i18n labels; (5) module barrel index.ts exposing the public surface. Satisfies THEME-02 (client layer) and THEME-04 (ThemeToggle exists and is exportable). ThemeToggle is shipped but NOT mounted in Phase 4 (mount deferred to Phase 9 per D-45).

Purpose: The client surface is what Plan 07 (root layout) consumes. ThemeProvider provides the React context for useTheme(). ThemeScript is the SSR no-flicker primitive that runs before first paint. ThemeToggle is the standalone toggle component that pages can import. The barrel is the public boundary downstream code imports.

Output:
- 5 new files under src/modules/theme/.
- Module is fully importable from @/modules/theme with all symbols required by Plan 07 (ThemeProvider, ThemeScript, getTheme) and Plan 09 (Phase 9 will consume ThemeToggle).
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
<!-- Phase 3 analog files — executor mirrors with theme renames + replaces zustand with plain React state in the provider -->

From src/modules/intl/components/locale-switcher.tsx (analog for theme-toggle.tsx):
```tsx
"use client";
import { useLocale } from "next-intl";
import { useTransition } from "react";
import { SUPPORTED_LOCALES, type SupportedLocale } from "../constants/locales";
import { setLocale } from "../server/actions";

export function LocaleSwitcher() {
    const current = useLocale() as SupportedLocale;
    const [isPending, startTransition] = useTransition();

    function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
        const next = event.target.value as SupportedLocale;
        startTransition(async () => {
            await setLocale({ locale: next });
        });
    }

    return (
        <select value={current} onChange={handleChange} disabled={isPending} aria-label="Language">
            {SUPPORTED_LOCALES.map((locale) => (
                <option key={locale} value={locale}>
                    {locale}
                </option>
            ))}
        </select>
    );
}
```

From src/modules/session/hooks/use-auth.ts (analog for use-theme.ts — same use(Context) + null guard + throw shape, but session uses zustand store; theme uses plain context):
```ts
"use client";
import { use } from "react";
import { useStore } from "zustand";
import { SessionStoreContext } from "../store/session";

export const useAuth = () => {
    const session = use(SessionStoreContext);
    if (!session) throw new Error("useAuth must be used within a SessionProvider");
    // ...zustand selectors...
};
```

From src/modules/intl/index.ts (analog for theme/index.ts barrel):
```ts
export { SUPPORTED_LOCALES, DEFAULT_LOCALE } from "./constants/locales";
export type { SupportedLocale } from "./types/locale";
export * from "./helpers";
export { getLocale, getUserLocale, getRequestLocale } from "./server/queries";
export { setLocale } from "./server/actions";
export type { SetLocaleBody } from "./server/validator";
export { LocaleSwitcher } from "./components/locale-switcher";
export * from "./hooks";
```

Provider + ThemeScript have NO direct codebase analog — use RESEARCH § "Pattern 2" (lines 234-264) and § "Pattern 3" (lines 290-356) as verbatim source.
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Create client/provider.tsx (ThemeProvider + ThemeContext) and hooks/use-theme.ts</name>
  <files>src/modules/theme/client/provider.tsx, src/modules/theme/hooks/use-theme.ts</files>
  <read_first>
    - .planning/phases/04-theming-css-vars-tailwind-4/04-RESEARCH.md § "Pattern 3: <ThemeProvider /> with always-mounted matchMedia listener" lines 290-356 (verbatim implementation skeleton)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-PATTERNS.md § "src/modules/theme/client/provider.tsx" lines 326-410 (mirror notes; departs from session-provider on zustand)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-PATTERNS.md § "src/modules/theme/hooks/use-theme.ts" lines 414-458
    - src/modules/session/hooks/use-auth.ts (shape for use(Context) + null guard + throw)
    - src/modules/theme/server/actions.ts (Plan 04 — confirm setTheme export to import as setThemeAction)
    - src/modules/theme/constants/themes.ts (Plan 02 — confirm THEME_MODES, type ThemeMode exports)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-CONTEXT.md § D-36 (props shape), § D-37 (state shape), § D-38 (matchMedia listener ALWAYS mounted, independent of theme state), § D-39 (DOM sync effect on resolvedTheme), § D-40 (optimistic update + rollback on error), § D-41 (useTheme validation throw message)
    - src/modules/AGENTS.md § "Componentes" (useState lazy init, NO useRef due to react-hooks/refs rule in React 19)
  </read_first>
  <action>
    Create src/modules/theme/client/provider.tsx:
    1. First line: "use client"; directive.
    2. Imports: `import { createContext, useCallback, useEffect, useState, type ReactNode } from "react";`, `import { setTheme as setThemeAction } from "../server/actions";`, `import { THEME_MODES, type ThemeMode } from "../constants/themes";`
    3. Type aliases (NOT exported except via barrel later): `type ResolvedTheme = "light" | "dark";` and `type ThemeContextValue = { theme: ThemeMode; resolvedTheme: ResolvedTheme; systemTheme: ResolvedTheme; setTheme: (next: ThemeMode) => Promise<void>; };`
    4. `export const ThemeContext = createContext<ThemeContextValue | null>(null);` (must be exported — consumed by useTheme() in same plan).
    5. Props type `type ThemeProviderProps = { theme: ThemeMode; children: ReactNode; };` per D-36.
    6. `export function ThemeProvider({ theme: initial, children }: ThemeProviderProps) { ... }` per D-37/D-38/D-39/D-40:
       - `const [theme, setThemeState] = useState<ThemeMode>(initial);`
       - `const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(() => typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");` (lazy init for SSR safety)
       - `const resolvedTheme: ResolvedTheme = theme === "system" ? systemTheme : theme;` (derived value — never persisted as state)
       - Effect 1 (matchMedia listener, ALWAYS mounted — D-38): `useEffect(() => { const mq = window.matchMedia("(prefers-color-scheme: dark)"); const handler = (e: MediaQueryListEvent) => setSystemTheme(e.matches ? "dark" : "light"); mq.addEventListener("change", handler); return () => mq.removeEventListener("change", handler); }, []);` (empty deps — listener stays mounted across theme state changes).
       - Effect 2 (DOM sync — D-39): `useEffect(() => { const html = document.documentElement; html.setAttribute("data-theme", resolvedTheme); html.style.colorScheme = resolvedTheme; }, [resolvedTheme]);` (covers both explicit pref change AND OS swap when pref === "system").
       - setTheme callback (D-40 optimistic update + rollback): `const setTheme = useCallback(async (next: ThemeMode) => { if (!THEME_MODES.includes(next)) return; const previous = theme; setThemeState(next); const [error] = await setThemeAction({ theme: next }); if (error) { setThemeState(previous); throw error; } }, [theme]);`
       - `return <ThemeContext.Provider value={{ theme, resolvedTheme, systemTheme, setTheme }}>{children}</ThemeContext.Provider>;`
    7. JSDoc in Spanish above ThemeProvider explaining intent: bridging server-rendered theme into a client context; matchMedia listener always mounted for accurate systemTheme; DOM sync covers both explicit toggles and OS swaps when pref is "system".

    Create src/modules/theme/hooks/use-theme.ts:
    1. First line: "use client";
    2. Imports: `import { use } from "react";`, `import { ThemeContext } from "../client/provider";`
    3. Body (per D-41 + RESEARCH § Code Examples / useTheme hook lines 656-665): `export function useTheme() { const ctx = use(ThemeContext); if (!ctx) throw new Error("useTheme must be used within a ThemeProvider"); return ctx; }`

    No zustand selectors (context is a plain object, not a store). Return entire context. Formatting: tabs(4), printWidth 180, double-quoted strings, semicolons per .prettierrc.
  </action>
  <verify>
    <automated>test -f src/modules/theme/client/provider.tsx &amp;&amp; test -f src/modules/theme/hooks/use-theme.ts &amp;&amp; head -1 src/modules/theme/client/provider.tsx | grep -qE '^"use client";$' &amp;&amp; head -1 src/modules/theme/hooks/use-theme.ts | grep -qE '^"use client";$' &amp;&amp; grep -q 'export const ThemeContext = createContext' src/modules/theme/client/provider.tsx &amp;&amp; grep -q 'export function ThemeProvider' src/modules/theme/client/provider.tsx &amp;&amp; grep -q 'setTheme as setThemeAction' src/modules/theme/client/provider.tsx &amp;&amp; grep -q 'matchMedia("(prefers-color-scheme: dark)")' src/modules/theme/client/provider.tsx &amp;&amp; grep -q 'addEventListener("change", handler)' src/modules/theme/client/provider.tsx &amp;&amp; grep -q 'removeEventListener("change", handler)' src/modules/theme/client/provider.tsx &amp;&amp; grep -q 'html.setAttribute("data-theme", resolvedTheme)' src/modules/theme/client/provider.tsx &amp;&amp; grep -q 'html.style.colorScheme = resolvedTheme' src/modules/theme/client/provider.tsx &amp;&amp; grep -q 'export function useTheme' src/modules/theme/hooks/use-theme.ts &amp;&amp; grep -q 'use(ThemeContext)' src/modules/theme/hooks/use-theme.ts &amp;&amp; grep -q 'useTheme must be used within a ThemeProvider' src/modules/theme/hooks/use-theme.ts &amp;&amp; bun build</automated>
  </verify>
  <acceptance_criteria>
    - File presence: src/modules/theme/client/provider.tsx starts with "use client";
    - Source assertion: file imports { createContext, useCallback, useEffect, useState, type ReactNode } from "react"
    - Source assertion: file imports setTheme as setThemeAction from "../server/actions"
    - Source assertion: file imports { THEME_MODES, type ThemeMode } from "../constants/themes"
    - Source assertion: file declares `export const ThemeContext = createContext<ThemeContextValue | null>(null);`
    - Source assertion: file declares `export function ThemeProvider({ theme: initial, children }: ThemeProviderProps)`
    - Source assertion: provider contains TWO useEffect calls — first with [] deps (matchMedia listener), second with [resolvedTheme] deps (DOM sync)
    - Source assertion: matchMedia listener uses addEventListener("change", ...) and returns cleanup removeEventListener("change", ...)
    - Source assertion: provider sets html.setAttribute("data-theme", resolvedTheme) AND html.style.colorScheme = resolvedTheme in the DOM sync effect
    - Source assertion: setTheme callback (a) updates local state optimistically, (b) calls setThemeAction({ theme: next }), (c) rolls back local state and re-throws on error
    - File presence: src/modules/theme/hooks/use-theme.ts starts with "use client";
    - Source assertion: hook calls use(ThemeContext) and throws exactly `new Error("useTheme must be used within a ThemeProvider")` when null
    - Behavior: `bun build` completes without errors
    - Behavior: `bun lint` passes (no React-hooks lint violations; provider does not use useRef per react-hooks/refs rule)
  </acceptance_criteria>
  <done>
    ThemeProvider mounted with matchMedia listener (always on), DOM sync effect, optimistic setTheme with rollback; useTheme() validates context and returns full value; both files type-check and build.
  </done>
</task>

<task type="auto">
  <name>Task 2: Create client/theme-script.tsx (server component with inline <script>) and components/theme-toggle.tsx</name>
  <files>src/modules/theme/client/theme-script.tsx, src/modules/theme/components/theme-toggle.tsx</files>
  <read_first>
    - .planning/phases/04-theming-css-vars-tailwind-4/04-RESEARCH.md § "Pattern 2: Inline <script> in <head>" lines 234-264 (verbatim script string for theme-script.tsx)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-RESEARCH.md § "Pattern 4: <ThemeToggle />" lines 362-393 (verbatim implementation for theme-toggle.tsx)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-PATTERNS.md § "src/modules/theme/client/theme-script.tsx" lines 461-492 (invariants list)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-PATTERNS.md § "src/modules/theme/components/theme-toggle.tsx" lines 281-323
    - src/modules/intl/components/locale-switcher.tsx (analog for theme-toggle.tsx; CRITICAL difference: theme-toggle uses useTheme() from this module which already wraps the action with optimistic update, NOT the raw server action like locale-switcher does)
    - src/constants/index.ts (Plan 01 — confirm THEME_STORAGE export)
    - src/modules/theme/hooks/use-theme.ts (Task 1 — confirm useTheme export)
    - src/modules/theme/constants/themes.ts (Plan 02 — confirm THEME_MODES, type ThemeMode exports)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-CONTEXT.md § D-14 (theme-script.tsx lives in client/ but is a SERVER component — no "use client" directive), § D-15 (script string body), § D-16 (sets BOTH data-theme + color-scheme), § D-17 (no .dark class), § D-18 (try/catch silent), § D-43 (toggle simple v1, no variant prop), § D-44 (i18n labels via useTranslations("settings.theme")), § D-45 (mount deferred to Phase 9 — do not mount in topbar/anywhere in Phase 4), § D-46 (no auto-mount in root layout)
  </read_first>
  <action>
    Create src/modules/theme/client/theme-script.tsx (this is a SERVER component despite living in client/ per D-14 — DO NOT add "use client" directive):
    1. Imports: `import { THEME_STORAGE } from "@/constants";` (NO process.env — per AGENTS.md single-reader rule).
    2. Export the function `ThemeScript()` returning `<script dangerouslySetInnerHTML={{ __html: script }} />`.
    3. The script constant is a template-string-interpolated minified IIFE. Copy the exact string verbatim from RESEARCH § Pattern 2 lines 251-260:
       - Wraps the body in `try { ... } catch(_) { /* fail silent */ }` (D-18).
       - Reads cookie via `document.cookie.match(new RegExp("(?:^|;\\\\s*)" + n.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\$&") + "=([^;]+)"))` where n is the cookie name (interpolated from THEME_STORAGE).
       - Decodes match group via decodeURIComponent.
       - Strict check `if (p === "light" || p === "dark") resolved = p; else resolved = matchMedia('(prefers-color-scheme: dark)').matches ? "dark" : "light";` (D-15 + Pattern 2 + T-04-04 mitigation layer).
       - Sets BOTH `document.documentElement.setAttribute("data-theme", resolved)` AND `document.documentElement.style.colorScheme = resolved` (D-16).
       - Trailing `.trim()` on the template literal so the rendered script starts at line 1.
       - DOM API (setAttribute, style.colorScheme) — NEVER innerHTML, NEVER eval. The script must never become an XSS surface (T-04-02 mitigation).
    4. JSDoc in Spanish above ThemeScript (D-14, D-15): explain why this lives in client/ despite being a server component (it emits client-side runtime markup — the directory groups everything related to client-side runtime, including SSR'd inline scripts); explain why inline <script dangerouslySetInnerHTML> instead of next/script beforeInteractive (synchronous HTML-parser execution before first paint per RESEARCH Anti-pattern 1).

    Create src/modules/theme/components/theme-toggle.tsx:
    1. First line: "use client";
    2. Imports: `import { useTranslations } from "next-intl";`, `import { useTransition } from "react";`, `import { THEME_MODES, type ThemeMode } from "../constants/themes";`, `import { useTheme } from "../hooks/use-theme";` — note: NO direct import of setTheme from "../server/actions" (the hook wraps it with optimistic update + rollback already).
    3. `export function ThemeToggle()` per RESEARCH § Pattern 4 verbatim:
       - `const { theme, setTheme } = useTheme();`
       - `const t = useTranslations("settings.theme");`
       - `const [isPending, startTransition] = useTransition();`
       - `function handleChange(event: React.ChangeEvent<HTMLSelectElement>) { const next = event.target.value as ThemeMode; startTransition(async () => { await setTheme(next); }); }`
       - `return <select value={theme} onChange={handleChange} disabled={isPending} aria-label={t("title")}>{ THEME_MODES.map((mode) => (<option key={mode} value={mode}>{t(mode)}</option>)) }</select>;`
    4. Per D-44, options render via t("light"), t("dark"), t("system"); aria-label uses t("title"). The i18n keys are added to en.json + es.json in Plan 08 (settings.theme.{title,light,dark,system}).
    5. Per D-43, no variant prop; per D-45 + D-46, the toggle is NOT mounted anywhere in Phase 4 — it is exported for Phase 9 consumption only.
  </action>
  <verify>
    <automated>test -f src/modules/theme/client/theme-script.tsx &amp;&amp; test -f src/modules/theme/components/theme-toggle.tsx &amp;&amp; ! head -1 src/modules/theme/client/theme-script.tsx | grep -q '"use client"' &amp;&amp; grep -q 'import \{ THEME_STORAGE \} from "@/constants";' src/modules/theme/client/theme-script.tsx &amp;&amp; grep -q 'export function ThemeScript' src/modules/theme/client/theme-script.tsx &amp;&amp; grep -q 'dangerouslySetInnerHTML' src/modules/theme/client/theme-script.tsx &amp;&amp; grep -q 'document.cookie.match' src/modules/theme/client/theme-script.tsx &amp;&amp; grep -q 'matchMedia' src/modules/theme/client/theme-script.tsx &amp;&amp; grep -q 'setAttribute("data-theme"' src/modules/theme/client/theme-script.tsx &amp;&amp; grep -q 'colorScheme' src/modules/theme/client/theme-script.tsx &amp;&amp; grep -qE 'try\s*\{' src/modules/theme/client/theme-script.tsx &amp;&amp; ! grep -q 'process\.env' src/modules/theme/client/theme-script.tsx &amp;&amp; head -1 src/modules/theme/components/theme-toggle.tsx | grep -qE '^"use client";$' &amp;&amp; grep -q 'import \{ useTranslations \} from "next-intl";' src/modules/theme/components/theme-toggle.tsx &amp;&amp; grep -q 'import \{ useTheme \} from "\.\./hooks/use-theme";' src/modules/theme/components/theme-toggle.tsx &amp;&amp; grep -q 'export function ThemeToggle' src/modules/theme/components/theme-toggle.tsx &amp;&amp; grep -q 'useTranslations("settings.theme")' src/modules/theme/components/theme-toggle.tsx &amp;&amp; grep -q 'THEME_MODES.map' src/modules/theme/components/theme-toggle.tsx &amp;&amp; ! grep -q 'from "\.\./server/actions"' src/modules/theme/components/theme-toggle.tsx &amp;&amp; bun build</automated>
  </verify>
  <acceptance_criteria>
    - File presence: src/modules/theme/client/theme-script.tsx does NOT start with "use client" (server component per D-14)
    - Source assertion: file imports THEME_STORAGE from "@/constants" (NOT from process.env)
    - Source assertion: file exports function ThemeScript() which returns JSX `<script dangerouslySetInnerHTML={...} />`
    - Source assertion: the script string contains document.cookie.match, matchMedia, setAttribute("data-theme", and colorScheme
    - Source assertion: the script string is wrapped in `try { ... } catch (_) { ... }` (silent failure per D-18)
    - Source assertion: the script string uses DOM API (setAttribute, style.colorScheme) — NOT innerHTML, eval, or new Function
    - Source removal: file does NOT contain process.env anywhere (T-04-02 mitigation; constants barrel only)
    - File presence: src/modules/theme/components/theme-toggle.tsx starts with "use client";
    - Source assertion: file imports useTranslations from "next-intl", useTransition from "react", useTheme from "../hooks/use-theme", THEME_MODES/type ThemeMode from "../constants/themes"
    - Source removal: file does NOT import setTheme from "../server/actions" (the toggle calls useTheme().setTheme which already wraps the action with optimistic update)
    - Source assertion: file calls useTranslations("settings.theme") per D-44
    - Source assertion: <select> renders THEME_MODES.map(...) with {t(mode)} as option text and t("title") as aria-label
    - Source assertion: file does NOT include any layout-mount call (no app/... import, no provider mount — Phase 4 ships the component standalone per D-45/D-46)
    - Behavior: bun build succeeds
    - Behavior: bun lint passes
  </acceptance_criteria>
  <done>
    ThemeScript is a server component that emits an inline <script> reading THEME_STORAGE from @/constants, matchMedia-resolving system theme, setting data-theme + colorScheme via DOM API in a try/catch. ThemeToggle is a client <select> using useTheme + useTranslations("settings.theme"). Neither is mounted in any page in Phase 4.
  </done>
</task>

<task type="auto">
  <name>Task 3: Create module barrel src/modules/theme/index.ts</name>
  <files>src/modules/theme/index.ts</files>
  <read_first>
    - src/modules/intl/index.ts (analog — exact barrel shape with theme renames)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-PATTERNS.md § "src/modules/theme/index.ts" lines 501-534 (verbatim adaptation)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-CONTEXT.md § D-21 (public exports list)
    - All Phase 4 files created so far to confirm export names: constants/themes.ts (THEME_MODES, DEFAULT_THEME, ThemeMode), types/theme.ts (ThemeMode re-export), server/queries.ts (getTheme, getUserTheme, getRequestTheme), server/actions.ts (setTheme), server/validator.ts (SetThemeBody), client/provider.tsx (ThemeProvider), client/theme-script.tsx (ThemeScript), components/theme-toggle.tsx (ThemeToggle), hooks/use-theme.ts (useTheme)
  </read_first>
  <action>
    Create src/modules/theme/index.ts with the following exports in this exact order (mirror of intl barrel; per D-21):
    1. `export { THEME_MODES, DEFAULT_THEME } from "./constants/themes";`
    2. `export type { ThemeMode } from "./constants/themes";` (re-export the source-of-truth ThemeMode type from constants — the types/theme.ts re-export is for module-internal use; barrel exposes the canonical path)
    3. `export { getTheme, getUserTheme, getRequestTheme } from "./server/queries";`
    4. `export { setTheme } from "./server/actions";`
    5. `export type { SetThemeBody } from "./server/validator";`
    6. `export { ThemeProvider } from "./client/provider";`
    7. `export { ThemeScript } from "./client/theme-script";`
    8. `export { ThemeToggle } from "./components/theme-toggle";`
    9. `export { useTheme } from "./hooks/use-theme";`

    A short header comment in Spanish is OK (mirror intl/index.ts:1-3): explain this is the public surface for @/modules/theme consumers; downstream code (Plan 07 layout, future Phase 9 pages) imports from this barrel only.

    Do NOT re-export ThemeContext (internal to the module — useTheme is the consumer entry-point). Do NOT re-export any helpers/* (theme has no helpers in Phase 4).
  </action>
  <verify>
    <automated>test -f src/modules/theme/index.ts &amp;&amp; grep -q 'export \{ THEME_MODES, DEFAULT_THEME \} from "\./constants/themes";' src/modules/theme/index.ts &amp;&amp; grep -q 'export type \{ ThemeMode \} from "\./constants/themes";' src/modules/theme/index.ts &amp;&amp; grep -q 'export \{ getTheme, getUserTheme, getRequestTheme \} from "\./server/queries";' src/modules/theme/index.ts &amp;&amp; grep -q 'export \{ setTheme \} from "\./server/actions";' src/modules/theme/index.ts &amp;&amp; grep -q 'export type \{ SetThemeBody \} from "\./server/validator";' src/modules/theme/index.ts &amp;&amp; grep -q 'export \{ ThemeProvider \} from "\./client/provider";' src/modules/theme/index.ts &amp;&amp; grep -q 'export \{ ThemeScript \} from "\./client/theme-script";' src/modules/theme/index.ts &amp;&amp; grep -q 'export \{ ThemeToggle \} from "\./components/theme-toggle";' src/modules/theme/index.ts &amp;&amp; grep -q 'export \{ useTheme \} from "\./hooks/use-theme";' src/modules/theme/index.ts &amp;&amp; ! grep -q 'ThemeContext' src/modules/theme/index.ts &amp;&amp; bun build &amp;&amp; bun lint</automated>
  </verify>
  <acceptance_criteria>
    - File presence: src/modules/theme/index.ts exists and contains all 9 re-export lines in the specified order
    - Source assertion: exports include the runtime values THEME_MODES, DEFAULT_THEME, getTheme, getUserTheme, getRequestTheme, setTheme, ThemeProvider, ThemeScript, ThemeToggle, useTheme
    - Source assertion: exports include the type-only re-exports ThemeMode and SetThemeBody
    - Source removal: barrel does NOT re-export ThemeContext (internal to module)
    - Source removal: barrel does NOT contain a helpers re-export (no helpers/ folder in Phase 4 theme module)
    - Behavior: `bun -e 'import("./src/modules/theme/index.ts").then(m => { const expected = ["THEME_MODES","DEFAULT_THEME","getTheme","getUserTheme","getRequestTheme","setTheme","ThemeProvider","ThemeScript","ThemeToggle","useTheme"]; for (const k of expected) { if (!(k in m)) { console.error("missing:", k); process.exit(1); } } console.log("OK"); })'` exits 0 with stdout "OK"
    - Behavior: `bun build` succeeds
    - Behavior: `bun lint` passes
  </acceptance_criteria>
  <done>
    src/modules/theme/index.ts re-exports the full public surface; `import { ... } from "@/modules/theme"` resolves for every symbol Plan 07 (layout mount) and Plan 09 (future page mounts) will consume.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| server-rendered HTML → browser HTML parser | The inline `<script>` in `<ThemeScript />` is delivered as part of the SSR'd document. Same integrity as the page. |
| document.cookie → inline script | The script reads the `THEME_STORAGE` cookie, which is client-readable + writable (httpOnly: false). Tampered values are filtered by the strict enum check. |
| useTheme().setTheme → setTheme server action | Client component triggers the server-action write path; Next.js CSRF defaults guard the boundary. |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-04-01 | Tampering | Cookie value parsed by inline script | mitigate | Inline script uses strict `if (p === "light" || p === "dark") resolved = p; else resolved = matchMedia(...).matches ? "dark" : "light";` — any non-matching value falls through to the matchMedia branch. No path exists for a tampered cookie value to reach `<html data-theme>`. |
| T-04-02 | Injection (XSS via inline script value) | `<ThemeScript />` template-string interpolation | mitigate | (1) `THEME_STORAGE` cookie name interpolated server-side from `APP_NAME` (developer-controlled, not user input). (2) Cookie VALUE is parsed via regex match groups, passed only to DOM API (`setAttribute`, `style.colorScheme`) — never to `innerHTML`, `eval`, `new Function`, or document.write. No XSS surface. |
| T-04-04 | Tampering (`<html>` attribute injection via cookie) | Inline script strict check | mitigate | The strict `if (p === "light" || p === "dark")` enforces an enumerated value before the `setAttribute` call. Combined with Plan 04's `getRequestTheme` whitelist check, the DOM never receives an arbitrary string. |
</threat_model>

<verification>
- `bun lint` passes (no boundary violations; provider does not use `useRef` per `react-hooks/refs` rule in React 19).
- `bun build` succeeds (TypeScript strict mode validates ThemeContextValue + ThemeProviderProps).
- Module barrel `@/modules/theme` exposes the 10 symbols required by Plan 07 and Plan 09.
- The inline script string in `<ThemeScript />` is at most ~600 characters, wrapped in `try`/`catch`, uses DOM API only, never references `process.env`.
- `<ThemeToggle />` is NOT mounted anywhere in Phase 4 — Plan 07 root layout integration is the only place a Phase 4 file imports the barrel, and it imports `ThemeProvider`, `ThemeScript`, and `getTheme` (NOT `ThemeToggle`).
- Manual UAT (deferred to Plan 07's integration verification): with the toggle dropped into a temporary page, switching between options updates `<html data-theme>` immediately, the system option swaps when OS theme changes, and the cookie persists across page reloads.
</verification>

<success_criteria>
- THEME-02 partially satisfied: client surface (provider, script, hook, toggle) + barrel populated per `src/modules/AGENTS.md` per-module structure.
- THEME-04 satisfied: `<ThemeToggle />` exists and is exportable from `@/modules/theme`; renders 3 options (light, dark, system) with i18n labels via `useTranslations("settings.theme")`; clicking an option calls `setTheme` and updates `<html data-theme>` through the provider's DOM sync effect (verified end-to-end in Plan 07's layout integration).
- `<ThemeScript />` is the SSR no-flicker primitive (THEME-03 mechanism shipped; THEME-03 manual UAT happens in Plan 07).
- All anti-patterns avoided: no `.dark` class (D-17), no `next-themes` import, no `process.env` outside `@/constants/environments`, no `innerHTML`/`eval` in the inline script.
</success_criteria>

<output>
After completion, create `.planning/phases/04-theming-css-vars-tailwind-4/04-05-SUMMARY.md`
</output>
