# Roadmap: template-next-wolfden

**Created:** 2026-05-10
**Granularity:** fine (8–12 phases)
**Total v1 requirements:** 88
**Coverage:** 88/88 mapped (100%)
**Core value:** Convenciones tan claras y replicables que cualquier IA escribe código indistinguible del que escribiría el dueño.

---

## Phases

- [x] **Phase 1: Foundations & Hardening** — Arreglar bugs latentes, agregar codemods Next 16, declarar env vars / exception codes / boundaries antes de construir nada encima.
- [x] **Phase 2: Database (Mongoose)** — Reemplazar el mock por Mongoose real conservando el contrato `db` y la registry `DBCollection`.
- [x] **Phase 3: Internationalization (cookie-based, no URL routing)** — next-intl integrado por cookie + Accept-Language, sin segmentos `/[locale]/`.
- [x] **Phase 4: Theming (CSS vars + Tailwind 4)** — Dark/light mode vía `@theme` tokens + cookie + SSR sin flicker.
- [x] **Phase 5: Adapters & Observability Hooks** — `EmailService`/`UploadService` con mocks default, hooks de `Logger`/`Exception` para transports remotos, correlation ID via `AsyncLocalStorage`. (completed 2026-06-04)
- [x] **Phase 6: UI Primitives & Toast** — Button/Link/overlays/feedback/navigation primitives + sistema de toast montado en root layout. (completed 2026-06-06)
- [x] **Phase 7: Forms + Form Fields** — Sistema de forms Zustand+Zod custom, bridge a Exception fields, primitives `Input`/`Textarea`/`Select`/`Checkbox`/`Radio` + composición. (completed 2026-07-12)
- [x] **Phase 7.1: Forms Hardening & Showcase** *(INSERTED)* — Auditar el motor de forms end-to-end, fix `move`/`swap`, minimizar opts de hooks, limpiar restos de API v1, showcase dedicado `/showcase/form`. (completed 2026-07-14)
- [x] **Phase 7.2: Forms — Reactive Root-Level Validation** *(INSERTED, promoted from backlog 999.3)* — `useFormArray`/`useFormObject` reflejan constraints de nivel raíz (array `.min/.max/.length/.refine`, object `.refine/.superRefine`) en el `isValid`/`status` reactivo + nuevo `rootError`. Cierre definitivo de forms. (completed 2026-07-14)
- [ ] **Phase 8: Authentication (server side)** — Auth custom (argon2id + jose JWT + cookie), todas las server actions de session + rate-limit.
- [ ] **Phase 9: Pages, Layouts & Templates** — Páginas de auth, layout autenticado (dashboard), settings como CRUD reference, plantillas `error/loading/not-found/global-error`.
- [ ] **Phase 10: Testing (Vitest + Playwright)** — Setup completo + unit tests sobre primitives críticos + E2E del flujo sign-in y sign-up.
- [ ] **Phase 11: DevX + SEO + Security + Observability** — Husky/lint-staged/commitlint, `.vscode`, `.env.example`, sitemap/robots/og, CSP headers, `/api/health`, bundle analyzer.
- [ ] **Phase 12: Database/storage adapter factory** — Generalizar `src/modules/database` detrás del patrón adapter+factory de `email`/`upload` (`getDatabaseService()` + drivers, mock default). Bonus: Supabase/Firebase como storage adapter alternativo a S3.

---

## Phase Details

### Phase 1: Foundations & Hardening
**Goal:** Toda primitiva server-side se comporta correctamente en runtime y los guardrails (boundaries, codemods Next 16, ExceptionCode emit) están en su lugar antes de construir cualquier feature encima.
**Depends on:** Nothing (first phase).
**Requirements:** FOUND-01, FOUND-02, FOUND-03, FOUND-04, FOUND-05, FOUND-06, FOUND-07
**Success Criteria** (what must be TRUE):
  1. Un script que tira `{ code: "USER_NOT_FOUND" }` como plain primitive (sin ser instancia de `Exception`) es clasificado correctamente por `Exception.isException()` y reconstruido por `Exception.from()` con el code original preservado.
  2. Los códigos `INVALID_CREDENTIALS`, `EMAIL_NOT_VERIFIED`, `USER_ALREADY_EXISTS`, `INVALID_RESET_TOKEN`, `EXPIRED_RESET_TOKEN`, `WEAK_PASSWORD`, `TOKEN_INVALID`, `RATE_LIMITED`, `EMAIL_TAKEN` pueden usarse en `new Exception(...)` sin errores de tipo.
  3. `bun build` termina sin warnings de deprecación de Next 16 sobre APIs async (`cookies()`, `headers()`, `params`, `searchParams`).
  4. Existe `src/proxy.ts` como named export `proxy(_request)` (Node.js runtime por default — Next 16 throws si se exporta `runtime`), lista para alojar locale negotiation; el rename `enviroments → environments` está completo y todos los imports siguen funcionando.
  5. `bun lint` falla cuando un domain module importa otro domain module (sólo permite infra: database/session/intl/theme).
  6. Una server action que llama `redirect()` o `notFound()` propaga la navegación al cliente — `safe()` no traga el digest.
**Plans:** 8 plans (5 waves)
Plans:
**Wave 1**
- [x] 01-01-rename-environments-PLAN.md — Renombre `enviroments → environments` (Wave 1, FOUND-03) ✓ Completed 2026-05-11 (commits: `2200823`, `3ae900d`)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 01-02-fix-enums-PLAN.md — `ExceptionCode` + `DBCollection` real enums + 9 nuevos códigos + AGENTS.md/CLAUDE.md update (Wave 2, FOUND-01/FOUND-02) ✓ Completed 2026-05-10 (commits: `a66e089`, `dadb0b5`, `2ce4dc8`, `0d9c030`)
- [x] 01-03-declare-environment-stubs-PLAN.md — Declarar `MONGODB_URI`/`SESSION_SECRET`/`EMAIL_DRIVER`/`UPLOAD_DRIVER`/`THEME_STORAGE` (Wave 2, supports later phases)
- [x] 01-04-fix-safe-ts-PLAN.md — `safe.ts` digest fix (`unstable_rethrow` + `NEXT_HTTP_ERROR_FALLBACK`) + `any` cleanup (Wave 2, FOUND-07)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 01-05-create-proxy-placeholder-PLAN.md — `src/proxy.ts` no-op named export (Wave 2, FOUND-04)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 01-07-eslint-boundaries-PLAN.md — `eslint-plugin-boundaries` config (Wave 3, FOUND-06)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 01-06-next16-codemods-PLAN.md — Run `next-async-request-api` + `upgrade` codemods (Wave 5, FOUND-05) ✓ Completed 2026-05-11 (commits: `90d28b5`, `dd99ea4`)

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 01-08-foundations-smoke-check-PLAN.md — `scripts/check-foundations.ts` smoke test (Wave 5, validates FOUND-01)

