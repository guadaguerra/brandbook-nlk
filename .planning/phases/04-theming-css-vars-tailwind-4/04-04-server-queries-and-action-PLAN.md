---
phase: 04-theming-css-vars-tailwind-4
plan: 04
type: execute
wave: 2
depends_on: [04-01, 04-02]
files_modified:
  - src/modules/theme/server/queries.ts
  - src/modules/theme/server/actions.ts
autonomous: true
requirements: [THEME-02]
tags: [theming, server-actions, cookies, mongoose]

must_haves:
  truths:
    - "`getUserTheme()` is `safe()`-wrapped, returns `null` today (auth mock null branch), and carries the Phase 8 TODO referencing `auth?.user.preferences?.theme`"
    - "`getRequestTheme()` is `safe()`-wrapped, reads cookie `THEME_STORAGE`, lowercases the raw value, returns it if in `THEME_MODES`, otherwise logs warn and returns `null`"
    - "`getTheme()` orchestrates `getUserTheme → getRequestTheme → DEFAULT_THEME`, is NOT wrapped in `safe()`, always returns a `ThemeMode`"
    - "`setTheme(body)` is `safe()`-wrapped, validates `SetThemeBody`, writes cookie with attrs `{ maxAge: THEME_STORAGE_MAX_AGE, httpOnly: false, secure: NODE_ENV === 'production', sameSite: 'lax', path: '/' }`, conditionally syncs `db.Users.findOneAndUpdate({ uid }, { 'preferences.theme': data.theme })` (dot-notation) after `authorization() + connect()`, and calls `revalidatePath('/', 'layout')`"
    - "On validate failure, the action throws `Exception('INVALID_REQUEST_BODY', ...)` (synthesized by `validate()`) carrying the i18n key `errors.theme_invalid` in `details.fields.theme`"
    - "On unexpected error, the action throws generic `new Exception()` and logs via `Logger('theme/actions')`"
    - "Covers CONTEXT decisions D-12 (cookie attrs maxAge/httpOnly:false/sameSite:lax/secure:NODE_ENV==='production'/path:'/'), D-26 (getUserTheme SafeResult + auth.user.preferences?.theme TODO Phase 8), D-27 (getRequestTheme: invalid value → warn + null, no auto-delete), D-28 (getTheme orchestrates chain, NOT safe-wrapped, returns ThemeMode), D-29 (getTheme may return 'system'), D-30 (getResolvedTheme deferred — out of scope), D-31 (setTheme full action shape: validate → cookie write → opportunistic Mongo sync → revalidatePath), D-34 (connect() before db invariant), D-35 (Logger('theme/actions') + catch shape)"
  artifacts:
    - path: "src/modules/theme/server/queries.ts"
      provides: "getUserTheme, getRequestTheme, getTheme"
      exports: ["getUserTheme", "getRequestTheme", "getTheme"]
    - path: "src/modules/theme/server/actions.ts"
      provides: "setTheme server action"
      exports: ["setTheme"]
  key_links:
    - from: "src/modules/theme/server/actions.ts"
      to: "src/modules/theme/server/validator.ts"
      via: "import { SetThemeBody } from ./validator"
      pattern: 'import \{ SetThemeBody \} from "\./validator"'
    - from: "src/modules/theme/server/actions.ts"
      to: "src/constants/index.ts"
      via: "import { THEME_STORAGE, THEME_STORAGE_MAX_AGE } from @/constants"
      pattern: 'import \{ THEME_STORAGE, THEME_STORAGE_MAX_AGE \} from "@/constants"'
    - from: "src/modules/theme/server/actions.ts"
      to: "src/modules/database (db.Users)"
      via: "findOneAndUpdate with dot-notation 'preferences.theme'"
      pattern: '"preferences\.theme"'
    - from: "src/modules/theme/server/queries.ts"
      to: "src/modules/theme/constants/themes.ts"
      via: "import { DEFAULT_THEME, THEME_MODES, type ThemeMode } from ../constants/themes"
      pattern: 'import \{ DEFAULT_THEME, THEME_MODES, type ThemeMode \} from "\.\./constants/themes"'
---

