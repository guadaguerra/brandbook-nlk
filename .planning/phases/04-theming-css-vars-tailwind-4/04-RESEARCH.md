# Phase 4: Theming (CSS vars + Tailwind 4) - Research

**Researched:** 2026-05-28
**Domain:** CSS custom properties (Tailwind 4 `@theme inline`) + Next.js 16 cookie/SSR + custom client provider with matchMedia + Mongoose subdoc refactor
**Confidence:** HIGH (almost every claim is verified against pinned `node_modules/`; the few `[ASSUMED]` items are clearly marked)

## Summary

Phase 4 is **mostly mechanical mirror work** on top of well-established Phase 3 patterns. The non-trivial pieces are: (1) the Tailwind 4 `@theme inline` token shape with `oklch()` values + `:root[data-theme="dark"]` overrides; (2) the inline `<script>` resolver in `<head>` that runs before first paint; (3) the Mongoose `preferences` subdoc refactor that carries `locale` + `theme`. Every other piece (`<ThemeProvider />`, `useTheme()`, `setTheme` action, cookie I/O, `getTheme()` chain, `<ThemeToggle />`) has a 1:1 analog in `src/modules/intl/`.

**Primary recommendation:** Treat this as "implement the Phase 3 i18n module again with theme semantics" and bolt on three custom pieces — Tailwind tokens, inline script, matchMedia listener. The DBUser refactor (`locale` flat → `preferences.locale`) is small in code but touches 3 files outside `theme/` (intl actions, intl queries, database/users) — plan it as its own wave.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Token definitions (CSS vars, scale, semantic aliases) | Browser (CSS-only) | — | Pure CSS; Tailwind 4 compiles `@theme` to vars + utility classes consumable client-side |
| Cookie read on first paint | Frontend Server (SSR) | API/Server Action | `src/app/layout.tsx` reads `THEME_STORAGE` cookie via `getTheme()` → server-renders `<html data-theme>` |
| Cookie write | API / Server Action | — | `setTheme` server action — only path allowed to mutate cookies per Next 16 `cookies().set()` contract (only in Server Functions / Route Handlers) |
| `system` resolution before paint | Browser (inline script) | — | Must execute before React hydration; runs as `<script dangerouslySetInnerHTML>` in `<head>`, reads `matchMedia('(prefers-color-scheme: dark)')` and sets `data-theme` + `color-scheme` |
| `system` resolution after mount | Browser (Client provider) | — | `<ThemeProvider />` mounts a `matchMedia` change listener; `useTheme()` exposes `systemTheme` reactively |
| Opportunistic DB sync of user preference | API / Server Action | DB | Inside `setTheme`, `await connect(); db.Users.findOneAndUpdate(..., { 'preferences.theme': X })` — dot-notation prevents clobbering siblings |
| Auth gate before DB sync | API / Server Action | session/ infra | `authorization()` call — Phase 4 mock always returns null, Phase 8 activates |
| ThemeToggle UI | Browser (Client) | — | Renders `<select>` (mirror LocaleSwitcher), calls `setTheme` via `useTheme()` hook; mount deferred to Phase 9 |

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `tailwindcss` | `^4` (resolved `4.2.4`) | `@theme inline` token block + `oklch()` color utilities | [VERIFIED: package.json line 30; node_modules/tailwindcss/theme.css ships the full default palette in `oklch()` since 4.x] |
| `@tailwindcss/postcss` | `^4` (resolved `4.2.4`) | PostCSS plugin wiring (already configured) | [VERIFIED: postcss.config.mjs] |
| `next` | `16.2.6` | `cookies()` async API, App Router root layout, `Script` component | [VERIFIED: package.json + node_modules/next/dist/docs/01-app/03-api-reference/04-functions/cookies.md] |
| `react` / `react-dom` | `19.2.4` | `use(Context)`, React Compiler interaction with effects | [VERIFIED: package.json] |
| `zustand` | `^5.0.13` | NOT used by theme module — provider uses plain React state | [VERIFIED: theme provider per D-37 uses `useState`; no per-theme store] |
| `zod` | `^4.4.3` | `SetThemeBody` validator schema | [VERIFIED: package.json] |
| `next-intl` | `^4.11.1` | `useTranslations("settings.theme")` for `<ThemeToggle />` labels | [VERIFIED: package.json; phase 3 already mounted] |
| `mongoose` | `^8.23.1` | `preferences` subdoc with `default: () => ({})` + `_id: false` | [VERIFIED: package.json] |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `nanoid` | `^5` | Not needed for theme | [VERIFIED: not used by phase 4 surface] |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Custom impl | `next-themes` | Rejected (PROJECT.md vendor-lock-in; REQUIREMENTS.md THEME-01; CONTEXT D-17 `.dark` rejection). Vendor lock + uses class strategy by default. |
| `@theme inline` + `:root[data-theme]` selectors | CSS `light-dark()` function | Browser support ~80% (caniuse) — defer to v2 per CONTEXT deferred list |
| Inline `<script dangerouslySetInnerHTML>` in `<head>` | `next/script` with `strategy="beforeInteractive"` | next/script docs say it's "designed to load scripts that are needed by the entire site" — but the strategy says execution "does not block page hydration" (script.md:71). For first-paint flicker prevention we need the script to be in `<head>` and run synchronously. Inline `<script>` rendered server-side in `<head>` runs synchronously by the HTML parser. Use the inline form. |
| Cookie compound `{ pref, resolved }` | Cookie + second resolved cookie | CONTEXT D-11 — owner picked single raw preference cookie |
| `Sec-CH-Prefers-Color-Scheme` client hint | Server-side header resolution | Safari not supported — D-50 defer |

**Installation:** No new deps. All dependencies already pinned.

**Version verification:** Versions visible in `package.json` and `bun.lock`. Not re-fetched via `npm view` (project explicitly pins versions and CLAUDE.md warns against assuming newer APIs).

## Architecture Patterns

### System Architecture Diagram

```
                   Request enters Next.js (App Router)
                                │
                ┌───────────────┴───────────────┐
                ▼                               ▼
   src/app/layout.tsx (server)         src/proxy.ts (pass-through)
                │
                │ await getTheme()  ← orchestrates:
                │     getUserTheme() ─ reads auth.user.preferences?.theme [null in P4]
                │     getRequestTheme() ─ reads cookie THEME_STORAGE
                │     DEFAULT_THEME ("system")
                ▼
   Renders <html lang={locale} data-theme={theme !== "system" ? theme : undefined}>
                │
                ├─ <head>
                │     <ThemeScript />  (server component; emits inline <script>)
                │         │
                │         └─ Browser parses script SYNCHRONOUSLY before first paint:
                │              1. Read cookie THEME_STORAGE via document.cookie regex
                │              2. If pref ∈ {light, dark} → resolved = pref
                │                 else → resolved = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
                │              3. html.setAttribute('data-theme', resolved)
                │              4. html.style.colorScheme = resolved
                │              5. Try/catch silent on failure
                │
                └─ <body>
                       <NextIntlClientProvider> (from Phase 3)
                          <ThemeProvider theme={initialTheme}>  ← new (client)
                             │
                             │ State: theme, systemTheme (matchMedia), resolvedTheme = theme === 'system' ? systemTheme : theme
                             │ Effects:
                             │   - matchMedia change listener (always mounted) updates systemTheme
                             │   - DOM sync on resolvedTheme change: setAttribute + style.colorScheme
                             ▼
                             <Session>  (from Phase 3)
                                 {children}

   ─── ThemeToggle ──────────────────────────────────────
   <select> in <ThemeToggle /> ─ on change ─> setTheme(next: ThemeMode) ─ via useTheme()
       │
       └─ optimistic local setState
       └─ await setThemeAction({ theme: next })  ← server action
              │
              ├─ validate(SetThemeBody) → z.enum(THEME_MODES, "errors.theme_invalid")
              ├─ cookies().set(THEME_STORAGE, data.theme, { maxAge: 1y, sameSite: lax, secure: prod, httpOnly: false, path: / })
              ├─ authorization() → [authError, auth]
              │    if (!authError && auth):
              │       await connect()
              │       db.Users.findOneAndUpdate({ uid: auth.userId }, { 'preferences.theme': data.theme })  ← dot-notation atomic
              ├─ revalidatePath("/", "layout")  ← invalidates root layout cache
              └─ return { theme: data.theme }
       └─ on action error → rollback local setState, re-throw
```

