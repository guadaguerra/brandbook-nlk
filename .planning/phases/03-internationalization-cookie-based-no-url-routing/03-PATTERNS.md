# Phase 3: Internationalization (cookie-based, no URL routing) - Pattern Map

**Mapped:** 2026-05-25
**Files analyzed:** 26 (17 created + 9 modified)
**Analogs found:** 22 / 26 (4 net-new with no direct analog — flagged in `## No Analog Found`)

---

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `src/modules/intl/index.ts` (CREATE) | module-barrel | re-export | `src/modules/database/index.ts` | role-match |
| `src/modules/intl/server/actions.ts` (CREATE) | server-action | request-response | `src/modules/session/server/actions.ts:15-34` (`signIn`) | exact |
| `src/modules/intl/server/queries.ts` (CREATE) | server-query | request-response | `src/modules/session/server/queries.ts:9-29` (`authorization`/`getSession`) | exact |
| `src/modules/intl/server/validator.ts` (CREATE) | zod-validator | static | `src/modules/session/server/validator.ts:16-20` (`SignInBody`) | exact |
| `src/modules/intl/client/locale-switcher.tsx` (CREATE) | client-component | event-driven (UI → action) | `src/modules/session/components/session-provider.tsx` (only `"use client"` precedent) | partial — no `<select>`-style switcher analog exists |
| `src/modules/intl/constants/locales.ts` (CREATE) | module-constant | static | `src/modules/database/constants/nanoid.ts` | role-match |
| `src/modules/intl/helpers/accept-language.ts` (CREATE) | pure-helper | transform | `src/services/serialize.ts` (closest pure-function precedent) | partial — no parser precedent |
| `src/modules/intl/helpers/format-number.ts` (CREATE) | pure-helper | transform | none (RESEARCH.md D-41 verbatim) | no-analog |
| `src/modules/intl/helpers/format-date.ts` (CREATE) | pure-helper | transform | none (RESEARCH.md D-42, D-47 verbatim) | no-analog |
| `src/modules/intl/helpers/format-list.ts` (CREATE) | pure-helper | transform | none (RESEARCH.md D-43 verbatim) | no-analog |
| `src/modules/intl/helpers/index.ts` (CREATE) | sub-barrel | re-export | `src/modules/database/helpers/index.ts` | exact |
| `src/modules/intl/types/locale.ts` (CREATE) | type-only-module | static | `src/modules/session/types/user.ts` | exact |
| `src/modules/intl/interfaces/index.ts` (CREATE) | placeholder | none | `src/modules/database/interfaces/index.ts` | exact |
| `src/i18n/request.ts` (CREATE) | next-intl-config | request-response | none (RESEARCH.md Example 2 verbatim) | no-analog |
| `src/types/intl.d.ts` (CREATE) | global-type-augmentation | static | `src/types/global.d.ts` | role-match |
| `messages/en.json` (CREATE) | i18n-catalog | static | none (first JSON catalog in template) | no-analog (RESEARCH.md Example 4 + D-36) |
| `messages/es.json` (CREATE) | i18n-catalog | static | none (paired with `en.json`) | no-analog |
| `src/services/validate.ts` (MODIFY) | service-primitive | request-response (validator) | itself (current shape lines 14-34) | exact (in-place shape refactor) |
| `src/constants/index.ts` (MODIFY) | derived-constants | static | itself (current `SESSION_STORAGE` precedent line 3) | exact |
| `src/app/layout.tsx` (MODIFY) | app-root-layout | composition | itself (current shape lines 21-29) | exact |
| `next.config.ts` (MODIFY) | next-config-wrap | static | itself (current shape) | exact |
| `eslint.config.mjs` (MODIFY) | lint-config | static | itself (already lists `intl` line 21) | exact — no-op verify |
| `src/modules/database/users/types.ts` (MODIFY) | db-type-extension | static | itself (current `DBUser` shape) | exact |
| `src/modules/database/users/model.ts` (MODIFY) | db-schema-extension | static | itself (current `userSchema` lines 30-54) | exact |
| `package.json` (MODIFY) | manifest | static | itself (existing `mongoose` pin precedent) | exact |
| `AGENTS.md` (MODIFY) | docs | static | itself (existing "Patrones obligatorios" section) | exact |
| `scripts/check-foundations.ts` (MODIFY) | smoke-test | runtime assertion | itself (existing Phase 2 assertions lines 81-115) | exact |

---

## Pattern Assignments

### `src/modules/intl/server/actions.ts` (server-action, request-response)

**Analog:** `src/modules/session/server/actions.ts` (specifically the `signIn` shape lines 15-34).

**Imports pattern** (analog lines 1-12 — copy exactly, swap module-specific bits):

```ts
"use server";
import { SESSION_EXPIRES_IN } from "@/constants";
import { db } from "@/modules/database";
import { connect } from "@/modules/database/connect";
import type { DBUser } from "@/modules/database/users/types";
import { Exception } from "@/services/exception";
import { Logger } from "@/services/logger";
import { safe } from "@/services/safe";
import { validate } from "@/services/validate";
import { Auth } from "../types/auth";
import { ForgotPasswordBody, ResetPasswordBody, SignInBody, SignUpBody } from "./validator";

const logger = new Logger("session/actions");
```

Phase 3 swap:
- Replace `SESSION_EXPIRES_IN` with `LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE`.
- Add `import { cookies } from "next/headers";` and `import { revalidatePath } from "next/cache";`.
- Add `import { authorization } from "@/modules/session/server/queries";`.
- Import `SetLocaleBody` from `./validator`.
- Logger tag: `new Logger("intl/actions")` (CONTEXT D-24, mirrors `"session/actions"`).

**Core action body** (analog lines 15-34, the `signIn` skeleton — this is the canonical safe+validate+Logger+Exception scaffold):

```ts
export const signIn = safe(async (body: SignInBody): Promise<Auth> => {
    try {
        await connect();

        const [error, data] = await validate(SignInBody, body);
        if (error) throw error;
        const { email, password } = data;

        const user = await db.Users.findOne({ email }).lean<DBUser>();
        if (!user) throw new Exception("WRONG_CREDENTIALS", 401, { message: "auth.wrong_credentials" });
        if (user.password !== password) throw new Exception("WRONG_CREDENTIALS", 401, { message: "auth.wrong_credentials" });

        const token = crypto.randomUUID();
        return { user, token, expiresAt: new Date(Date.now() + SESSION_EXPIRES_IN) };
    } catch (error) {
        if (Exception.isException(error)) throw error;
        logger.error("unexpected error in sign in", error);
        throw new Exception();
    }
});
```