<objective>
Implement the theme module's server layer: the three queries (`getUserTheme`, `getRequestTheme`, `getTheme`) that orchestrate per-request theme resolution, and the `setTheme` server action that validates input, writes the cookie, opportunistically syncs the authenticated user's preference into Mongoose via dot-notation, and revalidates the root layout. Mirror of Phase 3's `src/modules/intl/server/{queries,actions}.ts` with theme renames and a critical difference: NO `Accept-Language` fallback (the resolution chain is `user → cookie → DEFAULT_THEME`). The action uses `"preferences.theme"` dot-notation for the Mongo update to avoid clobbering `preferences.locale`. Satisfies THEME-02 (server layer).

Purpose: The server layer is the contract surface that Plan 05 (client provider) and Plan 07 (root layout mount) consume. `getTheme()` is the read path used by `<html data-theme={...}>` SSR; `setTheme` is the write path triggered by `<ThemeToggle />`.

Output:
- `src/modules/theme/server/queries.ts` — `getUserTheme`, `getRequestTheme`, `getTheme` (queries follow the `safe()` + `Logger("theme/queries")` pattern; `getTheme` is the only un-wrapped export).
- `src/modules/theme/server/actions.ts` — `setTheme` (single export; `safe()` + try/catch + `Logger("theme/actions")` + `Exception` per AGENTS.md canonical server-action shape).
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
<!-- Phase 3 analog files — executor mirrors them line-by-line with theme renames -->

From src/modules/intl/server/queries.ts (full file — analog):
```ts
"use server";
import { cookies, headers } from "next/headers";
import { LOCALE_COOKIE } from "@/constants";
import { Logger } from "@/services/logger";
import { safe } from "@/services/safe";
import { DEFAULT_LOCALE, SUPPORTED_LOCALES, type SupportedLocale } from "../constants/locales";
import { matchAcceptLanguage } from "../helpers/accept-language";

const logger = new Logger("intl/queries");

export const getUserLocale = safe(async (): Promise<SupportedLocale | null> => {
    // TODO Phase 8: const [err, auth] = await authorization(); if (auth?.user.locale) return auth.user.locale;
    return null;
});

export const getRequestLocale = safe(async (): Promise<SupportedLocale | null> => {
    const cookieStore = await cookies();
    const rawValue = cookieStore.get(LOCALE_COOKIE)?.value;
    const cookieValue = rawValue?.toLowerCase();
    if (cookieValue) {
        if ((SUPPORTED_LOCALES as readonly string[]).includes(cookieValue)) {
            return cookieValue as SupportedLocale;
        }
        logger.warn("unsupported locale in cookie, falling back to Accept-Language", { cookieValue });
    }
    const headerStore = await headers();
    const acceptLanguage = headerStore.get("accept-language");
    return matchAcceptLanguage(acceptLanguage, SUPPORTED_LOCALES);
});

export async function getLocale(): Promise<SupportedLocale> {
    const [userErr, userLocale] = await getUserLocale();
    if (!userErr && userLocale) return userLocale;
    const [reqErr, reqLocale] = await getRequestLocale();
    if (!reqErr && reqLocale) return reqLocale;
    return DEFAULT_LOCALE;
}
```