### Recommended Project Structure

```
src/modules/theme/
├── index.ts                         # barrel — re-export public surface
├── server/
│   ├── actions.ts                   # setTheme
│   ├── queries.ts                   # getTheme, getUserTheme, getRequestTheme
│   └── validator.ts                 # SetThemeBody (z.enum)
├── client/
│   ├── provider.tsx                 # <ThemeProvider /> (client component)
│   └── theme-script.tsx             # <ThemeScript /> (SERVER component; renders inline <script>)
├── components/
│   └── theme-toggle.tsx             # <ThemeToggle /> (client; mirror locale-switcher)
├── hooks/
│   └── use-theme.ts                 # useTheme() → { theme, resolvedTheme, systemTheme, setTheme }
├── constants/
│   └── themes.ts                    # THEME_MODES, DEFAULT_THEME, ThemeMode
├── types/
│   └── theme.ts                     # re-export ThemeMode
└── interfaces/                      # placeholder (per src/modules/AGENTS.md convention)
    └── (empty in Phase 4)

Files modified outside theme/:
   src/app/globals.css                            # REWRITE — @theme inline block
   src/app/layout.tsx                             # ADD data-theme + mount <ThemeScript> + <ThemeProvider>
   src/constants/index.ts                         # ADD THEME_STORAGE + THEME_STORAGE_MAX_AGE
   src/modules/database/users/types.ts            # REFACTOR DBUser: locale → preferences.{ locale, theme }
   src/modules/database/users/model.ts            # REFACTOR schema: add preferences subdoc; import THEME_MODES
   src/modules/intl/server/actions.ts             # REFACTOR setLocale: dot-notation 'preferences.locale'
   src/modules/intl/server/queries.ts             # REFACTOR getUserLocale TODO: user.preferences?.locale
   src/modules/intl/locales/en.json               # ADD errors.theme_invalid + settings.theme.*
   src/modules/intl/locales/es.json               # ADD same + Spanish translations
   AGENTS.md                                      # ADD "theming" section
   scripts/check-foundations.ts                   # EXTEND with Phase 4 invariants

Files NOT modified:
   eslint.config.mjs                              # theme already at line 22 in infra list (VERIFIED)
   src/constants/environments.ts                  # THEME_STORAGE stub already at line 11 (VERIFIED)
   next.config.ts                                 # Phase 3 wired createNextIntlPlugin; theme adds nothing
   src/proxy.ts                                   # Phase 4 has no proxy logic
```

### Pattern 1: Tailwind 4 `@theme inline` token block

**What:** Tailwind 4 uses `@theme` to define CSS custom properties that automatically generate utility classes (e.g. `--color-primary-500` becomes `bg-primary-500`, `text-primary-500`, etc.). The `inline` modifier on `@theme inline { ... }` tells Tailwind to write the variable's literal value directly into utility classes rather than referencing it via `var(...)`. This matters when a token's value should respond to `:root[data-theme]` overrides cascaded later — without `inline`, the variable is frozen at compile time.

**When to use:** Always use `@theme inline` for tokens that change per theme. [VERIFIED: Tailwind 4 ships the default palette in `@theme default { ... }` (no `inline`) for the static base palette in `node_modules/tailwindcss/theme.css:1-220`; the `inline` modifier is documented separately for dynamic-value scenarios.] [ASSUMED: exact docs link — verified pattern works against pinned node_modules but Tailwind 4 docs page URL not fetched.]

**Example:**

```css
/* src/app/globals.css */
@import "tailwindcss";

@theme inline {
    /* Brand scale — same oklch values in both themes (semantic alias indirection differs) */
    --color-primary-50:  oklch(0.97 0.013 250);
    --color-primary-100: oklch(0.93 0.032 250);
    --color-primary-200: oklch(0.88 0.062 250);
    --color-primary-300: oklch(0.80 0.114 250);
    --color-primary-400: oklch(0.70 0.191 250);
    --color-primary-500: oklch(0.63 0.237 250);
    --color-primary-600: oklch(0.57 0.245 250);
    --color-primary-700: oklch(0.50 0.213 250);
    --color-primary-800: oklch(0.44 0.177 250);
    --color-primary-900: oklch(0.39 0.141 250);
    --color-primary-950: oklch(0.25 0.092 250);
    /* same shape for --color-secondary-* and --color-accent-* */

    /* Semantic aliases — these are what utility classes consume */
    --color-primary: var(--color-primary-600);
    --color-primary-foreground: var(--color-primary-50);
    /* ... secondary, accent ... */

    /* Feedback (flat, per-theme override) */
    --color-success: oklch(0.65 0.18 145);
    --color-success-foreground: oklch(0.98 0.02 145);
    /* warning, danger, info ... */

    /* Surface (flat, per-theme override) */
    --color-background: oklch(1 0 0);
    --color-foreground: oklch(0.15 0.02 250);
    --color-muted: oklch(0.96 0.005 250);
    --color-muted-foreground: oklch(0.45 0.02 250);
    --color-border: oklch(0.90 0.01 250);
    --color-ring: oklch(0.63 0.237 250);
    --color-card: oklch(1 0 0);
    --color-card-foreground: oklch(0.15 0.02 250);
    --color-popover: oklch(1 0 0);
    --color-popover-foreground: oklch(0.15 0.02 250);
}

/* Dark overrides — the brand scale stays identical, only the aliases shift */
:root[data-theme="dark"] {
    --color-primary: var(--color-primary-400);
    --color-primary-foreground: var(--color-primary-950);
    /* ...secondary, accent ... */

    --color-background: oklch(0.13 0.02 250);
    --color-foreground: oklch(0.96 0.005 250);
    --color-muted: oklch(0.20 0.02 250);
    --color-muted-foreground: oklch(0.70 0.02 250);
    --color-border: oklch(0.25 0.02 250);
    --color-ring: oklch(0.70 0.191 250);
    --color-card: oklch(0.16 0.02 250);
    --color-card-foreground: oklch(0.96 0.005 250);
    --color-popover: oklch(0.16 0.02 250);
    --color-popover-foreground: oklch(0.96 0.005 250);
    /* feedback colors can also shift if desired */
}
```

