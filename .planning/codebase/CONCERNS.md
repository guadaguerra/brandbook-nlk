# Codebase Concerns

**Analysis Date:** 2026-05-10

> **Context:** This repository is the Wolfden Next.js template — an opinionated, deliberate base scaffold. The majority of items below are **intentional template gaps** (placeholders that downstream projects must fill in) rather than defects. Each entry is explicitly tagged as `INTENTIONAL TEMPLATE GAP` or `REAL CONCERN`. Items tagged "real concern" are issues a future project should resolve regardless of how the template is consumed.

---

## Summary by Severity

| Severity | Count | Notes |
| -------- | ----- | ----- |
| Critical | 0     | No security incidents or data-loss bugs detected |
| High     | 4     | All "intentional template gaps" — must be addressed before any production deploy |
| Medium   | 6     | Mix of intentional gaps and minor real debt |
| Low      | 5     | Cosmetic / documentation / future-proofing |

---

## Tech Debt

### `safe()` wrapper uses `any` in its generic signature — REAL CONCERN (Low)

- Issue: The internal `SafeFn` and `Awaited` helpers use `any` to thread types through the wrapper. The type inference for consumers ends up working, but the implementation throws away strictness in places where a `unknown` + conditional types could keep it.
- Files:
    - `src/services/safe.ts:4` — `type SafeFn<T extends (...args: any) => any> = ...`
    - `src/services/safe.ts:16` — `(error as any).digest as string | undefined`
    - `src/services/safe.ts:45` — double `as Serialized<...>` cast on serialize result.
- Impact: Consumers still get correct tuple typing, but the wrapper is the single most-used primitive in the codebase, so type holes here propagate widely. A regression in `serialize`'s typing would not be surfaced.
- Fix approach: Replace `any` with `unknown` + `extends (...args: unknown[]) => unknown` and tighten the `Awaited` helper. Validate the navigation-error digest with a typed predicate instead of an `as any` cast.

### `serialize()` uses `Record<string, any>` for the in-flight accumulator — REAL CONCERN (Low)

- Issue: Internal accumulator is typed `any`, undercutting the public `Serialized<T>` mapped type.
- Files: `src/services/serialize.ts:35`
- Impact: Public type is correct, but the implementation can drift without the compiler flagging it.
- Fix approach: Type the accumulator as `Partial<Serialized<T>>` and assert at the return site only.

### `validate()` accepts `B = any` as the input type — REAL CONCERN (Low)

- Issue: The second generic defaults to `any`, so callers that omit the type get no compile-time check that the input matches the schema's input type.
- Files: `src/services/validate.ts:14`
- Impact: Cosmetic in a strict codebase, but it weakens the documented contract that schemas are the source of truth.
- Fix approach: Default to `z.input<T>` instead of `any`.

### `Logger` color flags are inverted — REAL CONCERN (Low)

- Issue: The constructor option is named `supportColors` but each colour helper returns the *uncoloured* value when `supportColors` is `true` and the ANSI-coloured value when it is `false`. The default (`false`) ends up emitting ANSI escapes everywhere — which is what the project actually wants, but the flag name and ternary direction are flipped.
- Files: `src/services/logger.ts:17-24` (and `padEnd` widths on lines 27-30, 41-43, 53-55, 65-67, 79-81 follow the same inverted pattern).
- Impact: Confusing for anyone wanting to *opt out* of colours (e.g., piping logs to a file in CI). Setting `supportColors: true` would currently *strip* colours and also collapse padding to `0`, breaking columnar output.
- Fix approach: Rename to `disableColors` (and flip the ternary), or invert the boolean so `supportColors: true` actually emits colours.

### Repeated `padEnd` / date formatting boilerplate in `Logger` — REAL CONCERN (Low)

- Issue: `log`, `error`, `warn`, `info` are near-identical 8-line blocks with copy-pasted timestamp + padding logic.
- Files: `src/services/logger.ts:26-76`
- Impact: Any change to log format requires four edits; easy to drift.
- Fix approach: Extract a single private `format(level, color, ...messages)` method.

---

## Known Bugs

### `authorization()` always returns `null` — INTENTIONAL TEMPLATE GAP (High)

