# Guía del proyecto para LLMs

Esta plantilla es la base de futuros proyectos. Las convenciones acá descritas son **obligatorias**: cualquier LLM que escriba o modifique código debe respetarlas en lugar de inventar patrones nuevos basados en su entrenamiento.

---

## ⚠️ Esta NO es la Next.js que conocés

El proyecto usa **Next.js 16.2.6** con cambios incompatibles respecto a versiones anteriores: APIs, convenciones y estructura de archivos pueden diferir de tu data de entrenamiento. Antes de escribir código que use APIs de Next:

1. Leé la guía relevante en `node_modules/next/dist/docs/`.
2. Prestá atención a los avisos de deprecación.
3. No asumas que un patrón "típico de Next" sigue vigente — verificá.

---

## Stack

| Capa             | Herramienta                | Versión   | Notas                                          |
| ---------------- | -------------------------- | --------- | ---------------------------------------------- |
| Framework        | Next.js (App Router)       | 16.2.6    | React Compiler activado en `next.config.ts`    |
| UI               | React                      | 19.2.4    |                                                |
| Estado cliente   | Zustand                    | ^5.0.13   | Patrón `createStore` + Context, no global store |
| Validación       | Zod                        | ^4.4.3    | Mensajes de error como **claves de i18n**      |
| Estilos          | Tailwind CSS               | ^4        | Vía `@tailwindcss/postcss`                     |
| Lenguaje         | TypeScript                 | ^5        | `strict: true`                                 |
| Package manager  | Bun                        | —         | `bun.lock` en el repo                          |
| Lint             | ESLint (`eslint-config-next`) | ^9     | Vitals + TS                                    |
| Formato          | Prettier                   | —         | Tabs de 4, `printWidth: 180`, semicolons       |

Scripts: `bun dev`, `bun build`, `bun start`, `bun lint`.

---

## Estructura del proyecto

```
src/
├── app/             # Routing Next.js (App Router): layouts, pages, route handlers
├── components/      # UI compartida (vacío — se llena cuando aparece)
├── hooks/           # Hooks compartidos (vacío — se llena cuando aparecen)
├── modules/         # Features encapsuladas como islas — VER src/modules/AGENTS.md
├── services/        # Primitivas reutilizables: Exception, Logger, safe, serialize, validate
├── constants/       # Constantes derivadas de env vars
└── types/           # Tipos globales (.d.ts)
```

Path alias: `@/*` → `./src/*`.

### `src/app/`

Routing y composición de UI. Es el **único** lugar que monta providers/componentes de los módulos.

```tsx
// src/app/layout.tsx
import { Session } from "@/modules/session/components/session";

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html>
            <body>
                <Session>{children}</Session>
            </body>
        </html>
    );
}
```

Reglas:
- No poner lógica de negocio acá. Si una página necesita data, la consume vía componente/provider/hook del módulo correspondiente.
- Composición de varios módulos = anidar sus providers.

### `src/modules/`

Features encapsuladas (auth/session, tasks, projects, etc.). **Antes de crear o modificar un módulo leé [src/modules/AGENTS.md](src/modules/AGENTS.md)** — define la estructura obligatoria por carpeta, las reglas de comunicación, el patrón de auth gate y la diferencia entre módulos de infraestructura y de dominio.

### `src/services/`

Primitivas que usa todo el código server-side. No son módulos: son utilidades transversales.

| Archivo         | Exporta                                | Para qué sirve                                                                                       |
| --------------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `exception.ts`  | `Exception`, `ExceptionPrimitive`      | Error tipado con `code`, `status`, `details`. Helpers `Exception.from()` y `Exception.isException()`. |
| `logger.ts`     | `Logger`                               | Logger por servicio (`new Logger("modulo/archivo")`) con niveles `log/info/warn/error` + `timer()`.  |
| `safe.ts`       | `safe`, `SafeResult`                   | Wrapper de server actions/queries. Devuelve tupla `[error, data]`, serializa la respuesta, propaga `redirect`/`notFound` de Next. |
| `serialize.ts`  | `serialize`, `Serialized`              | Convierte respuestas server → client: `Date` a ISO, omite `_id`/`__v`/`password`.                    |
| `validate.ts`   | `validate(schema, data)`               | Valida con zod, devuelve tupla `[Exception \| null, data]`. Loguea en dev.                           |

### `src/constants/`

| Archivo            | Exporta                                  | Notas                                                  |
| ------------------ | ---------------------------------------- | ------------------------------------------------------ |
| `enviroments.ts`   | `NODE_ENV`, `APP_NAME`                   | Únicas referencias a `process.env` permitidas.         |
| `index.ts`         | `SESSION_STORAGE`, `SESSION_EXPIRES_IN`  | Constantes derivadas/calculadas.                       |

Si necesitás una nueva env var, agregala en `enviroments.ts` exportada como constante. No leas `process.env` desde otros lados.

### `src/types/global.d.ts`

Reservado para declaraciones ambient futuras (`declare global { ... }`, `declare module "..." { ... }`). Hoy está vacío.

Los enums de dominio NO viven acá — se importan explícitamente desde el archivo co-located con su consumidor primario:

- `ExceptionCode` → `src/services/exception.ts` — `import { ExceptionCode, Exception } from "@/services/exception";`
- `DBCollection` → `src/modules/database/index.ts` — `import { DBCollection } from "@/modules/database";`

Razón: las declaraciones ambient de enums (`declare enum`) no emiten valores en runtime; los lookups por bracket (`ExceptionCode[error.code as keyof typeof ExceptionCode]`) fallan silenciosamente. Co-locating el enum real con su consumidor garantiza el emit y deja el símbolo donde se usa.

### `src/proxy.ts` (Next 16 — antes `middleware.ts`)

Archivo de proxy de Next 16. Reemplaza al `middleware.ts` deprecado de Next ≤15.

- **Export name:** `proxy` (named export). No usar `middleware` ni `default`.
- **Runtime:** Node.js por default. **NO exportar `runtime`** — Next 16 lanza error si lo hacés
  (verificable en `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md:215-225`).
- **No importar nativos pesados:** `@node-rs/argon2`, `bcrypt`, `sharp` y similares NUNCA acá.
  El proxy corre en cada request — pagás latencia. Cookie/JWT signature verification (jose) sí está OK
  cuando la lógica lo requiera. Auth real (verify password) vive en server actions.
- **Hoy:** pass-through (`return NextResponse.next();`). Phase 3 (i18n) y Phase 5 (correlation-id)
  agregan lógica activa cuando aterricen.

---

## Patrones obligatorios

### Server actions y queries: `safe + Exception + Logger + validate`

Todo handler server-side sigue exactamente este esqueleto:

```ts
"use server";
import { Exception } from "@/services/exception";
import { Logger } from "@/services/logger";
import { safe } from "@/services/safe";
import { validate } from "@/services/validate";
import { authorization } from "@/modules/session/server/queries";
import { CreateTaskBody } from "./validator";

const logger = new Logger("tasks/actions");

export const createTask = safe(async (body: CreateTaskBody) => {
    try {
        // 1. Auth gate (si requiere usuario autenticado)
        const [authError, auth] = await authorization();
        if (authError) throw authError;
        if (!auth) throw new Exception("UNAUTHORIZED", 401, { message: "auth.unauthorized" });

        // 2. Validación
        const [error, data] = await validate(CreateTaskBody, body);
        if (error) throw error;

        // 3. Lógica

        return data;
    } catch (error) {
        if (Exception.isException(error)) throw error;
        logger.error("unexpected error in create task", error);
        throw new Exception();
    }
});
```

Reglas inviolables:
- `safe(...)` envuelve siempre la función. Devuelve tupla `[error, data]` al consumidor.
- Auth gate antes que cualquier otra cosa cuando aplica.
- `validate(Schema, body)` para inputs.
- Logger por archivo: `new Logger("modulo/archivo")`.
- Errores de negocio → `new Exception(code, status, { message: "i18n.key" })`. El `code` debe existir en `ExceptionCode` (`src/services/exception.ts` — co-located con la clase `Exception`).
- Catch final: re-throw si es `Exception` conocida, sino logueá y wrap en `new Exception()` genérica.

### Estado cliente con Zustand

No hay store global. Cada módulo crea su store con `createStore` + Context Provider montado por el módulo. Detalles, ejemplos y nombres de archivos están en [src/modules/AGENTS.md](src/modules/AGENTS.md).

### Validación con Zod

- Schemas en `server/validator.ts` de cada módulo.
- Schema y tipo se exportan con **el mismo nombre**, el tipo usa `z.input`:
    ```ts
    export const SignInBody = z.object({ email: z.email("auth.email.required") });
    export type SignInBody = z.input<typeof SignInBody>;
    ```