### Phase 2: Database (Mongoose)
**Goal:** El `db` registry queda enchufado a Mongoose+MongoDB real sin que ningún consumidor (server actions/queries) cambie su forma de uso; los riesgos clásicos de Mongoose en serverless (connection storms, OverwriteModelError) están mitigados.
**Depends on:** Phase 1 (necesita Exception codes nuevos y constants/environments listos).
**Requirements:** DB-01, DB-02, DB-03, DB-04, DB-05, DB-06
**Success Criteria** (what must be TRUE):
  1. `bun dev` con HMR puede recargar cualquier archivo del módulo `database/` un número arbitrario de veces sin tirar `OverwriteModelError`.
  2. Un test de carga (`autocannon -c 50 -d 30`) contra una ruta que hace `db.Users.findOne(...)` no abre más de una conexión por proceso warm — verificable por logs de `mongoose connected`.
  3. Una `User` devuelta por server action al cliente no contiene `_id` raw (llega como string), no contiene `password` ni `__v`, y los campos `Date` están en formato ISO.
  4. `serialize()` aplicado a un objeto con referencia cíclica termina sin stack overflow (cycle-guard con `WeakSet`).
  5. Agregar una colección nueva sólo requiere: (a) sumar entrada en `DBCollection`, (b) crear el model con `defineModel`, (c) registrarlo en `db`. Cero cambios en consumidores existentes.
**Plans:** 11 plans (4 waves)
Plans:

**Wave 1**
- [x] 02-01-install-deps-and-scaffold-PLAN.md — Mongoose + nanoid deps, hybrid folder scaffold, .gitignore .docker/ (Wave 1, supports DB-01/02/05/06)
- [x] 02-02-docker-compose-and-env-example-PLAN.md — mongo:7 replica set + rs.initiate healthcheck + MONGODB_URI in .env.example (Wave 1, DB-06)
- [x] 02-03-add-db-uri-required-exception-PLAN.md — ExceptionCode.DB_URI_REQUIRED enum entry (Wave 1, supports DB-06)
- [x] 02-04-split-common-types-PLAN.md — DBCommonID/CommonID/DBCommonMetadata/DBCommonEnable types + legacy aliases (Wave 1, DB-04/05)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 02-05-connect-and-define-model-PLAN.md — globalThis-cached connect() + defineModel helper + helpers barrel (Wave 2, DB-01/02/06)
- [x] 02-06-plugins-and-constants-PLAN.md — NANOID_SIZE + autoIncrement plugin + softDelete plugin + barrels (Wave 2, supports DB-05)
- [x] 02-07-services-upgrade-serialize-and-masking-PLAN.md — serialize ObjectId duck-type + WeakSet + safe masking SENSITIVE_PREFIXES (Wave 2, DB-03) ✓ Completed 2026-05-23 (commits: `991afaa`, `2b9382d`)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 02-08-user-model-and-db-registry-PLAN.md — UserModel Schema + withUser populate + db.Users swap, delete mocks (Wave 3, DB-04/05)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 02-09-migrate-session-actions-PLAN.md — rewrite 4 db.Users call sites + add await connect() (Wave 4, DB-05)
- [x] 02-10-seed-script-PLAN.md — scripts/seed.ts idempotent + bun run seed (Wave 4, supports DB-05)
- [x] 02-11-extend-smoke-check-PLAN.md — check-foundations Phase 2 assertions (masking, serialize, DB_URI_REQUIRED) (Wave 4, validates DB-03/06)

### Phase 3: Internationalization (cookie-based, no URL routing)
**Goal:** El locale se resuelve por request vía cookie + `Accept-Language` y las claves zod terminan resolviéndose al locale correcto en client y server, sin que ninguna URL incluya segmento de locale.
**Depends on:** Phase 1 (necesita `proxy.ts` y constants listos).
**Requirements:** I18N-01, I18N-02, I18N-03, I18N-04, I18N-05, I18N-06
**Success Criteria** (what must be TRUE):
  1. Visitar `/` con `Accept-Language: es` y sin cookie renderiza textos en español; visitar `/` con cookie `NEXT_LOCALE=en` los renderiza en inglés sin importar el header — y en ambos casos la URL sigue siendo `/`, sin prefijo `/es/` ni `/en/`.
  2. Una server action que tira `Exception("INVALID_REQUEST_BODY", 400, { details: { fields: { email: "auth.email.required" } } })` devuelve al cliente el mensaje resuelto al locale activo del request.
  3. El componente `<LocaleSwitcher />` actualiza la cookie y dispara revalidate; el siguiente render usa el locale nuevo sin reload manual.
  4. `/settings/language` permite elegir entre los locales soportados (`en`, `es`) y la preferencia persiste entre sesiones (cookie).
  5. Los catálogos `messages/en.json` y `messages/es.json` contienen todas las claves que la plantilla referencia (auth/errors/ui/settings); buscar una clave usada en código devuelve match en ambos catálogos.
**Plans:** 12 plans (5 waves)
Plans:

**Wave 1**
- [x] 03-01-install-deps-and-scaffold-PLAN.md — next-intl@^4.11.1 install + LOCALE_COOKIE/LOCALE_COOKIE_MAX_AGE constants + src/modules/intl/ barrel scaffold (Wave 1, I18N-01/02) ✓ Completed 2026-05-25 (commits: `28c7950`, `349089e`, `4179da2`)

**Wave 2** *(blocked on Wave 1)*
- [x] 03-02-intl-constants-and-types-PLAN.md — SUPPORTED_LOCALES + DEFAULT_LOCALE + SupportedLocale type
- [x] 03-03-accept-language-matcher-PLAN.md — matchAcceptLanguage helper (hand-rolled, RFC 4647 § 3.4)
- [x] 03-04-intl-formatter-helpers-PLAN.md — formatNumber/formatCurrency/formatDate/formatList/relativeFromNow

**Wave 3** *(blocked on Wave 2)*
- [x] 03-05-validate-shape-refactor-PLAN.md — validate() devuelve details.fields flat object (path.join("."))
- [x] 03-06-dbuser-locale-extension-PLAN.md — DBUser.locale field + schema enum + variant updates ✓ Completed 2026-05-25 (commits: `bd05971`, `d8462bd`)
- [x] 03-07-intl-server-queries-PLAN.md — getUserLocale/getRequestLocale/getLocale chain ✓ Completed 2026-05-26 (commit: `7a01f92`)

**Wave 4** *(blocked on Wave 3)*
- [x] 03-08-next-intl-plugin-wire-PLAN.md — next.config.ts wrapper + src/i18n/request.ts
- [x] 03-09-set-locale-action-PLAN.md — setLocale server action + validator + revalidatePath

**Wave 5** *(blocked on Wave 4)*
- [x] 03-10-provider-mount-and-augmentation-PLAN.md — NextIntlClientProvider in layout + IntlMessages augmentation
- [x] 03-11-messages-catalogs-PLAN.md — messages/en.json + messages/es.json seeded ✓ Completed 2026-05-26 (commits: `10d7d6e`, `e0ebf9e`)
- [x] 03-12-locale-switcher-agents-and-smoke-PLAN.md — LocaleSwitcher component + AGENTS.md i18n section + smoke-check extensions ✓ Completed 2026-05-26 (commits: `f9f9d61`, `a277a3e`, `2b80a2f`)

### Phase 4: Theming (CSS vars + Tailwind 4)
**Goal:** El usuario puede alternar entre tema claro/oscuro/system con persistencia en cookie y sin flash de pantalla blanca en navegaciones SSR.
**Depends on:** Phase 1 (constants `THEME_STORAGE`).
**Requirements:** THEME-01, THEME-02, THEME-03, THEME-04, THEME-05
**Success Criteria** (what must be TRUE):
  1. Recargar una página autenticada en tema `dark` no muestra flash blanco entre el primer paint y la hidratación.
  2. Cambiar el tema desde el toggle de la topbar persiste la elección en cookie; recargar la misma página o abrir otra ruta mantiene el tema.
  3. Sin cookie de tema y con `prefers-color-scheme: dark` en el OS, el primer render usa tema oscuro vía inline script antes del primer paint.
  4. Cambiar un token semántico en `@theme` (ej `--color-primary`) actualiza visualmente todas las superficies que usan utilidades Tailwind derivadas sin tocar componentes.
  5. `/settings/theme` permite cambiar tema con la misma UI que el toggle de la topbar y persiste igual.
