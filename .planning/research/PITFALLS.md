# Domain Pitfalls

**Domain:** Opinionated Next.js 16 template scaffold (Next 16.2.6 + React 19.2.4 + React Compiler + Mongoose + custom auth + next-intl + Tailwind 4 + Zustand 5 + Zod 4 + Bun + Vitest + Playwright + Husky 9)
**Researched:** 2026-05-10
**Overall confidence:** HIGH (most claims verified against Next.js, Tailwind, Mongoose, Husky, and React Compiler official docs / GitHub issues from 2025-2026)

> Every pitfall below is **specific to this stack as committed**. Generic "Next.js best practices from 2022" are excluded. Items already documented in `.planning/codebase/CONCERNS.md` are referenced rather than duplicated.

---

## Critical Pitfalls

### Pitfall 1: `declare enum ExceptionCode` has no runtime emit — Exception helpers silently misbehave
**Severity:** Critical
**Phase:** Foundations / Services-hardening (before any code is built on top of `Exception`)

**What goes wrong:** `src/types/global.d.ts` declares `ExceptionCode` with `declare enum`. TypeScript's `declare enum` produces **only a type, never a runtime value**. The lookups in `src/services/exception.ts:26, 39` (`ExceptionCode[error.code as keyof typeof ExceptionCode]`) execute at runtime against an identifier that does not exist. The expression evaluates to `undefined` for every code, so:
- `Exception.isException(error)` returns `false` for legitimately well-formed primitives that happen to come through `Exception.from()` round-trips.
- `Exception.from()` falls through its happy path and may construct a generic `Exception` instead of preserving the original code.

The bug is currently *latent* because (a) `Exception` instances are checked via `instanceof Exception` first, (b) nothing in the template throws non-`Exception` errors that carry a `code` field. As soon as a server action throws across a serialization boundary (Next 16 serializes server-action errors via `digest`, then re-throws on the client), or as soon as a real auth backend produces error shapes with `code`, the bug surfaces.

**Why it happens:** Conflating `enum` (real value + type) with `declare enum` (ambient type only). `.d.ts` files cannot emit runtime code — that is their whole purpose.

**Consequences:** Every error path in the app misclassifies foreign errors. The single most-used primitive (`safe`) inherits the bug because it calls `Exception.from()` on caught values. Silently incorrect behaviour, no compile-time signal, no test today.

**Prevention strategy (specific):**
1. Move `ExceptionCode` from `src/types/global.d.ts` to a regular `.ts` file (e.g., `src/services/exception-codes.ts`) and export a real `enum` or — better, more JSON-stable and minification-safe — a `const` object plus a derived union type:
   ```ts
   export const EXCEPTION_CODES = {
       UNAUTHORIZED: "UNAUTHORIZED",
       INVALID_REQUEST_BODY: "INVALID_REQUEST_BODY",
       INTERNAL_SERVER_ERROR: "INTERNAL_SERVER_ERROR",
       WRONG_CREDENTIALS: "WRONG_CREDENTIALS",
       USER_EXISTS: "USER_EXISTS",
       USER_NOT_FOUND: "USER_NOT_FOUND",
       // ...
   } as const;
   export type ExceptionCode = keyof typeof EXCEPTION_CODES;
   ```
2. Replace the `ExceptionCode[…]` lookup in `Exception.from` / `Exception.isException` with `EXCEPTION_CODES.hasOwnProperty(code)` or `code in EXCEPTION_CODES`.
3. Keep the global `ExceptionCode` type re-export in `global.d.ts` if AGENTS.md's "no import necessary" contract is sacred — but the **value** must live in a `.ts` file.
4. Add Vitest coverage as soon as the test phase lands: `Exception.isException(null)`, `Exception.isException({ code: "USER_NOT_FOUND" })`, `Exception.isException(new Exception("UNAUTHORIZED"))`, etc.

**Detection:**
- Write a smoke test that throws `{ code: "USER_NOT_FOUND", status: 404, details: {} }` (a plain primitive) and asserts `Exception.isException(thrown) === true`. Today it returns `false`.
- Run `node -e "require('./.next/server/...exception.js')"` and inspect: `ExceptionCode` will be undefined in the bundle.

