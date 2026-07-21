<!-- refreshed: 2026-07-21 -->
# Architecture

**Analysis Date:** 2026-07-21

## System Overview

```text
┌─────────────────────────────────────────────────────────────┐
│                    app/ (composer layer)                     │
├──────────────────┬──────────────────┬───────────────────────┤
│  Root layout     │  Pages / routes  │   Route handlers      │
│ `src/app/        │ `src/app/page`,  │ `src/app/api/.../     │
│  layout.tsx`     │ `(dev)/showcase` │   route.ts`           │
└────────┬─────────┴────────┬─────────┴──────────┬────────────┘
         │ mounts providers  │ consumes hooks     │ calls actions
         ▼                   ▼                     ▼
┌─────────────────────────────────────────────────────────────┐
│                       modules/ (features)                    │
│  infra: database · session · intl · theme · toast ·          │
│         email · upload · forms      (domain: none yet)       │
│  each = server/ · store/ · components/ · hooks/ · types/     │
└────────┬───────────────────────────────────┬────────────────┘
         │ every server fn wrapped in safe()  │ data access via db
         ▼                                    ▼
┌──────────────────────────────┐  ┌──────────────────────────────┐
│  services/ (transversal)     │  │  modules/database/ (gateway)  │
│  safe · exception · logger · │  │  Mongoose models + connect()  │
│  validate · serialize ·      │  │  `db.Users` registry          │
│  correlation                 │  └──────────────┬────────────────┘
└──────────────┬───────────────┘                 │
               │ reads NODE_ENV                   ▼
               ▼                          ┌────────────────┐
┌──────────────────────────────┐          │  MongoDB       │
│  constants/ (sole env reader)│          │ (via mongoose) │
│  environments.ts · index.ts  │          └────────────────┘
└──────────────────────────────┘

proxy.ts (edge, per-request) ── injects x-request-id header ──► safe() reads it → correlation.run()
```

## Component Responsibilities

| Component | Responsibility | File |
|-----------|----------------|------|
| `app/` composer | Routing, page composition, mounting module providers (only place allowed) | `src/app/layout.tsx`, `src/app/page.tsx` |
| `modules/database/` | Sole data-access gateway; Mongoose models + `db` registry + `connect()` | `src/modules/database/index.ts`, `src/modules/database/connect.ts` |
| `modules/session/` | Auth gate (`authorization()`), session hydration (`getSession()`), auth actions + UI hooks | `src/modules/session/server/queries.ts`, `src/modules/session/server/actions.ts` |
| `modules/intl/` | Locale resolution, translations, locale-aware formatters (11 helpers + hooks) | `src/modules/intl/index.ts`, `src/modules/intl/request.ts` |
| `modules/theme/` | Theme mode resolution (light/dark/system), cookie persistence, `<ThemeProvider>` | `src/modules/theme/index.ts`, `src/modules/theme/server/queries.ts` |
| `modules/toast/` | Toast provider + `useToast()` over Base UI, mounted in root layout | `src/modules/toast/index.ts`, `src/modules/toast/store/toast.ts` |
| `modules/email/` · `modules/upload/` | Adapter-pattern infra: typed interface + mock default; real driver registered by consumer | `src/modules/email/server/factory.ts`, `src/modules/upload/server/factory.ts` |
| `modules/forms/` | Reactive-forms engine (control/object/array over Zustand) + native field primitives | `src/modules/forms/index.ts`, `src/modules/forms/hooks/`, `src/modules/forms/functions/` |
| `components/` | UI primitives (folder-per-primitive, CVA variants, `--ui-*` color vars) | `src/components/button/`, `src/components/forms/` |
| `services/safe` | Wraps server fns: catches, serializes, masks sensitive errors, ALS correlation scope | `src/services/safe.ts` |
| `services/exception` | Typed business error (`code`/`status`/`details`) + `onReport` pub/sub | `src/services/exception.ts` |
| `services/logger` | Per-file structured logger + `onLog` pub/sub | `src/services/logger.ts` |
| `services/validate` | Zod validation → `[Exception \| null, data]` tuple with i18n-key field errors | `src/services/validate.ts` |
| `services/serialize` | Strips `_id`/`__v`/`password`, ISO-encodes `Date` for client | `src/services/serialize.ts` |
| `services/correlation` | `AsyncLocalStorage` correlation-id primitive; injects reader into Logger/Exception | `src/services/correlation.ts` |
| `constants/` | Sole reader of `process.env` | `src/constants/environments.ts`, `src/constants/index.ts` |
| `helpers/` | Framework-agnostic pure helpers (`cn`, `omit`) | `src/helpers/cn.ts`, `src/helpers/omit.ts` |
| `proxy.ts` | Per-request `x-request-id` sanitize/generate + header bridge | `src/proxy.ts` |

