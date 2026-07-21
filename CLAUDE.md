@AGENTS.md

<!-- GSD:project-start source:PROJECT.md -->

## Project

**NLK Brandbook**

Un **brandbook interactivo multi-marca** (portal de gestión de assets de marca / DAM) para el holding **NLK Capital** y sus empresas. NLK Capital es la marca principal; un navbar permite cambiar entre las demás compañías del holding (Crowdium, TechFinance, Landium Real Estate, Vaca Muerta Services, Pavetron, Next, Next Neuquén). Cada marca expone cinco secciones — **Logos · Colores · Tipografías · Fondos/Recursos · Piezas RRSS** — donde cualquiera puede navegar, copiar códigos de color y descargar assets en múltiples formatos. Un rol **admin** (con login) es el único que puede subir, editar o borrar contenido; el resto del público accede en modo lectura sin autenticarse.

**Core Value:** **Que cualquier persona (equipo interno, agencia, prensa) encuentre y descargue el asset de marca correcto, en el formato correcto, en segundos — y que los admins mantengan ese contenido siempre actualizado sin tocar código.** Si eso falla, el portal no cumple su función.

### Constraints

- **Tech stack**: Next.js 16.2.6 / React 19.2.4 / TS strict / Tailwind 4 / Bun — versiones congeladas. Verificar APIs nuevas contra `node_modules/next/dist/docs/` antes de asumir patrones.
- **Convenciones**: `AGENTS.md` y `src/modules/AGENTS.md` son inviolables — cualquier código nuevo debe ser indistinguible del que escribiría el dueño (auditoría rápida).
- **Datos**: acceso únicamente vía `@/modules/database`; ninguna conexión instanciada fuera de ahí.
- **Env**: acceso a `process.env` únicamente vía `src/constants/enviroments.ts`.
- **Errores/validación**: solo `Exception` (no `Error`), códigos en `ExceptionCode`; Zod con mensajes = claves i18n.
- **Vendor lock-in**: minimizar y esconder detrás de adapters (storage de binarios detrás de `upload`).
- **Seguridad**: todas las mutaciones del brandbook pasan por `authorization()` + chequeo de rol admin antes de validar input. Descarga/lectura pública; escritura solo admin.
- **Storage**: proveedor de binarios sin definir aún — arrancar contra la interfaz del adapter `upload` para no acoplar.

<!-- GSD:project-end -->

<!-- GSD:stack-start source:codebase/STACK.md -->

## Technology Stack

## Languages

- TypeScript `5.9.3` (declared `^5`) - All application code under `src/` (`.ts`, `.tsx`). `strict: true` enforced via `tsconfig.json`.
- TSX (React 19) - UI components, providers, primitives (e.g. `src/app/layout.tsx`, `src/modules/session/components/session-provider.tsx`, `src/components/**`).
- SCSS/Sass `1.100.0` - Global stylesheet `src/app/globals.scss` (Tailwind 4 `@theme` tokens preprocessed through the Sass loader Next detects automatically).
- JavaScript (ESM `.mjs`) - Tooling configs only: `eslint.config.mjs`, `postcss.config.mjs`.
- JSON - i18n catalogs `src/modules/intl/locales/en.json`, `src/modules/intl/locales/es.json`.

## Runtime

- Node.js - Runtime for Next.js 16 server (App Router server components, server actions, route handlers, `src/proxy.ts`). Typed dev target is `@types/node` `20.19.40` (declared `^20`). No `.nvmrc` or `engines` field is declared.
- Next.js Server (App Router) - Executes server actions/queries and RSC. Configured in `next.config.ts`.
- Bun - Lockfile `bun.lock` (~133 KB) is committed. `package.json` scripts `check:foundations` and `seed` invoke `bun run scripts/*.ts` directly.
- Lockfile: present (`bun.lock`). No `package-lock.json`, `yarn.lock`, or `pnpm-lock.yaml`.
- AGENTS.md prescribes `bun dev`, `bun build`, `bun start`, `bun lint`.

## Frameworks