**References:**
- `.planning/codebase/CONCERNS.md` "Fragile Areas → Exception.from / Exception.isException…"
- [TypeScript Handbook — Enums](https://www.typescriptlang.org/docs/handbook/enums.html)
- [esbuild issue #4394 — declare enum runtime semantics](https://github.com/evanw/esbuild/issues/4394) (bundler-specific symptom of the same root cause)

---

### Pitfall 2: Custom auth must work in **Node.js runtime only** — Argon2 breaks edge/proxy.ts
**Severity:** Critical
**Phase:** Session / auth real (the moment argon2 lands)

**What goes wrong:** The template plans argon2 (or bcrypt) for password hashing. Both are **native addons** (use `binding.gyp`). In Next.js 16 there are three runtimes where native bindings matter:
- **Node.js runtime** (server actions, route handlers without `runtime = "edge"`) — works if `sharp`/argon2 builds resolve at install time.
- **Edge runtime** (V8-isolate workers used by old `middleware.ts`) — **no native modules at all**. Anything importing `argon2` or `@node-rs/argon2` in a file the edge bundler reaches will fail to build.
- **`proxy.ts`** (Next 16 replaces `middleware.ts` — see Pitfall 6) — declared as Node.js runtime only, so argon2 *could* live here, but old middleware imports must not.

There is a second axis: **Bun**. Bun does not run `binding.gyp` install scripts. `npm install argon2` under Bun fails or installs without prebuilt binaries; `@node-rs/argon2` ships prebuilt binaries via napi-rs but each platform has its own package. On Vercel's build environment (Linux x64), the platform-specific prebuild may not be in the `bun.lock` if the project was locked on macOS arm64.

**Why it happens:** Native modules require per-platform binaries. Bun deliberately disables install scripts (the template already does — `package.json` `ignoreScripts: ["sharp", "unrs-resolver"]`). Edge runtime is a stripped V8 isolate without Node APIs.

**Consequences:**
- "Cannot find module @node-rs/argon2-linux-x64-gnu" at build or runtime.
- Edge auth checks silently fail or never deploy.
- Worse: a development install on macOS arm64 succeeds, production Linux build fails, only caught at deploy.

**Prevention strategy (specific):**
1. **Pick one hash library and commit to Node-runtime everywhere it imports.** Recommended order:
   - **`Bun.password`** if-and-only-if the project commits to Bun as the *runtime*, not just the package manager. Templates are usually deployed via `next build` → `next start` → Node, so this does NOT apply by default.
   - **`@node-rs/argon2`** with the right platform prebuilds in `optionalDependencies` (napi-rs auto-resolves on install).
   - **`argon2` (`ranisalt/node-argon2`)** as fallback. Requires un-ignoring its install script — adjust `package.json` `ignoreScripts`.
2. **Never import the hash library from anything that ends up in the edge bundle.** Concretely:
   - All hash calls live in `src/modules/session/server/*` and are only imported by server actions / queries.
   - Do **not** import from `proxy.ts` (was `middleware.ts`). Auth gate in `proxy.ts` must verify a signed cookie (e.g., `jose`'s `jwtVerify` — works in edge) or just check presence and delegate the heavy verification to server components.
3. **Document Bun-version + Linux-prebuild compatibility** in README. Add a CI matrix step that runs `bun install --frozen-lockfile` on Ubuntu and asserts the hash library loads (`bun -e 'await import("@node-rs/argon2")'`).
4. If the project ever needs to verify a password from `proxy.ts` (unusual), use a session token strategy that verifies a *signature* in edge and verifies the *password* only in the Node-runtime sign-in action.

**Detection:**
- CI step: install on Linux + `bun --bun ./scripts/load-hash.ts` smoke.
- Build warning: any `proxy.ts` (or file imported by it) that touches the hash library will surface as an edge-incompatible import in `next build` output.

**References:**
- [Argon2 on Vercel — vercel/next.js discussion #65978](https://github.com/vercel/next.js/discussions/65978)
- [Bun argon2 native addon issue #2022](https://github.com/oven-sh/bun/issues/2022)
- [Bun compatibility 2026](https://www.alexcloudstar.com/blog/bun-compatibility-2026-npm-nodejs-nextjs/)

---

### Pitfall 3: Mongoose model double-registration on Next dev HMR (`OverwriteModelError`)
**Severity:** Critical (in development; mostly invisible in production)
**Phase:** Database module (Mongoose swap)

**What goes wrong:** Mongoose stores compiled models on a module-level registry. Next.js dev hot-reload re-executes the module that calls `mongoose.model("User", schema)`. The second call throws `OverwriteModelError: Cannot overwrite \`User\` model once compiled`. The dev server crashes or surfaces a 500 on every other request.

**Why it happens:** HMR re-imports the file; Mongoose's idempotency check (`mongoose.models.User`) is not used by default; the global registry is process-wide but the model identity changes each reload, breaking equality.

**Consequences:** Every dev session burns 1-3 hours the first time the engineer hits it. False signal that "Mongoose is broken" — actually it's the registration pattern.

**Prevention strategy (specific):**
1. **Single canonical registration helper** in `src/modules/database/`:
   ```ts
   // src/modules/database/utils/define-model.ts
   import mongoose, { Model, Schema } from "mongoose";

   export function defineModel<T>(name: string, schema: Schema<T>): Model<T> {
       return (mongoose.models[name] as Model<T>) || mongoose.model<T>(name, schema);
   }
   ```
2. **Every model file uses `defineModel`, never `mongoose.model` directly.** Enforce via lint rule (`no-restricted-imports` blocking `mongoose.model` outside the helper) or ESLint custom rule once the project grows.
3. **Cache the connection on `globalThis` for the same reason.** Standard pattern:
   ```ts
   // src/modules/database/connect.ts
   const cached = (globalThis as any).__mongoose ??= { conn: null, promise: null };
   ```
4. **In TypeScript-strict, type the global** to avoid `any`:
   ```ts
   // src/types/global.d.ts
   declare global {
       var __mongoose: { conn: Mongoose | null; promise: Promise<Mongoose> | null } | undefined;
   }
   ```

**Detection:**
- Run `bun dev`, edit any unrelated `.tsx`, refresh the page. If `OverwriteModelError` appears in the console: the helper is missing or bypassed somewhere.

**References:**
- [vercel/next.js issue #53635 — Next 13 + Mongoose OverwriteModelError](https://github.com/vercel/next.js/issues/53635)
- [Mongoose v9 with Next.js — official docs](https://mongoosejs.com/docs/nextjs.html)

---

### Pitfall 4: Mongoose connection storms in serverless production
**Severity:** Critical
**Phase:** Database module (Mongoose swap), validated by smoke test before Phase complete

**What goes wrong:** Each Vercel/Lambda cold start creates a fresh Node process and a fresh Mongoose connection. Under burst traffic, dozens of connections open simultaneously, each holding 5-100 Atlas pool slots. Atlas free tier caps at 500 connections; M10/M20 caps at 1500/3000. Within minutes you get `MongooseServerSelectionError: connect ECONNREFUSED` and Atlas auto-throttles.

**Why it happens:** Default Mongoose `mongoose.connect()` opens a fresh pool every call. Serverless cold-start frequency × per-instance pool size > Atlas connection cap.

**Consequences:** Production outages under traffic spikes. The dev environment never reproduces this — it has one connection.

**Prevention strategy (specific):**
1. Use the **global-cached-promise** pattern (industry-standard, documented by Mongoose). One connection per warm Lambda; reused across invocations:
   ```ts
   // src/modules/database/connect.ts
   import mongoose from "mongoose";
   import { MONGODB_URI } from "@/constants/enviroments";

   const cached = (globalThis as any).__mongoose ??= { conn: null, promise: null };

   export async function connect() {
       if (cached.conn) return cached.conn;
       if (!cached.promise) {
           cached.promise = mongoose.connect(MONGODB_URI, {
               bufferCommands: false, // fail fast instead of queueing
               maxPoolSize: 10,        // per-Lambda pool ceiling
               serverSelectionTimeoutMS: 5_000,
           });
       }
       cached.conn = await cached.promise;
       return cached.conn;
   }
   ```
2. **Call `connect()` at the top of every server action / query** that hits the DB. Wrap it inside the `safe()` body, before the auth gate's DB call.
3. **Set `bufferCommands: false`** — otherwise Mongoose queues operations during connection and silently delays errors.
4. **`maxPoolSize: 10`** is a sensible serverless ceiling; the Atlas connection budget is the dominant constraint. Tune by `connections-per-instance × max-concurrent-instances ≤ Atlas-cap × 0.7`.
5. **Allowlist `0.0.0.0/0`** in Atlas Network Access for Vercel deployments (Vercel functions run from dynamic IPs).
6. **Smoke test before declaring the phase done**: run `autocannon -c 50 -d 30 http://localhost:3000/api/health` against a route that hits the DB. Verify no connection-leak warnings in logs.

**Detection:**
- Atlas dashboard: "Connections" graph; warn if > 50% of cap under normal load.
- Mongoose connection events: log `connected`, `disconnected`, `reconnected` counts per Lambda lifetime; > 1 connect-per-Lambda-warmth = leak.

**References:**
- [Mongoose v9 Using Mongoose with Next.js](https://mongoosejs.com/docs/nextjs.html)
- [vercel/community discussion #424 — cached mongoose connections](https://github.com/vercel/community/discussions/424)
- [MongoDB Atlas + Vercel integration](https://www.mongodb.com/developer/languages/javascript/integrate-mongodb-vercel-functions-serverless-experience/)

---

### Pitfall 5: Mongoose `Document` → server-action client boundary serializes to opaque JSON
**Severity:** Critical (until `lean()` is the default)
**Phase:** Database module (immediately, alongside Mongoose swap) — affects every server action that returns DB data

**What goes wrong:** A query like `await User.findOne({ email })` returns a hydrated Mongoose `Document`. Next.js server actions serialize return values to send to the client. The Document's prototype, internal change-tracking state, and getters are stripped — the client receives a partially-serialized object that may include `__v`, `_id` (as `ObjectId`-wrapped), and `password`. The template's `serialize()` helper strips `_id`/`__v`/`password` but it operates on **plain objects**; Mongoose documents are not plain — `Object.keys(doc)` returns surprising results because of getters and proxies.

Worse: `ObjectId` serializes via Next's flight serializer in a non-obvious shape; `Date` instances do go through but only if the Document was hydrated (lean docs already serialize dates as Dates, hydrated docs go through Document's `toJSON`).

**Why it happens:** Mongoose Document is a class with internal state. `safe()` calls `serialize()` on whatever the action returns; `serialize()` assumes plain objects.

**Consequences:**
- Password leakage (the `password` key may survive `serialize` if it lives behind a getter rather than as a plain enumerable key).
- `_id` arrives as `{ buffer: { ... } }` instead of `"507f1f77bcf86cd799439011"`.
- Date fields arrive as strings that look right but break `.toISOString()` on the client because they've already been serialized once.

**Prevention strategy (specific):**
1. **`.lean()` everywhere reads happen.** Mongoose's `.lean()` returns POJOs — 2-5x faster, no Document overhead, naturally serializable. Use this as the default for read paths in server actions; reserve hydrated docs for save/update flows.
   ```ts
   const user = await User.findOne({ email }).lean<DBUser>();
   ```
2. **Tighten `serialize()`** to handle `ObjectId` explicitly:
   ```ts
   import { Types } from "mongoose";
   if (value instanceof Types.ObjectId) return value.toString();
   ```
3. **Always call `serialize()` before returning across the server-action boundary.** `safe()` already does this — verify the contract holds after the Mongoose swap.
4. **Add a Vitest case** that asserts `serialize(await User.findOne({...}).lean())` produces no `_id`, no `password`, and dates as ISO strings.
5. **Set `toJSON` transform** on every schema as a belt-and-braces defense:
   ```ts
   schema.set("toJSON", {
       transform: (_, ret) => {
           delete ret.password;
           delete ret.__v;
           ret.id = ret._id?.toString();
           delete ret._id;
           return ret;
       },
   });
   ```

**Detection:**
- Open a browser, sign in, inspect the network response of `signIn`. The payload must not include `password`, `_id` (as raw), or `__v`.
- Vitest serialization test (see above).

**References:**
- [Mongoose Faster Queries With Lean](https://mongoosejs.com/docs/tutorials/lean.html)
- `src/services/serialize.ts:16-49` (current implementation — see `.planning/codebase/CONCERNS.md` "serialize() is recursive without cycle protection")

---

### Pitfall 6: Confusing `middleware.ts` with Next 16 `proxy.ts` (and porting old patterns)
**Severity:** Critical (will break new code based on training-data assumptions)
**Phase:** Session / auth real (anything using the request-time gate)

**What goes wrong:** Next 16 renamed the `middleware.ts` file convention to `proxy.ts`. The function name changes from `middleware` to `proxy`. The runtime changes too: `proxy.ts` is **Node.js-only** (no edge runtime, no `runtime = "edge"` opt-in). The legacy `middleware.ts` is deprecated but still works on the edge runtime — it will be removed in a future major.

LLM training data still proposes `middleware.ts` with edge runtime. Mixing both leads to:
- Two files matching, undefined precedence.
- Code that imports `@node-rs/argon2` from `middleware.ts` (edge) and silently bundles a broken file.
- Auth checks that rely on Node APIs (`crypto.randomUUID`, native bindings) failing at the edge.

**Why it happens:** Naming change in a major release; older docs still rank in search; LLMs propose the legacy pattern.

**Consequences:** Build-time edge bundler errors, deploy-time runtime errors, or — worst case — auth checks that pass in dev but fail in production.

**Prevention strategy (specific):**
1. **Use `proxy.ts` from day one.** Place it at the repo root (next to `package.json`) or `src/proxy.ts` per Next 16 conventions. Export `proxy` not `middleware`.
2. **Document in AGENTS.md** that anything that previously read "use middleware to do X" now reads "use proxy.ts (Node runtime)".
3. **Run the Next 16 codemod** in CI to surface accidental `middleware.ts` regressions: `npx @next/codemod@latest upgrade`.
4. **For the template's auth gate**, the recommended split is:
   - `proxy.ts` reads the session cookie, verifies a JWT signature (cheap), redirects to `/sign-in` if missing/invalid. Uses `jose` (pure JS, edge-safe — but proxy is now Node anyway).
   - `authorization()` in `src/modules/session/server/queries.ts` does the full DB lookup. Called from server actions.
   - Never put DB queries in `proxy.ts` — request latency tax on every navigation.

**Detection:**
- `next build` warning: "middleware.ts is deprecated; please use proxy.ts".
- File listing: `ls *.ts proxy.ts src/proxy.ts middleware.ts src/middleware.ts 2>&1 | grep -v "No such"` — only one should exist.

**References:**
- [Next.js 16 — Renaming Middleware to Proxy](https://nextjs.org/docs/messages/middleware-to-proxy)
- [Next.js 16 release blog](https://nextjs.org/blog/next-16)
- [proxy.js file conventions](https://nextjs.org/docs/app/api-reference/file-conventions/proxy)

---

### Pitfall 7: All request-time APIs are async in Next 16 — `cookies()`, `headers()`, `params`, `searchParams`
**Severity:** Critical (codebase-wide breakage if old patterns slip in)
**Phase:** Foundations / Next 16 hygiene (every phase that writes server code)

**What goes wrong:** Next 15 introduced async `cookies()`, `headers()`, `params`, `searchParams`, `draftMode()` with a temporary sync-compat shim. **Next 16 removed the shim.** Any code that does `const c = cookies()` (sync) silently returns a Promise that gets used as an object — accesses like `c.get("session")` return `undefined`. Worse: TypeScript strict catches some of these (return type is `Promise<…>`) but in `.tsx` JSX with type widening, the bug slips through.

**Why it happens:** PPR (Partial Prerendering) and streaming require request data to suspend; sync APIs broke the model.

**Consequences:** Auth gate in `authorization()` reads `cookies()` synchronously → token is `undefined` → user is always logged out, but the action returns "success" because no error was thrown.

**Prevention strategy (specific):**
1. **Every call to request-time API uses `await`**:
   ```ts
   const cookieStore = await cookies();
   const token = cookieStore.get("session")?.value;
   ```
2. **Pages, layouts, route handlers awaiting params/searchParams**:
   ```ts
   export default async function Page({ params }: PageProps<"/...">) {
       const { id } = await params;
   }
   ```
3. **Run the Next 16 codemod** during the foundations phase: `npx @next/codemod@latest next-async-request-api`.
4. **Enforce via ESLint** with `eslint-plugin-react-hooks` and Next's own `next/no-sync-cookies` rule (verify availability in `eslint-config-next@16.2.6`).
5. **In `proxy.ts`** (Node runtime), `cookies()` is still sync via `req.cookies` (NextRequest object) — different API, do not confuse with `next/headers`.

**Detection:**
- Type errors like "Property 'get' does not exist on type 'Promise<ReadonlyRequestCookies>'".
- Runtime: `cookies().get` is `undefined`, surfaces as `TypeError`.

**References:**
- [Upgrading to Next 16 — async request APIs](https://nextjs.org/docs/app/guides/upgrading/version-16)
- [Next.js cookies() API reference](https://nextjs.org/docs/app/api-reference/functions/cookies)
- [next-prerender-sync-headers error](https://nextjs.org/docs/messages/next-prerender-sync-headers)

---

## High-Severity Pitfalls

### Pitfall 8: `force-dynamic` / `dynamic` route segment configs removed/discouraged in Next 16
**Severity:** High
**Phase:** Foundations / page templates

**What goes wrong:** Pre-Next-16, `export const dynamic = "force-dynamic"` opted a route into request-time rendering. In Next 16 with `experimental.cacheComponents`, the route-segment `dynamic` export is **deprecated** and conflicts with the new model. Use `"use cache"` directive (or the absence of it) instead. Templates copied from 2024 docs will sprinkle `force-dynamic` and either trigger build warnings or get ignored.

**Why it happens:** Next 16 inverts the default: routes are dynamic unless explicitly cached. The old "force" flags are vestigial.

**Prevention strategy (specific):**
1. **Default to no segment config.** Authenticated dashboard pages need nothing — they're dynamic by default.
2. **For static pages** (landing, marketing) use `"use cache"` at the top of the component to opt into the static shell:
   ```tsx
   export default async function Page() {
       "use cache";
       return <Landing />;
   }
   ```
3. **Do not set `experimental.cacheComponents: true` in v1** unless the template documents the trade-offs. Default Next 16 behaviour (cacheComponents off) is fine and keeps `dynamic` segment config working.
4. **AGENTS.md addition:** "Do not use `export const dynamic = 'force-dynamic'`. Pages are dynamic by default in Next 16."

**Detection:** Grep `grep -r "force-dynamic\|force-static" src/` — should be empty.

**References:**
- [Next.js 16 cache components docs](https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents)
- [vercel/next.js issue #84894 — route segment "dynamic" incompatible with cacheComponents](https://github.com/vercel/next.js/discussions/84894)

---

### Pitfall 9: CSRF protection on server actions — built-in, but not bullet-proof
**Severity:** High
**Phase:** Session / auth real

**What goes wrong:** Next.js server actions ship with same-origin CSRF protection: the framework compares the `Origin` header with `Host` (or `X-Forwarded-Host`). Server actions are always `POST`. This is good but not exhaustive:
- If the app is deployed behind a proxy and `X-Forwarded-Host` is not set correctly, the check passes for unintended origins.
- Cookies with `SameSite=Lax` (the default) **are sent on top-level cross-site navigations**. A malicious `<form action="https://yourapp.com/...">` on attacker.com can trigger a server action with the user's cookie attached if the action is reachable via a normal form POST and the user clicks a link.
- `allowedOrigins` in `next.config.ts` `experimental.serverActions` (Next 14) — in Next 16 it lives under `serverActions.allowedOrigins`.

**Prevention strategy (specific):**
1. **Cookies: `SameSite=Strict`** for the session cookie if the app does not need cross-site navigation (most authenticated apps don't). Pair with a separate non-Strict CSRF-resistant cookie for sign-in flows if needed.
2. **Verify `serverActions.allowedOrigins`** in `next.config.ts` is empty by default (so only same-origin works). Populate only for known trusted origins.
3. **Trust the reverse proxy explicitly.** On Vercel this is handled. On custom infra, set `X-Forwarded-Host` correctly in the proxy layer.
4. **For state-changing actions, double-check the session token server-side** (already part of the `authorization()` pattern) — the cookie alone is not enough; verify it.

**Detection:** Audit `next.config.ts` for `serverActions.allowedOrigins`. Audit cookie config for `sameSite`.

**References:**
- [Next.js — Data security](https://nextjs.org/docs/app/guides/data-security)
- [How to think about security in Next.js](https://nextjs.org/blog/security-nextjs-server-components-actions)
- [serverActions config](https://nextjs.org/docs/app/api-reference/config/next-config-js/serverActions)

---

### Pitfall 10: Session cookie must be `httpOnly + Secure + SameSite=Strict|Lax`, set from a route handler or server action
**Severity:** High
**Phase:** Session / auth real

**What goes wrong:** You **cannot** set a cookie from a Server Component during rendering — only from server actions, route handlers, or `proxy.ts`. Code that calls `(await cookies()).set(...)` inside a Server Component is a no-op at best, an error at worst. Localhost-only `Secure: false` configurations leak to production via missing env-guard. Cookies set without `Path: "/"` mysteriously disappear on sub-routes.

**Prevention strategy (specific):**
1. **Cookie config object** centralized in `src/modules/session/server/cookie.ts`:
   ```ts
   import { NODE_ENV } from "@/constants/enviroments";

   export const SESSION_COOKIE = {
       name: "session",
       options: {
           httpOnly: true,
           secure: NODE_ENV === "production",
           sameSite: "lax" as const,
           path: "/",
           maxAge: SESSION_EXPIRES_IN, // seconds
       },
   };
   ```
2. **Set cookies only in server actions** (`signIn`, `signUp`, `signOut`) and `proxy.ts` (for refresh). Never in Server Components.
3. **Clear-cookie on sign-out**: `cookieStore.set(SESSION_COOKIE.name, "", { ...SESSION_COOKIE.options, maxAge: 0 })`.

**References:**
- [Next.js cookies() docs](https://nextjs.org/docs/app/api-reference/functions/cookies)
- [Wisp CMS — Why Next 15 cookies break in prod](https://www.wisp.blog/blog/why-your-nextjs-15-cookies-work-locally-but-break-in-production-and-how-to-fix-it)

---

### Pitfall 11: Mongoose transactions require a replica set — local single-node MongoDB will silently fail
**Severity:** High (only when transactions are used; mostly silent until then)
**Phase:** Any domain phase that introduces multi-document writes

**What goes wrong:** `session.startTransaction()` throws "Transaction numbers are only allowed on a replica set member or mongos" against a single-node Mongo. MongoDB Atlas always provisions a replica set (free tier included) so production works; **local Docker `mongo:latest`** does not by default.

**Prevention strategy (specific):**
1. **Document the local dev setup** in README: use `mongo:7-replica-set` Docker image or run `mongod --replSet rs0 --bind_ip_all` then `rs.initiate()`. Easiest path: use MongoDB Atlas's free tier even for local dev (cluster URL in `.env.local`).
2. **For testing**, use `mongodb-memory-server` configured as a replica set (`new MongoMemoryReplSet()`). It is the standard Playwright-with-Mongo pattern.
3. **Encapsulate transactions** in `src/modules/database/utils/with-transaction.ts`. Catch the "not a replica set" error and surface a clearer message.

**References:**
- [MongoDB community — why replica set is mandatory for transactions](https://www.mongodb.com/community/forums/t/why-replica-set-is-mandatory-for-transactions-in-mongodb/9533)
- [Mongoose issue #7073](https://github.com/Automattic/mongoose/issues/7073)

---

### Pitfall 12: React Compiler + Zustand — auto-generated selectors and unmemoized snapshots break re-render correctness
**Severity:** High
**Phase:** Forms / state-management foundation (before forms are built on Zustand)

**What goes wrong:** The template uses `createStore` + Context per-module. With `reactCompiler: true`:
- **Hook naming**: React Compiler expects hooks to start with `use`. If a custom `useUser` returns the result of a store selector without the `use` prefix on the internal hook, the compiler may emit "hooks called conditionally" warnings or skip optimization.
- **Inline `getSnapshot` / `subscribe`**: passing inline arrow functions to `useSyncExternalStore` (which Zustand uses internally) creates a new function reference every render, causing re-subscriptions. Zustand handles this internally, but if a project author writes a custom store wrapper they may regress.
- **Broad selectors** like `const { user, token, isLoading } = useStore()` cascade re-renders on any state change. React Compiler does not save you here; it doesn't change selector semantics.
- **Auto-generated selectors** (the `createSelectors` helper from Zustand docs) is **known to misbehave under React Compiler** (per pmndrs/zustand discussion #2562). Use explicit selectors only.

**Prevention strategy (specific):**
1. **Always use explicit selectors with `useShallow`** for multi-field reads:
   ```ts
   import { useShallow } from "zustand/react/shallow";
   const { user, token } = useStore(useShallow((s) => ({ user: s.user, token: s.token })));
   ```
2. **Name every hook with `use` prefix** even when it wraps a store selector internally.
3. **Add `eslint-plugin-react-compiler`** at DevX phase — surfaces incompatible patterns at lint time.
4. **For forms** (Zustand-backed), each field subscribes to its own slice (`useStore(s => s.values.email)`), never the whole values object.
5. **Test with React Compiler enabled** (the default) and **disabled** (toggle `reactCompiler: false` in `next.config.ts`) for at least one full sign-in flow. Re-render behaviour must match.

**References:**
- [pmndrs/zustand discussion #2562 — Will React Compiler affect Zustand?](https://github.com/pmndrs/zustand/discussions/2562)
- [Daishi Kato — Thoughts on state management in the React Compiler era](https://blog.axlight.com/posts/thoughts-on-state-management-libraries-in-the-react-compiler-era/)
- `.planning/codebase/CONCERNS.md` "reactCompiler: true in next.config.ts"

---

### Pitfall 13: Tailwind v4 — `tailwind.config.js` is gone; `@theme` directive replaces it
**Severity:** High
**Phase:** Theming / design tokens

**What goes wrong:** LLMs and tutorials still propose `tailwind.config.js` with `theme.extend.colors`. In Tailwind v4 this file is optional (and discouraged) — design tokens move to a CSS file via `@theme` directive. The template already uses this (`src/app/globals.css`). Mixing the two leads to:
- Silent ignoring of `tailwind.config.js` (Tailwind v4 doesn't auto-pick it up).
- `darkMode: "class"` config has different semantics in v4 — `@variant dark` is the new pattern.
- `@tailwind base; @tailwind components; @tailwind utilities;` from v3 is replaced by a single `@import "tailwindcss";`.
- Arbitrary value handling: `bg-[var(--my-color)]` requires CSS vars declared at `:root` or via `@theme`.
- `content: [...]` array is gone — auto-detection replaces it (sometimes misses files in unusual paths).

**Prevention strategy (specific):**
1. **All design tokens live in `src/app/globals.css` under `@theme`**:
   ```css
   @theme {
       --color-primary: oklch(...);
       --color-primary-foreground: oklch(...);
       --font-sans: "Inter", sans-serif;
   }
   ```
2. **Dark mode** via `@variant dark (&:where(.dark, .dark *))` in globals.css, not via config. Pair with a `<html class={theme}>` toggled by a Zustand theme store.
3. **Do not create `tailwind.config.js`** unless a v3-era plugin explicitly demands it (and at that point, find a v4 alternative).
4. **If a file is not auto-detected**, add `@source "../path/to/file.tsx";` in globals.css.
5. **Document in AGENTS.md** that LLM-suggested `tailwind.config.js` patterns are wrong for this stack.

**References:**
- [Tailwind v4 upgrade guide](https://tailwindcss.com/docs/upgrade-guide)
- [Tailwind v4 release blog](https://tailwindcss.com/blog/tailwindcss-v4)
- [Upgrading to Tailwind v4: missing defaults, broken dark mode](https://github.com/tailwindlabs/tailwindcss/discussions/16517)

---

### Pitfall 14: next-intl static rendering breaks if `useTranslations` is called above the `NextIntlClientProvider`
**Severity:** High
**Phase:** i18n integration

**What goes wrong:** next-intl supports static rendering (SSG, ISR, PPR) only when configured correctly:
- Locale segment routing (`/[locale]/...`) is required for static pre-rendering of localized pages.
- `useTranslations` in a Server Component must come **after** `getRequestConfig` has resolved messages. If a layout's metadata function calls `useTranslations` without `setRequestLocale(locale)` first, the page falls back to dynamic rendering silently.
- **Hydration mismatch** if the date formatter on the server uses ICU `Intl.DateTimeFormat` with a different timezone than the client. Standard fix: set a fixed `timeZone` in `next-intl` config; do not rely on the client's locale.
- **Missing keys in production**: by default, `useTranslations` throws on missing keys. Production deploys break a page entirely if one key is missing. Use `onError` and `getMessageFallback` to degrade gracefully.

**Prevention strategy (specific):**
1. **Use locale segment routing** (`src/app/[locale]/...`). Do not use domain-based routing for v1 (more complex, surface for surprise).
2. **Call `setRequestLocale(locale)` in every locale layout/page** that uses `useTranslations` in a Server Component:
   ```tsx
   import { setRequestLocale } from "next-intl/server";

   export default async function Layout({ params, children }) {
       const { locale } = await params;
       setRequestLocale(locale);
       return children;
   }
   ```
3. **Fixed `timeZone` and `now`** in `getRequestConfig` to avoid hydration mismatches:
   ```ts
   return {
       locale,
       messages,
       timeZone: "UTC",
       now: new Date(),
   };
   ```
4. **`getMessageFallback`** in `getRequestConfig` to log + return the key on miss:
   ```ts
   getMessageFallback: ({ namespace, key }) => {
       logger.warn("missing i18n key", { namespace, key });
       return `${namespace}.${key}`;
   },
   ```
5. **Type the message catalog** with augmentation (`declare global { interface IntlMessages extends Messages {} }`) so missing keys become TypeScript errors at build time, not 500s at runtime.
6. **For zod messages**, the i18n resolver runs **client-side** in form components. Server-side validation errors get `message` = i18n key; the client form component looks them up via `useTranslations`.

**References:**
- [next-intl docs](https://next-intl.dev/docs/usage/configuration)
- [next-intl error files](https://next-intl.dev/docs/environments/error-files)
- [Static rendering hydration discussion](https://github.com/amannn/next-intl/discussions/1061)

---

### Pitfall 15: Vitest cannot test async Server Components
**Severity:** High
**Phase:** Testing setup

**What goes wrong:** Vitest does not yet support React Server Components (RSC) with async rendering. Tests that try to render an `async function Page()` fail with cryptic errors about Promises and React's rendering model. The `@testing-library/react` renderer expects synchronous component trees.

**Prevention strategy (specific):**
1. **Unit-test scope is synchronous code**: `safe`, `validate`, `serialize`, `Exception`, `Logger`, Zod schemas, Zustand store reducers, sync Client Components.
2. **For async Server Components**, use **Playwright E2E**. The whole rendered page is the test subject.
3. **Mock module strategy for Vitest** when a Client Component imports server-only code: `vi.mock("@/modules/session/server/queries", () => ({ authorization: vi.fn() }))`.
4. **`vitest-environment-jsdom`** for tests that touch DOM. **`vitest-environment-node`** for pure logic.
5. **No `'use server'` in test files** — Vitest's transformer does not understand the directive.

**References:**
- [Next.js testing with Vitest](https://nextjs.org/docs/app/guides/testing/vitest)
- [vitest-dev/vitest issue #8526 — RSC support](https://github.com/vitest-dev/vitest/issues/8526)
- [Vitest + Next 16 setup guide (2026)](https://www.shsxnk.com/blog/vitest-nextjs-testing-infrastructure)

---

### Pitfall 16: Husky v9 — old `husky install` script breaks the install flow
**Severity:** High (DevX) — bad first impression for every cloning developer
**Phase:** DevX (husky + lint-staged + commitlint)

**What goes wrong:** Tutorials and LLM training data overwhelmingly show `"prepare": "husky install"` and `npx husky add .husky/pre-commit ...`. Both are deprecated in Husky v9. The deprecated script prints a warning on every `bun install` and will be removed in v10. `husky add` is gone — you must create hook files by hand.

**Prevention strategy (specific):**
1. **`package.json`**:
   ```json
   "scripts": {
       "prepare": "husky"
   }
   ```
   Just `husky`, no `install`.
2. **Create hook files manually**, no shebang, no source:
   ```bash
   mkdir -p .husky
   echo "bun lint-staged" > .husky/pre-commit
   echo "bunx --no -- commitlint --edit \$1" > .husky/commit-msg
   chmod +x .husky/pre-commit .husky/commit-msg
   ```
3. **No `pinst` dependency** (was used to gate hooks in publishable packages — not needed for a template).
4. **Hook scripts must be executable** (`chmod +x`). On Windows-developed forks, `git update-index --chmod=+x .husky/*` ensures the bit is committed.
5. **AGENTS.md addition**: "do not propose `husky install` in any new setup — Husky v9 uses `husky` alone."

**References:**
- [Husky how-to (v9)](https://typicode.github.io/husky/how-to.html)
- [Migrate from husky 8 to 9](https://remarkablemark.org/blog/2024/02/04/how-to-migrate-from-husky-8-to-9/)

---

### Pitfall 17: Commitlint `commit-msg` hook breaks when `gsd-sdk` (or any tool) commits programmatically
**Severity:** High (DevX friction for the GSD workflow this template ships into)
**Phase:** DevX (commitlint configuration) — also revisited any time GSD commits

**What goes wrong:** A `commit-msg` hook that runs `commitlint --edit $1` rejects every message that does not match conventional-commits syntax. When `gsd-sdk` (or any wrapper) generates commits via `git commit -m "..."`, those messages **must** be conventional-commits-shaped. If not, the commit fails and the GSD workflow stalls — often silently if hooks are skipped via env.

**Prevention strategy (specific):**
1. **Adopt the conventional-commits subset GSD already uses**: `feat`, `fix`, `chore`, `docs`, `refactor`, `test`, `style`, `perf`, `ci`, `build`, `revert`. Configure `commitlint.config.js`:
   ```js
   module.exports = {
       extends: ["@commitlint/config-conventional"],
       rules: {
           "type-enum": [2, "always", ["feat", "fix", "chore", "docs", "refactor", "test", "style", "perf", "ci", "build", "revert"]],
           "subject-case": [0],
       },
   };
   ```
2. **Verify GSD's commit format matches.** Examine recent commits (`4677288 docs: map existing codebase`, `b5b9235 feat: implement project scaffolding...`) — already conventional. Good.
3. **Never set `HUSKY=0`** to bypass — it papers over a real config mismatch. If a commit is rejected, fix the message.
4. **Do not require scopes** (`scope-empty: [0]`) — too restrictive for a template; consumers can add scope-enum later.
5. **`Co-Authored-By:` trailers** are commit-body trailers, not part of the subject — commitlint doesn't reject them.

**Detection:** Pre-merge CI step: `commitlint --from origin/main --to HEAD` on PR commits.

**References:**
- [commitlint local setup](https://commitlint.js.org/guides/local-setup.html)
- [@commitlint/config-conventional](https://github.com/conventional-changelog/commitlint)

---

### Pitfall 18: Bun-only lockfile + `ignoreScripts` makes `sharp` install silently fail on `npm`/`pnpm`/`yarn`
**Severity:** High (only on contributor laptops that don't use Bun — production is fine on Vercel which uses Bun)
**Phase:** Foundations / DevX

**What goes wrong:** `package.json` already declares `ignoreScripts: ["sharp", "unrs-resolver"]` and `trustedDependencies` for the same packages — Bun-specific. A contributor running `npm install` (or CI runner that defaults to npm) gets a build but `sharp` is missing its native binary. `next/image` then falls back to unoptimized images or errors with "sharp is required in production".

**Prevention strategy (specific):**
1. **Pin Bun version** via `.bun-version` file at repo root:
   ```
   1.1.x
   ```
2. **README explicitly states Bun is required.** Remove the `create-next-app` boilerplate alternatives (`npm/yarn/pnpm`).
3. **CI uses `oven-sh/setup-bun@v2`** with the same version.
4. **`.npmrc`** that fails fast on non-Bun:
   ```
   engine-strict=true
   ```
   Plus `package.json`:
   ```json
   "engines": { "bun": ">=1.1.0", "node": ">=20" }
   ```
5. **Verify sharp loads in production smoke test**: `node -e 'require("sharp")(__filename).metadata().catch(console.error)'` on a built image.

**References:**
- [Next.js — sharp missing in production](https://nextjs.org/docs/messages/sharp-missing-in-production)
- `.planning/codebase/CONCERNS.md` "ignoreScripts + trustedDependencies"

---

## Medium-Severity Pitfalls

### Pitfall 19: Mongoose schema registration order matters — referenced models must register first
**Severity:** Medium
**Phase:** Database module

**What goes wrong:** If `Post` has a `ref: "User"` and `Post`'s file is imported before `User`'s schema is registered, `populate` calls fail with "Schema hasn't been registered for model 'User'". Pattern: imports cascade unpredictably under Next dev HMR.

**Prevention strategy:**
1. **Eagerly load all models** via a single `src/modules/database/models/index.ts` that imports every model file. Import this from `connect()`.
2. **Use string refs** consistently — never circular `ref: User`.

---

### Pitfall 20: `useUser()` throws on render in public contexts
**Severity:** Medium (existing concern, re-flagged here)
**Phase:** Session / auth real

**What goes wrong:** Already documented in `CONCERNS.md`. The current `useUser()` throws during render if no user. Without an error boundary, this crashes the page tree.

**Prevention strategy:**
1. **Add a `error.tsx`** at every route segment that may include `useUser` consumers.
2. **Or split**: `useUser()` for guaranteed-authenticated subtrees (throws), `useOptionalUser()` returns `null` for public contexts. The current "throws" semantic stays the audit-friendly default.

---

### Pitfall 21: Verify-email and password-reset tokens — race conditions and expiry traps
**Severity:** Medium
**Phase:** Session / auth real

**What goes wrong:**
- **Replay**: a single-use token that is not marked-consumed atomically can be redeemed twice in concurrent requests.
- **Timing**: comparing tokens with `===` instead of `crypto.timingSafeEqual` leaks length / prefix info.
- **Expiry**: tokens stored as ISO strings are parsed differently on different timezones unless UTC-explicit.
- **Sign-out**: invalidating the session must also invalidate **all** the user's active sessions (or only this one — decide explicitly).

**Prevention strategy:**
1. **Store tokens as their SHA-256 hash** in DB (so DB compromise doesn't yield plaintext tokens). Verify with `crypto.timingSafeEqual(hashOf(provided), stored)`.
2. **Atomic consume**: `findOneAndUpdate({ token: hashedToken, consumed: false, expiresAt: { $gt: new Date() } }, { $set: { consumed: true } })`. If `null`, the token is invalid or already used.
3. **Token TTL**: short — 15 min for reset, 24 h for verify-email.
4. **Sign-out single vs all**: default to single session (clear cookie + delete the matching session row). Provide a "sign out everywhere" action separately.

---

### Pitfall 22: `LayoutProps<"/">` and Next 16 typed routes require build artifacts
**Severity:** Medium
**Phase:** Foundations (CI configuration)

**What goes wrong:** Already documented in `CONCERNS.md`. `tsc --noEmit` on a fresh clone fails because `.next/types/` doesn't exist yet.

**Prevention strategy:** Document the build order in `package.json` scripts:
```json
"typecheck": "next build --no-lint --no-mangling --experimental-build-mode=compile || true; tsc --noEmit"
```
or simpler: `"typecheck": "next dev --turbopack --typecheck-only"` (verify exact flag in Next 16 CLI docs). Pragmatic alternative: fall back to `{ children: React.ReactNode }` for `RootLayout` props, accept the loss of typed routes for root only.

---

### Pitfall 23: `serialize()` infinite recursion on cyclic Mongoose populated docs
**Severity:** Medium
**Phase:** Database module (when populate is used)

**What goes wrong:** Already documented in `CONCERNS.md`. Mongoose `populate` can produce cycles (`Post.author -> User -> User.posts -> Post`). `serialize()` recurses without a visited set.

**Prevention strategy:**
1. **Default to `.lean()`** and don't populate cyclically.
2. **Add `WeakSet` cycle-guard** in `serialize()`. Throw `new Exception("INTERNAL_SERVER_ERROR", 500, { message: "errors.cycle_in_response" })` on cycle.

---

### Pitfall 24: Next.js `<Image>` `remotePatterns` empty by default — external images silently fail
**Severity:** Medium
**Phase:** Page templates / UI primitives

**What goes wrong:** `next/image` rejects any URL whose hostname is not in `images.remotePatterns`. The template's `next.config.ts` is empty. First time a user avatar from S3/UploadThing is rendered, it errors with "hostname is not configured".

**Prevention strategy:**
1. **In `next.config.ts`**, expose a `remotePatterns` array. Keep it empty in the template; document that consumer projects must add their upload host.
2. **In `Image` primitive wrapper**, accept a `fallback` prop to render a placeholder when the source is missing.
3. **Production security**: never use `remotePatterns: [{ protocol: "https", hostname: "**" }]` — that's a SSRF amplifier.

---

### Pitfall 25: Zustand per-module store memory leaks across route navigations
**Severity:** Medium
**Phase:** Forms / state-management foundation

**What goes wrong:** The "per-module `createStore` + Context" pattern creates a fresh store on every Provider mount. If the Provider lives inside a route segment, navigating away unmounts the Provider — but if the store has external subscriptions (event listeners, intervals, WebSocket), they leak. Reproducible in long-lived dashboards.

**Prevention strategy:**
1. **All side-effecting subscriptions** in a store live inside an explicit `cleanup()` method.
2. **Provider's `useEffect` returns a cleanup** that calls `store.cleanup()`:
   ```tsx
   useEffect(() => () => storeRef.current?.cleanup(), []);
   ```
3. **Forms specifically**: per-form store is fine; the store's lifetime equals the form component's lifetime. No global subscriptions in form stores.
4. **AGENTS.md addition**: if a store opens a subscription (interval, listener, socket), it must expose a `cleanup()` and the Provider must call it on unmount.

**References:**
- [vercel/next.js discussion #86820 — Zustand cleanup OOM](https://github.com/vercel/next.js/discussions/86820)
- [pmndrs/zustand discussion #1746 — destroy store instance](https://github.com/pmndrs/zustand/discussions/1746)

---

### Pitfall 26: `safe()` re-throws `redirect()` and `notFound()` — but only if the digest check works
**Severity:** Medium
**Phase:** Foundations / services hardening + tests

**What goes wrong:** `safe.ts:16` reads `(error as any).digest as string | undefined`. Next.js identifies navigation throws by a `digest` prefix (`NEXT_REDIRECT`, `NEXT_NOT_FOUND`). If the prefix string changes in a future Next 16.x patch (it has changed before), `safe()` may swallow the redirect.

**Prevention strategy:**
1. **Use `isRedirectError(error)` and `isNotFoundError(error)` from `next/dist/client/components/redirect`** if available — or vendor the check. The string prefix is an implementation detail.
2. **Test coverage**: a Vitest test that calls `safe(async () => redirect("/x"))()` and asserts the redirect is re-thrown, not swallowed into the `[error, data]` tuple.
3. **AGENTS.md addition** for server actions: if you need to redirect *after* a successful operation, call `redirect()` inside the `safe()` body — the wrapper preserves it.

---

## Low-Severity Pitfalls

### Pitfall 27: Typo `enviroments.ts` propagates
**Severity:** Low
**Phase:** Foundations

**What goes wrong:** Existing typo in `src/constants/enviroments.ts`. Every new module importing from it cements the typo. Rename now while only one importer exists.

**Prevention strategy:** Rename to `environments.ts`. Update `src/constants/index.ts:1`.

---

### Pitfall 28: `useStore` selectors without `useShallow` cause re-render cascades
**Severity:** Low (perf, not correctness)
**Phase:** Forms / state-management foundation

**Prevention strategy:** Same as Pitfall 12 — always use explicit selectors with `useShallow` for object/array selections.

---

### Pitfall 29: Logger `supportColors` flag is inverted
**Severity:** Low (existing concern, re-flagged)
**Phase:** Foundations / services hardening

**Prevention strategy:** See `.planning/codebase/CONCERNS.md`. Rename to `disableColors` (and flip ternary), or invert boolean to match its name.

---

### Pitfall 30: Empty `next.config.ts` ships no security headers
**Severity:** Low (template can defer this to consumers, but call it out)
**Phase:** Foundations / deployment readiness

**Prevention strategy:** Optionally add a baseline `headers()` block (CSP report-only, HSTS, X-Content-Type-Options, Referrer-Policy). If left to consumers, document in README.

---

### Pitfall 31: Playwright dev-server startup eats CI minutes
**Severity:** Low
**Phase:** Testing (Playwright setup)

**Prevention strategy:**
- `webServer: { command: "bun dev", url: "http://localhost:3000", reuseExistingServer: !process.env.CI, timeout: 120_000 }`.
- For CI, use `bun build && bun start` (production server is faster to start than dev).
- Shard via `--shard=1/4` etc. when test count grows.
- MongoDB isolation: `mongodb-memory-server` with replica-set mode, fresh DB per spec file or `globalSetup`.

---

### Pitfall 32: Adapter pattern leakage — features baked too deep into core
**Severity:** Low
**Phase:** Adapters (email, upload, error-tracker)

**What goes wrong:** Templates that bake Resend/UploadThing/Sentry "just for the example" end up forcing consumers to either keep the dependency or rip out tangled imports. Features that consumer projects commonly disable in real templates:
- The seed mock users in `src/modules/database/models/user.ts`.
- Specific email provider implementations.
- Telemetry/error-tracking SDK code (must be behind the Logger transport hook).
- next-intl bundled locale files (consumers replace per project).
- Specific UI primitives variants (consumers may rename "soft" to "ghost", etc.).

**Prevention strategy:**
1. **All adapters are interfaces in `src/services/` (e.g., `email.ts`, `upload.ts`)** with a `mock` implementation default. The real implementation is selected via an env var or a tiny `adapter-config.ts` in `src/constants/`.
2. **No SDK import in `src/services/` files.** Adapters are interfaces; implementations live in `src/modules/<adapter>/implementations/<vendor>/`.
3. **Document each "removable" feature** in a `TEMPLATE.md` section: "to remove i18n, delete `src/app/[locale]/`, delete `next-intl` dep, remove `setRequestLocale` calls". Keep the surgery small.

---

### Pitfall 33: React 19 `use()` hook — Promise must be stable across renders
**Severity:** Low (only relevant if `use()` is adopted; can stay theoretical for v1)
**Phase:** Any phase using `use(Promise)`

**What goes wrong:** `use(fetch("/api/..."))` inside a component re-creates the Promise every render, causing infinite Suspense fallback loops.

**Prevention strategy:** Either pass the Promise as a prop (creator is upstream and stable), or cache via `React.cache()` in Server Components. Don't construct Promises inline.

**References:** [React 19 use() hook docs](https://react.dev/reference/react/use)

---

## Phase-Specific Warnings

| Phase Topic | Likely Pitfalls | Mitigation Order |
|-------------|-----------------|------------------|
| **Foundations / services hardening** | Pitfall 1 (declare enum), Pitfall 7 (async cookies), Pitfall 22 (typed routes), Pitfall 26 (safe redirect digest), Pitfall 27 (typo), Pitfall 29 (logger flag) | Fix declare enum FIRST. Everything else compounds on top. |
| **Database module (Mongoose swap)** | Pitfall 3 (OverwriteModelError), Pitfall 4 (connection storms), Pitfall 5 (lean/serialize), Pitfall 11 (transactions/replica set), Pitfall 19 (registration order), Pitfall 23 (serialize cycles) | Build the `connect()` + `defineModel` helpers first. No model file uses raw `mongoose.model`. |
| **Session / auth real** | Pitfall 2 (argon2 runtime), Pitfall 6 (proxy.ts), Pitfall 9 (CSRF), Pitfall 10 (cookie config), Pitfall 20 (useUser throws), Pitfall 21 (token race) | Decide runtime story first (proxy.ts vs server-only). Hash library second. Cookie config third. |
| **Next 16 hygiene (cross-cutting)** | Pitfall 7 (async APIs), Pitfall 8 (force-dynamic), Pitfall 6 (proxy.ts) | Run codemods once during foundations; add lint rule to prevent regressions. |
| **i18n (next-intl)** | Pitfall 14 (static rendering), Pitfall 24 hydration via `timeZone` | Locale segment routing + `setRequestLocale` + fixed timezone are all non-optional. |
| **Tailwind 4 / theming** | Pitfall 13 (no config.js), Pitfall 24 (remotePatterns) | All tokens in CSS `@theme`. No `tailwind.config.js`. |
| **Forms / Zustand state** | Pitfall 12 (Compiler + selectors), Pitfall 25 (cleanup leaks) | Explicit selectors + `useShallow` from day one. Every store with subscriptions exposes `cleanup()`. |
| **Testing (Vitest + Playwright)** | Pitfall 15 (async RSC), Pitfall 31 (PW startup) | Unit-test sync code only. E2E for everything else. Replica-set memory Mongo for isolation. |
| **DevX (Husky + commitlint)** | Pitfall 16 (Husky v9), Pitfall 17 (GSD commit format), Pitfall 18 (Bun-only) | Use Husky v9 syntax. Verify GSD commits pass commitlint. Pin Bun version. |
| **Adapters (email/upload/error-tracker)** | Pitfall 32 (leakage) | Interfaces in services; implementations behind env-selected adapter modules. |

---

## Cross-cutting AGENTS.md additions (recommended)

The following deserve explicit one-line entries in `AGENTS.md` so future LLMs do not re-introduce these pitfalls:

1. **"`ExceptionCode` is a real `const` object in `src/services/exception-codes.ts`. Do not move it back to `declare enum`."**
2. **"Use `proxy.ts` (Node runtime), not `middleware.ts`. Edge runtime is not supported in proxy."**
3. **"All request-time APIs are async: `cookies()`, `headers()`, `params`, `searchParams`. Always `await`."**
4. **"Do not use `export const dynamic = ...`. Pages are dynamic by default in Next 16."**
5. **"Mongoose models registered via `defineModel(name, schema)`. Direct `mongoose.model(...)` is forbidden."**
6. **"Mongoose reads use `.lean()`. Hydrated documents are reserved for save/update flows."**
7. **"Tailwind tokens live in `src/app/globals.css` under `@theme`. Do not create `tailwind.config.js`."**
8. **"Zustand selectors are explicit and wrapped in `useShallow` when reading multiple fields. Auto-generated selectors are forbidden under React Compiler."**
9. **"next-intl locale layouts call `setRequestLocale(locale)` before any `useTranslations`."**
10. **"`prepare: husky` (no `install` suffix). Hook files created manually, no shebang."**

---

## Sources

### Next.js 16
- [Upgrading to Next.js 16](https://nextjs.org/docs/app/guides/upgrading/version-16) — async APIs, breaking changes
- [Next.js 16 release blog](https://nextjs.org/blog/next-16) — proxy.ts, cache components
- [Renaming middleware to proxy](https://nextjs.org/docs/messages/middleware-to-proxy)
- [cookies() API reference](https://nextjs.org/docs/app/api-reference/functions/cookies)
- [next-prerender-sync-headers](https://nextjs.org/docs/messages/next-prerender-sync-headers)
- [Data security](https://nextjs.org/docs/app/guides/data-security)
- [serverActions config](https://nextjs.org/docs/app/api-reference/config/next-config-js/serverActions)
- [cacheComponents config](https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents)
- [How to think about security in Next.js](https://nextjs.org/blog/security-nextjs-server-components-actions)
- [sharp missing in production](https://nextjs.org/docs/messages/sharp-missing-in-production)
- [Testing with Vitest](https://nextjs.org/docs/app/guides/testing/vitest)
- [Testing with Playwright](https://nextjs.org/docs/pages/guides/testing/playwright)

### Mongoose
- [Mongoose v9 with Next.js](https://mongoosejs.com/docs/nextjs.html)
- [Mongoose Lean tutorial](https://mongoosejs.com/docs/tutorials/lean.html)
- [vercel/next.js issue #53635 — OverwriteModelError](https://github.com/vercel/next.js/issues/53635)
- [vercel/community discussion #424 — cached Mongoose connections](https://github.com/vercel/community/discussions/424)
- [MongoDB community — replica set required for transactions](https://www.mongodb.com/community/forums/t/why-replica-set-is-mandatory-for-transactions-in-mongodb/9533)
- [Vercel + MongoDB Atlas integration](https://www.mongodb.com/developer/languages/javascript/integrate-mongodb-vercel-functions-serverless-experience/)

### Auth
- [Argon2 on Vercel — vercel/next.js #65978](https://github.com/vercel/next.js/discussions/65978)
- [Bun argon2 issue #2022](https://github.com/oven-sh/bun/issues/2022)
- [Bun compatibility 2026](https://www.alexcloudstar.com/blog/bun-compatibility-2026-npm-nodejs-nextjs/)
- [Auth0 — What's new in Next.js 16](https://auth0.com/blog/whats-new-nextjs-16/)
- [Wisp CMS — Why Next 15 cookies break in prod](https://www.wisp.blog/blog/why-your-nextjs-15-cookies-work-locally-but-break-in-production-and-how-to-fix-it)

### next-intl
- [next-intl configuration](https://next-intl.dev/docs/usage/configuration)
- [next-intl error files](https://next-intl.dev/docs/environments/error-files)
- [next-intl 3.0 release](https://next-intl.dev/blog/next-intl-3-0)
- [Missing key fallback discussion](https://github.com/amannn/next-intl/discussions/1061)

### Tailwind v4
- [Tailwind v4 upgrade guide](https://tailwindcss.com/docs/upgrade-guide)
- [Tailwind v4 release blog](https://tailwindcss.com/blog/tailwindcss-v4)
- [Tailwind v4 missing defaults / broken dark mode discussion #16517](https://github.com/tailwindlabs/tailwindcss/discussions/16517)

### React 19 + Compiler + Zustand
- [pmndrs/zustand discussion #2562 — React Compiler](https://github.com/pmndrs/zustand/discussions/2562)
- [Daishi Kato — state management in the React Compiler era](https://blog.axlight.com/posts/thoughts-on-state-management-libraries-in-the-react-compiler-era/)
- [React 19 use() hook](https://react.dev/reference/react/use)
- [vercel/next.js discussion #86820 — Zustand cleanup OOM](https://github.com/vercel/next.js/discussions/86820)

### TypeScript
- [TypeScript Handbook — Enums](https://www.typescriptlang.org/docs/handbook/enums.html)
- [esbuild issue #4394 — declare enum runtime](https://github.com/evanw/esbuild/issues/4394)

### DevX
- [Husky how-to (v9)](https://typicode.github.io/husky/how-to.html)
- [Migrate Husky 8 → 9](https://remarkablemark.org/blog/2024/02/04/how-to-migrate-from-husky-8-to-9/)
- [commitlint local setup](https://commitlint.js.org/guides/local-setup.html)
- [@commitlint/config-conventional](https://github.com/conventional-changelog/commitlint)

### Testing
- [vitest-dev/vitest issue #8526 — RSC support](https://github.com/vitest-dev/vitest/issues/8526)
- [Vitest + Next 16 setup guide (2026)](https://www.shsxnk.com/blog/vitest-nextjs-testing-infrastructure)
- [Playwright web server](https://playwright.dev/docs/test-webserver)
- [Playwright + Prisma + in-memory MongoDB](https://medium.com/@ysuwansiri/seamless-e2e-testing-in-next-js-with-playwright-prisma-and-in-memory-mongodb-aed2403063c5)

### Internal references
- `.planning/PROJECT.md` — project requirements, key decisions
- `.planning/codebase/CONCERNS.md` — existing codebase concerns (declare enum bug, logger flag inversion, useUser throws, etc.)
- `.planning/codebase/STACK.md` — versioned stack
- `AGENTS.md` — mandatory project conventions

---

*Pitfalls research: 2026-05-10. Confidence: HIGH on Next 16, Mongoose, Tailwind 4, Husky 9, Vitest, commitlint findings (verified against current official docs + GitHub issues from 2025-2026). MEDIUM on next-intl-specific edge cases (cross-verified across multiple discussions). LOW on speculative React-Compiler-edge-case predictions (Pitfall 12 final paragraph) — flagged for empirical validation during forms phase.*
