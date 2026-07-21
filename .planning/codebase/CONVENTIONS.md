# Coding Conventions

**Analysis Date:** 2026-07-21

> This template's entire value proposition is strict, replicable conventions. The canonical, exhaustive source of truth is `AGENTS.md`, `src/modules/AGENTS.md`, and the theming/UI/forms subsections in `AGENTS.md`. This document is the actionable summary — always defer to those files when in doubt.

## Naming Patterns

**Files (kebab-case):**
- All source files are kebab-case: `use-auth.ts`, `session-provider.tsx`, `all-tasks.ts`, `field-error.tsx`, `empty-state.tsx`.
- Service primitives are single lowercase words (no separator): `exception.ts`, `logger.ts`, `safe.ts`, `serialize.ts`, `validate.ts`, `correlation.ts` (`src/services/`).
- Hooks: `use-*.ts` (`src/modules/session/hooks/use-auth.ts`, `use-user.ts`).
- Providers: `*-provider.tsx` (`src/modules/session/components/session-provider.tsx`).
- Fixed per-module server filenames: `server/actions.ts`, `server/queries.ts`, `server/validator.ts`.
- Store filename equals the entity: `store/session.ts`, `store/all-tasks.ts`.
- UI primitive folder-per-component: `{name}/{name}.tsx`, `{name}/variants.ts` (NEVER `{name}.variants.ts`), `{name}/types.ts`, `{name}/index.ts`. Sub-components: `{name}-{part}.tsx` (`card-header.tsx`, `dropdown-item.tsx`).

**Functions (camelCase):**
- `signIn`, `signUp`, `authorization`, `getSession`, `createSessionStore`, `useAuth`, `useUser`.
- Server actions/queries are `export const xxx = safe(async (...) => {...})` — never bare `async function`. See `src/modules/session/server/actions.ts:15`.
- Hooks are exactly `useX`.

**Variables:**
- camelCase for locals/params: `userExists`, `authError`, `emailField`, `correlationId`.
- SCREAMING_SNAKE_CASE for module-level constants: `NODE_ENV`, `APP_NAME`, `SESSION_EXPIRES_IN`, `CORRELATION_HEADER`, `SENSITIVE_PREFIXES`, `DEFAULT_VARIANT`.
- One lowercase `logger` per file: `const logger = new Logger("session/actions");`.

**Types (PascalCase):**
- Classes/interfaces/types: `Exception`, `Logger`, `User`, `Auth`, `LogEntry`, `ExceptionPrimitive`, `ButtonProps`, `SafeResult`.
- DB-shape types are `DB`-prefixed and live in the database module: `DBUser`. Client types derive via `Omit`/`Pick`: `export type User = Omit<DBUser, "password">;` (`src/modules/session/types/user.ts:3`).
- Common intersections compose entity types: `CommonID`, `CommonMetadata`, `CommonEnable`.
- **Zod schema and its inferred type share the SAME exact name** — schema first, type second using `z.input`:
  ```ts
  export const SignInBody = z.object({ email: emailField, password: z.string().min(1, "auth.password.required") });
  export type SignInBody = z.input<typeof SignInBody>;
  ```
  (`src/modules/session/server/validator.ts:16-19`)
- UI axis-aliases (`{Name}Color`/`{Name}Variant`/`{Name}Size`) live in `types.ts`, derived from `@/types/ui` (`src/components/button/types.ts`). Props that extend the native element live in the component `.tsx`.

## Code Style

**Formatting (`.prettierrc`):**
| Setting | Value |
|---|---|
| `useTabs` | `true` |
| `tabWidth` | `4` |
| `printWidth` | `180` |
| `semi` | `true` |
| `bracketSpacing` | `true` |
| `jsxSingleQuote` | `false` (double quotes in JSX) |

Format-on-save via Prettier is configured in `.vscode/settings.json`.

