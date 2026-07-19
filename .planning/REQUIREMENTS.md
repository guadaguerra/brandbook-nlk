# Requirements: template-next-wolfden

**Defined:** 2026-05-10
**Core Value:** Convenciones tan claras y replicables que cualquier IA escribe código indistinguible del que escribiría el dueño.

## v1 Requirements

### Foundations

- [x] **FOUND-01**: `ExceptionCode` deja de ser `declare enum` y emite código en runtime, de modo que `Exception.isException()` y `Exception.from()` clasifican correctamente errores en producción. ✓ Plan 01-02 (2026-05-10)
- [x] **FOUND-02**: Códigos nuevos sumados a `ExceptionCode`: `INVALID_CREDENTIALS`, `EMAIL_NOT_VERIFIED`, `USER_ALREADY_EXISTS`, `INVALID_RESET_TOKEN`, `EXPIRED_RESET_TOKEN`, `WEAK_PASSWORD`, `TOKEN_INVALID`, `RATE_LIMITED`, `EMAIL_TAKEN`. ✓ Plan 01-02 (2026-05-10)
- [x] **FOUND-03**: Renombre `src/constants/enviroments.ts` → `src/constants/environments.ts` (corrige typo histórico), todos los imports siguen funcionando. ✓ Plan 01-01 (2026-05-11)
- [x] **FOUND-04**: Existe `src/proxy.ts` (Next 16 rename de `middleware.ts`) con runtime `nodejs`, lista para alojar la lógica de session/i18n.
- [x] **FOUND-05**: Todas las llamadas a `cookies()`, `headers()`, `params` y `searchParams` están `await`-eadas en server components y server actions (sin warnings de Next 16 en build). ✓ Plan 01-06 (2026-05-11)
- [x] **FOUND-06**: `eslint-plugin-boundaries` configurado y bloqueando imports cross-domain (modules/X no importa modules/Y a menos que Y sea infra: database/session/intl/theme).
- [x] **FOUND-07**: `safe.ts` propaga `redirect()` / `notFound()` de Next sin tragárselos (digest check correcto).

### Database (Mongo + Mongoose)

- [x] **DB-01**: `src/modules/database/connect.ts` cachea la connection-promise en `globalThis` para evitar connection-storms en serverless y `OverwriteModelError` en HMR.
- [x] **DB-02**: Helper `defineModel(name, schema)` resuelve el patrón `mongoose.models.X ?? mongoose.model(...)` y registra al modelo en el `db` namespace existente.
- [x] **DB-03**: `serialize()` maneja `ObjectId` (stringify), `Date` (ISO), y previene ciclos infinitos con `WeakSet`.
- [x] **DB-04**: `DBCollection` enum se mantiene como punto de extensión documentado (consumidores pre-mock no se enteran del cambio).
- [x] **DB-05**: `UserModel` real con schema Mongoose, `toJSON` transform que strippea `password` + `__v` y stringifica `_id`. Sirve de referencia para futuros modelos.
- [x] **DB-06**: Variable de entorno `MONGODB_URI` declarada en `src/constants/environments.ts` (única reader permitida) y consumida por `connect.ts`.

### Internationalization (next-intl, sin URL routing)

- [x] **I18N-01**: next-intl integrado en modo "sin i18n routing" — locale se resuelve por request via cookie de preferencia con fallback a `Accept-Language` matcheado contra el set hardcodeado de locales (`en`, `es`). **Sin segmentos `/[locale]/` en URLs.**
- [x] **I18N-02**: Módulo `src/modules/intl/` con `server/queries.ts` (`getT()`), `client/provider.tsx`, `validator.ts`, y constantes (`SUPPORTED_LOCALES`, `DEFAULT_LOCALE`, `LOCALE_COOKIE`).
- [x] **I18N-03**: Bridge zod → i18n: `validate()` resuelve las claves zod (`auth.email.required`) al locale del request antes de devolver `Exception.details.fields`.
- [x] **I18N-04**: Diccionarios `messages/en.json` y `messages/es.json` con todas las claves usadas por la plantilla (auth/db/errors/ui/settings).
- [x] **I18N-05**: Componente `<LocaleSwitcher />` (cliente) que escribe la cookie y dispara revalidate via server action.
- [x] **I18N-06**: Página `/settings/language` permite seleccionar el idioma del usuario y persistirlo en la cookie.

