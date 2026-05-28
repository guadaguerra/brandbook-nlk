# Phase 4: Theming (CSS vars + Tailwind 4) - Context

**Gathered:** 2026-05-28
**Status:** Ready for planning

<domain>
## Phase Boundary

Implementar el 4to módulo de infraestructura `src/modules/theme/` (mirror de `intl/` y `session/`) que entrega un sistema de theming light/dark/system con:

- **Tokens semánticos en `@theme inline` (Tailwind 4)** sobre `src/app/globals.css` — scale numérica `50..950` para brand (primary/secondary/accent), valores flat para feedback (success/warning/danger/info) y surface (background/foreground/muted/border/ring/card/popover) con sus pares `*-foreground` donde aplica. Color format `oklch()`. Paleta v1 = placeholders (cada proyecto consumidor define los oklch reales).
- **Persistencia cookie** `${APP_NAME}:theme` que guarda **solo la preferencia** (`light | dark | system`) — TTL 1 año, sameSite lax, `httpOnly: false`, `secure: NODE_ENV === "production"`.
- **SSR sin flicker via `<html data-theme="...">`** server-rendered cuando la cookie tiene `light`/`dark`. Cuando es `system` o no existe, el server **omite** el attribute y un `<ThemeScript />` inline (blocking en `<head>`) resuelve via `window.matchMedia` antes del primer paint, seteando `data-theme` + `color-scheme` en `<html>`.
- **Módulo `src/modules/theme/`** con `server/queries.ts` (`getTheme`, `getUserTheme`, `getRequestTheme`), `server/actions.ts` (`setTheme` opportunistic sync con DBUser), `server/validator.ts` (`SetThemeBody` zod), `client/provider.tsx` (`<ThemeProvider />`), `client/theme-script.tsx` (`<ThemeScript />` server component que renderiza el inline script), `components/theme-toggle.tsx` (`<ThemeToggle />`), `hooks/use-theme.ts` (`useTheme()` → `{ theme, resolvedTheme, systemTheme, setTheme }`), `constants/themes.ts` (`THEME_MODES`, `DEFAULT_THEME`, `ThemeMode`), `types/theme.ts`.
- **Refactor Phase 3 territory**: migrar `DBUser.locale` flat → `DBUser.preferences.locale` (Mongo-idiomatic subdoc). Phase 4 agrega `DBUser.preferences.theme` en el mismo subdoc. Adjust `setLocale` action + `getUserLocale` query + variants (BasicUser/FullUser).
- **i18n catalog additions**: `errors.theme_invalid` + namespace `settings.theme.{title,light,dark,system}`.

**In scope:**
- Módulo `src/modules/theme/` (4to infra module, ya está en `eslint.config.mjs:18`) — THEME-01..05
- `getTheme()`, `getUserTheme()`, `getRequestTheme()` server queries (mirror de intl)
- `setTheme` server action con opportunistic sync a `user.preferences.theme` + `revalidatePath("/", "layout")`
- `<ThemeProvider />` client component (mirror del `SessionProvider`) que hydrata desde `<html data-theme="...">` + escucha `matchMedia('(prefers-color-scheme: dark)')` siempre
- `<ThemeScript />` server component que renderiza `<script dangerouslySetInnerHTML>` con resolver inline
- `<ThemeToggle />` client component — versión simple mirror del `<LocaleSwitcher />` (sin `variant` prop en v1)
- `useTheme()` hook que retorna `{ theme, resolvedTheme, systemTheme, setTheme }` (mirror del shape de next-themes, impl propia)
- `globals.css` rewrite con `@theme inline` + scale brand + flat feedback/surface + `[data-theme="dark"]` overrides
- `THEME_STORAGE` constante derivada de `APP_NAME` en `src/constants/index.ts` (env stub ya existe)
- **Refactor `DBUser`**: `locale` → `preferences.locale`, agregar `preferences.theme`
- **Refactor `setLocale`** (Phase 3 territory): `findOneAndUpdate({ uid }, { 'preferences.locale': ... })` dot-notation
- **Refactor `getUserLocale`** (Phase 3 territory): read path `auth.user.preferences?.locale`
- Validator `SetThemeBody` = `z.object({ theme: z.enum(THEME_MODES, "errors.theme_invalid") })`
- `messages/en.json` + `messages/es.json` seed nuevas keys (`errors.theme_invalid`, `settings.theme.*`)
- Update `AGENTS.md` con sub-sección "theming"
- Smoke check additions: theme cookie roundtrip, getTheme fallback chain, `<html data-theme>` SSR shape

**Out of scope:**
- Mount real del `<ThemeToggle />` en topbar/`/settings/theme` — Phase 9 (Pages)
- UI primitives styled variants (`<ThemeToggle variant="icon">` etc.) — Phase 6 reabre el componente cuando construye `Button`/`Menu`
- Otros tokens (typography scale, spacing scale, radii beyond defaults, motion durations) — Phase 6 territory
- Paleta concreta — Phase 4 ship placeholders; cada proyecto consumidor define los oklch reales
- Theme variants más allá de light/dark/system (ej. high-contrast, sepia) — diferido a v2
- Per-component theme overrides (ej. forzar dark en un section) — diferido
- Theme transitions/animations (CSS `transition` on theme swap) — diferido a Phase 6 si se materializa la necesidad
- Class fallback `.dark` para libs externas — rechazado explícitamente por THEME-01 ("sin .dark class")
- `Sec-CH-Prefers-Color-Scheme` client hint header — diferido (Safari aún no lo soporta, no vale la complejidad en v1)

</domain>

<decisions>
## Implementation Decisions

### Token taxonomy (D-01..D-09)