## Pattern Overview

**Overall:** Strict layered architecture with enforced module isolation and a uniform tuple-result server boundary.

**Key Characteristics:**
- **Strict layering:** `app/` composes, `modules/` encapsulate features, `services/` are transversal primitives, `constants/` is the only env reader, `helpers/` holds pure utilities.
- **Module isolation (machine-enforced):** `eslint-plugin-boundaries` (`eslint.config.mjs`) codifies dependency rules — domain→domain and infra→domain imports are lint errors. All current modules are classified `infra`; no domain modules exist yet.
- **Tuple-result server boundary:** Every server action/query returns `[error, data]` via `safe()`; errors are `ExceptionPrimitive`, never raw `Error`.
- **Per-module Zustand stores:** No global store. Each stateful module exposes `createXStore` + `XStoreContext`, instantiated once in a provider via `useState(() => createStore())` (NOT `useRef` — React 19 `react-hooks/refs`), consumed via `use-*` hooks.
- **i18n-key error messages:** All zod messages and `Exception` messages are i18n keys (`"auth.email.required"`), resolved client-side only.
- **Auth gate via `authorization()`:** Protected server fns call `authorization()` from `session/server/queries.ts` before validating input.
- **Adapter pattern for vendors:** `email/` and `upload/` ship a typed interface + mock; real drivers are wired by the consumer's `instrumentation.ts` (not present in the template).

## Layers

**app/ (composer):**
- Purpose: Routing, layouts, pages, route handlers; the ONLY place that mounts module providers.
- Location: `src/app/`
- Contains: `layout.tsx`, `page.tsx`, `globals.scss`, `(dev)/showcase/` route group, `api/dev/uploads/[...key]/route.ts`.
- Depends on: Module barrels/components (`@/modules/*`), UI primitives (`@/components/*`).
- Used by: Next.js runtime.
- Constraint: No business logic; data/behavior come from module-exposed components/providers/hooks only.

**modules/ (features):**
- Purpose: Self-contained islands owning their server, store, UI, hooks, types.
- Location: `src/modules/<name>/`
- Contains: `server/`, `store/`, `components/`, `hooks/`, `types/` (+ leaf `constants/`, `locales/`, `helpers/`, `functions/`, `contexts/` where the infra module needs them).
- Depends on: `services/`, `constants/`, `helpers/`, `types/`, and infra modules.
- Used by: `src/app/` composition layer.
- Constraint: Domain modules MUST NOT import each other; infra MUST NOT import domain.

**services/ (transversal):**
- Purpose: Server-side primitives used by every server action/query. Not modules.
- Location: `src/services/`
- Contains: `exception.ts`, `logger.ts`, `safe.ts`, `serialize.ts`, `validate.ts`, `correlation.ts`.
- Depends on: `src/constants/environments.ts` (`NODE_ENV`). `correlation.ts` is server-only (`node:async_hooks`) and injects a reader into `Logger`/`Exception` instead of being imported by them.
- Used by: All server-side code in modules; `Exception` also reaches the client via the session store.