### Theming (CSS vars + Tailwind 4)

- [x] **THEME-01**: `src/app/globals.css` define tokens semánticos (`--color-primary`, `--color-bg`, etc.) dentro de `@theme` y overrides para `[data-theme="dark"]` (sin `tailwind.config.js`, sin `next-themes`).
- [x] **THEME-02**: Módulo `src/modules/theme/` con `server/queries.ts` (lee cookie), `server/actions.ts` (setea cookie), `client/provider.tsx`, `components/theme-toggle.tsx`, `hooks/use-theme.ts`.
- [ ] **THEME-03**: SSR sin flicker: el `<html>` se renderiza con `data-theme="..."` leído de cookie en el server. Inline script en `<head>` solo para resolver `system` antes del primer paint.
- [x] **THEME-04**: Theme switcher visible en topbar dashboard y en `/settings/theme`.
- [ ] **THEME-05**: Constantes `THEME_STORAGE` (nombre de cookie) declaradas en `src/constants/index.ts`.

### UI Primitives

- [ ] **UI-01**: `Button` con variantes `solid` / `outline` / `soft` / `text` (extensible) y colores semánticos TBD (primary, secondary, success, warning, danger). Sizes `sm` / `md` / `lg`. Estados disabled + loading.
- [ ] **UI-02**: `Link` con las mismas variantes que `Button`, integrado con `next/link`.
- [x] **UI-03**: Form fields primitives: `Input`, `Textarea`, `Select`, `Checkbox`, `Radio` — todos consumen `useFormField` para estado de error i18n.
- [ ] **UI-04**: Form composition primitives: `FormField`, `FormLabel`, `FormError`, `FormHint`, `FormDescription`.
- [ ] **UI-05**: Overlays: `Modal`, `Dialog`, `Sheet`, `Popover` con focus trap, esc-to-close, click-outside, animaciones coherentes.
- [ ] **UI-06**: `Toast` system: módulo `src/modules/toast/` con hook `useToast()` y `<Toaster />` montado en root layout. Tipos `success` / `error` / `warning` / `info`.
- [ ] **UI-07**: `Card` (header + content + footer slots) y `Table` (head/body/row/cell + paginable).
- [ ] **UI-08**: Visual-feedback primitives: `Spinner`, `Skeleton`, `Alert`, `Badge`, `EmptyState`, `Kbd`.
- [ ] **UI-09**: Navigation primitives: `Tabs`, `Breadcrumb`, `Pagination`, `Avatar`, `Tooltip`, `Menu` / `Dropdown`.

### Forms (Zustand + Zod custom)

- [x] **FORM-01**: `createFormStore<Body, Result>(schema, action, initial)` crea un store Zustand por form con estado `values`, `errors`, `touched`, `isSubmitting`.
- [x] **FORM-02**: `FormProvider` + `useForm()` hook para acceder al store, `useFormField(name)` para integrarse con los primitives (UI-03).
- [x] **FORM-03**: Bridge `Exception.details.fields` → claves i18n por campo: si la server action tira `Exception` con `details: { fields: { email: "auth.email.taken" } }`, el form enrutea el mensaje al field correcto.
- [x] **FORM-04**: Async validation: hook `useAsyncFieldValidation(name, fn)` para validar contra server-side (ej: email-taken) mientras el usuario tipea, con debounce.

### Authentication & Session (custom cookie + argon2id)

