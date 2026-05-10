# Technology Stack

**Project:** template-next-wolfden (Next.js 16 opinionated template scaffold)
**Researched:** 2026-05-10
**Confidence:** HIGH on core libs verified via Context7 + official docs; MEDIUM on a couple of utility libs verified only via WebSearch (flagged inline).

> Scope: this document is **complementary**. The CONFIRMED stack (Next 16.2.6, React 19.2.4, Tailwind 4, Zustand 5, Zod 4, MongoDB+Mongoose, custom auth, next-intl, custom forms, custom UI primitives, Vitest+Playwright, Husky+lint-staged+commitlint, adapter pattern, kebab-case) is not re-litigated here. Only specific versions and integration-level adjacent libraries are proposed.

---

## Recommended Stack

### Core Framework (already pinned)

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `next` | `16.2.6` | App Router, server actions, server components, Turbopack default | Already pinned. Next 16 introduces `proxy.ts` (replacing `middleware.ts`, Node.js runtime only) and async `cookies()`/`headers()`/`params`. Requires Node.js **20.9+** and TypeScript **5.1+**. |
| `react` / `react-dom` | `19.2.4` | UI runtime | Already pinned. Required peer for Next 16. Includes `useEffectEvent`, `<Activity/>`, View Transitions. |
| `typescript` | `^5.9` | Lang | Already `^5` with `strict: true`. Pin a minor floor of `^5.9` to align with Next 16 (min 5.1) and next-intl 4 (min 5). |
| `tailwindcss` + `@tailwindcss/postcss` | `^4.2.4` | Styles (CSS-first) | Already pinned. v4 is CSS-first: no `tailwind.config.js`, everything via `@theme` in `globals.css`. |
| `zustand` | `^5.0.13` | Client state per module | Already pinned. Pattern `createStore` + Context. |
| `zod` | `^4.4.3` | Validation | Already pinned. Messages = i18n keys (Zod 4 native error map). |
| `bun` | latest | Package manager | Already adopted (`bun.lock`). |

### Database — MongoDB + Mongoose

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `mongoose` | `^8.23.1` (NOT `^9.x`) | ODM | Verified via Context7 (`/automattic/mongoose`) + official version-support page. **Choose v8 over v9 deliberately:** v8 receives full bug-fix support through 2026-02-01 (already past) but v9 (released 2025-11-21) introduces breaking changes that the existing mock-driven contract in `src/modules/database` is not yet validated against. Pin v8 for v1 stability; schedule v9 migration as a separate phase. Confidence MEDIUM on v9 maturity — flag for re-evaluation at v2. |
| `mongodb` | bundled by Mongoose | Driver | Do not install separately; Mongoose ships its peer. |

**Connection pattern (mandatory) — addresses Next 16 hot-reload "OverwriteModelError":**

Use a `globalThis`-cached connection **promise** (not a connection object) inside `src/modules/database/connection.ts`. This pattern is the Mongoose-official Next.js recommendation (`/automattic/mongoose` docs `nextjs.md`):

```ts
// src/modules/database/connection.ts
import mongoose from "mongoose";
import { MONGODB_URI } from "@/constants/enviroments";

type MongooseCache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };

const globalWithMongoose = globalThis as unknown as { _mongoose?: MongooseCache };
const cache: MongooseCache = globalWithMongoose._mongoose ?? { conn: null, promise: null };
if (!globalWithMongoose._mongoose) globalWithMongoose._mongoose = cache;

export async function connect() {
    if (cache.conn) return cache.conn;
    cache.promise ??= mongoose.connect(MONGODB_URI, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
    });
    cache.conn = await cache.promise;
    return cache.conn;
}
```

**Model registration pattern (mandatory):**

```ts
// src/modules/database/models/user.ts
import mongoose from "mongoose";
export const UserModel = mongoose.models.User ?? mongoose.model("User", UserSchema);
```

**Why both:** the `globalThis._mongoose` cache survives the dev hot-reload module re-evaluation; `mongoose.models.X ?? mongoose.model(...)` survives Mongoose's internal "already compiled" guard. Both are needed in App Router dev.

**Runtime declaration (mandatory):** server components/actions that touch Mongoose need `export const runtime = "nodejs";` at the top of route files. Mongoose is **not** Edge-compatible. This is also why Next 16's `proxy.ts` (Node runtime) is a non-issue, but never put DB access in `middleware.ts` (Edge, deprecated).

