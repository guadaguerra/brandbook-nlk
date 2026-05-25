# Phase 3: Internationalization (cookie-based, no URL routing) - Context

**Gathered:** 2026-05-25
**Status:** Ready for planning

<domain>
## Phase Boundary

Integrar `next-intl` 4 al template en modo **sin URL routing** (cero segmentos `/[locale]/`): resolver el locale por request desde `getUserLocale()` (session preference) → cookie → `Accept-Language` → `DEFAULT_LOCALE`, traducir UI client-side via `useTranslations()`, mantener las keys zod intactas para que el frontend las resuelva (validate sigue puro en `services/`), exponer un switcher al user en topbar + `/settings/language`, persistir preferencia en cookie + `user.locale` para users autenticados.

**In scope:**
- Módulo `src/modules/intl/` (3er infra module después de database + session) — I18N-01..06
- `getLocale()`, `getUserLocale()`, `getRequestLocale()` server queries
- `setLocale` server action con sync a `user.locale` cuando hay session
- `<LocaleSwitcher />` client component
- `next-intl` config: `src/i18n/request.ts` con `getRequestConfig`, `next.config.ts` con `createNextIntlPlugin`
- `<NextIntlClientProvider>` mounted en `src/app/layout.tsx`
- Diccionarios `messages/en.json` + `messages/es.json` nested con 5 namespaces (`auth`, `db`, `errors`, `ui`, `settings`)
- Refactor `validate.ts` para devolver `details: { fields: { [path]: messageKey } }` flat object (sin tocar intl)
- Extensión de `DBUser` con `locale?: SupportedLocale` + schema field + variant updates
- `helpers/accept-language.ts` matcher hand-rolled (sin lib externa)
- **`helpers/format-number.ts`, `helpers/format-date.ts`, `helpers/format-list.ts`** — utilidades de formato basadas en `Intl.*` nativo (D-40..D-44)
- Update `AGENTS.md` con sub-sección "i18n"

**Out of scope:**
- URL routing con segmentos de locale (rechazado explícitamente — Phase 0)
- next-intl server-side validate bridge / validateI18n wrapper (no se hace — frontend resuelve)
- Pluralización avanzada (ICU MessageFormat) — solo strings simples + interpolación básica en v1
- RTL support — diferido (no hay locales RTL en v1)
- Date/Number formatters (`format.dateTime`, `format.number`) — solo cuando aparezca un caso real
- Persistencia de preferencia para users anonymous más allá del cookie
- Magic-link tokens i18n (Phase 8 territory)
- Email templates i18n (Phase 8 territory)
- `/settings/language` page UI completa — Phase 9. Phase 3 solo entrega los building blocks (action + switcher + queries)
- Module locales más allá de `en` + `es` — la convención queda abierta para sumar

</domain>

<decisions>
## Implementation Decisions

### Locale resolution (D-01..D-08)

- **D-01:** Cookie name: **`${APP_NAME}:locale`** (mirror del `SESSION_STORAGE = "${APP_NAME}:auth:token"` pattern). Namespacea por app, evita colisiones, no acoplado al hardcode `NEXT_LOCALE` de next-intl.
- **D-02:** Cookie TTL: **1 año** (`60 * 60 * 24 * 365` segundos). Persistente entre sesiones, comportamiento esperado en SaaS.
- **D-03:** Resolution order (priority alto→bajo): `getUserLocale()` → cookie → `Accept-Language` matcher → `DEFAULT_LOCALE`.
- **D-04:** `getUserLocale()` lee el campo `user.locale` de la session via `authorization()` del módulo session. Si no hay session activa O `user.locale` es `null` → cae al cookie. Phase 8 (auth real) populará el campo en login; Phase 3 deja el contrato listo (mock siempre devuelve null por ahora).
- **D-05:** `getLocale()` es el helper público que orquesta los 4 pasos. Server actions y server components lo invocan vía `import { getLocale } from "@/modules/intl/server/queries"`.
- **D-06:** `proxy.ts` **NO participa** en locale resolution. `getRequestConfig` (next-intl) llama directo a `getLocale()` por request. proxy.ts queda no-op hasta Phase 5 (correlation-id).
- **D-07:** `Accept-Language` matcher: implementación propia en `src/modules/intl/helpers/accept-language.ts`. Parse del header `Accept-Language: es-AR,es;q=0.9,en;q=0.8`, ordena por q, devuelve el primer match con `SUPPORTED_LOCALES`. Sin libs externas (`@formatjs/intl-localematcher` rechazado para mantener vendor lock-in mínimo).
- **D-08:** Si el cookie tiene un valor que **no** está en `SUPPORTED_LOCALES`, se ignora (no se vacía — fallback al siguiente nivel). Las cookies viejas tras eliminar un locale del set degradan limpio.

