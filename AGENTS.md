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

**Sistema de tokens:** todos los tokens viven en `src/app/globals.scss` dentro de un bloque `@theme inline { ... }` (Tailwind 4 es CSS-first, **NO existe `tailwind.config.{js,ts,mjs}`**). El stylesheet global se preprocesa con Sass — `sass` está listado como devDependency y Next 16 detecta el loader automáticamente; Tailwind 4 (`@import "tailwindcss";` + `@theme inline`) y las at-rules transitan opacas a través del Sass loader sin cambios.

**Documentación inline mínima:** el archivo `src/app/globals.scss` deliberadamente lleva comentarios cortos de una línea por sección (`/* Brand primary */`, `/* Foreground anchors */`, `/* Surface flat. Light defaults */`), sin párrafos de rationale embebidos. El parser interno del Tailwind CSS IntelliSense (vscode-tailwindcss 0.14.x) desincroniza dentro de comentarios `/* … */` multilinea que contienen ciertos patrones (paréntesis con `:`, `oklch(L C H)`, backticks con selectores) y emite falsos `css-lcurlyexpected` en cascada. El rationale completo (naming, contrast rule, dark-mode strategy, anti-patterns, D-NN refs) vive en esta subsección de AGENTS.md — esta es la fuente canónica que los agentes y consumidores deben leer antes de tocar el stylesheet. Cualquier comentario nuevo en `globals.scss` se mantiene en una sola línea sin esos patrones.

Naming:

- Brand scale `50..950` para `primary`, `secondary`, `accent` (paleta multinivel).
- Flat para feedback (`success`, `warning`, `danger`, `info`) + sus `*-foreground`. Convención: **`danger`** — evitamos el alias destructive de shadcn/Radix.
- Flat para surface (`background`, `foreground`, `muted`, `border`, `ring`, `card`, `popover`) + sus `*-foreground`.
- Color format: **`oklch(L C H)`** — Tailwind 4 idiomatic, percepción uniforme + gama amplia.

**Foreground anchors:** el bloque `@theme inline` declara dos colores planos extra — `--color-light` (near-white, `oklch(0.98 0 0)`) y `--color-dark` (near-black, `oklch(0.15 0.02 250)`) — que son **las únicas dos fuentes válidas** para cualquier `--color-<brand>-foreground` (primary/secondary/accent). La elección es **contrast-driven** contra el stop activo del alias: si el brand alias activo es oscuro (mid-dark L), su foreground = `var(--color-light)`; si es claro (mid-light L), su foreground = `var(--color-dark)`. Ejemplo trabajado: en light theme `--color-primary` apunta a `--color-primary-600` (mid-dark) → `--color-primary-foreground: var(--color-light)`. En dark theme `--color-primary` apunta a `--color-primary-400` (mid-light) → `--color-primary-foreground: var(--color-dark)`. Misma lógica para secondary y accent. **NUNCA** derivar el foreground del propio scale (`var(--color-<brand>-50)`) — falla a contraste cuando el alias también se sienta en un stop claro (D-G04). Source of truth: `src/app/globals.scss`, bloque `@theme inline` + ambos `:root[data-theme="..."]`.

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

- ❌ Crear `tailwind.config.{js,ts,mjs}` — Tailwind 4 es CSS-first, los tokens viven en `@theme inline`.
- ❌ Instalar `next-themes` — el módulo `theme` cubre el caso con cero vendor lock-in.
- ❌ Usar clase `.dark` para dark mode — el selector canónico del template es `[data-theme="dark"]`.
- ❌ Reintroducir un inline `<script>` pre-paint para resolver el tema — fue retirado del template porque mutaba `data-theme`/`style.colorScheme` antes de hidratar y forzaba `suppressHydrationWarning`. CSS `@media (prefers-color-scheme: dark)` resuelve `system` nativamente sin JS.
- ❌ Agregar `suppressHydrationWarning` a `<html>` o `<body>` "para silenciar warnings" — silencia mismatches reales que indican bugs. La flag solo es válida cuando la divergencia server↔client es **genuina e inevitable** (ej. `formatRelativeTime` que computa "hace 1s" en server y "hace 3s" en client; valores derivados de `Date.now()`/`Math.random()`). Para esos casos, aplicarla en el nodo más profundo posible — nunca en `<html>` salvo que el caller sea explícitamente eso.
- ❌ Leer `process.env` fuera de `src/constants/environments.ts` — `THEME_STORAGE` se importa desde `@/constants`.
- ❌ Reemplazar el subdoc `preferences` completo (`{ preferences: { theme: "dark" } }`) — clobberea sibling fields. SIEMPRE dot-notation atómica.
- ❌ Settear `data-theme="system"` en `<html>` — la convención es omitir el attr cuando es `system` para que el CSS `@media` lo resuelva.
- ❌ Definir `--color-<brand>-foreground` como `var(--color-<brand>-50)` o cualquier stop de la propia escala brand — el foreground debe venir de `--color-light` / `--color-dark` por contraste (D-G04). La excepción es feedback flat (`success`/`warning`/`danger`/`info`) que conserva sus pares `*-foreground` definidos directamente en oklch.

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