**components/ (UI primitives):**
- Purpose: Presentational + interactive primitives consumed by pages/modules.
- Location: `src/components/`
- Contains: folder-per-primitive (`button/`, `card/`, `dialog/`, `forms/`, …) each with `{name}.tsx`, `variants.ts`, `types.ts`, `index.ts`.
- Constraint: No `src/components/_lib/` shared style layer; import by sub-path (`@/components/button`), never a monolithic barrel.

**constants/ (env gateway):**
- Purpose: Sole gateway to environment variables and derived constants.
- Location: `src/constants/`
- Contains: `environments.ts` (only file allowed to read `process.env`), `index.ts` (derived constants).
- Constraint: No other file may reference `process.env`.

**types/ (ambient):**
- Purpose: Global ambient declarations and module augmentation.
- Location: `src/types/`
- Contains: `global.d.ts` (placeholder), `intl.d.ts` (augments `IntlMessages`), `ui.d.ts` (shared UI axis unions).

## Data Flow

### Primary Server Action Path (mutation)

1. Client UI calls a store action which invokes a `safe()`-wrapped server action, e.g. `signIn(body)` (`src/modules/session/server/actions.ts:15`).
2. `safe()` reads the `x-request-id` header and opens a `correlation.run()` scope (`src/services/safe.ts:111-119`).
3. The action opens the DB connection: `await connect()` (`src/modules/session/server/actions.ts:17`, `src/modules/database/connect.ts:42`).
4. Input is validated: `validate(SignInBody, body)` returns `[error, data]`; on error it is thrown (`src/services/validate.ts:14`).
5. Business logic runs against `db.Users` (`src/modules/session/server/actions.ts:23`).
6. Return value is serialized and tupled by `safe()` into `[null, data]` (`src/services/safe.ts:122`).

### Error Flow

1. Business error thrown as `new Exception(code, status, { message: "i18n.key" })` — code must exist in `ExceptionCode` (`src/services/exception.ts:1-36`).
2. `safe()` catch: `unstable_rethrow(error)` first (propagates Next navigation/HTTP signals), then `Exception.from(error)` (`src/services/safe.ts:126-129`).
3. Reporting BEFORE masking: if `shouldReport()`, `Exception.dispatchReport()` fires with the REAL code (`src/services/safe.ts:136-142`).
4. Masking: if `isSensitive()` (status ≥ 500, or `DB_`/`INFRA_`/`STRIPE_`/`S3_`/`EMAIL_DRIVER_`/`UPLOAD_DRIVER_` prefix), client receives generic `INTERNAL_SERVER_ERROR/500` while the Logger keeps the original (`src/services/safe.ts:146-156`).
5. Non-sensitive 4xx pass through transparently (`src/services/safe.ts:159`).
6. Store action re-throws (`if (error) throw error`) so UI can render error states.

### Session Hydration Flow

1. `RootLayout` (`src/app/layout.tsx:38`) awaits `getLocale()`, `getMessages()`, `getTheme()`, then mounts `NextIntlClientProvider → ThemeProvider → Session → ToastProvider → children`.
2. `<Session>` server component calls `getSession()` (`src/modules/session/components/session.tsx`) and passes the result to `<SessionProvider>`.
3. `<SessionProvider>` instantiates the store once via `useState(() => createSessionStore(initial))`.
4. Client hooks `useAuth()` / `useUser()` subscribe to store slices and throw if used outside the provider.

**State Management:**
- Per-module Zustand vanilla stores (`createStore`, not `create`), one instance per provider scope, consumed through `use-*` hooks with a null-context guard.

## Key Abstractions

**`Exception` / `ExceptionPrimitive`:**
- Purpose: Single error type across all server boundaries; `code` constrained to `ExceptionCode` enum; carries `status` + `details`; auto-injects correlation-id.
- Location: `src/services/exception.ts`
- Pattern: Thrown inside `safe()`-wrapped fns, caught and serialized to `ExceptionPrimitive`. `onReport()` pub/sub for external transports.