For `setLocale` the body becomes (per RESEARCH.md Pattern 6 + CONTEXT D-30):
1. `validate(SetLocaleBody, body)` first (no auth gate — switcher works for anonymous, CONTEXT D-30 step 1).
2. `(await cookies()).set(LOCALE_COOKIE, data.locale, { maxAge: LOCALE_COOKIE_MAX_AGE, httpOnly: false, sameSite: "lax", path: "/" })`.
3. `const [authErr, auth] = await authorization(); if (!authErr && auth) await db.Users.findOneAndUpdate({ uid: auth.user.uid }, { locale: data.locale })` (CONTEXT D-30 step 3 — sync only when there IS a session; auth gate INVERTED vs `signIn`).
4. `revalidatePath("/", "layout")` (CONTEXT D-45 + RESEARCH Pitfall 2).
5. `return { locale: data.locale };`.

**Catch-block invariant** (analog lines 29-33 — copy verbatim, swap message):

```ts
} catch (error) {
    if (Exception.isException(error)) throw error;
    logger.error("unexpected error in set locale", error);
    throw new Exception();
}
```

**Cookie API** (Next 16 async, verified in RESEARCH § Pitfall 5):
- `const cookieStore = await cookies();` — never the sync form (FOUND-05 already enforced).
- Options object explicit: `{ maxAge, httpOnly: false, sameSite: "lax", path: "/" }` — `secure` left to Next runtime inference (RESEARCH § Pitfall 7).

---

### `src/modules/intl/server/queries.ts` (server-query, request-response)

**Analog:** `src/modules/session/server/queries.ts` (lines 9-29 — `authorization` + `getSession`).

**Full analog body** (lines 1-29 — Phase 3 mirrors the file shape, including the dual-export pattern):

```ts
"use server";
import { Exception } from "@/services/exception";
import { Logger } from "@/services/logger";
import { safe } from "@/services/safe";
import { Auth, AuthPayload } from "../types/auth";

const logger = new Logger("session/query");

export const authorization = safe(async (): Promise<AuthPayload | null> => {
    try {
        return null;
    } catch (error) {
        if (Exception.isException(error)) throw error;
        logger.error("unexpected error in authorization", error);
        throw new Exception();
    }
});

export const getSession = safe(async (): Promise<Auth | null> => {
    try {
        // Add logic get session

        return null;
    } catch (error) {
        if (Exception.isException(error)) throw error;
        logger.error("unexpected error in get session", error);
        throw new Exception();
    }
});
```

Phase 3 swap (per RESEARCH § Example 1):
- Logger tag: `new Logger("intl/queries")`.
- Add `import { cookies, headers } from "next/headers";`, `LOCALE_COOKIE` from `@/constants`, plus local helper imports (`DEFAULT_LOCALE`, `SUPPORTED_LOCALES`, `matchAcceptLanguage`).
- Three exports:
  - `getUserLocale = safe(async (): Promise<SupportedLocale | null> => ...)` — Phase 3 mock returns `null`, Phase 8 TODO comment for `authorization()` integration (CONTEXT D-04).
  - `getRequestLocale = safe(async (): Promise<SupportedLocale | null> => ...)` — reads `cookies()` then falls back to `headers()` Accept-Language (CONTEXT D-03 + D-08: ignore unknown cookie values).
  - `getLocale(): Promise<SupportedLocale>` — **NOT wrapped in `safe()`** (RESEARCH § Assumption A7 — un-wrapped orchestrator returns non-nullable). Composes the two safe-wrapped helpers and falls through to `DEFAULT_LOCALE`.

**JSDoc convention** (Spanish + RESEARCH Example 1 verbatim):

```ts
/**
 * Lee `user.locale` desde la session si existe. Phase 3 mock siempre devuelve null;
 * Phase 8 (auth real) lo populará leyendo la cookie de sesión + hydratando User desde db.
 */
```

---

### `src/modules/intl/server/validator.ts` (zod-validator, static)

**Analog:** `src/modules/session/server/validator.ts:16-20` (`SignInBody`).

**Schema + type same-name pattern** (analog lines 16-20):

```ts
export const SignInBody = z.object({
    email: emailField,
    password: z.string().min(1, "auth.password.required"),
});
export type SignInBody = z.input<typeof SignInBody>;
```

Phase 3 swap (CONTEXT D-34, zod 4 `z.enum` API — RESEARCH § Pattern 6):

```ts
import { z } from "zod";
import { SUPPORTED_LOCALES } from "../constants/locales";

export const SetLocaleBody = z.object({
    locale: z.enum(SUPPORTED_LOCALES, { message: "intl.locale.invalid" }),
});
export type SetLocaleBody = z.input<typeof SetLocaleBody>;
```

**Zod 4 caveat (RESEARCH Pattern 6 note):** `z.enum(values, "errorMessage")` shorthand is gone; use `{ message: "..." }`. Verify against `node_modules/zod/dist/...` at implementation time.

**i18n-key convention** (verified across all existing validators):
- `"auth.email.required"`, `"auth.password.required"`, `"auth.token.required"`, `"auth.name.required"` — every zod message in the analog is a dotted i18n key. Phase 3 follows: `"intl.locale.invalid"` (CONTEXT D-49 places it under `intl` namespace, NOT `errors`).

---

### `src/modules/intl/constants/locales.ts` (module-constant, static)

**Analog (role-match):** `src/modules/database/constants/nanoid.ts`.

**Analog body** (lines 1-11 — module-local constant with JSDoc en español):

```ts
/**
 * Tamaño del `uid` público generado por `nanoid()`.
 *
 * 12 chars × alfabeto URL-safe (64 chars) ≈ 72 bits de entropía.
 * ...
 */
export const NANOID_SIZE = 12;
```

Phase 3 shape (CONTEXT D-09):

```ts
export const SUPPORTED_LOCALES = ["en", "es"] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: SupportedLocale = "en";
```

**Key conventions inherited from analog:**
- One export-block per module-local concern (analog has `NANOID_SIZE`; Phase 3 has the 3-tuple).
- JSDoc en español when intent isn't derivable from the type (CONVENTIONS.md).
- `as const` for readonly tuples (CONTEXT D-12 schema-typing pattern — Mongoose `enum: SUPPORTED_LOCALES` requires runtime array AND literal-union type from same source).