- Mensajes = claves i18n (`"auth.email.required"`), nunca strings finales.

### i18n (next-intl 4, cookie-based)

El módulo `src/modules/intl/` es infra (mirror de `database/` y `session/`). Provee resolución de locale, traducción client-side, formatters locale-aware, y hooks que bindean el locale activo automáticamente.

**Structure (TODO i18n vive bajo el módulo):**

```
src/modules/intl/
├── request.ts                 # next-intl entry point (createNextIntlPlugin apunta acá)
├── locales/                   # catálogos de traducción
│   ├── en.json
│   └── es.json
├── server/                    # getLocale, getUserLocale, setLocale, validator
├── components/                # <LocaleSwitcher /> y componentes futuros
├── hooks/                     # useTypedLocale + useFormat* hooks
├── helpers/                   # matchAcceptLanguage + 11 formatters puros
├── constants/                 # SUPPORTED_LOCALES, DEFAULT_LOCALE
├── types/                     # SupportedLocale literal union
└── index.ts                   # barrel público
```

Convención del template: **NO existe `src/i18n/`** (la default convention de next-intl). Consolidado bajo el módulo para que toda la i18n viva en un único lugar — pago en custom path via `createNextIntlPlugin("./src/modules/intl/request.ts")`.

**Resolution order** (priority alto→bajo):
1. `getUserLocale()` — preferencia stored en `user.locale` (session activa)
2. Cookie `${APP_NAME}:locale` — preferencia persistida del browser
3. `Accept-Language` header — matcher hand-rolled (`matchAcceptLanguage`)
4. `DEFAULT_LOCALE` (`"en"`)

**Cookie:** `${APP_NAME}:locale`, TTL 1 año, sameSite lax, httpOnly false, secure en prod, path /. Constants en `@/constants` (`LOCALE_COOKIE`, `LOCALE_COOKIE_MAX_AGE`).

**Locales soportados:** `en`, `es` (constants en `src/modules/intl/constants/locales.ts`). Sumar uno requiere: (1) agregar a `SUPPORTED_LOCALES`, (2) crear `src/modules/intl/locales/<locale>.json` con la misma shape que `en.json`.

**Convenciones de traducción:**

- **Zod messages = i18n keys** (`"auth.email.required"`, `"errors.internal"`). NUNCA strings finales al usuario.
- **`validate()` devuelve `details.fields: Record<string, string>`** con dot-path keys (`"email"`, `"user.address.street"`) y values = i18n keys. El frontend resuelve con `useTranslations()`.
- **NO traducir server-side** antes de devolver al cliente. Las keys quedan crudas; el client renderea con i18n.
- **`services/` NO importa de `modules/intl/`** — eslint-plugin-boundaries lo bloquea. Si necesitás traducir en services, devolvé la key cruda y deja que el caller traduzca.

**Patterns — Server:**

- Translations: `import { getTranslations } from "next-intl/server"; const t = await getTranslations("auth")`
- Locale resolution: `import { getLocale } from "@/modules/intl/server/queries"`
- Formatters puros: `import { formatCurrency, formatDate } from "@/modules/intl"; formatCurrency(value, "USD", locale)`

**Patterns — Client:**

- Translations: `import { useTranslations } from "next-intl"; const t = useTranslations("auth")`
- Locale tipado: `import { useTypedLocale } from "@/modules/intl"; const locale = useTypedLocale()` ← devuelve `SupportedLocale`, no `string`
- **Format hooks** (locale bindeado auto): `import { useFormatCurrency } from "@/modules/intl"; const fc = useFormatCurrency(); fc(99.95, "USD")`
- Change locale: `import { setLocale } from "@/modules/intl"` (server action — invalida cache via `revalidatePath("/", "layout")`)

**Formatters disponibles (11 helpers puros + 11 hooks):**

| Function | Hook | Ejemplo |
|---|---|---|
| `formatNumber` | `useFormatNumber` | `1234567 → "1,234,567"` |
| `formatCurrency` | `useFormatCurrency` | `99.95, "USD" → "$99.95"` |
| `formatPercent` | `useFormatPercent` | `0.125 → "12.5%"` |
| `formatCompact` | `useFormatCompact` | `1234567 → "1.2M"` |
| `formatUnit` | `useFormatUnit` | `15, "kilometer" → "15 km"` |
| `formatByte` | `useFormatByte` | `2_500_000 → "2.5 MB"` |
| `formatDate` | `useFormatDate` | medium style |
| `formatTime` | `useFormatTime` | short style |
| `formatDateTime` | `useFormatDateTime` | medium + short |
| `formatRelativeTime` | `useFormatRelativeTime` | `date → "hace 3 días"` (auto-calc) |
| `formatList` | `useFormatList` | `["A","B","C"] → "A, B y C"` |

Helpers puros aceptan `locale` como parámetro explícito (server / utility code). Hooks bindean al provider activo (client components).

**Anti-patterns:**

- ❌ Traducir server-side en validate(): rompe boundary, complica testing
- ❌ Hardcodear strings UI en componentes: usá `t("namespace.key")`
- ❌ Mount manual de `<NextIntlClientProvider>` fuera de `src/app/layout.tsx`
- ❌ Importar `next-intl` desde `src/services/*`
- ❌ Catalogos con secrets/PII/internal codes (`locales/*.json` es public)
- ❌ Usar `useLocale() as SupportedLocale` cast — preferí `useTypedLocale()`

**Turbopack HMR caveat (D-51):** next.js issue #91768 (abierta 2026-03-21) hace que solo la primera edición a `locales/*.json` triggee HMR en dev mode. Workaround: `bun dev --turbo=false` (o `next dev --webpack`) para hot-reload completo de catalogos. Production build no afectado. Cuando Next 16 / next-intl resuelvan el issue, removerse el workaround.

**Type-safety:** `src/types/intl.d.ts` augmenta `IntlMessages` con `typeof messagesEn`. `useTranslations("auth.email").t("required")` autocompleta + valida en compile time.

### Theming (CSS vars + Tailwind 4)

El módulo `src/modules/theme/` es infra (mirror de `database/`, `session/`, `intl/`). Provee resolución del modo activo (`light | dark | system`), persistencia vía cookie, sync opportunístico con `db.Users.preferences.theme`, y un `<ThemeScript />` que resuelve `system` antes del primer paint para evitar el flash blanco en SSR con dark.

**Sistema de tokens:** todos los tokens viven en `src/app/globals.scss` dentro de un bloque `@theme { ... }` (Tailwind 4 es CSS-first, **NO existe `tailwind.config.{js,ts,mjs}`**). El stylesheet global se preprocesa con Sass — `sass` está listado como devDependency y Next 16 detecta el loader automáticamente; Tailwind 4 (`@import "tailwindcss";` + `@theme`) y las at-rules transitan opacas a través del Sass loader sin cambios.

**`@theme` plano, NUNCA `@theme inline`:** `inline` hornea el valor resuelto en la utilidad generada (`.bg-card{background-color:#fff}`, `.bg-primary{...var(--color-primary-600)}`), lo que rompe el dark mode runtime — los overrides `[data-theme="dark"]` de `--color-*` no surten efecto porque la utilidad no referencia la var. Con `@theme` plano la utilidad emite `background-color: var(--color-card)`, así los overrides cascadean en root y en subárboles anidados. Regla: cualquier token que deba cambiar por tema va en `@theme` sin `inline`.

**Documentación inline mínima:** el archivo `src/app/globals.scss` deliberadamente lleva comentarios cortos de una línea por sección (`/* Brand primary */`, `/* Foreground anchors */`, `/* Surface flat. Light defaults */`), sin párrafos de rationale embebidos. El parser interno del Tailwind CSS IntelliSense (vscode-tailwindcss 0.14.x) desincroniza dentro de comentarios `/* … */` multilinea que contienen ciertos patrones (paréntesis con `:`, `oklch(L C H)`, backticks con selectores) y emite falsos `css-lcurlyexpected` en cascada. El rationale completo (naming, contrast rule, dark-mode strategy, anti-patterns, D-NN refs) vive en esta subsección de AGENTS.md — esta es la fuente canónica que los agentes y consumidores deben leer antes de tocar el stylesheet. Cualquier comentario nuevo en `globals.scss` se mantiene en una sola línea sin esos patrones.

Naming:

- Brand scale `50..950` para `primary`, `secondary`, `accent` (paleta multinivel).
- Flat para feedback (`success`, `warning`, `danger`, `info`) + sus `*-foreground`. Convención: **`danger`** — evitamos el alias destructive de shadcn/Radix.
- Flat para surface: `background`/`foreground` (par con contraste), más `base`, `surface`, `muted`, `skeleton`, `divider`. Estos son los ÚNICOS tokens de surface — **no existen** `border`, `ring`, `card`, `popover`, `muted-foreground` (usar `divider` para bordes/rings, `base`/`surface` para cards/popovers, `foreground/70` para texto atenuado). El backdrop de overlays usa `--color-dark` con opacidad (coherente en light+dark), nunca `bg-black`.
- Color format: **`oklch(L C H)`** — Tailwind 4 idiomatic, percepción uniforme + gama amplia.

