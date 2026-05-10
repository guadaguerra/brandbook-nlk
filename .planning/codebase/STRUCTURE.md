# Codebase Structure

**Analysis Date:** 2026-05-10

## Directory Layout

```
template-next-wolfden/
├── src/
│   ├── app/                              # Next.js App Router — routing, layouts, pages
│   │   ├── layout.tsx                    # Root layout (mounts <Session>)
│   │   ├── page.tsx                      # Home page (/)
│   │   ├── globals.css                   # Global Tailwind styles
│   │   └── favicon.ico
│   ├── components/                       # Shared UI (empty — populated when reused UI emerges)
│   ├── hooks/                            # Shared hooks (empty — populated when reused hooks emerge)
│   ├── modules/                          # Feature islands
│   │   ├── AGENTS.md                     # MANDATORY read before touching any module
│   │   ├── database/                     # Infrastructure module: data access
│   │   │   ├── index.ts                  # Exports `db = { Users: UserModel, ... }`
│   │   │   ├── models/
│   │   │   │   └── user.ts               # In-memory mock array of DBUser
│   │   │   └── types/
│   │   │       ├── common.ts             # CommonID, CommonMetadata, CommonEnable
│   │   │       └── user.ts               # DBUser
│   │   └── session/                      # Infrastructure module: auth & session
│   │       ├── server/
│   │       │   ├── actions.ts            # signIn, signUp, signOut, forgotPassword, resetPassword
│   │       │   ├── queries.ts            # authorization, getSession
│   │       │   └── validator.ts          # Zod schemas (SignInBody, SignUpBody, ...)
│   │       ├── store/
│   │       │   └── session.ts            # createSessionStore + SessionStoreContext
│   │       ├── components/
│   │       │   ├── session.tsx           # Server component: hydrates session, mounts provider
│   │       │   └── session-provider.tsx  # Client provider (useRef + Context)
│   │       ├── hooks/
│   │       │   ├── use-auth.ts           # isAuth, signIn, signUp, signOut
│   │       │   └── use-user.ts           # user, token, updateUser (asserts authenticated)
│   │       └── types/
│   │           ├── user.ts               # User = Omit<DBUser, "password">
│   │           └── auth.ts               # Auth, AuthPayload
│   ├── services/                         # Server-side primitives (NOT modules)
│   │   ├── exception.ts                  # Exception class + ExceptionPrimitive
│   │   ├── logger.ts                     # Logger class
│   │   ├── safe.ts                       # safe() wrapper + SafeResult tuple type
│   │   ├── serialize.ts                  # serialize() server→client converter
│   │   └── validate.ts                   # validate() zod adapter
│   ├── constants/                        # Env-derived constants (only place that reads process.env)
│   │   ├── enviroments.ts                # NODE_ENV, APP_NAME
│   │   └── index.ts                      # SESSION_STORAGE, SESSION_EXPIRES_IN
│   └── types/
│       └── global.d.ts                   # DBCollection, ExceptionCode (ambient enums)
├── public/                               # Static assets served at /
├── .planning/                            # GSD planning workspace
├── AGENTS.md                             # Top-level project guide (MANDATORY read)
├── CLAUDE.md                             # Re-exports AGENTS.md
├── README.md
├── package.json                          # Bun + Next 16 + React 19 + Zustand 5 + Zod 4 + TS 5
├── bun.lock
├── tsconfig.json                         # strict: true, paths: { "@/*": ["./src/*"] }
├── next.config.ts                        # reactCompiler: true
├── eslint.config.mjs                     # eslint-config-next
├── postcss.config.mjs                    # @tailwindcss/postcss
├── .prettierrc                           # tabs (4), printWidth 180, semicolons
├── .env.example
├── .gitignore
└── next-env.d.ts
```

## Directory Purposes

