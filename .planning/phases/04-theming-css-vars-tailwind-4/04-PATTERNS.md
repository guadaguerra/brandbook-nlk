# Phase 4: Theming (CSS vars + Tailwind 4) - Pattern Map

**Mapped:** 2026-05-29
**Files analyzed:** 23 (11 created + 11 modified + 1 read-only verification)
**Analogs found:** 19 / 23 (4 with no analog — new code documented in research)

## File Classification

### Files CREATED (11)

| New File | Role | Data Flow | Closest Analog | Match Quality |
|----------|------|-----------|----------------|---------------|
| `src/modules/theme/index.ts` | barrel | re-export | `src/modules/intl/index.ts` | exact |
| `src/modules/theme/server/queries.ts` | server query | request-response (cookie read + fallback chain) | `src/modules/intl/server/queries.ts` | exact |
| `src/modules/theme/server/actions.ts` | server action | request-response (validate + cookie write + DB sync) | `src/modules/intl/server/actions.ts` | exact |
| `src/modules/theme/server/validator.ts` | validator (zod) | input validation | `src/modules/intl/server/validator.ts` | exact |
| `src/modules/theme/constants/themes.ts` | constants | static (`as const` tuple + literal union) | `src/modules/intl/constants/locales.ts` | exact |
| `src/modules/theme/types/theme.ts` | type re-export | static | `src/modules/intl/types/locale.ts` | exact |
| `src/modules/theme/components/theme-toggle.tsx` | client component | event-driven (onChange → server action) | `src/modules/intl/components/locale-switcher.tsx` | exact |
| `src/modules/theme/client/provider.tsx` | client provider | event-driven (state + matchMedia + DOM sync) | `src/modules/session/components/session-provider.tsx` | role-match (uses `useState` lazy init shape; replaces zustand with plain React state per RESEARCH Pattern 3) |
| `src/modules/theme/hooks/use-theme.ts` | client hook | request-response (Context read) | `src/modules/session/hooks/use-auth.ts` | exact (shape: `use(Context)` + non-null guard + throw) |
| `src/modules/theme/client/theme-script.tsx` | server component (emits inline `<script>`) | streaming (DOM markup → browser parser) | **NO ANALOG** | new pattern — research Pattern 2 has the verbatim string |
| `src/modules/theme/interfaces/index.ts` | placeholder | n/a | **NO ANALOG** | per-module convention placeholder; empty file |

### Files MODIFIED (11)

| Modified File | Role | Data Flow | Closest Analog (for the new patch) | Match Quality |
|---------------|------|-----------|------------------------------------|---------------|
| `src/app/globals.css` | CSS theme tokens | static (CSS cascade) | **NO ANALOG** | full REWRITE — research Pattern 1 has structure |
| `src/app/layout.tsx` | layout integration | request-response (server component) | self (current shape) + RESEARCH Pattern 2/3 examples | self-modify |
| `src/constants/index.ts` | derived constants | static | `LOCALE_COOKIE` / `LOCALE_COOKIE_MAX_AGE` (lines 6-7, same file) | exact |
| `src/constants/environments.ts` | env constants | static | self (delete one line) | self-modify |
| `src/modules/database/users/types.ts` | DB type | static | self (refactor `locale` flat → `preferences` subdoc) | self-modify |
| `src/modules/database/users/model.ts` | mongoose schema | static (DB schema) | self (current `locale` enum field) + RESEARCH Pattern 6 | self-modify |
| `src/modules/database/users/populates/with-user.ts` | mongoose populate | static | self (NO change needed per RESEARCH Open Question 2) | read-only verify |
| `src/modules/intl/server/actions.ts` | server action | CRUD (dot-notation update) | self (line 43 — single-line change) | self-modify |
| `src/modules/intl/server/queries.ts` | server query | request-response | self (lines 12-17 — TODO comment update) | self-modify |
| `src/modules/intl/locales/en.json` | i18n catalog | static | self (add keys per Phase 3 shape; sibling of `errors.locale_invalid` + `settings.language`) | exact |
| `src/modules/intl/locales/es.json` | i18n catalog | static | self (mirror en.json structure) | exact |
| `scripts/check-foundations.ts` | smoke test | imperative assertions | self (existing Phase 3 assertions at lines 184-186, 188-192) | exact |

### Files NOT TOUCHED (1 — explicit verification)

| File | Reason |
|------|--------|
| `eslint.config.mjs` | `{ type: "infra", pattern: "src/modules/theme/**" }` already present at line 22 — verified |

---

## Pattern Assignments

### `src/modules/theme/server/queries.ts` (server query, request-response)

**Analog:** `src/modules/intl/server/queries.ts` (62 lines, exact mirror)

**Imports pattern** (intl/server/queries.ts:1-9):

```ts
"use server";
import { cookies, headers } from "next/headers";
import { LOCALE_COOKIE } from "@/constants";
import { Logger } from "@/services/logger";
import { safe } from "@/services/safe";
import { DEFAULT_LOCALE, SUPPORTED_LOCALES, type SupportedLocale } from "../constants/locales";
import { matchAcceptLanguage } from "../helpers/accept-language";

const logger = new Logger("intl/queries");
```