**`safe()` wrapper:**
- Purpose: Uniform contract for every server fn — `[ExceptionPrimitive | null, Serialized<T>]`, plus correlation scope, reporting, and masking.
- Location: `src/services/safe.ts`
- Pattern: `export const x = safe(async (...) => { try { ... } catch (error) { ... } });`

**`validate()`:**
- Purpose: Adapt zod `safeParseAsync` to the tuple convention; emits `details.fields` (dot-path → i18n key), first-wins per path.
- Location: `src/services/validate.ts`

**`Logger`:**
- Purpose: Tagged structured logs (`new Logger("module/file")`) + `onLog()` pub/sub; reads correlation-id via injected reader.
- Location: `src/services/logger.ts`

**`correlation` (ALS):**
- Purpose: Per-request id via `AsyncLocalStorage`; auto-injected into every `LogEntry` and `Exception.details` without caller involvement.
- Location: `src/services/correlation.ts`
- Pattern: Reader-injection (`Logger.setCorrelationReader`/`Exception.setCorrelationReader`) so `node:async_hooks` never enters the client bundle.

**`db` registry + `connect()`:**
- Purpose: Sole data-access gateway. `db.Users` is a Mongoose `Model`; `connect()` caches the connection on `globalThis` (HMR/serverless safe).
- Location: `src/modules/database/index.ts`, `src/modules/database/connect.ts`
- Pattern: `await connect()` at the top of any server fn touching `db`.

**Module store + provider bridge:**
- Purpose: Bridge server-hydrated data into a client Zustand store via React Context.
- Location: `src/modules/<name>/components/<name>-provider.tsx` (theme uses `components/provider.tsx`).
- Pattern: `useState(() => createXStore(initial))`; never recreated on re-render.

## Entry Points

**Root Layout:**
- Location: `src/app/layout.tsx`
- Triggers: Every request (App Router root).
- Responsibilities: Resolves locale/messages/theme server-side; mounts the provider chain (intl → theme → session → toast). Only place that mounts module providers.

**Landing / dev pages:**
- Location: `src/app/page.tsx`, `src/app/(dev)/showcase/page.tsx`, `src/app/(dev)/showcase/form/page.tsx`
- Responsibilities: Default landing + dev-only showcases for UI and form primitives.

**Route handler:**
- Location: `src/app/api/dev/uploads/[...key]/route.ts`
- Triggers: Requests to the dev upload-serving endpoint (mock upload driver).

**Proxy (Next 16):**
- Location: `src/proxy.ts` (named export `proxy`, replaces deprecated `middleware.ts`).
- Triggers: Every request. Generates/sanitizes `x-request-id`, bridges it to request + response headers. No `matcher`, no `runtime` export.

**Server actions / queries:**
- Location: `src/modules/<name>/server/actions.ts` (mutations), `queries.ts` (reads).
- Triggers: Invoked from client stores or from server components (`getSession()`).
- Responsibilities: (auth gate →) validate → business logic → typed return, all inside `safe()`.

## Architectural Constraints

- **`process.env` is single-source:** Only `src/constants/environments.ts` reads `process.env`. Everywhere else imports from `@/constants` / `@/constants/environments`.
- **Data access is single-source:** Only `src/modules/database/` hosts data access. All reads/writes go through `import { db } from "@/modules/database"` after `await connect()`.
- **Module isolation (enforced):** `eslint-plugin-boundaries` in `eslint.config.mjs` — `app` may import anything; `domain`/`infra` may import `infra`/`services`/`constants`/`types`; `infra` may NOT import `domain`; `services` may NOT import modules. New infra modules must be added to `boundaries/elements` BEFORE the domain catch-all (first-match-wins).
- **Provider mounting:** Providers may only be mounted from `src/app/`.
- **Single React Context per module store:** Instantiated once via `useState(() => createStore())`; hooks throw a clear `<Hook> must be used within a <Provider>` error on null context.
- **Auth gate ordering:** `authorization()` before `validate()` in protected fns; `session/`'s own pre-auth actions (sign in/up, forgot/reset) are exempt.
- **`ExceptionCode` is a closed enum:** New codes must be added to `src/services/exception.ts` before use; import explicitly.
- **Correlation scope re-established in `safe()`, never in `proxy.ts`:** ALS does not propagate proxy → server actions in Next 16; `safe()` reads the injected header.
- **Threading:** Standard Next.js stateless-per-invocation model. `connect()` caches the Mongoose connection on `globalThis` to survive HMR and serverless warm starts.
- **Next.js 16.2.6 + React Compiler:** `reactCompiler: true` and `typedRoutes: true` in `next.config.ts`. Verify unfamiliar Next APIs against `node_modules/next/dist/docs/`.