**Plans:** 12 plans (7 waves)
Plans:

**Wave 1**
- [x] 04-01-constants-and-env-stub-PLAN.md — THEME_STORAGE + THEME_STORAGE_MAX_AGE derived constants in `src/constants/index.ts` + drop unused env stub at `src/constants/environments.ts:11` (Wave 1, THEME-05)
- [x] 04-02-theme-module-scaffold-PLAN.md — `src/modules/theme/{constants/themes.ts, types/theme.ts, server/validator.ts, interfaces/index.ts}` scaffold: THEME_MODES, ThemeMode, DEFAULT_THEME, SetThemeBody zod with i18n key (Wave 1, THEME-02)
- [x] 04-03-globals-css-rewrite-PLAN.md — Rewrite `src/app/globals.css` with `@theme inline` (brand scale 50..950 + flat feedback/surface + danger naming + oklch) + `[data-theme="dark"]` overrides; drop `@media (prefers-color-scheme: dark)` cascade (Wave 1, THEME-01)

**Wave 2** *(blocked on Wave 1 completion of Plans 01 + 02)*
- [x] 04-04-server-queries-and-action-PLAN.md — `src/modules/theme/server/{queries.ts, actions.ts}`: getUserTheme/getRequestTheme (safe-wrapped) + getTheme orchestrator + setTheme action (validate → cookie write → opportunistic dot-notation Mongo sync → revalidatePath) (Wave 2, THEME-02)

**Wave 3** *(blocked on Wave 2 + Plan 02)*
- [x] 04-05-client-provider-hook-script-toggle-PLAN.md — `src/modules/theme/{client/provider.tsx, client/theme-script.tsx, hooks/use-theme.ts, components/theme-toggle.tsx, index.ts}`: ThemeProvider with matchMedia listener + DOM sync + optimistic setTheme, ThemeScript inline (server component), useTheme hook, ThemeToggle component, module barrel (Wave 3, THEME-02 + THEME-04)
- [x] 04-06-dbuser-preferences-refactor-PLAN.md — Refactor DBUser to `preferences?: { locale?, theme? }` subdoc (types.ts + model.ts with `_id: false` + `default: () => ({})`); migrate Phase 3 `setLocale` to dot-notation `"preferences.locale"` and `getUserLocale` TODO to `user.preferences?.locale` (Wave 3, THEME-02; touches Phase 2/3 territory)

**Wave 4** *(keystone — blocked on Waves 1-3)*
- [x] 04-07-root-layout-mount-PLAN.md — Mount in `src/app/layout.tsx`: `await getTheme()` server-side + `<html data-theme={theme !== "system" ? theme : undefined}>` + `<head><ThemeScript /></head>` + `<ThemeProvider theme={theme}>` wrapping `<Session>` inside `<NextIntlClientProvider>` (Wave 4, THEME-02 + THEME-03)

**Wave 5** *(docs + invariants — blocked on all prior waves)*
- [x] 04-08-i18n-agents-and-smoke-PLAN.md — Add `errors.theme_invalid` + `settings.theme.{title,light,dark,system}` to en/es catalogs; add "theming" subsection to AGENTS.md (D-56); extend `scripts/check-foundations.ts` with Phase 4 invariants from VALIDATION.md (Wave 5, THEME-01 + THEME-02 + THEME-04 + THEME-05)


**Wave 6 — Gap closure (parallel; no inter-plan file overlap)** *(blocked on Wave 5 completion; closes G-01..G-04 from 04-VERIFICATION.md + 04-REVIEW.md fold-ins)*
- [x] 04-09-theme-folder-convention-and-script-hardening-PLAN.md — Move `src/modules/theme/client/` → `components/` (G-01), delete `src/modules/theme/interfaces/` (G-02), update barrel + `src/modules/AGENTS.md` forbidding both; fold in CR-01 (XSS hardening of `theme-script.tsx`), WR-01 (drop `useCallback`), WR-03 (DOM-derived `systemTheme` initializer) on the moved files (Wave 6, THEME-02)
- [x] 04-10-globals-scss-migration-PLAN.md — Rename `src/app/globals.css` → `globals.scss` (G-03), install `sass` devDep, retarget `src/app/layout.tsx` import + `scripts/check-foundations.ts` invariants 28-30 + `AGENTS.md` Theming subsection (Wave 6, THEME-01)
- [x] 04-11-theme-review-foldins-PLAN.md — WR-02 try/catch + error surface on `<ThemeToggle />`, WR-04 `z.enum` mutable-tuple cast on `SetThemeBody`, WR-05 consolidated JSDoc on `setTheme` cookie write (Wave 6, THEME-02 + THEME-04)

**Wave 7 — Gap closure (depends on 04-10 SCSS rename)** *(blocked on Wave 6 plan 04-10)*
- [x] 04-12-brand-foreground-light-dark-tokens-PLAN.md — Add flat `--color-light` / `--color-dark` anchors in `@theme inline` (G-04); rewire `--color-{primary,secondary,accent}-foreground` to derive from them per contrast in both `:root[data-theme="light"]` and `:root[data-theme="dark"]` blocks; document the rule + anti-pattern in `AGENTS.md` Theming subsection (Wave 7, THEME-01)

### Phase 5: Adapters & Observability Hooks
**Goal:** Cualquier proyecto consumidor puede enchufar Resend/Mailgun/Nodemailer (email), S3/UploadThing/Vercel Blob (uploads) y Sentry/Axiom (error tracking) sin que la plantilla mencione ningún SDK específico; los logs y exceptions cargan automáticamente un correlation-id por request.
**Depends on:** Phase 1 (env vars `EMAIL_DRIVER`, `UPLOAD_DRIVER` declarados).
**Requirements:** ADPT-01, ADPT-02, ADPT-03, ADPT-04, ADPT-05, ADPT-06, ADPT-07
**Success Criteria** (what must be TRUE):
  1. Una server action que dispara `emailService.send(...)` con `EMAIL_DRIVER=mock` deja un log estructurado (vía `Logger`) con destinatario, template y data — sin hacer I/O de red.
  2. Un consumidor agrega un adapter Resend creando un archivo nuevo en `modules/email/server/adapters/` y modificando sólo `factory.ts`; ningún call site cambia.
  3. Lo mismo aplica para `uploadService.put(...)`: el mock guarda en `public/uploads/` y devuelve URL local; cambiar el driver no rompe consumidores.
  4. `logger.onLog(handler)` recibe cada entry con correlation-id incluido; igualmente `Exception.onReport(handler)` se dispara cuando un `safe()` captura una `Exception`.
  5. Dos requests concurrentes generan correlation-ids distintos y los logs/exceptions de cada uno son trazables vía ese id (propagado por `AsyncLocalStorage`).
**Plans:** 8/8 plans complete
Plans:

**Wave 1**
- [x] 05-01-PLAN.md — correlation primitive + 6 ExceptionCodes + CORRELATION_HEADER constants + 4 i18n keys + /.dev/ gitignore (Wave 1, ADPT-07; foundations for entire phase — pure additions)