**`src/app/`:**
- Purpose: Next.js App Router — routing, layouts, pages, route handlers, page-level composition.
- Contains: `layout.tsx`, `page.tsx`, route segment folders, `globals.css`, `favicon.ico`.
- Key files: `src/app/layout.tsx` (root layout, mounts `<Session>`), `src/app/page.tsx` (home).
- Constraint: NO business logic here. The ONLY layer allowed to mount module providers and compose multiple modules.

**`src/components/`:**
- Purpose: Truly shared UI components (cross-module).
- Contains: Currently empty — populated only when a UI piece is genuinely reused outside any single module.
- Rule: If a component belongs to a feature, it lives in that module's `components/` folder, NOT here.

**`src/hooks/`:**
- Purpose: Truly shared hooks (cross-module, not tied to any single store).
- Contains: Currently empty — populated only when a hook is genuinely reused.
- Rule: Module-specific hooks live in `src/modules/<name>/hooks/`.

**`src/modules/`:**
- Purpose: Feature islands. Two categories:
  - **Infrastructure modules** (`database/`, `session/`): provide primitives that cross domains.
  - **Domain modules** (today: none; future: `tasks/`, `projects/`, etc.): encapsulate a single feature.
- Key files: `src/modules/AGENTS.md` (MANDATORY before any module work).
- Rule: Domain modules MUST NOT import each other. See `src/modules/AGENTS.md:19`.

**`src/modules/database/`:**
- Purpose: Single source of truth for data access. Today an in-memory mock; replaceable by a real DB without touching consumers.
- Contains: `index.ts` (exports `db` registry), `models/` (raw data / collection adapters), `types/` (DB-shaped types).
- Constraint: NO `server/`, `store/`, `components/`, or `hooks/` subfolders here — it's data only.
- Adding a model: create `models/<name>.ts`, add it to `db` in `index.ts`, register the collection name in `DBCollection` enum (`src/types/global.d.ts`).

**`src/modules/session/`:**
- Purpose: Auth & session infrastructure. Follows the standard module layout but is intended as a primitive consumable by every other module.
- Public exports: `authorization()`, `getSession()` (server), `useUser()`, `useAuth()` (client), types `User`, `Auth`, `AuthPayload`.
- Special rule: Its own actions (`signIn`, `signUp`, etc.) DO NOT call `authorization()` — their job IS to create the session.

**`src/services/`:**
- Purpose: Transversal server-side primitives. NOT modules — utilities that any server code may import.
- Contains: `exception.ts`, `logger.ts`, `safe.ts`, `serialize.ts`, `validate.ts`.
- Rule: Pure primitives only. Anything domain-specific belongs in a module.

**`src/constants/`:**
- Purpose: Configuration spine. ONLY place allowed to read `process.env`.
- Key files: `enviroments.ts` (raw env reads), `index.ts` (derived/computed constants).

**`src/types/`:**
- Purpose: Ambient global type declarations (no `import` needed to use them).
- Key files: `global.d.ts` declaring `DBCollection` and `ExceptionCode` enums. Both are EXTENSION POINTS — add new collection names / error codes here first.

**`public/`:**
- Purpose: Static assets served from the site root (`/next.svg`, `/vercel.svg`, etc.).

**`.planning/`:**
- Purpose: GSD workflow workspace (codebase maps, phase plans).
- Contains: `codebase/` (this analysis lives here).

## Key File Locations

**Entry Points:**
- `src/app/layout.tsx`: Root layout — mounts `<Session>` provider chain. The ONLY place that mounts module providers at root scope.
- `src/app/page.tsx`: Home page (`/`) — currently the default Create-Next-App template.

**Configuration:**
- `next.config.ts`: Next.js config (`reactCompiler: true`).
- `tsconfig.json`: TS strict + path alias `@/* → ./src/*`.
- `.prettierrc`: tabs (width 4), `printWidth: 180`, semicolons, double-quote JSX.
- `eslint.config.mjs`: ESLint flat config extending `eslint-config-next`.
- `postcss.config.mjs`: Tailwind v4 via `@tailwindcss/postcss`.
- `package.json`: deps + `bun dev / build / start / lint` scripts.
- `.env.example`: env-var template (do not read `.env` itself).