- **D-01:** **Brand colors** (`primary`, `secondary`, `accent`) llevan scale numérica `50..950` (11 steps cada una). 33 CSS vars de scale + 3 pares `*-foreground` flat por theme. La scale entera existe en `@theme inline` con valores `oklch()` placeholder.
- **D-02:** **Feedback colors** (`success`, `warning`, `danger`, `info`) son **flat** (un valor por theme) + sus pares `*-foreground`. 8 CSS vars por theme. Naming **`danger`** (no `destructive`) — owner picked el nombre por severidad sobre intent.
- **D-03:** **Surface colors** (`background`, `foreground`, `muted`, `muted-foreground`, `border`, `ring`, `card`, `card-foreground`, `popover`, `popover-foreground`) son flat. ~10 CSS vars por theme.
- **D-04:** Color format = **`oklch(L C H)`** (Tailwind 4 idiomatic). Light/dark transitions se ven más naturales que con hex.
- **D-05:** Paleta v1 = **placeholder/TBD**. Los tokens existen como CSS vars en `globals.css` con valores stub o comentarios `/* TODO: define palette */`. Cada proyecto consumidor llena los `oklch()` reales antes de usar la plantilla en producción. Phase 6/7/9 puede trabajar con placeholder colors visibles (low chroma neutrals).
- **D-06:** **Dark transformation** = invertir alias semántico para brand + remap surface. La scale `primary-50..950` tiene los **mismos valores oklch en ambos themes**, pero el alias `--color-primary` apunta a `var(--color-primary-600)` en light y `var(--color-primary-400)` en dark. Surface tokens (`--color-background`, `--color-foreground`, `--color-card`, etc.) tienen valores diferentes per theme.
- **D-07:** **Scope de pares `*-foreground`**:
  - Brand: `--color-primary` + `--color-primary-foreground` (semantic alias + su contrast); la scale `primary-50..950` queda disponible para composición libre.
  - Feedback: `--color-success` + `--color-success-foreground` (y los 3 restantes).
  - Surface: `--color-muted-foreground`, `--color-card-foreground`, `--color-popover-foreground`. `--color-background` pairs con `--color-foreground` (el alias top-level).
- **D-08:** **Naming `danger`** queda como source-of-truth. NO se agrega alias `destructive`. Si en el futuro un consumer quiere ese nombre, lo agrega en su proyecto sin tocar la plantilla.
- **D-09:** Estructura exacta del `@theme inline` block en `src/app/globals.css`:
  ```css
  @import "tailwindcss";

  @theme inline {
    /* Brand scale (mismos valores en ambos themes — la alias semántica difiere) */
    --color-primary-50:  oklch(/* TBD */);
    /* ...50..950 para primary, secondary, accent... */

    /* Feedback flat (mismo valor en ambos themes; consumidor redefine si quiere) */
    --color-success: var(--color-success-light);
    --color-success-foreground: var(--color-success-foreground-light);
    /* ...success/warning/danger/info... */

    /* Surface flat (re-asignado per theme via :root[data-theme]) */
    --color-background: var(--color-background-light);
    --color-foreground: var(--color-foreground-light);
    /* ...etc... */
  }

  /* Light theme tokens (default) */
  :root,
  :root[data-theme="light"] {
    --color-background-light: oklch(/* TBD */);
    --color-foreground-light: oklch(/* TBD */);
    --color-primary: var(--color-primary-600);
    --color-primary-foreground: var(--color-primary-50);
    /* ...etc... */
  }

  /* Dark theme overrides */
  :root[data-theme="dark"] {
    --color-background: oklch(/* TBD */);
    --color-foreground: oklch(/* TBD */);
    --color-primary: var(--color-primary-400);
    --color-primary-foreground: var(--color-primary-950);
    /* ...etc... */
  }
  ```
  El planner puede ajustar el shape exacto (ej. usar `light-dark()` CSS function, o split en archivos separados). La invariante es: scale brand global, semantic aliases per theme.

### Cookie + SSR + inline script (D-10..D-18)

- **D-10:** Cookie name = **`${APP_NAME}:theme`** (mirror del precedent `LOCALE_COOKIE = "${APP_NAME}:locale"` Phase 3). Constante `THEME_STORAGE` en `src/constants/index.ts` derivada de `APP_NAME`. Acompañar con `THEME_STORAGE_MAX_AGE = 60 * 60 * 24 * 365` (1 año).
- **D-11:** Cookie **guarda solo la preferencia raw**: `"light" | "dark" | "system"`. No JSON compound, no segunda cookie con `resolved`. La resolución `system → light|dark` la hace el inline script en cada request.
- **D-12:** Cookie attrs: `maxAge: 60*60*24*365`, `httpOnly: false` (UI no-secret, igual que `LOCALE_COOKIE`), `sameSite: "lax"`, `secure: NODE_ENV === "production"`, `path: "/"`. Mirror exacto del pattern Phase 3 `setLocale`.
- **D-13:** **SSR strategy**: en `src/app/layout.tsx`, el server resuelve la preferencia via `getTheme()`. Si el valor es `"light"` o `"dark"` → renderiza `<html lang={locale} data-theme={theme}>`. Si es `"system"` o no hay cookie → renderiza `<html lang={locale}>` **sin** `data-theme` (omitido). El inline script resuelve antes del primer paint.
- **D-14:** **Inline script placement**: nuevo componente server `<ThemeScript />` en `src/modules/theme/client/theme-script.tsx` (a pesar del path `client/`, es un server component que solo emite markup — sigue el shape del Phase 3 `<LocaleSwitcher />` para coherencia organizativa). Renderiza `<script dangerouslySetInnerHTML={{ __html: SCRIPT }} />`. Se monta dentro del `<head>` del root layout, **antes** de cualquier otro recurso (ANTES del `<NextIntlClientProvider />` y `<Session />`).
- **D-15:** **Forma del inline script** (string literal minificada):
  ```js
  (function() {
    try {
      var name = "${APP_NAME}:theme";
      var match = document.cookie.match(new RegExp("(?:^|;\\s*)" + name.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\$&") + "=([^;]+)"));
      var pref = match ? decodeURIComponent(match[1]) : "system";
      var resolved;
      if (pref === "light" || pref === "dark") {
        resolved = pref;
      } else {
        resolved = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      }
      var html = document.documentElement;
      html.setAttribute("data-theme", resolved);
      html.style.colorScheme = resolved;
    } catch (_) { /* fail silent — first render queda con default Tailwind */ }
  })();
  ```
  El planner puede usar un build-time helper (`createThemeScript({ cookieName })`) o inline-string directo. El comportamiento es invariante.