- Symptoms: Every call to `authorization()` returns `[null, null]`, so any downstream auth gate that uses the documented pattern (`if (!auth) throw new Exception("UNAUTHORIZED", 401, ...)`) will *always* reject.
- Files: `src/modules/session/server/queries.ts:9-17`
- Trigger: Any module-of-domain that follows the AGENTS.md auth-gate pattern.
- Workaround: This is the placeholder that downstream projects must implement (cookie read + token verification). The template intentionally ships it as a `null` stub so consumers can wire their own auth backend.
- Note: `getSession()` (`src/modules/session/server/queries.ts:19-29`) has the same shape — returns `null` until implemented.

### `signOut`, `forgotPassword`, `resetPassword` are no-ops — INTENTIONAL TEMPLATE GAP (High)

- Symptoms: Calling these server actions logs nothing and changes nothing on the server (only the client store updates on `signOut`). No cookie is cleared, no email is dispatched, no token is invalidated.
- Files:
    - `src/modules/session/server/actions.ts:66-74` — `signOut`
    - `src/modules/session/server/actions.ts:76-89` — `forgotPassword`
    - `src/modules/session/server/actions.ts:91-104` — `resetPassword`
- Trigger: Any sign-out / password-recovery flow.
- Workaround: Implement the bodies. Each one carries an `// Add logic ...` comment marking the spot.

### `signUp` writes into the in-memory mock and survives only for the lifetime of the dev server — INTENTIONAL TEMPLATE GAP (Medium)

- Symptoms: `signUp` mutates the in-memory `db.Users` array. New users disappear on next `bun dev`/`bun start` restart and are not visible across processes (each Next.js worker has its own copy of the array).
- Files: `src/modules/session/server/actions.ts:33-64`, `src/modules/database/models/user.ts`
- Trigger: Any account creation in dev/preview.
- Workaround: Replace `src/modules/database` with a real persistence layer (see "Mock database" below).

---

## Security Considerations

### Plaintext passwords stored and compared in the mock DB — INTENTIONAL TEMPLATE GAP (High)

- Risk: `signIn` does `user.password !== password` against plaintext seed values (`"12345"`); `signUp` stores `data.password` raw into `db.Users`.
- Files:
    - `src/modules/session/server/actions.ts:22` — plaintext compare
    - `src/modules/session/server/actions.ts:50` — plaintext store
    - `src/modules/database/models/user.ts:4-5` — seed users with plaintext `"12345"`
    - `src/modules/database/types/user.ts:8` — JSDoc claims `/** Password hasheada */` but nothing in the codebase ever hashes
- Current mitigation: `serialize()` strips the `password` key from any object returned to a client (`src/services/serialize.ts:17`), so the hash/plaintext does not leak via the wire. That mitigates *exposure* but not *storage*.
- Recommendations: Add `bcrypt` (or `argon2`) on `signUp` and use a constant-time compare on `signIn` before any code reaches production. The type comment is an explicit reminder that this slot is meant to hold a hash.

### Session token is generated but never persisted or validated — INTENTIONAL TEMPLATE GAP (High)

- Risk: `signIn`/`signUp` generate a token via `crypto.randomUUID()` and return it to the client, but nothing on the server persists it, sets a cookie, or checks it on subsequent requests. `authorization()` (the auth gate) is a `return null` stub. Net effect: **the template has no enforceable session at all**.
- Files:
    - `src/modules/session/server/actions.ts:24, 57` — token generation
    - `src/modules/session/server/queries.ts:9-29` — `authorization` and `getSession` are stubs
    - `src/modules/session/components/session.tsx:9-11` — server-side session hydration silently swallows error and renders unauthenticated tree
- Current mitigation: None.
- Recommendations: Decide on a session strategy (httpOnly cookie + signed JWT, opaque token + Redis, NextAuth/Auth.js, etc.) and implement it in `authorization()`, `getSession()`, `signIn`, `signUp`, and `signOut` together. Until then, **this template must not be deployed to a production environment with real users**. Document the decision in `src/modules/session/AGENTS.md` (does not exist yet).

### Client store (`SessionProvider`) trusts whatever the server hydration returns, including `null` — INTENTIONAL TEMPLATE GAP (Medium)