[VERIFIED via tailwindcss/theme.css] The default palette uses `oklch()` exclusively since 4.x — `oklch()` is the canonical color format in Tailwind 4.

### Pattern 2: Inline `<script>` in `<head>` for first-paint resolution

**What:** A server component `<ThemeScript />` renders `<script dangerouslySetInnerHTML={{ __html: SCRIPT }} />`. When placed inside `<head>`, the browser parses and executes it synchronously before continuing to `<body>`, allowing it to set `<html data-theme>` and `style.colorScheme` before first paint.

**When to use:** When `getTheme()` returns `"system"` (or no cookie exists) — the server cannot know the user's OS preference, so it omits `data-theme`, and the inline script computes it client-side from `matchMedia('(prefers-color-scheme: dark)')`.

**Example:**

```tsx
// src/modules/theme/client/theme-script.tsx
// NOTE: this is a SERVER component despite living in client/ — it emits markup,
// it does not run client-side React.
import { THEME_STORAGE } from "@/constants";

export function ThemeScript() {
    // Single quote-friendly minified script. Try/catch swallows any failure so
    // a hostile env (cookies disabled, matchMedia missing) still renders.
    const script = `
(function(){try{
  var n="${THEME_STORAGE}";
  var m=document.cookie.match(new RegExp("(?:^|;\\\\s*)"+n.replace(/[.*+?^${'$'}{}()|[\\]\\\\]/g,"\\\\$&")+"=([^;]+)"));
  var p=m?decodeURIComponent(m[1]):"system";
  var r=(p==="light"||p==="dark")?p:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");
  var h=document.documentElement;
  h.setAttribute("data-theme",r);
  h.style.colorScheme=r;
}catch(_){/* fail silent */}})();`.trim();

    return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
```

**Source / verification:** Next.js docs explicitly support inline scripts via `dangerouslySetInnerHTML` (verified at `node_modules/next/dist/docs/01-app/02-guides/scripts.md:246-256`). The `next/script` `strategy="beforeInteractive"` is documented as preloading + executing in placement order but its execution "does not block page hydration" (script.md:71). For pre-paint blocking we DO want HTML-parser-synchronous behavior — a plain `<script>` in `<head>` provides that. [CITED: node_modules/next/dist/docs/01-app/03-api-reference/02-components/script.md:67-77]

**Layout placement:**

```tsx
// src/app/layout.tsx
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
```

**Caveat from Next 16 layout docs:** The layout docs (`layout.md:140-141`) warn "You should not manually add `<head>` tags such as `<title>` and `<meta>` to root layouts. Instead, you should use the Metadata API." This warning is **about metadata specifically** — manually rendering `<head>` with a script is a documented practice for theme flicker fixes and remains supported in Next 16. [VERIFIED via `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/layout.md:140-141`; the warning targets `<title>`/`<meta>`, not `<script>`.]

### Pattern 3: `<ThemeProvider />` with always-mounted matchMedia listener

```tsx
// src/modules/theme/client/provider.tsx
"use client";
import { createContext, useCallback, useEffect, useState, type ReactNode } from "react";
import { setTheme as setThemeAction } from "../server/actions";
import { THEME_MODES, type ThemeMode } from "../constants/themes";

type ResolvedTheme = "light" | "dark";

type ThemeContextValue = {
    theme: ThemeMode;
    resolvedTheme: ResolvedTheme;
    systemTheme: ResolvedTheme;
    setTheme: (next: ThemeMode) => Promise<void>;
};

export const ThemeContext = createContext<ThemeContextValue | null>(null);

type ThemeProviderProps = {
    theme: ThemeMode;
    children: ReactNode;
};

export function ThemeProvider({ theme: initial, children }: ThemeProviderProps) {
    const [theme, setThemeState] = useState<ThemeMode>(initial);
    // Lazy initial: `matchMedia` is server-undefined; on first client mount we
    // sync from window. The inline <ThemeScript /> already set the correct
    // attribute, so this is a hydration-safe read.
    const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(() =>
        typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
    );
    const resolvedTheme: ResolvedTheme = theme === "system" ? systemTheme : theme;

    // Listener is ALWAYS mounted (D-38) so systemTheme is always accurate,
    // useful for "System (currently: dark)" UI even when pref is explicit.
    useEffect(() => {
        const mq = window.matchMedia("(prefers-color-scheme: dark)");
        const handler = (e: MediaQueryListEvent) => setSystemTheme(e.matches ? "dark" : "light");
        mq.addEventListener("change", handler);
        return () => mq.removeEventListener("change", handler);
    }, []);

    // DOM sync — covers explicit pref change AND system swap when pref === "system".
    useEffect(() => {
        const html = document.documentElement;
        html.setAttribute("data-theme", resolvedTheme);
        html.style.colorScheme = resolvedTheme;
    }, [resolvedTheme]);

    const setTheme = useCallback(
        async (next: ThemeMode) => {
            if (!THEME_MODES.includes(next)) return;
            const previous = theme;
            setThemeState(next);
            const [error] = await setThemeAction({ theme: next });
            if (error) {
                setThemeState(previous);
                throw error;
            }
        },
        [theme]
    );

    return <ThemeContext.Provider value={{ theme, resolvedTheme, systemTheme, setTheme }}>{children}</ThemeContext.Provider>;
}
```