- **D-16:** **Script setea `color-scheme`** además de `data-theme`. Esto hace que scrollbars nativos, form controls (date pickers, selects nativos) y `prefers-color-scheme` queries CSS internas respeten el theme activo.
- **D-17:** **NO se agrega class `.dark`** ni ningún otro fallback. Single source of truth = `data-theme` attribute. Respeta THEME-01.
- **D-18:** Script no-throw: cualquier error (cookies disabled, matchMedia not available, exotic browsers) queda silent vía try/catch. La página renderiza con `data-theme` ausente y Tailwind defaults — degraded pero funcional.

### Module structure (D-19..D-25)

```
src/modules/theme/
├── index.ts                          # barrel
├── server/
│   ├── actions.ts                    # setTheme (safe + validate + opportunistic user sync)
│   ├── queries.ts                    # getTheme, getUserTheme, getRequestTheme
│   └── validator.ts                  # SetThemeBody
├── client/
│   ├── provider.tsx                  # <ThemeProvider /> client component
│   └── theme-script.tsx              # <ThemeScript /> (server component, renders inline <script>)
├── components/
│   └── theme-toggle.tsx              # <ThemeToggle /> client component
├── hooks/
│   └── use-theme.ts                  # useTheme()
├── constants/
│   └── themes.ts                     # THEME_MODES, DEFAULT_THEME, ThemeMode
├── types/
│   └── theme.ts                      # re-export ThemeMode
└── interfaces/                       # placeholder (per module-AGENTS convention)
```

- **D-19:** Mirror del shape de `intl/`, `database/`, `session/`. Coherencia interna del template.
- **D-20:** `constants/themes.ts`:
  ```ts
  export const THEME_MODES = ["light", "dark", "system"] as const;
  export type ThemeMode = (typeof THEME_MODES)[number];
  export const DEFAULT_THEME: ThemeMode = "system";
  ```
  `DEFAULT_THEME = "system"` porque es el comportamiento esperado por el user moderno (respeta el OS).
- **D-21:** `index.ts` re-exporta lo público: `getTheme`, `setTheme`, `ThemeProvider`, `ThemeScript`, `ThemeToggle`, `useTheme`, `ThemeMode`, `THEME_MODES`, `DEFAULT_THEME`.
- **D-22:** **Cero cross-imports a domain modules** — theme es infra puro. Solo puede importar `services/`, `constants/`, `types/`, otros `infra/` (database para `user.preferences.theme` read, session para `authorization()`).
- **D-23:** `interfaces/` queda vacío en Phase 4 — placeholder por convención.
- **D-24:** Logger naming: `new Logger("theme/server")`, `new Logger("theme/client")`, `new Logger("theme/actions")`, `new Logger("theme/queries")` — consistente con `intl/server`, `session/actions`, etc.
- **D-25:** `eslint.config.mjs` ya tiene `{ type: "infra", pattern: "src/modules/theme/**" }` registrado en `boundaries/elements` (Phase 1 D-20 prevention). **Nada que tocar** en eslint config.

### Server queries (D-26..D-30)

- **D-26:** `getUserTheme(): SafeResult<ThemeMode | null>` — lee `auth.user.preferences?.theme` via `authorization()`. Si no hay session O `preferences?.theme` es null/undefined → devuelve `null`. Phase 8 (auth real) la activa; Phase 4 deja el TODO comentado igual que Phase 3 hizo con `getUserLocale`.
- **D-27:** `getRequestTheme(): SafeResult<ThemeMode | null>` — lee la cookie `THEME_STORAGE`. Si valor no está en `THEME_MODES` (`["light", "dark", "system"]`) → devuelve `null` y loguea warn (mirror del Phase 3 D-08: cookies con valor unsupported se ignoran, no se auto-borran).
- **D-28:** `getTheme(): Promise<ThemeMode>` — orquesta `getUserTheme() → getRequestTheme() → DEFAULT_THEME ("system")`. Mirror exacto del `getLocale()` Phase 3 D-03. **No envuelto en `safe()`** (Phase 3 D-RES A7 pattern): los helpers internos ya manejan errores, este queda puro y siempre devuelve un `ThemeMode`.
- **D-29:** **Crucial:** `getTheme()` puede devolver `"system"`. Esto es OK — `src/app/layout.tsx` chequea: `theme === "system" ? omit data-theme : <html data-theme={theme}>`. El inline script hace el resto.
- **D-30:** Helper opcional `getResolvedTheme()` queda **fuera de scope** server-side — no se puede determinar `system → light|dark` desde el server sin client hint headers (D-50 deferred). Si Phase 6/7 lo necesita server-side, abrir una mini-task.

### Server action (D-31..D-35)

- **D-31:** `setTheme(body: SetThemeBody)` en `src/modules/theme/server/actions.ts`, wrapped en `safe()`. Mirror exacto de `setLocale` (Phase 3 D-30):
  1. `validate(SetThemeBody, body)` — schema `{ theme: z.enum(THEME_MODES, "errors.theme_invalid") }`.
  2. Escribir cookie: `(await cookies()).set(THEME_STORAGE, data.theme, { maxAge: THEME_STORAGE_MAX_AGE, httpOnly: false, secure: NODE_ENV === "production", sameSite: "lax", path: "/" })`.
  3. Opportunistic sync con DBUser: `const [authError, auth] = await authorization(); if (!authError && auth) { await connect(); await db.Users.findOneAndUpdate({ uid: auth.userId }, { 'preferences.theme': data.theme }); }`. Dot-notation Mongo para no clobber `preferences.locale`.
  4. `revalidatePath("/", "layout")` — invalida el layout root para que el próximo navigation re-renderice `<html data-theme>` con el valor nuevo.
  5. Return `{ theme: data.theme }`.