**Wave 2** *(blocked on 05-01)*
- [x] 05-02-PLAN.md — Logger.emit() + onLog static + LogEntry/LogHandler types + correlation auto-inject + supportColors flag fix fold-in (Wave 2, ADPT-05 + ADPT-07)
- [x] 05-03-PLAN.md — Exception.onReport + dispatchReport static + constructor reads correlation.get() with round-trip safety (Wave 2, ADPT-06 + ADPT-07)

**Wave 3** *(blocked on 05-01 + 05-03; parallel — separate files)*
- [x] 05-04-PLAN.md — safe.ts masking-vs-reporting decoupling (shouldReport) + ALS bridge via headers() + dispatchReport BEFORE masking (Wave 3, ADPT-06 + ADPT-07; RESEARCH §Pattern 3 supersedes CONTEXT D-33 wiring)
- [x] 05-05-PLAN.md — proxy.ts activation: nanoid(12) gen + inbound x-request-id regex sanity + NextResponse.next({ request: { headers } }) propagation + response header (Wave 3, ADPT-07; RESEARCH §Pattern 3 — NO correlation.run wrap here)

**Wave 4** *(blocked on Waves 1-2; parallel — separate modules)*
- [x] 05-06-PLAN.md — src/modules/email/ infra module scaffold (6 files): barrel + factory + mock + types + drivers constant. Mock writes .dev/email-outbox/<ts>-<to>-<id>.json (Wave 4, ADPT-01 + ADPT-02)
- [x] 05-07-PLAN.md — src/modules/upload/ infra module scaffold (6 files) + src/app/api/dev/uploads/[...key]/route.ts dev-only handler with NODE_ENV guard + path-traversal sanitization (Wave 4, ADPT-03 + ADPT-04)

**Wave 5** *(blocked on Waves 1-4; closure)*
- [x] 05-08-PLAN.md — scripts/check-foundations.ts extension: 10 D-51 invariants + 6 RESEARCH Wave-0 A-F invariants; AGENTS.md three new sub-sections (Adapters / Observability / Correlation-ID per D-48/D-49/D-50) with the RESEARCH §Pitfall 1 override documented prominently (Wave 5, validates ADPT-01..07)

### Phase 6: UI Primitives & Toast
**Goal:** El template provee los building blocks de UI sin estado de form (button/link/overlay/feedback/navigation) y un sistema de toast accionable desde cualquier client component, con look-and-feel coherente y theme-aware.
**Depends on:** Phase 4 (tokens semánticos), Phase 3 (labels i18n para algunos primitives).
**Requirements:** UI-01, UI-02, UI-05, UI-06, UI-07, UI-08, UI-09
**Success Criteria** (what must be TRUE):
  1. `Button` y `Link` renderizan todas las combinaciones variant × size × estado (disabled, loading) con paleta coherente en light y dark, y `Link` integra `next/link` sin perder typed-routes.
  2. Abrir un `Modal`/`Dialog`/`Sheet`/`Popover` atrapa el foco al primer elemento interactivo, cierra con ESC, cierra al click-outside, y restaura el foco al trigger al cerrar.
  3. `useToast()` invocado desde cualquier client component muestra un toast estilizado según tipo (success/error/warning/info) sin que el consumidor monte ningún provider — el `<Toaster />` ya vive en root layout.
  4. `Card` (header/content/footer slots) y `Table` (head/body/row/cell + paginable) renderizan ejemplos canónicos consistentes con tokens del theme.
  5. Visual-feedback (`Spinner`, `Skeleton`, `Alert`, `Badge`, `EmptyState`, `Kbd`) y navigation (`Tabs`, `Breadcrumb`, `Pagination`, `Avatar`, `Tooltip`, `Menu`/`Dropdown`) están disponibles como exports de `@/components/*` y siguen el mismo contrato de variants.
**Plans:** 8 plans (5 waves)
**UI hint**: yes
Plans:

**Wave 1** *(foundation — parallel, no file overlap)*
- [x] 06-01-PLAN.md — install locked UI stack (pinned) + enable typedRoutes (D-26) + shared `cn` helper (D-08)
- [x] 06-02-PLAN.md — extend globals.scss with radii/spacing/typography/motion tokens + per-variant `--ui-*` color layer (D-09) + reduced-motion (D-05) + ui.* i18n keys + AGENTS.md UI section

**Wave 2** *(reference mold + toast — blocked on Wave 1)*
- [x] 06-03-PLAN.md — Button + Link reference mold (UI-01/02) + Spinner; CVA + `--ui-*` color axis, common prop contract D-20
- [x] 06-04-PLAN.md — `src/modules/toast/` on Base UI Toast (D-25, no Zustand) — ToastProvider/Toaster/useToast (UI-06)

**Wave 3** *(primitives — blocked on Wave 2; parallel, no file overlap)*
- [x] 06-05-PLAN.md — presentational Server primitives: Card, Badge, Alert, Skeleton, Kbd, EmptyState, Avatar, Breadcrumb (UI-07 Card / UI-08 / UI-09 presentational)
- [x] 06-06-PLAN.md — interactive primitives on Base UI: Modal/Dialog/Sheet/Popover (UI-05) + Tooltip/Menu/Tabs/Pagination (UI-09)

**Wave 4** *(blocked on Wave 3 Pagination)*
- [x] 06-07-PLAN.md — Table flat compound + paginable composition (UI-07)

**Wave 5** *(integration + verification gate — blocked on all primitives)*
- [x] 06-08-PLAN.md — mount ToastProvider in root layout + dev-only `/showcase` route (full matrix light+dark; phase gate, has checkpoint)

### Phase 7: Forms + Form Fields
**Goal:** Cualquier formulario del template define su contrato completo en un único Zod schema — `useFormObject(schema)` para objetos, `useFormControl(schema)` para campos standalone, `useFormArray(schema)` para arrays — sin opciones sueltas de `initial`/`fields`/`parse`: los valores iniciales vía `.default()`, la validación async vía `.refine(async …)` + `.meta({ debounce })`, el transform vía `.transform()`/`.coerce`. Sus campos consumen los componentes `Input`/`Textarea`/`Select`/`Checkbox`/`Radio` dentro de `<Form store action>` (sin prop `schema` — el schema se lee del store), que corre el gate real `schema.safeParseAsync(store.getState().value)` en submit y enruta los errores del server action (validation + business) al campo correcto (vía `<FieldError>`) o a `formError`, traducidos al locale activo.
**Depends on:** Phase 3 (i18n para resolver claves), Phase 4 (tokens), Phase 6 (toast + base UI).
**Requirements:** FORM-01, FORM-02, FORM-03, FORM-04
**Success Criteria** (what must be TRUE):
  1. Un form con `<Form store={form.store} action={y}>` (sin prop `schema`) lee el `ZodObject` desde el store (creado por `useFormObject`) y corre `store.getState().zodSchema.safeParseAsync(store.getState().value)` antes de llamar el server action; los errores de zod aparecen en cada campo vía `<FieldError name />`.
  2. Si el server action tira `Exception("INVALID_REQUEST_BODY", ..., { details: { fields: { email: "auth.email.taken" } } })`, el form pone el mensaje resuelto en el field `email` sin que el componente conozca el shape de la exception.
  3. Si el server action tira un `Exception` con código no-validation (`INVALID_CREDENTIALS`), el form expone `formError` (slice del store) y el consumidor muestra toast o mensaje top-level vía `onError`/render-prop.
  4. `Input`, `Textarea`, `Select`, `Checkbox`, `Radio` consumen `useFormControl` declarando solo `name` (dentro de `<Form>`, el control real viene del contexto) o una prop `schema` Zod explícita (standalone) — sin props sueltas `validators`/`asyncValidators`/`parse`; manejan touched/blur/change/aria-invalid automáticamente.
  5. La validación async server-backed (ej. email-taken) se declara `.refine(async (value) => …, "i18n.key")` + `.meta({ debounce: 400 })` dentro del propio Zod schema del campo — sin hook dedicado; el motor debounce/cancela/last-wins automáticamente vía el mecanismo two-phase `validators`/`asyncValidators` ya existente en el control.

