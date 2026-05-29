---
phase: 04-theming-css-vars-tailwind-4
plan: 07
type: execute
wave: 4
depends_on: [04-03, 04-05, 04-06]
files_modified:
  - src/app/layout.tsx
autonomous: true
requirements: [THEME-02, THEME-03]
tags: [theming, layout, ssr, integration, keystone]

must_haves:
  truths:
    - "src/app/layout.tsx calls `await getTheme()` once per request (alongside the existing `await getLocale()` and `await getMessages()`) to resolve the server-side theme preference"
    - "The <html> opening tag sets `data-theme={theme !== \"system\" ? theme : undefined}` so React omits the attribute entirely when the preference is system (D-29 — prevents hydration mismatch with the inline script)"
    - "The <html> element contains a <head> child that renders <ThemeScript /> as its first child (before any other <head> content; before <body>)"
    - "<ThemeProvider theme={theme}> wraps the existing <Session> component, inside <NextIntlClientProvider>"
    - "Mount order outer→inner is: NextIntlClientProvider → ThemeProvider → Session → children (D-42)"
    - "<ThemeToggle /> is NOT mounted in the root layout (deferred to Phase 9 per D-45/D-46)"
    - "Covers CONTEXT decision D-13 (SSR strategy in src/app/layout.tsx — getTheme() server-side; if value ∈ {light,dark} render <html data-theme={theme}>; if 'system' or absent, omit data-theme attribute so the inline script resolves before first paint)"
  artifacts:
    - path: "src/app/layout.tsx"
      provides: "Root layout with server-resolved theme + ThemeScript inline + ThemeProvider mount"
      contains: "getTheme"
      contains_also: "ThemeScript"
      contains_also_2: "ThemeProvider"
  key_links:
    - from: "src/app/layout.tsx"
      to: "@/modules/theme"
      via: "import { getTheme, ThemeProvider, ThemeScript } from @/modules/theme"
      pattern: 'import \{ getTheme, ThemeProvider, ThemeScript \} from "@/modules/theme"'
    - from: "src/app/layout.tsx"
      to: "Plan 03 globals.css [data-theme=\"dark\"] selector cascade"
      via: "<html data-theme={theme !== 'system' ? theme : undefined}>"
      pattern: 'data-theme=\{theme !== "system" \? theme : undefined\}'
---

<objective>
Integrate the theme module into `src/app/layout.tsx` — the keystone task that wires every Phase 4 building block (constants, server queries, client provider, inline script) into the request lifecycle. Server resolves the theme via `getTheme()`, the `<html>` element conditionally carries `data-theme="light|dark"` (omitted when preference is `"system"` per D-29 to prevent hydration mismatch with the inline script), `<head>` contains `<ThemeScript />` as the first child so it runs synchronously before first paint, and `<ThemeProvider theme={theme}>` wraps `<Session>` inside the existing `<NextIntlClientProvider>` (mount order outer→inner: intl → theme → session → children per D-42). This is the keystone plan — if it lands, SC #1, SC #2, SC #3 of the phase goal are observable. Satisfies THEME-02 (integration) + THEME-03 (SSR flicker prevention shipped).

Purpose: Without this mount, `<html data-theme>` never receives a value, `<ThemeScript />` never executes, `<ThemeProvider>` never wraps the tree, and `useTheme()` in any client component throws. Every other Phase 4 plan ships a usable piece; this plan turns the pieces into the working feature.

Output:
- `src/app/layout.tsx` rewritten to add the three theme symbols (`getTheme`, `ThemeProvider`, `ThemeScript`) and the four integration invariants (server-resolve theme, conditional `<html data-theme>`, `<head><ThemeScript /></head>`, `<ThemeProvider theme={theme}>` nest).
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

<interfaces>
<!-- Current src/app/layout.tsx (the target file — preserve every existing decoration; ADD theme integration only) -->

From src/app/layout.tsx (current; full file):
```tsx
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { Session } from "@/modules/session/components/session";
import "./globals.css";

export default async function RootLayout({ children }: LayoutProps<"/">) {
    const locale = await getLocale();
    const messages = await getMessages();

    return (
        <html lang={locale}>
            <body>
                <NextIntlClientProvider locale={locale} messages={messages}>
                    <Session>{children}</Session>
                </NextIntlClientProvider>
            </body>
        </html>
    );
}
```