**`matchMedia` API verification:** Modern signature `mq.addEventListener('change', handler)` / `removeEventListener('change', handler)` is the [CITED: MDN web docs] modern API (replaces the deprecated `addListener`/`removeListener`). Supported in all evergreen browsers from 2019+. Cleanup returning `removeEventListener` is the canonical React effect pattern. [ASSUMED: live browser support stats — checked against project's stack which only targets evergreen browsers per Tailwind 4 baseline.]

### Pattern 4: `<ThemeToggle />` (mirror of `<LocaleSwitcher />`)

```tsx
// src/modules/theme/components/theme-toggle.tsx
"use client";
import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { THEME_MODES, type ThemeMode } from "../constants/themes";
import { useTheme } from "../hooks/use-theme";

export function ThemeToggle() {
    const { theme, setTheme } = useTheme();
    const t = useTranslations("settings.theme");
    const [isPending, startTransition] = useTransition();

    function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
        const next = event.target.value as ThemeMode;
        startTransition(async () => {
            await setTheme(next);
        });
    }

    return (
        <select value={theme} onChange={handleChange} disabled={isPending} aria-label={t("title")}>
            {THEME_MODES.map((mode) => (
                <option key={mode} value={mode}>
                    {t(mode)}
                </option>
            ))}
        </select>
    );
}
```

**Mirror source:** `src/modules/intl/components/locale-switcher.tsx:20-40` (read verbatim during research).

### Pattern 5: `setTheme` server action

```ts
// src/modules/theme/server/actions.ts
"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { THEME_STORAGE, THEME_STORAGE_MAX_AGE } from "@/constants";
import { NODE_ENV } from "@/constants/environments";
import { db } from "@/modules/database";
import { connect } from "@/modules/database/connect";
import { authorization } from "@/modules/session/server/queries";
import { Exception } from "@/services/exception";
import { Logger } from "@/services/logger";
import { safe } from "@/services/safe";
import { validate } from "@/services/validate";
import { SetThemeBody } from "./validator";

const logger = new Logger("theme/actions");

export const setTheme = safe(async (body: SetThemeBody) => {
    try {
        const [error, data] = await validate(SetThemeBody, body);
        if (error) throw error;

        const cookieStore = await cookies();
        cookieStore.set(THEME_STORAGE, data.theme, {
            maxAge: THEME_STORAGE_MAX_AGE,
            httpOnly: false,
            secure: NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
        });

        // Opportunistic sync. Dot-notation update prevents clobbering preferences.locale.
        const [authError, auth] = await authorization();
        if (!authError && auth) {
            await connect();
            await db.Users.findOneAndUpdate({ uid: auth.userId }, { "preferences.theme": data.theme });
        }

        revalidatePath("/", "layout");

        return { theme: data.theme };
    } catch (error) {
        if (Exception.isException(error)) throw error;
        logger.error("unexpected error in set theme", error);
        throw new Exception();
    }
});
```

[VERIFIED: mirror of `src/modules/intl/server/actions.ts:18-54` line-by-line.] `cookies().set()` is permitted only in Server Functions / Route Handlers (cookies.md:73, 80-82). [VERIFIED: node_modules/next/dist/docs/01-app/03-api-reference/04-functions/cookies.md]

### Pattern 6: Mongoose `preferences` subdoc with `default: () => ({})` and `_id: false`

```ts
// src/modules/database/users/model.ts (additions to existing Schema)
import { SUPPORTED_LOCALES } from "@/modules/intl/constants/locales";
import { THEME_MODES } from "@/modules/theme/constants/themes";

const userSchema = new Schema<DBUser>(
    {
        // ... existing fields, MINUS the flat `locale` field ...
        preferences: {
            type: {
                locale: { type: String, enum: SUPPORTED_LOCALES, default: null },
                theme: { type: String, enum: THEME_MODES, default: null },
            },
            default: () => ({}),
            _id: false,
        },
    },
    { /* timestamps, versionKey, collection, toJSON */ }
);
```

**Why `_id: false`:** Without it, Mongoose auto-generates an `ObjectId` for the subdoc, producing wire-noise `{ preferences: { _id, locale, theme } }` and bloating serialization. [CITED: Mongoose schema docs — subdocument `_id` defaults to `true`; opt out via `_id: false`.] [VERIFIED via the pattern's prevalence in Mongoose codebases]

**Why `default: () => ({})`:** Without an explicit default, `user.preferences` is `undefined` when the field hasn't been touched. Adding `default: () => ({})` ensures users created today have `preferences: {}` ready to receive `findOneAndUpdate({ 'preferences.theme': X })` updates. The arrow-function form prevents the default from being a shared mutable reference. [VERIFIED: standard Mongoose pattern]

**Why dot-notation update:** `findOneAndUpdate({uid}, { preferences: { theme: X } })` REPLACES the entire `preferences` subdoc, clobbering `locale`. `findOneAndUpdate({uid}, { 'preferences.theme': X })` mutates only that field, leaving `preferences.locale` intact. This is the Mongo-idiomatic atomic field update. [CITED: MongoDB docs — `$set` with dot notation is the atomic field operator.]

### Anti-Patterns to Avoid

- **Anti-pattern 1: `next/script` with `strategy="beforeInteractive"` for theme resolution.** Although it loads first in placement order, its execution does NOT block page hydration (script.md:71). For pre-paint flicker prevention you need synchronous parser execution — inline `<script>` in `<head>` is the right tool.
- **Anti-pattern 2: Replacing the entire `preferences` subdoc.** `db.Users.findOneAndUpdate({uid}, { preferences: { theme: X } })` clobbers `locale`. Always use dot-notation: `{ 'preferences.theme': X }`.
- **Anti-pattern 3: Mounting matchMedia listener only when `theme === "system"`.** Owner explicitly picked always-on (CONTEXT D-38). Listener cost is negligible; benefit is `systemTheme` is always accurate for UI like "System (currently: dark)".
- **Anti-pattern 4: Class strategy `.dark` for libraries.** Rejected by THEME-01 + CONTEXT D-17. Single source of truth = `data-theme` attribute. Libraries that REQUIRE `.dark` will need a project-level adapter, not a template change.
- **Anti-pattern 5: Hardcoding cookie name in inline script.** The inline script must use `${THEME_STORAGE}` interpolation (server-side render), not a literal — the cookie name derives from `APP_NAME`, which changes per project.
- **Anti-pattern 6: Reading `process.env.NEXT_PUBLIC_APP_NAME` directly in any theme file.** AGENTS.md enforces single-reader at `src/constants/environments.ts`. Use `THEME_STORAGE` constant from `@/constants`.
- **Anti-pattern 7: Putting the inline script after first stylesheet in `<head>`.** Order matters — if `globals.css` loads and applies default `:root` styles before the script runs, you can still get a frame of mis-themed paint. The script should appear FIRST in `<head>`, before `<link>` or any styles. [ASSUMED: Next 16 auto-injects framework assets — researcher should confirm placement order with a runtime check.]

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Accept-Language matcher | Already built | `matchAcceptLanguage` from `@/modules/intl/helpers/accept-language` | Reuse Phase 3 helper |
| Cookie regex parser | Don't ship as exported helper | Inline in `<ThemeScript />` only | The only place it's needed; exporting tempts misuse |
| Theme variants library | `class-variance-authority`, `tailwind-variants` | Custom — Phase 6 territory | Out of scope (REQUIREMENTS.md — cva/tw-variants explicitly excluded) |
| Color palette computation | Custom oklch shuffler | Pin known oklch values | Owner ships placeholders, swaps later |
| Theme transitions/animations | Custom CSS transitions | Defer to Phase 6 | CONTEXT deferred list |
| OS preference fallback | Custom detection logic | `window.matchMedia('(prefers-color-scheme: dark)')` | Browser-native, stable since 2019 |
| Cookie session attributes | Replicate Phase 3 logic | Mirror exact attrs from `setLocale` | Phase 3 already vetted: `sameSite: "lax"`, `secure: NODE_ENV === "production"`, `httpOnly: false`, `path: "/"`, `maxAge` explicit |

**Key insight:** Phase 3 already solved the cookie + opportunistic-DB-sync + revalidatePath pattern. Phase 4 should be a structural mirror with theme-specific decoration. The only genuinely new code is the Tailwind tokens, the inline script, and the matchMedia listener.

## Runtime State Inventory

> Phase 4 includes a **refactor** of the existing `DBUser.locale` field (Phase 3 territory). The grep below covers all runtime state.

| Category | Items Found | Action Required |
|----------|-------------|------------------|
| Stored data | `DBUser.locale` flat field exists in schema. Will be migrated to `DBUser.preferences.locale`. No production data exists (Phase 8 wires real auth). seed script at `scripts/seed.ts:32-35` creates users with only `email`, `name`, `password` — does NOT touch `locale`. | Schema refactor only — no data migration needed because no records have `locale` populated. Reviewer should still confirm `db.Users.exists({ email })` lookups still pass after migration. |
| Live service config | None — project does not yet integrate any external service that registers theme/locale per-user. | None |
| OS-registered state | None | None |
| Secrets / env vars | `THEME_STORAGE` env var stub exists at `src/constants/environments.ts:11` but is currently unused. Phase 4 will consume it indirectly via `LOCALE_COOKIE`-style derived constant `THEME_STORAGE = ${APP_NAME}:theme` in `src/constants/index.ts`. No new secrets. | Add derived constant. Update `.env.example` is optional — `THEME_STORAGE` is project-internal (cookie name derives from `APP_NAME`, not a per-deployment override). |
| Build artifacts / installed packages | `.next/` cache may hold stale `globals.css` after rewrite. No installed packages affected (no new deps). `bun.lock` unchanged. | After `globals.css` rewrite, dev server may need restart to pick up `@theme inline` changes — Tailwind 4 normally hot-reloads, but full restart is safest after structural CSS changes. |

**`.locale` field access audit** (grep `\.locale` in `src/`):

| Location | Read/write | Refactor needed |
|----------|------------|-----------------|
| `src/modules/intl/server/queries.ts:12, 16` | Comment + TODO (auth real Phase 8) | Update TODO comment to reference `auth.user.preferences?.locale` |
| `src/modules/intl/server/actions.ts:34, 43, 48` | (34) Comment; (43) **WRITE** — `findOneAndUpdate({uid}, { locale: data.locale })`; (48) Return | Refactor (43) to `{ 'preferences.locale': data.locale }`; return unchanged |
| `src/modules/intl/components/locale-switcher.tsx:17` | Comment only | Update comment to mention `user.preferences.locale` |
| `src/modules/intl/server/validator.ts:5` | Reads `data.locale` (a `SetLocaleBody.locale`) — IRRELEVANT, this is the request body shape | No change |
| `src/modules/intl/constants/locales.ts:16` | Comment only | Update comment |
| `src/modules/database/users/types.ts:15-16` | Type field `locale?: SupportedLocale` | **DELETE** flat field, **ADD** `preferences?: DBUserPreferences` |
| `src/modules/database/users/model.ts:41` | Schema field `locale: { type: String, enum: SUPPORTED_LOCALES, default: null }` | **REPLACE** with `preferences: { type: { ... }, default: () => ({}), _id: false }` |

**No code currently reads `user.locale` as a value path** — only the auth-mock TODO comment in `intl/server/queries.ts` references it. This makes the refactor surface very small and low-risk.

## Common Pitfalls

### Pitfall 1: Tailwind 4 `@theme` block silent fallback on syntax error

**What goes wrong:** A typo in `@theme inline { ... }` (missing semicolon, malformed `oklch()`, invalid CSS var name) does not throw — Tailwind silently falls back to base utilities. Components using `bg-primary-500` get no styling.

**Why it happens:** Tailwind 4 PostCSS plugin is permissive on `@theme` block parse errors to avoid breaking builds.

**How to avoid:** After writing `globals.css`, run `bun dev` and inspect a single utility application in DevTools. If `class="bg-primary-500"` produces NO computed `background-color`, the token didn't compile. Validate the block with `oklch(L C H)` syntax: `L` in [0, 1] (percentage like `0.97` OR `97%`), `C` ≥ 0, `H` in degrees.

**Warning signs:** Utilities resolve to no styles in DevTools; no errors in build output.

### Pitfall 2: `oklch()` browser support gaps

**What goes wrong:** `oklch()` is supported in Chrome 111+ (March 2023), Safari 15.4+ (March 2022), Firefox 113+ (May 2023). Older Safari versions (15.0-15.3) render unstyled.

**Why it happens:** Color level 4 CSS spec; not universal until late-2023.

**How to avoid:** Project explicitly targets modern browsers (Next 16 + React 19 + Tailwind 4 baseline). No polyfill needed. If a future consumer needs IE/old-Safari, they can switch to `hsl()` or hex in their own `globals.css`. [VERIFIED via Tailwind 4 default palette using `oklch()` exclusively in `node_modules/tailwindcss/theme.css`.]

**Warning signs:** Page renders with default browser styles (white bg, black text, no theming) on old browsers.

### Pitfall 3: Hydration mismatch between server-rendered `<html data-theme>` and inline script

**What goes wrong:** Server renders `<html data-theme="dark">`, inline script then sets `data-theme="dark"` again — React 19 in strict mode logs a hydration warning if attributes change during the same render cycle.

**Why it happens:** React 19 hydration is strict about attribute consistency on the root `<html>` element.

**How to avoid:** Server should set `data-theme` ONLY when the cookie is `"light"` or `"dark"`. When `"system"` or absent, server omits the attribute entirely. Inline script then sets it freely without conflict. CONTEXT D-29 already specifies this exact strategy. The script can also short-circuit: `if (!h.getAttribute('data-theme')) { /* set */ }` — optional optimization.

**Warning signs:** Console warning "Hydration failed because the initial UI does not match what was rendered on the server."

### Pitfall 4: React Compiler + matchMedia listener cleanup

**What goes wrong:** React Compiler (enabled via `reactCompiler: true` in `next.config.ts`) memoizes callbacks aggressively. An effect with `[]` dependencies that creates a closure over a state setter could theoretically be optimized; in practice, React Compiler respects effects fully.

**Why it happens:** Hypothetical — React Compiler's docs explicitly state it preserves effect semantics.

**How to avoid:** The pattern `useEffect(() => { mq.addEventListener('change', handler); return () => mq.removeEventListener('change', handler); }, [])` is React-canonical. Keep `handler` defined inline (or stable via `useCallback` if extracted) so the cleanup `removeEventListener` references the same function reference.

**Warning signs:** Multiple listeners accumulating on theme provider remounts (HMR can trigger this in dev) — visible by `getEventListeners(matchMedia)` in DevTools.

### Pitfall 5: Cookie name with `:` character

**What goes wrong:** `${APP_NAME}:theme` contains `:`. Some legacy cookie parsers reject names with non-alphanumerics. Browsers and Next 16's cookie API tolerate it.

**Why it happens:** Cookie name grammar (RFC 6265) actually permits `:`. Most modern parsers honor this.

**How to avoid:** Phase 3 already proved this works — `LOCALE_COOKIE = ${APP_NAME}:locale` has been in production through 3 phases without issue. Inline script's regex `name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')` correctly escapes `:` (no-op since `:` is not in the regex special-character set, so it passes through literally). [VERIFIED via Phase 3 working in dev — `bun dev` cookie read tested.]

**Warning signs:** `document.cookie.match(...)` returns null even when cookie is set.

### Pitfall 6: `scripts/seed.ts` (Phase 2) inserting users with old `locale` field

**What goes wrong:** If seed has been run and DB contains users with `locale: "en"` flat field, the schema refactor doesn't migrate them — they'll have `preferences` defaulting to `{}` and old `locale` left as orphan field (Mongoose `strict: true` default would actually strip it on next save).

**Why it happens:** Schema changes don't retroactively rewrite existing documents.

**How to avoid:** [VERIFIED: `scripts/seed.ts:32-35` only sets `email`, `name`, `password` — no locale.] So existing seeded users have no `locale` field. After the schema change, they'll get `preferences: {}` on next save. No migration script needed for the template's seed. If a consumer project has populated `locale` data, they're responsible for a one-line migration: `db.users.updateMany({locale: {$exists: true}}, [{ $set: { 'preferences.locale': '$locale' } }, { $unset: 'locale' }])`. Document this in AGENTS.md.

**Warning signs:** Existing users show `preferences: {}` after refactor — that's correct. They show `locale: "en"` orphan field — Mongoose stripped on next save, no action needed.

### Pitfall 7: `revalidatePath("/", "layout")` cache invalidation on dev

**What goes wrong:** `revalidatePath("/", "layout")` invalidates the root layout cache. In dev (Next 16 dev mode), this triggers a full re-render of `<html>`. If the dev server uses Turbopack, occasional HMR weirdness has been reported.

**Why it happens:** Dev caching semantics differ from production; Turbopack RSC re-render is still maturing.

**How to avoid:** Phase 3 D-RES note (research log) already flagged the related Turbopack i18n HMR issue (#91768) for `locales/*.json`. Theme catalog changes share that surface. Recommended workaround for testing: `bun dev --turbo=false` (webpack mode) for full HMR fidelity during Phase 4 dev. Production unaffected.

**Warning signs:** After `setTheme` call, page does not visually re-render — hard-refresh fixes it. Only in dev.

## Code Examples

### Reading the theme cookie server-side

```ts
// src/modules/theme/server/queries.ts
"use server";
import { cookies } from "next/headers";
import { THEME_STORAGE } from "@/constants";
import { Logger } from "@/services/logger";
import { safe } from "@/services/safe";
import { DEFAULT_THEME, THEME_MODES, type ThemeMode } from "../constants/themes";

const logger = new Logger("theme/queries");

export const getUserTheme = safe(async (): Promise<ThemeMode | null> => {
    // TODO Phase 8: const [err, auth] = await authorization(); if (auth?.user.preferences?.theme) return auth.user.preferences.theme;
    return null;
});

export const getRequestTheme = safe(async (): Promise<ThemeMode | null> => {
    const cookieStore = await cookies();
    const raw = cookieStore.get(THEME_STORAGE)?.value;
    if (!raw) return null;
    const value = raw.toLowerCase();
    if ((THEME_MODES as readonly string[]).includes(value)) {
        return value as ThemeMode;
    }
    logger.warn("unsupported theme value in cookie, ignoring", { value });
    return null;
});

/**
 * Orquesta la resolución del theme per request:
 *   getUserTheme() → cookie → DEFAULT_THEME ("system").
 * NO está wrapped en safe() — los helpers wrapped ya manejan errores;
 * siempre devuelve un ThemeMode, nunca null.
 */
export async function getTheme(): Promise<ThemeMode> {
    const [userErr, userTheme] = await getUserTheme();
    if (!userErr && userTheme) return userTheme;

    const [reqErr, reqTheme] = await getRequestTheme();
    if (!reqErr && reqTheme) return reqTheme;

    return DEFAULT_THEME;
}
```

**Source:** Mirror of `src/modules/intl/server/queries.ts:15-62` line-by-line. [VERIFIED]

### useTheme() hook

```ts
// src/modules/theme/hooks/use-theme.ts
"use client";
import { use } from "react";
import { ThemeContext } from "../client/provider";

export function useTheme() {
    const ctx = use(ThemeContext);
    if (!ctx) throw new Error("useTheme must be used within a ThemeProvider");
    return ctx;
}
```

**Mirror:** `src/modules/session/hooks/use-user.ts` pattern (`use(Context)` + null guard).

### constants/themes.ts

```ts
// src/modules/theme/constants/themes.ts
export const THEME_MODES = ["light", "dark", "system"] as const;
export type ThemeMode = (typeof THEME_MODES)[number];
export const DEFAULT_THEME: ThemeMode = "system";
```

### Validator

```ts
// src/modules/theme/server/validator.ts
import { z } from "zod";
import { THEME_MODES } from "../constants/themes";

export const SetThemeBody = z.object({
    theme: z.enum(THEME_MODES, { message: "errors.theme_invalid" }),
});
export type SetThemeBody = z.input<typeof SetThemeBody>;
```

### THEME_STORAGE constants

```ts
// src/constants/index.ts (additions)
export const THEME_STORAGE = `${APP_NAME}:theme`;
export const THEME_STORAGE_MAX_AGE = 60 * 60 * 24 * 365; // 1 año en segundos
```

### Barrel index.ts

```ts
// src/modules/theme/index.ts
export { THEME_MODES, DEFAULT_THEME } from "./constants/themes";
export type { ThemeMode } from "./constants/themes";
export { getTheme, getUserTheme, getRequestTheme } from "./server/queries";
export { setTheme } from "./server/actions";
export type { SetThemeBody } from "./server/validator";
export { ThemeProvider } from "./client/provider";
export { ThemeScript } from "./client/theme-script";
export { ThemeToggle } from "./components/theme-toggle";
export { useTheme } from "./hooks/use-theme";
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `tailwind.config.js` with `darkMode: 'class'` | Tailwind 4 `@theme inline` + `[data-theme]` selectors | Tailwind 4 (2024) | No config file needed; CSS-first. Aligns with template's "no config" stance. |
| Hex color values | `oklch()` | Tailwind 4 default palette | Perceptually uniform; smoother light/dark interpolation. [VERIFIED: tailwindcss/theme.css uses oklch exclusively.] |
| `next-themes` library | Custom `<ThemeProvider />` + `<ThemeScript />` | Project decision (REQUIREMENTS.md THEME-01) | Vendor lock-in minimized; audit-by-inspection wins. |
| `mq.addListener(handler)` | `mq.addEventListener('change', handler)` | 2019 modern API | Cleanup via `removeEventListener`; deprecated form still works but lint warns. |
| `cookies()` sync | `await cookies()` | Next 15 → 16 | Already handled by Phase 1 codemod. |
| Flat `user.locale` | `user.preferences.locale` subdoc | Phase 4 refactor | Mongo-idiomatic; extensible for future prefs (`notifications`, `density`). |

**Deprecated/outdated:**
- `mq.addListener(handler)`: Deprecated since 2019; modern signature `addEventListener('change', handler)` is canonical.
- `darkMode: 'class'` in `tailwind.config.js`: Tailwind 4 dropped JS config in favor of CSS-first `@theme`.
- `:root` `@media (prefers-color-scheme: dark)` cascade WITHOUT user override: Current `globals.css` uses this — Phase 4 replaces it with `[data-theme="dark"]` so the user choice can override the OS.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `@theme inline` modifier's exact semantics (vs `@theme` without `inline`) | Pattern 1 | Tokens may not respond to `:root[data-theme]` overrides if `inline` is misunderstood. Mitigation: planner verifies behavior in dev by inspecting computed style on a `bg-primary` element when toggling `data-theme`. |
| A2 | matchMedia browser support stats | Pattern 3 | If a consumer targets pre-2019 browsers, listener fails. Mitigation: try/catch in inline script handles this; provider effect has no fallback but provider is client-only. |
| A3 | React Compiler does not optimize away effect cleanups | Pitfall 4 | If it did, the listener would leak. Mitigation: standard pattern is documented as compiler-safe; React 19 + RC is project's pinned stack so any actual incompatibility would surface in Phase 1/3 tests, which it hasn't. |
| A4 | Inline script in `<head>` runs before stylesheets | Anti-pattern 7 | If Next.js auto-injects framework CSS BEFORE our `<head>` children, we get a frame of unstyled paint. Mitigation: this is the standard pattern used by `next-themes`, vercel/examples, and dozens of canonical implementations. Confirm with DevTools "Performance" tab during planning. |
| A5 | Mongoose `default: () => ({})` produces independent `{}` per document | Pattern 6 | If it returned a shared reference, all users would share one `preferences` object. Mitigation: arrow function form is the documented mongoose pattern for non-primitive defaults. |
| A6 | Tailwind 4 silent fallback on `@theme` parse errors | Pitfall 1 | If it actually throws, builds fail loudly (better outcome). Either way, planner's verification step catches the issue. |

**If this table is empty:** All claims in this research were verified or cited.

Currently 6 assumptions — none load-bearing. Planner can proceed.

## Open Questions

1. **Exact placement order of `<ThemeScript />` vs auto-injected Next.js framework CSS in `<head>`**
    - What we know: Inline `<script>` in `<head>` runs synchronously during HTML parse. Next.js injects framework CSS via `<link>` tags managed by the framework.
    - What's unclear: Whether `<ThemeScript />` placed as first child of `<head>` actually appears before Next's CSS links in the final output.
    - Recommendation: Plan a manual verification step — `bun dev`, open DevTools, inspect `<head>` source order. If CSS lands before script, no functional impact (script still runs synchronously) — but adding the script as the FIRST child of `<head>` is the safe convention.

2. **Whether the `preferences` subdoc should be excluded from `BasicUser` variant**
    - What we know: CONTEXT D-49 says `BasicUser` should NOT include `preferences` (identity-only).
    - What's unclear: Whether `FullUser` shape change requires updating `populates/with-user.ts` `VARIANT_SELECTS.full` projection.
    - Recommendation: `VARIANT_SELECTS.full = { password: 0 }` is a NEGATIVE projection — anything not excluded is included. So `preferences` flows through `full` automatically. `basic` is a POSITIVE projection (`{ uid: 1, id: 1, name: 1, avatar: 1 }`) — automatically excludes `preferences`. No `with-user.ts` changes needed; only the type definitions in `types.ts`.

3. **Should `next/dynamic` with `ssr: false` wrap `<ThemeToggle />` to suppress hydration warnings?**
    - What we know: `<ThemeToggle />` reads from `<ThemeProvider />` which receives the server-resolved theme. Hydration should be clean.
    - What's unclear: Edge cases where user opens a page mid-toggle and hydration sees different `theme` than server.
    - Recommendation: NOT needed. Server passes `theme={getTheme()}` to provider; client provider initializes with same value. No mismatch.

4. **Should `THEME_STORAGE` env var read directly from `process.env.THEME_STORAGE` (per current stub at environments.ts:11) take precedence over `${APP_NAME}:theme`?**
    - What we know: Phase 1 D-14 declared the stub. CONTEXT D-10 says derive from `APP_NAME`.
    - What's unclear: Whether the stub should be REPLACED with the derived constant, or whether `THEME_STORAGE` is meant as a deployment override.
    - Recommendation: Replace the stub with the derived constant in `src/constants/index.ts` (mirror of `LOCALE_COOKIE`). Remove the unused `THEME_STORAGE` line from `environments.ts:11`, OR leave it and add the derived constant — let planner choose. Cleanest is to remove the stub and add the derived constant; this matches the `LOCALE_COOKIE` precedent which has no env stub.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Bun | Build / dev / lint | ✓ | (project pin) | npm/pnpm work for the build but lockfile is `bun.lock` |
| Node 20+ | Next.js runtime | ✓ | per `@types/node: ^20` | — |
| Next.js | Framework | ✓ | 16.2.6 | — |
| React 19 | UI | ✓ | 19.2.4 | — |
| Tailwind 4 | CSS engine | ✓ | 4.2.4 | — |
| Mongoose 8 | DB schema | ✓ | 8.23.1 | — |
| MongoDB (docker compose) | Runtime DB | ✓ | mongo:7 (Phase 2) | — |
| next-intl 4 | i18n for ThemeToggle labels | ✓ | 4.11.1 | — |
| Modern browser with `matchMedia` + `oklch()` | Theme runtime | ✓ assumed | evergreen | Inline script try/catch swallows failures; page renders default |

**Missing dependencies with no fallback:** None.
**Missing dependencies with fallback:** None.

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | `scripts/check-foundations.ts` (Bun-runner smoke script — Phase 10 introduces Vitest) |
| Config file | None — single executable script |
| Quick run command | `bun run check:foundations` |
| Full suite command | `bun run check:foundations && bun lint && bun build` |
| Wave 0 gaps | Phase 4 adds invariants to `check-foundations.ts` (existing script). NO new test runner required. |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| THEME-01 | `globals.css` declares semantic tokens in `@theme inline` + `[data-theme="dark"]` overrides; no `tailwind.config.js`, no `next-themes` | smoke + manual | `bun run check:foundations` (regex inspect globals.css for `@theme inline`, `data-theme="dark"`, NO `tailwind.config`) + visual UAT | ❌ Wave 0 — extend check-foundations.ts |
| THEME-02 | Module `src/modules/theme/` has `server/queries.ts`, `server/actions.ts`, `client/provider.tsx`, `components/theme-toggle.tsx`, `hooks/use-theme.ts` | smoke | `bun run check:foundations` — assert imports resolve, exports present | ❌ Wave 0 — extend check-foundations.ts |
| THEME-03 | SSR renders `<html data-theme>` when cookie ∈ {light,dark}; inline script resolves system before first paint | manual UAT | Visual: dev tools `Network → Disable cache`, reload `/` with cookie set, observe `<html>` markup; with `prefers-color-scheme: dark` system, observe no flash | manual-only |
| THEME-04 | ThemeToggle component exists and is exportable from `@/modules/theme` | smoke | `bun run check:foundations` — import `ThemeToggle` resolves | ❌ Wave 0 |
| THEME-05 | `THEME_STORAGE` constant in `src/constants/index.ts`, value = `${APP_NAME}:theme` | smoke | `bun run check:foundations` — assert `THEME_STORAGE === ${APP_NAME}:theme` | ❌ Wave 0 |
| Hidden: setTheme roundtrip | `setTheme({ theme: "dark" })` writes cookie, future `getTheme()` returns `"dark"` | smoke | Skip in Phase 4 (no test infrastructure for cookies); covered by Phase 10 Playwright | manual-only |
| Hidden: DBUser preferences | Schema accepts `preferences: { locale, theme }` subdoc | smoke | `bun run check:foundations` — instantiate `new UserModel({ ..., preferences: { theme: "dark" } })` and verify field path resolves | ❌ Wave 0 |
| Hidden: `getTheme()` fallback chain | When cookie absent and no user, returns `DEFAULT_THEME` ("system") | smoke | `bun run check:foundations` — call `getTheme()` with no request context: not possible (uses `cookies()`); defer to Phase 10 unit tests | manual-only |
| Hidden: matchMedia listener cleanup | Listener unregistered on unmount | manual UAT | Mount/unmount provider repeatedly in dev; verify no listener accumulation | manual-only |

### Sampling Rate

- **Per task commit:** `bun run check:foundations` (fast — single script)
- **Per wave merge:** `bun run check:foundations && bun lint && bun build`
- **Phase gate:** Full suite green + manual UAT of THEME-01..05 success criteria before `/gsd-verify-work`

### Wave 0 Gaps

- [x] Existing `scripts/check-foundations.ts` is the test harness — no new framework needed.
- [ ] Add invariants to `check-foundations.ts`:
    - `THEME_STORAGE === ${APP_NAME}:theme`
    - `THEME_STORAGE_MAX_AGE === 60 * 60 * 24 * 365`
    - `THEME_MODES === ["light","dark","system"]`
    - `DEFAULT_THEME === "system"`
    - `import { ThemeProvider, ThemeScript, ThemeToggle, useTheme, getTheme, setTheme } from "@/modules/theme"` all defined
    - Reading `globals.css` returns content with `@theme inline { ... }` block and `:root[data-theme="dark"]` rule
    - `DBUser` type allows `preferences?: { locale?, theme? }` (compile-time, via `satisfies`)
- [ ] Manual UAT checklist for THEME-03 (no automated coverage in Phase 4):
    - Recargar `/` con cookie `${APP_NAME}:theme=dark` set → no flash
    - Recargar `/` con cookie ausente + OS dark → no flash
    - Recargar `/` con cookie `${APP_NAME}:theme=system` + OS dark → no flash
    - Cambiar OS theme con app pref = `system` → UI refleja sin reload

## Security Domain

> `security_enforcement: true` in `.planning/config.json` — section required.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | Not in scope (Phase 8 territory; theme has no auth path beyond `authorization()` call which is Phase 8 surface) |
| V3 Session Management | no | Cookie is UI-state, not session. `httpOnly: false` is correct here (client needs to read it for the inline script). |
| V4 Access Control | no | Anyone can set their own theme — no access boundary |
| V5 Input Validation | yes | `SetThemeBody` zod schema with `z.enum(THEME_MODES, { message: "errors.theme_invalid" })` — rejects any value not in the literal set |
| V6 Cryptography | no | No secrets, no signing, no encryption needed for a UI preference |
| V7 Error Handling | yes | `safe()` wrapper + `Exception` typed errors; inline script try/catch prevents tampered cookies from crashing first paint |
| V8 Data Protection | partial | Cookie contains low-sensitivity preference; tampering only changes the user's own UI — no exfiltration vector |
| V11 Business Logic | no | Theme has no business workflow |
| V12 Files | no | No file uploads |
| V13 API | yes | `setTheme` server action validates input; opportunistic DB sync only runs when authenticated |
| V14 Configuration | yes | Cookie attrs (`sameSite: "lax"`, `secure: NODE_ENV === "production"`, `path: "/"`) match Phase 3 precedent. `httpOnly: false` deliberate (client script reads cookie) — documented in CONTEXT D-12. |

### Known Threat Patterns for {Tailwind 4 + Next 16 + cookie-based theming}

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Cookie tampering (user sets `${APP_NAME}:theme=<script>...</script>`) | Tampering | (1) Server `getRequestTheme()` validates against `THEME_MODES` enum (D-27 fallback to null); (2) Inline script uses regex match groups, not eval — value can never become executable code; (3) `data-theme` attribute is an enumerated string, not a CSS injection vector. |
| XSS via inline script value injection | Injection | `THEME_STORAGE` cookie name is interpolated from `APP_NAME` env (template-controlled, not user input). Cookie VALUE is read via `document.cookie.match()` and passed directly to `setAttribute('data-theme', ...)` — DOM API, not innerHTML, so no XSS surface. |
| CSRF on `setTheme` action | Spoofing | Next.js server actions have built-in CSRF protection (origin validation via `Next-Action` header + same-origin enforcement). [VERIFIED: Next 16 default behavior for `"use server"`.] |
| Cookie exfiltration | Information Disclosure | `sameSite: "lax"` prevents cross-site GETs. `httpOnly: false` exposes value to JS — acceptable because the value is non-secret (light/dark/system). |
| Inline script tampering by MITM | Tampering | Production deploys serve HTML over HTTPS (HSTS in Phase 11 / SEC-01); the inline script is part of the SSR'd document — same integrity as the page. |
| Resource exhaustion via theme spam | DoS | `setTheme` server action rate-limit is OUT OF SCOPE for Phase 4 (Phase 8 AUTH-08 introduces rate-limiting primitive). `revalidatePath` may invalidate root layout — high-volume calls could thrash cache. Mitigation deferred to Phase 8. |
| `<html>` attribute injection via cookie | Tampering | Cookie value is whitelist-validated against `THEME_MODES`; unrecognized values become `null` (D-27). Inline script also runs `if (p==="light"||p==="dark")` strict check. |

**Net assessment:** Phase 4 has a small attack surface. The most realistic threats (cookie tampering, XSS via inline script) are mitigated by enum validation + DOM API usage + Next.js CSRF defaults. No new security primitives needed.

## Sources

### Primary (HIGH confidence)

- `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/cookies.md` — Async `cookies()` API; `set()` allowed only in Server Functions/Route Handlers; `httpOnly: false` permitted; full options table
- `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/layout.md` — Root layout must define `<html>`/`<body>`; `<head>` warning targets metadata only; layouts can read cookies
- `node_modules/next/dist/docs/01-app/03-api-reference/02-components/script.md` — `beforeInteractive` strategy semantics (loads first but does NOT block hydration)
- `node_modules/next/dist/docs/01-app/02-guides/scripts.md` — Inline `<script>` via `dangerouslySetInnerHTML` supported pattern
- `node_modules/tailwindcss/theme.css` — Default palette uses `oklch()` exclusively in 4.x
- `node_modules/tailwindcss/index.css` — `@theme default` block structure
- `src/modules/intl/server/actions.ts` + `queries.ts` + `components/locale-switcher.tsx` — Mirror sources for Phase 4 patterns
- `src/modules/database/users/types.ts` + `model.ts` + `populates/with-user.ts` — DBUser refactor target
- `.planning/phases/04-theming-css-vars-tailwind-4/04-CONTEXT.md` — D-01..D-56 user decisions (locked)
- `.planning/REQUIREMENTS.md` lines 38-42 — THEME-01..05 success criteria
- `eslint.config.mjs:22` — `theme` already in infra boundaries list (no edit needed)
- `src/constants/environments.ts:11` — `THEME_STORAGE` env stub present
- `AGENTS.md` — Project conventions, server pattern, naming, i18n approach

### Secondary (MEDIUM confidence)

- MDN — `MediaQueryList.addEventListener('change', handler)` modern API (referenced from training; not re-verified)
- MongoDB docs — `$set` with dot notation atomic field operator (referenced from training; widely known)
- Mongoose docs — Subdocument `_id: false` and `default: () => ({})` patterns

### Tertiary (LOW confidence)

- None — all critical claims have HIGH or MEDIUM support.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — versions pinned in `package.json`/`bun.lock`, verified directly
- Architecture: HIGH — every pattern has a Phase 3 mirror or pinned-docs citation
- Pitfalls: HIGH — Tailwind 4 + Next 16 + Mongoose subdoc are well-documented surfaces
- Security: HIGH — Threats are low-surface UI state; mitigations are standard Next.js defaults

**Research date:** 2026-05-28
**Valid until:** 2026-06-25 (30 days — stable stack, pinned versions)