- Next.js `16.2.6` - App Router web framework. `reactCompiler: true` and `typedRoutes: true` set in `next.config.ts`. Wrapped by the next-intl plugin (`withNextIntl`).
- React `19.2.4` / React DOM `19.2.4` - Concurrent React with the `use(Context)` hook pattern (`src/modules/session/hooks/use-auth.ts`). `ref` is a plain prop (no `forwardRef`).
- React Compiler - Activated via `babel-plugin-react-compiler` `1.0.0` (devDependency) + `reactCompiler: true`. No manual `useMemo`/`useCallback` wiring expected.
- Not detected. No `jest`, `vitest`, `@testing-library/*`, `playwright`, or `cypress` dependencies. No `*.test.*` / `*.spec.*` files exist under `src/`. The only verification harness is `scripts/check-foundations.ts` (a hand-rolled smoke check run via `bun run check:foundations`).
- Next.js CLI - `next dev`, `next build`, `next start` (`package.json` scripts).
- ESLint `9.39.4` (declared `^9`) - Flat config `eslint.config.mjs` composing `eslint-config-next/core-web-vitals` + `eslint-config-next/typescript` + `eslint-plugin-boundaries`.
- PostCSS - `postcss.config.mjs`, single plugin `@tailwindcss/postcss`.
- Prettier - Config `.prettierrc` (no dependency pinned; supplied by editor). Tabs width 4, `printWidth: 180`, semicolons, double JSX quotes.

## Key Dependencies

- `next` `16.2.6` - Framework, App Router, server actions, RSC, route handlers, `proxy.ts`.
- `react` `19.2.4` / `react-dom` `19.2.4` - UI runtime; required peer for Next 16.
- `mongoose` `8.24.0` (declared `^8.23.1`) - MongoDB ODM. Real data layer (NOT a mock). Connection cached on `globalThis` in `src/modules/database/connect.ts`; model registry exported as `db` from `src/modules/database/index.ts`.
- `zod` `4.4.3` (declared `^4.4.3`) - Input validation in `server/validator.ts` files. Error messages are i18n keys; consumed by `validate()` (`src/services/validate.ts`) and by the reactive forms engine (`src/modules/forms/`).
- `zustand` `5.0.13` (declared `^5.0.13`) - Client state via `createStore` + Context (no global store). Also the reactive-forms state machine (`src/modules/forms/`).
- `next-intl` `4.12.0` (declared `^4.11.1`) - i18n. Plugin entry point at `src/modules/intl/request.ts` (custom path, NOT the default `src/i18n/`). Cookie-based locale resolution.
- `tailwindcss` `4.2.4` (declared `^4`) - CSS-first utility engine. Tokens live in `@theme` inside `src/app/globals.scss`. **No `tailwind.config.*` file** (Tailwind 4 idiom).
- `@tailwindcss/postcss` `4.2.4` - Tailwind v4 PostCSS plugin (only plugin in `postcss.config.mjs`).
- `@base-ui/react` `1.5.0` - Headless UI primitives (Base UI). Backs interactive components in `src/components/**` (tabs, dialog, popover, etc.) and the toast module (`@base-ui/react/toast`). Wrapped behind `@/components/*` and `@/modules/toast/` (adapter/lock-in isolation).
- `lucide-react` `1.17.0` - Icon set. Named imports only (no dynamic registry — bundle-size rule D-24).
- `motion` `12.40.0` - Animation library (Framer Motion successor). Present as a dependency; no direct `from "motion"` imports found yet in `src/` (reserved for primitive animation).
- `class-variance-authority` `0.7.1` - CVA variant definitions in each `variants.ts`.
- `clsx` `2.1.1` + `tailwind-merge` `3.6.0` - Composed as the `cn()` class merger.
- `imask` `7.6.1` - Live input masking inside `NativeInput` (`src/modules/forms/`).
- `nanoid` `5.1.11` (declared `^5`) - Correlation-id generation in `src/proxy.ts`; DB id helpers (`src/modules/database/constants/nanoid.ts`). (`nanoid@3.3.12` is present transitively.)
- `eslint-plugin-boundaries` `6.0.2` - Enforces module boundary rules (domain/infra/services layering) machine-side. See `eslint.config.mjs`.
- `eslint-config-next` `16.2.6` - `core-web-vitals` + `typescript` flat configs.
- `babel-plugin-react-compiler` `1.0.0` - Compile-time memoization for React 19.
- `sass` `1.100.0` - SCSS compilation for `globals.scss`.
- `@types/node` `20.19.40`, `@types/react` `^19`, `@types/react-dom` `^19` - Type definitions.
- `sharp` `0.34.5` - Image optimization. Listed in `package.json` `ignoreScripts` + `trustedDependencies`; used by Next when installed in production. Forbidden from `src/proxy.ts` (heavy native binary on the hot request path).