**Theme adaptation:** drop `headers` + `matchAcceptLanguage` (no Accept-Language fallback for theme — D-28 chain is `getUserTheme → getRequestTheme → DEFAULT_THEME`). Import from `@/constants` becomes `THEME_STORAGE`. Logger tag `"theme/queries"`.

**Core pattern — getUserTheme** (intl/server/queries.ts:11-18):

```ts
/**
 * Lee `user.locale` desde la session si existe. Phase 3 mock siempre devuelve null;
 * Phase 8 (auth real) lo populará leyendo la cookie de sesión + hydratando User desde db.
 */
export const getUserLocale = safe(async (): Promise<SupportedLocale | null> => {
    // TODO Phase 8: const [err, auth] = await authorization(); if (auth?.user.locale) return auth.user.locale;
    return null;
});
```

**Theme adaptation:** TODO comment becomes `auth?.user.preferences?.theme` (note: also updates Phase 3 `getUserLocale` TODO at the same time per D-51 to `auth?.user.preferences?.locale`).

**Core pattern — getRequestTheme** (intl/server/queries.ts:20-43):

```ts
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
    // ...Accept-Language fallback (drop for theme)...
});
```

**Theme adaptation:** `LOCALE_COOKIE` → `THEME_STORAGE`. `SUPPORTED_LOCALES` → `THEME_MODES`. On unsupported value: log warn + return `null` (NO Accept-Language fallback; D-27).

**Orchestrator — getTheme** (intl/server/queries.ts:45-61):

```ts
/**
 * Orquesta la resolución del locale per request (CONTEXT D-03):
 *   getUserLocale() → cookie → Accept-Language → DEFAULT_LOCALE.
 * NO está wrapped en safe() (RESEARCH A7): no tiene try/catch surface —
 * los helpers wrapped ya manejan errores.
 */
export async function getLocale(): Promise<SupportedLocale> {
    const [userErr, userLocale] = await getUserLocale();
    if (!userErr && userLocale) return userLocale;

    const [reqErr, reqLocale] = await getRequestLocale();
    if (!reqErr && reqLocale) return reqLocale;

    return DEFAULT_LOCALE;
}
```

**Theme adaptation:** identical shape — `getTheme(): Promise<ThemeMode>` returning `DEFAULT_THEME` (`"system"`) as final fallback. Crucial: this is the ONLY non-`safe()` export in the file (D-28).

---

### `src/modules/theme/server/actions.ts` (server action, request-response + CRUD)

**Analog:** `src/modules/intl/server/actions.ts` (55 lines, exact mirror — line-by-line)