- **D-32:** Validator `SetThemeBody` en `src/modules/theme/server/validator.ts`:
  ```ts
  import { z } from "zod";
  import { THEME_MODES } from "../constants/themes";

  export const SetThemeBody = z.object({
    theme: z.enum(THEME_MODES, { message: "errors.theme_invalid" }),
  });
  export type SetThemeBody = z.input<typeof SetThemeBody>;
  ```
- **D-33:** Si `validate` falla → `Exception("INVALID_REQUEST_BODY", 400, { details: { fields: { theme: "errors.theme_invalid" } } })`. Frontend (form-bridge Phase 7 o el `<ThemeToggle />` directo) lo traduce con `useTranslations()`.
- **D-34:** `connect()` antes de tocar `db` (invariant Phase 2 "connect-before-DB"). Aunque Phase 4 corre con `authorization()` mock que siempre devuelve null, el código debe estar listo para Phase 8.
- **D-35:** Logger: `new Logger("theme/actions")`. Catch final: re-throw si `Exception.isException`, else `logger.error("unexpected error in set theme", error)` + `throw new Exception()`.

### Client provider + hook (D-36..D-42)

- **D-36:** `<ThemeProvider />` en `src/modules/theme/client/provider.tsx`, `"use client"`. Acepta props `{ theme: ThemeMode; children: ReactNode }` — el server-rendered layout pasa la preferencia inicial via prop (mirror del `SessionProvider` Phase 3 pattern). Esto evita parse de cookie en cliente.
- **D-37:** State del provider:
  ```ts
  const [theme, setThemeState] = useState<ThemeMode>(initialTheme);
  const [systemTheme, setSystemTheme] = useState<"light" | "dark">(() =>
    typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
  );
  const resolvedTheme = theme === "system" ? systemTheme : theme;
  ```
  `resolvedTheme` deriva siempre — nunca se persiste como state.
- **D-38:** **matchMedia listener — siempre montado** (D-Area4):
  ```ts
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e: MediaQueryListEvent) => setSystemTheme(e.matches ? "dark" : "light");
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []); // único mount/unmount, no depende de `theme`
  ```
  El listener actualiza `systemTheme` constantemente. `useTheme()` siempre puede mostrar "System (currently: dark)" en UI. La UI reactiva al OS swap solo aplica cuando `theme === "system"` porque entonces `resolvedTheme === systemTheme`.
- **D-39:** **DOM sync effect**: cuando `resolvedTheme` cambia, actualizar `<html>`:
  ```ts
  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute("data-theme", resolvedTheme);
    html.style.colorScheme = resolvedTheme;
  }, [resolvedTheme]);
  ```
  Esto **incluye** el caso "user pasó de `system` a `dark` con explícito" porque `resolvedTheme` cambia. También incluye "OS swap mientras pref es `system`".
- **D-40:** `setTheme(next: ThemeMode)` del hook hace:
  ```ts
  const setTheme = useCallback(async (next: ThemeMode) => {
    setThemeState(next);                         // optimistic update local state
    const [error] = await setThemeAction({ theme: next }); // server action
    if (error) {
      setThemeState(theme);                       // rollback on error
      throw error;                                // re-throw para consumer (toast etc.)
    }
  }, [theme]);
  ```
  Optimistic update pattern.
- **D-41:** `useTheme()` retorna `{ theme, resolvedTheme, systemTheme, setTheme }`. Validates context non-null y throw `<useTheme> must be used within a <ThemeProvider>` (mirror del pattern `useAuth`/`useUser` Phase 1).
- **D-42:** Mount en root layout, dentro de `<NextIntlClientProvider>` y dentro de `<Session>` (el orden no es crítico para theme, pero mantiene el shape "el más externo es i18n para que toda string sea traducible"):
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

### <ThemeToggle /> component (D-43..D-46)

- **D-43:** **Versión simple v1**, mirror exacto del `<LocaleSwitcher />` Phase 3:
  - `"use client"`
  - Lee `theme` via `useTheme()`
  - Renderiza un `<select>` o un `<button>+<menu>` minimal con 3 opciones (`light`, `dark`, `system`)
  - On change: `await setTheme(next)` del hook
  - **Sin prop `variant`** en v1. El styling completo (icons sun/moon/monitor, dropdown polish, accessibility full) lo agrega Phase 6/9 cuando construya los UI primitives + dashboard layout.
- **D-44:** **i18n labels**: opciones se renderizan via `useTranslations("settings.theme")` — keys `light`, `dark`, `system`. Title opcional `settings.theme.title`.
- **D-45:** **Mount diferido a Phase 9** — Phase 4 entrega el componente standalone exportado desde `src/modules/theme`. Phase 9 lo monta en topbar dashboard + `/settings/theme`.
- **D-46:** **NO autoMount en root layout**. Solo `<ThemeProvider />` + `<ThemeScript />` van al root layout. El toggle queda available para que cualquier page lo importe.

### DBUser refactor (D-47..D-52)

Esta es la **expansión de scope coherente más importante** de Phase 4. Phase 3 agregó `DBUser.locale` flat; Phase 4 lo refactoriza a `DBUser.preferences.locale` subdoc + agrega `DBUser.preferences.theme`. Justificación: Phase 3 no está siendo consumida en serio aún (auth real es Phase 8, no hay production data), el costo de migration es simbólico, y hacerlo ahora evita 2 refactors secuenciales cuando Phase 8 aterriza.

- **D-47:** **DBUser shape nuevo** (`src/modules/database/users/types.ts`):
  ```ts
  type DBUserPreferences = {
    locale?: SupportedLocale;
    theme?: ThemeMode;
  };

  type DBUser = DBCommonID & DBCommonMetadata & DBCommonEnable & {
    // ... existing fields ...
    preferences?: DBUserPreferences;
  };
  ```
  `preferences` es **opcional** en el doc; cuando existe, sus fields son **opcionales** también. Phase 3's flat `locale` field **se elimina**.