## Configuration

- All `process.env` access is centralized in `src/constants/environments.ts` (note the file is spelled `environments.ts`; the older AGENTS.md prose references `enviroments.ts`). Any `process.env.X` elsewhere is a lint/convention violation.
- Variables read: `NODE_ENV`, `NEXT_PUBLIC_APP_NAME` (falls back to `"_template"`), `MONGODB_URI`, `SESSION_SECRET` (stub, Phase 8), `EMAIL_DRIVER` (stub), `UPLOAD_DRIVER` (stub).
- Derived constants live in `src/constants/index.ts` (`SESSION_STORAGE`, `SESSION_EXPIRES_IN`, `LOCALE_COOKIE`, `THEME_STORAGE`, `CORRELATION_HEADER`, etc.).
- `.env.example` declares `NEXT_PUBLIC_APP_NAME` and `MONGODB_URI`. All `.env*` files are git-ignored (`.gitignore`), `.env.example` excepted.
- `next.config.ts` - `reactCompiler: true`, `typedRoutes: true`; wrapped by `createNextIntlPlugin("./src/modules/intl/request.ts")`. No custom webpack/redirects/rewrites/image domains.
- `tsconfig.json` - `strict: true`, `target: ES2017`, `module: esnext`, `moduleResolution: bundler`, `jsx: react-jsx`, sole path alias `@/* → ./src/*`. Includes `.next/types/**/*.ts`, `.next/dev/types/**/*.ts`, and `**/*.mts` for typed routes.
- `eslint.config.mjs` - Flat config; module-boundary `boundaries/elements` registry; `no-unused-vars` honors `^_` prefix; global-ignores `.next/**`, `out/**`, `build/**`, `next-env.d.ts`, `scripts/**`.
- `.prettierrc` - `useTabs: true`, `tabWidth: 4`, `printWidth: 180`, `semi: true`, `bracketSpacing: true`, `jsxSingleQuote: false`.
- `.vscode/settings.json` - Format-on-save (Prettier), ESLint + organize-imports + `source.fixAll` on save, `*.css` associated with Tailwind.

## Platform Requirements

- Bun installed (project lockfile is `bun.lock`).
- Node.js 20+ recommended (`@types/node: ^20`; React 19 + Next 16 need modern Node).
- MongoDB with a replica set. `docker-compose.yml` provisions `mongo:7` with `--replSet rs0` on port 27017, auto-initiating `rs0` via a healthcheck. Local URI in `.env.example`: `mongodb://localhost:27017/template-next-wolfden?replicaSet=rs0`. Replica set is required (Mongoose transactions / change-stream capable topology).
- VSCode + Prettier + ESLint + Tailwind extensions assumed by `.vscode/settings.json`.
- Turbopack HMR caveat (D-51): first edit to `locales/*.json` only triggers HMR; workaround `bun dev --turbo=false` for full catalog hot-reload.
- Vercel is the implicit deployment target (`.gitignore` ignores `.vercel`; README retains the default deploy hint). No `Dockerfile`, `vercel.json`, or CI workflow is committed.
- `sharp` `0.34.5` used for image optimization when installed.
- Serverless caveat: the mock upload adapter writes to the local filesystem (`.dev/uploads/`) and the dev route handler serves them — both fail on read-only serverless FS. A real `UPLOAD_DRIVER` (and `EMAIL_DRIVER`) must be registered via the consumer's `instrumentation.ts` before deploy.

<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->

## Conventions

## Naming Patterns

