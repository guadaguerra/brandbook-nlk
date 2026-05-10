<!-- refreshed: 2026-05-10 -->
# Architecture

**Analysis Date:** 2026-05-10

## System Overview

```text
┌──────────────────────────────────────────────────────────────────────┐
│                         src/app/  (App Router)                        │
│  Layouts, pages, route handlers — ONLY place that mounts providers    │
│  `src/app/layout.tsx`         `src/app/page.tsx`                      │
└──────────────┬────────────────────────────────────────────────────────┘
               │ composes (mounts <Session>, future <TasksProvider>, …)
               ▼
┌──────────────────────────────────────────────────────────────────────┐
│                    src/modules/  (Feature islands)                    │
│ ┌──────────────────────────────┐  ┌──────────────────────────────┐   │
│ │ Infrastructure modules       │  │ Domain modules (today: none) │   │
│ │  • database/                 │  │  • tasks/, projects/, …      │   │
│ │  • session/                  │  │    must NOT import siblings  │   │
│ │  Importable by anyone        │  │    can import infra modules  │   │
│ └──────────┬───────────────────┘  └──────────┬───────────────────┘   │
│            │                                  │                       │
│            └─────────────┬────────────────────┘                       │
│                          │ uses transversal primitives                │
└──────────────────────────┼────────────────────────────────────────────┘
                           ▼
┌──────────────────────────────────────────────────────────────────────┐
│                       src/services/  (Primitives)                     │
│  safe • Exception • Logger • validate • serialize                     │
│  `src/services/safe.ts`     `src/services/exception.ts`               │
│  `src/services/logger.ts`   `src/services/validate.ts`                │
│  `src/services/serialize.ts`                                          │
└──────────────────────────┬────────────────────────────────────────────┘
                           ▼
┌──────────────────────────────────────────────────────────────────────┐
│   src/constants/ (env-derived)        src/types/global.d.ts (enums)  │
│   `enviroments.ts`                    `DBCollection`                  │
│   `index.ts`                          `ExceptionCode`                 │
└──────────────────────────────────────────────────────────────────────┘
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
| `types/global.d.ts` | Global enums (`DBCollection`, `ExceptionCode`) — extension points | `src/types/global.d.ts` |

## Pattern Overview

**Overall:** Modular feature-island architecture on top of Next.js 16 App Router with a strict server-action spine (`safe + Exception + Logger + validate`).

**Key Characteristics:**
- **Strict layering:** `app/` composes, `modules/` encapsulate features, `services/` are transversal, `constants/` is the only env reader.
- **Module isolation:** Domain modules NEVER import each other. Cross-domain logic must be lifted to `services/` or composed in `app/`. Infrastructure modules (`database/`, `session/`) are the only modules importable from anywhere.
- **Tuple-result server boundary:** Every server action/query returns `[error, data]` via `safe()`; errors are typed `ExceptionPrimitive` instances, never raw `Error`s.
- **Per-module Zustand stores:** No global store. Each module exposes `createXStore` + `XStoreContext`, instantiated once in `*-provider.tsx` via `useRef`, consumed via `use-*` hooks.
- **i18n-key error messages:** All zod messages and `Exception` messages are i18n keys (`"auth.email.required"`), never user-facing strings.
- **Auth gate via `authorization()`:** Any protected server action calls `authorization()` from `src/modules/session/server/queries.ts` BEFORE validating input.

## Layers

**`src/app/` — Composition layer:**
- Purpose: Routing, layouts, pages, route handlers; mounts module providers.
- Location: `src/app/`
- Contains: `layout.tsx`, `page.tsx`, `globals.css`, `favicon.ico`, route segments.
- Depends on: Module entry components (e.g. `<Session>` from `src/modules/session/components/session.tsx`).
- Used by: Next.js runtime.
- Constraint: NO business logic. Data and behavior come from module-exposed components/providers/hooks only.

**`src/modules/` — Feature islands:**
- Purpose: Self-contained features owning their server, store, UI, hooks, types.
- Location: `src/modules/<name>/`
- Contains: `server/`, `store/`, `components/`, `hooks/`, `types/` subfolders (per-module convention in `src/modules/AGENTS.md`).
- Depends on: `services/`, `constants/`, infrastructure modules (`database/`, `session/`).
- Used by: `src/app/` composition layer.
- Constraint: Domain modules MUST NOT import other domain modules.

**`src/services/` — Server-side primitives:**
- Purpose: Transversal utilities (NOT modules) used by every server action/query.
- Location: `src/services/`
- Contains: `exception.ts`, `logger.ts`, `safe.ts`, `serialize.ts`, `validate.ts`.
- Depends on: `src/constants/enviroments.ts` (for `NODE_ENV`).
- Used by: All server-side code in modules.

**`src/constants/` — Configuration spine:**
- Purpose: Sole gateway to environment variables and derived constants.
- Location: `src/constants/`
- Contains: `enviroments.ts` (only file allowed to read `process.env`), `index.ts` (derived constants).
- Used by: Anywhere that needs configuration.
- Constraint: NO other file in the repo may reference `process.env`.

**`src/types/` — Global type declarations:**
- Purpose: Ambient declarations available without imports.
- Location: `src/types/global.d.ts`
- Contains: `DBCollection` enum (collection names), `ExceptionCode` enum (allowed error codes).
- Used by: Globally available — `Exception` constructor and DB collection references.

## Data Flow

### Primary Server Action Path (mutation)

1. Client UI calls a hook (e.g. `useAuth().signIn(body)`) — `src/modules/session/hooks/use-auth.ts`
2. Hook delegates to a Zustand store action (e.g. `state.signIn`) — `src/modules/session/store/session.ts:25`
3. Store action awaits the server action and destructures the safe tuple: `const [error, data] = await signIn(body)` — `src/modules/session/store/session.ts:26`
4. Server action body executes inside `safe(...)` wrapper — `src/modules/session/server/actions.ts:14`
5. (If protected) Auth gate: `const [authError, auth] = await authorization(); if (!auth) throw new Exception("UNAUTHORIZED", 401, ...)` — pattern at `src/modules/AGENTS.md:78`
6. Input validation: `const [error, data] = await validate(SignInBody, body); if (error) throw error` — `src/modules/session/server/actions.ts:16`
7. Business logic (today: in-memory `db.Users.find(...)` from `src/modules/database/index.ts`)
8. Return value flows through `safe()` → `serialize()` strips `_id`/`__v`/`password` and ISO-encodes `Date` — `src/services/serialize.ts:17`
9. `safe()` returns tuple `[null, serialized]` to store; store calls `set({...})` to update state.
10. UI re-renders via Zustand subscription.

### Error Flow

1. Anywhere in step 4-7, code throws `new Exception(code, status, { message: "i18n.key" })` — `src/services/exception.ts:7`
2. `safe()` `catch` block calls `Exception.from(error)` to normalize, then returns `[exception.toJSON(), null]` — `src/services/safe.ts:46-52`
3. Next.js navigation errors (`NEXT_REDIRECT`, `NEXT_NOT_FOUND`) are detected and re-thrown so Next can handle them — `src/services/safe.ts:14-22, 48`
4. Store action re-throws the error (`if (error) throw error`) so calling component can render error UI.
5. Unexpected (non-`Exception`) errors caught in the action's try/catch are logged via `logger.error(...)` and wrapped in a generic `new Exception()` — pattern at `src/modules/session/server/actions.ts:27-30`.

### Session Hydration Flow

1. `src/app/layout.tsx:25` renders `<Session>{children}</Session>` (server component).
2. `src/modules/session/components/session.tsx:9` calls `getSession()` (server query).
3. `getSession` (currently a stub returning `null`) — `src/modules/session/server/queries.ts:19`
4. The resolved `{ user, token }` is passed to `<SessionProvider>` (client component) — `src/modules/session/components/session.tsx:13`
5. `SessionProvider` instantiates `createSessionStore({ user, token })` once via `useRef` and exposes via `SessionStoreContext.Provider` — `src/modules/session/components/session-provider.tsx:13-16`
6. Any client component within `children` can consume via `useUser()` / `useAuth()` — `src/modules/session/hooks/use-user.ts`, `src/modules/session/hooks/use-auth.ts`

**State Management:**
- Per-module Zustand store created with `createStore` (vanilla, NOT `create`) and exposed through React Context.
- Store instantiation happens once in the module's `*-provider.tsx` via `useRef`, ensuring a single instance per provider scope.
- Hooks (`useStore(store, selector)`) subscribe to slices; each hook validates the context is non-null and throws a clear error otherwise.

## Key Abstractions

**`Exception` (typed business error):**
- Purpose: Single error type used across all server boundaries; `code` is constrained to `ExceptionCode` enum.
- Location: `src/services/exception.ts`
- Examples: `new Exception("UNAUTHORIZED", 401, { message: "auth.unauthorized" })`, `new Exception("USER_EXISTS", 409, { message: "auth.user_exists" })` — `src/modules/session/server/actions.ts:41`
- Pattern: Always thrown inside `safe()`-wrapped functions; caught by `safe()` and serialized into `ExceptionPrimitive`.

**`safe(fn)` (server boundary wrapper):**
- Purpose: Single uniform contract for every server action/query — returns `[ExceptionPrimitive | null, Serialized<T>]`.
- Location: `src/services/safe.ts`
- Examples: All exports in `src/modules/session/server/actions.ts` and `src/modules/session/server/queries.ts`.
- Pattern: `export const x = safe(async (...) => { try { ... } catch (error) { ... } });`

**`Logger` (per-file structured logger):**
- Purpose: Tagged log lines with `LEVEL - timestamp - [tag]` format and ANSI colors.
- Location: `src/services/logger.ts`
- Examples: `const logger = new Logger("session/actions");` — `src/modules/session/server/actions.ts:12`
- Pattern: One logger instance per file; tag format `"module/file"`.

**`validate(Schema, data)` (zod adapter):**
- Purpose: Adapt zod's `safeParseAsync` to the project's tuple convention `[Exception | null, data]`.
- Location: `src/services/validate.ts`
- Examples: `const [error, data] = await validate(SignInBody, body)` — `src/modules/session/server/actions.ts:16`
- Pattern: Schema and inferred type share the same export name (`SignInBody` is both schema and type).

**`serialize(data)` (server→client serializer):**
- Purpose: Convert server return values into plain client-safe JSON: ISO-encode `Date`, drop `_id`/`__v`/`password`, stringify non-plain objects (e.g. ObjectId).
- Location: `src/services/serialize.ts`
- Pattern: Invoked automatically by `safe()` — never called directly by module code.

**Module Provider:**
- Purpose: Bridge server-hydrated data into a client-side Zustand store via React Context.
- Location: `src/modules/<name>/components/<name>-provider.tsx`
- Examples: `src/modules/session/components/session-provider.tsx`
- Pattern: `useRef` + lazy init (`if (!ref.current) ref.current = createXStore(initial)`); never re-create on re-render.

**Module Server Component (optional root):**
- Purpose: Server-side hydration before mounting the client provider.
- Examples: `src/modules/session/components/session.tsx` calls `getSession()` then renders `<SessionProvider>`.
- Pattern: Used when initial data must be fetched server-side; mounted from `app/`.

## Entry Points

**Root layout:**
- Location: `src/app/layout.tsx`
- Triggers: Every request (root layout for App Router).
- Responsibilities: Loads global CSS, mounts `<Session>` provider chain. The ONLY place that may mount module providers.

**Home page:**
- Location: `src/app/page.tsx`
- Triggers: Request to `/`.
- Responsibilities: Renders the default Create-Next-App landing UI (placeholder content for the template).

**Server actions/queries (per module):**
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
- **`ExceptionCode` is a closed enum:** Any new error code must be added to `src/types/global.d.ts` BEFORE being used in a `new Exception(...)`.
- **Threading:** Standard Next.js model — server actions are stateless per-invocation; the in-memory `db.Users` array is module-level mutable state and will NOT survive serverless cold starts (acceptable only because `db` is a mock).
- **No `--no-` Next conventions are pre-2026:** Project uses Next.js 16.2.6 with React Compiler enabled (`reactCompiler: true` in `next.config.ts`). Do not assume APIs from older Next versions; consult `node_modules/next/dist/docs/` when in doubt.

## Anti-Patterns

### Reading `process.env` outside `src/constants/enviroments.ts`

**What happens:** A module or service reads `process.env.X` directly.
**Why it's wrong:** Breaks the single-source-of-truth for configuration; bypasses the implicit "declare your env vars" contract; makes refactoring impossible to track.
**Do this instead:** Add the variable as an exported constant in `src/constants/enviroments.ts` (see `NODE_ENV`, `APP_NAME` at `src/constants/enviroments.ts:1`) and import it where needed.

### Throwing raw `Error` from a server action

**What happens:** `throw new Error("something failed")` inside a `safe(...)`-wrapped function.
**Why it's wrong:** `safe()` will wrap it via `Exception.from()` into a generic `INTERNAL_SERVER_ERROR`, losing semantic code/status/i18n message. The client can't show a meaningful error.
**Do this instead:** `throw new Exception("USER_NOT_FOUND", 404, { message: "auth.user_not_found" })` — see `src/modules/session/server/actions.ts:21`. Add the code to `ExceptionCode` in `src/types/global.d.ts` if missing.

### Cross-importing domain modules

**What happens:** `src/modules/projects/server/queries.ts` imports from `src/modules/tasks/...`.
**Why it's wrong:** Couples two feature islands; cyclic dependencies become trivial; violates the encapsulation rule in `src/modules/AGENTS.md:19`.
**Do this instead:** Lift the shared logic to `src/services/` (if it's a pure primitive), or compose both modules in `src/app/` (if it's UI/data orchestration).

### Auto-mounting a provider from another module

**What happens:** `src/modules/tasks/components/tasks.tsx` renders `<SessionProvider>` internally.
**Why it's wrong:** Multiple `<SessionProvider>` instances → multiple stores → broken auth state. Only `src/app/layout.tsx` may mount module providers.
**Do this instead:** Mount providers in the appropriate layout/page in `src/app/` (e.g. `src/app/layout.tsx:25` mounts `<Session>` once at root).

### Calling server actions directly from UI components

**What happens:** A client component imports `signIn` from `src/modules/session/server/actions.ts` and calls it directly.
**Why it's wrong:** Bypasses the store, so state never updates; duplicates error-handling logic across components.
**Do this instead:** Call the store action via the module's hook: `const { signIn } = useAuth(); await signIn(body)` — `src/modules/session/hooks/use-auth.ts:11`. The store handles tuple destructuring and `set(...)` updates.

### Skipping the auth gate in protected actions

**What happens:** A protected server action calls `validate(...)` first and `authorization()` after (or never).
**Why it's wrong:** Validation errors leak schema shape to unauthenticated clients; protected logic might run before auth check.
**Do this instead:** Always `authorization()` first — see canonical pattern at `src/modules/AGENTS.md:78-97`.

### Validation messages as user strings

**What happens:** `z.email("Email is required")` instead of `z.email("auth.email.required")`.
**Why it's wrong:** Couples validators to a single language; defeats the i18n strategy.
**Do this instead:** Always use i18n keys: `z.email("auth.email.required")` — `src/modules/session/server/validator.ts:4`.

## Error Handling

**Strategy:** Typed errors at every server boundary; tuple-based propagation to client; clear separation of expected (business) vs unexpected (system) errors.

**Patterns:**
- **Business errors:** `throw new Exception(code, status, { message: "i18n.key" })` — code must exist in `ExceptionCode` enum (`src/types/global.d.ts`).
- **Validation errors:** `validate()` returns `[Exception("INVALID_REQUEST_BODY", 400, { params: issues }), null]` — `src/services/validate.ts:22`. Caller throws the exception.
- **Unexpected errors:** Caught in the action's outer `try/catch`, logged via `logger.error("unexpected error in X", error)`, wrapped in generic `new Exception()` (defaults to `INTERNAL_SERVER_ERROR`/500) — `src/services/exception.ts:9-12`.
- **Next.js navigation:** `redirect()` and `notFound()` errors are detected by `digest` prefix (`NEXT_REDIRECT`, `NEXT_NOT_FOUND`) and re-thrown so Next can handle them — `src/services/safe.ts:14-22`.
- **Status code conventions:** 400 invalid input · 401 unauthorized · 403 forbidden · 404 not found · 409 conflict · 500 internal.
- **Client-side:** Store actions re-throw (`if (error) throw error`) so UI can render error states.

## Cross-Cutting Concerns

**Logging:** `Logger` instance per file, named `"module/file"` (e.g. `"session/actions"` at `src/modules/session/server/actions.ts:12`, `"server/services/validate"` at `src/services/validate.ts:6`). Levels: `log` / `info` / `warn` / `error` / `timer(label)`.

**Validation:** Zod schemas live in `<module>/server/validator.ts`. Schema and type share the same export name (`SignInBody` is both the `z.object(...)` and `z.input<typeof SignInBody>`). Messages are i18n keys. `validate()` adapts zod's API to the tuple convention.

**Authentication:** `authorization()` from `src/modules/session/server/queries.ts:9` is the canonical auth gate. Currently returns `null` (stub) — must be implemented before any feature relies on it. UI side: `useAuth()` for sign-in/up/out + `isAuth` flag; `useUser()` when the user is guaranteed authenticated (throws otherwise — `src/modules/session/hooks/use-user.ts:14`).

**Configuration:** All `process.env` reads live in `src/constants/enviroments.ts`. Derived constants (e.g. `SESSION_STORAGE`, `SESSION_EXPIRES_IN`) live in `src/constants/index.ts`.

**Serialization:** Automatic on every `safe()` return. Strips `_id`, `__v`, `password`; ISO-encodes `Date`; stringifies non-plain objects (e.g. ObjectId, Decimal128) — `src/services/serialize.ts`.

---

*Architecture analysis: 2026-05-10*
