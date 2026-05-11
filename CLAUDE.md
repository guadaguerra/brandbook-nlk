@AGENTS.md

<!-- GSD:project-start source:PROJECT.md -->
## Project

**template-next-wolfden**

Scaffold base de Next.js 16 que sirve de plantilla para todos los proyectos futuros. Es un código opinado y estricto — el dueño escribe la base y deja convenciones explícitas para que cualquier IA o desarrollador que extienda la plantilla replique exactamente sus decisiones. Esto permite auditar nuevo código con eficiencia: si todo se ve igual a lo que él haría, sabe que se hizo bien.

**Core Value:** **Convenciones tan claras y replicables que cualquier IA escribe código indistinguible del que escribiría el dueño.** Si esa promesa falla, la plantilla pierde su valor — porque la auditoría rápida deja de ser posible.

### Constraints

- **Stack**: Next.js 16.2.6, React 19.2.4, TypeScript strict, Tailwind 4, Bun. Versiones congeladas en este v1 — verificar APIs nuevas contra `node_modules/next/dist/docs/` antes de asumir un patrón "típico de Next".
- **Convenciones**: `AGENTS.md` y `src/modules/AGENTS.md` son inviolables. Toda nueva feature respeta el patrón `safe()` + `Exception` + `Logger` + `validate` y la estructura per-module.
- **Naming**: nombres de archivos y carpetas en **kebab-case** (ej: `use-query.ts`, `sign-in-form.tsx`). Identifiers/funciones siguen camelCase. Archivos de una sola palabra (`actions.ts`, `validator.ts`) permanecen igual.
- **Estado cliente**: Zustand per-module con `createStore` + Context. No global store, no Redux, no Jotai.
- **Validación**: Zod 4 con mensajes = claves i18n, schema y tipo comparten nombre (`z.input<typeof X>`).
- **Errores**: Solo `Exception` (no `Error` crudo). Códigos viven en `ExceptionCode` (`src/services/exception.ts` — co-located con la clase `Exception`) y deben sumarse ahí **antes** de usarse. Import explícito: `import { ExceptionCode, Exception } from "@/services/exception";`.
- **Acceso a env**: únicamente vía `src/constants/enviroments.ts`. Cualquier `process.env.X` en otro archivo es violación.
- **Acceso a datos**: únicamente vía `@/modules/database`. Cualquier conexión instanciada en otro lugar es violación.
- **Vendor lock-in**: minimizar. Si una decisión amarra la plantilla a un servicio externo, debe ir detrás de un adapter pattern.
<!-- GSD:project-end -->

<!-- GSD:stack-start source:codebase/STACK.md -->
## Technology Stack