- **D-48:** **Schema Mongoose** (`src/modules/database/users/model.ts`):
  ```ts
  preferences: {
    type: {
      locale: { type: String, enum: SUPPORTED_LOCALES, default: null },
      theme: { type: String, enum: THEME_MODES, default: null },
    },
    default: () => ({}),  // auto-init para evitar `preferences === undefined`
    _id: false,            // no generar ObjectId para el subdoc
  }
  ```
  El `default: () => ({})` garantiza que `user.preferences` siempre exista como `{}` para users nuevos — evita el patrón ugly `user.preferences?.locale ?? null` everywhere (queda como `user.preferences.locale ?? null`).
- **D-49:** **Variant updates** (`src/modules/database/users/variants.ts` or wherever Phase 2 D-16 lives):
  - `BasicUser`: NO incluye `preferences` (no es identidad — sigue siendo email, name, role, etc.).
  - `FullUser`: SÍ incluye `preferences`.
  - `User` (client type): hereda con Omit/Pick pattern; `preferences` queda incluido.
- **D-50:** **Refactor `intl/server/actions.ts` `setLocale`** (Phase 3 territory):
  - Antes: `db.Users.findOneAndUpdate({ uid: auth.userId }, { locale: data.locale })`
  - Después: `db.Users.findOneAndUpdate({ uid: auth.userId }, { 'preferences.locale': data.locale })`
  - El dot-notation Mongo es importante: clobbearía `preferences.theme` si pasaramos el subdoc completo. Esta es la razón Mongo-idiomatic.
- **D-51:** **Refactor `intl/server/queries.ts` `getUserLocale`** (Phase 3 territory):
  - Antes: `if (auth?.user.locale) return auth.user.locale;`
  - Después: `if (auth?.user.preferences?.locale) return auth.user.preferences.locale;`
  - Phase 3 comment TODO se mantiene (auth real es Phase 8).
- **D-52:** **Cross-infra import**: `src/modules/database/users/model.ts` ya importa `SUPPORTED_LOCALES` de `@/modules/intl/constants/locales` (Phase 3 D-18). Phase 4 agrega análogo: `import { THEME_MODES } from "@/modules/theme/constants/themes"`. Permitido por eslint-plugin-boundaries (infra → infra).

### i18n catalog additions (D-53..D-55)

- **D-53:** Agregar al `errors` namespace: `errors.theme_invalid` — mensaje cuando `setTheme` recibe un valor que no está en `THEME_MODES`. En `en.json`: `"Invalid theme"`. En `es.json`: `"Tema inválido"`.
- **D-54:** Nuevo subnamespace `settings.theme.*`:
  ```jsonc
  {
    "settings": {
      "language": { "title": "..." },  // existing Phase 3
      "theme": {
        "title": "Theme",     // es: "Tema"
        "light": "Light",     // es: "Claro"
        "dark": "Dark",       // es: "Oscuro"
        "system": "System"    // es: "Sistema"
      }
    }
  }
  ```
- **D-55:** **Type-safety** se mantiene automáticamente via `src/types/intl.d.ts` (Phase 3 D-48). Las keys nuevas en `en.json` se reflejan en `IntlMessages` y autocompletan en `useTranslations("settings.theme").t("light")`.

### AGENTS.md update (D-56)

- **D-56:** Sumar nueva sección "theming" en `AGENTS.md` que documente:
  - Sistema: tokens semánticos en `@theme inline` + scale brand + flat feedback/surface
  - Naming: `danger` (no `destructive`), `oklch()` format
  - Dark = `[data-theme="dark"]` (sin `.dark` class)
  - Cookie: `${APP_NAME}:theme`, valores `light|dark|system`, TTL 1 año
  - SSR pattern: `<html data-theme={...}>` server + `<ThemeScript />` inline para resolver `system`
  - Pattern: `getTheme()` server, `useTheme()` client, retorna `{ theme, resolvedTheme, systemTheme, setTheme }`
  - DBUser shape: `preferences.locale` + `preferences.theme` (subdoc)
  - Anti-pattern: NO `tailwind.config.js`, NO `next-themes` lib, NO class `.dark`
  - Anti-pattern: NO importar `next-themes` ni libs externas de theming

### Claude's Discretion

- **Naming del provider file**: `provider.tsx` dentro de `client/` (mirror exacto session) o `theme-provider.tsx` plano. Planner decide; `client/provider.tsx` parece más limpio.
- **Color stub values**: Phase 4 puede ship cualquier paleta funcional (Tailwind defaults blue/slate/violet, o un set neutral grises) — la promesa es que el dueño los reemplaza editando un solo archivo. Importante que las stubs sean VISUALMENTE diferentes entre light/dark para validar el flow.
- **Helper `createThemeScript(options)`**: planner puede extraer la string del inline script como helper para evitar magic strings. Acceptable, no requerido.
- **`getResolvedTheme()` server-side helper**: NO se entrega en Phase 4 (deferred). Si Phase 6 lo necesita, agrega un mini-plan.
- **Migration de cookies viejas**: cookies con valor `"auto"` o cualquier string fuera de `THEME_MODES` → ignoradas y warn (mirror Phase 3 D-08). No auto-delete.
- **Order de commits sugerido** (planner puede ajustar):
  1. `feat(04-XX): add THEME_STORAGE constant + THEME_STORAGE_MAX_AGE`
  2. `feat(04-XX): scaffold src/modules/theme/ + THEME_MODES + DEFAULT_THEME`
  3. `feat(04-XX): rewrite globals.css with @theme inline (scale brand + flat surface)`
  4. `feat(04-XX): add getTheme/getUserTheme/getRequestTheme server queries`
  5. `feat(04-XX): add setTheme server action + validator`
  6. `feat(04-XX): add <ThemeScript /> inline resolver`
  7. `feat(04-XX): add <ThemeProvider /> + useTheme hook (matchMedia listener)`
  8. `feat(04-XX): add <ThemeToggle /> simple component`
  9. `feat(04-XX): mount ThemeProvider + ThemeScript in root layout`
  10. `refactor(04-XX): migrate DBUser.locale → DBUser.preferences.locale + add preferences.theme`
  11. `refactor(04-XX): setLocale + getUserLocale to use preferences.locale dot-notation`
  12. `feat(04-XX): add errors.theme_invalid + settings.theme.* to messages catalog`
  13. `docs(04-XX): update AGENTS.md with theming conventions`
  14. `chore(04-XX): extend check-foundations.ts with Phase 4 invariants`
