# Phase 1: Foundations & Hardening - Pattern Map

**Mapped:** 2026-05-10
**Files analyzed:** 11 (8 modified, 3 created)
**Analogs found:** 8 / 11 (3 created files have no in-repo analog and use canonical references)

> All file paths are absolute or relative to the repo root. Line numbers reflect the **pre-Phase-1** snapshot read on 2026-05-10. Excerpts are verbatim from the codebase except where explicitly marked as "canonical reference" (Next.js docs / library docs).

---

## File Classification

| File | Modified/Created | Role | Data Flow | Closest Analog | Match Quality |
|------|------------------|------|-----------|----------------|---------------|
| `src/services/exception.ts` | Modified | service (primitive) — error type + helpers | request-response (sync narrowing) | itself (extend in place) | exact (self) |
| `src/services/safe.ts` | Modified | service (primitive) — wrapper for server actions | request-response (async wrapper, error narrowing) | itself + `src/services/exception.ts:17-41` (typed predicates) | exact (self) |
| `src/types/global.d.ts` | Modified (delete enums) | types (ambient declarations) | n/a (compile-time only) | n/a — file becomes near-empty | n/a |
| `src/constants/enviroments.ts` → `src/constants/environments.ts` | Modified (rename + add exports) | config (env var single-source reader) | request-response (compile-time constants) | itself (extend in place) | exact (self) |
| `src/constants/index.ts` | Modified (update import path) | config (derived constants) | n/a | itself | exact (self) |
| `src/services/validate.ts` | Modified (update import path) | service | n/a | itself | exact (self) |
| `src/modules/database/index.ts` | Modified (add `enum DBCollection` co-located) | infra-module barrel — `db` registry + collection enum | request-response (compile-time + runtime enum) | itself + `src/services/exception.ts` (enum-next-to-class shape) | exact (self) + role-match for enum placement |
| `eslint.config.mjs` | Modified (add `eslint-plugin-boundaries`) | config (lint rules) | event-driven (lint-time) | itself + canonical reference (no codebase analog for boundaries plugin) | partial — extend existing flat config |
| `package.json` | Modified (add devDep) | config (manifest) | n/a | itself | exact (self) |
| `src/proxy.ts` | **Created** | infra entry point — Next 16 proxy file | request-response (per-request middleware) | **none** in repo. Canonical: Next 16 docs `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md` | no analog (uses Next 16 canonical) |
| `scripts/check-foundations.ts` (location TBD per D-23) | **Created** | utility — runtime smoke check script | batch (one-shot run) | **none** in repo. Closest internal: any server file using `Logger` (`src/modules/session/server/queries.ts`) | no analog (synthesize from Logger pattern) |

**Documentation files** (`AGENTS.md`, `CLAUDE.md`) are out of source-pattern scope — they are convention prose, not code. Phase 1 updates them per D-03 to retire "ambient enums sin import".

---

## Pattern Assignments

### `src/services/exception.ts` (service, request-response)

**Analog:** itself — Phase 1 extends the file in place. The existing class shape and the `keyof typeof ExceptionCode` constructor signature are **preserved verbatim**. Only the source of `ExceptionCode` changes (ambient `declare enum` → real `enum` co-located).

**Imports pattern** (current — lines 1-5, no imports today):

```ts
// File currently has zero imports because ExceptionCode is ambient.
// Phase 1 will keep it import-free: the new `enum ExceptionCode` lives in this same file.
export type ExceptionPrimitive = {
    code: ExceptionCode | keyof typeof ExceptionCode;
    status: number;
    details?: Record<string, unknown>;
};
```

**Class header pattern to keep verbatim** (lines 7-15):

```ts
export class Exception extends Error {
    constructor(
        public code: ExceptionCode | keyof typeof ExceptionCode = "INTERNAL_SERVER_ERROR",
        public status: number = 500,
        public details?: Record<string, unknown>,
    ) {
        super(code);
        this.name = code;
    }
```

**Runtime enum lookup pattern that the fix preserves** (lines 24-32 — `Exception.from`):

```ts
if (typeof error === "object" && error !== null) {
    let code = ExceptionCode.INTERNAL_SERVER_ERROR;
    if ("code" in error && ExceptionCode[error.code as keyof typeof ExceptionCode]) {
        code = ExceptionCode[error.code as keyof typeof ExceptionCode];
    }
    const status = "status" in error ? error.status : 500;
    const details = "details" in error ? error.details : undefined;
    return new Exception(code, status as number, details as Record<string, unknown>);
}
```

This bracket lookup is the **exact** pattern that breaks today (because `ExceptionCode` is ambient and emits no runtime object). After Phase 1 it works identically — the call sites (`exception.ts:25,27,34,39`) remain untouched. **No change needed to these lines.**

