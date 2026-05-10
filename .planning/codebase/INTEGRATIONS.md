# External Integrations

**Analysis Date:** 2026-05-10

> This is a **template repository** (`template-next-wolfden`) intended as the base for future projects. It ships with **zero real external integrations**: no third-party SDKs, no HTTP clients, no cloud providers wired up. The persistence layer is an in-memory mock designed to be swapped for a real database without touching consumers. Document below reflects the current "stub" state and the contracts that real integrations will plug into.

## APIs & External Services

**Third-party SDKs:**
- None detected. There are no Stripe, Supabase, Auth0, AWS, Google, OpenAI, or similar SDKs in `package.json`. The full runtime dependency list is `next`, `react`, `react-dom`, `zod`, `zustand`.

**Outbound HTTP:**
- None. No `fetch`, `axios`, `ky`, or `undici` calls exist in `src/` (only `next/font/google` is used at build time for Geist fonts in `src/app/layout.tsx`).

**Inbound HTTP:**
- Only Next.js App Router pages (`src/app/page.tsx`, `src/app/layout.tsx`). No `route.ts` handlers, no API routes, no webhook endpoints.

## Data Storage

**Databases:**
- **In-memory mock** — `src/modules/database/index.ts` exposes `db = { Users: UserModel }` where `UserModel` (`src/modules/database/models/user.ts`) is a hard-coded `DBUser[]` with two seed users (`joe.doe@example.com`, `jane.doe@example.com`).
- The contract is `db.<Collection>` arrays typed against `src/modules/database/types/*`. `src/modules/database/types/common.ts` defines `CommonID`, `CommonMetadata`, `CommonEnable` mixed into entity types via intersection (see `src/modules/database/types/user.ts`).
- Collection enum lives in `src/types/global.d.ts` as `DBCollection` (currently only `USERS = "users"`).
- **Replacement plan:** AGENTS.md states the contract is stable and the mock can be swapped for a real DB connection without touching consumers. Any real driver (Mongo, Postgres, etc.) goes inside `src/modules/database/` only.

**File Storage:**
- None. No S3, GCS, Cloudflare R2, or Vercel Blob client. `public/` only contains static SVGs (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`).

**Caching:**
- None. No Redis, Upstash, or in-process cache layer beyond Next.js' built-in fetch/data cache (which is unused since there are no `fetch` calls).

## Authentication & Identity

**Auth Provider:**
- **Custom, stubbed.** There is no third-party auth provider (no NextAuth/Auth.js, Clerk, Supabase Auth, etc.). All auth lives in the `session` infrastructure module.
- Implementation surface:
  - Server actions in `src/modules/session/server/actions.ts` (`signIn`, `signUp`, `signOut`, `forgotPassword`, `resetPassword`). `signIn`/`signUp` currently match against the in-memory `db.Users` and return a `crypto.randomUUID()` token. `signOut`, `forgotPassword`, `resetPassword` are stubs with TODO bodies.
  - Server queries in `src/modules/session/server/queries.ts`: `authorization()` always returns `null`, `getSession()` always returns `null`. These are the seams a real auth backend will fill.
  - Validators in `src/modules/session/server/validator.ts` (`SignInBody`, `SignUpBody`, `ForgotPasswordBody`, `ResetPasswordBody`) — all error messages are i18n keys (e.g. `"auth.email.required"`).
  - Client store at `src/modules/session/store/session.ts` (Zustand `createStore` + `SessionStoreContext`). Exposed via hooks `useAuth` (`src/modules/session/hooks/use-auth.ts`) and `useUser` (`src/modules/session/hooks/use-user.ts`).
  - Mounted from `src/app/layout.tsx` via `<Session>` (`src/modules/session/components/session.tsx`), which awaits `getSession()` then hydrates the `SessionProvider`.
- Token lifetime: `SESSION_EXPIRES_IN = 1000 * 60 * 60 * 24 * 7` (7 days), defined in `src/constants/index.ts`.
- Storage key for the client token: `SESSION_STORAGE = "${APP_NAME}:auth:token"` (also `src/constants/index.ts`). No code currently reads/writes browser storage; this is a placeholder for real session persistence.

## Monitoring & Observability

**Error Tracking:**
- None. No Sentry, Datadog, Bugsnag, or Rollbar SDK. Errors are normalized via the `Exception` class (`src/services/exception.ts`) and surfaced through the `safe()` wrapper (`src/services/safe.ts`) as `[error, data]` tuples.

**Logs:**
- In-process console logger only — `Logger` class at `src/services/logger.ts`. Instances are created per file (`new Logger("modulo/archivo")`) with colored `log` / `info` / `warn` / `error` methods plus a `timer(label)` helper. Output goes to `console.*`. No external sink.

**Metrics / APM:**
- None.

## CI/CD & Deployment

**Hosting:**
- No committed deployment config. README.md still references the default Vercel deploy flow (`vercel.com/new`) inherited from `create-next-app`, and `.gitignore` excludes `.vercel`, so Vercel is the implicit target. Nothing else is wired.

**CI Pipeline:**
- None. No `.github/workflows/`, no `.gitlab-ci.yml`, no CircleCI/Drone config.

**Container/Runtime config:**
- No `Dockerfile`, `docker-compose.yml`, `fly.toml`, `railway.json`, etc.

## Environment Configuration

**Required env vars:**
- `NEXT_PUBLIC_APP_NAME` — App identifier used to build the session storage key. Read in `src/constants/enviroments.ts` (default fallback `"_template"`). Example value `"wolfden"` lives in `.env.example`.
- `NODE_ENV` — Standard Next.js variable; consumed by `src/services/validate.ts` to gate dev-only validation warnings.

**Secrets location:**
- None committed. `.env*` files are git-ignored. Only `.env.example` is tracked. There are no committed `credentials.json`, `*.pem`, or service-account files.
- AGENTS.md mandates that **all** `process.env` access lives in `src/constants/enviroments.ts`. New env vars must be added there as exported constants — never read from elsewhere.

## Webhooks & Callbacks

**Incoming:**
- None. The `src/app/` tree contains only `layout.tsx` and `page.tsx`; no `route.ts` handlers exist.

**Outgoing:**
- None. No outbound HTTP, no scheduled jobs, no message brokers.

## Integration Seams (for future projects building on this template)

When wiring real integrations, respect the established contracts:

| Concern | Where to plug it in |
|---|---|
| Real database driver | Inside `src/modules/database/` only. Keep `db = { Users: ..., ... }` shape so consumers stay unchanged. Add new collection names to `DBCollection` in `src/types/global.d.ts`. |
| Real auth backend | Replace stubs in `src/modules/session/server/actions.ts` and `src/modules/session/server/queries.ts`. `authorization()` is the single auth-gate consumed by every other module's server actions. |
| New env vars | Add as exports in `src/constants/enviroments.ts` and document in `.env.example`. Never read `process.env` elsewhere. |
| New error codes | Add to `ExceptionCode` enum in `src/types/global.d.ts` before throwing them via `new Exception(code, status, { message: "i18n.key" })`. |
| External SDK calls | Wrap in `safe()` from `src/services/safe.ts` so failures normalize to `[error, data]` and Next.js `redirect`/`notFound` propagate correctly (see `isNextNavigationError` in `src/services/safe.ts`). |
| Logging for an integration | `new Logger("<modulo>/<archivo>")` per file in `src/services/logger.ts`. |

---

*Integration audit: 2026-05-10*