**Foreground anchors:** el bloque `@theme` declara dos colores planos extra — `--color-light` (near-white, `oklch(0.98 0 0)`) y `--color-dark` (near-black, `oklch(0.15 0.02 250)`) — que son **las únicas dos fuentes válidas** para cualquier `--color-<brand>-foreground` (primary/secondary/accent). La elección es **contrast-driven** contra el stop activo del alias: si el brand alias activo es oscuro (mid-dark L), su foreground = `var(--color-light)`; si es claro (mid-light L), su foreground = `var(--color-dark)`. Ejemplo trabajado: en light theme `--color-primary` apunta a `--color-primary-600` (mid-dark) → `--color-primary-foreground: var(--color-light)`. En dark theme `--color-primary` apunta a `--color-primary-400` (mid-light) → `--color-primary-foreground: var(--color-dark)`. Misma lógica para secondary y accent. **NUNCA** derivar el foreground del propio scale (`var(--color-<brand>-50)`) — falla a contraste cuando el alias también se sienta en un stop claro (D-G04). Source of truth: `src/app/globals.scss`, bloque `@theme` + ambos `[data-theme="..."]`.

**Dark mode strategy — CSS-first, sin script pre-paint.** El dark mode se resuelve enteramente en CSS:

1. `[data-theme="dark"]` en `<html>` overridea con los dark tokens. Selector explícito para preferencia "light"/"dark".
2. `@media (prefers-color-scheme: dark)` GATED por `:root:not([data-theme])` aplica los dark tokens cuando el server omite el attr (caso `theme === "system"`). El gate evita que el media query pise la preferencia explícita del usuario.
3. `color-scheme: light | dark | light dark` se declara en cada root selector para que el browser pinte UI nativo (scrollbars, autofill, form controls) acorde al tema activo.

**NO clase `.dark`** — choca con el patrón canónico Tailwind 4. **NO inline `<script>` pre-paint** — fue parte del template anterior, retirado: el script mutaba `data-theme` y `style.colorScheme` antes de la hidratación → causaba hydration mismatch en cada render y obligaba a `suppressHydrationWarning` (anti-patrón que silencia mismatches reales en `<html>`). CSS resuelve "system" nativamente sin costar JS en el critical path y sin warnings que enmascarar. **NO `suppressHydrationWarning` en `<html>`** salvo casos donde la divergencia server↔client es genuina e inevitable (ej. `formatRelativeTime` que computa "hace 1s" en server y "hace 3s" en client).

**Cookie:** nombre `${APP_NAME}:theme` (constante `THEME_STORAGE` en `@/constants`), valores `"light" | "dark" | "system"`, TTL 1 año (`THEME_STORAGE_MAX_AGE = 60 * 60 * 24 * 365`), attrs `{ httpOnly: true, sameSite: "lax", secure: NODE_ENV === "production", path: "/" }`. La cookie se lee solo server-side (vía `cookies()` de Next 16 en `getTheme()`); el client recibe el theme resuelto como prop del `ThemeProvider` y no toca `document.cookie`. `httpOnly: true` corta una clase de XSS token-stealing aunque el value sea un enum cerrado.

**Resolution order** (priority alto→bajo):

1. `getUserTheme()` — `user.preferences.theme` (session activa)
2. Cookie `${APP_NAME}:theme`
3. `DEFAULT_THEME` (`"system"`) — el browser resuelve a `light`/`dark` via `matchMedia("(prefers-color-scheme: dark)")`

**SSR pattern (`src/app/layout.tsx`):**

```tsx
const theme = await getTheme();
return (
    <html data-theme={theme !== "system" ? theme : undefined}>
        <body>{children}</body>
    </html>
);
```

- Cuando `theme === "light"`/`"dark"`, el server emite `data-theme="X"` → CSS aplica los tokens correspondientes desde el primer paint.
- Cuando `theme === "system"`, el attr se **omite** → CSS `@media (prefers-color-scheme: dark)` (gated por `:root:not([data-theme])` en `globals.scss`) resuelve el modo desde la preferencia del browser, también en el primer paint.
- **Cero JS en el critical path. Cero hydration mismatch.** Server y client renderean exactamente lo mismo. El `ThemeProvider` client-side mantiene el sync con `matchMedia` para cambios en vivo de la preferencia del OS cuando `theme === "system"` (D-38), y para el `setTheme` optimista del toggle. Ninguno de esos effects corre pre-hidratación.

**Patterns — Server:**

- Resolution: `import { getTheme, getUserTheme, getRequestTheme } from "@/modules/theme"`
- Mutation: `import { setTheme } from "@/modules/theme"` — server action: validate → cookie write → opportunistic `db.Users.findOneAndUpdate({ uid }, { "preferences.theme": data.theme })` (dot-notation) → `revalidatePath("/", "layout")`.

**Patterns — Client:**

- Hook: `import { useTheme } from "@/modules/theme"` → devuelve `{ theme, resolvedTheme, systemTheme, setTheme }` (provider-bound, optimistic + rollback).
- Toggle: `import { ThemeToggle } from "@/modules/theme"` — `<select>` mínimo que consume `useTheme` + `useTranslations("settings.theme")`. Wrap visual diferido a Phase 6 UI primitives.

**DBUser shape:** `preferences?: { locale?: SupportedLocale; theme?: ThemeMode }` subdoc Mongo-idiomatic (con `_id: false` en el schema). **NO usar shape flat** `user.locale` / `user.theme` — invertiría la convención y rompería composición. Las writes en `setLocale` y `setTheme` usan **dot-notation** (`"preferences.locale"`, `"preferences.theme"`) para evitar clobbering atómico entre sibling fields (un `setTheme` concurrente NO debe pisar `preferences.locale`).

**i18n keys:** `errors.theme_invalid` (zod) y `settings.theme.{title,light,dark,system}` (toggle) viven en ambos catalogs. Type-safety vía `src/types/intl.d.ts` aplica automáticamente — `useTranslations("settings.theme").t("light")` autocompleta.

**Anti-patterns:**

- ❌ Crear `tailwind.config.{js,ts,mjs}` — Tailwind 4 es CSS-first, los tokens viven en `@theme`.
- ❌ Usar `@theme inline` para tokens que cambian por tema — hornea literales en las utilidades y rompe los overrides `[data-theme]`. Usar `@theme` plano.
- ❌ Instalar `next-themes` — el módulo `theme` cubre el caso con cero vendor lock-in.
- ❌ Usar clase `.dark` para dark mode — el selector canónico del template es `[data-theme="dark"]`.
- ❌ Reintroducir un inline `<script>` pre-paint para resolver el tema — fue retirado del template porque mutaba `data-theme`/`style.colorScheme` antes de hidratar y forzaba `suppressHydrationWarning`. CSS `@media (prefers-color-scheme: dark)` resuelve `system` nativamente sin JS.
- ❌ Agregar `suppressHydrationWarning` a `<html>` o `<body>` "para silenciar warnings" — silencia mismatches reales que indican bugs. La flag solo es válida cuando la divergencia server↔client es **genuina e inevitable** (ej. `formatRelativeTime` que computa "hace 1s" en server y "hace 3s" en client; valores derivados de `Date.now()`/`Math.random()`). Para esos casos, aplicarla en el nodo más profundo posible — nunca en `<html>` salvo que el caller sea explícitamente eso.
- ❌ Leer `process.env` fuera de `src/constants/environments.ts` — `THEME_STORAGE` se importa desde `@/constants`.
- ❌ Reemplazar el subdoc `preferences` completo (`{ preferences: { theme: "dark" } }`) — clobberea sibling fields. SIEMPRE dot-notation atómica.
- ❌ Settear `data-theme="system"` en `<html>` — la convención es omitir el attr cuando es `system` para que el CSS `@media` lo resuelva.
- ❌ Definir `--color-<brand>-foreground` como `var(--color-<brand>-50)` o cualquier stop de la propia escala brand — el foreground debe venir de `--color-light` / `--color-dark` por contraste (D-G04). La excepción es feedback flat (`success`/`warning`/`danger`/`info`) que conserva sus pares `*-foreground` definidos directamente en oklch.

### UI Primitives (`src/components/` + `src/modules/toast/`)

Phase 6 materializó el substrate de styling que consumen todos los primitives. La fuente de verdad es esta sección; `globals.scss` lleva solo una línea de comentario por sección.