**isException predicate to keep verbatim** (lines 37-41):

```ts
static isException = (error: unknown): error is Exception => {
    if (error instanceof Exception) return true;
    if (typeof error === "object" && error !== null && "code" in error && ExceptionCode[error.code as keyof typeof ExceptionCode]) return true;
    return false;
};
```

**Enum-next-to-class addition pattern** (Phase 1 inserts above or below the class — planner decides):

```ts
// Co-located enum. Same file as the class that consumes it.
// Reason: keep the runtime symbol next to the only consumer; remove the ambient declaration in src/types/global.d.ts.
export enum ExceptionCode {
    INTERNAL_SERVER_ERROR = "INTERNAL_SERVER_ERROR",
    INVALID_REQUEST_BODY = "INVALID_REQUEST_BODY",
    UNAUTHORIZED = "UNAUTHORIZED",
    FORBIDDEN = "FORBIDDEN",
    NOT_FOUND = "NOT_FOUND",
    BAD_REQUEST = "BAD_REQUEST",
    USER_NOT_FOUND = "USER_NOT_FOUND",
    USER_INACTIVE = "USER_INACTIVE",
    USER_EXISTS = "USER_EXISTS",
    WRONG_CREDENTIALS = "WRONG_CREDENTIALS",
    // FOUND-02 additions:
    INVALID_CREDENTIALS = "INVALID_CREDENTIALS",
    EMAIL_NOT_VERIFIED = "EMAIL_NOT_VERIFIED",
    USER_ALREADY_EXISTS = "USER_ALREADY_EXISTS",
    INVALID_RESET_TOKEN = "INVALID_RESET_TOKEN",
    EXPIRED_RESET_TOKEN = "EXPIRED_RESET_TOKEN",
    WEAK_PASSWORD = "WEAK_PASSWORD",
    TOKEN_INVALID = "TOKEN_INVALID",
    RATE_LIMITED = "RATE_LIMITED",
    EMAIL_TAKEN = "EMAIL_TAKEN",
}
```

> **Note for planner:** D-03 mandates that consumers import `ExceptionCode` from `@/services/exception` going forward. Today **no consumer imports it explicitly** because it is ambient. After Phase 1, the only string-literal call sites that exist (e.g. `new Exception("UNAUTHORIZED", 401, ...)` at `src/modules/session/server/actions.ts:21,22,41`) keep working without an import because `keyof typeof ExceptionCode` accepts string literals. The planner can decide whether to also add explicit `import { ExceptionCode } from "@/services/exception"` to call sites for stylistic consistency — the existing code does NOT do this, and there is no in-repo example to copy.

---

### `src/services/safe.ts` (service, request-response wrapper)

**Analog:** itself + the typed-predicate idiom from `src/services/exception.ts:17-41`. The fix has two layers: (1) replace the `(error as any).digest` cast with a typed predicate; (2) replace `any` in the generic signature with `unknown`-based generics.

**Imports pattern to extend** (current — lines 1-2):

```ts
import { Exception, ExceptionPrimitive } from "./exception";
import { serialize, Serialized } from "./serialize";
```

**Phase 1 adds the Next.js navigation rethrow.** Two viable shapes — both grounded in Next 16 source code. Planner picks one during research validation (per D-11):

**Option A — Use `unstable_rethrow` from `next/navigation`** (canonical reference: `node_modules/next/dist/client/components/navigation.d.ts:128` exports `unstable_rethrow`; runtime impl `node_modules/next/dist/client/components/unstable-rethrow.server.js:17-24`):

```ts
import { unstable_rethrow } from "next/navigation";
// ...
} catch (error) {
    // unstable_rethrow throws ONLY if `error` is a Next.js navigation/dynamic signal
    // (redirect, notFound, forbidden, unauthorized, dynamic-render bailouts). Otherwise it returns void.
    // Public re-export from `next/navigation` — NOT a deep `next/dist/...` path.
    unstable_rethrow(error);

    if (isNextNavigationError(error)) throw error; // (deleted — replaced by line above)
    const exception = Exception.from(error);
    return [exception.toJSON(), null as unknown as Serialized<Awaited<ReturnType<T>>>];
}
```

**Option B — Vendored typed predicate** (no `as any`, no internal Next path). This mirrors the `Exception.isException` idiom (`src/services/exception.ts:37-41`):