From src/modules/intl/server/actions.ts (full file — analog):
```ts
"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE } from "@/constants";
import { NODE_ENV } from "@/constants/environments";
import { db } from "@/modules/database";
import { connect } from "@/modules/database/connect";
import { authorization } from "@/modules/session/server/queries";
import { Exception } from "@/services/exception";
import { Logger } from "@/services/logger";
import { safe } from "@/services/safe";
import { validate } from "@/services/validate";
import { SetLocaleBody } from "./validator";

const logger = new Logger("intl/actions");

export const setLocale = safe(async (body: SetLocaleBody) => {
    try {
        const [error, data] = await validate(SetLocaleBody, body);
        if (error) throw error;
        const cookieStore = await cookies();
        cookieStore.set(LOCALE_COOKIE, data.locale, {
            maxAge: LOCALE_COOKIE_MAX_AGE,
            httpOnly: false,
            secure: NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
        });
        const [authError, auth] = await authorization();
        if (!authError && auth) {
            await connect();
            await db.Users.findOneAndUpdate({ uid: auth.userId }, { locale: data.locale });
        }
        revalidatePath("/", "layout");
        return { locale: data.locale };
    } catch (error) {
        if (Exception.isException(error)) throw error;
        logger.error("unexpected error in set locale", error);
        throw new Exception();
    }
});
```
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Create server/queries.ts (getUserTheme, getRequestTheme, getTheme)</name>
  <files>src/modules/theme/server/queries.ts</files>
  <read_first>
    - src/modules/intl/server/queries.ts (analog — copy line-by-line with theme renames; CRITICAL difference: theme has NO Accept-Language fallback per D-28)
    - src/modules/theme/constants/themes.ts (created Plan 02 — import `DEFAULT_THEME`, `THEME_MODES`, `type ThemeMode`)
    - src/constants/index.ts (created Plan 01 — import `THEME_STORAGE`)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-PATTERNS.md § "src/modules/theme/server/queries.ts" lines 52-127 (full pattern adaptation)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-RESEARCH.md § "Code Examples / Reading the theme cookie server-side" lines 604-649 (verbatim getTheme orchestrator)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-CONTEXT.md § D-26 (getUserTheme returns null today, TODO for Phase 8), D-27 (getRequestTheme: unsupported value → warn + null, no auto-delete), D-28 (getTheme: not wrapped in safe(), orchestrates chain, returns DEFAULT_THEME as final fallback), D-29 (getTheme may return "system")
    - AGENTS.md § "Server actions y queries" (safe + Logger + Spanish JSDoc), § "Logging" (logger tag = `"theme/queries"`)
  </read_first>
  <action>
    Create `src/modules/theme/server/queries.ts` with the following structure (per D-26, D-27, D-28, D-29 + RESEARCH lines 604-649 verbatim):

    1. Top of file: `"use server";` directive. Imports in order:
       - `import { cookies } from "next/headers";` (note: NO `headers` import — theme has no Accept-Language fallback per D-28)
       - `import { THEME_STORAGE } from "@/constants";`
       - `import { Logger } from "@/services/logger";`
       - `import { safe } from "@/services/safe";`
       - `import { DEFAULT_THEME, THEME_MODES, type ThemeMode } from "../constants/themes";`
       - `const logger = new Logger("theme/queries");` (per AGENTS.md naming convention)

    2. `getUserTheme` — exported via `safe(async (): Promise<ThemeMode | null> => { ... })`. JSDoc in Spanish (mirror intl shape): explain it reads `user.preferences?.theme` from session, returns `null` today because auth mock returns null, Phase 8 activates the read. Body: TODO comment `// TODO Phase 8: const [err, auth] = await authorization(); if (auth?.user.preferences?.theme) return auth.user.preferences.theme;` then `return null;`. (D-26.)

    3. `getRequestTheme` — exported via `safe(async (): Promise<ThemeMode | null> => { ... })`. JSDoc in Spanish: explain it reads cookie `THEME_STORAGE`; if value not in `THEME_MODES`, logs warn and returns `null` (mirror D-27 — no Accept-Language fallback; no cookies().delete). Body:
       - `const cookieStore = await cookies();`
       - `const raw = cookieStore.get(THEME_STORAGE)?.value;`
       - `if (!raw) return null;`
       - `const value = raw.toLowerCase();` (normalize per Phase 3 D-08 precedent — cookie editors can write `Dark`/`DARK`)
       - `if ((THEME_MODES as readonly string[]).includes(value)) return value as ThemeMode;`
       - `logger.warn("unsupported theme value in cookie, ignoring", { value });` (NO Accept-Language fallback. NO auto-delete.)
       - `return null;`

    4. `getTheme` — exported as `export async function getTheme(): Promise<ThemeMode> { ... }` (NOTE: regular `async function`, NOT `safe()`-wrapped per D-28 + RESEARCH A7 mirror of Phase 3 `getLocale`). JSDoc in Spanish: explain it orchestrates the resolution chain `getUserTheme → getRequestTheme → DEFAULT_THEME ("system")`. Body:
       - `const [userErr, userTheme] = await getUserTheme();`
       - `if (!userErr && userTheme) return userTheme;`
       - `const [reqErr, reqTheme] = await getRequestTheme();`
       - `if (!reqErr && reqTheme) return reqTheme;`
       - `return DEFAULT_THEME;` (D-29: this can return `"system"`; layout in Plan 07 handles conditional rendering of `data-theme` attribute)

    Formatting: tabs(4), printWidth 180, double-quoted strings, semicolons per .prettierrc.
  </action>
  <verify>
    <automated>test -f src/modules/theme/server/queries.ts &amp;&amp; head -1 src/modules/theme/server/queries.ts | grep -qE '^"use server";$' &amp;&amp; grep -q 'import \{ THEME_STORAGE \} from "@/constants";' src/modules/theme/server/queries.ts &amp;&amp; grep -q 'import \{ DEFAULT_THEME, THEME_MODES, type ThemeMode \} from "\.\./constants/themes";' src/modules/theme/server/queries.ts &amp;&amp; grep -q 'new Logger("theme/queries")' src/modules/theme/server/queries.ts &amp;&amp; grep -q 'export const getUserTheme = safe' src/modules/theme/server/queries.ts &amp;&amp; grep -q 'export const getRequestTheme = safe' src/modules/theme/server/queries.ts &amp;&amp; grep -q 'export async function getTheme' src/modules/theme/server/queries.ts &amp;&amp; ! grep -q 'safe(async (): Promise<ThemeMode> =>' src/modules/theme/server/queries.ts &amp;&amp; ! grep -E '\bheaders\b' src/modules/theme/server/queries.ts &amp;&amp; ! grep -q 'matchAcceptLanguage' src/modules/theme/server/queries.ts &amp;&amp; grep -q 'return DEFAULT_THEME;' src/modules/theme/server/queries.ts &amp;&amp; grep -q '"preferences\?\.theme"' src/modules/theme/server/queries.ts || grep -q 'preferences?\.theme' src/modules/theme/server/queries.ts</automated>
  </verify>
  <acceptance_criteria>
    - File presence: `src/modules/theme/server/queries.ts` exists and starts with `"use server";`
    - Source assertion: file imports `cookies` from `"next/headers"`; does NOT import `headers` (no Accept-Language fallback)
    - Source assertion: file imports `THEME_STORAGE` from `"@/constants"`
    - Source assertion: file imports `DEFAULT_THEME, THEME_MODES, type ThemeMode` from `"../constants/themes"`
    - Source assertion: file declares `const logger = new Logger("theme/queries");`
    - Source assertion: file contains `export const getUserTheme = safe(`
    - Source assertion: file contains `export const getRequestTheme = safe(`
    - Source assertion: file contains `export async function getTheme(` (NOT wrapped in safe per D-28)
    - Source assertion: `getUserTheme` body returns `null` and has TODO comment referencing `auth?.user.preferences?.theme` (D-26 + D-51 alignment)
    - Source assertion: `getRequestTheme` calls `cookieStore.get(THEME_STORAGE)?.value`, lowercases, checks `THEME_MODES.includes`, logs warn on miss, returns null otherwise
    - Source assertion: `getTheme` orchestrator returns `DEFAULT_THEME` as final fallback
    - Source removal: file does NOT contain `matchAcceptLanguage` (theme has no Accept-Language fallback per D-28)
    - Behavior: `bun build` completes; `bun lint` passes
  </acceptance_criteria>
  <done>
    Three queries exported (`getUserTheme`, `getRequestTheme`, `getTheme`); `safe()` wraps the first two; `getTheme` is plain async function; chain returns `DEFAULT_THEME ("system")` as last fallback; no Accept-Language fallback present.
  </done>