- All source files are kebab-case: `use-auth.ts`, `session-provider.tsx`, `all-tasks.ts`, `field-error.tsx`, `empty-state.tsx`.
- Service primitives are single lowercase words (no separator): `exception.ts`, `logger.ts`, `safe.ts`, `serialize.ts`, `validate.ts`, `correlation.ts` (`src/services/`).
- Hooks: `use-*.ts` (`src/modules/session/hooks/use-auth.ts`, `use-user.ts`).
- Providers: `*-provider.tsx` (`src/modules/session/components/session-provider.tsx`).
- Fixed per-module server filenames: `server/actions.ts`, `server/queries.ts`, `server/validator.ts`.
- Store filename equals the entity: `store/session.ts`, `store/all-tasks.ts`.
- UI primitive folder-per-component: `{name}/{name}.tsx`, `{name}/variants.ts` (NEVER `{name}.variants.ts`), `{name}/types.ts`, `{name}/index.ts`. Sub-components: `{name}-{part}.tsx` (`card-header.tsx`, `dropdown-item.tsx`).
- `signIn`, `signUp`, `authorization`, `getSession`, `createSessionStore`, `useAuth`, `useUser`.
- Server actions/queries are `export const xxx = safe(async (...) => {...})` — never bare `async function`. See `src/modules/session/server/actions.ts:15`.
- Hooks are exactly `useX`.
- camelCase for locals/params: `userExists`, `authError`, `emailField`, `correlationId`.
- SCREAMING_SNAKE_CASE for module-level constants: `NODE_ENV`, `APP_NAME`, `SESSION_EXPIRES_IN`, `CORRELATION_HEADER`, `SENSITIVE_PREFIXES`, `DEFAULT_VARIANT`.
- One lowercase `logger` per file: `const logger = new Logger("session/actions");`.
- Classes/interfaces/types: `Exception`, `Logger`, `User`, `Auth`, `LogEntry`, `ExceptionPrimitive`, `ButtonProps`, `SafeResult`.
- DB-shape types are `DB`-prefixed and live in the database module: `DBUser`. Client types derive via `Omit`/`Pick`: `export type User = Omit<DBUser, "password">;` (`src/modules/session/types/user.ts:3`).
- Common intersections compose entity types: `CommonID`, `CommonMetadata`, `CommonEnable`.
- **Zod schema and its inferred type share the SAME exact name** — schema first, type second using `z.input`:
- UI axis-aliases (`{Name}Color`/`{Name}Variant`/`{Name}Size`) live in `types.ts`, derived from `@/types/ui` (`src/components/button/types.ts`). Props that extend the native element live in the component `.tsx`.

## Code Style

| Setting | Value |
|---|---|
| `useTabs` | `true` |
| `tabWidth` | `4` |
| `printWidth` | `180` |
| `semi` | `true` |
| `bracketSpacing` | `true` |
| `jsxSingleQuote` | `false` (double quotes in JSX) |

- Flat config extending `eslint-config-next/core-web-vitals` and `eslint-config-next/typescript`.
- `eslint-plugin-boundaries` enforces module architecture machine-side (see below).
- `@typescript-eslint/no-unused-vars` set to `warn` with `^_` ignore pattern for args/vars/caught-errors.
- Global ignores: `.next/**`, `out/**`, `build/**`, `next-env.d.ts`, `scripts/**`.
- Run with `bun lint` (`package.json`).
- `strict: true` is mandatory. No `any` without justification — prefer `unknown` + type guards. Canonical examples: `Exception.from(error: unknown)` (`src/services/exception.ts:118`), `isKnownExceptionCode(code: unknown)` (`src/services/exception.ts:63`).
- Path alias `@/*` → `./src/*` is the ONLY alias and MUST be used instead of long relative paths.
- React 19: use `ref` as a prop, NEVER `forwardRef`. React Compiler handles memoization — do NOT add manual `useMemo`/`useCallback`.

## Module Boundary Enforcement (lint-enforced)

- `app` (and `src/proxy.ts`) → may import anything (composer).
- `domain` → `infra` / `services` / `constants` / `types` only. NEVER sibling domain modules.
- `infra` → `infra` / `services` / `constants` / `types` only. NEVER domain (would invert dependency).
- `services` → `services` / `constants` / `types` only. NEVER `modules/*`.
- Infra modules (declared in `eslint.config.mjs` `boundaries/elements`, first-match-wins): `database`, `session`, `intl`, `theme`, `toast`, `email`, `upload`, `forms`. New infra modules MUST be added to this list BEFORE the `domain` catch-all.

## Import Organization