Target shape (per D-42 + RESEARCH § Pattern 2 layout placement lines 270-286):
```tsx
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { Session } from "@/modules/session/components/session";
import { getTheme, ThemeProvider, ThemeScript } from "@/modules/theme";
import "./globals.css";

export default async function RootLayout({ children }: LayoutProps<"/">) {
    const locale = await getLocale();
    const messages = await getMessages();
    const theme = await getTheme();

    return (
        <html lang={locale} data-theme={theme !== "system" ? theme : undefined}>
            <head>
                <ThemeScript />
            </head>
            <body>
                <NextIntlClientProvider locale={locale} messages={messages}>
                    <ThemeProvider theme={theme}>
                        <Session>{children}</Session>
                    </ThemeProvider>
                </NextIntlClientProvider>
            </body>
        </html>
    );
}
```

Module barrel reminder (built by Plan 05 — `getTheme`, `ThemeProvider`, `ThemeScript` are all named exports of `@/modules/theme`).
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Integrate getTheme + ThemeScript + ThemeProvider into root layout</name>
  <files>src/app/layout.tsx</files>
  <read_first>
    - src/app/layout.tsx (current shape; the file the executor edits)
    - src/modules/theme/index.ts (Plan 05 — confirm `getTheme`, `ThemeProvider`, `ThemeScript` are exported from the barrel)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-PATTERNS.md § "src/app/layout.tsx (MODIFY)" lines 806-857 (full target shape + invariants)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-RESEARCH.md § "Pattern 2 layout placement" lines 270-288 (caveat about `<head>` warning targeting metadata only, not `<script>`)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-CONTEXT.md § D-13 (SSR strategy: `<html data-theme={theme !== "system" ? theme : undefined}>`), § D-14 (`<ThemeScript />` placement: inside `<head>`, BEFORE any other resource), § D-29 (server omits `data-theme` when theme is `"system"` to prevent hydration mismatch with inline script), § D-42 (mount order: intl → theme → session → children)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-RESEARCH.md § "Pitfall 3: Hydration mismatch" lines 552-560 (rationale for the conditional `data-theme` attribute)
  </read_first>
  <action>
    Edit `src/app/layout.tsx` to add the four theme integration invariants per D-42 / RESEARCH Pattern 2:

    1. **Add the theme barrel import** after the existing `Session` import: `import { getTheme, ThemeProvider, ThemeScript } from "@/modules/theme";` (single line — pulls all three symbols from the Plan 05 barrel). Keep the existing imports (`NextIntlClientProvider`, `getLocale`, `getMessages`, `Session`, `./globals.css`) unchanged.

    2. **Add the server-side `await getTheme()` call** in `RootLayout` body, immediately after `const messages = await getMessages();`: `const theme = await getTheme();`. `getTheme()` returns a `ThemeMode` (`"light" | "dark" | "system"`) and is NOT wrapped in `safe()` per D-28, so no tuple destructure — it always returns a value.

    3. **Modify the `<html>` opening tag** to add the conditional `data-theme` attribute: `<html lang={locale} data-theme={theme !== "system" ? theme : undefined}>`. The conditional `undefined` (NOT `""` or `null`) is critical per D-29 + RESEARCH Pitfall 3 — React 19 strips attributes that resolve to `undefined`, so when `theme === "system"` the rendered HTML has no `data-theme` attribute. The inline `<ThemeScript />` then resolves it from `matchMedia` before first paint, with no hydration warning. If you pass `null` or `""`, React still renders the attribute and risks a mismatch when the script later sets a different value.

    4. **Insert `<head><ThemeScript /></head>` as the FIRST child of `<html>`** (before `<body>`): the existing structure has `<html>` → `<body>` only. Add a `<head>` element containing `<ThemeScript />` BEFORE the `<body>` opener so the browser HTML parser executes the script synchronously before continuing to parse `<body>`. Per D-14 — the script must be the first child of `<head>` so it runs before any stylesheet or framework asset (RESEARCH Anti-pattern 7 and Open Question 1: framework CSS may also land in `<head>` via Next.js auto-injection; placing `<ThemeScript />` first is the safe convention).

    5. **Wrap `<Session>` with `<ThemeProvider theme={theme}>`** inside the existing `<NextIntlClientProvider>` — the mount order outer→inner becomes:
       `<NextIntlClientProvider locale={locale} messages={messages}><ThemeProvider theme={theme}><Session>{children}</Session></ThemeProvider></NextIntlClientProvider>`.
       Per D-42 — intl is outermost so every string is translatable; theme is inside intl so `<ThemeToggle />` (future Phase 9 mount) can use `useTranslations`; session is inside theme because it depends on neither but is the closest-to-children context.

    Do NOT mount `<ThemeToggle />` anywhere in this file or any other file in Phase 4 — per D-45 and D-46 the component is shipped standalone and mounted only in Phase 9 (topbar + `/settings/theme`).

    Do NOT add `<title>`, `<meta>`, or other `<head>` children — RESEARCH § Pattern 2 caveat: Next 16 layout docs warn against manual `<head>` metadata (use the Metadata API instead). The warning targets metadata specifically; a `<script>` for theme-flicker is a documented exception and remains supported.

    Do NOT modify the existing JSDoc block (lines 6-15 of the current file) more than necessary — you may extend it briefly to note the theme integration ("ahora también: `getTheme()` resuelve preferencia server-side; `<ThemeScript />` resuelve `system` antes del primer paint; `<ThemeProvider>` hidrata el client context") in Spanish per AGENTS.md style.

    Formatting: tabs(4), printWidth 180, double-quoted strings, semicolons per .prettierrc.
  </action>
  <verify>
    <automated>grep -q 'import \{ getTheme, ThemeProvider, ThemeScript \} from "@/modules/theme";' src/app/layout.tsx &amp;&amp; grep -q 'const theme = await getTheme()' src/app/layout.tsx &amp;&amp; grep -q 'data-theme=\{theme !== "system" ? theme : undefined\}' src/app/layout.tsx &amp;&amp; grep -q '&lt;head&gt;' src/app/layout.tsx &amp;&amp; grep -q '&lt;ThemeScript /&gt;' src/app/layout.tsx &amp;&amp; grep -q '&lt;ThemeProvider theme=\{theme\}&gt;' src/app/layout.tsx &amp;&amp; grep -q '&lt;/ThemeProvider&gt;' src/app/layout.tsx &amp;&amp; ! grep -q 'ThemeToggle' src/app/layout.tsx &amp;&amp; awk '/&lt;ThemeScript/{ts=NR} /&lt;body&gt;/{body=NR} END { if (ts==0||body==0||ts&gt;=body) exit 1 }' src/app/layout.tsx &amp;&amp; awk '/&lt;ThemeProvider/{tp=NR} /&lt;Session&gt;/{ses=NR} END { if (tp==0||ses==0||tp&gt;=ses) exit 1 }' src/app/layout.tsx &amp;&amp; awk '/&lt;NextIntlClientProvider/{intl=NR} /&lt;ThemeProvider/{tp=NR} END { if (intl==0||tp==0||intl&gt;=tp) exit 1 }' src/app/layout.tsx &amp;&amp; bun build &amp;&amp; bun lint</automated>
  </verify>
  <acceptance_criteria>
    - Source assertion: src/app/layout.tsx imports `{ getTheme, ThemeProvider, ThemeScript }` from `"@/modules/theme"` (single import line; pulls all three symbols from the barrel)
    - Source retention: existing imports (`NextIntlClientProvider`, `getLocale`/`getMessages` from `next-intl/server`, `Session` from `@/modules/session/components/session`, `./globals.css`) remain unchanged
    - Source assertion: `RootLayout` function body contains `const theme = await getTheme();` (NOT wrapped in tuple destructure — getTheme is not safe()-wrapped)
    - Source assertion: `<html>` opening tag is exactly `<html lang={locale} data-theme={theme !== "system" ? theme : undefined}>` (conditional via `undefined` so React strips the attribute when system)
    - Source assertion: `<head>` element exists as the FIRST child of `<html>` and contains `<ThemeScript />` (line order: `<html>` → `<head>` → `<body>`)
    - Source assertion: `<ThemeProvider theme={theme}>` wraps `<Session>` and lives INSIDE `<NextIntlClientProvider>` (line order: NextIntlClientProvider opens → ThemeProvider opens → Session opens → children → Session closes → ThemeProvider closes → NextIntlClientProvider closes)
    - Source removal: file does NOT contain `<ThemeToggle` anywhere (mount deferred to Phase 9 per D-45/D-46)
    - Source removal: file does NOT contain `<title>` or `<meta>` tags inside the manual `<head>` (only `<ThemeScript />`)
    - Source removal: file does NOT pass `data-theme=""` or `data-theme={null}` (must be conditional undefined per D-29 to prevent hydration mismatch)
    - Behavior: `bun build` completes; static analysis confirms `<html data-theme>` is correctly omitted when theme is "system"
    - Behavior: `bun lint` passes (no React-hooks violations; boundary check confirms app/ → infra/theme is allowed)
    - Manual UAT (THEME-03 SC #1, #2, #3): `bun dev`, open `/`, set cookie `${APP_NAME}:theme=dark`, reload — `view-source:` shows `<html lang="..." data-theme="dark">` already; no flash. Clear cookie, set OS dark mode, reload — `<html>` has no `data-theme` attr in source, but inline script sets it before first paint; no flash.
  </acceptance_criteria>
  <done>
    `src/app/layout.tsx` server-resolves theme, conditionally renders `<html data-theme>`, embeds `<ThemeScript />` as the first child of `<head>`, and wraps `<Session>` with `<ThemeProvider theme={theme}>` inside `<NextIntlClientProvider>`. Build + lint green. Phase goal SC #1, #2, #3 mechanically achievable via manual UAT.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| getTheme() server query → <html data-theme> | The value rendered into the SSR'd HTML is whitelist-validated upstream by Plan 04's `getRequestTheme` (THEME_MODES enum). No tampered cookie value can reach the rendered attribute. |
| <ThemeScript /> server component → browser HTML parser | The inline script is part of the SSR'd document; same integrity as the page. Wrapped in try/catch (silent on failure). |
| <ThemeProvider theme={theme}> → React 19 hydration | Server-rendered `theme` prop matches client-side useState initial value; no hydration warning because the conditional `data-theme={theme !== "system" ? theme : undefined}` prevents the SSR'd attribute from disagreeing with the script's update. |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-04-04 | Tampering (`<html>` attribute injection via cookie) | `<html data-theme={...}>` server-render | mitigate | Three-layer defense converges here: (1) Plan 04 `getRequestTheme` enum whitelist; (2) Plan 02 `SetThemeBody` validator on write; (3) the conditional `data-theme={theme !== "system" ? theme : undefined}` ensures only the enumerated values `"light"` or `"dark"` ever appear as the attribute value (since `getTheme()` returns one of `light|dark|system` only). |
| T-04-02 | Injection (XSS via inline script) | `<ThemeScript />` mount point | mitigate | The script is rendered by Plan 05's server component with DOM API and try/catch; this plan only places it in `<head>`. No additional injection surface introduced by the placement. |
</threat_model>

<verification>
- `bun lint` passes (eslint-plugin-boundaries: app/ may import infra/theme).
- `bun build` succeeds (TypeScript validates ThemeMode flow through the layout).
- `bun dev` starts; `/` renders without console errors.
- Manual UAT (THEME-03 SC #1 — no white flash with cookie `${APP_NAME}:theme=dark`): DevTools → Network → Disable cache → reload; `view-source:` of `/` shows `<html lang="..." data-theme="dark">`; no observable flash.
- Manual UAT (THEME-03 SC #2 — toggle persists across navigation + reload): Phase 4 ships `<ThemeToggle />` standalone (NOT mounted). To verify this success criterion in Phase 4, temporarily drop `<ThemeToggle />` into `src/app/page.tsx` for local testing, perform the toggle/navigate/reload, then revert the temporary mount before committing. SC #2 final acceptance happens in Phase 9.
- Manual UAT (THEME-03 SC #3 — no flash with absent cookie + OS dark): Clear cookies, set macOS Dark Mode, reload `/`. `view-source:` shows `<html lang="...">` (no `data-theme` attr — server omitted it because theme is "system"). Inline `<ThemeScript />` runs before first paint and sets `data-theme="dark"` synchronously. No flash.
- Manual UAT (THEME-04 SC #4 — token swap propagates): In `globals.css`, change `--color-primary-600` placeholder value; save; observe `bg-primary` surfaces reflect the new color without touching components.
- SC #5 (`/settings/theme` topbar consistency) deferred to Phase 9 per D-45.
</verification>

<success_criteria>
- THEME-02 keystone satisfied: theme module wired end-to-end through root layout.
- THEME-03 satisfied: SSR renders `<html data-theme>` for explicit preferences, omits it for system, and the inline script resolves system before first paint.
- Mount order outer→inner is intl → theme → session → children per D-42.
- No flash of unstyled content under any of the three branches (cookie=light, cookie=dark, cookie absent + OS dark) — verified manually.
- `<ThemeToggle />` is NOT mounted anywhere in Phase 4 (mount deferred to Phase 9 per D-45/D-46).
- React 19 hydration is clean: server and client renders match because `data-theme` is conditional (`undefined` strips the attr when theme is "system").
</success_criteria>

<output>
After completion, create `.planning/phases/04-theming-css-vars-tailwind-4/04-07-SUMMARY.md`
</output>