- Risk: `Session` server component does `if (error) return children;` (`src/modules/session/components/session.tsx:10`), which means *any* failure inside `getSession()` silently downgrades the page to "logged out" without surfacing the error or distinguishing a real failure from an unauthenticated visitor.
- Files: `src/modules/session/components/session.tsx:9-11`
- Current mitigation: None — error is swallowed.
- Recommendations: Once `getSession()` is implemented, log the error (`logger.error`) and decide explicitly between (a) downgrading to anonymous, (b) showing an error boundary, or (c) redirecting to a maintenance page.

### `useUser()` throws on render when no user — REAL CONCERN (Low)

- Risk: `useUser` does `if (!user || !token) throw new Error(...)` *during render* (`src/modules/session/hooks/use-user.ts:14`). If a developer mistakenly drops `useUser()` in a public page or in a race during sign-out, React will throw a runtime error and surface it to users. There is no error boundary in the template.
- Files: `src/modules/session/hooks/use-user.ts:14`, `src/app/layout.tsx` (no error boundary)
- Current mitigation: Documented in AGENTS.md that `useUser()` is for authenticated-only UI.
- Recommendations: Add a top-level error boundary in `src/app/`, or change `useUser` to return `{ user: null, ... }` and let consumers branch. The throw-during-render pattern is intentional ("fail loudly"), but should be paired with an error boundary.

### Hardcoded secrets — NONE FOUND (informational)

- Scanned: `grep` of `src/` for `secret`, `key`, `token`, `password`, `bearer`, hex/base64 patterns.
- Findings: The only hardcoded credentials are the seed mock-user passwords (`"12345"`) in `src/modules/database/models/user.ts`. Those are plainly seed data and acceptable in a template, but should be deleted or replaced before any project goes public.
- `.env.example` (`/Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.env.example`) contains only `NEXT_PUBLIC_APP_NAME="wolfden"` — no secrets.

---

## Performance Bottlenecks

None identified. The template is small enough (760 LOC across `src/`) that there are no hot paths. The mock DB is a `find()` over an array of 2 entries; a real implementation will replace this anyway.

One forward-looking note (REAL CONCERN, Low):

### `serialize()` is recursive without cycle protection — REAL CONCERN (Low)

- Problem: Cyclic references (e.g., a Mongoose-style document with a back-reference) will cause infinite recursion / stack overflow.
- Files: `src/services/serialize.ts:16-49`
- Cause: No `WeakSet` of visited objects.
- Improvement path: Add a visited set passed through recursive calls, throw a typed `Exception` on cycle detection. Low priority until a real ORM is wired in.

---

## Fragile Areas

### `Exception.from` / `Exception.isException` rely on the ambient `ExceptionCode` enum — REAL CONCERN (Medium)

- Files: `src/services/exception.ts:25-41`, `src/types/global.d.ts:5-17`
- Why fragile: `ExceptionCode` is `declare enum` in `global.d.ts` — i.e., a TypeScript type-only declaration with **no runtime emit**. The runtime checks at `exception.ts:26, 39` (`ExceptionCode[error.code as keyof typeof ExceptionCode]`) work today only because TypeScript compiles `declare enum` member access to a string literal, **but** the bracket lookup `ExceptionCode[...]` at runtime will be `undefined` for *every* code, because `ExceptionCode` itself does not exist at runtime. This means `Exception.isException` and `Exception.from` will silently fall through their happy paths and may misclassify thrown objects.
- Safe modification: Convert `declare enum` to a real `enum` exported from a `.ts` file, OR replace the runtime guards with a `Set<string>` of valid codes that lives in the same file as the enum declaration. This is the single most impactful real bug in the codebase, but the symptoms are masked because nothing currently throws non-`Exception` errors that contain a `code` field.
- Test coverage: Zero (no test infrastructure — see "Test coverage gaps" below).

### Cross-module imports (`session/` → `database/`) are intentional, but enforcement is by convention only — INTENTIONAL TEMPLATE GAP (Low)

- Files: `src/modules/session/server/actions.ts:3-4`, `src/modules/session/types/user.ts:1`
- Why fragile: AGENTS.md (`src/modules/AGENTS.md:16-25`) defines two import directions: domain → infra is allowed, domain → domain is forbidden. There is no ESLint rule enforcing this; the only check is human review.
- Safe modification: Add `eslint-plugin-boundaries` (or `eslint-plugin-import` with `no-restricted-paths`) to make the rule machine-enforceable. Consider this for the first project that builds a second domain module on top of the template.