**Imports pattern** (intl/server/actions.ts:1-14):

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
```

**Theme adaptation:** `LOCALE_COOKIE` → `THEME_STORAGE`, `LOCALE_COOKIE_MAX_AGE` → `THEME_STORAGE_MAX_AGE`, `SetLocaleBody` → `SetThemeBody`. Logger tag `"theme/actions"`.

**Core pattern — full action body** (intl/server/actions.ts:18-54):

```ts
export const setLocale = safe(async (body: SetLocaleBody) => {
    try {
        const [error, data] = await validate(SetLocaleBody, body);
        if (error) throw error;

        const cookieStore = await cookies();
        cookieStore.set(LOCALE_COOKIE, data.locale, {
            maxAge: LOCALE_COOKIE_MAX_AGE,
            httpOnly: false,
            // WR-04 fix: Next 16 NO setea Secure auto basado en NODE_ENV.
            secure: NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
        });

        // Opportunistic sync: si hay session activa, persiste user.locale en DB.
        const [authError, auth] = await authorization();
        if (!authError && auth) {
            // CR-02 fix: connect() antes de tocar `db` — invariant Phase 2 "connect-before-DB".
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

**Theme adaptation (critical deltas):**
1. `data.locale` → `data.theme`; `{ locale: data.locale }` → **`{ "preferences.theme": data.theme }`** (dot-notation per D-31.3, MUST mirror the Phase 3 refactor in line 43 which also becomes `{ "preferences.locale": data.locale }`).
2. Return shape: `{ theme: data.theme }`.
3. Logger message: `"unexpected error in set theme"`.

---

### `src/modules/theme/server/validator.ts` (validator, input validation)

**Analog:** `src/modules/intl/server/validator.ts` (8 lines, full file)

**Complete analog body**:

```ts
import { z } from "zod";
import { SUPPORTED_LOCALES } from "../constants/locales";

export const SetLocaleBody = z.object({
    locale: z.enum(SUPPORTED_LOCALES, { message: "errors.locale_invalid" }),
});
export type SetLocaleBody = z.input<typeof SetLocaleBody>;
```

**Theme adaptation (verbatim copy with renames):**

- `SUPPORTED_LOCALES` → `THEME_MODES`
- `SetLocaleBody` → `SetThemeBody` (schema + type same name — Phase 3 D convention)
- `locale` field → `theme` field
- `"errors.locale_invalid"` → `"errors.theme_invalid"` (i18n key — added to en/es catalogs per D-53)

---

### `src/modules/theme/constants/themes.ts` (constants)

**Analog:** `src/modules/intl/constants/locales.ts` (19 lines, full file)

**Complete analog body**:

```ts
/**
 * Source of truth de los locales soportados v1.
 * `as const` permite reuso como tuple readonly Y como enum runtime
 * para el schema de Mongoose (`enum: SUPPORTED_LOCALES` en users/model.ts).
 */
export const SUPPORTED_LOCALES = ["en", "es"] as const;

/**
 * Literal union derivada de SUPPORTED_LOCALES. Hoy: `"en" | "es"`.
 */
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

/**
 * Locale usado cuando el cookie está vacío.
 */
export const DEFAULT_LOCALE: SupportedLocale = "en";
```

**Theme adaptation:**

```ts
export const THEME_MODES = ["light", "dark", "system"] as const;
export type ThemeMode = (typeof THEME_MODES)[number];
export const DEFAULT_THEME: ThemeMode = "system";
```

JSDoc en español mirrors the analog (per D-24 / project comments convention).

---

### `src/modules/theme/types/theme.ts` (type re-export)

**Analog:** `src/modules/intl/types/locale.ts` (1 line, full file)

**Complete analog body:**

```ts
export type { SupportedLocale } from "../constants/locales";
```

**Theme adaptation:**

```ts
export type { ThemeMode } from "../constants/themes";
```

---

### `src/modules/theme/components/theme-toggle.tsx` (client component, event-driven)

**Analog:** `src/modules/intl/components/locale-switcher.tsx` (41 lines, exact mirror)

**Complete analog body (lines 1-40):**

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

**Theme adaptation (critical deltas from D-43..D-46):**
1. **Replace `useLocale()` with `useTheme()`** (from `../hooks/use-theme`). Pulls `{ theme, setTheme }` — note: `useTheme()` returns `setTheme` directly (already wraps the server action with optimistic update + rollback per Pattern 3 in research). Do NOT call `setTheme` action directly like locale-switcher does.
2. **Add `useTranslations("settings.theme")`** for option labels (D-44): `t("light")`, `t("dark")`, `t("system")`, `aria-label={t("title")}`.
3. Loop over `THEME_MODES` instead of `SUPPORTED_LOCALES`. Render `{t(mode)}` as option text.
4. `useTransition()` shape preserved for `disabled={isPending}` UX during async (D-43).

---

### `src/modules/theme/client/provider.tsx` (client provider)

**Analog:** `src/modules/session/components/session-provider.tsx` (lines 1-20, partial — `useState` lazy init pattern only)

**Imports + useState lazy init pattern** (session-provider.tsx:1-17):

```tsx
"use client";
import { useState } from "react";
import { createSessionStore, SessionStoreContext } from "../store/session";
import { User } from "../types/user";

export type SessionProviderProps = {
    user: User | null;
    token: string | null;
    children: React.ReactNode;
};

export const SessionProvider = ({ user, token, children }: SessionProviderProps) => {
    // Lazy init con `useState`: el store se crea UNA sola vez por provider, sin
    // leer `.current` durante render (regla `react-hooks/refs`).
    const [session] = useState(() => createSessionStore({ user, token }));

    return <SessionStoreContext.Provider value={session}>{children}</SessionStoreContext.Provider>;
};
```

**Theme adaptation (departs from analog — RESEARCH Pattern 3 is the actual blueprint):**

The theme provider does NOT use zustand (per RESEARCH § Standard Stack: "NOT used by theme module — provider uses plain React state"). Mirror only the:
- `"use client"` directive
- props shape: `{ theme: ThemeMode; children: ReactNode }`
- Comment style for why `useState` (lazy init / react-hooks/refs)

Replace zustand `createXStore` with plain `useState<ThemeMode>(initial)` + `useState<ResolvedTheme>(lazy matchMedia init)` + two `useEffect`s (matchMedia listener + DOM sync) + `useCallback` for `setTheme`. RESEARCH § Pattern 3 has the full ~60-line skeleton verbatim.

**Critical research excerpts (RESEARCH lines 315-355):**

```tsx
export function ThemeProvider({ theme: initial, children }: ThemeProviderProps) {
    const [theme, setThemeState] = useState<ThemeMode>(initial);
    const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(() =>
        typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
    );
    const resolvedTheme: ResolvedTheme = theme === "system" ? systemTheme : theme;

    useEffect(() => {
        const mq = window.matchMedia("(prefers-color-scheme: dark)");
        const handler = (e: MediaQueryListEvent) => setSystemTheme(e.matches ? "dark" : "light");
        mq.addEventListener("change", handler);
        return () => mq.removeEventListener("change", handler);
    }, []);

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

**Context shape:**

```ts
export const ThemeContext = createContext<ThemeContextValue | null>(null);
```

Mirrors `SessionStoreContext = createContext<SessionStore | null>(null)` (session.ts:54).

---

### `src/modules/theme/hooks/use-theme.ts` (client hook)

**Analog:** `src/modules/session/hooks/use-auth.ts` (21 lines) + `src/modules/session/hooks/use-user.ts` (21 lines) — same shape

**Complete analog body (use-auth.ts:1-21):**

```ts
"use client";
import { use } from "react";
import { useStore } from "zustand";
import { SessionStoreContext } from "../store/session";

export const useAuth = () => {
    const session = use(SessionStoreContext);
    if (!session) throw new Error("useAuth must be used within a SessionProvider");

    const isAuth = useStore(session, (state) => state.user !== null && state.token !== null);
    const signIn = useStore(session, (state) => state.signIn);
    const signUp = useStore(session, (state) => state.signUp);
    const signOut = useStore(session, (state) => state.signOut);

    return {
        isAuth,
        signIn,
        signUp,
        signOut,
    };
};
```

**Theme adaptation (no zustand — context value is plain object per RESEARCH § Pattern 3):**

```ts
"use client";
import { use } from "react";
import { ThemeContext } from "../client/provider";

export function useTheme() {
    const ctx = use(ThemeContext);
    if (!ctx) throw new Error("useTheme must be used within a ThemeProvider");
    return ctx;
}
```

**Critical pattern preserved:** `use(Context)` + non-null guard + throw with message `<HookName> must be used within a <ProviderName>` (verbatim format from session/hooks per Phase 1 D-RES A4 and AGENTS.md § hooks). Return entire context — no zustand selectors because ctx is a plain object, not a zustand store.

---

### `src/modules/theme/client/theme-script.tsx` (server component emitting inline `<script>`)

**Analog:** **NO ANALOG** — novel pattern in this codebase.

**Source for excerpts:** RESEARCH § Architecture Patterns 2 (lines 244-264) — pre-built verbatim:

```tsx
import { THEME_STORAGE } from "@/constants";

export function ThemeScript() {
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

**Critical invariants from research:**
- File lives in `client/` but is a SERVER component (no `"use client"` directive) — D-14.
- Renders inline `<script dangerouslySetInnerHTML>` so HTML parser executes synchronously before first paint.
- Cookie name interpolated server-side from `THEME_STORAGE` (NO `process.env` read here — uses constants barrel).
- `try { ... } catch(_) { }` silent failure on hostile envs (cookies disabled, no matchMedia).
- Sets BOTH `data-theme` attribute AND `color-scheme` style (D-16).

---

### `src/modules/theme/interfaces/index.ts` (placeholder)

**Analog:** **NO ANALOG** — per-module convention placeholder (per `src/modules/AGENTS.md` § "Estructura estándar"). Phase 4 ships as empty file with `export {};` to satisfy module resolution.

---

### `src/modules/theme/index.ts` (barrel)

**Analog:** `src/modules/intl/index.ts` (12 lines, full file)

**Complete analog body:**

```ts
// Public surface — populated incrementalmente por plans 03-02..03-12.
// Mantiene el import path `@/modules/intl` válido desde día uno.
export { SUPPORTED_LOCALES, DEFAULT_LOCALE } from "./constants/locales";
export type { SupportedLocale } from "./types/locale";
export * from "./helpers";
export { getLocale, getUserLocale, getRequestLocale } from "./server/queries";
export { setLocale } from "./server/actions";
export type { SetLocaleBody } from "./server/validator";
export { LocaleSwitcher } from "./components/locale-switcher";
export * from "./hooks";
```

**Theme adaptation (per D-21):**

```ts
export { THEME_MODES, DEFAULT_THEME } from "./constants/themes";
export type { ThemeMode } from "./types/theme";
export { getTheme, getUserTheme, getRequestTheme } from "./server/queries";
export { setTheme } from "./server/actions";
export type { SetThemeBody } from "./server/validator";
export { ThemeProvider } from "./client/provider";
export { ThemeScript } from "./client/theme-script";
export { ThemeToggle } from "./components/theme-toggle";
export { useTheme } from "./hooks/use-theme";
```

Note: no `helpers` re-export (no formatters), no `hooks/index.ts` barrel (single hook — direct export).

---

### `src/constants/index.ts` (ADD `THEME_STORAGE` + `THEME_STORAGE_MAX_AGE`)

**Analog:** self — `LOCALE_COOKIE` / `LOCALE_COOKIE_MAX_AGE` lines 6-7 of the same file.

**Current full body** (`src/constants/index.ts`):

```ts
import { APP_NAME } from "./environments";

export const SESSION_STORAGE = `${APP_NAME}:auth:token`;
export const SESSION_EXPIRES_IN = 1000 * 60 * 60 * 24 * 7; // 7 días en milisegundos

export const LOCALE_COOKIE = `${APP_NAME}:locale`;
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 año en segundos
```

**Pattern to copy (lines 6-7):**

```ts
export const LOCALE_COOKIE = `${APP_NAME}:locale`;
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 año en segundos
```

**Additions (per D-10 + RESEARCH § Code Examples):**

```ts
export const THEME_STORAGE = `${APP_NAME}:theme`;
export const THEME_STORAGE_MAX_AGE = 60 * 60 * 24 * 365; // 1 año en segundos
```

---

### `src/constants/environments.ts` (REMOVE line 11)

**Analog:** self — delete-only.

**Current line 11:**

```ts
export const THEME_STORAGE = process.env.THEME_STORAGE; // Phase 4 (THEME-05)
```

**Action:** Remove this line entirely. `THEME_STORAGE` now derives from `APP_NAME` in `src/constants/index.ts` (mirror of how `LOCALE_COOKIE` has no env stub). Per RESEARCH Open Question 4 — the cleanest approach.

---

### `src/modules/database/users/types.ts` (REFACTOR `locale` → `preferences` subdoc)

**Analog:** self — current file.

**Current pattern (lines 1-17):**

```ts
import type { SupportedLocale } from "@/modules/intl/constants/locales";
import type { DBCommonEnable, DBCommonID, DBCommonMetadata } from "../types/common";

export type DBUser = DBCommonID &
    DBCommonMetadata &
    DBCommonEnable & {
        name: string;
        email: string;
        password: string;
        avatar: string | null;
        /** Preferencia de locale del usuario. `null`/`undefined` = no configurado. */
        locale?: SupportedLocale;
    };
```

**Refactor (D-47):**

```ts
import type { SupportedLocale } from "@/modules/intl/constants/locales";
import type { ThemeMode } from "@/modules/theme/constants/themes";
import type { DBCommonEnable, DBCommonID, DBCommonMetadata } from "../types/common";

export type DBUserPreferences = {
    locale?: SupportedLocale;
    theme?: ThemeMode;
};

export type DBUser = DBCommonID &
    DBCommonMetadata &
    DBCommonEnable & {
        name: string;
        email: string;
        password: string;
        avatar: string | null;
        /** Preferencias del usuario (subdoc Mongo-idiomatic). */
        preferences?: DBUserPreferences;
    };
```

**Variants** (D-49 + RESEARCH Open Question 2):
- `BasicUser = Pick<User, "uid" | "id" | "name" | "avatar">` — unchanged (`preferences` NOT included by design).
- `FullUser = User` — unchanged in shape but now transitively includes `preferences` via `Omit<DBUser, "password">`.

---

### `src/modules/database/users/model.ts` (REFACTOR schema field)

**Analog:** self — current `locale` enum field at line 41.

**Current `locale` schema field (line 41):**

```ts
locale: { type: String, enum: SUPPORTED_LOCALES, default: null },
```

**Imports to ADD:**

```ts
import { THEME_MODES } from "@/modules/theme/constants/themes";
```

Already imports `SUPPORTED_LOCALES` (line 7) — pattern is identical.

**Refactor (D-48 + RESEARCH § Pattern 6):**

Replace line 41 with:

```ts
preferences: {
    type: {
        locale: { type: String, enum: SUPPORTED_LOCALES, default: null },
        theme: { type: String, enum: THEME_MODES, default: null },
    },
    default: () => ({}),
    _id: false,
},
```

**Why each invariant matters (research-verified):**
- `_id: false` — prevents auto-`ObjectId` on subdoc; keeps wire payload clean.
- `default: () => ({})` — guarantees `user.preferences` exists as `{}` for new users (arrow function form avoids shared mutable reference).
- The outer `Schema<DBUser>` typing pattern (D-15, comments in current model.ts lines 14-29) is **preserved as-is** — no shift to `InferSchemaType`.

---

### `src/modules/database/users/populates/with-user.ts` (READ-ONLY VERIFY)

**Analog:** self — current `VARIANT_SELECTS` at lines 27-30.

**Current pattern (verified):**

```ts
const VARIANT_SELECTS: Record<UserVariant, Record<string, 0 | 1>> = {
    basic: { uid: 1, id: 1, name: 1, avatar: 1 },
    full: { password: 0 },
};
```

**Action:** No change needed. Per RESEARCH Open Question 2:
- `basic` is a POSITIVE projection — `preferences` automatically excluded (only uid/id/name/avatar pass).
- `full` is a NEGATIVE projection — anything not excluded flows through, so `preferences` is included automatically.

Document this in plan as "read-only verification step" so no edit is attempted.

---

### `src/modules/intl/server/actions.ts` (REFACTOR line 43)

**Analog:** self — current `findOneAndUpdate` at line 43.

**Current (line 43):**

```ts
await db.Users.findOneAndUpdate({ uid: auth.userId }, { locale: data.locale });
```

**Refactor (D-50):**

```ts
await db.Users.findOneAndUpdate({ uid: auth.userId }, { "preferences.locale": data.locale });
```

**Single-line change. The entire surrounding `setLocale` action (the surrounding `connect()` + `authorization()` + `revalidatePath` scaffolding from intl/server/actions.ts lines 37-46) stays identical.**

---

### `src/modules/intl/server/queries.ts` (REFACTOR TODO comment line 16)

**Analog:** self — current TODO at line 16.

**Current (lines 11-18):**

```ts
/**
 * Lee `user.locale` desde la session si existe. Phase 3 mock siempre devuelve null;
 * Phase 8 (auth real) lo populará leyendo la cookie de sesión + hydratando User desde db.
 */
export const getUserLocale = safe(async (): Promise<SupportedLocale | null> => {
    // TODO Phase 8: const [err, auth] = await authorization(); if (auth?.user.locale) return auth.user.locale;
    return null;
});
```

**Refactor (D-51):**

Update line 16 TODO comment path: `auth?.user.locale` → `auth?.user.preferences?.locale`.

Also update line 12 JSDoc: `user.locale` → `user.preferences.locale`.

---

### `src/modules/intl/locales/en.json` + `es.json` (i18n catalog additions)

**Analog:** self — current `errors.locale_invalid` (en line 35) + `settings.language` (en lines 43-44).

**Current en.json (relevant snippets):**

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

**Current es.json (relevant snippets):**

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

**Additions (D-53 + D-54):**

en.json — add inside `errors`: `"theme_invalid": "Invalid theme"`. Add inside `settings`:

```json
"theme": {
    "title": "Theme",
    "light": "Light",
    "dark": "Dark",
    "system": "System"
}
```

es.json — add inside `errors`: `"theme_invalid": "Tema inválido"`. Add inside `settings`:

```json
"theme": {
    "title": "Tema",
    "light": "Claro",
    "dark": "Oscuro",
    "system": "Sistema"
}
```

**Critical invariant** (verified by `check-foundations.ts` lines 222-229): both files MUST have IDENTICAL key shape (deep equality). Add keys in BOTH files in the same commit.

---

### `src/app/layout.tsx` (MODIFY — add data-theme + ThemeScript + ThemeProvider)

**Analog:** self — current shape.

**Current (full file, 31 lines):**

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

**Modifications (D-13 + D-42 + RESEARCH § Pattern 2 layout placement):**

1. Add imports: `getTheme`, `ThemeProvider`, `ThemeScript` from `@/modules/theme`.
2. Add `const theme = await getTheme();` next to the existing `await getLocale()`.
3. Set `<html lang={locale} data-theme={theme !== "system" ? theme : undefined}>` (D-29 — conditional attribute via `undefined`).
4. Add `<head><ThemeScript /></head>` BEFORE `<body>` (D-14 — script must appear first in `<head>`).
5. Wrap `<Session>` with `<ThemeProvider theme={theme}>` inside `<NextIntlClientProvider>` (D-42 mount order: intl → theme → session → children).

Final shape (per D-42):

```tsx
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
```

---

### `src/app/globals.css` (REWRITE)

**Analog:** **NO ANALOG** in repo. The current file is the *anti-target* (legacy `:root` + `@media (prefers-color-scheme: dark)` pattern that D-17 explicitly rejects).

**Current full body (anti-pattern — to be replaced):**

```css
@import "tailwindcss";

:root {
  --background: #ffffff;
  --foreground: #171717;
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --font-sans: var(--font-geist-sans);
  --font-mono: var(--font-geist-mono);
}

@media (prefers-color-scheme: dark) {
  :root {
    --background: #0a0a0a;
    --foreground: #ededed;
  }
}

body {
  background: var(--background);
  color: var(--foreground);
  font-family: Arial, Helvetica, sans-serif;
}
```

**Replacement structure (D-09 + RESEARCH § Pattern 1 lines 170-229 — full verbatim block already research-vetted).**

Key invariants for the rewrite:
1. `@import "tailwindcss";` — preserved (first line).
2. `@theme inline { ... }` block — brand scale `*-50..950` for `primary/secondary/accent` (33 vars) + flat feedback (`success/warning/danger/info` + `*-foreground`) + flat surface (`background/foreground/muted/border/ring/card/popover` + `*-foreground`).
3. `:root, :root[data-theme="light"] { ... }` — light alias values (e.g. `--color-primary: var(--color-primary-600)`).
4. `:root[data-theme="dark"] { ... }` — dark alias overrides (e.g. `--color-primary: var(--color-primary-400)`).
5. Color format **`oklch(L C H)`** exclusively (D-04, matches Tailwind 4 default palette).
6. Naming: **`danger`** NOT `destructive` (D-08).
7. **NO `@media (prefers-color-scheme: dark)` cascade** — system resolution is the inline script's job (D-17).
8. Placeholder oklch values OK in v1 (D-05) — consumer projects fill in real palette.

Use RESEARCH lines 170-229 as the literal text-skeleton template — it's already an extracted pattern.

---

### `scripts/check-foundations.ts` (EXTEND)

**Analog:** self — Phase 3 assertions at lines 184-186 (LOCALE_COOKIE shape) and 188-192 (SUPPORTED_LOCALES + DEFAULT_LOCALE).

**Imports pattern to mirror (lines 20-23):**

```ts
import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE } from "@/constants";
import { DBCollection } from "@/modules/database";
import { SUPPORTED_LOCALES, DEFAULT_LOCALE } from "@/modules/intl/constants/locales";
```

**Assertion pattern to mirror (lines 184-192):**

```ts
// 14. Phase 3 — LOCALE_COOKIE constant exists in derived constants.
assert(typeof LOCALE_COOKIE === "string" && LOCALE_COOKIE.endsWith(":locale"), "Phase 3 (D-10) — LOCALE_COOKIE derivado de APP_NAME y termina en :locale");
assert(typeof LOCALE_COOKIE_MAX_AGE === "number" && LOCALE_COOKIE_MAX_AGE === 60 * 60 * 24 * 365, "Phase 3 (D-10) — LOCALE_COOKIE_MAX_AGE === 1 año en seconds");

// 15. Phase 3 — SUPPORTED_LOCALES + DEFAULT_LOCALE exposed by intl module.
assert(
    Array.isArray(SUPPORTED_LOCALES) && (SUPPORTED_LOCALES as readonly string[]).includes("en") && (SUPPORTED_LOCALES as readonly string[]).includes("es"),
    "Phase 3 (D-09) — SUPPORTED_LOCALES contiene en + es",
);
assert(DEFAULT_LOCALE === "en", "Phase 3 (D-09) — DEFAULT_LOCALE === 'en'");
```

**Catalog parity assertion to mirror (lines 222-232):**

```ts
const en = (await import("../src/modules/intl/locales/en.json")).default as Record<string, unknown>;
const es = (await import("../src/modules/intl/locales/es.json")).default as Record<string, unknown>;
function flattenKeys(obj: Record<string, unknown>, prefix = ""): string[] { ... }
const enKeys = flattenKeys(en).sort();
const esKeys = flattenKeys(es).sort();
assert(JSON.stringify(enKeys) === JSON.stringify(esKeys), "...");
assert(enKeys.includes("errors.locale_invalid"), "...");
```

**Phase 4 additions (per CONTEXT § Smoke check + RESEARCH § Validation Architecture):**

```ts
import { THEME_STORAGE, THEME_STORAGE_MAX_AGE } from "@/constants";
import { THEME_MODES, DEFAULT_THEME } from "@/modules/theme/constants/themes";

// Phase 4 — THEME_STORAGE constant derived from APP_NAME
assert(typeof THEME_STORAGE === "string" && THEME_STORAGE.endsWith(":theme"), "Phase 4 (D-10) — THEME_STORAGE derivado de APP_NAME y termina en :theme");
assert(typeof THEME_STORAGE_MAX_AGE === "number" && THEME_STORAGE_MAX_AGE === 60 * 60 * 24 * 365, "Phase 4 (D-10) — THEME_STORAGE_MAX_AGE === 1 año en seconds");

// Phase 4 — THEME_MODES + DEFAULT_THEME
assert(Array.isArray(THEME_MODES) && THEME_MODES.length === 3, "Phase 4 (D-20) — THEME_MODES tiene 3 modos");
assert((THEME_MODES as readonly string[]).includes("light") && (THEME_MODES as readonly string[]).includes("dark") && (THEME_MODES as readonly string[]).includes("system"), "Phase 4 (D-20) — THEME_MODES contiene light, dark, system");
assert(DEFAULT_THEME === "system", "Phase 4 (D-20) — DEFAULT_THEME === 'system'");

// Phase 4 — catalog deltas
assert(enKeys.includes("errors.theme_invalid"), "Phase 4 (D-53) — errors.theme_invalid está en catalog");
assert(enKeys.includes("settings.theme.title"), "Phase 4 (D-54) — settings.theme.title está en catalog");
assert(enKeys.includes("settings.theme.light"), "Phase 4 (D-54) — settings.theme.light está en catalog");
assert(enKeys.includes("settings.theme.dark"), "Phase 4 (D-54) — settings.theme.dark está en catalog");
assert(enKeys.includes("settings.theme.system"), "Phase 4 (D-54) — settings.theme.system está en catalog");
```

---

## Shared Patterns

### Server action shell (`safe + try/catch + Exception + Logger`)

**Source:** `src/modules/intl/server/actions.ts:14-54` + `src/modules/AGENTS.md` § server/ canonical template.

**Apply to:** `src/modules/theme/server/actions.ts`.

**Excerpt (canonical scaffold):**

```ts
const logger = new Logger("MODULE/actions");

export const someAction = safe(async (body: SomeBody) => {
    try {
        const [error, data] = await validate(SomeBody, body);
        if (error) throw error;

        // business logic

        return data;
    } catch (error) {
        if (Exception.isException(error)) throw error;
        logger.error("unexpected error in ACTION_NAME", error);
        throw new Exception();
    }
});
```

**Theme application:** Direct copy with renames. NO `authorization()` gate at top of `setTheme` because:
- Cookie-write must happen even for unauthenticated users.
- DB sync is opportunistic (post-validate, conditional on `auth` being non-null).

This matches the Phase 3 `setLocale` precedent exactly — `setLocale` also skips the eager auth gate.

### Cookie attrs (consistent across all `:` cookies in template)

**Source:** `src/modules/intl/server/actions.ts:24-32`.

**Apply to:** `setTheme` cookie write.

**Excerpt:**

```ts
cookieStore.set(LOCALE_COOKIE, data.locale, {
    maxAge: LOCALE_COOKIE_MAX_AGE,
    httpOnly: false,
    secure: NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
});
```

**Theme application:** Identical attrs, swap `LOCALE_COOKIE` → `THEME_STORAGE` and `LOCALE_COOKIE_MAX_AGE` → `THEME_STORAGE_MAX_AGE`. `httpOnly: false` is intentional (the inline script reads it client-side via `document.cookie`).

### Opportunistic DB sync (post-action, conditional on auth)

**Source:** `src/modules/intl/server/actions.ts:34-44`.

**Apply to:** `setTheme` DB sync (with the critical dot-notation change).

**Excerpt:**

```ts
const [authError, auth] = await authorization();
if (!authError && auth) {
    await connect();
    await db.Users.findOneAndUpdate({ uid: auth.userId }, { locale: data.locale });
}
```

**Theme application:** Same shape. The `findOneAndUpdate` update document MUST use dot-notation:

```ts
await db.Users.findOneAndUpdate({ uid: auth.userId }, { "preferences.theme": data.theme });
```

This is the Phase 4 enforcement of D-31.3 — preventing the entire `preferences` subdoc from being clobbered. The Phase 3 `setLocale` also must be refactored to dot-notation in the SAME phase (D-50) to maintain consistency.

### Revalidation post-set

**Source:** `src/modules/intl/server/actions.ts:46`.

**Apply to:** `setTheme` post-cookie-write.

**Excerpt:**

```ts
revalidatePath("/", "layout");
```

**Theme application:** Identical call. Invalidates root layout so next navigation re-renders `<html data-theme>` with the new value server-side.

### Hook context pattern (use + null guard + throw)

**Source:** `src/modules/session/hooks/use-auth.ts:6-8` and `src/modules/session/hooks/use-user.ts:6-8`.

**Apply to:** `src/modules/theme/hooks/use-theme.ts`.

**Excerpt:**

```ts
const session = use(SessionStoreContext);
if (!session) throw new Error("useAuth must be used within a SessionProvider");
```

**Theme application:** Identical structure. Throw message format `"useTheme must be used within a ThemeProvider"`.

### Validator schema-equals-type naming + i18n key messages

**Source:** `src/modules/intl/server/validator.ts:4-7` + `src/modules/AGENTS.md` § validator.ts.

**Apply to:** `src/modules/theme/server/validator.ts`.

**Excerpt:**

```ts
export const SetLocaleBody = z.object({
    locale: z.enum(SUPPORTED_LOCALES, { message: "errors.locale_invalid" }),
});
export type SetLocaleBody = z.input<typeof SetLocaleBody>;
```

**Theme application:** Same shape — `SetThemeBody` is BOTH the schema export name AND the type (via `z.input`). Message is an i18n key (`"errors.theme_invalid"`), never a user-facing string.

### Barrel re-export structure

**Source:** `src/modules/intl/index.ts:1-11`.

**Apply to:** `src/modules/theme/index.ts`.

**Excerpt:** Re-export ordering: constants → types → queries → actions → validator types → components → hooks. Each line uses named `export {}` or `export type {}` — NO default exports anywhere (Phase 3 convention preserved).

### JSDoc comments in Spanish (only when intent is non-trivial)

**Source:** `src/modules/intl/server/queries.ts:11-14, 20-24, 45-52` + `src/modules/intl/constants/locales.ts:1-19`.

**Apply to:** `src/modules/theme/server/queries.ts`, `src/modules/theme/constants/themes.ts`, plus the more complex internals of `src/modules/theme/client/provider.tsx`.

**Convention:** Spanish JSDoc comments above non-trivial primitives — explain intent (the "why"), not the "what". Mirror exact style from intl module. Hooks, validators, and trivial re-exports skip JSDoc.

---

## No Analog Found

Files with no close match in the codebase (planner should use RESEARCH.md patterns instead):

| File | Role | Data Flow | Source for excerpt |
|------|------|-----------|--------------------|
| `src/modules/theme/client/theme-script.tsx` | server component emitting inline `<script>` | streaming (DOM markup → browser parser) | RESEARCH § Architecture Pattern 2 lines 244-264 (verbatim) |
| `src/modules/theme/client/provider.tsx` (theme-specific body) | client provider with matchMedia + DOM sync | event-driven | RESEARCH § Architecture Pattern 3 lines 293-356 (verbatim). The session-provider analog only covers the wrapping shape — the internal state/effect logic is new. |
| `src/app/globals.css` | CSS tokens (`@theme inline` + `[data-theme]`) | static (CSS cascade) | RESEARCH § Architecture Pattern 1 lines 170-229 (verbatim oklch placeholder template) |
| `src/modules/theme/interfaces/index.ts` | placeholder | n/a | per-module convention; ship as `export {};` empty file |

---

## Metadata

**Analog search scope:**
- `src/modules/intl/**` — primary mirror for theme module
- `src/modules/session/**` — provider + hook shape
- `src/modules/database/**` — user model + types + populates
- `src/services/**` — safe/exception/logger/validate primitives
- `src/constants/**` — derived constant precedent
- `src/app/**` — layout integration
- `scripts/**` — smoke test extension

**Files scanned:** 23 (full reads on 17 analog/target files; partial reads on 6 supporting files like `database/connect.ts`, `services/safe.ts`)

**Pattern extraction date:** 2026-05-29

**Coverage summary:**
- Files with exact analog: 16
- Files with role-match analog: 3 (theme provider — uses session-provider shape with plain React state instead of zustand)
- Files with no analog (use RESEARCH directly): 4

**Key invariants the planner must enforce:**
1. **Single line that BOTH plans must change:** `intl/server/actions.ts:43` and the equivalent line in `theme/server/actions.ts` both use `"preferences.locale"` / `"preferences.theme"` dot-notation. Skipping either leaves clobbering risk.
2. **Mount order in layout** (D-42): intl → theme → session → children. ThemeScript inside `<head>`, before any stylesheets.
3. **`data-theme` only when explicit** (D-13, D-29, Pitfall 3): server renders `data-theme={theme !== "system" ? theme : undefined}`. Inline script handles `system` resolution.
4. **`THEME_STORAGE` stub deletion** (RESEARCH OQ4 + D-10): remove from `environments.ts:11`, add derived to `constants/index.ts` — mirror of how `LOCALE_COOKIE` works.
5. **i18n catalog parity** (`check-foundations.ts:227-229`): every key added to `en.json` must exist in `es.json` with identical depth. Phase 4 adds 5 new keys to both.