</task>

<task type="auto">
  <name>Task 2: Create server/actions.ts (setTheme)</name>
  <files>src/modules/theme/server/actions.ts</files>
  <read_first>
    - src/modules/intl/server/actions.ts (analog — copy line-by-line with renames; CRITICAL difference: dot-notation `"preferences.theme"` in findOneAndUpdate, NOT flat `{ theme: data.theme }`)
    - src/modules/theme/server/validator.ts (Plan 02 — confirm `SetThemeBody` export)
    - src/modules/theme/server/queries.ts (Task 1 above — sibling file in same module)
    - src/constants/index.ts (Plan 01 — confirm `THEME_STORAGE` and `THEME_STORAGE_MAX_AGE` are exported)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-PATTERNS.md § "src/modules/theme/server/actions.ts" lines 130-198 (verbatim adaptation)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-RESEARCH.md § "Pattern 5: setTheme server action" lines 397-446 (verbatim implementation)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-CONTEXT.md § D-31 (full action shape: validate → cookie write → auth + connect + dot-notation Mongo update → revalidatePath → return), § D-33 (validate failure → `Exception("INVALID_REQUEST_BODY", 400, ...)` thrown by `validate()`), § D-34 (connect before db), § D-35 (catch shape)
    - AGENTS.md § "Server actions y queries" (canonical try/catch shape)
  </read_first>
  <action>
    Create `src/modules/theme/server/actions.ts` mirroring `src/modules/intl/server/actions.ts:1-54` line-by-line with these critical renames and one structural difference:

    1. Top: `"use server";` directive. Imports in order:
       - `import { cookies } from "next/headers";`
       - `import { revalidatePath } from "next/cache";`
       - `import { THEME_STORAGE, THEME_STORAGE_MAX_AGE } from "@/constants";`
       - `import { NODE_ENV } from "@/constants/environments";`
       - `import { db } from "@/modules/database";`
       - `import { connect } from "@/modules/database/connect";`
       - `import { authorization } from "@/modules/session/server/queries";`
       - `import { Exception } from "@/services/exception";`
       - `import { Logger } from "@/services/logger";`
       - `import { safe } from "@/services/safe";`
       - `import { validate } from "@/services/validate";`
       - `import { SetThemeBody } from "./validator";`
       - `const logger = new Logger("theme/actions");`

    2. `setTheme` exported as `export const setTheme = safe(async (body: SetThemeBody) => { ... });`. Body (per D-31):
       - Outer `try { ... } catch (error) { ... }`.
       - Inside try, in this exact order:
         a. `const [error, data] = await validate(SetThemeBody, body); if (error) throw error;`
         b. Cookie write: `const cookieStore = await cookies(); cookieStore.set(THEME_STORAGE, data.theme, { maxAge: THEME_STORAGE_MAX_AGE, httpOnly: false, secure: NODE_ENV === "production", sameSite: "lax", path: "/" });` — exact attrs mirror Phase 3 cookie. `httpOnly: false` is intentional (the inline script reads it client-side via `document.cookie`).
         c. Opportunistic DB sync: `const [authError, auth] = await authorization(); if (!authError && auth) { await connect(); await db.Users.findOneAndUpdate({ uid: auth.userId }, { "preferences.theme": data.theme }); }` — **CRITICAL: use dot-notation `"preferences.theme"` (string key with quotes). NOT `{ theme: data.theme }` (which is flat); NOT `{ preferences: { theme: data.theme } }` (which clobbers `preferences.locale`).** This is per D-31.3 + Mongo atomic field operator semantics.
         d. `revalidatePath("/", "layout");` (D-31.4 — invalidates root layout cache so next navigation re-renders `<html data-theme>` with new value)
         e. `return { theme: data.theme };` (D-31.5)
       - Catch block: `if (Exception.isException(error)) throw error; logger.error("unexpected error in set theme", error); throw new Exception();` (D-35; matches AGENTS.md canonical catch).

    No `authorization()` gate at the top of the action (mirror Phase 3 `setLocale` — cookie write must happen even when unauthenticated; the auth check is only for the opportunistic DB sync). The DB sync branch is dormant in Phase 4 (auth mock returns `null`), but the code must be Phase 8-ready.

    Formatting: tabs(4), printWidth 180, double-quoted strings, semicolons per .prettierrc. Comments OK in Spanish to explain dot-notation rationale (per AGENTS.md style) — e.g. `// D-31: dot-notation evita clobber del subdoc preferences.locale (Mongo $set atomic field operator)`.
  </action>
  <verify>
    <automated>test -f src/modules/theme/server/actions.ts &amp;&amp; head -1 src/modules/theme/server/actions.ts | grep -qE '^"use server";$' &amp;&amp; grep -q 'import \{ THEME_STORAGE, THEME_STORAGE_MAX_AGE \} from "@/constants";' src/modules/theme/server/actions.ts &amp;&amp; grep -q 'import \{ NODE_ENV \} from "@/constants/environments";' src/modules/theme/server/actions.ts &amp;&amp; grep -q 'import \{ SetThemeBody \} from "\./validator";' src/modules/theme/server/actions.ts &amp;&amp; grep -q 'new Logger("theme/actions")' src/modules/theme/server/actions.ts &amp;&amp; grep -q 'export const setTheme = safe' src/modules/theme/server/actions.ts &amp;&amp; grep -q 'await validate(SetThemeBody, body)' src/modules/theme/server/actions.ts &amp;&amp; grep -q 'cookieStore.set(THEME_STORAGE, data.theme' src/modules/theme/server/actions.ts &amp;&amp; grep -q 'maxAge: THEME_STORAGE_MAX_AGE' src/modules/theme/server/actions.ts &amp;&amp; grep -q 'sameSite: "lax"' src/modules/theme/server/actions.ts &amp;&amp; grep -q 'secure: NODE_ENV === "production"' src/modules/theme/server/actions.ts &amp;&amp; grep -q 'httpOnly: false' src/modules/theme/server/actions.ts &amp;&amp; grep -q 'path: "/"' src/modules/theme/server/actions.ts &amp;&amp; grep -q 'await authorization()' src/modules/theme/server/actions.ts &amp;&amp; grep -q 'await connect()' src/modules/theme/server/actions.ts &amp;&amp; grep -q '"preferences\.theme": data\.theme' src/modules/theme/server/actions.ts &amp;&amp; ! grep -qE '\{\s*theme:\s*data\.theme\s*\}' src/modules/theme/server/actions.ts &amp;&amp; grep -q 'revalidatePath("/", "layout")' src/modules/theme/server/actions.ts &amp;&amp; grep -q 'Exception.isException(error)' src/modules/theme/server/actions.ts &amp;&amp; grep -q 'logger.error("unexpected error in set theme"' src/modules/theme/server/actions.ts &amp;&amp; grep -q 'throw new Exception()' src/modules/theme/server/actions.ts &amp;&amp; bun build</automated>
  </verify>
  <acceptance_criteria>
    - File presence: `src/modules/theme/server/actions.ts` exists and starts with `"use server";`
    - Source assertion: file declares `const logger = new Logger("theme/actions");`
    - Source assertion: file contains `export const setTheme = safe(async (body: SetThemeBody) => {` opening
    - Source assertion: file calls `await validate(SetThemeBody, body)` and throws on error
    - Source assertion: cookie write uses `cookieStore.set(THEME_STORAGE, data.theme, { maxAge: THEME_STORAGE_MAX_AGE, httpOnly: false, secure: NODE_ENV === "production", sameSite: "lax", path: "/" })` (whitespace flexible; all five attrs present)
    - Source assertion: Mongo update uses dot-notation `{ "preferences.theme": data.theme }` (NOT `{ theme: data.theme }`, NOT `{ preferences: { theme: data.theme } }`)
    - Source assertion: `await connect();` precedes the `findOneAndUpdate` call (Phase 2 invariant CR-02)
    - Source assertion: `authorization()` is called BEFORE the conditional DB sync (auth check, not eager auth gate at top of action)
    - Source assertion: `revalidatePath("/", "layout")` is called after DB sync (or after cookie write, before return)
    - Source assertion: action returns `{ theme: data.theme }` on success
    - Source assertion: catch block re-throws known `Exception` and wraps unknown errors in `new Exception()` with log
    - Behavior: `bun build` completes successfully
    - Behavior: `bun lint` passes (eslint-plugin-boundaries does not flag this — `theme/` imports `database/`, `session/`, `services/`, `constants/` which are all allowed for `infra → infra/services/constants`)
  </acceptance_criteria>
  <done>
    `setTheme` server action implements the full chain: validate → cookie write → conditional auth-gated DB sync via dot-notation → revalidatePath → return; logger tag `"theme/actions"`; catch shape matches AGENTS.md canonical template.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| client request → setTheme action | Untrusted body crosses here; `validate(SetThemeBody, body)` is the gate. |