**Cuatro familias de tokens** (D-23, placeholder-style — estructura locked, valores swappables por el proyecto consumidor):

- **radii** — `--radius-{sm,md,lg,xl,full}` (6px / 8px / 12px / 16px / 9999px). Controlan border-radius de todos los primitives.
- **spacing** — `--spacing-{xs,sm,md,lg,xl,2xl,3xl}` (4px → 64px, escala de 8 puntos). Semántica: `xs` = icon gaps; `sm` = badges/compact; `md` = default element; `lg/xl` = section/modal; `2xl/3xl` = layout/showcase.
- **typography** — `--text-{body,label,heading,display}` (16px / 14px / 20px / 28px) + `--font-weight-{regular,medium,semibold}` (400 / 500 / 600). Decisión Dimension-4 resuelta: ver párrafo de pesos abajo.
- **motion** — `--duration-{fast,base,slow}` (120ms / 200ms / 320ms) + `--ease-{standard,emphasized}`. Todos los overlays, toasts y skeletons consumen estos tokens; se zeroan bajo `prefers-reduced-motion` (D-05).
- **elevation** (D-23 discretion) — `--shadow-{sm,md,lg}`. Para Popover / Menu / Modal / Toast lift y Card hover.

**Decisión de pesos tipográficos (Dimension-4 FLAG resuelto):** tres pesos en uso activo, no dos. `--font-weight-regular` (400) es el peso estructural de body copy; `--font-weight-semibold` (600) es el peso estructural de headings y display. `--font-weight-medium` (500) está formalmente sancionado como un tercer peso **reservado exclusivamente para dense control labels**: Button/Link/Tabs/Menu item labels, Badge, Kbd — contextos donde 400 queda débil y 600 queda demasiado heavy en labels cortos de 12-14px. No es un peso libre de uso general; cualquier nuevo uso de 500 fuera de ese conjunto de controls debe justificarse aquí. Colapsar Label/Badge/Kbd a 400 (opción alternativa) fue descartado porque en la escala de 14px/12px la diferencia de legibilidad entre 400 y 500 es visible y el dueño priorizó polish moderno.

**Capa de color por-variante — por qué CSS vars, no compoundVariants (D-09):** los primitivos exponen dos ejes ortogonales `variant` (base `solid/soft/outline/glass`, con extensiones por primitive: Button `text`, Badge `dot`, Breadcrumb `link`) y `color` (neutral/primary/secondary/accent/success/warning/danger/info). Con `compoundVariants` de CVA eso sería ~5×8 entradas por primitive, y agregar un color nuevo requeriría tocar cada variant en cada primitive. La solución: el prop `color` establece tres CSS custom props semánticas — `--ui-bg`, `--ui-fg`, `--ui-divider` — apuntando al token oklch correcto; el prop `variant` consume esas vars. El resultado es una matriz lineal: agregar un color = una clase `.color-<name>` en `globals.scss`; agregar una variant = un nuevo bloque CVA por primitive. Los selectores `.color-{neutral,primary,secondary,accent,success,warning,danger,info}` viven en `globals.scss` y re-apuntan `--ui-bg/fg/divider` a los roles oklch correctos. El focus-visible ring toma `--ui-divider` (ring del color activo del componente, uniforme en todos los focusables, D-20) — **no existe** `--color-ring` ni `--ui-ring`.

**Contrato común de props (D-20) — molde que TODOS los primitives deben replicar exactamente:**

- Props extienden el elemento nativo: `ComponentProps<"button"> & { variant?: ...; size?: ...; color?: ... }`.
- **`ref` como prop** (React 19 — no usar `forwardRef`). El React Compiler maneja memoización; no agregar `useMemo`/`useCallback` manualmente.
- `...props` spread en el root element (aria-label, data-*, handlers pasan solos al DOM).
- `className` se mergea con `cn(xxxVariants({ variant, size }), color && \`color-${color}\`, className)` — el override del consumidor gana vía tailwind-merge.
- **Focus-visible ring** parejo en todos los focusables vía `--ui-divider` (ring del color activo; no redefinir por primitive).

**RSC vs client component (D-21):** solo los primitives interactivos llevan `"use client"` (Button, Link, Modal/Dialog/Sheet/Popover, Tooltip, Menu/Dropdown, Tabs, Pagination, Toast). Los presentacionales son Server Components (Card, Badge, Skeleton, Spinner, Alert, EmptyState, Kbd, Avatar, Breadcrumb). Esto minimiza bundle JS (prioridad "siempre liviano").

**Regla de iconos (D-24):** `lucide-react` con named imports directos (`import { X } from "lucide-react"`). Un registry dinámico `name → componente` es prohibido — mete los ~1500 iconos al bundle. Si se crea un `<Icon/>` wrapper, recibe el componente de icono como prop (sizing/currentColor consistente), nunca un string de lookup.

**Estructura de componentes (folder-per-primitive, D-16) — TODOS los componentes replican exactamente estos archivos:**

```
{name}/
├── {name}.tsx          # componente(s); sub-componentes = {name}-{parte}.tsx
├── variants.ts         # CVA (class-variance-authority) + defaultVariants. NUNCA {name}.variants.ts
├── types.ts            # aliases compartidos: {Name}Color / {Name}Variant / {Name}Size (derivados de @/types/ui)
├── index.ts            # re-export público (componentes + types + variants)
├── helpers.ts          # opcional: funciones puras que usan los componentes
└── store.ts            # opcional: Context + estado para hijos (patrón de tabs/table)
```

- `variants.ts` importa sus type aliases desde `./types` (no re-declara `{Name}Variant` inline en el `.tsx`).
- Los `{Name}Props` (que extienden el elemento nativo) viven en el `.tsx` del componente; los aliases de ejes (`Color/Variant/Size`) viven en `types.ts`.
- Componentes sin ejes color/variant/size (Skeleton, Kbd, EmptyState, y los passthrough de Base UI) pueden omitir `types.ts`/`variants.ts`.
- **NO existe `src/components/_lib/`** — las superficies compartidas (overlay solid/soft/outline/glass de Dialog/Dropdown/Popover/Sheet) se definen como CVA en el `variants.ts` de cada componente. Duplicación deliberada > acoplamiento cruzado.
- Import por sub-path (`@/components/button`) — sin barrel monolítico `@/components` (D-17, tree-shaking).
- Consumidores externos importan tipos desde el barrel (`@/components/button`), nunca desde la ruta profunda (`@/components/button/button`).
- Compound components = flat named exports (`CardHeader`, no `<Card.Header>`) (D-18).

**Módulo toast (`src/modules/toast/`):** quinto módulo de infra. Registrado en `eslint.config.mjs` `boundaries/elements` ANTES del catch-all domain. Estructura mirror de `theme/`/`session/`/`intl/`: `components/`, `hooks/`, `constants/`, `types/`, `index.ts`. Construido sobre el Toast primitive de Base UI (`@base-ui/react`) envuelto detrás de `@/modules/toast/` — mismo principio de lock-in detrás de adapter que D-01. `<ToastProvider>` se monta en root layout; `useToast()` consume vía Context y lanza error si se usa fuera del provider. Ver `src/modules/AGENTS.md` para la estructura interna.

**Anti-patterns:**

- ❌ Usar `compoundVariants` para cruzar variant × color — el cruce es lineal vía `--ui-*` CSS vars.
- ❌ Agregar `useMemo`/`useCallback` manualmente en primitives — el React Compiler lo hace.
- ❌ Usar `forwardRef` — React 19 acepta `ref` como prop directa.
- ❌ Usar `--font-weight-medium` (500) fuera del conjunto de control labels — peso reservado, no de uso general.
- ❌ Crear barrel `@/components/index.ts` — rompe tree-shaking. Import por sub-path siempre.
- ❌ Importar Base UI o lucide directamente en páginas/módulos — siempre a través de `@/components/*`.
- ❌ Usar `ring-ring` / `--color-ring` / `--ui-ring` — no existen; el focus ring viene de `ring-(--ui-divider)`.
- ❌ Nombrar el archivo de variantes `{name}.variants.ts` — el nombre canónico es `variants.ts`.
- ❌ Crear `src/components/_lib/` o cualquier módulo de estilos compartido entre primitives — cada componente owns sus variantes.
- ❌ Declarar los aliases `{Name}Color/Variant/Size` inline en el `.tsx` — viven en `types.ts`.

### Forms (Zustand reactivo + Zod)