```ts
/**
 * Detecta si un error es un redirect, notFound, forbidden o unauthorized de Next.js.
 * Estos errores deben propagarse sin capturar.
 *
 * Next 16 emite dos familias de digest:
 *   - "NEXT_REDIRECT;..." (redirect, permanentRedirect)
 *   - "NEXT_HTTP_ERROR_FALLBACK;..." (notFound, forbidden, unauthorized) — reemplaza a "NEXT_NOT_FOUND" de Next 14/15.
 *
 * Si Next refactorea estos prefijos en una minor version, este check se actualiza acá.
 */
function isNextNavigationError(error: unknown): error is Error & { digest: string } {
    if (!(error instanceof Error)) return false;
    if (!("digest" in error)) return false;
    const digest = (error as { digest: unknown }).digest;
    if (typeof digest !== "string") return false;
    return digest.startsWith("NEXT_REDIRECT") || digest.startsWith("NEXT_HTTP_ERROR_FALLBACK");
}
```

> **Critical correction surfaced during pattern mapping:** the current `safe.ts:18` checks `digest.startsWith("NEXT_NOT_FOUND")` but Next 16 emits `NEXT_HTTP_ERROR_FALLBACK` for `notFound()` (see `node_modules/next/dist/client/components/http-access-fallback/http-access-fallback.d.ts:6` — `HTTP_ERROR_FALLBACK_ERROR_CODE = "NEXT_HTTP_ERROR_FALLBACK"`). The Phase 1 fix MUST update this prefix in addition to removing the `as any` cast. The planner should call this out explicitly in the action.

**Generic-signature cleanup** (lines 4-6 — replace `any` with `unknown`):

```ts
// BEFORE (current — concerns documented in CONCERNS.md "safe.ts any types"):
type SafeFn<T extends (...args: any) => any> = (...args: Parameters<T>) => ReturnType<T>;
type Awaited<T> = T extends Promise<infer U> ? U : T;

// AFTER (suggested — planner validates against existing call sites in src/modules/session/server/actions.ts and queries.ts):
type SafeFn<T extends (...args: unknown[]) => unknown> = (...args: Parameters<T>) => ReturnType<T>;
type Awaited<T> = T extends Promise<infer U> ? U : T; // unchanged — TS lib already provides Awaited; keep local alias to avoid name collision
```

> **Note:** TypeScript's lib already exports a built-in `Awaited<T>`. Today the file shadows it with a local alias. The planner can decide between (a) deleting the local alias and using the lib type, or (b) renaming to avoid confusion. Both options are clean; the existing code prefers explicit local types.

**Double-cast cleanup** (line 45 — current, in the success branch):

```ts
return [null, serialize(result as object) as Serialized<Awaited<ReturnType<T>>>];
```

This double cast exists because `serialize` is typed for `T extends object` but `result` is the raw `unknown`-derived return. The cleanup approach (per D-21) is to tighten `serialize`'s public type to accept arbitrary values, or to narrow `result` first. Planner picks; preferred direction is keeping `serialize` untouched in Phase 1 (per D-deferred "Tightening adicional de `serialize.ts` types") and replacing only the cast scaffolding here.

**Wrapper outer shape to keep verbatim** (lines 40-54):

```ts
export function safe<T extends SafeFn<T>>(fn: T) {
    return async (...args: Parameters<T>): Promise<SafeResult<Awaited<ReturnType<T>>>> => {
        try {
            const result = await fn(...args);
            return [null, serialize(result as object) as Serialized<Awaited<ReturnType<T>>>];
        } catch (error) {
            // Re-throw Next.js navigation errors (redirect, notFound)
            if (isNextNavigationError(error)) throw error;
            const exception = Exception.from(error);
            return [exception.toJSON(), null as unknown as Serialized<Awaited<ReturnType<T>>>];
        }
    };
}
```

The public signature (`safe<T>(fn: T): (...args) => Promise<SafeResult<...>>`) MUST NOT change. All call sites in `src/modules/session/server/actions.ts` and `queries.ts` are sensitive to this shape (see "Reusable Assets" in CONTEXT.md).

---

### `src/types/global.d.ts` (types — DELETE both `declare enum`)

**Analog:** itself — file shrinks. After Phase 1 the file is either empty (delete it) or holds only future ambient types.

**Current content (lines 1-17 — to be removed in full)**:

```ts
declare enum DBCollection {
    USERS = "users",
}

declare enum ExceptionCode {
    INTERNAL_SERVER_ERROR = "INTERNAL_SERVER_ERROR",
    INVALID_REQUEST_BODY = "INVALID_REQUEST_BODY",
    UNAUTHORIZED = "UNAUTHORIZED",
    FORBIDDEN = "FORBIDDEN",
    NOT_FOUND = "NOT_FOUND",
    BAD_REQUEST = "BAD_REQUEST",
    USER_NOT_FOUND = "USER_NOT_FOUND",
    USER_INACTIVE = "USER_INACTIVE",
    USER_EXISTS = "USER_EXISTS",
    WRONG_CREDENTIALS = "WRONG_CREDENTIALS",
}
```

