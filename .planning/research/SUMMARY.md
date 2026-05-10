# Research Summary — template-next-wolfden

**Date:** 2026-05-10
**Inputs:** STACK.md, FEATURES.md, ARCHITECTURE.md, PITFALLS.md
**Project:** Opinionated Next.js 16 scaffold for future projects with strict audit-by-inspection conventions.

---

## Executive Summary

`template-next-wolfden` es un scaffold opinado de Next.js 16 cuyo valor entero descansa sobre **auditoría por inspección**: el código escrito por IA debe ser indistinguible del que escribiría el dueño. Ese filtro rechaza shadcn, NextAuth, react-hook-form, Tanstack Query, tRPC, Prisma, y SDKs de observability de vendor, y empuja la plantilla hacia primitives controlados por el dueño.

El stack está comprometido (Next 16.2.6, React 19.2.4, TS strict, Tailwind 4, Bun, Mongo+Mongoose, custom cookie auth + argon2id, next-intl, forms con Zustand, UI primitives propios, Vitest+Playwright, Husky 9+commitlint).

Tres de los cuatro researchers identificaron de forma independiente los mismos tres bloqueadores que deben arreglarse PRIMERO: (1) el bug latente `declare enum ExceptionCode` en runtime, (2) el rename Next 16 `middleware.ts` → `proxy.ts` (Node-only runtime), (3) auditar todos los usos de `cookies()/headers()/params/searchParams` para que sean `await`-eados (Next 16 quitó el shim sync-compat).

El riesgo está concentrado en tres áreas mitigables: native modules (argon2) no deben filtrarse al bundle edge; el ciclo de vida de Mongoose debe usar connection-promise cacheado en `globalThis` + `defineModel()` + `bufferCommands: false`; las lecturas deben default a `.lean()` para prevenir leakage de `password`/`ObjectId` vía Documents hidratados.

---

## Roadmap Implications

**Fases sugeridas: 9.**

### Phase 1 — Foundations hardening

- Fix `declare enum ExceptionCode` (mover a `.ts` como `const` object con runtime emit)
- Agregar entradas en `ExceptionCode`: `INVALID_CREDENTIALS`, `EMAIL_NOT_VERIFIED`, `USER_ALREADY_EXISTS`, `INVALID_RESET_TOKEN`, `EXPIRED_RESET_TOKEN`, `WEAK_PASSWORD`, `TOKEN_INVALID`, `RATE_LIMITED`, `EMAIL_TAKEN`
- Renombrar `enviroments.ts` → `environments.ts` (typo histórico)
- Agregar env vars: `MONGODB_URI`, `SESSION_SECRET`, `EMAIL_DRIVER`, `UPLOAD_DRIVER`
- Agregar constants: `THEME_STORAGE`, `LOCALE_STORAGE`
- Crear `src/proxy.ts` placeholder (Next 16 rename)
- Correr codemods Next 16 (`next-async-request-api`, `upgrade`)
- Adoptar `eslint-plugin-boundaries` para enforzar "no domain-to-domain imports"
- Fix de digest check en `safe.ts` para `redirect()`/`notFound()` errors
- Invertir/renombrar flag `supportColors` del `Logger`

### Phase 2 — Internationalization plumbing

- Mover `src/app/*` a `src/app/[locale]/*`
- `src/proxy.ts` con next-intl locale negotiation
- `src/i18n/{routing,request}.ts`, `messages/{en,es}.json`
- Módulo `modules/intl/` infra (server `getT()`, zod error-map, `<Intl>` server component, `<LocaleSwitcher>`)
- Mandatory `setRequestLocale(locale)` en cada layout/page locale-aware

### Phase 3 — Real database module (Mongoose)

- Connect via `globalThis`-cached promise
- Helper `defineModel()` para evitar `OverwriteModelError` en HMR
- `UserModel` con `toJSON` transform que strippea `password`/`__v` y stringifica `_id`
- `serialize()` upgrade para `ObjectId` + `WeakSet` cycle-guard
- Smoke test del pool bajo carga
- **Paralelizable con Phase 2 y Phase 4.**

### Phase 4 — Theming

- `src/app/globals.css` con `@theme` tokens + `[data-theme="dark"]` overrides
- **No** `tailwind.config.js` (Tailwind 4 ya no usa config)
- Módulo `modules/theme/` (server query + action + provider + toggle + hook)
- No-flicker SSR vía cookie + inline script para `system` fallback
- **Paralelizable con Phase 2 y Phase 3.**

### Phase 5 — UI primitives + toast + forms (largest, highest-risk)