### Reliance on `LayoutProps<"/">` from Next 16 typed-routes — REAL CONCERN (Low)

- Files: `src/app/layout.tsx:21`
- Why fragile: `LayoutProps<"/">` is a global type emitted by Next.js into `.next/types/`. It works today because `tsconfig.json` includes `.next/types/**/*.ts`. If the user runs `tsc` before `next dev` / `next build` on a clean checkout (CI without prior generation), the type will be missing and the build will fail with a confusing "cannot find name" error.
- Safe modification: Document the dev-server-first build order, or fall back to `{ children: React.ReactNode }` for the root layout's prop type.

---

## Scaling Limits

### Mock in-memory database has no concurrency, persistence, or query semantics — INTENTIONAL TEMPLATE GAP (High)

- Current capacity: Single Node process, 2 seed users, mutations lost on restart.
- Files: `src/modules/database/index.ts`, `src/modules/database/models/user.ts`
- Limit: Multi-worker Next deployments will see divergent user lists per worker (each worker imports its own array). No transactions, no indexes, no joins, no migrations.
- Scaling path: Replace `src/modules/database/index.ts` with a real client (Prisma, Drizzle, MongoDB native, etc.). The contract `db.Users` is intentionally narrow — consumers do `db.Users.find(...)`, `db.Users.some(...)`, `db.Users.push(...)`. A real swap will require updating every call site OR wrapping the real client to expose the same array-shaped surface. **Recommend:** when implementing, change the contract to `db.Users.findOne({ email })`, `db.Users.create(data)`, etc., to match what real ORMs expose, and update the two call sites in `src/modules/session/server/actions.ts:20, 40, 55`.

---

## Dependencies at Risk

### Next.js 16.2.6 — REAL CONCERN (Medium)

- Risk: Next 16 is a very recent major release. AGENTS.md (`AGENTS.md:9-15`) explicitly warns that LLM training data predates this version and that APIs may differ. Patterns commonly assumed by tooling (e.g., `getServerSideProps`, `next/router`, page-level `use server`) are gone or moved.
- Impact: Any LLM-generated code or copy-pasted snippet from older docs is liable to silently use a deprecated API. The build will surface most of these, but type-only / runtime-only divergences may not.
- Migration plan: Not a migration — a discipline. AGENTS.md already mandates checking `node_modules/next/dist/docs/` before using Next APIs. Add a CI step that fails on the deprecation flags Next 16 emits.

### `reactCompiler: true` in `next.config.ts` — REAL CONCERN (Medium)

- Risk: The React Compiler (`babel-plugin-react-compiler@1.0.0`) is enabled globally (`next.config.ts:5`). It auto-memoizes components and hooks; while v1 is GA, edge cases around `useStore`-style external store subscriptions (which the codebase uses heavily for Zustand — `src/modules/session/hooks/use-auth.ts`, `use-user.ts`) can produce subtly different behaviour than hand-written React.
- Impact: Stale UI on sign-in/sign-out transitions, or unnecessary re-renders, may appear without an obvious culprit.
- Migration plan: Keep the flag, but (a) verify Zustand selectors still re-subscribe correctly in production builds, (b) consider adding the React Compiler ESLint rules (`eslint-plugin-react-compiler`) to surface compiler-incompatible patterns at lint time.

### `ignoreScripts: ["sharp", "unrs-resolver"]` + `trustedDependencies` for the same packages — REAL CONCERN (Low)

- Files: `package.json:29-36`
- Risk: `ignoreScripts` and `trustedDependencies` together make Bun-specific install behaviour. On `npm`/`pnpm`/`yarn` CI, the install will succeed but `sharp` may fail to resolve native binaries at runtime (used by `next/image` for image optimization). The `bun.lock` (108 KB, committed) is the canonical lockfile.
- Impact: Forces all contributors and CI to install via Bun. A teammate using `pnpm` will get a working install but a broken `next/image`.
- Recommendations: Document Bun-only installs in the README (currently the README still shows `npm/yarn/pnpm/bun` from the create-next-app boilerplate). Either drop the README alternatives or commit a secondary lockfile and a CI matrix.

---

## Missing Critical Features

### No tests, no test runner, no test infrastructure — INTENTIONAL TEMPLATE GAP (High)