## Languages
- TypeScript `^5` — All application code under `src/` (`.ts`, `.tsx`). `strict: true` enforced via `tsconfig.json`.
- TSX (React 19) — UI components and providers (e.g. `src/app/layout.tsx`, `src/modules/session/components/session-provider.tsx`).
- CSS — Tailwind v4 entrypoint `src/app/globals.css` (uses `@import "tailwindcss"` and `@theme inline`).
- JavaScript (ESM `.mjs`) — Tooling configs only: `eslint.config.mjs`, `postcss.config.mjs`.
## Runtime
- Node.js — Implicit runtime for Next.js 16 (`@types/node` `^20` is the typed dev target). No `.nvmrc` or `engines` field is declared in `package.json`.
- Next.js Server (App Router) — Server actions and server components run in the Next.js runtime defined by `next.config.ts`.
- Bun — Lockfile `bun.lock` (108 KB) is committed. There is no `package-lock.json` or `yarn.lock`.
- Scripts in `package.json` are framework-agnostic but the AGENTS.md prescribes `bun dev`, `bun build`, `bun start`, `bun lint`.
## Frameworks
- Next.js `16.2.6` — App Router with React Compiler enabled (`reactCompiler: true` in `next.config.ts`). Routing lives under `src/app/` (`layout.tsx`, `page.tsx`).
- React `19.2.4` — Concurrent React with the `use(Context)` hook pattern (see `src/modules/session/hooks/use-auth.ts`, `src/modules/session/hooks/use-user.ts`).
- React DOM `19.2.4` — Renderer for React 19.
- React Compiler — Activated via `babel-plugin-react-compiler` `1.0.0` (devDependency) and `reactCompiler: true` in `next.config.ts`. No manual `useMemo`/`useCallback` wiring is expected.
- Not detected. No `jest`, `vitest`, `@testing-library/*`, `playwright`, or `cypress` dependencies are declared. No `*.test.*` / `*.spec.*` files exist under `src/`. Test tooling is intentionally out of scope for this template.
- Next.js CLI — `next dev`, `next build`, `next start` (declared in `package.json` scripts).
- ESLint `^9` — `lint` script invokes `eslint` directly using `eslint.config.mjs` (flat config).
- PostCSS — Driven by `postcss.config.mjs`, single plugin `@tailwindcss/postcss`.
## Key Dependencies
- `next` `16.2.6` — Web framework, App Router, server actions, server components.
- `react` `19.2.4` / `react-dom` `19.2.4` — UI runtime; required peer for Next 16.
- `zustand` `^5.0.13` (resolved `5.0.13`) — Client state. Used through the `createStore` + Context pattern (no global store). Examples: `src/modules/session/store/session.ts`, hooks at `src/modules/session/hooks/use-auth.ts` and `src/modules/session/hooks/use-user.ts`.
- `zod` `^4.4.3` (resolved `4.4.3`) — Input validation in `server/validator.ts` files (e.g. `src/modules/session/server/validator.ts`). Error messages are i18n keys (e.g. `"auth.email.required"`) consumed by `validate()` in `src/services/validate.ts`.
- `@tailwindcss/postcss` `^4` (resolved `4.2.4`) — Tailwind v4 PostCSS plugin (no `tailwind.config.js` needed; theme lives inline in `src/app/globals.css`).
- `tailwindcss` `^4` (resolved `4.2.4`) — Utility-first CSS engine.
- `babel-plugin-react-compiler` `1.0.0` — Compile-time memoization for React 19, paired with `reactCompiler: true`.
- `eslint-config-next` `16.2.6` — Provides `core-web-vitals` and `typescript` configs consumed by `eslint.config.mjs`.
## Configuration
- All environment access is centralized in `src/constants/enviroments.ts`. Only two variables are read:
- `.env.example` at repo root declares `NEXT_PUBLIC_APP_NAME="wolfden"` as the only example variable.
- `.env*` files are git-ignored (`.gitignore` line `.env*`). New env vars MUST be added as exported constants in `src/constants/enviroments.ts`; direct `process.env.*` access elsewhere is forbidden by AGENTS.md.
- `next.config.ts` — Single option set: `reactCompiler: true`. No custom webpack, redirects, rewrites, or image domains.
- `tsconfig.json` — Strict TypeScript, `target: "ES2017"`, `module: "esnext"`, `moduleResolution: "bundler"`, `jsx: "react-jsx"`, path alias `"@/*": ["./src/*"]`, includes `.next/types/**/*.ts` and `.next/dev/types/**/*.ts` for typed routes.
- `postcss.config.mjs` — Single plugin `@tailwindcss/postcss`.
- `eslint.config.mjs` — Flat config composing `eslint-config-next/core-web-vitals` and `eslint-config-next/typescript`; explicit `globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"])`.
- `.prettierrc` — `printWidth: 180`, `tabWidth: 4`, `useTabs: true`, `semi: true`, `bracketSpacing: true`, `jsxSingleQuote: false`.
- `.vscode/settings.json` — Format on save with Prettier; ESLint, organize-imports, and `source.fixAll` run on save; `*.css` files associated with `tailwindcss`.
## Platform Requirements
- Bun installed (project lockfile is `bun.lock`).
- Node.js 20+ recommended (`@types/node: "^20"`); React 19 + Next 16 require modern Node.
- VSCode + Prettier + ESLint extensions assumed by `.vscode/settings.json` (`esbenp.prettier-vscode`, `dbaeumer.vscode-eslint`, `bradlc.vscode-tailwindcss` implied by file association).
- No deployment configuration committed (no `Dockerfile`, no `vercel.json`, no CI workflows). The `.gitignore` references `.vercel`, indicating Vercel is the implicit deployment target inherited from `create-next-app`. README.md still contains the default Vercel deploy hint.
- Optional Next.js peer `sharp` (`^0.34.5`) is listed in `package.json` `ignoreScripts` and `trustedDependencies`, signalling image optimization will use `sharp` when installed in production.
<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->
## Conventions