`src/modules/forms/` es un motor de reactive-forms (estilo Angular Reactive Forms: control/objeto/array sobre Zustand vanilla) refinado en Phase 7 a partir de un módulo preexistente del dueño. Es la ÚNICA fuente de los field primitives NATIVOS del template — sus cinco primitivas se exponen como `NativeInput`/`NativeTextarea`/`NativeSelect`/`NativeCheckbox`/`NativeRadio` (D-04); los nombres limpios (`Input`, `Textarea`, `Select`, `Checkbox`, `Radio`) están reservados a los wrappers estilizados que SÍ viven en `src/components/forms/` (D-02) y se apoyan en las nativas por debajo.

**API real (D-01/D-34) — el ROADMAP original describía una API imaginada (`createFormStore`/`FormProvider`/`useFormField`) que NUNCA se implementó, y el redesign Zod-native (D-26..D-34) supersede la API v1 (`fields`/`initial`/`parse`/`useAsyncFieldValidation`). Gana el código real:**

- `useFormObject(schema)` — formulario completo (objeto). Acepta **solo** un `ZodObject` (bound `S extends ZodObject`, D-27): deriva un control por campo iterando `schema.shape` — cada valor del shape ya ES el Zod schema del campo. Infiere `T` via `z.infer<S>` sin anotación en el call-site. Devuelve `FormObjectControl<T>` (`.value`, `.store`, `.markAllAsTouched()`, etc.). **NO** acepta opciones `initial`/`fields` (D-30 las eliminó) — el valor inicial vive en `.default()` del schema y el override de un campo es simplemente escribir su Zod schema en el shape.
- `useFormControl(schema, opt)` — campo individual, standalone o dentro de un `<Form>` (resuelto por `opt.name` + contexto). Acepta **solo** un Zod schema escalar directo (bound `S extends ZodType<any>`, D-27), sin opción `fields`/`initial`. `opt` conserva `name`/`control`.
- `useFormArray(schema)` — array de items. Acepta **solo** un `ZodArray` (bound `S extends ZodArray<ZodType>`, D-27); pasa `schema.element` directo al motor. **NO** acepta un segundo parámetro `opt` (revierte D-30, Phase 07.1 SC1) — el prellenado runtime del array se declara exclusivamente vía `.default([...])` a NIVEL ARRAY sobre el propio schema (`useFormArray(Schema.default(items))`), espejando exactamente cómo `useFormObject` prellena vía `Schema.default(editData)` a nivel objeto (D-35). De los tres hooks raíz, sólo `useFormControl(schema, opt)` conserva `opt` — es el único resuelto por contexto o por un controller externo, nunca construye siempre su propio store.
- `<Form store action onSuccess onError resetOnSuccess formData>` — orquestador. **SIN prop `schema`** (D-32): el `ZodObject` original vive en el store creado por `useFormObject` (`store.getState().zodSchema`) y de ahí lo lee el gate de submit — schema single-source, sin drift.
- `<FieldError name />` — render dedicado del error i18n de un campo; las natives (`NativeInput`/`NativeTextarea`/etc.) quedan input-only (D-15).

Pasar el tipo de schema incorrecto a un hook raíz (ej. `useFormObject(z.string())` o `useFormArray(z.object({}))`) es **error de compilación** (D-27), no un fallo runtime — el generic bound de cada hook restringe la forma exacta.

**Superficie del barrel (D-03):** `@/modules/forms` expone el subset ergonómico — hooks (`useFormObject`/`useFormControl`/`useFormArray`), componentes (`Form`/`NativeInput`/`NativeTextarea`/`NativeSelect`/`NativeCheckbox`/`NativeRadio`/`FieldError`), tipos, y helpers (`fileSchema`, `Parsers`). También re-exporta `createObject`/`createControl`/`createArray` (`contexts/`) para el caso de composición avanzada de sub-formularios anidados (ver anti-pattern de aliasing más abajo), pero esa API imperativa de bajo nivel NO es la superficie recomendada — un consumidor normal solo necesita los hooks + `<Form>`.

**D-06 — motor conservado:** la máquina de estados reactiva (Zustand vanilla por control/objeto/array: touched/dirty/status/enable/disable/readonly) NO se reescribió en Phase 7 ni en el redesign. Zod solo reemplazó el ORIGEN de las reglas de validación, del valor inicial y de la config del campo (D-05/D-27/D-30, reemplazan la clase `Validators` y las opciones sueltas `value`/`validators`/`parse`), nunca la arquitectura de estados.

**D-19 — compliance total a AGENTS.md:** `forwardRef` → `ref` como prop (React 19); Prettier (tabs 4, semicolons, printWidth 180); `interfaces/` → `types/`; `natives/` → `components/`. Ya aplicado en el módulo real (`src/modules/forms/{types,components}/`).

**Patrón de validación:**

- Sync en change/blur (**instantáneo**): el control corre `zodSyncValidator` SOLO sobre los leaves sync del campo (ver split abajo) — feedback de formato/reglas sync sin esperar la red. `zodSyncValidator` NUNCA se aplica a un leaf async: el `safeParse` de Zod INVOCA el cuerpo del refine async (side-effect, p.ej. un server action) ANTES de tirar `$ZodAsyncError`, y eso corriendo en la construcción del control (render) está prohibido por React.
- Submit: `<Form>` corre `store.getState().zodSchema.safeParseAsync(store.getState().value)` (D-07/D-32) sobre el valor AGREGADO del objeto — es el gate REAL de submit, corre el schema COMPLETO (sync + async) sin importar el split.
- Override de un campo = escribir su Zod schema en el shape del objeto padre (D-27, supersede D-08). No existe una opción `fields` separada: cada entry del shape ES el field-schema.
- Debounce es una opción **por-campo** declarada en el `.meta({ debounce })` del leaf async (default 300ms), nunca un default global.

**Validación de nivel raíz reactiva → `formError` (07.2):** además de la validez por-campo, `useFormArray` y `useFormObject` reflejan las constraints de **nivel raíz** del schema en su `isValid`/`status` **en vivo** (no solo en el submit gate de `<Form>`): array `.min/.max/.length/.nonempty/.refine` y object `.refine/.superRefine` (cross-field, ej. `password === confirm`). El helper `getRootError(rootSchema, value)` (`functions/root-error.ts`) corre `rootSchema.safeParse(value)` y toma el primer issue de **path vacío** (`issue.path.length === 0` — los issues de elemento/campo llevan índice/clave), distilado a `ValidatorError`. Es **sync-only**: si el schema tiene un leaf async, `safeParse` tira `$ZodAsyncError` → se traga y se omite la pasada raíz (red D-28; el caso async completo lo cubre el `safeParseAsync` del submit gate). El verdicto raíz se pliega en `isValid = childrenValid && formError === null`.

El error de validación raíz se expone en el campo **`formError: ValidatorError | null`** de `FormArrayState`/`FormObjectState` — el **error de formulario general** reactivo. Se renderiza con `t(list.formError.key, list.formError.params)`, igual que `<FieldError>` con los errores de campo. La validación raíz se propaga a arrays/objetos **anidados** (D-36) a cualquier profundidad vía `materializeField`.

**El error de negocio del server (`ExceptionPrimitive`) NO vive en el store (07.2):** es un concern **local de `<Form>`**. Antes se guardaba en `FormObjectState.formError` + `setFormError` — se eliminó del store porque el store es reutilizable y agnóstico del server, mientras que el error de negocio solo lo produce y muestra `<Form>` (bridge D-13/D-16). `<Form>` lo mantiene en estado local React y lo expone por su render-prop (`children({ isSubmitting, formError })`, donde ese `formError` es `ExceptionPrimitive | null`) y el callback `onError(exception)`. Hay dos `formError` de scopes distintos y sin colisión: el del **store** (validación raíz, `ValidatorError`) y el de la **render-prop de `<Form>`** (negocio, `ExceptionPrimitive`).

**Split sync/async via intersección (D-28 revisado) — `getFieldConfig(schema)`:** el motor deriva TODA la config del control de un único Zod schema y **separa** validación sync (instantánea) de async (debounced) cuando el campo se compone como intersección:

```ts
// ✅ email: formato sync (INSTANTÁNEO) + email-taken async (DEBOUNCED), SEPARADOS
email: z
    .email("auth.email.required")                         // leaf SYNC → valida al toque
    .and(
        z
            .string()
            .refine(async (v) => await isFree(v), "auth.email.taken")
            .meta({ async: true, debounce: 400 }),        // leaf ASYNC marcado → debounced
    )
    .default(""),                                          // valor inicial (envuelve la intersección)
```