**Plans:** 19 plans total (11 v1 ya ejecutados + 8 de la wave de redesign Zod-native, 11 waves)
Plans:

**Wave 1**
- [x] 07-01-PLAN.md — rename interfaces/→types/, natives/→components/, fix imports; register forms as infra in eslint; install imask; kill @wolfden-ui/system from parsers.ts (Wave 1)

**Wave 2** *(blocked on Wave 1)*
- [x] 07-02-PLAN.md — engine audit fixes: equals() File/FileList/Set/Map, setValue deep-equals, async race/last-wins guard, error-leak fix, aliasing guard (Wave 2, Findings 2/3/4/5/6)
- [x] 07-03-PLAN.md — critical markAllAsTouched fix (Finding 9), useState lazy-init in the 3 root hooks (Finding 10), useMemo deps fix (Finding 11), inline use-debounce.ts (Wave 2, D-20)
- [x] 07-04-PLAN.md — ValidatorError distilled shape + setError signature fix, distill-issue.ts + zod-adapter.ts + file-schema.ts, remove Validators class (Wave 2, D-05/D-11/D-14)
- [x] 07-05-PLAN.md — ref-as-prop migration on the 5 field primitives + new FieldError component (Wave 2, D-15/D-19)

**Wave 3** *(blocked on Wave 2 plans 07-03 + 07-04)*
- [x] 07-06-PLAN.md — useFormObject/useFormControl Zod wiring with field-override precedence (Wave 3, D-08)
- [x] 07-07-PLAN.md — useFormArray Zod wiring (z.array + pushValue) for FormArray parity (Wave 3, D-21)
- [x] 07-08-PLAN.md — useAsyncFieldValidation hook (debounce + AbortController + last-wins) (Wave 3, D-09)
- [x] 07-09-PLAN.md — Form orchestrator rewrite: submit gate, server-error bridge, isSubmitting/formError slice, resetOnSuccess, FormData opt-in (Wave 3, D-07/D-13/D-16/D-22/D-23)

**Wave 4** *(blocked on Wave 3)*
- [x] 07-10-PLAN.md — AGENTS.md Forms section, ROADMAP/REQUIREMENTS rewrite (D-01/D-18), i18n forms.* keys, check-foundations.ts invariants (Wave 4, D-24)

**Wave 5** *(blocked on Wave 4; has checkpoint)*
- [ ] 07-11-PLAN.md — dev showcase demo (Input/Textarea/Select/Checkbox/Radio + Form + FieldError + useAsyncFieldValidation) + manual verification checkpoint (Wave 5)
**UI hint**: yes

**Redesign 2026-07-11 (Zod-native, D-26..D-34)** *(refina el código v1 de arriba, ya ejecutado — no lo reescribe desde cero; ver `07-CONTEXT.md` §"Redesign 2026-07-11")*

**Wave 6** *(contratos Zod-nativos — primera wave del redesign)*
- [x] 07-12-PLAN.md — delete types/schema.ts (ControlSchema/ObjectSchema/ArraySchema), retype control/object/array/common/index a Zod, zod-adapter.ts: getFieldConfig/zodAsyncValidator/getDefaultValue + red de seguridad D-29 (Wave 6, D-26/D-27/D-28/D-29/D-30/D-31)

**Wave 7** *(blocked on 07-12)*
- [x] 07-13-PLAN.md — contexts/control.ts + functions/control.ts Zod-nativos (createControl via getFieldConfig), debounce por-campo via .meta() (Wave 7, D-28/D-29)

**Wave 8** *(blocked on 07-13)*
- [x] 07-14-PLAN.md — functions/object.ts+contexts/object.ts y functions/array.ts+contexts/array.ts Zod-nativos; preserva composición avanzada de objetos (D-03), simplifica arrays a elementSchema único (Wave 8, D-21/D-26/D-27)

**Wave 9** *(blocked on 07-14)*
- [x] 07-15-PLAN.md — useFormObject/useFormControl/useFormArray restringidos por tipo Zod real (ZodObject/ZodType/ZodArray); delete useAsyncFieldValidation; fix Audit Finding 8 (getControlByPath dead code) (Wave 9, D-27/D-28)

**Wave 10** *(blocked on 07-15; 2 plans paralelos, sin overlap de archivos)*
- [x] 07-16-PLAN.md — `<Form>` sin prop schema (D-32, se lee del store), action tipado condicional sobre formData (D-33) (Wave 10, FORM-02/FORM-03)
- [x] 07-17-PLAN.md — field primitives (Input/Textarea/Select/Checkbox/Radio) con prop `schema` reemplazando validators/asyncValidators/parse (Wave 10, D-26/D-27/D-31)

**Wave 11** *(blocked en Wave 10; 2 plans paralelos, sin overlap de archivos; 07-18 tiene checkpoint)*
- [x] 07-18-PLAN.md — showcase demo reescrita a la API Zod-nativa final (D-34: sin asFormAction, sin Form.schema, sin useAsyncFieldValidation) + checkpoint humano (Wave 11)
- [x] 07-19-PLAN.md — AGENTS.md §Forms re-redactada (D-24), ROADMAP.md Phase 7 Goal/Success Criteria corregidos (D-01), scripts/check-foundations.ts invariantes actualizadas a las firmas nuevas + 2 invariantes D-29 nuevas (Wave 11)

### Phase 07.1: Forms Hardening & Showcase (INSERTED)

**Goal:** El motor de forms (`src/modules/forms/`) queda auditado end-to-end tras el redesign Zod-native de Phase 7 — sin restos de la API v1, con las opciones de los hooks raíz minimizadas, los métodos de `FormArray`/`FormObject`/anidamiento verificados uno por uno, y un showcase dedicado y documentado en `/showcase/form`.
**Depends on:** Phase 7 (motor Zod-native ya en su lugar).
**Requirements:** FORM-01, FORM-02, FORM-03, FORM-04 (hardening — no suma requirements nuevos).
**Success Criteria** (what must be TRUE):
  1. `useFormObject(schema)` y `useFormArray(schema)` ya NO aceptan un segundo parámetro `opt` — el prellenado runtime de un array se declara con `.default([...])` a nivel array (D-35), no con `opt.initial`. Solo `useFormControl(schema, { name, control })` conserva opciones, por ser el único que se resuelve por contexto o controlador externo. AGENTS.md §Forms refleja el cambio (revierte D-30).
  2. `list.move(from, to)` y `list.swap(a, b)` reordenan visiblemente en el showcase: `contexts/array.ts` clona `[...controls]` antes de mutar (nueva referencia) para que el `useShallow` de `useFormArray` dispare re-render; el `name`/`index` interno de cada control queda consistente con su nueva posición (no rompe `getControlByPath` ni el keying de debounce).
  3. Los 12 métodos de `FormArray` (push/unshift/insert/replace/remove/clear/move/swap/setValue/reset/validate/markAll*), los de `FormObject`, y el anidamiento recursivo D-36 (object dentro de array, array dentro de object, N niveles) están ejercitados con casos concretos en el showcase y se comportan correctamente.
  4. Existe la ruta dev-only `/showcase/form` separada de la de UI primitives, con una sección documentada por capacidad: object, control standalone, array, anidamiento, validación async debounced, modo edición (`.default({...})` D-35).
  5. Cero JSDoc que referencie la API v1 (`Validators.required`, `template: { value, validators }`) en `contexts/`, `hooks/`, `functions/`. Los métodos imperativos `addValidators`/`removeValidators`/`clearValidators` (+ variantes async) se eliminan del control si ningún consumidor los usa. El motor interno `validators`/`asyncValidators` se conserva intacto (D-06).