## Anti-Patterns

### Reading `process.env` outside `src/constants/environments.ts`

**What happens:** A module reads `process.env.X` directly.
**Why it's wrong:** Breaks single-source config; the value escapes the audited gateway.
**Do this instead:** Add an exported constant in `src/constants/environments.ts` and import it.

### Throwing raw `Error` from a server fn

**What happens:** `throw new Error("...")` inside a `safe()` fn.
**Why it's wrong:** `safe()` normalizes to a generic 500 and the client loses a typed, i18n-keyed contract.
**Do this instead:** `throw new Exception(code, status, { message: "i18n.key" })` with `code` in `ExceptionCode` (`src/services/exception.ts`).

### Cross-importing domain modules

**What happens:** One feature module imports another (`@/modules/tasks` from `@/modules/projects`).
**Why it's wrong:** `eslint-plugin-boundaries` errors; breaks island isolation.
**Do this instead:** Lift shared logic to `src/services/` or compose in `src/app/`.

### Instantiating a store with `useRef` in a provider

**What happens:** `useRef` + `if (!ref.current) ref.current = createStore()`.
**Why it's wrong:** React 19 + React Compiler flag `.current` access during render (`react-hooks/refs`).
**Do this instead:** `useState(() => createXStore(initial))` (`src/modules/AGENTS.md:169-183`).

### Running `correlation.run` from `proxy.ts`

**What happens:** Wrapping request work in the ALS scope inside `src/proxy.ts`.
**Why it's wrong:** The ALS scope does not propagate proxy → server actions/RSC in Next 16.
**Do this instead:** Let `safe()` read the injected `x-request-id` header and open the scope (`src/services/safe.ts:111-163`).

## Error Handling

**Strategy:** All server boundaries return `[ExceptionPrimitive | null, data]`; errors are typed `Exception`s, masked and reported inside `safe()`.

**Patterns:**
- Business errors: `throw new Exception(code, status, { message: "i18n.key" })`.
- Validation errors: `validate()` returns `[Exception("INVALID_REQUEST_BODY", 400, { fields }), null]`.
- Unexpected errors: caught, `logger.error(...)`, wrapped in generic `new Exception()`.
- Next navigation/HTTP signals: `unstable_rethrow()` first in every catch.
- Sensitive errors masked to `INTERNAL_SERVER_ERROR/500`; original kept in logs; reported with real code before masking.
- Status conventions: 400 invalid · 401 unauthorized · 403 forbidden · 404 not found · 409 conflict · 500 internal.

## Cross-Cutting Concerns

**Logging:** One `Logger` per file (`new Logger("module/file")`); `Logger.onLog()` pub/sub for remote transports.
**Validation:** Zod schemas in `server/validator.ts`; messages are i18n keys; `validate()` tuple convention.
**Authentication:** `authorization()` gate from `session/server/queries.ts` before input validation.
**Observability:** `Exception.onReport()` + `Logger.onLog()` pub/sub; per-request correlation-id via ALS; wired by consumer's `instrumentation.ts`.
**i18n:** Locale resolved server-side; all UI strings and error keys resolved client-side via next-intl.

---

*Architecture analysis: 2026-07-21*