- El motor **aplana recursivamente** la intersección (`.and()` es left-asociativo y anidable: `a.and(b.and(c))` → `[a, b, c]`) y **clasifica cada leaf por su marcador `.meta({ async: true })`** — clasificación side-effect-free (sólo lee `.meta()`, nunca ejecuta). Leaves sin marca → `validators` (sync, instantáneo); marcados → `asyncValidators` (debounced). Soporta cualquier anidamiento; la posición NO importa.
- `.meta({ async?, debounce?, disabled?, readonly?, indeterminate? })` transporta metadata no-validación. `async: true` en un leaf lo marca async; `debounce` fija su delay (ms, default 300). `disabled`/`readonly`/`indeterminate` (a nivel campo) alimentan los flags iniciales del control.
- **Red de seguridad D-29:** un `.refine(async …)` SUELTO (sin marcar, sin `.and()`) se auto-promueve a **async-only** en runtime (detección `probeIsAsync` via `$ZodAsyncError`) + `logger.warn`. OJO: la detección INVOCA el refine una vez (Zod corre el predicado async antes de tirar) — un async no declarado paga ese side-effect; componerlo como `sync.and(asyncLeaf.meta({ async: true }))` lo evita Y le da feedback sync instantáneo.

⚠️ **GOTCHA de `.meta()` en el leaf:** `.meta({...})` debe ser la ÚLTIMA llamada del leaf async (después de `.refine(...)`), antes de intersectar. El `.default(...)` va sobre la intersección completa (el motor lo desenvuelve via `unwrapToCore` para introspeccionar los leaves). NO encadenar `.meta()` después de un `.default()`/`.refine()` posterior — producen un wrapper nuevo que no hereda el meta interno.

**Valores iniciales y transform (D-30/D-31):** el valor inicial de un control se declara con `.default(value)` nativo de Zod — el motor introspecciona `_zod.def.type === "default"` y resuelve el default via `schema.parse(undefined)`. Sin `.default()`, el campo arranca en `null` (el "vacío type-apropiado" consistente con `T | null`). El transform de valor usa Zod nativo output-time (`.transform()`/`.coerce`): el control guarda el input **crudo**, el output transformado solo se usa en el submit gate de `<Form>` (`safeParseAsync`). El masking en vivo (imask, dentro de `NativeInput`) sigue siendo un concern separado, sin cambios (D-31 no toca el masking).

**Prellenado a nivel objeto/array — modo edición (D-35):** además del `.default()` por-campo, `useFormObject` acepta un `ZodObject` envuelto en `.default({...})` a nivel objeto (`useFormObject(Schema.default(editData))`) y `useFormArray` un `ZodArray.default([...])`. El default a nivel objeto/array tiene **jerarquía SUPERIOR** al `.default()` por-campo: cada `defaults[path]` siembra el control; los campos ausentes caen a su propio `.default()`. El motor extrae el default via `_zod.def.defaultValue` **sin parsear** (no dispara validación async del inner en construcción). El submit gate usa el `ZodObject` desenvuelto (no el wrapper `.default()`). Nota de tipos: el `.default()` de Zod tipa el valor **completo**; para prellenados parciales el runtime cae al per-field default por campo ausente, pero el call-site necesita el objeto completo o un cast.

**`<Form>` — uso y tipado (D-32/D-33):**

```tsx
const form = useFormObject(SignInBody); // SignInBody: ZodObject
// ...
<Form store={form.store} action={signIn}>
    <Input name="email" />
    <FieldError name="email" />
    <Input name="password" type="password" />
    <FieldError name="password" />
</Form>
```

`action` se tipa condicional sobre el flag `formData` via `FormAction<T, FD, R>` (`NoInfer<T>` ancla `T` exclusivamente al `store`): `(data: T) => ...` cuando `formData` es `false`/omitido, `(data: FormData) => ...` cuando es `true`. Ya NO hace falta ningún cast externo tipo `asFormAction` que el showcase de v1 tuvo que introducir.

**Inferencia del resultado del `action` → `onSuccess` (D-37):** el dato de éxito de la tupla `[error, R]` que devuelve el `action` se **infiere** como `R` y fluye tipado a `onSuccess(data: R)`. Ej: si `action` devuelve `Promise<[ExceptionPrimitive | null, { id: number }]>`, entonces `onSuccess` recibe `data: { id: number }` — sin `unknown`, sin cast. Sin `action`, `R` cae a `unknown`.

**Patrón de bridge server-error (D-13/D-16):** `<Form>` hace `store.getState().zodSchema.safeParseAsync` client-side antes de llamar `action`. Si el resultado de `action` (tupla `[error, data]` de `safe()`) trae `error.details.fields` (dot-path → clave i18n, ya producido por `validate()`), `<Form>` distribuye cada `[path, key]` al control correspondiente vía `getControlByPath`. Un error SIN `fields` (de negocio, ej. `INVALID_CREDENTIALS`) queda expuesto como `formError` (slice reactivo del store) + callback `onError(exception)`. `<Form>` NUNCA importa `useToast` (D-17) — el consumidor decide si mostrar toast desde `onError`/`formError`. Con Zod no hace falta tabla de mapeo `{required:true} → clave` (D-12): los mensajes YA viajan como claves i18n de punta a punta.

**Validación async server-backed (D-28/D-29, FORM-04):** vive DENTRO del schema del campo, **SEPARADA** de la sync via intersección: `sync.and(z.string().refine(async (value) => await check(value), "i18n.key").meta({ async: true, debounce: N }))`. El leaf sync valida instantáneo; el leaf async marcado corre debounced. NO existe un hook dedicado (`useAsyncFieldValidation` fue ELIMINADO en D-28). El motor (mecanismo two-phase `validators`/`asyncValidators` del control) maneja debounce, cancelación con `AbortController` y last-wins; el pass async solo dispara si el shape-sync del campo ya pasó.

**Composición anidada Zod-native (D-36):** un field del shape que sea `z.object(...)` materializa un `FormObject` anidado, y uno `z.array(...)` un `FormArray` anidado — recursivo a cualquier profundidad (`z.array(z.object(...))`, objetos dentro de objetos, etc.). `getSchemaKind`/`getObjectShape`/`getArrayElement` (`functions/zod-adapter.ts`) detectan el kind tras desenvolver wrappers (`.default()`/`.optional()`/…); `materializeField` (`functions/materialize.ts`) elige `createControl`/`createObject`/`createArray`. La agregación (`getObjectState`/`getArrayState`), el sync-chain (`syncFromChild` via `parent`) y `getControlByPath` (dot-path) ya soportaban cualquier profundidad — el anidamiento sólo elige QUÉ store crear. Los campos anidados se referencian por **path punteado**: `<Input name="address.street" />`, `<Input name="tags.0" />` (resueltos por `getControlByPath` dentro de `<Form>`). El debounce de los hijos anidados se keyea por ese mismo path punteado sobre el único `Map` del hook raíz (sin hooks por nivel). Una intersección (`.and()` del split async) es **escalar**, no una estructura anidada. Un `FormArray` anidado se renderiza suscribiéndose a su store (`useStore(form.controls.tags)`) y mapeando `.controls` con `.push()`/`.remove()` (ver `profile-section.tsx` en el showcase).

**Field primitives (D-26/D-27/D-31):** `NativeInput`/`NativeTextarea`/`NativeSelect`/`NativeCheckbox`/`NativeRadio` YA NO aceptan props `validators`/`asyncValidators`/`parse`. Exponen una única prop `schema?: ZodType` (tipada al value nativo del elemento: NativeInput `string | number | readonly string[]`, NativeTextarea/NativeRadio `string`, NativeSelect `string | string[]`, NativeCheckbox `boolean`) para el caso **standalone** (sin `<Form>` circundante). Dentro de `<Form>`, basta el `name`: el control real viene del contexto (derivado del shape del objeto) y el control creado a partir de `schema ?? z.any()` se descarta. Omitir `schema` en standalone = opt-out explícito de validación (fallback `z.any()`).

**File validation (D-11):** `fileSchema({ maxSize, types, extensions })` sobre `z.file()` nativo de Zod 4. Tamaño/mime/extensión client-side es UX (feedback inmediato), NO seguridad — el contenido real (magic bytes) se valida server-side en el adapter de `UploadService` (Phase 9).

**Payload (D-22):** `<Form>` serializa por default a objeto plano (`body` de la convención `safe()`). Flag `formData` en `<Form>` para emitir `FormData` (uploads multipart) — `toFormData` (`functions/form-data.ts`) es el helper interno.

**Lifecycle post-submit (D-23):** no hay reset por default — el form conserva valores tras `onSuccess`. `resetOnSuccess` es opt-in; o el consumidor llama `form.store.getState().reset()` en su propio `onSuccess`.

**Anti-patterns:**