**Linting (`eslint.config.mjs`):**
- Flat config extending `eslint-config-next/core-web-vitals` and `eslint-config-next/typescript`.
- `eslint-plugin-boundaries` enforces module architecture machine-side (see below).
- `@typescript-eslint/no-unused-vars` set to `warn` with `^_` ignore pattern for args/vars/caught-errors.
- Global ignores: `.next/**`, `out/**`, `build/**`, `next-env.d.ts`, `scripts/**`.
- Run with `bun lint` (`package.json`).

**TypeScript (`tsconfig.json`):**
- `strict: true` is mandatory. No `any` without justification — prefer `unknown` + type guards. Canonical examples: `Exception.from(error: unknown)` (`src/services/exception.ts:118`), `isKnownExceptionCode(code: unknown)` (`src/services/exception.ts:63`).
- Path alias `@/*` → `./src/*` is the ONLY alias and MUST be used instead of long relative paths.
- React 19: use `ref` as a prop, NEVER `forwardRef`. React Compiler handles memoization — do NOT add manual `useMemo`/`useCallback`.

## Module Boundary Enforcement (lint-enforced)

`eslint-plugin-boundaries` codifies `src/modules/AGENTS.md` rules as lint errors:
- `app` (and `src/proxy.ts`) → may import anything (composer).
- `domain` → `infra` / `services` / `constants` / `types` only. NEVER sibling domain modules.
- `infra` → `infra` / `services` / `constants` / `types` only. NEVER domain (would invert dependency).
- `services` → `services` / `constants` / `types` only. NEVER `modules/*`.
- Infra modules (declared in `eslint.config.mjs` `boundaries/elements`, first-match-wins): `database`, `session`, `intl`, `theme`, `toast`, `email`, `upload`, `forms`. New infra modules MUST be added to this list BEFORE the `domain` catch-all.

## Import Organization

**Order (organize-imports + `source.fixAll` run on save via `.vscode/settings.json`):**
1. External packages (`react`, `zustand`, `zod`, `next/*`).
2. `@/*` alias imports (`@/constants`, `@/services/*`, `@/modules/*`, `@/helpers/*`, `@/types/*`).
3. Relative same-module siblings (`./validator`, `../types/auth`, `./exception`).

Example (`src/modules/session/server/actions.ts:1-11`): `@/constants` → `@/modules/database` → `@/services/*` → `../types/auth` → `./validator`.

**Path aliases:**
- `@/*` → `src/*` is the ONLY alias. Use it for cross-folder references.
- Same-module siblings still use relative paths (`./validator`, `../types/auth`).
- UI primitives are imported by sub-path (`@/components/button`), NEVER a monolithic barrel `@/components` (tree-shaking). Consumers import types from the barrel, never the deep path.

## Error Handling

**Use `Exception`, never raw `Error`:**
- `new Exception(code, status, { message: "i18n.key" })`. Constructor defaults to `("INTERNAL_SERVER_ERROR", 500)`. See `src/services/exception.ts:96`.
- `code` MUST be a member of the `ExceptionCode` enum in `src/services/exception.ts` — add the code there BEFORE using it. Import explicitly: `import { ExceptionCode, Exception } from "@/services/exception";` (constructor also accepts string literals via `keyof typeof ExceptionCode`).
- HTTP status conventions: `400` invalid input · `401` unauthorized · `403` forbidden · `404` not found · `409` conflict · `424` visible business failure · `500` internal.

**Mandatory server action/query skeleton** (`src/modules/session/server/actions.ts:15-31` is the live example):
```ts
export const signIn = safe(async (body: SignInBody): Promise<Auth> => {
    try {
        // 1. authorization() auth gate FIRST when the action requires a user (session's own auth actions are exempt)
        // 2. const [error, data] = await validate(SignInBody, body); if (error) throw error;
        // 3. business logic (data access via db)
        return data;
    } catch (error) {
        if (Exception.isException(error)) throw error;
        logger.error("unexpected error in sign in", error);
        throw new Exception();
    }
});
```