- **Smoke check additions**: theme cookie set/get roundtrip, `<html data-theme>` rendering for `light`/`dark`/absent-when-system, `THEME_STORAGE` constant matches `${APP_NAME}:theme`, `DBUser.preferences` schema accepts `{ locale, theme }` subdoc.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project-level

- `AGENTS.md` — convenciones inviolables; especialmente: `safe()` + `Exception` + `Logger` + `validate` en server actions; zod messages como i18n keys; cero `process.env` fuera de `src/constants/environments.ts`; eslint-plugin-boundaries enforza infra → domain denegado.
- `src/modules/AGENTS.md` — estructura per-module obligatoria (server/, client/, components/, constants/, types/, helpers/, hooks/, interfaces/).
- `.planning/PROJECT.md` — Core Value "audit by inspection" + "vendor lock-in mínimo" refuerzan: no `next-themes`, no `tailwind.config.js`, no class `.dark`. Custom impl propia.
- `.planning/REQUIREMENTS.md` § Theming (lines 38-42) — THEME-01..05 son los reqs que Phase 4 cumple.

### Phase 1 carry-forward

- `.planning/phases/01-foundations-hardening/01-CONTEXT.md` D-14 — `THEME_STORAGE` env var stub declarado. Phase 4 lo consume desde `src/constants/environments.ts` (ya existe, line 9: `export const THEME_STORAGE = process.env.THEME_STORAGE;`).
- `.planning/phases/01-foundations-hardening/01-CONTEXT.md` D-18..D-20 — eslint-plugin-boundaries config; `theme` YA está en la lista `infra` en `eslint.config.mjs:18` (no requiere update).
- `src/constants/environments.ts` línea 9 — `THEME_STORAGE` env stub.

### Phase 2 carry-forward

- `.planning/phases/02-database-mongoose/02-CONTEXT.md` D-02 — `DBUser` shape (server vs client) + variants pattern. Phase 4 refactor lo extiende a `preferences` subdoc.
- `.planning/phases/02-database-mongoose/02-CONTEXT.md` D-15 — Schema<T> explicit typing convention. Phase 4 mantiene el patrón en el subdoc.
- `.planning/phases/02-database-mongoose/02-CONTEXT.md` D-16 — `BasicUser` variant convention. Phase 4 decide NO incluir `preferences` en basic.
- `src/modules/database/users/model.ts` — el Schema<DBUser> que Phase 4 refactoriza (locale flat → preferences subdoc).
- `src/modules/database/users/types.ts` — el tipo `DBUser` que Phase 4 refactoriza.

### Phase 3 carry-forward (TERRITORIO QUE PHASE 4 REFACTORIZA)

- `.planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md` D-16..D-19 — `DBUser.locale` extension. **Phase 4 lo migra** a `DBUser.preferences.locale`.
- `.planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md` D-30 — `setLocale` action shape. **Phase 4 ajusta** el `findOneAndUpdate` para usar dot-notation `'preferences.locale'`.
- `.planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md` D-04 — `getUserLocale` reads `user.locale`. **Phase 4 ajusta** a `user.preferences?.locale`.
- `.planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md` D-01..D-08 — locale cookie pattern. Phase 4 hace exact mirror con theme cookie.
- `.planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md` D-20..D-24 — module structure infra mirror. Phase 4 espejea para `theme/`.
- `.planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md` D-25..D-27 — provider mount pattern en root layout. Phase 4 inserta `<ThemeProvider>` y `<ThemeScript>` siguiendo el mismo shape.
- `.planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md` D-45 — `revalidatePath("/", "layout")` pattern post-set. Phase 4 mirror.
- `.planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md` D-48 — `IntlMessages` augmentation. Phase 4 agrega keys nuevas en `en.json` y se reflejan auto.
- `src/modules/intl/server/actions.ts` — Phase 4 lo refactoriza (línea ~41 — el `findOneAndUpdate` query).
- `src/modules/intl/server/queries.ts` — Phase 4 lo refactoriza (`getUserLocale` líneas ~13-17 — el TODO Phase 8 comment).
- `src/modules/intl/client/locale-switcher.tsx` — Phase 4 mirror exacto en `<ThemeToggle />`.
- `src/app/layout.tsx` líneas 9-31 — Phase 4 modifica `<html>` para agregar `data-theme` cuando aplica + monta `<ThemeProvider>` + `<ThemeScript />`.

### Research

- `.planning/research/PITFALLS.md` — Pitfall sobre dynamic rendering + cookie-mode. Phase 4 lo respeta (cookie en getRequestTheme = dynamic rendering, igual que Phase 3).
- `.planning/research/STACK.md` — Tailwind 4 `@theme` syntax + `@import "tailwindcss"` ya pinned. Verificar `oklch()` support en planner.
- `.planning/research/ARCHITECTURE.md` § theming si existe; sino el patrón es novel (custom impl).

### Codebase intel

- `.planning/codebase/CONVENTIONS.md` — kebab-case files, camelCase identifiers, JSDoc en español.
- `.planning/codebase/STACK.md` — Tailwind 4 + @tailwindcss/postcss config en `postcss.config.mjs`.
- `.planning/codebase/STRUCTURE.md` — module shape per-module convention.

### Code files que Phase 4 toca