**Planner decision required:** keep the file as an empty placeholder (with a one-line JSDoc explaining the file is reserved for future ambient declarations) OR delete it entirely and remove `next-env.d.ts`-style references. Recommend keeping the file empty-but-present to avoid breaking `tsconfig.json:include` patterns. No in-repo example exists either way — both are project-wide decisions.

---

### `src/constants/enviroments.ts` → `src/constants/environments.ts` (config, env-var single source)

**Analog:** itself — extend in place after rename.

**Current content to keep verbatim** (lines 1-2):

```ts
export const NODE_ENV = process.env.NODE_ENV;
export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "_template";
```

**Established pattern: every export is `export const NAME = process.env.X` with optional `||` fallback.** No `dotenv` library, no `zod`-style env validation today. The planner decides per D-14 whether to (a) keep the same shape and let `undefined` propagate, or (b) introduce a `throw` when a required prod var is missing — there is no in-repo example for the throwing variant, so the planner must invent the convention.

**Phase 1 additions (FOUND-02 / D-14)**:

```ts
// FOUND-03 / D-14 — declared in Phase 1, consumed in subsequent phases.
// Pattern: same shape as NODE_ENV/APP_NAME. No validation today; downstream phases may tighten.
export const MONGODB_URI = process.env.MONGODB_URI;          // Phase 2 consumer
export const SESSION_SECRET = process.env.SESSION_SECRET;    // Phase 8 consumer
export const EMAIL_DRIVER = process.env.EMAIL_DRIVER;        // Phase 5 consumer (adapter factory)
export const UPLOAD_DRIVER = process.env.UPLOAD_DRIVER;      // Phase 5 consumer (adapter factory)
export const THEME_STORAGE = process.env.THEME_STORAGE;      // Phase 4 consumer (cookie name override)
```

> **Note on JSDoc:** the existing file has zero JSDoc. Per CONTEXT.md "Established Patterns", JSDoc is reserved for cases where intent is non-obvious. The planner should NOT bulk-add JSDoc here unless a specific export requires it (e.g., describing the throw-or-default contract once decided).

**All importers MUST be updated to the new path.** Two consumers exist today (verified by `grep`):

- `src/constants/index.ts:1` — `import { APP_NAME } from "./enviroments";` → `from "./environments";`
- `src/services/validate.ts:1` — `import { NODE_ENV } from "@/constants/enviroments";` → `from "@/constants/environments";`

---

### `src/constants/index.ts` (config — derived constants)

**Analog:** itself.

**Current content** (lines 1-4):

```ts
import { APP_NAME } from "./enviroments";

export const SESSION_STORAGE = `${APP_NAME}:auth:token`;
export const SESSION_EXPIRES_IN = 1000 * 60 * 60 * 24 * 7;
```

**Phase 1 change:** rename the import path only (`./enviroments` → `./environments`). Body is preserved.

> **Established pattern:** `SCREAMING_SNAKE_CASE` for module-level constants (per CONVENTIONS.md). Template-string composition for dependent constants. Numbers expressed as multiplication chains (no helpers, no `ms` library). The planner should follow this pattern for any future derived constants added in Phase 1.

---

### `src/services/validate.ts` (service)

**Analog:** itself.

**Current content** (lines 1-6 — only the import line changes):

```ts
import { NODE_ENV } from "@/constants/enviroments";   // Phase 1: → "@/constants/environments"
import { Logger } from "@/services/logger";
import { z } from "zod";
import { Exception } from "./exception";

const logger = new Logger("server/services/validate");
```

**Phase 1 change:** import path only. The rest of the file is untouched (no `validate()` body changes in Phase 1; the `B = any` concern in CONCERNS.md is deferred per "Out of scope" notes).

---

### `src/modules/database/index.ts` (infra-module barrel — `db` registry + DBCollection enum)

**Analog (for the barrel shape):** itself (current content). **Analog (for enum-next-to-consumer):** `src/services/exception.ts` — the same pattern of "the runtime enum lives in the same file as its primary consumer, exported as a real `enum`".

**Current content** (lines 1-5 — to keep + extend):

```ts
import { UserModel } from "./models/user"

export const db = {
    Users: UserModel
}
```

**Phase 1 change (per D-06 / D-07):** add a real `enum DBCollection` co-located in this file. The planner can choose between two file layouts; both are valid:

**Layout option A — single file (`src/modules/database/index.ts`):**

```ts
import { UserModel } from "./models/user";

// Co-located enum. Same file as the `db` registry that downstream Phase 2 (Mongoose)
// will consume. Mirror of the ExceptionCode-next-to-Exception pattern in src/services/exception.ts.
export enum DBCollection {
    USERS = "users",
}

export const db = {
    Users: UserModel,
};
```

**Layout option B — split file (`src/modules/database/collection.ts` + barrel re-export):**