- ❌ Usar `Validators` — removido (D-05); todo pasa por Zod.
- ❌ Traducir server-side las claves de forms — i18n siempre client-side (`<FieldError>`/`useTranslations`), igual que el resto del template.
- ❌ `<Form>` importando `useToast` — rompe D-17 (agnosticismo de forms hacia toast).
- ❌ Pasar prop `schema` a `<Form>` — removida (D-32); el schema vive en el store creado por `useFormObject` y `<Form>` lo lee de `store.getState().zodSchema`.
- ❌ Poner un `.refine(async …)` en la MISMA cadena que las reglas sync sin separarlo via `.and()` + `.meta({ async: true })` — Zod acopla sync+async y el `safeParse` sync termina invocando el refine async (side-effect en render + sin feedback sync instantáneo). Separá siempre: `sync.and(asyncLeaf.meta({ async: true }))` (D-28).
- ❌ Encadenar `.meta(...)` en el leaf async antes de su `.refine(...)`, o después del `.default(...)` de nivel campo — el meta se pierde silenciosamente (el wrapper no lo hereda). Meta al final del leaf; `.default()` sobre la intersección (D-28/D-29).
- ❌ Pasar `initial`/`fields` a `useFormObject`/`useFormControl`/`useFormArray` — esas opciones no existen más en ninguno de los tres hooks raíz (D-30/D-27, reforzado en Phase 07.1 SC1 al quitarle el `opt` que le quedaba a `useFormArray`); usar `.default()` para el valor inicial (a nivel campo, objeto o array) y escribir el Zod schema del field directamente en el shape del objeto.
- ❌ Usar `useAsyncFieldValidation` — ELIMINADO (D-28); la validación async server-backed va dentro del schema, separada via `sync.and(asyncLeaf.meta({ async: true, debounce }))`.
- ❌ `forwardRef` en los field primitives — `ref` como prop (React 19, D-19).
- ❌ Agregar estética (color/variant/size, CVA, tokens `--ui-*`) a los field primitives en esta fase — Phase 7 los entrega headless/funcionales; la estética completa (UI-03/UI-04) se difiere a **Phase 13: Form Fields Styling** (D-18, ver Deferred Ideas de `07-CONTEXT.md`).
- ❌ Reusar un control-store ya montado en un objeto/array padre distinto sin crear uno nuevo — aliasing hazard: el segundo `parent`/`name` pisa al primero (el motor emite un `console.warn` dev-only si lo detecta).
- ❌ Usar `addValidators`/`removeValidators`/`clearValidators` (+ sus variantes async `addAsyncValidators`/`removeAsyncValidators`/`clearAsyncValidators`) — removidos en Phase 07.1 (SC5) por tener cero consumidores repo-wide. El motor interno de dos fases `validators`/`asyncValidators` (D-06) sigue intacto; sólo se eliminaron los mutadores imperativos públicos que nadie llamaba.

**Showcase (Phase 07.1):** el módulo tiene su propia ruta dev-only `/showcase/form` (separada del `/showcase` de UI primitives), con una sección por capacidad: objeto (`useFormObject`), control standalone (`useFormControl`), array con los 12 métodos de `FormArrayAction`, anidamiento (objeto+array a 3 niveles), validación async debounced, y modo edición (`.default(editData)`).

### Adapters (`src/modules/email/` + `src/modules/upload/`)

Las dos primeras infra modules de adapter pattern. La plantilla provee la interfaz tipada + un mock default; el consumer registra un adapter real desde `instrumentation.ts` (Next 16 entry point que corre antes de cualquier request). Vendor lock-in queda en código del consumer, no de la plantilla.

Patrones:

- **Consumo desde server actions/queries:**
  ```ts
  import { getEmailService } from "@/modules/email";
  import { getUploadService } from "@/modules/upload";

  await getEmailService().send({ to, template: "verify-email", data: { token, name } });
  const { url, key } = await getUploadService().put({ file: buffer, mime: "image/png", name: "avatar.png" });
  ```
- **Wire-up del consumer (`instrumentation.ts` del proyecto, NO ship en la plantilla):**
  ```ts
  export async function register() {
      if (process.env.EMAIL_DRIVER === "resend") {
          const { registerEmailDriver } = await import("@/modules/email");
          const { createResendEmailService } = await import("./adapters/resend");
          registerEmailDriver("resend", () => createResendEmailService());
      }
  }
  ```
- **Adapter implementer:** archivo nuevo en `src/modules/<adapter>/server/adapters/<vendor>.ts` del consumer. La plantilla no ship `renderTemplate` — cada adapter resuelve `template → payload` con su engine preferido (handlebars/mjml/react-email/inline). El subject lo deriva el adapter de `input.template`; el caller NO lo pasa.
- **Mocks autoregistered eagerly desde el barrel** (CONTEXT D-17). `EMAIL_DRIVER`/`UPLOAD_DRIVER` unset → fallback a `"mock"` sin warning (es el comportamiento esperado en dev).
- **Email types:** `EmailService.send` está typed por discriminated union sobre el literal `template` — Phase 8 (auth) extiende la unión con `verify-email` y `reset-password`. El `_placeholder` variant v1 es load-bearing (TS unions necesitan ≥1 variant).
- **Upload types:** `PutInput = { file: Buffer, mime, name, key? }`. Buffer porque server actions corren Node runtime y los SDKs reales (S3, Vercel Blob, UploadThing) aceptan Buffer directamente. El helper `Buffer.from(await formFile.arrayBuffer())` vive en Phase 7/9.
- **`PutInput.key` es server-side trusted.** Cuando viene de input de usuario, el server action DEBE omitirlo y dejar que `generateUploadKey(name)` autogenere — el regex sanitiza traversal chars. Para `key` proveído por el caller (admin/system), el mock confía en él. Phase 7/9 form helpers documentan esto.
- **Mock filesystem writes son dev-only.** Vercel/Lambda con FS read-only fallan con `EMAIL_SEND_FAILED`/`UPLOAD_FAILED` (424) — degraded UX visible. El consumer DEBE registrar driver real en `instrumentation.ts` antes de deployar. La plantilla NO agrega fail-loud check (consumer decisión).

Anti-patterns:

- ❌ `import { mockEmailService } from "@/modules/email/server/adapters/mock"` — siempre vía `getEmailService()`. La única excepción es `scripts/check-foundations.ts` para tests de override; comentado inline.
- ❌ Importar SDK de vendor (Resend, S3, UploadThing, Sentry, etc.) desde `src/modules/email/` o `src/modules/upload/` core. Esos imports viven en el archivo del adapter del consumer.
- ❌ Asumir filesystem writable en producción — el consumer DEBE registrar driver real.
- ❌ Re-exportar `generateUploadKey` desde el barrel sin razón — es internal del mock; consumers de S3/Blob suelen tener su propio scheme.
- ❌ Sumar nuevos métodos a `EmailService`/`UploadService` sin extender los mocks Y documentar el pattern adapter implementer.

### Observability (`Logger.onLog` + `Exception.onReport`)

Hooks pub/sub para que el consumer enchufe transports remotos (Sentry, Axiom, Datadog, etc.) sin que la plantilla mencione ningún SDK. Los hooks son static methods con un registry array internamente; dispatch es fire-and-forget con per-handler try/catch.

Patrones:

- **`Logger.onLog(handler)`** — handler estructurado `(entry: LogEntry) => void | Promise<void>`. Devuelve un unsubscribe function. Cada log entry incluye `{ level, tag, timestamp, messages, correlationId? }`.
- **`Exception.onReport(handler)`** — handler `(exception: ExceptionPrimitive, context: ExceptionReportContext) => void | Promise<void>`. Fire-and-forget desde safe()'s catch path. El context trae `{ source: "safe-catch", correlationId?, capturedAt }`.
- **Masking vs reporting decoupling (D-28/D-29 — crítico):** el cliente ve solo lo no-sensible. El handler recibe el code REAL incluso si masked. El dispatch va ANTES del masking — un `EMAIL_DRIVER_NOT_REGISTERED` (sensible, masked al cliente como `INTERNAL_SERVER_ERROR/500`) llega al handler como `EMAIL_DRIVER_NOT_REGISTERED`, permitiendo agrupar en Sentry/Axiom por code real.
- **`shouldReport(exc)`** (interno de `safe.ts`): true si `isSensitive(exc)` OR si `code.endsWith("_FAILED")`. Sensitive ⊆ report. `_FAILED` cubre business-failures user-visibles que el dueño igual quiere alertar (`EMAIL_SEND_FAILED`, `UPLOAD_FAILED`, futuros `STRIPE_PAYMENT_FAILED`, etc.).
- **Wire-up del consumer (`instrumentation.ts`):**
  ```ts
  import { Logger } from "@/services/logger";
  import { Exception } from "@/services/exception";

  export async function register() {
      const { initSentry } = await import("./observability/sentry");
      initSentry();

      Logger.onLog((entry) => {
          if (entry.level === "error") sentryCaptureMessage(entry);
      });

      Exception.onReport((exc, ctx) => {
          sentryCaptureException({ ...exc, ...ctx });
      });
  }
  ```

