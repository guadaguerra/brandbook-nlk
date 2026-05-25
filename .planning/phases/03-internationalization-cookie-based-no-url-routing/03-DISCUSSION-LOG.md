# Phase 3: Internationalization - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-05-25
**Phase:** 3-Internationalization (cookie-based, no URL routing)
**Areas discussed:** Locale resolution + cookie shape, validate.ts ↔ intl bridge, Catalog structure, Provider mounting + LocaleSwitcher UX, Intl formatter utilities (user-added post initial commit)

---

## Gray Area Selection

| Area | Selected for Discussion |
|------|-------------------------|
| Locale resolution + cookie shape | ✓ |
| validate.ts ↔ intl bridge | ✓ |
| Catalog structure (en.json/es.json shape) | ✓ |
| Provider mounting + LocaleSwitcher UX | ✓ |

All four selected for discussion.

---

## Locale resolution + cookie shape

### Cookie name

| Option | Description | Selected |
|--------|-------------|----------|
| `${APP_NAME}:locale` | Mirror del SESSION_STORAGE pattern | ✓ |
| `NEXT_LOCALE` | Convención hardcodeada de next-intl | |
| `locale` | Minimalista sin namespace | |

**User's choice:** `${APP_NAME}:locale`.
**Notes:** Coherente con el pattern existente. `wolfden:locale` para el owner, `<app>:locale` para futuros consumidores.

### TTL

| Option | Description | Selected |
|--------|-------------|----------|
| 1 año | Persistente, mirror de UX SaaS | ✓ |
| Session-only | Re-detecta cada sesión | |
| 30 días | Compromiso intermedio | |

**User's choice:** 1 año.

### Proxy involvement

| Option | Description | Selected |
|--------|-------------|----------|
| No — resolución por request directo | getLocale() lee cookies()/headers() directo | ✓ (+ getUserLocale extension) |
| Sí — proxy setea header `x-locale` | Más eficiente pero acopla intl a proxy | |

**User's choice:** No — pero **agregó scope**: además de `getLocale()` (que lee cookies + headers + default), debe existir **`getUserLocale()`** que lee la preferencia almacenada en la session del user autenticado. Resolution order resultante:

1. `getUserLocale()` (session preference)
2. cookie `${APP_NAME}:locale`
3. Accept-Language header
4. `DEFAULT_LOCALE`

**Impact:** Phase 3 extiende `DBUser` con `locale?: SupportedLocale` field. `BasicUser` no lo incluye (no es identidad); `FullUser` sí. `getUserLocale()` lee via `authorization()` que es mock hasta Phase 8 — comportamiento correcto: anónimos caen al cookie/AL/default.

---

## validate.ts ↔ intl bridge

| Option | Description | Selected |
|--------|-------------|----------|
| A. Dependency injection (`t` opcional) | validate(schema, data, t?) | |
| B. validateI18n() wrapper en intl | Wrapper hace bridge, validate puro stays | |
| C. Mover validate a intl | Refactor masivo | |
| D. Loosen boundary | Eslint exception | |
| **Frontend traduce keys** | Server NO traduce, devuelve keys crudas en `fields` flat object. Cliente resuelve con `useTranslations()`. | ✓ |

**User's choice:** Keys quedan crudas. **Server entrega keys, cliente traduce**. La validación devuelve `details.fields: Record<string, string>` donde el value es la i18n key (no el msg traducido). El frontend la mapea opcionalmente con `useTranslations()(key)`. Si `details.fields` no llega → no hay errores de validation (treat as undefined).

**Notes:** Decisión más limpia que las opciones presentadas. Beneficios:
- `services/validate.ts` **NO importa** de `modules/intl/` — boundary preservada limpia
- **No hay validateI18n wrapper** — código más simple
- Cliente decide cómo renderizar (puede mostrar la key como debug, o resolverla)
- Server-side no necesita el locale del request para formatear errores
- `Exception.details.fields` es naturalmente opcional — si no falla validation, no aparece

### Details shape

| Option | Description | Selected |
|--------|-------------|----------|
| `fields: { [path]: msg }` flat object | path con `.join(".")` | ✓ |
| `fields: { [path]: { message, key } }` | includes debug info | |
| Conservar `params: [[path,msg]]` | sin shape change | |

**User's choice:** flat object. Refactor de `validate.ts` cambia el shape de `details.params` (tuples) → `details.fields` (Record<string,string>).

---

## Catalog structure