- [ ] **AUTH-01**: `signIn(body)` server action — valida email/password, verifica argon2id, emite cookie de sesión JWT (jose), devuelve resultado o `Exception("INVALID_CREDENTIALS")`.
- [ ] **AUTH-02**: `signUp(body)` server action — verifica email único, hashea con argon2id, crea User, dispara verify-email vía `EmailService` adapter, emite sesión.
- [ ] **AUTH-03**: `signOut()` server action — borra cookie de sesión.
- [ ] **AUTH-04**: `forgotPassword(body)` server action — genera token (SHA-256 hash at rest), guarda en DB con expiración, dispara email via adapter.
- [ ] **AUTH-05**: `resetPassword(token, body)` server action — consume el token atómicamente (`findOneAndUpdate` con `consumed: false` + `expiresAt > now`), valida nuevo password, hashea, emite sesión.
- [ ] **AUTH-06**: `verifyEmail(token)` server action — consume el token atómicamente, marca email como verificado.
- [ ] **AUTH-07**: `authorization()` real reemplaza el mock, lee cookie de sesión, verifica firma JWT, hidrata User desde DB. Mantiene el contrato actual `[error, auth]`.
- [ ] **AUTH-08**: Rate-limiting primitive in-memory aplicado a `signIn`, `signUp`, `forgotPassword`, `verifyEmail`, `resetPassword` (configurable por env).
- [ ] **AUTH-09**: Argon2id vía `@node-rs/argon2` con parámetros OWASP 2025 (19 MiB / 2 iter / 1 parallelism). NUNCA importado desde `src/proxy.ts`.
- [ ] **AUTH-10**: Variables de entorno `SESSION_SECRET` (firma JWT) declaradas en `src/constants/environments.ts`.

### Adapters (Email, Upload, Error Tracking)

- [x] **ADPT-01**: Interfaz `EmailService` en `src/services/email.ts` con métodos `send(to, template, data)`. Implementación default es mock que loguea con `Logger`.
- [x] **ADPT-02**: Factory `getEmailService()` lee `EMAIL_DRIVER` env y devuelve la implementación; cada proyecto enchufa Resend/Mailgun/Nodemailer detrás de la interfaz.
- [x] **ADPT-03**: Interfaz `UploadService` en `src/services/upload.ts` con métodos `put(file, key)` y `getUrl(key)`. Mock default escribe a `public/uploads/` y devuelve URL local.
- [x] **ADPT-04**: Factory `getUploadService()` lee `UPLOAD_DRIVER` env y devuelve la implementación; cada proyecto enchufa S3/UploadThing/Vercel Blob.
- [x] **ADPT-05**: `Logger` expone hook `logger.onLog(handler)` para registro de transports remotos. Sin SDK shipped.
- [x] **ADPT-06**: `Exception` expone hook `Exception.onReport(handler)` para reportar a un error tracker (Sentry/etc.) sin atar la plantilla a ningún vendor.
- [x] **ADPT-07**: Request-correlation ID generado en `proxy.ts`, propagado via `AsyncLocalStorage`, incluido automáticamente en `Logger` y en `Exception.details`.

### Pages & Layouts

- [ ] **PAGE-01**: `/sign-in` page con form completo (email + password), integra `signIn` action y muestra errores i18n por field.
- [ ] **PAGE-02**: `/sign-up` page con form completo (email + password + confirm), integra `signUp` action.
- [ ] **PAGE-03**: `/forgot-password` page con form de email + integra `forgotPassword` action, muestra "te enviamos un email" como success state.
- [ ] **PAGE-04**: `/reset-password/[token]` page con form de nuevo password + integra `resetPassword` action.
- [ ] **PAGE-05**: `/verify-email/[token]` page que dispara `verifyEmail` action en server side y muestra success/error.
- [ ] **PAGE-06**: Layout autenticado `(dashboard)/` con auth gate via `authorization()` en el layout, sidebar de navegación, topbar (con theme toggle + locale switcher + user menu).
- [ ] **PAGE-07**: `/settings/profile` — edita display name, avatar (via `UploadService`). Sirve de CRUD reference completa: form + action + i18n + toast + upload.
- [ ] **PAGE-08**: `/settings/password` — cambio de password autenticado (verifica current + setea new).
- [ ] **PAGE-09**: `/settings/language` — cambia locale del usuario (cookie + persistencia).
- [ ] **PAGE-10**: `/settings/theme` — cambia tema del usuario (cookie + persistencia).
- [ ] **PAGE-11**: `error.tsx`, `loading.tsx`, `not-found.tsx` por route group con diseño coherente y mensajes i18n.
- [ ] **PAGE-12**: `app/global-error.tsx` (catch-all en root) para catástrofes que rompen el root layout.

### Testing