**Plans:** 4/4 plans complete

Plans:

**Wave 1** *(parallel — no file overlap)*
- [x] 07.1-01-PLAN.md — FormArray move/swap clone+reindex fix (SC2) + remove dead imperative validator mutators + Zod-native JSDoc cleanup (SC5) (Wave 1, FORM-02/FORM-03)
- [x] 07.1-02-PLAN.md — useFormObject/useFormArray drop the `opt` parameter; runtime array prefill moves to array-level `.default()` (SC1) (Wave 1, FORM-01)

**Wave 2** *(blocked on Wave 1)*
- [x] 07.1-03-PLAN.md — new showcase content: standalone control section + full 12-method FormArray matrix section (Wave 2, FORM-04/FORM-01)

**Wave 3** *(blocked on Wave 2; has checkpoint)*
- [x] 07.1-04-PLAN.md — wire dedicated `/showcase/form` route, move existing demos out of the UI-primitives showcase, update AGENTS.md §Forms + check-foundations.ts invariants, human checkpoint (Wave 3, FORM-01/02/03/04)

### Phase 07.2: Forms — Reactive Root-Level Validation (INSERTED, promoted from backlog 999.3)
**Goal:** El estado reactivo de `useFormArray` y `useFormObject` refleja las constraints de **nivel raíz** del schema, no solo la validez de los hijos. Hoy `getArrayState`/`getObjectState` computan `isValid` con `controls.every(valid)`, así que las constraints de array (`z.array().min/.max/.length/.nonempty` + `.refine`) y las de objeto (`z.object().refine/.superRefine`, cross-field) se ignoran en vivo — solo se cazan en el submit gate de `<Form>`. Esta fase cierra ese gap de feedback y da por finalizado el motor de forms.
**Depends on:** Phase 07.1 (motor auditado + showcase como baseline).
**Requirements:** FORM-01, FORM-02 (hardening — no suma requirements nuevos).
**Success Criteria** (what must be TRUE):
  1. `useFormArray(schema)` refleja las constraints de nivel array en el `isValid`/`isInvalid`/`status` reactivo: un array vacío con `.min(1)` da `isValid: false` en vivo (sin submit), y vuelve a `true` al alcanzar el mínimo. Ídem `.max`/`.length`/`.nonempty`/`.refine` a nivel array.
  2. `useFormObject(schema)` refleja la validación de nivel objeto (`.refine`/`.superRefine` cross-field, ej. `password === confirm`) en el `isValid`/`status` reactivo, no solo al submit.
  3. El error de nivel raíz se expone en un nuevo campo `rootError: ValidatorError | null` en `FormArrayState`/`FormObjectState`. NO reusa el `formError` existente de `FormObjectState` (que es `ExceptionPrimitive | null`, reservado al error de negocio del submit vía `setFormError`/`<Form>`). Los errores por-elemento/por-campo permanecen donde están (`error[]` / `error{}`).
  4. La pasada raíz es sync-only y aísla los issues de path vacío (`issue.path.length === 0`); un schema con leaf async no rompe (try/catch swallow de `$ZodAsyncError`, patrón D-28). Arrays/objetos anidados (D-36) reciben validación raíz a cualquier profundidad vía `materializeField`.
  5. `bunx tsc --noEmit` + `bun run check:foundations` verdes; el showcase `/showcase/form` demuestra `.min(1)` de array reordenando `isValid` en vivo, con un invariante nuevo en `check-foundations.ts`.
**Plans:** 1 plan (1 wave)
Plans:
- [x] 07.2-01-PLAN.md — reactive root-level validation (getRootError helper, rootError on FormArray/FormObject state, nested propagation, showcase .min(2) + check-foundations Phase 07.2 block) ✓ Completed 2026-07-14

### Phase 8: Authentication (server side)
**Goal:** Las primitivas y server actions de auth funcionan end-to-end (sign-in/up/out/forgot/reset/verify-email) con argon2id + JWT + cookie de sesión, rate-limit aplicado, y `authorization()` reemplaza al mock manteniendo el contrato actual.
**Depends on:** Phase 2 (UserModel real), Phase 5 (EmailService mock), Phase 1 (Exception codes nuevos + `proxy.ts`).
**Requirements:** AUTH-01, AUTH-02, AUTH-03, AUTH-04, AUTH-05, AUTH-06, AUTH-07, AUTH-08, AUTH-09, AUTH-10
**Success Criteria** (what must be TRUE):
  1. `signUp` con email no usado crea el User con password hasheada (argon2id 19 MiB / 2 iter / 1 parallelism), dispara email de verificación via adapter mock (logueado), y emite cookie de sesión; reintento con el mismo email tira `EMAIL_TAKEN`.
  2. `signIn` con credenciales válidas emite cookie httpOnly + sameSite=lax + secure (en producción) firmada con `SESSION_SECRET` (jose); credenciales inválidas tiran `INVALID_CREDENTIALS` con mensaje i18n.
  3. `forgotPassword` guarda token con SHA-256-hash-at-rest y expiración; `resetPassword(token, newPassword)` lo consume atómicamente (`findOneAndUpdate` con `consumed: false`), un segundo intento con el mismo token tira `INVALID_RESET_TOKEN`.
  4. `verifyEmail(token)` consume el token atómicamente y marca `emailVerifiedAt`; tokens reutilizados o expirados tiran `INVALID_RESET_TOKEN`/`EXPIRED_RESET_TOKEN`.
  5. Más de N intentos de `signIn` o `signUp` en el mismo proceso desde la misma IP tiran `RATE_LIMITED`; `authorization()` real lee la cookie, verifica firma JWT con jose y devuelve `[null, { user, token }]` o `[null, null]` con el contrato actual intacto. Argon2 nunca aparece importado desde `proxy.ts`.
**Plans**: TBD

