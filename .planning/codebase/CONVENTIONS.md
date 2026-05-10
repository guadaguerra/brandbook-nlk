# Coding Conventions

**Analysis Date:** 2026-05-10

> Wolfden is a strict-conventions template. The rules below are NOT recommendations: they are codified in `AGENTS.md` and `src/modules/AGENTS.md` and every server action/query/module in the repo follows them. New code MUST match these patterns rather than introduce alternative styles. When in doubt, mirror `src/modules/session/server/actions.ts` and `src/modules/session/server/validator.ts`.

---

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
    ```ts
    // src/modules/session/server/validator.ts:3-7
    export const SignInBody = z.object({
        email: z.email("auth.email.required"),
        password: z.string().min(1, "auth.password.required"),
    });
    export type SignInBody = z.input<typeof SignInBody>;
    ```
- Global ambient enums live in `src/types/global.d.ts` and are referenced WITHOUT import: `DBCollection`, `ExceptionCode`.

---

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

Real example (note the wide line that fits because of `printWidth: 180`):

```ts
// src/modules/session/server/actions.ts:21-22
if (!user) throw new Exception("WRONG_CREDENTIALS", 401, { message: "auth.wrong_credentials" });
if (user.password !== password) throw new Exception("WRONG_CREDENTIALS", 401, { message: "auth.wrong_credentials" });
```

### Linting (`eslint.config.mjs`)

- Flat config (`defineConfig`) extending `eslint-config-next/core-web-vitals` and `eslint-config-next/typescript`.
- Global ignores: `.next/**`, `out/**`, `build/**`, `next-env.d.ts`.
- Run with `bun lint` (`package.json:9`).

### TypeScript (`tsconfig.json`)

- `strict: true` is mandatory. Do not weaken with `// @ts-ignore` or `any` without justification.
- Prefer `unknown` + type guards over `any`. The pattern is established in `src/services/exception.ts:17-35` (`Exception.from(error: unknown)`) and `src/services/safe.ts:14-22` (`isNextNavigationError(error: unknown)`).
- `target: ES2017`, `module: esnext`, `moduleResolution: bundler`, `jsx: react-jsx`.
- Path alias **`@/*` → `./src/*`** is the only alias and MUST be used instead of long relative paths.

---

## Import Organization

### Order

The codebase consistently groups imports in this order (no blank lines between groups, sorted by source):

1. `"use server"` / `"use client"` directive on line 1 (when applicable).
2. Aliased imports from `@/constants/*`, `@/services/*`, `@/modules/*`.
3. Third-party (`react`, `zustand`, `zod`, `next/*`).
4. Relative imports from the same module (`./validator`, `../types/user`, `../store/session`).

Example (`src/modules/session/server/actions.ts:1-10`):

```ts
"use server";
import { SESSION_EXPIRES_IN } from "@/constants";
import { db } from "@/modules/database";
import { DBUser } from "@/modules/database/types/user";
import { Exception } from "@/services/exception";
import { Logger } from "@/services/logger";
import { safe } from "@/services/safe";
import { validate } from "@/services/validate";
import { Auth } from "../types/auth";
import { ForgotPasswordBody, ResetPasswordBody, SignInBody, SignUpBody } from "./validator";
```

### Path Aliases

- **`@/*` → `src/*`** is the ONLY alias. Use it instead of `../../../`.
- Examples: `@/services/safe`, `@/modules/session/server/queries`, `@/modules/database`, `@/constants`.
- Same-module siblings still use relative paths (`./validator`, `../types/auth`) — the alias is for cross-folder references.

---

## Mandatory Server-Side Pattern

**Every server action and query MUST follow this exact shape.** Reference: `AGENTS.md` and `src/modules/session/server/actions.ts:14-31`.

```ts
"use server";
import { Exception } from "@/services/exception";
import { Logger } from "@/services/logger";
import { safe } from "@/services/safe";
import { validate } from "@/services/validate";
import { authorization } from "@/modules/session/server/queries";
import { CreateTaskBody } from "./validator";

const logger = new Logger("tasks/actions");

export const createTask = safe(async (body: CreateTaskBody) => {
    try {
        // 1. Auth gate (only when the action requires an authenticated user)
        const [authError, auth] = await authorization();
        if (authError) throw authError;
        if (!auth) throw new Exception("UNAUTHORIZED", 401, { message: "auth.unauthorized" });

        // 2. Input validation
        const [error, data] = await validate(CreateTaskBody, body);
        if (error) throw error;

        // 3. Business logic (db reads/writes, etc.)

        return data;
    } catch (error) {
        if (Exception.isException(error)) throw error;
        logger.error("unexpected error in create task", error);
        throw new Exception();
    }
});
```

**Inviolable rules:**