```ts
// src/modules/database/collection.ts
export enum DBCollection {
    USERS = "users",
}

// src/modules/database/index.ts
import { UserModel } from "./models/user";
export { DBCollection } from "./collection";

export const db = {
    Users: UserModel,
};
```

> **Established pattern:** `src/modules/AGENTS.md` (per CONTEXT.md canonical refs) defines the per-module structure. The database module today does NOT follow the full structure (no `server/`, `store/`, `components/`, `hooks/` — just `models/`, `types/`, `index.ts`) because it is a pre-real-implementation mock. Phase 2 will reorganize. **Phase 1 should NOT pre-emptively reorganize the module** (out of scope per CONTEXT.md "Out of scope"); pick layout A as the lowest-disturbance option.

**No new consumer imports `DBCollection` today** (verified by `grep` — zero hits in `src/`). Phase 1 only ensures the runtime export exists; downstream phases (Phase 2 onwards) will start importing it from `@/modules/database`.

**Mock seed pattern that must remain untouched** (`src/modules/database/models/user.ts:1-5`):

```ts
import { DBUser } from "../types/user";

export const UserModel: DBUser[] = [
    { id: 1, uid: "1", createdAt: new Date(), updatedAt: new Date(), deletedAt: null, isEnabled: true, name: "Joe Doe", email: "joe.doe@example.com", password: "12345", avatar: null },
    { id: 2, uid: "2", createdAt: new Date(), updatedAt: new Date(), deletedAt: null, isEnabled: true, name: "Jane Doe", email: "jane.doe@example.com", password: "12345", avatar: null },
]
```

---

### `eslint.config.mjs` (config — lint rules)

**Analog:** itself (extend the existing flat-config). No in-repo precedent for `eslint-plugin-boundaries`. Below is the **canonical structure** synthesized from D-18/D-19, the plugin's official docs, and the architecture-research recommendation (`.planning/research/ARCHITECTURE.md:632-642`).

**Current content to extend** (lines 1-19 — verbatim):

```js
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
```