- Core primitives: `Button`, `Link`, `Spinner`, `Card`, `Alert`, `Skeleton`, `Badge`, `Kbd`, `Avatar`, `EmptyState`, `Breadcrumb`
- Form-field primitives: `Input`, `Textarea`, `Select`, `Checkbox`, `Radio`, `FormField`, `FormLabel`, `FormError`, `FormHint`, `FormDescription`
- Overlay primitives: `Modal`, `Dialog`, `Sheet`, `Popover`, `Menu`, `Tooltip`, `Tabs`, `Pagination`, `Table`
- `modules/toast/` (backed by `sonner`) + `<Toaster />` montado en root layout
- `modules/forms/` con `createFormStore<Body, Result>(schema, action, initial)` + `FormProvider` + `useForm` + `useFormField`, con bridge de `Exception.details.fields` → claves i18n por campo
- `useShallow` mandatorio; explicit selectors only (no auto-generated bajo React Compiler)

### Phase 6 — Real session auth

- `modules/email/` adapter (interface + factory + mock que loguea via `Logger`)
- `modules/upload/` adapter (misma forma, paralelo)
- `modules/session/server/password.ts` (`@node-rs/argon2`)
- `modules/session/server/jwt.ts` (jose)
- Real `authorization()` + `getSession()`
- Server actions: `signIn`, `signUp`, `signOut`, `forgotPassword`, `resetPassword`, `verifyEmail`
- Rate-limit primitive (mock in-memory) wired en auth actions
- Session refresh strategy: rolling expiration vía re-issue cuando token > 50% lifetime elapsed
- Argon2 NUNCA importado en `proxy.ts` bundle (sigue siendo Node-only)
- Cookies se escriben solo en server actions
- Tokens: SHA-256 hash at rest, `crypto.timingSafeEqual`, atomic consume vía `findOneAndUpdate({ token, consumed: false, expiresAt: { $gt: new Date() } }, { $set: { consumed: true } })`

### Phase 7 — Reference pages

- `(public)/` landing layout con header/footer
- `(auth)/` family: sign-in, sign-up, forgot-password, reset-password/[token], verify-email/[token]
- `(dashboard)/layout.tsx` con `authorization()` auth gate + sidebar + topbar
- `/settings/{profile, password, language}` como CRUD reference
- `error.tsx` / `loading.tsx` / `not-found.tsx` per route group
- Sin `force-dynamic`

### Phase 8 — Observability + DevX + SEO + a11y polish

(Paralelizable después de Phase 1)

- `Logger` transport hook + `Exception` reporting hook (sin SDK shipped)
- Request-correlation ID vía `AsyncLocalStorage`
- JSON logs en prod / pretty en dev
- Security headers en `next.config.ts` (CSP report-only, HSTS, Referrer-Policy, Permissions-Policy)
- `/api/health`
- `app/sitemap.ts`, `app/robots.ts`, `app/opengraph-image.tsx`
- JSON-LD helper
- `next/font` example
- Skip-to-content + reduced-motion CSS
- `@next/bundle-analyzer` detrás de `ANALYZE=true`
- Husky v9 (`prepare: husky` — sin `install` suffix) + lint-staged + commitlint (verificado compat con formato de commits de GSD)
- `.vscode/settings.json` + `extensions.json`
- `.env.example`
- Pin Bun (`.bun-version`, `engines.bun`, `engine-strict=true`)

### Phase 9 — Testing setup

(Paralelizable después de Phase 6)

- Vitest (jsdom, `vite-tsconfig-paths`, RTL)
- Unit tests para `safe`/`validate`/`serialize`/`Exception` (regression para declare-enum fix)/`Logger`/password hashing/JWT/Zod schemas/Zustand reducers
- Playwright + sign-in flow E2E
- `test-utils` para Session+i18n+Theme providers
- `mongodb-memory-server` como replica set para isolation E2E
- Vitest no puede testear async RSC — Playwright los cubre

### Critical-path dependency chain

```
Phase 1 → (Phase 2 || Phase 3 || Phase 4) → Phase 5 → Phase 6 (needs 3) → Phase 7
                                            ↘ Phase 8 (parallel after 1)
                                            ↘ Phase 9 (parallel after 6)
```

---

## Research Flags

**Needs `/gsd-research-phase` during planning:**

- **Phase 5 (UI + forms + toast)** — el mayor riesgo "se ve como lo escribió el dueño" en toda la plantilla. La API del form-store + contrato de field-primitives tienen que diseñarse coherentemente. Investigar headless primitives accesibles (Radix solo como inspiración) + ergonomía del form-store API (state shape, async-validation hooks, `useActionState` bridge).
- **Phase 6 (session auth)** — semántica de race-conditions con tokens, decisión de session-refresh strategy (rolling vs refresh tokens vs none), split `proxy.ts` vs `authorization()`. Múltiples Critical/High Pitfalls convergen acá.
- **Phase 2 (i18n)** — edge cases de static rendering con next-intl 4 + Next 16 son sutiles. Verificar `setRequestLocale` + fixed timezone + patrones de `getMessageFallback` en plan-time.