| setTheme action → DB | `db.Users.findOneAndUpdate` write only runs when `authorization()` returns a non-null auth (Phase 4: dormant; Phase 8 activates). Dot-notation prevents clobbering sibling `preferences.locale`. |
| getRequestTheme → cookie store | Cookie is client-readable + writable (`httpOnly: false`); enum whitelist (`THEME_MODES`) is the validation gate. |
| getTheme → consumer (Plan 07 layout) | Always returns a `ThemeMode` (never throws), so the layout can rely on the value to render `<html data-theme={...}>`. |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-04-01 | Tampering | Cookie read in `getRequestTheme` | mitigate | Cookie value normalized to lowercase and validated against `THEME_MODES` whitelist before being returned; unsupported values logged at warn level and converted to `null`, falling back to `DEFAULT_THEME`. |
| T-04-03 | Spoofing (CSRF on setTheme) | `setTheme` server action | mitigate | Next.js 16 default CSRF protection for server actions (Next-Action header + same-origin enforcement). No additional mitigation needed in Phase 4. |
| T-04-04 | Tampering (`<html>` attribute injection via cookie) | `getRequestTheme` enum check | mitigate | Two-layer defense: (1) `getRequestTheme` validates against `THEME_MODES`; (2) inline `<ThemeScript />` in Plan 05 runs strict `if (p==="light"||p==="dark")` check before applying to DOM. |
| T-04-05 | DoS (resource exhaustion via setTheme spam) | `revalidatePath("/", "layout")` | accept | Phase 4 ships without rate-limiting (deferred to Phase 8 AUTH-08). High-volume `setTheme` calls would invalidate root layout cache; acceptable risk for v1 because Phase 4 has no authenticated traffic yet. |