### Phase 9: Pages, Layouts & Templates
**Goal:** El template muestra de punta a punta el flujo de un usuario: ver páginas de auth → autenticarse → entrar al dashboard → editar settings (profile + avatar + password + theme + language) con i18n y toasts; las plantillas `error/loading/not-found/global-error` son consistentes y reutilizables.
**Depends on:** Phase 7 (Forms), Phase 8 (Auth actions), Phase 5 (UploadService para avatar), Phase 4 (theme), Phase 3 (i18n).
**Requirements:** PAGE-01, PAGE-02, PAGE-03, PAGE-04, PAGE-05, PAGE-06, PAGE-07, PAGE-08, PAGE-09, PAGE-10, PAGE-11, PAGE-12
**Success Criteria** (what must be TRUE):
  1. Un usuario sin sesión que visita `/dashboard` o cualquier ruta autenticada es redirigido a `/sign-in`; al autenticarse, ve el dashboard con topbar (theme toggle + locale switcher + user menu) y sidebar de navegación.
  2. Los cinco flujos de auth (sign-in / sign-up / forgot-password / reset-password/[token] / verify-email/[token]) renderizan formularios completos con errores i18n por campo y toasts para errores top-level, sin requerir que el consumidor escriba código adicional.
  3. `/settings/profile` permite editar display name + avatar subido via UploadService (mock → public/uploads/), `/settings/password` cambia password (verifica current + setea new + re-emite cookie), `/settings/language` y `/settings/theme` persisten preferencias del usuario.
  4. Una ruta inexistente renderiza `not-found.tsx` del route group correspondiente; un throw inesperado en page renderiza `error.tsx`; una página con suspense muestra `loading.tsx`; un throw en el root layout cae a `app/global-error.tsx`.
  5. Auth pages tienen su propio layout minimal centrado (sin sidebar/topbar) y redirigen a `/dashboard` si el usuario ya está autenticado.
**Plans**: TBD
**UI hint**: yes

### Phase 10: Testing (Vitest + Playwright)
**Goal:** Un consumidor que clona el template y corre `bun test` y `bun test:e2e` obtiene un test suite verde que cubre los primitives críticos de `services/`, **el motor de forms end-to-end, los UI primitives y los forms field components**, más los flujos auth end-to-end, con `test-utils` reutilizables para sus propios tests.
**Depends on:** Phase 8 (Auth backend listo para E2E), Phase 9 (sign-in/up pages para E2E). Phase 07.1 (motor de forms auditado + showcase) es el baseline de comportamiento que TEST-08/TEST-10 congelan como regresión.
**Requirements:** TEST-01, TEST-02, TEST-03, TEST-04, TEST-05, TEST-06, TEST-07, TEST-08, TEST-09, TEST-10
**Success Criteria** (what must be TRUE):
  1. `bun test` corre Vitest con jsdom + RTL + `vite-tsconfig-paths` resolviendo `@/*` y termina verde sin configuración adicional en un clone fresco.
  2. Hay unit tests para `safe`, `validate`, `serialize`, `Exception` (incluye regression específica para el bug de `declare enum` arreglado en Phase 1), `Logger`, `password.hash/verify` (argon2id), `signJwt/verifyJwt` (jose), y schemas zod con claves i18n.
  3. `bun test:e2e` levanta Playwright contra Next 16 con `mongodb-memory-server` como replica set; un test del flujo completo de sign-in pasa (form → action → cookie → redirect a dashboard).
  4. Un test E2E de sign-up + verify-email completa el flujo capturando el token desde el mock del `EmailService`.
  5. `test-utils/` exporta providers compuestos (Session + Intl + Theme) que tests de componentes pueden usar con una sola llamada.
  6. **(TEST-08)** El motor de forms (`src/modules/forms/`) tiene unit tests que ejercitan la máquina de estados control/object/array, los 12 métodos de `FormArray`, el anidamiento recursivo D-36, la validación sync/async + debounce, y el bridge de errores server → field. Incluye regression explícita de los 3 bugs de Phase 07.1: move/swap reactividad (nueva referencia de array + reindex), `length`/`isEmpty` tras cada mutación, y el crash de tipo-null en Reset (element `.default("")`).
  7. **(TEST-09)** Cada UI primitive (`src/components/*`) tiene un test de render por variant/size/color + el contrato común de props (ref-as-prop, `cn()` merge del `className` del consumidor, `...props` spread al root, focus-visible ring vía `--ui-divider`), y respeta su boundary RSC-vs-client (D-21).
  8. **(TEST-10)** Los forms field components (`Input`/`Textarea`/`Select`/`Checkbox`/`Radio`/`FieldError`/`Form`) tienen tests RTL de binding a control, validación en change/blur, render de error i18n vía `<FieldError>`, y el submit gate de `<Form>` (incluye el bridge `details.fields` → field + `formError` de negocio).
**Plans**: TBD

### Phase 11: DevX + SEO + Security + Observability
**Goal:** Un nuevo contribuidor con un clone fresco encuentra hooks de pre-commit corriendo, recomendaciones de extensions de VSCode, `.env.example` autodocumentado, headers de seguridad en producción, sitemap/robots/og defaults sensatos, endpoint de health, y bundle analyzer detrás de un env flag.
**Depends on:** Phase 1 (boundaries lint), Phase 10 (testing setup — para no romper test runs con hooks).
**Requirements:** DEVX-01, DEVX-02, DEVX-03, DEVX-04, DEVX-05, DEVX-06, DEVX-07, SEO-01, SEO-02, SEO-03, SEC-01, OBS-01, OBS-02
**Success Criteria** (what must be TRUE):
  1. `git commit -m "feat: ..."` en un clone fresco corre `eslint --fix` + `prettier --write` sobre archivos staged y valida el mensaje contra conventional commits; commits con scope arbitrario (GSD `gsd/phase-X-...`) pasan.
  2. Abrir el repo en VSCode sugiere instalar Prettier, ESLint, Tailwind CSS IntelliSense y Mongoose Snippets; format-on-save y eslint auto-fix funcionan al guardar cualquier archivo.
  3. `bun --bun -v` falla si la versión instalada difiere de `.bun-version`/`engines.bun`; `.env.example` lista todas las env vars declaradas (`MONGODB_URI`, `SESSION_SECRET`, `EMAIL_DRIVER`, `UPLOAD_DRIVER`, etc.) con comentarios.
  4. `GET /api/health` devuelve `{ status: "ok", uptime, timestamp }`; `ANALYZE=true bun build` genera reportes de bundle; respuestas HTTP en producción incluyen CSP report-only, HSTS, Referrer-Policy y Permissions-Policy con defaults sensatos.
  5. `/sitemap.xml`, `/robots.txt`, `/opengraph-image` (default) y un example de `generateMetadata` por route segment están disponibles; `next/font` precarga la fuente con `display: swap`; un helper de JSON-LD permite inyectar structured data desde server components.
**Plans**: TBD

---

### Phase 12: Database/storage adapter factory
**Goal:** Generalizar `src/modules/database` detrás del mismo patrón adapter+factory que `email`/`upload` en Phase 5, de modo que un consumer pueda enchufar Mongoose / Supabase / Firebase como base de datos sin tocar call sites — vía una registry `getDatabaseService()` con drivers (mock default). Estabilizar el contrato de la registry `db` y exponerlo como factory. Bonus: Supabase/Firebase pueden actuar también como STORAGE adapter (alternativa a AWS S3) reusando el módulo `upload`.
**Depends on:** Phase 2 (Database/Mongoose — el contrato `db` y la registry `DBCollection` son el seam a generalizar), Phase 5 (precedente adapter+factory de `email`/`upload`).
**Requirements:** TBD
**Notes:**
- Hoy `database` es un mock mongoose-ish en memoria; el contrato es el seam estable.
- Mirror del precedente Phase 5 (`email`/`upload`): módulo server-only, registración eager del mock, `getXService()` siempre invocable.
- Prerequisito para las partes database/storage de la Phase 999.2 (backlog).
**Plans**: TBD

---