---

### `src/modules/intl/types/locale.ts` (type-only-module, static)

**Analog:** `src/modules/session/types/user.ts:1-3` (the leanest type-only module in the repo).

**Full analog body**:

```ts
import type { DBUser } from "@/modules/database/users/types";

export type User = Omit<DBUser, "password">;
```

Phase 3 swap (CONTEXT D-11 — re-export the source-of-truth type for consumers that only need the type):

```ts
export type { SupportedLocale } from "../constants/locales";
```

---

### `src/modules/intl/interfaces/index.ts` (placeholder)

**Analog:** `src/modules/database/interfaces/index.ts` (1-line placeholder).

**Full analog body** (line 1):

```ts
export {};
```

Phase 3 copies verbatim. CONTEXT D-23: placeholder per `src/modules/AGENTS.md` convention; Phase 5 may use it for logger transport hooks.

---

### `src/modules/intl/index.ts` (module-barrel, re-export)

**Analog:** `src/modules/database/index.ts:13-22` (the database barrel, post-Phase-2 cycle-fix).

**Analog excerpt** (lines 13-22):

```ts
/**
 * `DBCollection` se re-exporta desde `./collection` (un archivo leaf sin imports
 * cruzados) para evitar el ciclo de carga `index.ts` → `users/model.ts` →
 * `@/modules/database` que dejaba `DBCollection` undefined en module-eval time...
 */
export { DBCollection } from "./collection";

export const db = {
    Users: UserModel,
};
```