## Naming Patterns
### Files
- **kebab-case** for all source files: `use-auth.ts`, `session-provider.tsx`, `all-tasks.ts`.
- **lowercase, no separator** for service primitives: `exception.ts`, `logger.ts`, `safe.ts`, `serialize.ts`, `validate.ts` (`src/services/`).
- **`use-*.ts`** for hooks (`src/modules/session/hooks/use-auth.ts`, `use-user.ts`).
- **`*-provider.tsx`** for module providers (`src/modules/session/components/session-provider.tsx`).
- **`server/actions.ts`**, **`server/queries.ts`**, **`server/validator.ts`** — fixed names per module convention (see `src/modules/session/server/`).
- **`store/<entity>.ts`** — store filename equals the entity name (`src/modules/session/store/session.ts`).
- Module folders are kebab-case, singular or plural depending on the domain (`session`, `database`, future `tasks`).
### Functions
- **camelCase** for functions and React hooks: `signIn`, `signUp`, `authorization`, `getSession`, `useAuth`, `useUser`, `createSessionStore`.
- Server actions/queries are exported as **`const xxx = safe(async (...) => { ... })`** — never as bare `async function`. See `src/modules/session/server/actions.ts:14-31`.
- Hooks follow `useX` exactly (`useAuth`, `useUser`, future `useAllTasks`).
### Variables
- **camelCase** for locals and parameters (`sessionRef`, `authError`, `userExists`, `expiresAt`).
- **SCREAMING_SNAKE_CASE** for module-level constants derived from env or fixed values (`NODE_ENV`, `APP_NAME`, `SESSION_STORAGE`, `SESSION_EXPIRES_IN` — see `src/constants/enviroments.ts` and `src/constants/index.ts`).
- One `logger` constant per file, lowercase: `const logger = new Logger("modulo/archivo");` (see `src/modules/session/server/actions.ts:12`).
### Types
- **PascalCase** for all types, interfaces, classes: `Exception`, `Logger`, `User`, `Auth`, `AuthPayload`, `SessionState`, `SessionActions`, `SessionStore`, `SafeResult`, `Serialized`.
- **DB-prefixed** types live in `src/modules/database/types/` and represent raw DB shape: `DBUser`, `DBCollection`. Client types derive from them via `Omit`/`Pick`: `export type User = Omit<DBUser, "password">;` (`src/modules/session/types/user.ts:3`).
- **Common-prefixed** intersections compose entity types: `CommonID`, `CommonMetadata`, `CommonEnable` (`src/modules/database/types/common.ts`).
- **Validator schema and inferred type share the SAME exact name** — schema first, type second, type uses `z.input`:
- Domain enums (`ExceptionCode`, `DBCollection`) live co-located with their primary consumer and MUST be imported explicitly: `import { ExceptionCode } from "@/services/exception"`, `import { DBCollection } from "@/modules/database"`. The previous ambient-enum convention (referenced without import) was retired in Phase 1 because ambient enum declarations do not emit at runtime.
## Code Style
### Formatting (Prettier — `.prettierrc`)
| Setting | Value |
|---|---|
| `useTabs` | `true` |
| `tabWidth` | `4` |
| `printWidth` | `180` |
| `semi` | `true` |
| `bracketSpacing` | `true` |
| `jsxSingleQuote` | `false` (double quotes in JSX) |
### Linting (`eslint.config.mjs`)
- Flat config (`defineConfig`) extending `eslint-config-next/core-web-vitals` and `eslint-config-next/typescript`.
- Global ignores: `.next/**`, `out/**`, `build/**`, `next-env.d.ts`.
- Run with `bun lint` (`package.json:9`).
### TypeScript (`tsconfig.json`)
- `strict: true` is mandatory. Do not weaken with `// @ts-ignore` or `any` without justification.
- Prefer `unknown` + type guards over `any`. The pattern is established in `src/services/exception.ts:17-35` (`Exception.from(error: unknown)`) and `src/services/safe.ts:14-22` (`isNextNavigationError(error: unknown)`).
- `target: ES2017`, `module: esnext`, `moduleResolution: bundler`, `jsx: react-jsx`.
- Path alias **`@/*` → `./src/*`** is the only alias and MUST be used instead of long relative paths.
## Import Organization
### Order
### Path Aliases
- **`@/*` → `src/*`** is the ONLY alias. Use it instead of `../../../`.
- Examples: `@/services/safe`, `@/modules/session/server/queries`, `@/modules/database`, `@/constants`.
- Same-module siblings still use relative paths (`./validator`, `../types/auth`) — the alias is for cross-folder references.
## Mandatory Server-Side Pattern
## Validation with Zod
- Schema and inferred type share the **same exact name**. Type uses `z.input<typeof Schema>` (input shape, not output) because consumers send the pre-parse shape.
- Error messages are **i18n keys** (`"auth.email.required"`, `"auth.password.required"`, `"auth.token.required"`), never user-facing strings. The translation happens in the UI layer.
- `validate(Schema, body)` returns `[Exception | null, data]`; on error, throw immediately so the outer `safe()` catches it.
## Error Handling
### Use `Exception`, never raw `Error`
- `code`: a key of the global `ExceptionCode` enum.
- `status`: HTTP status number.
- `details`: optional `Record<string, unknown>` (commonly `{ message: "i18n.key" }` or `{ params: ... }` for validation issues).
### `ExceptionCode` is a global enum
### HTTP status conventions
| Status | When |
|---|---|
| `400` | Invalid request (validation failure, malformed body) — `src/services/validate.ts:22` |
| `401` | Unauthorized (no valid session, wrong credentials) — `src/modules/session/server/actions.ts:21-22` |
| `403` | Forbidden (authenticated but lacks permission) |
| `404` | Not found — e.g. `src/modules/session/store/session.ts:45` (`USER_NOT_FOUND`) |
| `409` | Conflict — e.g. `src/modules/session/server/actions.ts:41` (`USER_EXISTS`) |
| `500` | Internal server error (default for `new Exception()`) |
### The catch block
### Client-side error handling
### Special case: Next.js navigation errors
## Logging
- One `Logger` per file (`src/services/logger.ts:7`).
- Naming convention: `new Logger("modulo/archivo")` — e.g. `"session/actions"`, `"session/query"`, `"tasks/actions"`, `"server/services/validate"`.
- Levels:
- The logger formats output with ANSI colors and a `LEVEL - date - [service]` prefix (`src/services/logger.ts:26-89`).
## Comments
### Minimalist by default
### JSDoc
- Written **in Spanish** when used.
- Used to document the intent of a primitive that future code will rely on (services in `src/services/`) or to label common entity fields whose meaning is not derivable from the type alone (`src/modules/database/types/common.ts:1-20` is the canonical example: `/** ID autoincremental autogenerado por la base de datos */`, `/** Fecha de creación */`, etc.).
- Skip JSDoc when the type or name already conveys the meaning.
### Inline structural comments
## Function Design
- **Server actions/queries**: small, single-purpose, always wrapped in `safe()`. The repo's `signIn` is ~17 lines including the auth/validate scaffolding (`src/modules/session/server/actions.ts:14-31`).
- **Parameters**: a single `body` object for actions (typed by the matching validator), no positional arguments.
- **Return values**: server actions return raw data; `safe()` serializes and tuples it. Stores convert tuples into thrown errors + state mutations (`src/modules/session/store/session.ts:25-49`).
- **No `any` without justification**. Prefer `unknown` + a type guard, mirroring `src/services/exception.ts:17-41` and `src/services/safe.ts:14-22`.
## Module Design
### Exports
- **Named exports only.** No default exports for actions, queries, validators, hooks, stores, providers, types. (Default exports are reserved for Next.js entry points like `src/app/page.tsx` and `src/app/layout.tsx`.)
- Each file exports exactly the symbols it owns; barrel files are intentionally absent inside modules.
### Module structure (mandatory — see `src/modules/AGENTS.md`)
### Cross-module rules
- **Domain modules NEVER import each other.** `tasks/` may not import from `projects/`. Shared logic goes to `src/services/` or is composed in `src/app/`.
- **Infrastructure modules (`database/`, `session/`) MAY be consumed by anyone.**
- **Infrastructure modules cannot import from domain modules** (would invert the dependency).
- **`src/app/` is the only place that mounts module providers/components.** Composition of multiple modules = nested providers in a layout/page (`src/app/layout.tsx:21-29`).
### Environment access
### Data access
## Pre-commit Checklist (from `AGENTS.md`)
- [ ] If you touched a module: you followed `src/modules/AGENTS.md`.
- [ ] Every server action/query is wrapped in `safe()`, validates input with `validate()`, uses `Logger` and `Exception`.
- [ ] Actions requiring authentication call `authorization()` before anything else.
- [ ] Every `Exception` code you used exists in `ExceptionCode` (`src/services/exception.ts`).
- [ ] Zod error messages are i18n keys, never user-facing strings.
- [ ] Zero access to `process.env` outside `src/constants/enviroments.ts`.
- [ ] Zero data access outside `@/modules/database`.
- [ ] No cross-imports between domain modules.
- [ ] If unsure about a Next.js 16 API, you verified against `node_modules/next/dist/docs/`.
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->
## Architecture