1. File starts with `"use server";` (`src/modules/session/server/actions.ts:1`, `src/modules/session/server/queries.ts:1`).
2. Function is wrapped in `safe(...)` — returns `[error, data]` tuple to the caller. Never bypass `safe`.
3. **Auth gate FIRST** when authentication is required: `authorization()` from `@/modules/session/server/queries`. If it returns `null`, throw `new Exception("UNAUTHORIZED", 401, { message: "auth.unauthorized" })`.
4. Validation happens **after** the auth gate via `validate(Schema, body)`.
5. One `Logger` per file: `new Logger("modulo/archivo")` (e.g. `"session/actions"` at `src/modules/session/server/actions.ts:12`, `"session/query"` at `src/modules/session/server/queries.ts:7`, `"server/services/validate"` at `src/services/validate.ts:6`).
6. Final `catch` re-throws known `Exception`, otherwise logs and wraps in a generic `new Exception()`.

**Exception:** `session/`'s own auth-establishing actions (`signIn`, `signUp`, `forgotPassword`, `resetPassword`) skip the `authorization()` gate because their job IS to create the session. See `src/modules/session/server/actions.ts:14, 33, 76, 91`.

---

## Validation with Zod

Schemas live in `server/validator.ts` per module. Every input passes through `validate()` from `@/services/validate`.

```ts
// src/modules/session/server/validator.ts
import z from "zod";

export const SignInBody = z.object({
    email: z.email("auth.email.required"),
    password: z.string().min(1, "auth.password.required"),
});
export type SignInBody = z.input<typeof SignInBody>;
```

**Rules:**

- Schema and inferred type share the **same exact name**. Type uses `z.input<typeof Schema>` (input shape, not output) because consumers send the pre-parse shape.
- Error messages are **i18n keys** (`"auth.email.required"`, `"auth.password.required"`, `"auth.token.required"`), never user-facing strings. The translation happens in the UI layer.
- `validate(Schema, body)` returns `[Exception | null, data]`; on error, throw immediately so the outer `safe()` catches it.

---

## Error Handling

### Use `Exception`, never raw `Error`

All thrown errors from server code MUST be `Exception` (`src/services/exception.ts:7`). The class extends `Error` and carries:

- `code`: a key of the global `ExceptionCode` enum.
- `status`: HTTP status number.
- `details`: optional `Record<string, unknown>` (commonly `{ message: "i18n.key" }` or `{ params: ... }` for validation issues).

### `ExceptionCode` is a global enum

Defined in `src/types/global.d.ts:5-17` (currently: `INTERNAL_SERVER_ERROR`, `INVALID_REQUEST_BODY`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `BAD_REQUEST`, `USER_NOT_FOUND`, `USER_INACTIVE`, `USER_EXISTS`, `WRONG_CREDENTIALS`).

**To use a new code, add it to `ExceptionCode` in `src/types/global.d.ts` FIRST.** Do not stringify ad-hoc codes.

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

Always end server functions with this exact pattern (`src/modules/session/server/actions.ts:26-30`):

```ts
} catch (error) {
    if (Exception.isException(error)) throw error;
    logger.error("unexpected error in <verb>", error);
    throw new Exception();
}
```

`Exception.isException()` (`src/services/exception.ts:37-41`) recognizes both real `Exception` instances and serialized objects with a known `code`.

### Client-side error handling

Stores re-throw the `Exception` object from the `safe()` tuple so the UI can catch it:

```ts
// src/modules/session/store/session.ts:25-29
signIn: async (body: SignInBody) => {
    const [error, data] = await signIn(body);
    if (error) throw error;
    set({ user: data.user, token: data.token });
},
```

### Special case: Next.js navigation errors

`safe()` detects and re-throws Next.js redirect/notFound errors uncaught (`src/services/safe.ts:14-22, 48`) — never wrap them. Use `redirect()` and `notFound()` from `next/navigation` freely inside server actions.

---

## Logging

- One `Logger` per file (`src/services/logger.ts:7`).
- Naming convention: `new Logger("modulo/archivo")` — e.g. `"session/actions"`, `"session/query"`, `"tasks/actions"`, `"server/services/validate"`.
- Levels:
  - `logger.error(...)` — unexpected catches, only inside the `catch` block of server functions.
  - `logger.warn(...)` — recoverable conditions (e.g. validation failures during dev, see `src/services/validate.ts:23,31`).
  - `logger.info(...)` — business events worth tracing.
  - `logger.log(...)` — generic logs.
  - `logger.timer(label)` — returns a function; call it to log elapsed time.
- The logger formats output with ANSI colors and a `LEVEL - date - [service]` prefix (`src/services/logger.ts:26-89`).

---

## Comments

### Minimalist by default