**Standard patterns (skip research-phase, planear directo):**

- Phase 1 (foundations) — surgical fixes a bugs conocidos + un codemod
- Phase 3 (DB) — patrón canónico de la guía oficial de Mongoose para Next.js
- Phase 4 (theming) — docs oficiales de Tailwind 4 + ARCHITECTURE.md cubren la receta no-flicker end-to-end
- Phase 7 (reference pages) — composición sobre módulos ya construidos
- Phase 8 (DevX/SEO/observability) — guías oficiales de setup para las versiones pinneadas
- Phase 9 (testing) — guías oficiales Next.js Vitest + Playwright

---

## Confidence

**Overall: HIGH.**

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Versiones verificadas vía Context7 + docs oficiales 2026-05-10. MEDIUM solo en algunas utility libs (`tailwind-merge` v3, `@node-rs/argon2` long-tail maturity, `sonner`) — corroboradas por ≥2 sources cada una. |
| Features | HIGH | Cross-ref contra shadcn, create-t3-app, ixartz Boilerplate, Cal.com, Dub.co, docs Next.js. MEDIUM en calls subjetivos "audit-by-inspection fitness" — juzgados contra invariantes explícitos de `AGENTS.md`. |
| Architecture | HIGH en convenciones existentes; MEDIUM en interplay next-intl 4 + Next 16; MEDIUM-LOW en forms-module API surface (no canonical reference para este stack — extrapolación opinada). |
| Pitfalls | HIGH | Cada Critical/High pitfall verificado contra docs oficiales actuales o issues de GitHub 2025-2026. LOW solo en el caso especulativo React-Compiler-edge-case del párrafo final del Pitfall 12 — flag para validación empírica en Phase 5. |

---

## Gaps to Address

- **Forms-module API surface (Phase 5)** — no hay reference externa que encaje con este stack; recomendar planning-phase research spike o low-risk prototype antes de commitearse a la API.
- **Session refresh strategy (Phase 6)** — decidir rolling expiration vs refresh tokens; loguear como Key Decision en PROJECT.md.
- **Mongoose v9 readiness reassessment** — v9 (Nov 2025) intencionalmente diferida; flag como forward dependency conocida para v2.
- **MongoDB local dev story (Phase 3)** — single-node Docker rompe transactions; decidir entre `mongo:7-replica-set` Docker o Atlas free tier; documentar en README.
- **Headless-overlay strategy (Phase 5)** — comprometidos a in-house pero es el punto más probable de "relajamos la regla"; flag explicit decision cuando se diseñen los overlays.
- **`useUser()` throws semantics (Phase 6)** — actualmente tira en render en contextos públicos; decidir entre status quo + error boundary vs split `useUser`/`useOptionalUser`.
- **Empirical React-Compiler + Zustand validation (Phase 5)** — togglear `reactCompiler: false` contra full sign-in flow una vez aterrice Phase 5; asertar re-render behavior.

---

## Anti-feature list

(Explicit "do not add" para el roadmapper.)

- shadcn/ui
- Radix UI como hard dep
- cva / tailwind-variants
- NextAuth / Auth.js / Better-Auth / Lucia / Clerk
- react-hook-form
- tRPC / GraphQL
- Prisma / Drizzle
- Tanstack Query / SWR
- `next-themes`
- `cmdk` / `kbar`
- Vendor observability SDKs (Sentry / Axiom / PostHog SDK code)
- Payments scaffolding
- RBAC
- OAuth pre-wiring
- Background-jobs libraries

---

## Version-pinned package additions

(Para Phase 1 / Phase 8 install.)

```bash
# Runtime
bun add mongoose@^8.23.1
bun add @node-rs/argon2@^2.0.2
bun add jose@^6
bun add next-intl@^4.11.1
bun add clsx@^2.1.1 tailwind-merge@^3
bun add sonner@^2.0.7

# Dev — testing
bun add -D vitest@^4.1.5 @vitest/coverage-v8@^4.1.5
bun add -D @vitejs/plugin-react@^5
bun add -D jsdom@^25
bun add -D @testing-library/react@^16.1.0 @testing-library/dom@^10 @testing-library/user-event@^14
bun add -D vite-tsconfig-paths@^5
bun add -D @playwright/test@^1.59.1
bun add -D mongodb-memory-server

# Dev — devx
bun add -D husky@^9.1.7 lint-staged@^17.0.3
bun add -D @commitlint/cli@^20.5.3 @commitlint/config-conventional@^20
bun add -D eslint-plugin-boundaries
```

### Phase-1 codemods (run once)

```bash
npx @next/codemod@latest next-async-request-api
npx @next/codemod@latest upgrade
```

---

*Last updated: 2026-05-10 after research synthesis.*