**The `safe()` boundary** (`src/services/safe.ts`):
- Every server action/query is wrapped in `safe()` → returns tuple `[ExceptionPrimitive | null, Serialized<T>]`.
- `unstable_rethrow(error)` propagates Next navigation signals (`redirect`/`notFound`/`forbidden`/`unauthorized`) BEFORE any other catch logic.
- Error masking: `status >= 500`, codes with `SENSITIVE_PREFIXES` (`DB_`, `INFRA_`, `STRIPE_`, `S3_`, `EMAIL_DRIVER_`, `UPLOAD_DRIVER_`), or `SENSITIVE_CODES` are masked to the client as `INTERNAL_SERVER_ERROR/500`; the `Logger` keeps the original.
- Reporting fires BEFORE masking (`Exception.dispatchReport`) so handlers see the real code. `shouldReport` = sensitive OR code ends with `_FAILED`.

**Validation** (`src/services/validate.ts`):
- `const [error, data] = await validate(Schema, body); if (error) throw error;`
- Returns `[Exception("INVALID_REQUEST_BODY", 400, { fields }), null]` on failure. `fields` is `Record<dotPath, i18nKey>` (first-issue-wins per path).
- All Zod messages are i18n KEYS (`"auth.email.required"`), NEVER user-facing strings. Never translate server-side — the client resolves keys via `useTranslations()` / `<FieldError>`.

**Client-side:** store actions re-throw the tuple error (`if (error) throw error`) so the UI can render error states. `<Form>` bridges server field-errors back to controls and exposes business errors via `formError`/`onError`.

## Logging

**Framework:** `Logger` class (`src/services/logger.ts`). One instance per file: `const logger = new Logger("modulo/archivo");` (e.g. `"session/actions"`, `"services/safe"`, `"server/services/validate"`).

**Levels:**
- `logger.error` — unexpected errors in catch blocks.
- `logger.warn` — recoverable conditions (e.g. dev-mode validation failures).
- `logger.info` — business events.
- `logger.log` — general.
- `logger.timer(label)` — returns a stop function for timing.

`console.*` is forbidden inside `src/modules/` — always use `new Logger(...)`. The one exception is anti-recursion warnings inside `onLog`/`onReport` handlers, which use raw `console.warn` to avoid re-entering `Logger`.

## Comments

**Minimalist by default.** Comment the "why", not the "what". Many comments reference decision IDs (`D-NN`, `CR-01`, `FOUND-02`) tying code to planning docs — preserve this style when editing (`src/modules/session/server/validator.ts:1-9`, `src/services/safe.ts`).

**JSDoc:** written in Spanish, used only to document intent of a primitive future code relies on (`src/services/*`) or entity fields whose meaning isn't derivable (`src/modules/database/types/common.ts`). Skip JSDoc when the type/name already conveys meaning.

## Function Design

- Server actions/queries: small, single-purpose, always `safe()`-wrapped. A single `body` object parameter typed by its matching validator — no positional args.
- Return raw data; `safe()` serializes and tuples it. Stores convert tuples into thrown errors + state mutations.
- Prefer `unknown` + type guard over `any`.

## Module Design

**Exports:**
- **Named exports only.** No default exports for actions, queries, validators, hooks, stores, providers, types. Default exports are reserved for Next.js entry points (`src/app/page.tsx`, `src/app/layout.tsx`).
- Barrel files are intentionally absent INSIDE modules. Infra modules (`intl`, `theme`, `email`, `upload`, `forms`, `toast`) DO expose a public `index.ts` barrel. UI primitives expose a per-component `index.ts` re-exporting component + types + variants (`src/components/button/index.ts`); there is NO monolithic `@/components` barrel.
- Compound components use flat named exports (`CardHeader`, not `<Card.Header>`).

**Module structure (mandatory — `src/modules/AGENTS.md`):**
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

---

*Convention analysis: 2026-07-21*