- `src/app/globals.css` — REWRITE completo (cero retención de bg/fg actuales — se reemplaza por el `@theme inline` block).
- `src/app/layout.tsx` — ADD `data-theme` attr conditional + mount `<ThemeProvider>` + `<ThemeScript />` in `<head>`.
- `src/constants/index.ts` — ADD `THEME_STORAGE` + `THEME_STORAGE_MAX_AGE` (mirror del `LOCALE_COOKIE` exports).
- `src/modules/database/users/types.ts` — REFACTOR `locale: SupportedLocale` flat → `preferences?: { locale?, theme? }` subdoc.
- `src/modules/database/users/model.ts` — REFACTOR schema; ADD `preferences` subdoc + import `THEME_MODES` from `@/modules/theme/constants/themes`.
- `src/modules/database/users/variants.ts` (path TBD per Phase 2 layout) — ADJUST `BasicUser` / `FullUser` per D-49.
- `src/modules/intl/server/actions.ts` — REFACTOR `setLocale` línea ~41: `{ 'preferences.locale': data.locale }`.
- `src/modules/intl/server/queries.ts` — REFACTOR `getUserLocale` (TODO comment + future read path).
- `src/modules/intl/locales/en.json` — ADD `errors.theme_invalid` + `settings.theme.*`.
- `src/modules/intl/locales/es.json` — ADD mismo + traducción.
- `AGENTS.md` — ADD sección "theming" (D-56).
- `scripts/check-foundations.ts` — EXTEND con assertions Phase 4.
- `eslint.config.mjs` — **NO TOCAR** (theme ya está en infra list línea 18).

### Code files que Phase 4 CREA

- `src/modules/theme/index.ts` — barrel
- `src/modules/theme/server/actions.ts` — `setTheme`
- `src/modules/theme/server/queries.ts` — `getTheme`, `getUserTheme`, `getRequestTheme`
- `src/modules/theme/server/validator.ts` — `SetThemeBody`
- `src/modules/theme/client/provider.tsx` — `<ThemeProvider />`
- `src/modules/theme/client/theme-script.tsx` — `<ThemeScript />` (server component renders inline `<script>`)
- `src/modules/theme/components/theme-toggle.tsx` — `<ThemeToggle />`
- `src/modules/theme/hooks/use-theme.ts` — `useTheme()`
- `src/modules/theme/constants/themes.ts` — `THEME_MODES`, `DEFAULT_THEME`, `ThemeMode`
- `src/modules/theme/types/theme.ts` — re-export `ThemeMode`
- `src/modules/theme/interfaces/index.ts` — placeholder (convención)

### External docs (verificar al planear)

- `node_modules/next/dist/docs/` — `cookies()` async API (Next 16), `<head>` SSR, `<script dangerouslySetInnerHTML>` patterns en App Router, `dangerouslySetInnerHTML` typing.
- `node_modules/tailwindcss/` — `@theme inline` syntax docs, `oklch()` support, CSS custom properties cascade.
- MDN — `window.matchMedia` API + `MediaQueryList.addEventListener('change', ...)` modern signature (no `addListener` deprecated).

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets

- **`Logger("theme/...")`** — patrón establecido (Phase 1 D-3, Phase 3 D-24). Phase 4 nombra `theme/server`, `theme/actions`, `theme/queries`, `theme/client`.
- **`Exception` masking en `safe.ts`** — Phase 4 NO agrega nuevos códigos. `setTheme` falla por validation (`INVALID_REQUEST_BODY`) o se enmascara como `INTERNAL_SERVER_ERROR` con `details.message: "errors.internal"`.
- **`safe()` wrapper** — `setTheme` lo usa mirror exacto de `setLocale`.
- **`db.Users.findOneAndUpdate`** (Phase 2) — el sync de `user.preferences.theme` lo invoca con dot-notation.
- **`authorization()` de session** (mock, Phase 8 lo real) — Phase 4 lo invoca para detectar session activa antes del DB sync.
- **`connect()` from `@/modules/database/connect`** — invariant "connect-before-DB" (Phase 2 CR-02). Phase 4 lo invoca antes de tocar `db`.
- **`revalidatePath("/", "layout")`** (next/cache, Phase 3 D-45) — Phase 4 lo invoca después de set cookie.
- **`<NextIntlClientProvider>` mount** (Phase 3 D-27) — Phase 4 inserta `<ThemeProvider>` adentro de él (orden externo→interno: intl → theme → session → children).
- **`<LocaleSwitcher />` shape** (Phase 3) — modelo exacto para `<ThemeToggle />`. Misma simplicidad, mismo nivel de polish (mínimo, Phase 6/9 reabren para UI primitives).
- **`SessionProvider` initial-state prop pattern** (Phase 1) — modelo para `<ThemeProvider theme={initialTheme} />`.

### Established Patterns

- **kebab-case** files: `theme-script.tsx`, `theme-toggle.tsx`, `themes.ts`, `use-theme.ts`.
- **Constants derived from APP_NAME** (Phase 1 + Phase 3) — `THEME_STORAGE = "${APP_NAME}:theme"` mirror del `LOCALE_COOKIE`.
- **Cookie attrs**: `httpOnly: false`, `sameSite: "lax"`, `secure: NODE_ENV === "production"`, `maxAge` explícito en seconds, `path: "/"`. Mirror exacto Phase 3.
- **Module barrel `index.ts`** — re-exporta publicos. Phase 4 sigue el shape.
- **JSDoc en español** para primitives — los nuevos helpers (`getTheme`, `setTheme`, `<ThemeProvider />`, `useTheme`) llevan JSDoc cuando aportan intent.
- **Schema<T> explicit typing** (Phase 2 D-15) — `users/model.ts` mantiene el patrón al agregar `preferences` subdoc.
- **Cross-infra imports allowed** (Phase 1 D-19) — `database` importa `theme/constants/themes` (igual que ya importa `intl/constants/locales`).

### Integration Points