V5 (Input Validation), V7 (Error Handling), V13 (API), V14 (Configuration) ASVS L1 controls are satisfied by `SetThemeBody` zod whitelist, `safe()` wrapper, server-action CSRF defaults, and the cookie attrs.
</threat_model>

<verification>
- `bun lint` passes (no boundary violations; `infra → infra/services/constants/types` allowed).
- `bun build` succeeds.
- Manual: `setTheme({ theme: "invalid" })` rejected by validator with i18n key `errors.theme_invalid` carried in `details.fields.theme` via `validate()`.
- Manual: `setTheme({ theme: "dark" })` writes cookie `${APP_NAME}:theme=dark` with attrs `Max-Age=31536000; SameSite=Lax; Path=/`; in dev (HTTP localhost) `Secure` attr is absent; in production `Secure` is present.
- Manual: DB sync branch is dormant in Phase 4 because `authorization()` mock returns `[null, null]`; verify the `if (!authError && auth)` guard prevents the `findOneAndUpdate` from running.
- Manual: `getTheme()` invoked from a server component returns one of `"light"`, `"dark"`, `"system"`; never throws; always returns a `ThemeMode`.
</verification>

<success_criteria>
- THEME-02 partially satisfied: `server/queries.ts` and `server/actions.ts` populated per `src/modules/AGENTS.md` canonical server pattern.
- `getTheme()` always returns a `ThemeMode` (the `"system"` branch is preserved per D-29 for Plan 07's conditional `<html data-theme={...}>`).
- `setTheme` writes the cookie with the exact attrs mirroring Phase 3 + conditionally syncs `user.preferences.theme` via Mongo dot-notation.
- All standards honored: `safe()` wrapper, `validate()` with i18n-key messages, `Logger("theme/...")` per file, `connect()` before `db` access, `Exception.isException` re-throw + generic wrap, no `process.env` outside `@/constants/environments`.
</success_criteria>

<output>
After completion, create `.planning/phases/04-theming-css-vars-tailwind-4/04-04-SUMMARY.md`
</output>