- [ ] **TEST-01**: Vitest configurado con jsdom, `vite-tsconfig-paths`, RTL (`@testing-library/react`).
- [ ] **TEST-02**: Vitest unit tests para primitives de services: `safe`, `validate`, `serialize`, `Exception` (incluye regression para fix de FOUND-01), `Logger`.
- [ ] **TEST-03**: Vitest unit tests para auth utilities: password hashing (argon2id), JWT (jose), Zod schemas con claves i18n.
- [ ] **TEST-04**: Playwright configurado para Next 16, `mongodb-memory-server` como replica set para isolation E2E.
- [ ] **TEST-05**: Playwright E2E del flujo sign-in completo (form → action → cookie → dashboard redirect).
- [ ] **TEST-06**: Playwright E2E del flujo sign-up + verify-email (mock email service capturando el token).
- [ ] **TEST-07**: `test-utils/` con providers de Session, Intl, Theme para usar en tests de componentes.
- [ ] **TEST-08**: Vitest unit tests del **motor de forms** (`src/modules/forms/`): máquina de estados control/object/array, los 12 métodos de `FormArray` (incluye regression de move/swap reactividad, `length`/`isEmpty`, y el crash de tipo-null en Reset — bugs hallados en Phase 07.1), anidamiento recursivo D-36, validación sync/async + debounce, y el bridge de errores server → field.
- [ ] **TEST-09**: Vitest + RTL unit tests de los **UI primitives** (`src/components/*`): render por-variante/size/color, contrato común de props (ref, className merge, `...props` spread, focus-visible ring), y RSC-vs-client boundary.
- [ ] **TEST-10**: Vitest + RTL tests de los **forms field components** (`Input`/`Textarea`/`Select`/`Checkbox`/`Radio`/`FieldError`/`Form`): binding a control, validación en change/blur, render de error i18n, y submit gate.

### DevX

- [ ] **DEVX-01**: Husky v9 instalado (`bunx husky init`, `prepare: husky` script — sin `install` suffix deprecado).
- [ ] **DEVX-02**: lint-staged corre `eslint --fix` + `prettier --write` sobre archivos staged en pre-commit hook.
- [ ] **DEVX-03**: commitlint con `@commitlint/config-conventional` validando mensajes en commit-msg hook. Configuración NO restringe scopes (compat con commits de GSD).
- [ ] **DEVX-04**: `.vscode/settings.json` con format-on-save, eslint auto-fix, default formatter Prettier.
- [ ] **DEVX-05**: `.vscode/extensions.json` con recomendaciones (Prettier, ESLint, Tailwind CSS IntelliSense, Mongoose Snippets).
- [ ] **DEVX-06**: `.env.example` con todas las env vars declaradas y comentarios.
- [ ] **DEVX-07**: Bun versión pinneada (`.bun-version`, `engines.bun` en `package.json`, `engine-strict=true` en `.npmrc`).

### SEO + Security + Observability

- [ ] **SEO-01**: `app/sitemap.ts`, `app/robots.ts`, `app/opengraph-image.tsx` con defaults sensatos y patrón ejemplo de `generateMetadata`.
- [ ] **SEO-02**: Helper JSON-LD para inyectar structured data desde server components.
- [ ] **SEO-03**: `next/font` configurado en root layout con preload + display swap (ejemplo concreto).
- [ ] **SEC-01**: Security headers en `next.config.ts`: CSP en `report-only` mode, HSTS, Referrer-Policy, Permissions-Policy.
- [ ] **OBS-01**: `/api/health` endpoint que devuelve `{ status: "ok", uptime, timestamp }`.
- [ ] **OBS-02**: `@next/bundle-analyzer` configurado detrás de `ANALYZE=true` env.

## v2 Requirements

Diferidos a futuro. Trackeados pero fuera del scope de v1.

### v2 Auth & Forms

- **V2-AUTH-01**: Session refresh rolling (re-issue de token cuando > 50% lifetime elapsed)
- **V2-AUTH-02**: Magic-link como método alternativo de sign-in
- **V2-AUTH-03**: 2FA / TOTP
- **V2-AUTH-04**: OAuth providers (Google, GitHub, etc.) detrás del mismo contrato `authorization()`
- **V2-FORM-01**: useActionState bridge (RSC progressive enhancement)
- **V2-CLIENT-01**: `useUser()` / `useOptionalUser()` hooks (hoy la sesión se pasa via props desde server components)

### v2 Observability