- Problem: Zero `*.test.*`, `*.spec.*`, no `vitest.config.*`, no `jest.config.*`, no `playwright.config.*`. `package.json` has no `test` script. `.gitignore` reserves `/coverage` (`/.gitignore:14`) but nothing produces coverage output.
- Blocks: Any refactor confidence (especially for the `Exception.from` / `ExceptionCode` runtime issue flagged above), any CI gating, any regression detection.
- Recommendations: Wire `vitest` (Bun-native), add a `test` script in `package.json`, and seed it with at least one test per file under `src/services/` (those are the load-bearing primitives). Update AGENTS.md with the testing convention.

### No CI configuration — INTENTIONAL TEMPLATE GAP (Medium)

- Problem: No `.github/workflows/`, no `.gitlab-ci.yml`, no `bitbucket-pipelines.yml`. The `bun lint` script exists but never runs on push.
- Blocks: Style/typecheck regressions can ship to `main` undetected.
- Recommendations: Minimal GitHub Actions workflow that runs `bun install --frozen-lockfile`, `bun lint`, `tsc --noEmit`, and (once tests exist) `bun test`.

### No observability hooks — INTENTIONAL TEMPLATE GAP (Medium)

- Problem: `Logger` writes to `console.*` only. There is no Sentry, no OpenTelemetry, no log aggregation.
- Blocks: Production debugging.
- Recommendations: Optional. The `Logger` class is the natural insertion point — add a `transport` option or subclass for projects that need structured logs.

### `src/components/` and `src/hooks/` are empty — INTENTIONAL TEMPLATE GAP (Low)

- Problem: Both directories exist with `.` and `..` only.
- Blocks: Nothing — AGENTS.md explicitly says "vacío — se llena cuando aparece" (`AGENTS.md` lines describing each directory).
- Recommendations: None. This is an intentional placeholder for shared UI/hooks. Optionally drop a `.gitkeep` so the directory survives a fresh clone (currently both directories are tracked because of macOS metadata, but that is brittle).

### README is the create-next-app default — REAL CONCERN (Low)

- Problem: `README.md` is the unmodified `create-next-app` README. AGENTS.md is the actual project documentation but is invisible to anyone landing on the GitHub page.
- Blocks: New contributors won't find AGENTS.md without being told.
- Recommendations: Replace `README.md` with a 1-paragraph description + a link to `AGENTS.md` and `src/modules/AGENTS.md`.

---

## Test Coverage Gaps

> Entire repository has zero tests. The list below identifies the highest-leverage targets for the first batch of tests, all REAL CONCERNS at varying priorities.

### `Exception.from` / `Exception.isException` runtime behaviour — REAL CONCERN (High)

- What's not tested: The `declare enum` runtime issue described in "Fragile Areas". Behaviour with plain `Error`, with custom shapes, with `null`/`undefined`, with cyclic objects.
- Files: `src/services/exception.ts`
- Risk: This is the foundation of every error path in the app. If `isException` returns the wrong answer, every `safe()` wrapper misclassifies errors.
- Priority: High.

### `safe()` happy path, error path, and Next navigation re-throw — REAL CONCERN (High)

- What's not tested: Tuple shape on success, tuple shape on `Exception` throw, re-throw of `redirect()`/`notFound()` digests, serialization correctness on returned objects.
- Files: `src/services/safe.ts`
- Risk: Every server action depends on this contract. A regression in the `digest` check would silently swallow `redirect()` calls and return `[error, null]` to the UI instead of navigating.
- Priority: High.

### `serialize()` edge cases — REAL CONCERN (Medium)

- What's not tested: `Date` → ISO conversion, `_id`/`__v`/`password` stripping, nested arrays, `Buffer`-like non-plain objects, `null` and `undefined` inputs at top level.
- Files: `src/services/serialize.ts`
- Risk: Password leakage to clients if the strip key list silently fails on a nested path.
- Priority: Medium.

### `validate()` error shape — REAL CONCERN (Medium)

- What's not tested: That zod issues are mapped to `details.params` correctly and that the i18n keys survive intact through the `Exception` round-trip.
- Files: `src/services/validate.ts`
- Risk: i18n on the client breaks silently if the param shape drifts.
- Priority: Medium.

### Session module flows — REAL CONCERN (Medium, gated on implementation)