- `@/*` → `src/*` is the ONLY alias. Use it for cross-folder references.
- Same-module siblings still use relative paths (`./validator`, `../types/auth`).
- UI primitives are imported by sub-path (`@/components/button`), NEVER a monolithic barrel `@/components` (tree-shaking). Consumers import types from the barrel, never the deep path.

## Error Handling

- `new Exception(code, status, { message: "i18n.key" })`. Constructor defaults to `("INTERNAL_SERVER_ERROR", 500)`. See `src/services/exception.ts:96`.
- `code` MUST be a member of the `ExceptionCode` enum in `src/services/exception.ts` — add the code there BEFORE using it. Import explicitly: `import { ExceptionCode, Exception } from "@/services/exception";` (constructor also accepts string literals via `keyof typeof ExceptionCode`).
- HTTP status conventions: `400` invalid input · `401` unauthorized · `403` forbidden · `404` not found · `409` conflict · `424` visible business failure · `500` internal.
- Every server action/query is wrapped in `safe()` → returns tuple `[ExceptionPrimitive | null, Serialized<T>]`.
- `unstable_rethrow(error)` propagates Next navigation signals (`redirect`/`notFound`/`forbidden`/`unauthorized`) BEFORE any other catch logic.
- Error masking: `status >= 500`, codes with `SENSITIVE_PREFIXES` (`DB_`, `INFRA_`, `STRIPE_`, `S3_`, `EMAIL_DRIVER_`, `UPLOAD_DRIVER_`), or `SENSITIVE_CODES` are masked to the client as `INTERNAL_SERVER_ERROR/500`; the `Logger` keeps the original.
- Reporting fires BEFORE masking (`Exception.dispatchReport`) so handlers see the real code. `shouldReport` = sensitive OR code ends with `_FAILED`.
- `const [error, data] = await validate(Schema, body); if (error) throw error;`
- Returns `[Exception("INVALID_REQUEST_BODY", 400, { fields }), null]` on failure. `fields` is `Record<dotPath, i18nKey>` (first-issue-wins per path).
- All Zod messages are i18n KEYS (`"auth.email.required"`), NEVER user-facing strings. Never translate server-side — the client resolves keys via `useTranslations()` / `<FieldError>`.

## Logging

- `logger.error` — unexpected errors in catch blocks.
- `logger.warn` — recoverable conditions (e.g. dev-mode validation failures).
- `logger.info` — business events.
- `logger.log` — general.
- `logger.timer(label)` — returns a stop function for timing.

## Comments

## Function Design

- Server actions/queries: small, single-purpose, always `safe()`-wrapped. A single `body` object parameter typed by its matching validator — no positional args.
- Return raw data; `safe()` serializes and tuples it. Stores convert tuples into thrown errors + state mutations.
- Prefer `unknown` + type guard over `any`.

## Module Design

- **Named exports only.** No default exports for actions, queries, validators, hooks, stores, providers, types. Default exports are reserved for Next.js entry points (`src/app/page.tsx`, `src/app/layout.tsx`).
- Barrel files are intentionally absent INSIDE modules. Infra modules (`intl`, `theme`, `email`, `upload`, `forms`, `toast`) DO expose a public `index.ts` barrel. UI primitives expose a per-component `index.ts` re-exporting component + types + variants (`src/components/button/index.ts`); there is NO monolithic `@/components` barrel.
- Compound components use flat named exports (`CardHeader`, not `<Card.Header>`).
- Allowed folders inside a module: `server/`, `store/`, `components/`, `hooks/`, `types/`, plus infra leaf folders `constants/`, `locales/`. Any other folder is a violation. Specifically forbidden: `client/` and `interfaces/`.
- Store provider instantiates the store ONCE with `useState(() => createXStore(initial))` — NOT `useRef` (violates `react-hooks/refs` in React 19).
- Each hook validates its context is non-null and throws `"useX must be used within a XProvider"` (`src/modules/session/hooks/use-auth.ts:8`).

## State Management

- Zustand per-module via `createStore` (vanilla, NOT `create`) + React Context. No global store, no Redux, no Jotai.
- Store created once in the module's `*-provider.tsx`; consumed via `useStore(store, selector)` inside `use-*` hooks with slice selectors.

## Environment & Data Access (single-source rules)