The codebase deliberately avoids commentary that restates the code. Comment ONLY when the "why" is non-obvious.

Good examples (real comments from the repo):

```ts
// src/services/safe.ts:13-16
/**
 * Detecta si un error es un redirect o notFound de Next.js.
 * Estos errores deben propagarse sin capturar.
 */
```

```ts
// src/services/serialize.ts:1-4
/**
 * Detecta objetos que no son plain objects y deben convertirse a primitivos.
 * Ej: ObjectId, Date, Buffer, Decimal128, etc.
 */
```

### JSDoc

- Written **in Spanish** when used.
- Used to document the intent of a primitive that future code will rely on (services in `src/services/`) or to label common entity fields whose meaning is not derivable from the type alone (`src/modules/database/types/common.ts:1-20` is the canonical example: `/** ID autoincremental autogenerado por la base de datos */`, `/** Fecha de creación */`, etc.).
- Skip JSDoc when the type or name already conveys the meaning.

### Inline structural comments

Server actions use single-line numbered comments to mark the three required steps (auth gate / validation / business logic) — see `src/modules/session/server/actions.ts:80-89` style described in `src/modules/AGENTS.md`. These are the only inline structural comments worth including.

---

## Function Design

- **Server actions/queries**: small, single-purpose, always wrapped in `safe()`. The repo's `signIn` is ~17 lines including the auth/validate scaffolding (`src/modules/session/server/actions.ts:14-31`).
- **Parameters**: a single `body` object for actions (typed by the matching validator), no positional arguments.
- **Return values**: server actions return raw data; `safe()` serializes and tuples it. Stores convert tuples into thrown errors + state mutations (`src/modules/session/store/session.ts:25-49`).
- **No `any` without justification**. Prefer `unknown` + a type guard, mirroring `src/services/exception.ts:17-41` and `src/services/safe.ts:14-22`.

---

## Module Design

### Exports

- **Named exports only.** No default exports for actions, queries, validators, hooks, stores, providers, types. (Default exports are reserved for Next.js entry points like `src/app/page.tsx` and `src/app/layout.tsx`.)
- Each file exports exactly the symbols it owns; barrel files are intentionally absent inside modules.

### Module structure (mandatory — see `src/modules/AGENTS.md`)

```
src/modules/<name>/
├── server/
│   ├── actions.ts        # Mutations (createX, updateX, deleteX)
│   ├── queries.ts        # Reads (getX, getAllX)
│   └── validator.ts      # Zod schemas + inferred types (same name)
├── store/<entity>.ts     # createXStore + XStoreContext + XState/XActions
├── components/
│   ├── <name>-provider.tsx   # Client provider, useRef-instantiated store
│   └── *.tsx                 # UI consuming the store via hooks
├── hooks/use-*.ts        # One hook per logical slice; validates context
└── types/*.ts            # Client types (derived from database/types via Omit/Pick)
```

### Cross-module rules

- **Domain modules NEVER import each other.** `tasks/` may not import from `projects/`. Shared logic goes to `src/services/` or is composed in `src/app/`.
- **Infrastructure modules (`database/`, `session/`) MAY be consumed by anyone.**
- **Infrastructure modules cannot import from domain modules** (would invert the dependency).
- **`src/app/` is the only place that mounts module providers/components.** Composition of multiple modules = nested providers in a layout/page (`src/app/layout.tsx:21-29`).

### Environment access

**`process.env` is forbidden outside `src/constants/enviroments.ts`** (`src/constants/enviroments.ts` is the only file with `process.env` references in the entire `src/` tree). Add new env vars there and export them as named constants.

### Data access

**All reads/writes go through `db` from `@/modules/database`** (`src/modules/database/index.ts:3-5`). Never instantiate connections or read data sources from elsewhere. The current `db` is an in-memory mock; the contract is stable and will be swapped for a real connection without touching consumers.

---

## Pre-commit Checklist (from `AGENTS.md`)

Before shipping code, verify:

- [ ] If you touched a module: you followed `src/modules/AGENTS.md`.
- [ ] Every server action/query is wrapped in `safe()`, validates input with `validate()`, uses `Logger` and `Exception`.
- [ ] Actions requiring authentication call `authorization()` before anything else.
- [ ] Every `Exception` code you used exists in `ExceptionCode` (`src/types/global.d.ts`).
- [ ] Zod error messages are i18n keys, never user-facing strings.
- [ ] Zero access to `process.env` outside `src/constants/enviroments.ts`.
- [ ] Zero data access outside `@/modules/database`.
- [ ] No cross-imports between domain modules.
- [ ] If unsure about a Next.js 16 API, you verified against `node_modules/next/dist/docs/`.

---

*Convention analysis: 2026-05-10*