Anti-patterns:

- ❌ `console.*` directo en `src/modules/` — siempre `new Logger("modulo/archivo")`. Si necesitás warning dentro de un handler (anti-recursion), entonces SÍ `console.warn` raw — los handlers NO deben re-entrar a `Logger`.
- ❌ `await Logger.onLog(...)` — la función es síncrona y devuelve el unsubscribe directamente.
- ❌ Handler que feedback al request flow (push a queue que el cliente lee) — leak codes enmascarados al cliente vía path side-channel.
- ❌ Loguear secrets/PII en `LogEntry.messages` — el handler externo los va a transportar. El template NO redacta automáticamente (es responsabilidad del consumer-side handler — T-V8 RESEARCH §Security Domain).
- ❌ Handler que muta `exception` o `context` — son arguments compartidos por todos los handlers en la cadena.
- ❌ `Exception.onReport` desde el constructor — el dispatch SOLO vive en `safe.ts` catch (D-27). Construir una Exception sin throw (caso típico de `validate()` que devuelve tupla) NO dispara onReport.

### Correlation-ID (ALS read-time inject)

Cada request entra al sistema con un `x-request-id` — inbound respetado si pasa sanity regex `/^[\w-]{1,128}$/`, sino generado con `nanoid(12)`. El id se auto-inyecta en cada `LogEntry` y en cada `Exception.details` sin que el caller toque nada. Coverage cross-system (LBs, CDNs, downstream services) vía el response header `x-request-id`.

Patrones:

- **Primitive:** `src/services/correlation.ts` exporta `correlation = { run<T>(id, fn) → T, get() → string | undefined }`. ALS singleton internamente (`AsyncLocalStorage<{ id }>`).
- **Inversión de dependencia (CONTEXT D-36, integración Wave 2/3):** `correlation.ts` es server-only (`node:async_hooks`). `Logger` y `Exception` NO lo importan directamente — ambos exponen `static setCorrelationReader(reader: () => string | undefined)` y leen el id vía ese reader. `correlation.ts` se auto-registra como side-effect de módulo: `Logger.setCorrelationReader(correlation.get); Exception.setCorrelationReader(correlation.get);`. En el cliente el reader queda en su default no-op y `node:async_hooks` nunca entra al bundle.
- **Auto-inject:**
  - `Logger.emit()` lee `Logger.correlationReader()` al construir cada `LogEntry` (plan 05-02).
  - El `Exception` constructor lee `Exception.correlationReader()` y escribe `details.correlationId` cuando hay scope activo (plan 05-03). Round-trip safety: si el payload entrante YA trae un `correlationId` (caso `Exception.from(primitive)`), preserva el existente — el id del request original gana sobre el id del request actual.
- **Header bridge (RESEARCH §Pattern 3 — supersedes CONTEXT D-33):** `src/proxy.ts` genera/sanitiza el id y lo escribe a los request headers via `NextResponse.next({ request: { headers: requestHeaders } })`. `src/services/safe.ts` lee el header con `await headers()` y wrappea la función del caller en `correlation.run(id, work)`. Toda función `safe()`-wrappeada gana el scope automáticamente.
- **Behavior fuera de scope:** scripts (`bun run scripts/seed.ts`, `check-foundations.ts`), `generateStaticParams`, build time → `correlation.get()` devuelve `undefined`. Field omitido en `LogEntry`. `Exception.details` sin la key. CERO error, CERO warning.
- **Opt-in para background tasks:** `correlation.run("bg-" + nanoid(), () => job())` — el caller wrappea explícitamente para agrupar logs.
- **Response header:** `x-request-id: <id>` siempre en la response — LBs/CDNs/dev tools loguean el mismo id que la app.

Anti-patterns:

- ❌ **`correlation.run` desde `src/proxy.ts`** — el ALS scope NO propaga a Server Actions / Route Handlers / RSC en Next 16 (vercel/next.js#67305 + #69298 + proxy.md línea 19: "Proxy is meant to be invoked separately of your render code"). El wrap vive en `safe.ts` leyendo el header inyectado. Bug latente si reaparece esa wiring.
- ❌ Llamar `correlation.run` manualmente dentro de un module — `safe()` ya lo hace. La excepción es background tasks que opt-in explícitamente.
- ❌ Asumir que `correlation.get()` siempre tiene id. Scripts y RSC fuera de safe() devuelven `undefined`. Usar nullable handling.
- ❌ Reusar el correlation-id como session token o auth — no es secreto, no es authorization. Solo observability/tracing.
- ❌ Loguear el id en plain text en stdout esperando que aparezca — el `console.*` format actual NO incluye el id; el dueño lo ve solo a través de `Logger.onLog(handler)` que stringifica el `LogEntry` completo.
- ❌ Inbound `x-request-id` sin sanitización — el regex rechaza non-`[\w-]` y length > 128 para prevenir header poisoning (T-V5 RESEARCH §Security Domain).
- ❌ Importar `correlation.ts` directamente desde `Logger` o `Exception` — rompe el bundle del cliente porque `node:async_hooks` no está disponible en browsers. Siempre usar el reader-injection pattern (`setCorrelationReader`).

### Errores

- Lanzá siempre `Exception`, nunca `Error` crudo.
- Códigos válidos viven en `ExceptionCode` (`src/services/exception.ts` — co-located con la clase `Exception`). Agregá ahí cualquier código nuevo antes de usarlo. Importalo explícitamente: `import { ExceptionCode, Exception } from "@/services/exception";` cuando uses la forma enum (el constructor también acepta string literals via `keyof typeof ExceptionCode` para compat).
- HTTP status convencional: 400 invalid, 401 unauthorized, 403 forbidden, 404 not found, 409 conflict, 500 internal.

### Logging

- Un `Logger` por archivo, nombrado como `"modulo/archivo"` (ej: `"tasks/actions"`, `"session/query"`).
- Usá `logger.error` en catches inesperados, `logger.warn` para condiciones recuperables, `logger.info` para eventos de negocio.

### Acceso a datos

- Toda lectura/escritura va por `db` (`@/modules/database`). No instanciar conexiones ni acceder a fuentes de datos desde otro lado.
- Hoy `db` es un mock en memoria; el contrato es estable y reemplazable por una conexión real sin tocar consumidores.

### Module boundaries (enforcement automático)

Las reglas de [src/modules/AGENTS.md](src/modules/AGENTS.md) § "Reglas de comunicación" se enforzan vía `eslint-plugin-boundaries` (`eslint.config.mjs`). En particular:

- `domain → domain` import → **lint error**.
- `infra → domain` import → **lint error** (invierte la dependencia).
- `services → modules/*` import → **lint error** (services son transversales).
- `app → cualquier cosa` → ✓ (composer).

Cuando agregues un módulo nuevo de infra (ej: `notifications/`, `analytics/`), agregalo a la lista `infra` en `eslint.config.mjs` `settings."boundaries/elements"` ANTES del catch-all `{ type: "domain", pattern: "src/modules/*/**" }` (el plugin usa first-match-wins en globs). Si lo dejás fuera, cae como `domain` y NO podrá ser importado por otros módulos — típicamente NO es lo que querés para un módulo de infraestructura.

---

## Estilo de código

- **Indentación**: tabs, ancho 4 (`.prettierrc`).
- **Ancho de línea**: 180.
- **Semicolons**: sí.
- **JSX quotes**: dobles.
- **TypeScript strict**. No uses `any` sin justificación; preferí `unknown` + type guards.
- **Imports**: usá el alias `@/...` en lugar de paths relativos largos.
- **Comentarios**: minimalistas. Sólo comentá el "por qué" cuando no sea obvio.
- **Documentación inline**: JSDoc en español sólo si aporta contexto que no se deduce del código (ver `database/types/common.ts` como ejemplo).

---

## Checklist antes de mandar código

- [ ] Si tocaste un módulo: seguiste [src/modules/AGENTS.md](src/modules/AGENTS.md).
- [ ] Toda server action/query está envuelta en `safe()`, valida input con `validate()`, usa `Logger` y `Exception`.
- [ ] Si la action requiere usuario autenticado, llama a `authorization()` antes que cualquier otra cosa.
- [ ] Códigos de `Exception` que usás existen en `ExceptionCode` (`src/services/exception.ts`).
- [ ] Mensajes de error de zod son claves i18n, no strings finales.
- [ ] Cero acceso a `process.env` fuera de `src/constants/enviroments.ts`.
- [ ] Cero acceso a datos fuera de `@/modules/database`.
- [ ] No introdujiste imports cruzados entre módulos de dominio.
- [ ] Verificaste APIs de Next 16 contra `node_modules/next/dist/docs/` cuando dudaste.