- `process.env` may ONLY be read in `src/constants/environments.ts`. Everywhere else imports from `@/constants` / `@/constants/environments`.
- All data access goes through `@/modules/database` (`import { db } from "@/modules/database"`). No connections instantiated elsewhere.
- Correlation-id is auto-injected by `safe()` — never call `correlation.run` manually inside a module (except explicit opt-in background tasks).

<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->

## Architecture

## System Overview

```text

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

- **Strict layering:** `app/` composes, `modules/` encapsulate features, `services/` are transversal primitives, `constants/` is the only env reader, `helpers/` holds pure utilities.
- **Module isolation (machine-enforced):** `eslint-plugin-boundaries` (`eslint.config.mjs`) codifies dependency rules — domain→domain and infra→domain imports are lint errors. All current modules are classified `infra`; no domain modules exist yet.
- **Tuple-result server boundary:** Every server action/query returns `[error, data]` via `safe()`; errors are `ExceptionPrimitive`, never raw `Error`.
- **Per-module Zustand stores:** No global store. Each stateful module exposes `createXStore` + `XStoreContext`, instantiated once in a provider via `useState(() => createStore())` (NOT `useRef` — React 19 `react-hooks/refs`), consumed via `use-*` hooks.
- **i18n-key error messages:** All zod messages and `Exception` messages are i18n keys (`"auth.email.required"`), resolved client-side only.
- **Auth gate via `authorization()`:** Protected server fns call `authorization()` from `session/server/queries.ts` before validating input.
- **Adapter pattern for vendors:** `email/` and `upload/` ship a typed interface + mock; real drivers are wired by the consumer's `instrumentation.ts` (not present in the template).

## Layers

- Purpose: Routing, layouts, pages, route handlers; the ONLY place that mounts module providers.
- Location: `src/app/`
- Contains: `layout.tsx`, `page.tsx`, `globals.scss`, `(dev)/showcase/` route group, `api/dev/uploads/[...key]/route.ts`.
- Depends on: Module barrels/components (`@/modules/*`), UI primitives (`@/components/*`).
- Used by: Next.js runtime.
- Constraint: No business logic; data/behavior come from module-exposed components/providers/hooks only.
- Purpose: Self-contained islands owning their server, store, UI, hooks, types.
- Location: `src/modules/<name>/`
- Contains: `server/`, `store/`, `components/`, `hooks/`, `types/` (+ leaf `constants/`, `locales/`, `helpers/`, `functions/`, `contexts/` where the infra module needs them).
- Depends on: `services/`, `constants/`, `helpers/`, `types/`, and infra modules.
- Used by: `src/app/` composition layer.
- Constraint: Domain modules MUST NOT import each other; infra MUST NOT import domain.
- Purpose: Server-side primitives used by every server action/query. Not modules.
- Location: `src/services/`
- Contains: `exception.ts`, `logger.ts`, `safe.ts`, `serialize.ts`, `validate.ts`, `correlation.ts`.
- Depends on: `src/constants/environments.ts` (`NODE_ENV`). `correlation.ts` is server-only (`node:async_hooks`) and injects a reader into `Logger`/`Exception` instead of being imported by them.
- Used by: All server-side code in modules; `Exception` also reaches the client via the session store.
- Purpose: Presentational + interactive primitives consumed by pages/modules.
- Location: `src/components/`
- Contains: folder-per-primitive (`button/`, `card/`, `dialog/`, `forms/`, …) each with `{name}.tsx`, `variants.ts`, `types.ts`, `index.ts`.
- Constraint: No `src/components/_lib/` shared style layer; import by sub-path (`@/components/button`), never a monolithic barrel.
- Purpose: Sole gateway to environment variables and derived constants.
- Location: `src/constants/`
- Contains: `environments.ts` (only file allowed to read `process.env`), `index.ts` (derived constants).
- Constraint: No other file may reference `process.env`.
- Purpose: Global ambient declarations and module augmentation.
- Location: `src/types/`
- Contains: `global.d.ts` (placeholder), `intl.d.ts` (augments `IntlMessages`), `ui.d.ts` (shared UI axis unions).

## Data Flow

### Primary Server Action Path (mutation)

### Error Flow

### Session Hydration Flow

- Per-module Zustand vanilla stores (`createStore`, not `create`), one instance per provider scope, consumed through `use-*` hooks with a null-context guard.

## Key Abstractions

- Purpose: Single error type across all server boundaries; `code` constrained to `ExceptionCode` enum; carries `status` + `details`; auto-injects correlation-id.
- Location: `src/services/exception.ts`
- Pattern: Thrown inside `safe()`-wrapped fns, caught and serialized to `ExceptionPrimitive`. `onReport()` pub/sub for external transports.
- Purpose: Uniform contract for every server fn — `[ExceptionPrimitive | null, Serialized<T>]`, plus correlation scope, reporting, and masking.
- Location: `src/services/safe.ts`
- Pattern: `export const x = safe(async (...) => { try { ... } catch (error) { ... } });`
- Purpose: Adapt zod `safeParseAsync` to the tuple convention; emits `details.fields` (dot-path → i18n key), first-wins per path.
- Location: `src/services/validate.ts`
- Purpose: Tagged structured logs (`new Logger("module/file")`) + `onLog()` pub/sub; reads correlation-id via injected reader.
- Location: `src/services/logger.ts`
- Purpose: Per-request id via `AsyncLocalStorage`; auto-injected into every `LogEntry` and `Exception.details` without caller involvement.
- Location: `src/services/correlation.ts`
- Pattern: Reader-injection (`Logger.setCorrelationReader`/`Exception.setCorrelationReader`) so `node:async_hooks` never enters the client bundle.
- Purpose: Sole data-access gateway. `db.Users` is a Mongoose `Model`; `connect()` caches the connection on `globalThis` (HMR/serverless safe).
- Location: `src/modules/database/index.ts`, `src/modules/database/connect.ts`
- Pattern: `await connect()` at the top of any server fn touching `db`.
- Purpose: Bridge server-hydrated data into a client Zustand store via React Context.
- Location: `src/modules/<name>/components/<name>-provider.tsx` (theme uses `components/provider.tsx`).
- Pattern: `useState(() => createXStore(initial))`; never recreated on re-render.

## Entry Points

- Location: `src/app/layout.tsx`
- Triggers: Every request (App Router root).
- Responsibilities: Resolves locale/messages/theme server-side; mounts the provider chain (intl → theme → session → toast). Only place that mounts module providers.
- Location: `src/app/page.tsx`, `src/app/(dev)/showcase/page.tsx`, `src/app/(dev)/showcase/form/page.tsx`
- Responsibilities: Default landing + dev-only showcases for UI and form primitives.
- Location: `src/app/api/dev/uploads/[...key]/route.ts`
- Triggers: Requests to the dev upload-serving endpoint (mock upload driver).
- Location: `src/proxy.ts` (named export `proxy`, replaces deprecated `middleware.ts`).
- Triggers: Every request. Generates/sanitizes `x-request-id`, bridges it to request + response headers. No `matcher`, no `runtime` export.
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

### Throwing raw `Error` from a server fn

### Cross-importing domain modules

### Instantiating a store with `useRef` in a provider

### Running `correlation.run` from `proxy.ts`

## Error Handling

- Business errors: `throw new Exception(code, status, { message: "i18n.key" })`.
- Validation errors: `validate()` returns `[Exception("INVALID_REQUEST_BODY", 400, { fields }), null]`.
- Unexpected errors: caught, `logger.error(...)`, wrapped in generic `new Exception()`.
- Next navigation/HTTP signals: `unstable_rethrow()` first in every catch.
- Sensitive errors masked to `INTERNAL_SERVER_ERROR/500`; original kept in logs; reported with real code before masking.
- Status conventions: 400 invalid · 401 unauthorized · 403 forbidden · 404 not found · 409 conflict · 500 internal.

## Cross-Cutting Concerns

<!-- GSD:architecture-end -->

<!-- GSD:skills-start source:skills/ -->

## Project Skills

No project skills found. Add skills to any of: `.claude/skills/`, `.agents/skills/`, `.cursor/skills/`, `.github/skills/`, or `.codex/skills/` with a `SKILL.md` index file.
<!-- GSD:skills-end -->

<!-- GSD:workflow-start source:GSD defaults -->

## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:

- `/gsd:quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd:debug` for investigation and bug fixing
- `/gsd:execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->

<!-- GSD:profile-start -->

## Developer Profile

> Profile not yet configured. Run `/gsd-profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