**Core Logic:**
- `src/services/safe.ts`: Server boundary contract — used by every server action/query.
- `src/services/exception.ts`: Typed error class — used by every business error.
- `src/services/validate.ts`: Zod adapter — used by every input validation.
- `src/services/logger.ts`: Per-file structured logger.
- `src/services/serialize.ts`: Server→client serializer (called from `safe()`).
- `src/modules/database/index.ts`: `db` registry — single data-access entry point.
- `src/modules/session/server/queries.ts`: `authorization()` auth gate + `getSession()` hydrator.
- `src/types/global.d.ts`: `DBCollection` and `ExceptionCode` enums.

**Testing:**
- No tests are present in the repo currently. No test framework is configured.

## Naming Conventions

**Folders:**
- `kebab-case`, singular or plural depending on whether the folder represents one entity vs a collection.
- Examples: `session/` (single concept), `tasks/` (collection of tasks — future).

**Files:**
| File type | Pattern | Example |
|-----------|---------|---------|
| Hook file | `use-*.ts` | `src/modules/session/hooks/use-auth.ts`, `use-user.ts` |
| Provider component | `*-provider.tsx` | `src/modules/session/components/session-provider.tsx` |
| Module root server component | `<module>.tsx` | `src/modules/session/components/session.tsx` |
| Server actions | `actions.ts` (always plural, in `server/`) | `src/modules/session/server/actions.ts` |
| Server queries | `queries.ts` (always plural, in `server/`) | `src/modules/session/server/queries.ts` |
| Zod validators | `validator.ts` (singular, in `server/`) | `src/modules/session/server/validator.ts` |
| Zustand store | entity name `.ts` (in `store/`) | `src/modules/session/store/session.ts` (future: `all-tasks.ts`, `tasks.ts`) |
| Client type | entity name `.ts` (in `types/`) | `src/modules/session/types/user.ts`, `auth.ts` |
| DB type | entity name `.ts` (in `database/types/`) | `src/modules/database/types/user.ts` |
| DB model | entity name `.ts` (in `database/models/`) | `src/modules/database/models/user.ts` |
| UI component | feature `-` action `.tsx` (in `components/`) | future: `create-task.tsx`, `update-task.tsx` |

**Exports:**
| Symbol | Pattern | Example |
|--------|---------|---------|
| Hook | `useX` (camelCase) | `useAuth`, `useUser` |
| Provider | `XProvider` | `SessionProvider`, future `TasksProvider` |
| Store factory | `createXStore` | `createSessionStore` |
| Store type | `XStore = ReturnType<typeof createXStore>` | `SessionStore` |
| Store context | `XStoreContext` | `SessionStoreContext` |
| State type | `XState` | `SessionState` |
| Actions type | `XActions` | `SessionActions` |
| DB type | `DBX` | `DBUser` |
| Client type | `X` (without `DB` prefix) | `User`, `Auth` |
| DB model export | `XModel` | `UserModel` |
| Zod validator | schema and type share the SAME name; type uses `z.input` | `SignInBody` (both schema and type) |
| Logger tag | `"module/file"` | `"session/actions"`, `"tasks/actions"`, `"server/services/validate"` |

**Imports:**
- Always use the path alias `@/...` instead of long relative paths.
- Examples: `@/services/safe`, `@/modules/database`, `@/modules/session/server/queries`, `@/constants/enviroments`.

## Where to Add New Code