| Option | Description | Selected |
|--------|-------------|----------|
| A. Nested + un archivo por locale | `messages/en.json` con `{auth:{email:{required:"..."}}}` | ✓ |
| B. Flat keys | `{"auth.email.required":"..."}` | |
| C. Nested + per-namespace files | `messages/en/auth.json` + ... | |

**User's choice:** A.
**Notes:** next-intl idiomatic, type-safe scoping, simple para v1.

### Namespaces v1

| Namespace | Selected |
|-----------|----------|
| auth | ✓ |
| db / errors (treated as 2 separate top-level: `db.*` and `errors.*`) | ✓ |
| ui (placeholders Phase 6+) | ✓ |
| settings (placeholders Phase 9) | ✓ |

**User's choice:** All four selected. Final 5 top-level namespaces: `auth`, `db`, `errors`, `ui`, `settings`. `ui` y `settings` quedan con placeholders mínimos en Phase 3; los completa cada phase consumidora.

---

## Provider mounting + LocaleSwitcher UX

### Mechanism

| Option | Description | Selected |
|--------|-------------|----------|
| A. Server action + router.refresh() | setLocale wrapped en safe(), client refresh | ✓ |
| C. Híbrido | Cookie client + action async para sync | |
| B. Client-only + reload() | Sin server action | |

**User's choice:** A.
**Notes:** Idiomatic Next 16, coherente con safe()/validate()/Logger pattern, no requiere reload.

### User sync

| Option | Description | Selected |
|--------|-------------|----------|
| Sí, en el mismo server action | setLocale chequea authorization() + findOneAndUpdate | ✓ |
| No — cookie wins, user.locale solo en signup/preferences | | |

**User's choice:** Sync en el mismo action.
**Notes:** Consistencia inmediata. Para users anonymous el branch no-auth se skipea; para auth users el update es atomic.

---

---

## Intl formatter utilities (user-added post initial commit)

User added scope: helpers de formato locale-aware en `src/modules/intl/helpers/`.

**Pattern decisión:** funciones puras que aceptan `locale: SupportedLocale` como parámetro explícito, basadas en `Intl.*` nativo (zero deps externas). Misma API para server + client.

**Splits decidido:**
- `format-number.ts` → `formatNumber`, `formatCurrency`, `formatPercent`, `formatThousand`
- `format-date.ts` → `formatDate`, `formatTime`, `formatDateTime`, `formatRelativeTime`
- `format-list.ts` → `formatList`
- `index.ts` (barrel)

**Notes:** Detalle en CONTEXT.md D-40..D-44. Decisión de NO usar `useFormatter()` de next-intl (bifurca API server/client + requiere provider context); pure functions son simétricas. La pérdida es perder presets via `messages.json formats: {}` — diferido a v2 si aparece necesidad.

---

## Claude's Discretion

- **next-intl@^4.11.1** version pin (verified en init research).
- **Accept-Language matcher** hand-rolled en `src/modules/intl/helpers/accept-language.ts`. Sin `@formatjs/intl-localematcher` (vendor lock-in mínimo).
- **Cookie path:** `/`. **sameSite:** `lax`. **httpOnly:** `false` (no es token, switcher puede necesitar leerla client-side).
- **Module structure** mirror de session/database (server/, client/, constants/, helpers/, types/, interfaces/).
- **DBUser extension**: `locale?: SupportedLocale` con `enum: SUPPORTED_LOCALES` en el schema. NO incluido en `BasicUser` (no es identidad), SÍ en `FullUser`.
- **Catalog placeholders mínimos** para `ui` y `settings` namespaces (Phase 6+/Phase 9 los pueblan).
- **AGENTS.md** sub-sección "i18n" documenta el resolution order, conventions, anti-patterns.
- **`errors.internal`** declarado en ambos catalogs (Phase 2 D-39 masking hardcodea esa key).
- **Order de commits sugerido** documentado en CONTEXT D-39 paragraph (13 commits atómicos).
- **`<LocaleSwitcher />` entrega-standalone**, mount real en topbar es Phase 9.

## Deferred Ideas

- URL routing con `/[locale]/` segments — explicit owner rejection
- validateI18n wrapper en intl — innecesario (frontend traduce)
- Pluralización avanzada (ICU) — diferido
- Date/Number/Currency formatters — diferido
- RTL support — v2
- Más de 2 locales — convención abierta
- Magic-link / email templates i18n — Phase 8
- `/settings/language` page UI completa — Phase 9
- type-safe message keys via `IntlMessages` — diferido pero RECOMENDADO si entra fácil en planning
- WR-04..WR-06 desde Phase 2 — siguen diferidos
- eslint-plugin-boundaries v5→v6 migration — sigue diferido