### Constants & types (D-09..D-12)

- **D-09:** `src/modules/intl/constants/locales.ts`:
  ```ts
  export const SUPPORTED_LOCALES = ["en", "es"] as const;
  export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];
  export const DEFAULT_LOCALE: SupportedLocale = "en";
  ```
- **D-10:** `src/constants/index.ts` (derived from APP_NAME, mirror del SESSION_STORAGE precedent):
  ```ts
  export const LOCALE_COOKIE = `${APP_NAME}:locale`;
  export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 año en seconds
  ```
- **D-11:** `src/modules/intl/types/locale.ts`: re-exporta `SupportedLocale` para los consumidores que solo necesitan el tipo.
- **D-12:** Schema typing pattern: `SupportedLocale` se usa como TS type (literal union) Y como runtime constant (`SUPPORTED_LOCALES`). El schema de Mongoose lo consume vía `enum: SUPPORTED_LOCALES` en el field definition.

### validate.ts refactor (D-13..D-15)

- **D-13:** `validate.ts` **NO importa de `modules/intl/`** — boundary services→modules preservada. El refactor es solo de shape, no de behavior.
- **D-14:** **Shape change:**
  - Antes: `details: { params: [[path, message], ...] }` (tuples crudas)
  - Después: `details: { fields: Record<string, string> }` donde key es `path.join(".")` y value es el message key (sin traducir)
  - Ejemplo: `{ fields: { "email": "auth.email.required", "password": "auth.password.required", "user.address.street": "address.street.required" } }`
- **D-15:** **Server entrega keys crudas, frontend traduce**:
  - El client recibe el `details.fields` como objeto opcional (puede no llegar si la action no falló por validation)
  - Consumer en cliente: `const fields = exception.details?.fields ?? {}; const t = useTranslations(); const emailMsg = fields.email ? t(fields.email) : undefined;`
  - Form-bridge del Phase 7 enrutea cada `fields[name]` al field correspondiente

### DBUser extension (D-16..D-19)

- **D-16:** `src/modules/database/users/types.ts` extiende `DBUser` con `locale?: SupportedLocale` (`?` porque puede ser null/undefined para users que nunca configuraron preferencia explícita).
- **D-17:** `src/modules/database/users/model.ts` agrega field al Schema:
  ```ts
  locale: { type: String, enum: SUPPORTED_LOCALES, default: null }
  ```
- **D-18:** Import en `users/model.ts`: `import { SUPPORTED_LOCALES } from "@/modules/intl/constants/locales"`. Cross-infra import (database → intl) — ambos son infra modules, permitido por eslint-plugin-boundaries.
- **D-19:** `BasicUser` (Phase 2 D-16) NO incluye `locale` (no es identidad). `FullUser` SÍ incluye `locale`. `User` (client type) hereda de `DBUser` con omits — `locale` queda incluido por default.

### Module structure (D-20..D-24)

```
src/modules/intl/
├── index.ts                       # barrel: re-exporta helpers + constants + types
├── server/
│   ├── actions.ts                 # setLocale (safe + validate)
│   ├── queries.ts                 # getLocale, getUserLocale, getRequestLocale
│   └── validator.ts               # SetLocaleBody (z.enum sobre SUPPORTED_LOCALES)
├── client/
│   └── locale-switcher.tsx        # <LocaleSwitcher /> client component
├── constants/
│   └── locales.ts                 # SUPPORTED_LOCALES, DEFAULT_LOCALE, SupportedLocale
├── helpers/
│   ├── accept-language.ts         # matchAcceptLanguage(header, supported): SupportedLocale | null
│   ├── format-number.ts           # formatNumber, formatCurrency, formatPercent, formatThousand
│   ├── format-date.ts             # formatDate, formatTime, formatDateTime, formatRelativeTime
│   ├── format-list.ts             # formatList
│   └── index.ts                   # barrel
├── types/
│   └── locale.ts                  # re-export SupportedLocale
└── interfaces/                    # placeholder (per module-AGENTS convention)
```

- **D-20:** Mirror del shape de `session/` y `database/` (post-Phase-2). Coherencia interna del template.
- **D-21:** `index.ts` re-exporta lo público para que consumers escriban `import { getLocale, setLocale, LocaleSwitcher, SupportedLocale } from "@/modules/intl"`.
- **D-22:** **Cero cross-imports a domain modules** — intl es infra puro. Solo puede importar `services/`, `constants/`, `types/`, otros `infra/` (database para user.locale read).
- **D-23:** `interfaces/` queda vacío en Phase 3 — placeholder por convención (Phase 2 D-13). Phase 5 puede usarlo para hooks de transport del logger.
- **D-24:** Logger naming convention: `new Logger("intl/server")`, `new Logger("intl/client")`, etc. (consistente con el patrón establecido en Phase 1 D-3).