**New domain feature (e.g. `tasks`):**
- Create `src/modules/tasks/` with subfolders per `src/modules/AGENTS.md:34-52`:
  - `server/actions.ts` — mutations (with `safe + auth gate + validate + Logger + Exception`)
  - `server/queries.ts` — reads (same pattern)
  - `server/validator.ts` — zod schemas with i18n-key messages
  - `store/all-tasks.ts` and/or `store/tasks.ts` — `createXStore` + `XStoreContext`
  - `components/all-tasks-provider.tsx`, `components/tasks-provider.tsx` — `useRef`-instantiated providers
  - `components/<action>.tsx` — UI components consuming hooks
  - `hooks/use-all-tasks.ts`, `hooks/use-tasks.ts` — context-validated selectors
  - `types/task.ts` — client type (e.g. `Task = Omit<DBTask, "...">`)
- Mount provider in `src/app/<route>/layout.tsx` or `page.tsx` — never auto-mount.
- DB side: add `src/modules/database/types/task.ts`, `src/modules/database/models/task.ts`, register in `src/modules/database/index.ts` `db` object, add `TASKS` entry to `DBCollection` enum in `src/types/global.d.ts`.

**New server action in an existing module:**
- Add to `src/modules/<name>/server/actions.ts`.
- Follow the canonical skeleton at `src/modules/AGENTS.md:78-97`: `safe(...)` wrapper → `try { authorization() → validate() → logic → return data }` → `catch { isException ? throw : log + throw new Exception() }`.
- Add the input zod schema to `src/modules/<name>/server/validator.ts` (schema and type share the name).

**New error code:**
- Add to `ExceptionCode` enum in `src/types/global.d.ts` BEFORE using it. The `Exception` constructor's `code` parameter is constrained to `ExceptionCode | keyof typeof ExceptionCode`.

**New env var:**
- Add to `src/constants/enviroments.ts` as an exported constant (e.g. `export const FOO = process.env.FOO`).
- If derived/computed, add to `src/constants/index.ts`.
- NEVER read `process.env` from anywhere else.

**New shared utility (cross-module primitive):**
- Add to `src/services/<name>.ts` ONLY if it's truly transversal and primitive (like `safe`, `validate`, `logger`).
- Anything domain-specific belongs in a module instead.

**New shared UI component:**
- Add to `src/components/<name>.tsx` ONLY if it's reused across modules.
- If used only by one module, place it in that module's `components/` folder.

**New shared hook:**
- Add to `src/hooks/use-<name>.ts` ONLY if it's reused across modules.
- Module-specific hooks (especially store hooks) live in `src/modules/<name>/hooks/`.

**New page/route:**
- Add a folder under `src/app/` matching the URL segment, with `page.tsx` (and optional `layout.tsx`).
- If the page needs module data, mount the module's provider in the appropriate `layout.tsx` or render the module's server-component root in `page.tsx` — never reach into module internals from here.

**New DB model:**
- `src/modules/database/types/<entity>.ts` — type extending `CommonID & CommonMetadata & CommonEnable & {...}` (see `src/modules/database/types/user.ts:3`).
- `src/modules/database/models/<entity>.ts` — exports `<Entity>Model`.
- Register in `src/modules/database/index.ts` under `db.<Plural>`.
- Add the collection name to `DBCollection` enum in `src/types/global.d.ts`.

## Special Directories

**`src/components/`:**
- Purpose: Shared UI components (cross-module).
- Generated: No.
- Committed: Yes (currently empty placeholder).

**`src/hooks/`:**
- Purpose: Shared hooks (cross-module).
- Generated: No.
- Committed: Yes (currently empty placeholder).

**`.next/`:**
- Purpose: Next.js build output and dev cache.
- Generated: Yes.
- Committed: No (`.gitignore`).

**`node_modules/`:**
- Purpose: Bun-installed dependencies.
- Generated: Yes (run `bun install`).
- Committed: No.

**`.planning/`:**
- Purpose: GSD workflow workspace.
- Generated: By GSD commands.
- Committed: Yes.

**`public/`:**
- Purpose: Static assets served from `/`.
- Generated: No.
- Committed: Yes.

---

*Structure analysis: 2026-05-10*