### Phase 13: Form Fields Styling (UI-de-Forms)
**Goal:** Entregar la capa estilada de campos de formulario en `src/components/forms/`, con `Fieldset` "a la cabeza" de cada campo (patrón de composición ya establecido por `TextField`). Incluye: (a) refactor de `Fieldset` (perf `useShallow`, `hasValue` no-string, `data-disabled` real, prop `active` para focus con popup portaleado, a11y `aria-labelledby`); (b) rename de los primitives NATIVOS del módulo a `Native*` (libera los nombres limpios); (c) `TextField` gana `type="textarea"`; (d) rich fields estilados nuevos `Select` (single+multi), `Combobox`, `DatePicker` y `DateRangePicker` (calendario PROPIO, sin librería externa, tipeable + picker, valor `Date`); (e) `Switch`/`Checkbox`/`Radio` estilados sobre las variants de `Fieldset`. Base UI 1.5.0 detrás de wrappers propios; el motor reactivo de `src/modules/forms` (functions/hooks/contexts/types) y el bridge de errores de `<Form>` NO se tocan. Supersede el goal original ("los primitives del módulo adoptan tokens") — la estética vive en `components/forms/`, no en el módulo.
**Depends on:** Phase 6 (UI Primitives — tokens/surface variants), Phase 7 (Forms — motor + `Fieldset`/`TextField`).
**Requirements:** UI-03, UI-04
**Plans:** 10/10 plans complete
Plans:

**Wave 1** *(parallel — no file overlap)*
- [x] 13-01-PLAN.md — Wave-0 spike (`.and()` self-intersection escape hatch verification) + `Intl.Locale.weekInfo` ambient augmentation (Wave 1, supports UI-03)
- [x] 13-02-PLAN.md — `Fieldset` refactor: `useShallow` selector, `hasFieldValue` non-string floating label, real `data-disabled`, `active`/`data-active` ring, caller-controllable `labelId` (D-05..D-09) (Wave 1, UI-04)
- [x] 13-03-PLAN.md — `Native*` rename of the module's native primitives (D-04) + consumer updates + AGENTS.md correction (Wave 1, UI-03)

**Wave 2** *(blocked on Wave 1; parallel — no file overlap)*
- [x] 13-04-PLAN.md — `TextField` gains `type="textarea"` (Wave 2, UI-03)
- [x] 13-05-PLAN.md — `Select` styled (single+multi, D-10 `summary` prop) (Wave 2, UI-03/UI-04)
- [x] 13-06-PLAN.md — `calendar/` submodule (day-grid, week-start, single+range selection, internal-only) (Wave 2, UI-03)

**Wave 3** *(blocked on 13-05)*
- [x] 13-07-PLAN.md — `Combobox` styled (filter, single+multi native chips) (Wave 3, UI-03)

**Wave 4** *(blocked on 13-06 + 13-07)*
- [x] 13-08-PLAN.md — `DatePicker` (typeable + picker, `Date` value, own IMask instance) (Wave 4, UI-03)

**Wave 5** *(blocked on 13-08)*
- [x] 13-09-PLAN.md — `DateRangePicker` (reuses `calendar/`, object-shape escape hatch) (Wave 5, UI-03)

**Wave 6** *(blocked on 13-09)*
- [x] 13-10-PLAN.md — `Switch`/`Checkbox`/`Radio` styled toggles + showcase closeout (Wave 6, UI-03/UI-04)

---

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundations & Hardening | 8/8 | Complete | 2026-05-10 |
| 2. Database (Mongoose) | 11/11 | Complete | 2026-05-22 |
| 3. Internationalization | 12/12 | Complete | 2026-05-26 |
| 4. Theming | 0/? | Not started | - |
| 5. Adapters & Observability Hooks | 8/8 | Complete   | 2026-06-04 |
| 6. UI Primitives & Toast | 0/? | Not started | - |
| 7. Forms + Form Fields | 10/19 | Executing (v1 done, redesign in progress) | - |
| 8. Authentication (server side) | 0/? | Not started | - |
| 9. Pages, Layouts & Templates | 0/? | Not started | - |
| 10. Testing | 0/? | Not started | - |
| 11. DevX + SEO + Security + Observability | 0/? | Not started | - |
| 12. Database/storage adapter factory | 0/? | Not started | - |
| 13. Form Fields Styling (UI-de-Forms) | 10/10 | Complete   | 2026-07-19 |

---

## Critical Path

```
Phase 1 (Foundations)
   ├─→ Phase 2 (Database) ────────────┐
   ├─→ Phase 3 (i18n) ─────────────┐  │
   ├─→ Phase 4 (Theming) ─────────┐│  │
   └─→ Phase 5 (Adapters) ──────┐ ││  │
                                │ ││  │
                                ▼ ▼▼  │
                       Phase 6 (UI + Toast)
                                │
                                ▼
                       Phase 7 (Forms)
                                │
                                ▼
                       Phase 8 (Auth server) ◀──(needs DB + Email mock)
                                │
                                ▼
                       Phase 9 (Pages, Layouts, Settings)
                                │
                                ▼
                       Phase 10 (Testing) ──→ Phase 11 (DevX/SEO/Sec/Obs)
```

**Parallelization opportunities:**
- Phases 2/3/4/5 can run in parallel once Phase 1 lands.
- Phase 11 (DevX/SEO/Sec/Obs) is mostly independent and could start after Phase 1, but is kept last so commit hooks don't disrupt mid-build phases and so `/api/health` has the real DB and session to introspect.

---

## Research Flags

Phases that the SUMMARY.md research recommends running `/gsd-research-phase` against during planning:

- **Phase 6 + Phase 7 (UI + Forms)**: highest "looks like the dueño wrote it" risk; form-store API surface has no canonical reference for this stack.
- **Phase 8 (Auth)**: race-conditions on token consumption, edge vs Node split for `proxy.ts`, rate-limit primitive shape — multiple Critical pitfalls converge here.
- **Phase 3 (i18n)**: edge cases of next-intl 4 + Next 16 without URL routing — verify `setRequestLocale` semantics + zod error map + cookie-only resolution in plan-time.

Phases that can plan directly (standard patterns documented in ARCHITECTURE.md / PITFALLS.md):

- Phase 1 (foundations) — surgical fixes + codemods
- Phase 2 (DB) — canonical Mongoose-on-Next pattern
- Phase 4 (theming) — Tailwind 4 + cookie + inline-script recipe is well-documented
- Phase 5 (adapters) — singleton-via-module-caching is standard
- Phase 9 (pages) — composition on top of finished modules
- Phase 10 (testing) — official Next 16 + Vitest + Playwright guides
- Phase 11 (devx/seo/sec/obs) — official setup guides for pinned versions

---

## Backlog

### Phase 999.2: Setup scaffolding script — select service stack & strip unused (BACKLOG)

**Goal:** A setup/scaffolding CLI (create-* style) that lets the user pick their service combination and configures everything, removing unused adapters to leave a clean base. Choices: Database (Mongoose | Supabase | Firebase), Storage (AWS S3 | Supabase | Firebase), Email (AWS SES | Supabase | Firebase). Supports combinations (even two databases, or one). The script wires env vars + driver registration in each factory and DELETES the non-selected adapters/service code.
**Requirements:** TBD
**Plans:** 0 plans

Plans:
- [ ] TBD (promote with /gsd-review-backlog when ready)

Notes:
- Depends on all service modules (database/upload/email) living behind the factory pattern — Phase 12 (promoted from 999.1) is a prerequisite for the DB/storage portion.

---

*Roadmap created: 2026-05-10*