- **V2-OBS-01**: JSON logs estructurados en prod / pretty en dev (upgrade automático del `Logger`)
- **V2-OBS-02**: Command palette (cmd+k) si capacity lo permite

### v2 Infra

- **V2-INFRA-01**: Layout público (landing) con header/footer si emerge un proyecto que necesite marketing-pages
- **V2-INFRA-02**: GitHub Actions CI baseline (install + lint + typecheck + build + test)
- **V2-INFRA-03**: Migración a Mongoose v9 cuando v8 EOL se acerque
- **V2-INFRA-04**: Cookie consent / GDPR banner (cuando un proyecto consumidor lo necesite)

## Out of Scope

Excluidos explícitamente. Documentados para prevenir scope creep y "por qué no incluiste X" futuros.

| Feature | Reason |
|---------|--------|
| shadcn/ui | Conflicto con audit-by-inspection — copy-paste components no se sienten "como los escribió el dueño" |
| Radix UI como hard dep | Mismo motivo: introducimos primitives propios; Radix sólo como inspiración de comportamiento |
| `class-variance-authority` (cva) / tailwind-variants | Su valor principal es shadcn — sin shadcn, no aportan |
| `next-themes` | El módulo theme propio cubre el caso sin la dep |
| NextAuth / Auth.js / Better-Auth / Lucia / Clerk | Auth custom es decisión explícita en PROJECT.md |
| react-hook-form / formik | Forms custom con Zustand son decisión explícita |
| tRPC / GraphQL | Server actions con `safe()` cubren el caso |
| Prisma / Drizzle | Mongoose es decisión explícita |
| Tanstack Query / SWR | Estado server-side se compone con Server Components + actions; no hay query layer client |
| Sentry / Axiom / PostHog / Datadog SDKs | Adapter pattern: cada proyecto enchufa lo que quiera detrás de los hooks de Logger/Exception |
| Resend / Mailgun / SendGrid SDKs | Adapter pattern: EmailService interface, cada proyecto enchufa |
| UploadThing / Vercel Blob / S3 SDKs | Adapter pattern: UploadService interface, cada proyecto enchufa |
| Inngest / Trigger.dev / QStash | Background jobs diferidos a v2 / al primer proyecto que los necesite |
| GitHub Actions / CircleCI workflow | Cada proyecto define su propio pipeline; la plantilla no impone |
| Layout público (landing) | Las auth pages tienen su propio layout mínimo centrado; no hay marketing landing en v1 |
| Locale routing (`/es/`, `/en/` segments) | Decisión explícita: locale se resuelve por cookie + Accept-Language, sin segmentos en URL |
| Session refresh rolling | Diferido a v2; v1 usa fixed-lifetime tokens |
| useUser / useOptionalUser hooks | Diferido a v2; v1 pasa la sesión via props desde Server Components |
| `cmdk` / `kbar` (command palette) | Diferido a v2; importar lib conflictúa con audit-by-inspection |
| Payments scaffolding (Stripe, etc.) | Demasiado específico; cada proyecto lo implementa |
| RBAC / permissions framework | Específico al dominio del proyecto consumidor |

## Traceability

Cuál fase cubre cuál requirement — esta tabla se llena durante la creación del roadmap.