## System Overview
```text
```
## Component Responsibilities
| Component | Responsibility | File |
|-----------|----------------|------|
| `app/` | Routing, page composition, mounting module providers | `src/app/layout.tsx`, `src/app/page.tsx` |
| `modules/database/` | Sole owner of data access; exports `db` registry | `src/modules/database/index.ts` |
| `modules/session/` | Auth gate, session hydration, auth UI hooks | `src/modules/session/server/queries.ts`, `src/modules/session/components/session.tsx` |
| `services/safe` | Wraps server actions/queries: catches errors, serializes output, propagates Next navigation errors | `src/services/safe.ts` |
| `services/exception` | Typed business error with `code`, `status`, `details` | `src/services/exception.ts` |
| `services/logger` | Per-file structured logger (`new Logger("module/file")`) | `src/services/logger.ts` |
| `services/validate` | Zod validation returning `[Exception \| null, data]` tuple | `src/services/validate.ts` |
| `services/serialize` | Strips `_id`/`__v`/`password`, ISO-encodes `Date` for client | `src/services/serialize.ts` |
| `constants/` | Sole readers of `process.env` | `src/constants/enviroments.ts`, `src/constants/index.ts` |
| `types/global.d.ts` | Placeholder for future ambient declarations (`declare global`, `declare module`). Domain enums no longer live here. | `src/types/global.d.ts` |
## Pattern Overview
- **Strict layering:** `app/` composes, `modules/` encapsulate features, `services/` are transversal, `constants/` is the only env reader.
- **Module isolation:** Domain modules NEVER import each other. Cross-domain logic must be lifted to `services/` or composed in `app/`. Infrastructure modules (`database/`, `session/`) are the only modules importable from anywhere.
- **Tuple-result server boundary:** Every server action/query returns `[error, data]` via `safe()`; errors are typed `ExceptionPrimitive` instances, never raw `Error`s.
- **Per-module Zustand stores:** No global store. Each module exposes `createXStore` + `XStoreContext`, instantiated once in `*-provider.tsx` via `useRef`, consumed via `use-*` hooks.
- **i18n-key error messages:** All zod messages and `Exception` messages are i18n keys (`"auth.email.required"`), never user-facing strings.
- **Auth gate via `authorization()`:** Any protected server action calls `authorization()` from `src/modules/session/server/queries.ts` BEFORE validating input.
## Layers
- Purpose: Routing, layouts, pages, route handlers; mounts module providers.
- Location: `src/app/`
- Contains: `layout.tsx`, `page.tsx`, `globals.css`, `favicon.ico`, route segments.
- Depends on: Module entry components (e.g. `<Session>` from `src/modules/session/components/session.tsx`).
- Used by: Next.js runtime.
- Constraint: NO business logic. Data and behavior come from module-exposed components/providers/hooks only.
- Purpose: Self-contained features owning their server, store, UI, hooks, types.
- Location: `src/modules/<name>/`
- Contains: `server/`, `store/`, `components/`, `hooks/`, `types/` subfolders (per-module convention in `src/modules/AGENTS.md`).
- Depends on: `services/`, `constants/`, infrastructure modules (`database/`, `session/`).
- Used by: `src/app/` composition layer.
- Constraint: Domain modules MUST NOT import other domain modules.
- Purpose: Transversal utilities (NOT modules) used by every server action/query.
- Location: `src/services/`
- Contains: `exception.ts`, `logger.ts`, `safe.ts`, `serialize.ts`, `validate.ts`.
- Depends on: `src/constants/enviroments.ts` (for `NODE_ENV`).
- Used by: All server-side code in modules.
- Purpose: Sole gateway to environment variables and derived constants.
- Location: `src/constants/`
- Contains: `enviroments.ts` (only file allowed to read `process.env`), `index.ts` (derived constants).
- Used by: Anywhere that needs configuration.
- Constraint: NO other file in the repo may reference `process.env`.
- Purpose: Reserved for future ambient declarations (`declare global { ... }`, `declare module "..." { ... }`).
- Location: `src/types/global.d.ts`
- Contains: Empty placeholder (`export {};`) — the previous `declare enum` declarations were retired in Phase 1.
- Used by: Nothing today. `ExceptionCode` is imported from `@/services/exception`; `DBCollection` from `@/modules/database`.
## Data Flow
### Primary Server Action Path (mutation)
### Error Flow
### Session Hydration Flow
- Per-module Zustand store created with `createStore` (vanilla, NOT `create`) and exposed through React Context.
- Store instantiation happens once in the module's `*-provider.tsx` via `useRef`, ensuring a single instance per provider scope.
- Hooks (`useStore(store, selector)`) subscribe to slices; each hook validates the context is non-null and throws a clear error otherwise.
## Key Abstractions
- Purpose: Single error type used across all server boundaries; `code` is constrained to `ExceptionCode` enum.
- Location: `src/services/exception.ts`
- Examples: `new Exception("UNAUTHORIZED", 401, { message: "auth.unauthorized" })`, `new Exception("USER_EXISTS", 409, { message: "auth.user_exists" })` — `src/modules/session/server/actions.ts:41`
- Pattern: Always thrown inside `safe()`-wrapped functions; caught by `safe()` and serialized into `ExceptionPrimitive`.
- Purpose: Single uniform contract for every server action/query — returns `[ExceptionPrimitive | null, Serialized<T>]`.
- Location: `src/services/safe.ts`
- Examples: All exports in `src/modules/session/server/actions.ts` and `src/modules/session/server/queries.ts`.
- Pattern: `export const x = safe(async (...) => { try { ... } catch (error) { ... } });`
- Purpose: Tagged log lines with `LEVEL - timestamp - [tag]` format and ANSI colors.
- Location: `src/services/logger.ts`
- Examples: `const logger = new Logger("session/actions");` — `src/modules/session/server/actions.ts:12`
- Pattern: One logger instance per file; tag format `"module/file"`.
- Purpose: Adapt zod's `safeParseAsync` to the project's tuple convention `[Exception | null, data]`.
- Location: `src/services/validate.ts`
- Examples: `const [error, data] = await validate(SignInBody, body)` — `src/modules/session/server/actions.ts:16`
- Pattern: Schema and inferred type share the same export name (`SignInBody` is both schema and type).
- Purpose: Convert server return values into plain client-safe JSON: ISO-encode `Date`, drop `_id`/`__v`/`password`, stringify non-plain objects (e.g. ObjectId).
- Location: `src/services/serialize.ts`
- Pattern: Invoked automatically by `safe()` — never called directly by module code.
- Purpose: Bridge server-hydrated data into a client-side Zustand store via React Context.
- Location: `src/modules/<name>/components/<name>-provider.tsx`
- Examples: `src/modules/session/components/session-provider.tsx`
- Pattern: `useRef` + lazy init (`if (!ref.current) ref.current = createXStore(initial)`); never re-create on re-render.
- Purpose: Server-side hydration before mounting the client provider.
- Examples: `src/modules/session/components/session.tsx` calls `getSession()` then renders `<SessionProvider>`.
- Pattern: Used when initial data must be fetched server-side; mounted from `app/`.
## Entry Points
- Location: `src/app/layout.tsx`
- Triggers: Every request (root layout for App Router).
- Responsibilities: Loads global CSS, mounts `<Session>` provider chain. The ONLY place that may mount module providers.
- Location: `src/app/page.tsx`
- Triggers: Request to `/`.
- Responsibilities: Renders the default Create-Next-App landing UI (placeholder content for the template).
- Location: `src/modules/<name>/server/actions.ts` (mutations), `src/modules/<name>/server/queries.ts` (reads).
- Triggers: Invoked from client stores via `await xAction(body)`; or from server components (e.g. `getSession()` in `src/modules/session/components/session.tsx:9`).
- Responsibilities: Auth gate → validate → business logic → typed return.
## Architectural Constraints
- **`process.env` is single-source:** Only `src/constants/enviroments.ts` may read `process.env`. Everywhere else imports from `@/constants/enviroments` or `@/constants`.
- **Data access is single-source:** Only `src/modules/database/` may host data access logic. All reads/writes go through `import { db } from "@/modules/database"`. Today `db` is an in-memory mock; the contract is stable.
- **Domain module isolation:** Domain modules MUST NOT import each other. Allowed cross-imports: domain → infrastructure (`database/`, `session/`); infrastructure → infrastructure (e.g. `session/` imports from `database/`); NEVER infrastructure → domain.
- **Provider mounting:** Module providers may only be mounted from `src/app/`. A module never auto-mounts itself or another module.
- **Single React Context per module store:** Stores are instantiated once in their provider via `useRef`; hooks must validate `use(Context)` is non-null and throw a clear `<HookName> must be used within a <ProviderName>` error.
- **Auth gate ordering:** `authorization()` MUST be called before `validate()` in any protected server action/query. The exception is `session/`'s own auth actions (`signIn`, `signUp`, `forgotPassword`, `resetPassword`) which are by definition pre-auth.
- **`ExceptionCode` is a closed enum:** Any new error code must be added to `src/services/exception.ts` (co-located with the `Exception` class) BEFORE being used in a `new Exception(...)`. Import it explicitly: `import { ExceptionCode } from "@/services/exception"`.
- **Threading:** Standard Next.js model — server actions are stateless per-invocation; the in-memory `db.Users` array is module-level mutable state and will NOT survive serverless cold starts (acceptable only because `db` is a mock).
- **No `--no-` Next conventions are pre-2026:** Project uses Next.js 16.2.6 with React Compiler enabled (`reactCompiler: true` in `next.config.ts`). Do not assume APIs from older Next versions; consult `node_modules/next/dist/docs/` when in doubt.
## Anti-Patterns
### Reading `process.env` outside `src/constants/enviroments.ts`
### Throwing raw `Error` from a server action
### Cross-importing domain modules
### Auto-mounting a provider from another module
### Calling server actions directly from UI components
### Skipping the auth gate in protected actions
### Validation messages as user strings
## Error Handling
- **Business errors:** `throw new Exception(code, status, { message: "i18n.key" })` — code must exist in `ExceptionCode` enum (`src/services/exception.ts`).
- **Validation errors:** `validate()` returns `[Exception("INVALID_REQUEST_BODY", 400, { params: issues }), null]` — `src/services/validate.ts:22`. Caller throws the exception.
- **Unexpected errors:** Caught in the action's outer `try/catch`, logged via `logger.error("unexpected error in X", error)`, wrapped in generic `new Exception()` (defaults to `INTERNAL_SERVER_ERROR`/500) — `src/services/exception.ts:9-12`.
- **Next.js navigation:** `redirect()` and `notFound()` errors are detected by `digest` prefix (`NEXT_REDIRECT`, `NEXT_NOT_FOUND`) and re-thrown so Next can handle them — `src/services/safe.ts:14-22`.
- **Status code conventions:** 400 invalid input · 401 unauthorized · 403 forbidden · 404 not found · 409 conflict · 500 internal.
- **Client-side:** Store actions re-throw (`if (error) throw error`) so UI can render error states.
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
- `/gsd-quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd-debug` for investigation and bug fixing
- `/gsd-execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->

<!-- GSD:profile-start -->
## Developer Profile

> Profile not yet configured. Run `/gsd-profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