Phase 3 swap (CONTEXT D-21 — barrel re-exports the module's public surface):

```ts
// Public surface — consumers write `import { getLocale, setLocale, LocaleSwitcher, SupportedLocale, formatDate } from "@/modules/intl"`
export * from "./constants/locales";
export * from "./helpers";
export { setLocale } from "./server/actions";
export { getLocale, getUserLocale, getRequestLocale } from "./server/queries";
export { LocaleSwitcher } from "./client/locale-switcher";
export type { SupportedLocale } from "./types/locale";
```

**Cycle-avoidance note (inherited from analog):** the analog comment block documents WHY `DBCollection` is re-exported from a leaf file. Phase 3's `intl` does NOT have the same cycle risk (no model→barrel feedback), so a straight `export *` is safe. If a cycle ever appears, copy the leaf-file pattern (CONTEXT D-22 mentions cross-infra import `database → intl/constants/locales` — this is one-way).

---

### `src/modules/intl/helpers/index.ts` (sub-barrel, re-export)

**Analog:** `src/modules/database/helpers/index.ts:1` AND `src/modules/database/users/populates/index.ts:1`.

**Full analog body** (`database/helpers/index.ts:1`):

```ts
export * from "./define-model";
```

Phase 3 swap (CONTEXT D-44):

```ts
export * from "./accept-language";
export * from "./format-number";
export * from "./format-date";
export * from "./format-list";
```

---

### `src/modules/intl/client/locale-switcher.tsx` (client-component, event-driven)

**Closest analog (partial):** `src/modules/session/components/session-provider.tsx` (the ONLY existing `"use client"` precedent — but it's a Provider, not an interactive widget).

**Analog directive + import order** (lines 1-4):

```tsx
"use client";
import { useState } from "react";
import { createSessionStore, SessionStoreContext } from "../store/session";
import { User } from "../types/user";
```

**Analog conventions to inherit:**
- `"use client"` directive on line 1.
- Named export (no `default` — CONVENTIONS.md "named exports only").
- Hook usage uses lazy-init pattern (`useState(() => createSessionStore(...))`) to avoid React-19 / Compiler refs-during-render warnings. Phase 3's `LocaleSwitcher` doesn't need lazy init (no store creation), but the precedent of cautious hook usage applies.

**Implementation body** (no direct analog — use RESEARCH § Pattern 6 verbatim):

```tsx
"use client";

import { useLocale } from "next-intl";
import { useTransition } from "react";
import { SUPPORTED_LOCALES, type SupportedLocale } from "../constants/locales";
import { setLocale } from "../server/actions";

export function LocaleSwitcher() {
    const current = useLocale() as SupportedLocale;
    const [isPending, startTransition] = useTransition();

    return (
        <select
            disabled={isPending}
            defaultValue={current}
            onChange={(e) => {
                const next = e.target.value as SupportedLocale;
                startTransition(async () => {
                    await setLocale({ locale: next });
                });
            }}
        >
            {SUPPORTED_LOCALES.map((loc) => (
                <option key={loc} value={loc}>
                    {loc}
                </option>
            ))}
        </select>
    );
}
```

**JSX-quotes convention:** double quotes (`.prettierrc` `jsxSingleQuote: false`). Tabs for indent, 4-wide.

---

### `src/modules/intl/helpers/accept-language.ts` (pure-helper, transform)

**Closest analog (partial):** `src/services/serialize.ts` (the only pure-function-with-recursion precedent in the template — same "stateless, no I/O" shape).

**No direct analog for HTTP header parsing.** Use RESEARCH § Pattern 2 verbatim (~30 LOC, lookup-matcher semantics RFC 4647 § 3.4). The shape to copy:

```ts
import type { SupportedLocale } from "../types/locale";

/**
 * Parsea el header Accept-Language y devuelve el primer locale soportado.
 * Implementa la semántica del "lookup" matcher (RFC 4647 § 3.4): exact match
 * primero, language-prefix match después, sin "best-fit" CLDR distance.
 *
 * @example
 *   matchAcceptLanguage("es-AR,es;q=0.9,en;q=0.8", ["en", "es"]) // "es"
 *   matchAcceptLanguage("fr-FR,fr;q=0.9", ["en", "es"])          // null
 */
export function matchAcceptLanguage(
    header: string | null | undefined,
    supported: readonly SupportedLocale[],
): SupportedLocale | null {
    if (!header) return null;
    // [body per RESEARCH Pattern 2]
}
```

**Conventions inherited:**
- JSDoc en español (CONVENTIONS).
- `readonly` arrays in signatures (matches `SUPPORTED_LOCALES` `as const` shape).
- Named export (no default).
- Tabs / 4-wide / semicolons / 180-col.
- **Returns `null` on no match** (RESEARCH Assumption A8 — single fallthrough point is `getLocale`).

---

### `src/modules/intl/helpers/format-number.ts` (pure-helper, transform)

**No analog in codebase.** First `Intl.*` usage in the template. Use CONTEXT D-41 verbatim (already locked):

```ts
import type { SupportedLocale } from "../types/locale";

/** Formatea un número con separadores de miles del locale activo. */
export function formatNumber(value: number, locale: SupportedLocale, options?: Intl.NumberFormatOptions): string {
    return new Intl.NumberFormat(locale, options).format(value);
}

/** Formatea un valor monetario en la moneda y locale especificados. */
export function formatCurrency(value: number, currency: string, locale: SupportedLocale, options?: Intl.NumberFormatOptions): string {
    return new Intl.NumberFormat(locale, { style: "currency", currency, ...options }).format(value);
}

/** Formatea un valor como porcentaje. `value` se espera en 0..1 (0.125 → 12.5%). */
export function formatPercent(value: number, locale: SupportedLocale, options?: Intl.NumberFormatOptions): string {
    return new Intl.NumberFormat(locale, { style: "percent", ...options }).format(value);
}

/** Alias semántico: formato con separadores de miles del locale. */
export function formatThousand(value: number, locale: SupportedLocale): string {
    return new Intl.NumberFormat(locale, { useGrouping: true }).format(value);
}
```

**Conventions to enforce (inherited from `services/serialize.ts` + CONVENTIONS):**
- Pure functions (no I/O, no side effects).
- JSDoc en español with concrete example when intent isn't obvious from the signature.
- `SupportedLocale` parameter explicit (CONTEXT D-40 — caller controls locale).
- No internal caching in v1 (RESEARCH § Pattern 8 — defer `intl-format-cache` until profiler shows hot path).

---

### `src/modules/intl/helpers/format-date.ts` (pure-helper, transform)

**No analog in codebase.** Use CONTEXT D-42 + D-47 verbatim. Two-function pair: raw wrapper `formatRelativeTime` AND convenience `relativeFromNow` (D-47 — added to resolve RESEARCH § Open Question 3).

Exports: `formatDate`, `formatTime`, `formatDateTime`, `formatRelativeTime`, `relativeFromNow`.

Signatures verbatim from CONTEXT D-42 (already shown in CONTEXT.md lines 254-277) + D-47 `relativeFromNow` (CONTEXT.md lines 332-349).

---

### `src/modules/intl/helpers/format-list.ts` (pure-helper, transform)

**No analog.** Use CONTEXT D-43 verbatim:

```ts
/** Une items en una lista locale-aware ("A, B y C" / "A, B, and C"). */
export function formatList(items: string[], locale: SupportedLocale, options?: Intl.ListFormatOptions): string {
    return new Intl.ListFormat(locale, options).format(items);
}
```

---

### `src/i18n/request.ts` (next-intl-config, request-response)

**No analog in codebase.** Convention-driven file path (next-intl plugin contract). Use RESEARCH § Example 2 verbatim:

```ts
import { getRequestConfig } from "next-intl/server";
import { getLocale } from "@/modules/intl/server/queries";
import { DEFAULT_LOCALE } from "@/modules/intl/constants/locales";

export default getRequestConfig(async () => {
    const locale = await getLocale();
    try {
        return {
            locale,
            messages: (await import(`../../messages/${locale}.json`)).default,
        };
    } catch {
        // Defense: missing message file. Fall back to DEFAULT_LOCALE.
        return {
            locale: DEFAULT_LOCALE,
            messages: (await import(`../../messages/${DEFAULT_LOCALE}.json`)).default,
        };
    }
});
```

**Key choices (RESEARCH Pattern 1):**
- Default export (next-intl plugin REQUIRES default — exception to the "named exports only" rule because this is a Next file convention, equivalent to `app/page.tsx`).
- `locale` field MUST be returned (next-intl 4 breaking change, verified in RESEARCH § State of the Art).
- Defensive try/catch around dynamic import (RESEARCH Assumption A2).
- Path: `../../messages/${locale}.json` resolves to `<root>/messages/`. Do NOT use `@/messages/...` (Turbopack path-alias issue #61279 per RESEARCH § Pattern 5).

---

### `src/types/intl.d.ts` (global-type-augmentation, static)

**Analog (role-match):** `src/types/global.d.ts` (placeholder file, lines 1-12).

**Analog body** (lines 1-12):

```ts
/**
 * Reservado para declaraciones ambient (`declare global { ... }`, `declare module "..." { ... }`).
 * ...
 */
export {};
```

**Critical caveat from analog comment block:** "declaraciones ambient de enums NO emiten valores en runtime" — this is the Phase 1 lesson. `intl.d.ts` is `interface` augmentation only (not enum), so the caveat doesn't apply. Verify the augmentation uses `interface` (declaration merging) not `declare enum`.

Phase 3 shape (CONTEXT D-48):

```ts
import type messagesEn from "../../messages/en.json";

declare global {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface IntlMessages extends Messages {}
}

type Messages = typeof messagesEn;
```

**Note:** `en.json` is the source-of-truth for key shape (CONTEXT D-48). next-intl 4 auto-detects `IntlMessages` from globals.

---

### `messages/en.json` (i18n-catalog, static)

**No analog** — first JSON catalog in template.

**Source of keys to seed (CONTEXT D-37):** Audit `src/modules/session/server/validator.ts:11-37` and `src/modules/session/server/actions.ts:24-25, 45` for every `"auth.*"` string. Pre-mapped:

From `validator.ts`:
- `"auth.email.required"` (lines 12, 14)
- `"auth.password.required"` (lines 18, 25, 35)
- `"auth.name.required"` (line 23)
- `"auth.token.required"` (line 36)

From `actions.ts`:
- `"auth.wrong_credentials"` (lines 24, 25)
- `"auth.user_exists"` (line 45)

From `services/safe.ts:97`:
- `"errors.internal"` (the masked-error key emitted by `safe()` defense-in-depth — already asserted in `scripts/check-foundations.ts:112`).

Plus Phase 8 forward-declared codes from `ExceptionCode` enum (`auth.invalid_credentials`, `auth.email_not_verified`, `auth.user_already_exists`, `auth.invalid_reset_token`, `auth.expired_reset_token`, `auth.weak_password`, `auth.token_invalid`, `auth.rate_limited`, `auth.email_taken`).

Plus Phase 2's `db.uri.required` (per `safe.ts` D-25 comment, `DB_URI_REQUIRED` exception detail).

Plus `intl.locale.invalid` (CONTEXT D-49 — dedicated namespace).

**Use RESEARCH Example 4 verbatim** (the full skeleton with all 6 namespaces — `auth`, `db`, `errors`, `intl`, `ui`, `settings`).

**Indent:** Prettier defaults for JSON are 4-tab matching the .prettierrc — confirm with `bun lint` post-creation.

---

### `messages/es.json` (i18n-catalog, static)

**Pair of `en.json`** — identical key structure, Spanish values. Convention (CONTEXT D-48): "agregar key primero en en.json, luego en es.json antes de commit." First seeding must mirror exactly to avoid runtime warnings.

---

### `src/services/validate.ts` (MODIFY — service-primitive, request-response validator)

**Analog:** itself. Current state (CURRENT lines 14-34):

```ts
export async function validate<T extends z.ZodTypeAny, B = unknown>(schema: T, data: B): Promise<[Exception | null, z.infer<T>]> {
    try {
        const validated = await schema.safeParseAsync(data);

        if (validated.error) {
            const issues = validated.error.issues.map((issue) => [issue.path, issue.message]);
            const error = new Exception("INVALID_REQUEST_BODY", 400, { params: issues });
            if (NODE_ENV === "development") logger.warn(validate.name, error.details?.params);

            return [error, null as unknown as z.infer<T>];
        }

        return [null, validated.data];
    } catch (error) {
        const exception = new Exception("INVALID_REQUEST_BODY", 400, { params: error });
        if (NODE_ENV === "development") logger.warn(validate.name, error);
        return [exception, null as unknown as z.infer<T>];
    }
}
```

**Refactor target** (CONTEXT D-14 + RESEARCH § Pattern 4, including resolved Assumptions A4 first-wins + A5 dot-separator from CONTEXT D-46):

```ts
if (validated.error) {
    const fields: Record<string, string> = {};
    for (const issue of validated.error.issues) {
        const key = issue.path.map(String).join(".");
        // First-wins: zod emits in schema order; first issue per path is the most actionable.
        if (!(key in fields)) fields[key] = issue.message;
    }
    const error = new Exception("INVALID_REQUEST_BODY", 400, { fields });
    if (NODE_ENV === "development") logger.warn(validate.name, error.details?.fields);

    return [error, null as unknown as z.infer<T>];
}
```

**Boundary preserved (CONTEXT D-13, eslint-plugin-boundaries):** `validate.ts` does NOT add any `@/modules/intl/*` import. The refactor is shape-only — the i18n key stays in the zod-supplied string, the client resolves via `useTranslations()`.

**Also update the catch fallback** (current line 30):
```ts
const exception = new Exception("INVALID_REQUEST_BODY", 400, { params: error });
```
Audit: this catches when `safeParseAsync` itself throws (rare — schema construction error). Decision (planner discretion): change `params` → keep as `fields: { _: String(error) }` or leave as a separate `details.error` key. CONTEXT/RESEARCH don't specify. Recommend `details: { error: String(error) }` to avoid polluting the `fields` semantics.

**Audit migration impact** (CONTEXT § Claude's Discretion):
- `grep -r "details.params" src/` should return zero readers. If any caller reads `details.params`, fix in the same commit.

---

### `src/constants/index.ts` (MODIFY — derived-constants, static)

**Analog:** itself. Current state (line 1-4):

```ts
import { APP_NAME } from "./environments";

export const SESSION_STORAGE = `${APP_NAME}:auth:token`;
export const SESSION_EXPIRES_IN = 1000 * 60 * 60 * 24 * 7;
```

**Extension pattern** (CONTEXT D-10 — mirror the `SESSION_STORAGE` precedent of namespacing by `APP_NAME`):

```ts
export const LOCALE_COOKIE = `${APP_NAME}:locale`;
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 año en seconds
```

**Conventions inherited:**
- SCREAMING_SNAKE_CASE (analog: `SESSION_STORAGE`, `SESSION_EXPIRES_IN`).
- Comment-as-unit ("en seconds" vs `SESSION_EXPIRES_IN`'s implicit ms — be explicit to avoid the ms-vs-seconds mismatch).
- `LOCALE_COOKIE_MAX_AGE` in **seconds** (matches `cookies().set({ maxAge: number_in_seconds })` Next 16 contract — verified in RESEARCH § Pattern 6).

---

### `src/app/layout.tsx` (MODIFY — app-root-layout, composition)

**Analog:** itself. Current state (lines 21-29):

```tsx
export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
            <body className="min-h-full">
                <Session>{children}</Session>
            </body>
        </html>
    );
}
```

**Refactor target** (CONTEXT D-27 + RESEARCH § Pattern 7):

```tsx
export default async function RootLayout({ children }: LayoutProps<"/">) {
    const locale = await getLocale();
    const messages = await getMessages();
    return (
        <html lang={locale} className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
            <body className="min-h-full">
                <NextIntlClientProvider locale={locale} messages={messages}>
                    <Session>{children}</Session>
                </NextIntlClientProvider>
            </body>
        </html>
    );
}
```

**Critical changes from analog:**
- `function` → `async function` (App Router supports it; reading `cookies()` via `getLocale()` makes this Async-only).
- `<html lang="en">` (hardcoded) → `<html lang={locale}>` (dynamic).
- Add `<NextIntlClientProvider>` OUTER, `<Session>` INNER (RESEARCH Pattern 7 design decision — future modules may need both contexts).
- Explicit `locale={locale} messages={messages}` props (RESEARCH Pattern 7: "audit-by-inspection: a reader sees what's passed without needing to know about magic context inheritance").

**Provider mount rule (AGENTS.md § Module Design):** `src/app/` is the ONLY place that mounts module providers. `<NextIntlClientProvider>` joins `<Session>` here — no other layout/page mounts either.

---

### `next.config.ts` (MODIFY — next-config-wrap, static)

**Analog:** itself. Current state (lines 1-8):

```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    /* config options here */
    reactCompiler: true,
};

export default nextConfig;
```

**Refactor target** (CONTEXT D-26 + RESEARCH § Example 3):

```ts
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
    reactCompiler: true,
};

export default withNextIntl(nextConfig);
```

**Verified shape (RESEARCH Example 3):** `createNextIntlPlugin` returns `(config: NextConfig) => NextConfig`. Wrap order: plugin OUTER, config INNER. `reactCompiler: true` preserved.

---

### `eslint.config.mjs` (MODIFY — lint-config, static)

**Analog:** itself. Current state (line 21) **ALREADY contains** `{ type: "infra", pattern: "src/modules/intl/**" }`.

**Phase 3 action: VERIFY — no edit needed.** The entry was added preemptively (per Phase 1 D-20). Phase 3 implementer:
1. Confirms line 21 exists.
2. Runs `bun lint` post-implementation to verify `intl` is recognized as `infra`.
3. Adds a regression assertion to `scripts/check-foundations.ts` (e.g., assert that `database → intl/constants` import compiles and lints clean).

If for any reason the line is missing, insert BEFORE `{ type: "domain", pattern: "src/modules/*/**" }` on line 27 (first-match-wins glob policy).

---

### `src/modules/database/users/types.ts` (MODIFY — db-type-extension, static)

**Analog:** itself. Current state (lines 3-14):

```ts
export type DBUser = DBCommonID &
    DBCommonMetadata &
    DBCommonEnable & {
        /** Nombre del usuario */
        name: string;
        /** Email del usuario (unique, lowercase, trim — enforzados por el schema). */
        email: string;
        /** Password hasheada. v1 plaintext ("12345"); Phase 8 introduce argon2id. */
        password: string;
        /** URL de la imagen de perfil; `null` por default hasta que el user suba avatar. */
        avatar: string | null;
    };
```

**Extension target** (CONTEXT D-16):

```ts
import type { SupportedLocale } from "@/modules/intl/constants/locales"; // cross-infra import, allowed (D-18)

export type DBUser = DBCommonID &
    DBCommonMetadata &
    DBCommonEnable & {
        // ... existing fields ...
        /** Preferencia de locale del usuario. `null`/`undefined` = no configurado, cae al cookie/Accept-Language. */
        locale?: SupportedLocale;
    };
```

**Variant updates (CONTEXT D-19):**
- `BasicUser = Pick<User, "uid" | "id" | "name" | "avatar">` — leave UNCHANGED (locale is NOT identity, NOT included).
- `FullUser = User` — automatically gets `locale` via the omit pattern.
- **MUST also update `populates/with-user.ts:28` `VARIANT_SELECTS.basic`** — keep in sync with `BasicUser`'s Pick set; `locale` stays OUT of `basic` projection (`{ uid: 1, id: 1, name: 1, avatar: 1 }`).
  - The analog file (`populates/with-user.ts:22-25`) explicitly comments: "basic debe estar en sync con BasicUser = Pick<User, 'uid' | 'id' | 'name' | 'avatar'>". Phase 3 respects this — no change to the `basic` set.

**JSDoc en español pattern** (analog lines 4-13): every field has a 1-line JSDoc; new field follows suit.

---

### `src/modules/database/users/model.ts` (MODIFY — db-schema-extension, static)

**Analog:** itself. Current state (lines 30-54):

```ts
const userSchema = new Schema<DBUser>(
    {
        uid: { type: String, required: true, unique: true, index: true },
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
        password: { type: String, required: true },
        avatar: { type: String, default: null },
        isEnabled: { type: Boolean, default: true },
        deletedAt: { type: Date, default: null },
    },
    {
        timestamps: true,
        versionKey: "__v",
        collection: DBCollection.USERS,
        toJSON: {
            transform: (_doc, ret) => { /* ... */ },
        },
    },
);
```

**Extension target** (CONTEXT D-17 + D-18 cross-infra import allowed):

```ts
import { SUPPORTED_LOCALES } from "@/modules/intl/constants/locales";

const userSchema = new Schema<DBUser>(
    {
        // ... existing fields ...
        locale: { type: String, enum: SUPPORTED_LOCALES, default: null },
    },
    // ... existing options ...
);
```

**Schema<DBUser> explicit pattern preserved (Phase 2 D-15):** `DBUser` is source-of-truth. The added field `locale?: SupportedLocale` (D-16) drives the schema field — `enum: SUPPORTED_LOCALES` (runtime array, same source as the type) keeps both in sync.

**Pitfall (RESEARCH § Pitfall 8):** existing in-memory mock users won't have `locale` until they're updated; the resolution chain (`null` → cookie → Accept-Language → default) handles it cleanly. No data migration needed in v1.

---

### `package.json` (MODIFY — manifest, static)

**Analog:** itself. Existing pin precedent: `"mongoose": "^8.23.1"` (Phase 2).

**Add:** `"next-intl": "^4.11.1"` (CONTEXT § Claude's Discretion, verified in RESEARCH § Standard Stack as `latest stable 4.12.0`; the `^` allows minor bumps).

Install: `bun add next-intl@^4.11.1` (RESEARCH § Standard Stack).

---

### `AGENTS.md` (MODIFY — docs, static)

**Analog:** itself (existing "Patrones obligatorios" section).

**Add new section "i18n"** (CONTEXT D-39) documenting:
- Locale resolution order: `getUserLocale()` → cookie → Accept-Language → `DEFAULT_LOCALE`.
- Cookie: `${APP_NAME}:locale`, TTL 1 año, `httpOnly: false`, `sameSite: "lax"`.
- Convention: zod messages = i18n keys (ALREADY documented — cross-reference).
- Convention (NEW): `validate()` returns `details.fields: Record<path.join("."), messageKey>`.
- Convention (NEW): frontend resuelve keys via `useTranslations()` field-by-field.
- Pattern: `getLocale()` en server, `useLocale()` en client.
- Pattern: server actions que cambian locale deben sync con `user.locale` si hay session.
- Anti-pattern: NO importar `next-intl` desde `services/` (boundary preservada).
- Anti-pattern: NO traducir keys server-side antes de devolver al cliente.
- Note (RESEARCH § Pitfall 1): cookie-mode = dynamic rendering por route. `force-static` no soportado.
- Note (RESEARCH § Pitfall 3): Turbopack HMR regression on `messages/*.json` — workaround `next dev --webpack`.
- Note (CONTEXT § Specifics): `details.fields` puede no llegar si la action no falló por validation — el client lo trata como `Record<string, string> | undefined`.

Tone/style: mirror the existing AGENTS.md "Patrones obligatorios" subsection structure (concrete code excerpts + invariant bullets).

---

### `scripts/check-foundations.ts` (MODIFY — smoke-test, runtime assertion)

**Analog:** itself. Pattern of growth: each phase appends a numbered block (Phase 2's lives at lines 81-115).

**Analog block** (Phase 2's `DB_URI_REQUIRED` + masking assertions, lines 104-115):

```ts
// 9. Phase 2 (plan 02-07) — safe() enmascara errores sensibles (status >= 500 + prefijo DB_).
const maskedDb = await safe(async (): Promise<never> => {
    throw new Exception("DB_URI_REQUIRED", 500, { message: "db.uri.required" });
})();
assert(maskedDb[0] !== null, "Phase 2 (D-42) — safe() devolvió error envelope cuando se lanzó DB_URI_REQUIRED");
assert(maskedDb[0]?.code === "INTERNAL_SERVER_ERROR", "Phase 2 (D-42) — safe() enmascara DB_URI_REQUIRED → INTERNAL_SERVER_ERROR");
assert(maskedDb[0]?.status === 500, "Phase 2 (D-42) — masked error status === 500");
assert(
    typeof maskedDb[0]?.details === "object" && (maskedDb[0]?.details as { message?: string })?.message === "errors.internal",
    "Phase 2 (D-42) — masked error details.message === \"errors.internal\" (Phase 3 traducirá)",
);
```

**Phase 3 additions** (CONTEXT § Claude's Discretion — "Smoke check additions: validate.ts shape, getLocale fallback chain, Accept-Language matcher"):

```ts
// N. Phase 3 — validate() devuelve details.fields (flat, dot-path keys), no details.params.
// (Build a schema, validate failing data, assert shape.)
const SchemaTest = z.object({ email: z.string().min(1, "auth.email.required") });
const [errFields] = await validate(SchemaTest, {});
assert(errFields?.details !== undefined, "Phase 3 (D-14) — validate() error tiene `details`");
const details = errFields?.details as { fields?: Record<string, string>; params?: unknown };
assert(details.fields !== undefined, "Phase 3 (D-14) — validate() details tiene `fields` (no `params`)");
assert(details.params === undefined, "Phase 3 (D-14) — validate() details NO tiene `params` (legacy shape eliminado)");
assert(details.fields?.email === "auth.email.required", "Phase 3 (D-14) — fields key es path.join('.') con i18n key");

// N+1. Phase 3 — matchAcceptLanguage cubre exact + prefix + null fallback.
import { matchAcceptLanguage } from "@/modules/intl/helpers/accept-language";
import { SUPPORTED_LOCALES } from "@/modules/intl/constants/locales";
assert(matchAcceptLanguage("es-AR,es;q=0.9,en;q=0.8", SUPPORTED_LOCALES) === "es", "Phase 3 (D-07) — prefix match es-AR → es");
assert(matchAcceptLanguage("fr-FR,fr;q=0.9", SUPPORTED_LOCALES) === null, "Phase 3 (D-07) — sin match devuelve null");
assert(matchAcceptLanguage("", SUPPORTED_LOCALES) === null, "Phase 3 (D-07) — header vacío devuelve null");
assert(matchAcceptLanguage("*", SUPPORTED_LOCALES) === null, "Phase 3 (D-07) — wildcard NO auto-selecciona");

// N+2. Phase 3 — getLocale orchestrator devuelve DEFAULT_LOCALE como último fallback.
// Requires mocking cookies() / headers() — defer to integration test OR assert chain at unit level.
// At minimum: import getLocale() to verify the module evaluates (smoke).
import { getLocale } from "@/modules/intl/server/queries";
assert(typeof getLocale === "function", "Phase 3 (D-05) — getLocale orchestrator es exportado como función");
```

**Naming inherited from analog:**
- Blocks numbered sequentially (Phase 2 ended at #13; Phase 3 starts at #14).
- Header comment format: `// N. Phase X — <intent>`.
- Failure messages tagged with the decision ID (`D-14`, `D-07`, `D-05`) for traceability.

---

## Shared Patterns

### Authentication Gate (when applicable)

**Source:** `src/modules/session/server/actions.ts:14-31` (`signIn`) — but `setLocale` INVERTS the pattern.

**Apply to:** All Phase 3 server actions/queries that interact with user state.

**Standard pattern (analog):**
```ts
const [authError, auth] = await authorization();
if (authError) throw authError;
if (!auth) throw new Exception("UNAUTHORIZED", 401, { message: "auth.unauthorized" });
```

**Phase 3 inversion (CONTEXT D-30 step 3 — `setLocale` is anonymous-friendly):**
```ts
const [authError, auth] = await authorization();
if (!authError && auth) {
    await db.Users.findOneAndUpdate({ uid: auth.user.uid }, { locale: data.locale });
}
// NO throw on no-session — anonymous users still get their cookie set.
```

The auth gate runs AFTER cookie write. This is deliberate (anonymous switcher must work).

---

### Safe Wrapper + Catch Block

**Source:** `src/modules/session/server/actions.ts:29-33` (the verbatim catch block).
**Apply to:** Every server action AND most server queries in `intl/server/`.

```ts
} catch (error) {
    if (Exception.isException(error)) throw error;
    logger.error("unexpected error in <descriptive>", error);
    throw new Exception();
}
```

**Why verbatim:** the safe() wrapper expects `Exception` throws; this catch normalizes everything else to a generic `INTERNAL_SERVER_ERROR/500` (which `safe.ts:90-100` then masks).

**Exception (RESEARCH Assumption A7):** `getLocale()` orchestrator is NOT wrapped in `safe()` — it composes already-safe-wrapped helpers and returns non-nullable. No try/catch needed.

---

### Logger Naming Convention

**Source:** `src/modules/session/server/actions.ts:12` (`new Logger("session/actions")`).
**Apply to:** Every file in `intl/` that needs logging.

```ts
const logger = new Logger("intl/actions");   // server/actions.ts
const logger = new Logger("intl/queries");   // server/queries.ts
```

**Convention (Phase 1 D-3):** `<module>/<file-without-extension>`. The slash separator distinguishes it from dot-separated i18n keys (which use `.`).

---

### Zod Message = i18n Key

**Source:** `src/modules/session/server/validator.ts:11-37` (every message in every schema).
**Apply to:** All validator zod schemas, including `SetLocaleBody`.

Concrete excerpt (analog line 12-14):
```ts
const emailField = z
    .string("auth.email.required")
    .transform((s) => s.toLowerCase().trim())
    .pipe(z.email("auth.email.required"));
```

Every zod constructor's first-arg string is an i18n key (dotted). Phase 3 follows: `z.enum(SUPPORTED_LOCALES, { message: "intl.locale.invalid" })`.

---

### `Exception` Construction Pattern

**Source:** `src/modules/session/server/actions.ts:24-25` (`signIn` wrong-credentials throw) + `src/services/safe.ts:97` (masked error key).
**Apply to:** Any new business-error throw in Phase 3.

```ts
throw new Exception("WRONG_CREDENTIALS", 401, { message: "auth.wrong_credentials" });
```

`details.message` is an i18n key. The frontend resolves via `useTranslations()` (RESEARCH § Pattern 6 + CONTEXT D-15 + D-49 — locale-invalid uses `"intl.locale.invalid"`).

**No new `ExceptionCode` entries needed in Phase 3** (CONTEXT § Specifics + RESEARCH § Project Constraints). Validation errors use existing `INVALID_REQUEST_BODY/400`.

---

### Module Barrel Re-Export

**Source:** `src/modules/database/index.ts:13-22` (post-Phase-2 cycle-fix-aware barrel).
**Apply to:** `src/modules/intl/index.ts` + `src/modules/intl/helpers/index.ts`.

**Helper sub-barrel template (`src/modules/database/helpers/index.ts:1` verbatim):**
```ts
export * from "./define-model";
```

**Module-level barrel:** Phase 3's `intl/index.ts` lists named exports explicitly (not `export *`) to expose only the public surface (CONTEXT D-21).

---

### JSDoc en Español

**Source:** Pervasive — `src/modules/database/types/common.ts:7-30`, `src/modules/database/users/model.ts:10-29`, `src/services/safe.ts:8-23`.
**Apply to:** Every new primitive/helper in Phase 3 where intent isn't derivable from name + type.

**Skip JSDoc** when the type already conveys meaning (CONVENTIONS.md). Example: `formatList(items: string[], locale: SupportedLocale)` — the 1-line `/** Une items en una lista locale-aware ("A, B y C" / "A, B, and C"). */` adds the example, which IS useful.

---

### Cross-Infra Import Authorization

**Source:** `eslint.config.mjs:19-27` (the boundaries config + first-match-wins note on line 27).
**Apply to:** The `database → intl/constants/locales` import (CONTEXT D-18) added by `users/model.ts` and `users/types.ts`.

The plugin's `boundaries/element-types` rule (line 48) allows `infra → infra`. Since `intl` is registered as `infra` on line 21 BEFORE the `domain` catch-all on line 27, the import passes lint.

**Verify:** Run `bun lint` after touching `users/types.ts` and `users/model.ts` — any `intl` import from a `domain` module should still fail (`tasks/foo` would lint-error if it imported from `intl`).

---

### Constants Derived from `APP_NAME`

**Source:** `src/constants/index.ts:3` (`SESSION_STORAGE = \`${APP_NAME}:auth:token\``).
**Apply to:** `LOCALE_COOKIE` (new line).

```ts
export const LOCALE_COOKIE = `${APP_NAME}:locale`;
```

**Why the precedent matters:** namespacing-by-app avoids cookie collisions when multiple Wolfden-derived apps share a domain (e.g., `staging.acme.com` + `prod.acme.com`). The `:` separator and `${APP_NAME}` prefix is the project-wide convention.

---

## No Analog Found

Files with no close match in the codebase. Planner should use **RESEARCH.md verified shapes** verbatim (these are pre-vetted against next-intl 4 + Next 16 docs).

| File | Role | Data Flow | Reason | RESEARCH source |
|------|------|-----------|--------|-----------------|
| `src/modules/intl/helpers/format-number.ts` | pure-helper | transform | First `Intl.NumberFormat` usage in template | RESEARCH § Pattern 8 + CONTEXT D-41 |
| `src/modules/intl/helpers/format-date.ts` | pure-helper | transform | First `Intl.DateTimeFormat` / `Intl.RelativeTimeFormat` usage | RESEARCH § Pattern 8 + CONTEXT D-42 + D-47 |
| `src/modules/intl/helpers/format-list.ts` | pure-helper | transform | First `Intl.ListFormat` usage | CONTEXT D-43 |
| `src/i18n/request.ts` | next-intl-config | request-response | next-intl plugin convention (default export, path-fixed); no precedent for `getRequestConfig` | RESEARCH § Example 2 verbatim |
| `messages/en.json` + `messages/es.json` | i18n-catalog | static | First JSON message catalogs in template | RESEARCH § Example 4 (skeleton) + CONTEXT D-36 |
| `src/modules/intl/client/locale-switcher.tsx` | client-component | event-driven | First interactive client component (existing only precedent is `<SessionProvider>` which is non-interactive) | RESEARCH § Pattern 6 verbatim |
| `src/modules/intl/helpers/accept-language.ts` | pure-helper | parse | First HTTP-header parser in template | RESEARCH § Pattern 2 (cross-checked ~30 LOC implementation) |

For these files, the planner must:
1. Copy the RESEARCH-verified shape verbatim.
2. Apply Phase 3 project conventions (kebab-case file, tabs/4-wide indent, named exports, JSDoc en español, `SupportedLocale` from `../types/locale`, etc.).
3. NOT invent new patterns — the verified shapes are pre-vetted.

---

## Metadata

**Analog search scope:** `src/`, `scripts/`, root config files (`next.config.ts`, `eslint.config.mjs`, `package.json`, `AGENTS.md`).
**Files scanned:** all 39 `.ts`/`.tsx` files under `src/` + 2 root configs + 1 root manifest + 2 docs.
**Key codebase analogs (rank-ordered by reuse-density in PATTERNS):**
1. `src/modules/session/server/actions.ts` (canonical `safe + Exception + Logger + validate` skeleton).
2. `src/modules/session/server/queries.ts` (server-query shape).
3. `src/modules/session/server/validator.ts` (zod-schema = i18n-key convention).
4. `src/modules/database/index.ts` + `src/modules/database/users/model.ts` (module barrel + schema-extension patterns).
5. `src/services/validate.ts` (in-place refactor target).
6. `src/app/layout.tsx` + `next.config.ts` + `eslint.config.mjs` (in-place modifications with self as analog).
7. `src/types/global.d.ts` (the global-augmentation file pattern that `intl.d.ts` mirrors).
8. `scripts/check-foundations.ts` (the smoke-test growth pattern).

**Pattern extraction date:** 2026-05-25.