| Requirement | Phase | Status |
|-------------|-------|--------|
| FOUND-01 | Phase 1 / Plan 01-02 | ✓ Complete (2026-05-10) |
| FOUND-02 | Phase 1 / Plan 01-02 | ✓ Complete (2026-05-10) |
| FOUND-03 | Phase 1 / Plan 01-01 | ✓ Complete (2026-05-11) |
| FOUND-04 | Phase 1 | Complete |
| FOUND-05 | Phase 1 / Plan 01-06 | ✓ Complete (2026-05-11) |
| FOUND-06 | Phase 1 | Complete |
| FOUND-07 | Phase 1 | Complete |
| DB-01 | Phase 2 | Complete |
| DB-02 | Phase 2 | Complete |
| DB-03 | Phase 2 / Plan 02-07 | ✓ Complete (2026-05-23) |
| DB-04 | Phase 2 | Complete |
| DB-05 | Phase 2 | Complete |
| DB-06 | Phase 2 | Complete |
| I18N-01 | Phase 3 | Complete |
| I18N-02 | Phase 3 | Complete |
| I18N-03 | Phase 3 | Complete |
| I18N-04 | Phase 3 | Complete |
| I18N-05 | Phase 3 | Complete |
| I18N-06 | Phase 3 | Complete |
| THEME-01 | Phase 4 | Complete |
| THEME-02 | Phase 4 | Complete |
| THEME-03 | Phase 4 | Pending |
| THEME-04 | Phase 4 | Complete |
| THEME-05 | Phase 4 | Pending |
| UI-01 | Phase 6 | Pending |
| UI-02 | Phase 6 | Pending |
| UI-03 | Phase 13 | Pending (functional wiring delivered Phase 7 per D-18) |
| UI-04 | Phase 13 | Pending (functional wiring delivered Phase 7 per D-18) |
| UI-05 | Phase 6 | Pending |
| UI-06 | Phase 6 | Pending |
| UI-07 | Phase 6 | Pending |
| UI-08 | Phase 6 | Pending |
| UI-09 | Phase 6 | Pending |
| FORM-01 | Phase 7 | Complete |
| FORM-02 | Phase 7 | Complete |
| FORM-03 | Phase 7 | Complete |
| FORM-04 | Phase 7 | Complete |
| AUTH-01 | Phase 8 | Pending |
| AUTH-02 | Phase 8 | Pending |
| AUTH-03 | Phase 8 | Pending |
| AUTH-04 | Phase 8 | Pending |
| AUTH-05 | Phase 8 | Pending |
| AUTH-06 | Phase 8 | Pending |
| AUTH-07 | Phase 8 | Pending |
| AUTH-08 | Phase 8 | Pending |
| AUTH-09 | Phase 8 | Pending |
| AUTH-10 | Phase 8 | Pending |
| ADPT-01 | Phase 5 | Complete |
| ADPT-02 | Phase 5 | Complete |
| ADPT-03 | Phase 5 | Complete |
| ADPT-04 | Phase 5 | Complete |
| ADPT-05 | Phase 5 | Complete |
| ADPT-06 | Phase 5 | Complete |
| ADPT-07 | Phase 5 | Complete |
| PAGE-01 | Phase 9 | Pending |
| PAGE-02 | Phase 9 | Pending |
| PAGE-03 | Phase 9 | Pending |
| PAGE-04 | Phase 9 | Pending |
| PAGE-05 | Phase 9 | Pending |
| PAGE-06 | Phase 9 | Pending |
| PAGE-07 | Phase 9 | Pending |
| PAGE-08 | Phase 9 | Pending |
| PAGE-09 | Phase 9 | Pending |
| PAGE-10 | Phase 9 | Pending |
| PAGE-11 | Phase 9 | Pending |
| PAGE-12 | Phase 9 | Pending |
| TEST-01 | Phase 10 | Pending |
| TEST-02 | Phase 10 | Pending |
| TEST-03 | Phase 10 | Pending |
| TEST-04 | Phase 10 | Pending |
| TEST-05 | Phase 10 | Pending |
| TEST-06 | Phase 10 | Pending |
| TEST-07 | Phase 10 | Pending |
| TEST-08 | Phase 10 | Pending |
| TEST-09 | Phase 10 | Pending |
| TEST-10 | Phase 10 | Pending |
| DEVX-01 | Phase 11 | Pending |
| DEVX-02 | Phase 11 | Pending |
| DEVX-03 | Phase 11 | Pending |
| DEVX-04 | Phase 11 | Pending |
| DEVX-05 | Phase 11 | Pending |
| DEVX-06 | Phase 11 | Pending |
| DEVX-07 | Phase 11 | Pending |
| SEO-01 | Phase 11 | Pending |
| SEO-02 | Phase 11 | Pending |
| SEO-03 | Phase 11 | Pending |
| SEC-01 | Phase 11 | Pending |
| OBS-01 | Phase 11 | Pending |
| OBS-02 | Phase 11 | Pending |

**Coverage:**
- v1 requirements: 88 total
- Mapped to phases: 88 (100%)
- Unmapped: 0

---
*Requirements defined: 2026-05-10*
*Last updated: 2026-05-10 — roadmap traceability filled (11 phases)*