### next-intl 4 integration (D-25..D-29)

- **D-25:** `src/i18n/request.ts` con `getRequestConfig`:
  ```ts
  import { getRequestConfig } from "next-intl/server";
  import { getLocale } from "@/modules/intl/server/queries";

  export default getRequestConfig(async () => {
    const locale = await getLocale();
    return {
      locale,
      messages: (await import(`../../messages/${locale}.json`)).default,
    };
  });
  ```
- **D-26:** `next.config.ts` se wraps con `createNextIntlPlugin('./src/i18n/request.ts')`:
  ```ts
  import createNextIntlPlugin from "next-intl/plugin";
  const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");
  export default withNextIntl({ reactCompiler: true });
  ```
- **D-27:** `<NextIntlClientProvider>` mounted en `src/app/layout.tsx`:
  ```tsx
  import { NextIntlClientProvider } from "next-intl";
  import { getLocale, getMessages } from "next-intl/server";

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
- **D-28:** Server components usan `getTranslations()` de `next-intl/server` directo (no necesitan provider).
- **D-29:** Client components usan `useTranslations()` de `next-intl` (necesitan provider — montado en root layout).

### LocaleSwitcher + setLocale action (D-30..D-34)

- **D-30:** `setLocale(body: SetLocaleBody)` en `intl/server/actions.ts`, wrapped en `safe()`:
  1. `validate(SetLocaleBody, body)` — body shape: `{ locale: SupportedLocale }`. Valida con `z.enum(SUPPORTED_LOCALES)`.
  2. Escribir cookie via `cookies()` (Next 16 async): `(await cookies()).set(LOCALE_COOKIE, locale, { maxAge: LOCALE_COOKIE_MAX_AGE, httpOnly: false, sameSite: "lax", path: "/" })`.
     - **`httpOnly: false`** porque el switcher es UI no-secret (no es token de auth) — permite que client read si llegara a hacer falta.
  3. Si hay session activa (via `authorization()`): `await db.Users.findOneAndUpdate({ uid: auth.user.uid }, { locale })`.
  4. Devuelve `{ locale }`.
- **D-31:** `<LocaleSwitcher />` client component:
  - Lee current locale via `useLocale()` (next-intl client hook)
  - Renderiza un `<select>` o `<Menu>` con `SUPPORTED_LOCALES`
  - On change: `await setLocale({ locale: chosen })` + `router.refresh()`
- **D-32:** Phase 3 entrega el componente standalone — su mount real en topbar es Phase 9 (Pages). `<LocaleSwitcher />` se puede importar y usar desde cualquier client component.
- **D-33:** **NO** se monta automáticamente en root layout — sería UI sin lugar visual. Mount viene en Phase 9 dashboard topbar.
- **D-34:** Validator `SetLocaleBody`: `z.object({ locale: z.enum(SUPPORTED_LOCALES, "intl.locale.invalid") })`. Si llega un locale unsupported tira `INVALID_REQUEST_BODY` con la key i18n.

### Catalog structure (D-35..D-38)

- **D-35:** Un archivo por locale: `messages/en.json` + `messages/es.json`. Path absoluto: `<root>/messages/{locale}.json`.
- **D-36:** Structure nested, 5 namespaces top-level v1:
  ```jsonc
  {
    "auth": {
      "email": { "required": "..." },
      "password": { "required": "..." },
      "token": { "required": "..." },
      "unauthorized": "...",
      "user_exists": "...",
      "wrong_credentials": "...",
      "invalid_credentials": "...",        // Phase 8
      "email_not_verified": "...",         // Phase 8
      "user_already_exists": "...",
      "invalid_reset_token": "...",
      "expired_reset_token": "...",
      "weak_password": "...",
      "token_invalid": "...",
      "rate_limited": "...",
      "email_taken": "..."
    },
    "db": {
      "uri": { "required": "..." }
    },
    "errors": {
      "internal": "..."
    },
    "ui": {
      // Placeholders mínimos — Phase 6/7 los extienden
      "button": { "loading": "..." }
    },
    "settings": {
      // Placeholders mínimos — Phase 9 los extiende
      "language": { "title": "Idioma" }
    }
  }
  ```
- **D-37:** Las keys de `auth.*` se generan desde lo ya escrito en `session/server/validator.ts` y `session/server/actions.ts` (auditar y consolidar).
- **D-38:** **`errors.internal`** es el message que llega cuando `safe()` enmascara un error 5XX (Phase 2 D-39 hardcodea `details.message: "errors.internal"`). Phase 3 lo declara en ambos catálogos.

### Intl formatter utilities (D-40..D-44)

Helpers puros para formato locale-aware basados en `Intl.*` nativo (zero deps externas).

- **D-40:** Pattern: funciones puras que aceptan `locale: SupportedLocale` como parámetro explícito. Misma API server + client. Caller controla el locale (permite override fácil en email rendering, multi-tenancy, etc.).

- **D-41:** `src/modules/intl/helpers/format-number.ts`:
  ```ts
  import type { SupportedLocale } from "../types/locale";

  /** Formatea un número con separadores de miles del locale activo. */
  export function formatNumber(value: number, locale: SupportedLocale, options?: Intl.NumberFormatOptions): string {
      return new Intl.NumberFormat(locale, options).format(value);
  }

  /** Formatea un valor monetario en la moneda y locale especificados. */
  export function formatCurrency(value: number, currency: string, locale: SupportedLocale, options?: Intl.NumberFormatOptions): string {
      return new Intl.NumberFormat(locale, { style: "currency", currency, ...options }).format(value);
  }

  /** Formatea un valor como porcentaje. `value` se espera en 0..1 (0.125 → 12.5%). */
  export function formatPercent(value: number, locale: SupportedLocale, options?: Intl.NumberFormatOptions): string {
      return new Intl.NumberFormat(locale, { style: "percent", ...options }).format(value);
  }

  /** Alias semántico: formato con separadores de miles del locale. */
  export function formatThousand(value: number, locale: SupportedLocale): string {
      return new Intl.NumberFormat(locale, { useGrouping: true }).format(value);
  }
  ```

- **D-42:** `src/modules/intl/helpers/format-date.ts`:
  ```ts
  /** Formatea solo la fecha (sin hora). Default style: medium. */
  export function formatDate(value: Date | string, locale: SupportedLocale, options?: Intl.DateTimeFormatOptions): string {
      const date = typeof value === "string" ? new Date(value) : value;
      return new Intl.DateTimeFormat(locale, { dateStyle: "medium", ...options }).format(date);
  }

  /** Formatea solo la hora. Default style: short. */
  export function formatTime(value: Date | string, locale: SupportedLocale, options?: Intl.DateTimeFormatOptions): string {
      const date = typeof value === "string" ? new Date(value) : value;
      return new Intl.DateTimeFormat(locale, { timeStyle: "short", ...options }).format(date);
  }

  /** Formatea fecha + hora juntas. Default: medium + short. */
  export function formatDateTime(value: Date | string, locale: SupportedLocale, options?: Intl.DateTimeFormatOptions): string {
      const date = typeof value === "string" ? new Date(value) : value;
      return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", ...options }).format(date);
  }

  /** Formatea tiempo relativo ("hace 3 días" / "in 5 hours"). value puede ser pasado (negativo) o futuro. */
  export function formatRelativeTime(value: number, unit: Intl.RelativeTimeFormatUnit, locale: SupportedLocale, options?: Intl.RelativeTimeFormatOptions): string {
      return new Intl.RelativeTimeFormat(locale, options).format(value, unit);
  }
  ```

- **D-43:** `src/modules/intl/helpers/format-list.ts`:
  ```ts
  /** Une items en una lista locale-aware ("A, B y C" / "A, B, and C"). */
  export function formatList(items: string[], locale: SupportedLocale, options?: Intl.ListFormatOptions): string {
      return new Intl.ListFormat(locale, options).format(items);
  }
  ```

- **D-44:** Barrel `src/modules/intl/helpers/index.ts` re-exporta todos los formatters + `matchAcceptLanguage`. Consumers:
  ```ts
  import { formatCurrency, formatDate, matchAcceptLanguage } from "@/modules/intl/helpers";
  ```
  El barrel `src/modules/intl/index.ts` (top-level) también los re-exporta para `import { formatCurrency } from "@/modules/intl"`.

**Uso típico:**
```tsx
// Server component
import { formatCurrency } from "@/modules/intl";
import { getLocale } from "@/modules/intl/server/queries";