**Phase 1 addition — boundaries plugin (canonical reference: [eslint-plugin-boundaries](https://github.com/javierbrea/eslint-plugin-boundaries))**:

```js
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import boundaries from "eslint-plugin-boundaries";

const eslintConfig = defineConfig([
    ...nextVitals,
    ...nextTs,
    {
        // Wolfden module-boundary enforcement. Mirrors AGENTS.md "Cross-module rules".
        plugins: { boundaries },
        settings: {
            "boundaries/elements": [
                // Infra modules: importable from anywhere. Cannot import domain.
                { type: "infra", pattern: "src/modules/database/**" },
                { type: "infra", pattern: "src/modules/session/**" },
                { type: "infra", pattern: "src/modules/intl/**" },
                { type: "infra", pattern: "src/modules/theme/**" },
                { type: "infra", pattern: "src/modules/toast/**" },
                { type: "infra", pattern: "src/modules/email/**" },
                { type: "infra", pattern: "src/modules/upload/**" },
                // Domain modules: everything else under src/modules/. Cannot import siblings.
                { type: "domain", pattern: "src/modules/*/**" },
                // Transversal layers.
                { type: "services", pattern: "src/services/**" },
                { type: "constants", pattern: "src/constants/**" },
                { type: "types", pattern: "src/types/**" },
                // App composer.
                { type: "app", pattern: "src/app/**" },
            ],
        },
        rules: {
            "boundaries/element-types": [
                "error",
                {
                    default: "disallow",
                    rules: [
                        // app composes everything
                        { from: "app", allow: ["app", "infra", "domain", "services", "constants", "types"] },
                        // domain → infra/services/constants/types (NOT domain siblings)
                        { from: "domain", allow: ["infra", "services", "constants", "types"] },
                        // infra → infra/services/constants/types (NOT domain — would invert the dependency)
                        { from: "infra", allow: ["infra", "services", "constants", "types"] },
                        // services are transversal — cannot reach into modules
                        { from: "services", allow: ["services", "constants", "types"] },
                        // constants/types are leaves
                        { from: "constants", allow: ["constants", "types"] },
                        { from: "types", allow: ["types"] },
                    ],
                },
            ],
        },
    },
    globalIgnores([
        ".next/**",
        "out/**",
        "build/**",
        "next-env.d.ts",
    ]),
]);

export default eslintConfig;
```

> **Critical note for planner:** the `domain` glob `src/modules/*/**` will **also match the infra patterns** because globs are evaluated in order and the plugin uses **first match wins** (per plugin docs). Place infra entries BEFORE the domain catch-all. The example above does this correctly.
>
> **Verification step:** after install, run `bun lint` and confirm zero violations (the codebase today has only `session → database` which is `infra → infra`, allowed). If violations appear, fix call sites before merging.

---

### `package.json` (config — manifest)

**Analog:** itself.

**Current devDependencies block (lines 18-28):**

```json
"devDependencies": {
    "@tailwindcss/postcss": "^4",
    "@types/node": "^20",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "babel-plugin-react-compiler": "1.0.0",
    "eslint": "^9",
    "eslint-config-next": "16.2.6",
    "tailwindcss": "^4",
    "typescript": "^5"
},
```

**Phase 1 addition:** insert `"eslint-plugin-boundaries": "^5"` (or whichever version `bun add -D eslint-plugin-boundaries` resolves to — planner verifies against the lockfile after `bun add`). Keep alphabetical ordering of the devDependencies block.

> **Established pattern:** dependencies use caret ranges (`^4`, `^9`, `^20`) **except** for two exact pins: `next: "16.2.6"`, `react: "19.2.4"`, `react-dom: "19.2.4"`, `eslint-config-next: "16.2.6"`, `babel-plugin-react-compiler: "1.0.0"`. The new plugin should use a caret range (it is not version-coupled to Next.js).

---

### `src/proxy.ts` (infra entry point — Next 16 file convention)

**Analog:** **none in repo.** Canonical reference: `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md` (Next 16.2.6 docs shipped with the install).

**CRITICAL CORRECTION to D-13.** The CONTEXT.md decision (D-13) states:
> `src/proxy.ts` se crea en Phase 1 con contenido **mínimo**: `export const runtime = "nodejs";` + JSDoc en español

This is **invalid per Next 16 docs**. The exact wording in `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md:217-219`:

> ## Runtime
>
> Proxy defaults to using the Node.js runtime. The [`runtime`](/docs/app/api-reference/file-conventions/route-segment-config/runtime) config option **is not available in Proxy files. Setting the `runtime` config option in Proxy will throw an error.**

The minimal placeholder must NOT export `runtime`. Two valid minimal shapes:

**Shape A — named `proxy` function (no-op pass-through, no matcher):**

```ts
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

/**
 * Proxy de Next 16 (rename de `middleware.ts`).
 * Hoy es un pass-through; las fases siguientes agregan lógica:
 *   - Phase 3 (i18n): negociación de locale via cookie + Accept-Language.
 *   - Phase 5 (observability): wrapper de correlation-id (AsyncLocalStorage).
 *
 * Runtime: Node.js por default en Next 16. NO exportar `runtime` (lanza error).
 * Sin `matcher` por ahora — corre para todas las requests.
 *
 * Doc: node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md
 */
export function proxy(_request: NextRequest) {
    return NextResponse.next();
}
```

**Shape B — default-exported function (per Next 16 docs § "Exports"):**

```ts
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

/**
 * Proxy de Next 16 (rename de `middleware.ts`).
 * Hoy es un pass-through; las fases siguientes agregan lógica:
 *   - Phase 3 (i18n): negociación de locale via cookie + Accept-Language.
 *   - Phase 5 (observability): wrapper de correlation-id (AsyncLocalStorage).
 *
 * Runtime: Node.js por default en Next 16. NO exportar `runtime` (lanza error).
 *
 * Doc: node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md
 */
export default function proxy(_request: NextRequest) {
    return NextResponse.next();
}
```

> **Planner action:** flag the D-13 contradiction explicitly in the PLAN. Recommend Shape A (named export) — the Next 16 docs use it as the primary example (proxy.md:32) and it aligns with the codebase's "no default exports for non-Next entry-point files" convention (CONVENTIONS.md "Exports — Named exports only"). The exception that allows default exports is for `src/app/page.tsx` and `src/app/layout.tsx`; `proxy.ts` is a Next file convention but not under `src/app/`.

**Established pattern: JSDoc in Spanish for primitive intent.** Mirrors `src/services/safe.ts:10-39`, `src/services/serialize.ts:1-4`. The placeholder above follows this convention.

---

### `scripts/check-foundations.ts` (utility — runtime smoke check, location TBD)

**Analog:** **none in repo.** Closest internal example of "a `.ts` file that runs server-style code": `src/modules/session/server/queries.ts` (uses `Logger`, throws `Exception`). Per D-23, the planner decides the directory (`scripts/`, `tooling/`, etc.) — there is no precedent in the repo. **Recommended:** `scripts/` (matches the most common Node convention); add the directory to ESLint's `globalIgnores` OR to the `boundaries` plugin's ignored paths because it sits outside the `src/` hierarchy.

**Pattern: Logger usage from `src/services/logger.ts:7` and `src/modules/session/server/queries.ts:7`:**

```ts
const logger = new Logger("modulo/archivo");
```

**Pattern: tuple-return assertion shape for the smoke check (synthesized — no in-repo analog):**

The smoke check must validate (per D-22):
1. `Exception.isException({ code: "USER_NOT_FOUND" })` returns `true`
2. `Exception.from({ code: "USER_NOT_FOUND" })` instantiates an `Exception` with `code: "USER_NOT_FOUND"`
3. `ExceptionCode.USER_NOT_FOUND` is defined at runtime
4. `DBCollection.USERS` is defined at runtime

**Suggested shape** (the planner refines structure; this is the minimum viable):

```ts
/**
 * Smoke check de las primitives foundations (FOUND-01).
 * Corre con: `bun run scripts/check-foundations.ts`
 *
 * Verifica que ExceptionCode y DBCollection emiten en runtime
 * (regression del bug `declare enum` en src/types/global.d.ts pre-Phase-1).
 *
 * Phase 10 migrará estos asserts a Vitest formal.
 */
import { Exception, ExceptionCode } from "@/services/exception";
import { DBCollection } from "@/modules/database";
import { Logger } from "@/services/logger";

const logger = new Logger("scripts/check-foundations");

function assert(condition: unknown, message: string): asserts condition {
    if (!condition) {
        logger.error(`FAIL: ${message}`);
        process.exit(1);
    }
    logger.info(`OK:   ${message}`);
}

// 1. ExceptionCode runtime emission
assert(ExceptionCode.USER_NOT_FOUND === "USER_NOT_FOUND", "ExceptionCode.USER_NOT_FOUND emite en runtime");

// 2. DBCollection runtime emission
assert(DBCollection.USERS === "users", "DBCollection.USERS emite en runtime");

// 3. Exception.isException narrows correctly on serialized shape
assert(Exception.isException({ code: "USER_NOT_FOUND" }), "Exception.isException reconoce ExceptionPrimitive serializado");

// 4. Exception.from instantiates with the correct code
const restored = Exception.from({ code: "USER_NOT_FOUND", status: 404 });
assert(restored instanceof Exception, "Exception.from devuelve una instancia de Exception");
assert(restored.code === "USER_NOT_FOUND", "Exception.from preserva el code");

logger.info("All foundations checks passed.");
```

> **Planner decisions still required (per CONTEXT.md D-23):**
> - Final location (`scripts/` recommended).
> - Whether to add a `package.json` script (`"check:foundations": "bun run scripts/check-foundations.ts"`) — recommended for discoverability.
> - Lint-ignore strategy: if the file lives outside `src/`, ESLint's existing flat config does not lint it by default. If inside `src/`, the boundaries plugin needs an exception (the script imports from `@/modules/database` which is `infra` and from `@/services/exception` which is `services` — both allowed if the file is classified as `app`-equivalent or excluded entirely).

---

## Shared Patterns

These patterns apply across multiple Phase 1 files.

### Co-locate runtime enum next to its primary consumer

**Source pattern:** Phase 1 establishes this for both enums.
- `ExceptionCode` lives next to `Exception` (`src/services/exception.ts`).
- `DBCollection` lives next to `db` (`src/modules/database/index.ts`).

**Apply to:** future ambient-style enums (none planned for Phase 1 beyond these two). Retire the `src/types/global.d.ts` `declare enum` idiom permanently.

**Rationale (codified in PLAN by planner):** matches the AGENTS.md update required by D-03; eliminates the silent runtime-undefined bug documented in CONCERNS.md "Exception.from / isException — REAL CONCERN (Medium)".

### Typed predicate over `as any` cast

**Source:** `src/services/exception.ts:37-41` (`Exception.isException`):

```ts
static isException = (error: unknown): error is Exception => {
    if (error instanceof Exception) return true;
    if (typeof error === "object" && error !== null && "code" in error && ExceptionCode[error.code as keyof typeof ExceptionCode]) return true;
    return false;
};
```

**Apply to:** `src/services/safe.ts` `isNextNavigationError` (Phase 1 fix per D-09/D-21). The function signature should be `(error: unknown): error is Error & { digest: string }`, not `(error: unknown): boolean` with internal `as any` casts.

### `unknown` over `any` in generic signatures

**Source:** convention codified in CONVENTIONS.md "TypeScript" + the `Exception.from(error: unknown)` and `isNextNavigationError(error: unknown)` signatures.

**Apply to:** `safe.ts` `SafeFn<T extends (...args: unknown[]) => unknown>` (Phase 1 cleanup per D-21).

### Spanish JSDoc for primitive intent

**Source:** `src/services/safe.ts:10-39`, `src/services/serialize.ts:1-4`, `src/modules/database/types/common.ts:1-20`:

```ts
/**
 * Detecta objetos que no son plain objects y deben convertirse a primitivos.
 * Ej: ObjectId, Date, Buffer, Decimal128, etc.
 */
```

**Apply to:**
- New `src/proxy.ts` (Spanish JSDoc explaining placeholder purpose + future Phase 3/5 lifecycle).
- New `scripts/check-foundations.ts` (Spanish JSDoc explaining FOUND-01 regression coverage).
- New `enum DBCollection` and `enum ExceptionCode` co-located declarations (1-line Spanish JSDoc only if non-obvious — the values are self-documenting, so SKIP unless the planner finds a specific code that benefits).
- Do NOT add JSDoc to environments.ts new exports unless the throw-or-default contract requires explanation.

### Per-file Logger naming

**Source:** `src/services/validate.ts:6` (`new Logger("server/services/validate")`), `src/modules/session/server/queries.ts:7` (`new Logger("session/query")`), `src/modules/session/server/actions.ts:12` (`new Logger("session/actions")`).

**Apply to:** `scripts/check-foundations.ts` → `new Logger("scripts/check-foundations")` (mirrors the `<scope>/<file>` convention).

### Import ordering (CONVENTIONS.md § Import Organization)

```ts
"use server"; // or "use client"; on line 1 if applicable
import { THING } from "@/constants/...";   // aliased project imports
import { Other } from "@/services/...";
import { Mod } from "@/modules/...";
import { z } from "zod";                   // third-party
import { local } from "./sibling";         // relative
```

**Apply to:** every file Phase 1 touches — preserve order when modifying imports (e.g., `validate.ts` after the env-path rename, `safe.ts` if `next/navigation` is added).

---

## No Analog Found

| File | Role | Reason | Substitute reference |
|------|------|--------|----------------------|
| `src/proxy.ts` | infra entry point (Next 16 file convention) | New file convention introduced in Next 16; no prior `middleware.ts` exists in the repo | `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md` |
| `scripts/check-foundations.ts` | runtime smoke check | No precedent for top-level scripts in the repo (no `scripts/`, `tooling/`, `tests/` folders) | `Logger` usage from `src/services/validate.ts:6`; assertion idiom synthesized |
| `eslint-plugin-boundaries` config block | lint rule set | New plugin; no prior boundaries enforcement in the repo | Plugin docs + `.planning/research/ARCHITECTURE.md:632-642` |

---

## Cross-Reference: CONCERNS.md → Phase 1 Fixes

| CONCERNS.md entry | File | Phase 1 fix |
|---|---|---|
| "Exception.from / isException rely on the ambient ExceptionCode enum — REAL CONCERN (Medium)" (lines 153-159) | `src/services/exception.ts`, `src/types/global.d.ts` | D-01..04: real `enum` co-located, ambient declarations removed |
| "`safe()` wrapper uses `any` in its generic signature — REAL CONCERN (Low)" (lines 22-30) | `src/services/safe.ts` | D-21: `any` → `unknown`, double-cast cleanup |
| "Cross-module imports … enforcement is by convention only — INTENTIONAL TEMPLATE GAP (Low)" (lines 161-164) | `eslint.config.mjs`, `package.json` | D-18..20: `eslint-plugin-boundaries` |
| "Typo: `enviroments.ts` — REAL CONCERN (Low)" (lines 308-311) | `src/constants/enviroments.ts` | D-12 / FOUND-03: rename to `environments.ts` |

---

## Metadata

**Analog search scope:** `src/services/`, `src/modules/`, `src/constants/`, `src/types/`, `src/app/`, `eslint.config.mjs`, `package.json`, `tsconfig.json`, `next.config.ts`, `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/`, `node_modules/next/dist/client/components/` (for navigation-error helpers).
**Files scanned:** ~25 source files + 4 Next.js docs + 5 Next.js .d.ts files.
**Pattern extraction date:** 2026-05-10.
**Validations executed during mapping:**
- `grep` confirmed zero current importers of `ExceptionCode` / `DBCollection` (all references are ambient).
- `grep` confirmed exactly two importers of `enviroments` (`src/constants/index.ts:1`, `src/services/validate.ts:1`) — both must update path.
- Read `node_modules/next/dist/client/components/redirect-error.d.ts:2` confirmed `REDIRECT_ERROR_CODE = "NEXT_REDIRECT"` (current `safe.ts` prefix is correct).
- Read `node_modules/next/dist/client/components/http-access-fallback/http-access-fallback.d.ts:6` confirmed `HTTP_ERROR_FALLBACK_ERROR_CODE = "NEXT_HTTP_ERROR_FALLBACK"` — **the current `safe.ts:18` `"NEXT_NOT_FOUND"` prefix is BROKEN under Next 16. Phase 1 MUST update it.**
- Read `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md:217-219` confirmed **`export const runtime = "nodejs"` will throw in Next 16 proxy files** — D-13 wording must be corrected during planning.