### Auth — Custom session cookie

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `@node-rs/argon2` | `^2.0.2` | Password hashing | **Choose `@node-rs/argon2` over `argon2` (ranisalt/node-argon2).** Both implement Argon2id; `@node-rs/argon2` ships prebuilt napi binaries (no `node-gyp`, no postinstall, ~476KB vs ~3.7MB), cross-compiles to Apple M1, and matches Bun's "no postinstall ideology" (the existing `package.json` already declares `ignoreScripts: true` and `trustedDependencies: ["sharp"]` — adding a non-prebuilt arg2 binding would force adding it to `trustedDependencies` too). Confidence HIGH on functional equivalence; MEDIUM on `@node-rs` long-tail maturity vs the more battle-tested ranisalt port (which is also fine if you prefer it — just add it to `trustedDependencies`). |
| `jose` | `^6.x` | JWT / JWE for the session cookie payload | Pure-ESM, zero-deps, runs on Node + Edge + Bun. Used by NextAuth internally, but we are not using NextAuth — we just want its primitives. Provides `EncryptJWT`/`jwtVerify` for sealing the session payload before storing in the HTTP-only cookie. Alternative: stateful sessions (store `sessionId` in cookie, lookup in Mongo). Recommendation: use **stateful sessions** (`sessionId` only in cookie, signed via `jose`'s `SignJWT`) for the v1 template — simpler revocation, no key rotation surprise, and matches the existing `getSession()` shape in `src/modules/session/server/queries`. |

**Why argon2id over bcrypt:**
- Argon2id is the [PHC](https://www.password-hashing.net/) winner and OWASP's current default recommendation for new projects (2025+).
- bcrypt is fine, but its 72-byte password truncation, lack of memory-hardness, and aging design make Argon2id the right pick for a template that will outlive a single project.
- Practical defaults from `@node-rs/argon2` (Argon2id, `memoryCost: 65536` KiB = 64 MiB, `timeCost: 3`, `parallelism: 4`) target ~150-300ms per hash — calibrate per deployment.

**Cookies API in Next 16 (verified via Context7 `/vercel/next.js`):**

```ts
// In a server action / route handler / server component
import { cookies } from "next/headers";

const cookieStore = await cookies();           // ⚠️ MUST await in Next 16
cookieStore.set("session", token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
});
```

Reading is identical: `(await cookies()).get("session")?.value`. The session cookie name should be derived from `SESSION_STORAGE` already in `src/constants/index.ts` (e.g. `"wolfden:auth:token"`).

### Internationalization

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `next-intl` | `^4.11.1` | i18n with App Router locale routing + zod error message resolution | Verified via Context7 (`/amannn/next-intl`) and GitHub releases. v4 dropped deprecated APIs (vs v3); v4.x is current. Works with Next 16's `proxy.ts` — just name the file `proxy.ts` (the codemod from Next 16 handles middleware → proxy if migrating, but greenfield template should start with `proxy.ts` directly). |

**Mandatory file layout:**

```
src/
├── proxy.ts                          # not middleware.ts (Next 16)
├── i18n/
│   ├── routing.ts                    # defineRouting({ locales, defaultLocale, localePrefix })
│   ├── request.ts                    # getRequestConfig — returns { locale, messages }
│   └── messages/
│       ├── en.json
│       └── es.json
└── app/
    └── [locale]/
        ├── layout.tsx
        └── page.tsx
```

**Zod i18n integration (verified pattern from `/amannn/next-intl`):**

Schemas keep storing keys (`z.email("auth.email.required")`). At validation time, `validate()` in `src/services/validate.ts` should resolve those keys via `getTranslations()` from `next-intl/server` and feed them through Zod 4's `error` context callback:

```ts
// src/services/validate.ts (sketch)
import { getTranslations } from "next-intl/server";

export async function validate<T extends z.ZodType>(schema: T, data: unknown) {
    const t = await getTranslations();
    const result = await schema.safeParseAsync(data, {
        error: (issue) => (issue.message ? t(issue.message as never) : undefined),
    });
    // ... existing tuple return
}
```

This keeps the "messages are i18n keys" rule intact and centralises resolution in one place.

### Styles / Theming

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `tailwindcss` + `@tailwindcss/postcss` | `^4.2.x` | Already pinned | — |
| `tailwind-merge` | `^3.x` | Resolve conflicting Tailwind class names in the `cn()` helper | **v3 is the Tailwind v4-compatible line.** v2.6.0 was the last for Tailwind v3. Confidence HIGH (verified via the `tailwind-merge` repo discussion). |
| `clsx` | `^2.1.x` | Conditional class composition | Tiny (~234 bytes), zero deps, paired with `tailwind-merge` in the canonical `cn()` helper. |

**`cn()` helper (mandatory, lives in `src/services/cn.ts` or `src/components/utils.ts`):**

```ts
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
```

**Explicitly NOT recommended:**
- `class-variance-authority` (cva) — overlaps with what custom UI primitives can express directly via discriminated unions on the component's `variant` / `tone` / `size` props. Since the project rejects shadcn (which is cva's main client) and prefers full control, cva adds an indirection without saving meaningful code. If multiple primitives end up duplicating variant logic, build a tiny in-house helper (`src/components/variants.ts`) instead of pulling in cva.
- `tailwind-variants` — same reasoning as cva.

**Tailwind 4 dark mode pattern (verified via official docs):**

By default v4 reads `prefers-color-scheme` automatically. For "manual override + system fallback" (the standard pattern this template needs), override the `dark` variant once in `globals.css`:

```css
/* src/app/globals.css */
@import "tailwindcss";

/* Manual override via [data-theme="dark"] on <html>; fallback to system */
@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));

@theme {
    --color-bg: oklch(98% 0 0);
    --color-fg: oklch(20% 0 0);
    /* ... semantic tokens ... */
}

@layer base {
    :root { color-scheme: light; }
    [data-theme="dark"] {
        color-scheme: dark;
        --color-bg: oklch(15% 0 0);
        --color-fg: oklch(95% 0 0);
    }
    @media (prefers-color-scheme: dark) {
        :root:not([data-theme="light"]) {
            color-scheme: dark;
            --color-bg: oklch(15% 0 0);
            --color-fg: oklch(95% 0 0);
        }
    }
}
```

Pair with a small `useTheme()` hook in `src/hooks/` that toggles `<html data-theme="…">` and persists to `localStorage`. **Do not** pull in `next-themes` — adds a dep for ~50 LOC the template can own.

### Toasts / notifications

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `sonner` | `^2.0.7` | Toast primitive used by `useToast` hook | Best-in-class headless toast for React 19. Unstyled enough that variants can be remapped to the project's CSS tokens. Mount `<Toaster />` once in root layout. Confidence MEDIUM — alternative is to roll a tiny custom toast queue with Zustand (consistent with the "own your primitives" philosophy). Recommendation: **start with sonner** and own only the wrapper hook (`useToast` in `src/hooks/use-toast.ts`); if the template later wants zero external UI deps, the wrapper makes swap-out trivial. |

### Testing

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `vitest` | `^4.1.5` | Unit + integration tests for `safe()`, validators, services, stores | v4 is current as of 2026-05. Vite 6 / React 19 compatible. |
| `@vitejs/plugin-react` | `^5.x` | Vitest React 19 plugin | Required for JSX + Fast Refresh in tests. |
| `@vitest/coverage-v8` | `^4.1.x` | Coverage reporter | Built-in V8 coverage, no extra deps. |
| `jsdom` | `^25.x` | DOM environment for component-level unit tests | Standard pick for Vitest unit tests of React components. |
| `@testing-library/react` | `^16.x` | RTL with React 19 support | v16 added React 19 support. |
| `@testing-library/dom` | `^10.x` | Peer of RTL | — |
| `@testing-library/user-event` | `^14.x` | User interaction simulation | — |
| `vite-tsconfig-paths` | `^5.x` | Resolve `@/*` alias inside Vitest | **Required.** Vitest does not honour `tsconfig.json` paths by default. |
| `@playwright/test` | `^1.59.1` | E2E (sign-in flow as the reference) | Latest as of 2026-05. |

**Caveats (verified via Next.js official Vitest guide):**
- Vitest cannot execute **async Server Components**. Cover them with Playwright instead. Sync server components and all client components work in Vitest with `environment: "jsdom"`.
- Playwright `webServer` should point to `bun dev` (or `bun start` against a production build for CI) with `reuseExistingServer: !process.env.CI` and `baseURL: "http://localhost:3000"`.

**`vitest.config.mts` skeleton:**

```ts
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
    plugins: [tsconfigPaths(), react()],
    test: {
        environment: "jsdom",
        globals: true,
        setupFiles: ["./vitest.setup.ts"],
    },
});
```

### DevX — Git hooks / commits / format

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `husky` | `^9.1.7` | Git hooks | v9 is the modern install pattern (NOT v8 / NOT v4). Init with `bunx husky init`. v9 install drops the JSON-based `.huskyrc` and writes plain shell hooks under `.husky/`. |
| `lint-staged` | `^17.0.3` | Run ESLint + Prettier only on staged files | Latest as of 2026-05. |
| `@commitlint/cli` | `^20.5.3` | Enforce conventional commits | v20 requires Node 18+; aligns with our Node 20+ floor. |
| `@commitlint/config-conventional` | `^20.x` | Shared config | — |

**Required `package.json` additions:**

```jsonc
{
    "scripts": {
        "prepare": "husky"
    },
    "lint-staged": {
        "*.{ts,tsx}": ["eslint --fix --cache", "prettier --write"],
        "*.{css,json,md}": ["prettier --write"]
    }
}
```

**`.husky/pre-commit`:**
```bash
bunx lint-staged
```

**`.husky/commit-msg`:**
```bash
bunx --no -- commitlint --edit "$1"
```

**`commitlint.config.cjs`:**
```js
module.exports = {
    extends: ["@commitlint/config-conventional"],
    rules: {
        "type-enum": [
            2,
            "always",
            ["feat", "fix", "chore", "docs", "refactor", "test", "style", "perf", "ci", "build", "revert"],
        ],
    },
};
```

### Adapters (no concrete vendor in v1)

| Adapter | Interface to define | Mock impl for dev |
|---------|---------------------|-------------------|
| `EmailService` | `send({ to, subject, template, vars }) → Promise<void>` | Logs to `Logger("email/mock")` in dev. |
| `UploadService` | `upload({ file, key }) → Promise<{ url }>` | Returns a local fake URL (`/tmp/<key>`) in dev. |
| `ErrorTracker` | `capture(error: Exception, ctx?) → void` | Hooked into `Logger.error` and `Exception` constructor; default impl is no-op outside dev. |

These live as TypeScript interfaces in `src/services/<adapter>.ts` and are wired from `src/constants` (or a future `src/adapters/`). No vendor SDK lands in `package.json` for v1.

---

## Alternatives Considered (and rejected for v1)

| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| Password hashing | `@node-rs/argon2` | `argon2` (ranisalt) | Forces `node-gyp` postinstall — clashes with Bun + `ignoreScripts: true`. Equivalent security. |
| Password hashing | `@node-rs/argon2` | `bcryptjs` / `bcrypt` | bcrypt's 72-byte truncation and no memory-hardness make it the wrong default for new projects in 2026. |
| Session cookie | `jose` (signing) | iron-session / cookie-session libs | Adds a vendor abstraction; `jose` is a primitive — fits "own your auth" philosophy. |
| Variant API | Custom in-house helper | `class-variance-authority` (cva) | cva exists mostly to feed shadcn — we reject shadcn, so cva loses its reason to be. |
| Toast | `sonner` (thin wrapper) | `react-hot-toast`, `react-toastify`, custom | sonner is unstyled, headless, React 19-ready. Wrap behind `useToast` for swap-out. |
| Headless primitives (popover/dialog/sheet) | Build in-house | `radix-ui/*`, `react-aria-components` | Decision deferred to the UI-primitives phase per `PROJECT.md`. If the team relaxes "no external UI" later, `react-aria-components` is the most accessibility-rigorous option compatible with React 19 + Tailwind 4. |
| Theme manager | Custom `useTheme` hook | `next-themes` | ~50 LOC; not worth a dep. |
| i18n date/number | `Intl.DateTimeFormat` + `Intl.NumberFormat` (built-in) | `@internationalized/date`, `date-fns`, `dayjs` | next-intl already wraps `Intl.*`. Add a date lib only if/when a screen needs calendar math (deferred to product phase). |
| ODM | Mongoose 8 | Mongoose 9 | v9 is new (Nov 2025), has breaking changes, low template-level validation surface. Reassess in v2. |
| ODM | Mongoose 8 | Drizzle / Prisma | Out of scope per `PROJECT.md`. |
| Auth | Custom (cookie + argon2id + jose) | NextAuth / Lucia / Better-Auth | Out of scope per `PROJECT.md` (vendor lock-in concern). |
| Forms | Custom Zustand-based | react-hook-form, formik | Out of scope per `PROJECT.md`. |

---

## Installation

```bash
# Core runtime deps (additions to what's already installed)
bun add mongoose@^8.23.1
bun add @node-rs/argon2@^2.0.2
bun add jose@^6.0.0
bun add next-intl@^4.11.1
bun add clsx@^2.1.1 tailwind-merge@^3.3.0
bun add sonner@^2.0.7

# Dev deps — testing
bun add -D vitest@^4.1.5 @vitest/coverage-v8@^4.1.5
bun add -D @vitejs/plugin-react@^5.0.0
bun add -D jsdom@^25.0.0
bun add -D @testing-library/react@^16.1.0 @testing-library/dom@^10.4.0 @testing-library/user-event@^14.5.2
bun add -D vite-tsconfig-paths@^5.1.4
bun add -D @playwright/test@^1.59.1

# Dev deps — git hygiene
bun add -D husky@^9.1.7 lint-staged@^17.0.3
bun add -D @commitlint/cli@^20.5.3 @commitlint/config-conventional@^20.0.0

# Init husky once
bunx husky init

# Install Playwright browsers (one-off, per dev machine / CI)
bunx playwright install --with-deps
```

Pin minor floors generously (`^`) but avoid `latest` in CI — record exact resolutions in `bun.lock`.

---

## Compatibility Notes (Next 16 + React 19 specific gotchas)

| Surface | Gotcha | Resolution |
|---------|--------|------------|
| `cookies()`, `headers()`, `draftMode()` | Now **async** — must `await`. | Update `src/modules/session/server/queries.ts` accordingly. |
| `params`, `searchParams` props | Now **async** — must `await`. | Pages that read params must declare `params: Promise<...>` and await. |
| `middleware.ts` | Deprecated; Edge runtime only; will be removed. | Use `proxy.ts` at `src/proxy.ts`. Node runtime. **No DB access** in middleware (still applies). |
| Mongoose in route handlers / server components | Edge-incompatible. | `export const runtime = "nodejs";` on every route that touches the DB layer (or rely on the default Node runtime — but be explicit in the template's example routes). |
| Vitest + async Server Components | Unsupported. | Cover async server components with Playwright; cover sync server + all client components with Vitest. |
| `next/image` local `src` with query strings | Now requires `images.localPatterns`. | Document in `next.config.ts` only if the template ships such images. |
| ESLint flat config | `@next/eslint-plugin-next` defaults to flat. | Already aligned in `eslint.config.mjs`. |
| React Compiler | Stable in Next 16; already enabled. | Keep `babel-plugin-react-compiler@latest`. Compile times slightly higher — accepted trade-off. |

---

## Sources

**Context7 (HIGH confidence):**
- `/vercel/next.js` — cookies API, authentication patterns, App Router server actions
- `/automattic/mongoose` — Next.js connection pattern, dev hot-reload model registration
- `/amannn/next-intl` — App Router setup, zod error map integration, `proxy.ts` rename
- `/ranisalt/node-argon2` — Argon2id defaults, parameter recommendations

**Official docs (HIGH confidence):**
- [Next.js 16 release blog](https://nextjs.org/blog/next-16) — Node 20.9+, async cookies, proxy.ts
- [Next.js 16 upgrade guide](https://nextjs.org/docs/app/guides/upgrading/version-16) — Breaking changes
- [Mongoose Version Support](https://mongoosejs.com/docs/version-support.html) — v8 → v9 timeline
- [Mongoose Next.js guide](https://mongoosejs.com/docs/nextjs.html) — Connection caching
- [next-intl Proxy/Middleware docs](https://next-intl.dev/docs/routing/middleware) — Next 16 rename
- [Tailwind v4 Dark Mode docs](https://tailwindcss.com/docs/dark-mode) — `@custom-variant`, CSS vars
- [Next.js Vitest guide](https://nextjs.org/docs/app/guides/testing/vitest) — async server components limitation
- [Playwright webServer config](https://playwright.dev/docs/test-webserver) — baseURL pattern

**WebSearch verified (MEDIUM confidence — corroborated by ≥2 sources):**
- [tailwind-merge v3 / Tailwind v4 support](https://github.com/dcastil/tailwind-merge/discussions/468)
- [Husky v9 install pattern](https://typicode.github.io/husky/)
- [@commitlint/cli 20.x latest](https://www.npmjs.com/package/@commitlint/cli)
- [Vitest 4.1.5 latest](https://www.npmjs.com/package/vitest)
- [Playwright 1.59.1 latest](https://www.npmjs.com/package/@playwright/test)
- [next-intl 4.11.1 latest](https://github.com/amannn/next-intl/releases)
- [sonner 2.0.7](https://www.npmjs.com/package/sonner)
- [@node-rs/argon2 vs ranisalt](https://npm-compare.com/@node-rs/argon2,argon2)
- [Argon2 vs bcrypt 2025+ recommendation](https://guptadeepak.com/the-complete-guide-to-password-hashing-argon2-vs-bcrypt-vs-scrypt-vs-pbkdf2-2026/)
- [jose library overview](https://www.npmjs.com/package/jose)