export default async function PriceTag({ value }: { value: number }) {
    const locale = await getLocale();
    return <span>{formatCurrency(value, "USD", locale)}</span>;
}
```

```tsx
// Client component
"use client";
import { useLocale } from "next-intl";
import { formatDate } from "@/modules/intl";
import type { SupportedLocale } from "@/modules/intl/types/locale";

export function PostDate({ date }: { date: Date }) {
    const locale = useLocale() as SupportedLocale;
    return <time>{formatDate(date, locale, { dateStyle: "long" })}</time>;
}
```

**Por qué no `useFormatter()` de next-intl:** la lib expone `format.dateTime` y similares pero requieren provider context (solo client) o `getFormatter()` (solo server). Nuestros helpers puros funcionan en ambos sin bifurcar API. La pérdida es perdés el binding a `messages.json` config (next-intl permite definir `formats: { dateTime: { short: {...} } }` reutilizable) — diferido a v2 si aparece la necesidad.

**Type safety:** `SupportedLocale` es literal union `"en" | "es"`. Si en el futuro se suma `"fr"`, todos los call sites con `as SupportedLocale` cast quedan explícitos para revisar.

### Post-research locks (D-45..D-49)

Resoluciones de las 5 open questions del researcher (`03-RESEARCH.md`):

- **D-45 (revalidate strategy):** `setLocale` server action invoca **`revalidatePath("/", "layout")`** (next/cache) después de setear cookie + sync user.locale. El client invoca el action sin `router.refresh()` adicional — la invalidación server-side es autoritativa. Razón: el messages catalog se carga en el root layout vía `getMessages()`; invalidar el layout garantiza re-render con el nuevo locale en el próximo navigation. Mucho más robusto que client-only refresh.

- **D-46 (path separator):** `details.fields` path flatten con **dot notation simple** (`path.join(".")`). Zod path `["items", 0, "name"]` → key `"items.0.name"`. Phase 7 form-bridge enrutea con `split(".")`. Más simple que bracket syntax, coherente con lodash/Object dot access. Empty issues → omitir `fields` entirely (`details` puede no tener la prop si no hay errores de field-level).

- **D-47 (relativeFromNow convenience):** `relativeFromNow(date, locale, options?)` se suma a `format-date.ts` como convenience helper:
  ```ts
  /** Calcula diff vs ahora y elige unit automáticamente. "hace 3 días" / "3 days ago". */
  export function relativeFromNow(date: Date | string, locale: SupportedLocale, options?: Intl.RelativeTimeFormatOptions): string {
      const target = typeof date === "string" ? new Date(date) : date;
      const diffMs = target.getTime() - Date.now();
      const absSec = Math.abs(diffMs) / 1000;

      const UNITS: Array<[number, Intl.RelativeTimeFormatUnit]> = [
          [60, "second"], [3600, "minute"], [86400, "hour"], [604800, "day"],
          [2592000, "week"], [31536000, "month"], [Number.POSITIVE_INFINITY, "year"],
      ];
      const DIVISORS: Record<Intl.RelativeTimeFormatUnit, number> = {
          second: 1, minute: 60, hour: 3600, day: 86400, week: 604800,
          month: 2592000, quarter: 7776000, year: 31536000,
      };
      const [, unit] = UNITS.find(([threshold]) => absSec < threshold)!;
      const value = Math.round(diffMs / 1000 / DIVISORS[unit]);
      return new Intl.RelativeTimeFormat(locale, options).format(value, unit);
  }
  ```
  Coexiste con `formatRelativeTime(value, unit, locale)` que sigue siendo el wrapper puro de `Intl.RelativeTimeFormat`. Caller elige según caso (99% usará `relativeFromNow`; `formatRelativeTime` queda para custom diff logic). Re-exported en barrel.

- **D-48 (IntlMessages type augmentation):** Se incluye en Phase 3 — type-safe `useTranslations()` / `getTranslations()` con autocomplete + compile-time check de keys:
  ```ts
  // src/types/intl.d.ts
  import type messagesEn from "../../messages/en.json";

  declare global {
      // eslint-disable-next-line @typescript-eslint/no-empty-object-type
      interface IntlMessages extends Messages {}
  }

  type Messages = typeof messagesEn;
  ```
  next-intl 4 lee `IntlMessages` automáticamente desde global types. Resultado: `useTranslations("auth.email")` autocompleta `t("required")`, y `t("auth.email.typo")` tira compile error. Costo: ~1 archivo extra. Beneficio: caza typos al guardar.

  **`en.json` como source of truth de keys**: si `es.json` está incompleto, next-intl loguea warning en runtime pero TypeScript no se queja (el shape se infiere solo de en.json). Convention: agregar key primero en en.json, luego en es.json antes de commit.

- **D-49 (intl error namespacing):** **NO** se crea namespace `intl.*` separado. Errores de validación de locale (ej. cuando llega un locale unsupported a `setLocale`) usan keys bajo `errors.*`: ej. `errors.locale_invalid`. Razón: minimalismo, y locale_invalid ES semánticamente un error de validation, no una categoría aparte. El namespace de UI relacionada al switcher (label, helper text) vive en `settings.language.*`.

### Dynamic rendering tradeoff (D-50)

- **D-50:** Cookie-mode en next-intl 4 obliga a **dynamic rendering** en cada ruta que invoca `getRequestConfig` (porque lee `cookies()`). Esto es **aceptado y documentado** en AGENTS.md. Trade-off: perdimos static generation, ganamos coherencia con el resolution order (user.locale → cookie → AL → default) por request. Si en el futuro queremos páginas estáticas para landing/marketing, se podría hacer un opt-out caso por caso (force-static + locale fijo). Diferido.

### Turbopack HMR caveat (D-51)

- **D-51:** **Turbopack tiene una regression conocida** (next.js #91768, abierta 2026-03-21) que afecta solo dev mode: la primera edición a `messages/*.json` triggea HMR, las siguientes ediciones son silentes. **Workaround documentado en AGENTS.md**: `bun dev --turbo=false` (o equivalente `next dev --webpack`) para hot-reload completo de catálogos. Production build no afectado. Cuando next-intl o Next 16 fixean el issue, se remueve el workaround.

### AGENTS.md update (D-39)

- **D-39:** Sumar nueva sección "i18n" en `AGENTS.md` que documente:
  - Locale resolution order
  - Cookie name + TTL
  - Convention: zod messages = i18n keys (ya existía)
  - Convention: validate devuelve `details.fields` flat (NEW)
  - Convention: frontend resuelve keys via `useTranslations()` (NEW)
  - Pattern: `getLocale()` en server, `useLocale()` en client
  - Pattern: server actions que cambian locale deben sync con `user.locale` si hay session
  - Anti-pattern: NO importar `next-intl` desde `services/` (boundary preservada)
  - Anti-pattern: NO traducir keys server-side antes de devolver al cliente

### Claude's Discretion

- **next-intl version pin**: `next-intl@^4.11.1` (verified en init research SUMMARY.md y STACK.md). Mongoose 8 ya tiene `^8.23.1` pin, mismo pattern.
- **Accept-Language matcher complexity**: implementación simple — parse `Accept-Language: es-AR,es;q=0.9,en;q=0.8`, ordena por q descendente, devuelve primer match exacto o por prefix (`es-AR` matchea `es`). Sin region-mapping avanzado.
- **Cookie path**: `/` (todo el dominio).
- **Cookie sameSite**: `lax` (no es token de auth, no necesita `strict`).
- **Cookie secure**: depende del env — `true` en prod (HTTPS only), `false` en dev (localhost HTTP). Helper `cookies().set` lo respeta vía Next.
- **Messages dynamic import**: `await import(...)` con string template — Next 16 build podría requerir static analysis. Si falla, switchear a static imports y selección en runtime.
- **`useLocale()` vs `useTranslations()`**: el switcher solo necesita la string del current locale. `useLocale()` returns it directly.
- **Order de commits sugerido** (planner puede ajustar):
  1. `feat(03-XX): add intl constants (SUPPORTED_LOCALES, DEFAULT_LOCALE) + shared LOCALE_COOKIE`
  2. `feat(03-XX): scaffold src/modules/intl/ folder structure + barrels`
  3. `feat(03-XX): add Accept-Language matcher helper`
  4. `feat(03-XX): add getLocale/getUserLocale/getRequestLocale server queries`
  5. `feat(03-XX): add setLocale server action + validator`
  6. `feat(03-XX): add next-intl plugin to next.config.ts + i18n/request.ts`
  7. `feat(03-XX): mount NextIntlClientProvider in root layout`
  8. `feat(03-XX): seed messages/en.json + messages/es.json`
  9. `refactor(03-XX): validate() returns details.fields flat object (path.join(.))`
  10. `feat(03-XX): extend DBUser with locale field + schema + variants`
  11. `feat(03-XX): add LocaleSwitcher client component`
  12. `docs(03-XX): update AGENTS.md with i18n conventions`
  13. `chore(03-XX): extend check-foundations.ts with Phase 3 invariants`
- **Smoke check additions**: validate.ts shape, getLocale fallback chain, Accept-Language matcher.
- **Migration impact en session callers**: el refactor de `validate()` shape rompe `Exception.details.params` consumers. Phase 3 audita y migra (probablemente cero — nadie lo lee aún).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project-level

- `AGENTS.md` — convenciones inviolables; especialmente: `safe()` + `Exception` + `Logger` + `validate` en server actions; zod messages como i18n keys; cero `process.env` fuera de `src/constants/environments.ts`; eslint-plugin-boundaries enforza services → modules denegado.
- `src/modules/AGENTS.md` — estructura per-module obligatoria (server/, client/, components/, constants/, types/, helpers/, interfaces/).
- `.planning/PROJECT.md` — Core Value "audit by inspection" + "vendor lock-in mínimo" refuerzan: Accept-Language matcher hand-rolled, no `@formatjs/intl-localematcher`.
- `.planning/REQUIREMENTS.md` § Internationalization — I18N-01..06 son los reqs que Phase 3 cumple.

### Phase 1 carry-forward

- `.planning/phases/01-foundations-hardening/01-CONTEXT.md` D-18..D-20 — eslint-plugin-boundaries config; `intl` debe sumarse a la lista `infra` en `eslint.config.mjs` `settings.boundaries/elements` ANTES del catch-all `domain` pattern.
- `.planning/phases/01-foundations-hardening/01-CONTEXT.md` D-12 — typo `enviroments → environments` (ya completado). Phase 3 NO toca eso.
- `src/proxy.ts` (Phase 1 D-13 corregido) — no-op named export sin `export const runtime`. Phase 3 NO le agrega lógica (decisión D-06).

### Phase 2 carry-forward

- `.planning/phases/02-database-mongoose/02-CONTEXT.md` D-02 — `DBUser` shape (server vs client). Phase 3 extiende con `locale` y respeta el split.
- `.planning/phases/02-database-mongoose/02-CONTEXT.md` D-16 — `BasicUser` variant convention. Phase 3 decide NO incluir `locale` en basic (no es identidad).
- `src/modules/database/users/model.ts` (Phase 2 D-32) — el Schema<DBUser> que Phase 3 extiende con `locale` field.
- `src/services/safe.ts` (Phase 2 D-38..D-42) — masking convertía `db.uri.required` en `errors.internal` mediante el masked default `new Exception()`. Phase 3 declara ambas keys en los catálogos.
- `.planning/phases/02-database-mongoose/02-REVIEW.md` — CR-01..CR-03 fixes ya aplicados (signUp toJSON, serialize cycle-guard release, email lowercase normalization). Phase 3 no toca eso.

### Research

- `.planning/research/SUMMARY.md` § Phase 2 (Internationalization plumbing) — versión next-intl 4.11.1, ruta `src/i18n/request.ts`, `createNextIntlPlugin` wrapper, `getRequestConfig` pattern.
- `.planning/research/ARCHITECTURE.md` § next-intl integration — RSC vs Client, dónde montar provider, server queries vs client hooks.
- `.planning/research/PITFALLS.md` — Pitfall que mencionaba "static rendering breaks con i18n" — verificar con el patrón `getRequestConfig` async.
- `.planning/research/STACK.md` — `next-intl@^4.11.1` pin, `proxy.ts` confirmation.

### Codebase intel

- `.planning/codebase/CONVENTIONS.md` — kebab-case files, camelCase identifiers, JSDoc en español.
- `.planning/codebase/ARCHITECTURE.md` — module boundaries y dependency direction.

### Code files que Phase 3 toca

- `src/services/validate.ts` — REFACTOR shape (D-14, D-15).
- `src/constants/index.ts` — ADD `LOCALE_COOKIE` + `LOCALE_COOKIE_MAX_AGE` (D-10).
- `src/app/layout.tsx` — wrap con `<NextIntlClientProvider>` (D-27).
- `next.config.ts` — wrap con `createNextIntlPlugin` (D-26).
- `eslint.config.mjs` — agregar `src/modules/intl/**` a categoría `infra` (D-22, Phase 1 D-20).
- `src/modules/database/users/types.ts` — ADD `locale?: SupportedLocale` (D-16).
- `src/modules/database/users/model.ts` — ADD schema field `locale` (D-17).
- `package.json` — ADD `next-intl@^4.11.1`.
- `AGENTS.md` — ADD sección "i18n" (D-39).
- `scripts/check-foundations.ts` — EXTEND con assertions Phase 3.

### Code files que Phase 3 CREA

- `src/modules/intl/index.ts`
- `src/modules/intl/server/actions.ts`
- `src/modules/intl/server/queries.ts`
- `src/modules/intl/server/validator.ts`
- `src/modules/intl/client/locale-switcher.tsx`
- `src/modules/intl/constants/locales.ts`
- `src/modules/intl/helpers/accept-language.ts`
- `src/modules/intl/helpers/format-number.ts`
- `src/modules/intl/helpers/format-date.ts`
- `src/modules/intl/helpers/format-list.ts`
- `src/modules/intl/helpers/index.ts`
- `src/modules/intl/types/locale.ts`
- `src/modules/intl/interfaces/index.ts`
- `src/i18n/request.ts`
- `messages/en.json`
- `messages/es.json`

### External docs (verificar al planear)

- `node_modules/next-intl/dist/` — verificar API exacta de `getRequestConfig`, `NextIntlClientProvider`, `useLocale`, `useTranslations`, `getMessages`, `createNextIntlPlugin`.
- `node_modules/next/dist/docs/` — `cookies()` async API, `<html lang>` SSR, layout typings.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets

- **`Logger("intl/server")`** etc. — patrón ya establecido (Phase 1 D-3).
- **`Exception` + masking en `safe.ts`** — Phase 3 no agrega nuevos códigos. Si `setLocale` falla la causa cae en `INVALID_REQUEST_BODY` (validation) o se enmascara como `INTERNAL_SERVER_ERROR`.
- **`safe()` wrapper** — `setLocale` lo usa siguiendo el pattern session/database.
- **`db.Users.findOneAndUpdate`** (Phase 2) — el sync de `user.locale` lo invoca directo.
- **`authorization()` de session** (mock, Phase 8 lo real) — Phase 3 lo invoca para detectar si hay sesión activa.

### Established Patterns

- **kebab-case** files: `accept-language.ts`, `locale-switcher.tsx`, `locales.ts`.
- **Schema<T> explicit typing** (Phase 2 D-15) — `users/model.ts` extiende sin cambiar el patrón.
- **Cross-infra imports allowed** (eslint-plugin-boundaries Phase 1 D-19) — `database` importa `intl/constants/locales` para el schema enum.
- **Constants derived from APP_NAME** (Phase 1 + existing `SESSION_STORAGE`) — `LOCALE_COOKIE` sigue el mismo precedent.
- **JSDoc en español** para primitives — los nuevos helpers (`getLocale`, `matchAcceptLanguage`, `setLocale`) llevan JSDoc cuando aportan intent.

### Integration Points

- **`src/services/validate.ts:23-24`** — el shape change rompe `Exception.details.params` consumers. Audit revela cero callers que lo lean aún. Migration limpia.
- **`src/app/layout.tsx`** — wrapping con `<NextIntlClientProvider>` agrega async hydration. Verificar que `<Session>` (existente) se mantiene como child.
- **`src/modules/session/server/actions.ts`** — los actions ya tiran keys i18n en `Exception.details.message`. El refactor del shape de validate los toca indirectamente (cualquier validate error ahora produce `fields` en vez de `params`).
- **`src/services/safe.ts`** — el masked Exception sigue tirando `details.message: "errors.internal"`. Phase 3 garantiza que la key existe en ambos catálogos.
- **`eslint.config.mjs`** — sumar `src/modules/intl/**` a la lista de patterns `infra` ANTES del catch-all `domain` (Phase 1 D-20 nota explícita).

</code_context>

<specifics>
## Specific Ideas

- **`getUserLocale()` explicitly requested by owner** — separar el read de la session pref de la cookie read es deliberate. Permite que Phase 8 (auth real) pase `user.locale` como source-of-truth para users autenticados sin romper el flow anonymous.
- **Frontend traduce keys** — owner declared "deben entenderse como valores opcionales. Asi que al momento de analizarlo, puede que no lleguen." → El cliente trata `details.fields` como `Record<string, string> | undefined`, mapea con `useTranslations()` field-by-field. Esto preserva la pureza de `services/validate.ts` (cero coupling a intl) y mantiene la option de no-traducir (debug, tests) sin tener que ofuscar el server.
- **Catalogs con placeholders mínimos** — owner no quiere over-engineering en v1. `ui.button.loading` y `settings.language.title` son los placeholders mínimos que demuestran el namespace. Phase 6/7/9 los pueblan cuando construyen las features.
- **LocaleSwitcher entrega-standalone, mount diferido a Phase 9** — Phase 3 entrega el building block reutilizable; la dec sobre donde aparece visualmente es Phase 9 dashboard.

</specifics>

<deferred>
## Deferred Ideas

- **URL routing con `/[locale]/` segments** — Out of scope para v1 por decisión explícita del owner.
- **server-side validateI18n wrapper** — frontend traduce, no se hace bridge server.
- **Pluralización avanzada (ICU MessageFormat)** — diferido a cuando aparezca un caso real.
- **next-intl's `useFormatter()` / `getFormatter()`** — Phase 3 entrega helpers propios basados en `Intl.*` nativo (D-40..D-44). El binding a `messages.json` `formats: {}` config de next-intl queda diferido a v2 si aparece la necesidad de presets reusables.
- **RTL support** — v2 (no hay locales RTL en v1).
- **Más de 2 locales** — la convención queda abierta; sumar uno requiere solo agregar a `SUPPORTED_LOCALES` + crear `messages/<locale>.json`.
- **Magic-link tokens i18n** — Phase 8 territory.
- **Email templates i18n** — Phase 8.
- **`/settings/language` page UI completa** — Phase 9 consume `setLocale` + `LocaleSwitcher` ya entregados.
- **Server-side caching de messages** — next-intl 4 ya lo hace via `cache()` interno; no requiere acción.
- **`useFormatter`** — diferido.
- **type-safe message keys** (autocomplete + check at compile time via `IntlMessages`) — opt-in en next-intl 4 vía `declare global { interface IntlMessages extends Messages {} }`. Diferido pero RECOMENDADO sumar en planning si entra fácil — feels like 1 commit.
- **WR-04..WR-06 deferred desde Phase 2** — host.docker.internal Linux, seed sin guard, masked logger details — siguen diferidos.
- **Migrar deprecation warnings v5→v6 de eslint-plugin-boundaries** — sigue diferido desde Phase 1/2.

</deferred>

---

*Phase: 3-Internationalization (cookie-based, no URL routing)*
*Context gathered: 2026-05-25*