- **`src/app/layout.tsx`** — el cambio más visible. Ahora el `<html>` deja de ser estático: server-renderiza `data-theme={theme !== "system" ? theme : undefined}`. Se agrega `<head><ThemeScript /></head>`. `<ThemeProvider>` envuelve `<Session>`.
- **`src/app/globals.css`** — rewrite completo del block actual. Reemplazo no compatible con los CSS vars actuales (`--background`, `--foreground` simple) — confirmar nada los referencia en `src/` antes de borrar (grep `var(--background)` en `src/`).
- **`src/modules/database/users/`** — refactor del schema. Mongoose `default: () => ({})` para subdoc auto-init. Variants ajustadas. Si Phase 2 generó algún seed/fixture con `user.locale` flat, hay que actualizar a `user.preferences.locale`.
- **`src/modules/intl/server/actions.ts:41`** (aprox) — el `findOneAndUpdate` cambia a dot-notation.
- **`src/modules/intl/server/queries.ts:13`** (aprox) — el TODO comment ajusta a `auth.user.preferences?.locale`.
- **`scripts/seed.ts`** (Phase 2) — si seedea users con `locale`, refactor a `preferences.locale`.
- **`scripts/check-foundations.ts`** (Phase 1) — extender con assertions Phase 4 + verificar que la migración DBUser no rompe assertions Phase 3.
- **`messages/en.json` + `es.json`** (Phase 3) — agregar keys nuevas sin romper las existentes.

### Risks

- **Concurrency con `setLocale` + `setTheme` simultáneos**: dos calls que tocan `preferences.locale` y `preferences.theme` con dot-notation NO clobbean entre sí (Mongo dot-notation is atomic field-level). Verificado en doc. Si en el futuro Phase 8 agrega más prefs, mantener el pattern.
- **Hydration mismatch** si el server renderiza `<html data-theme>` y el inline script intenta cambiarlo mismo tick: el server ya pasó el valor correcto, el script puede saltearse el set si `dataset.theme` ya existe (optimization opcional, no requerida).
- **matchMedia listener leak**: `<ThemeProvider />` debe cleanup en unmount. El effect ya lo maneja con return → removeEventListener.
- **Cookie value tampering**: cookie es client-readable + writable; si user setea `<script>document.cookie = "${APP_NAME}:theme=junk"</script>`, `getRequestTheme()` devuelve `null` (D-27 fallback), `getTheme()` cae a `DEFAULT_THEME`, todo OK.
- **Refactor cross-phase de Phase 3 `locale` field**: si en algún lugar quedó `user.locale` (lecturas directas, no via `getUserLocale`), el refactor lo rompe. Researcher debe grep `\.locale` en `src/` para encontrarlas todas antes de planning.

</code_context>

<specifics>
## Specific Ideas

- **Owner picked `danger` over `destructive`** — naming por severidad (no por intent acción). Si Phase 6/7 quiere un `<Button variant="destructive">` semantic, lo agrega como alias en su token o en el component, no en el theme system.
- **Scale solo a brand (3 colores)** — el dueño explicitó "el enfoque tailwind de agregar variantes de un color" pero limitado a brand. Feedback queda flat para evitar 4×11=44 vars más. Trade-off pensado.
- **Paleta TBD/placeholder** — Phase 4 deliberadamente NO define los oklch reales. La promesa es: estructura locked, valores swappable. Owner edita un solo archivo (`globals.css`) cuando arranque un proyecto real con visual identity definida.
- **DBUser.preferences subdoc** — owner explícitamente prefirió esto sobre dos flat fields. Razón: Mongo-idiomatic + extensible (próximas preferences como `notifications`, `density`, etc. caen en el mismo subdoc sin schema bloat).
- **matchMedia listener siempre montado** — owner picked esto sobre conditional mount. Permite que `useTheme()` siempre exponga `systemTheme` accurate, útil para UX advanced ("Now showing: System (dark)") aunque la pref activa no sea system.
- **`<ThemeToggle />` simple, sin variants en v1** — owner explícito: "cuando creemos los componentes relacionados a la UI le damos mas sentido. Por el momento puede funcionar como Switch de Intl". Ship el bloque funcional mínimo; styling polish viene en Phase 6/9.
- **Cookie guarda solo preferencia** — owner picked over compound `{ pref, resolved }`. Inline script siempre corre cuando pref es `system` o no hay cookie; aceptable trade-off (millisegundos pre-paint) por menor complexity.

</specifics>

<deferred>
## Deferred Ideas

- **`Sec-CH-Prefers-Color-Scheme` client-hint header** — permitiría server-side resolution sin inline script. Safari no lo soporta aún, no vale la complejidad en v1. Si en el futuro 90%+ browsers soportan, agregarlo como path optimizado deja el inline script como fallback. Diferido.
- **Theme transitions/animations** — CSS `transition: background-color 200ms` o `view-transition-name` API para suavizar el swap. Phase 6 territory si UI lo demanda.
- **High-contrast / sepia / colorblind-friendly variants** — extender `THEME_MODES` más allá de light/dark/system. Diferido a v2.
- **Per-component theme overrides** — `<section data-theme="dark">` anidado para forzar contraste. Diferido (no hay use case en v1).
- **Typography / spacing / radii / motion tokens** — Phase 6 territory cuando construya UI primitives.
- **Paleta concreta** — Phase 4 ship placeholders. Owner define oklch reales pre-launch.
- **`getResolvedTheme()` server-side helper** — requiere client hint headers. Diferido (D-Server).
- **Theme switcher styled variants** (`variant="icon"`, `variant="inline"`, sun/moon icons) — Phase 6/9 cuando construya UI primitives.
- **`/settings/theme` page UI completa** — Phase 9 consume `setTheme` + `<ThemeToggle />` ya entregados.
- **Theme switcher con preview hover** — UX delight, diferido.
- **CSS `light-dark()` function** — Phase 4 usa `[data-theme]` selectors clásico (mejor compat). `light-dark()` es elegante pero soporte browser todavía limitado (~80% caniuse). Diferido a v2 si soporte mejora.
- **Class fallback `.dark`** — rechazado explícitamente (THEME-01 + D-17).
- **`next-themes` library** — rechazado explícitamente (PROJECT.md vendor lock-in mínimo + REQUIREMENTS.md THEME-01).
- **Helper `createThemeScript(options)`** — opcional, planner decide si extraer la string del script como helper.

</deferred>

---

*Phase: 4-Theming (CSS vars + Tailwind 4)*
*Context gathered: 2026-05-28*