- What's not tested: `signIn`, `signUp`, `signOut`, `forgotPassword`, `resetPassword`, `authorization`, `getSession`.
- Files: `src/modules/session/server/actions.ts`, `src/modules/session/server/queries.ts`
- Risk: Most of these are stubs today, but as the template's auth backend gets implemented in downstream projects, these tests become the regression safety net.
- Priority: Becomes High once auth is implemented; Medium today.

---

## Tooling & Build Concerns

### Bun lockfile is the only lockfile — REAL CONCERN (Low)

- Files: `bun.lock` (108466 bytes), no `package-lock.json` / `yarn.lock` / `pnpm-lock.yaml`
- Impact: CI must use Bun. Some hosted CI runners (notably stock GitHub Actions Ubuntu images) require an explicit `oven-sh/setup-bun@v2` action.
- Recommendations: Document in README; pin Bun version (e.g., `.bun-version` file).

### `next.config.ts` is otherwise empty — INTENTIONAL TEMPLATE GAP (Low)

- Files: `next.config.ts:3-6`
- Impact: No `images.remotePatterns`, no `headers()` (so no CSP / HSTS / X-Frame-Options at the framework level), no `redirects()`, no `i18n` config, no `experimental.serverActions` body-size override (Next 16 default is 1 MB).
- Recommendations: Add a security-headers block (CSP, Strict-Transport-Security, X-Content-Type-Options, Referrer-Policy) before any production deploy. Doing this in the template would be opinionated; flagging it here so the first project consuming the template doesn't ship without it.

### No Prettier / ESLint hook on commit — REAL CONCERN (Low)

- Files: No `.husky/`, no `lint-staged` config in `package.json`.
- Impact: Style drift relies on contributors running `bun lint` manually.
- Recommendations: Add `lint-staged` + `husky` (or Bun equivalent), or rely on CI lint enforcement.

---

## Documentation / Naming Concerns

### Typo: `enviroments.ts` — REAL CONCERN (Low)

- Files: `src/constants/enviroments.ts` (correct spelling: `environments.ts`)
- Impact: Minor. Will propagate to import paths across every future module unless renamed early.
- Fix approach: Rename now (only one importer today: `src/constants/index.ts:1`).

### `// Add logic …` comments scattered across `session/server/` — INTENTIONAL TEMPLATE GAP (Low)

- Files: `src/modules/session/server/queries.ts:21`, `src/modules/session/server/actions.ts:39, 68, 81, 96`
- Impact: Five explicit "fill me in" markers. These are the canonical TODO list for any project consuming the template — once auth/session is wired, all five disappear. No `TODO`/`FIXME`/`HACK`/`XXX` comments exist anywhere in `src/`.

### JSDoc claim vs reality on `DBUser.password` — REAL CONCERN (Low)

- Files: `src/modules/database/types/user.ts:8` says `/** Password hasheada */`
- Impact: The seed data and `signUp` both store plaintext (see "Plaintext passwords" above). The doc comment is aspirational. Either implement hashing or update the comment to `/** Password — must be hashed before storage */`.

---

## Cross-Cutting Verifications (Audit Trail)

The following AGENTS.md rules were cross-checked against the codebase as part of this audit:

| Rule | Result | Files audited |
| ---- | ------ | ------------- |
| `process.env` only in `src/constants/enviroments.ts` | PASS | Only hits: `src/constants/enviroments.ts:1, 2`. No violations elsewhere. |
| `Exception` codes must be declared in `ExceptionCode` (`src/types/global.d.ts`) | PASS | All codes used (`UNAUTHORIZED`, `INVALID_REQUEST_BODY`, `INTERNAL_SERVER_ERROR`, `WRONG_CREDENTIALS`, `USER_EXISTS`, `USER_NOT_FOUND`) are declared. |
| No domain-to-domain imports between modules | PASS (vacuous — only one domain-ish module exists) | Only cross-module imports are infra → infra (`session` → `database`), explicitly allowed by `src/modules/AGENTS.md:24`. |
| No DB access outside `@/modules/database` | PASS | Only `src/modules/session/server/actions.ts:3` imports `db`. |
| Server actions use `safe()` + `Logger` + `Exception` + `validate()` | PASS | All actions/queries in `src/modules/session/server/` follow the pattern. |
| Hardcoded secrets | PASS (none) | Seed plaintext passwords (`"12345"`) flagged separately as intentional template seed data. |

---

*Concerns audit: 2026-05-10*
