# External Integrations

**Analysis Date:** 2026-07-21

> This is a template scaffold. Most third-party integrations are intentionally deferred behind **adapter modules** with a mock default, so vendor lock-in lives in consumer code (their `instrumentation.ts`), never in the template. What ships today: a real MongoDB/Mongoose data layer, cookie-based i18n/session/theme, and mock email/upload adapters.

## APIs & External Services

**Email (adapter pattern — `src/modules/email/`):**
- Provider - None wired. Ships a `mock` driver only (`src/modules/email/server/adapters/mock.ts`), auto-registered eagerly from the barrel `src/modules/email/index.ts`.
- Interface - `EmailService.send({ to, template, data })` (`src/modules/email/types/service.ts`), typed by a discriminated union on the `template` literal (`src/modules/email/types/template.ts`, currently only `_placeholder`; Phase 8 adds `verify-email`, `reset-password`).
- Factory - `getEmailService()` / `registerEmailDriver()` (`src/modules/email/server/factory.ts`).
- Selection env var - `EMAIL_DRIVER` (unset → falls back to `"mock"`). Read via `src/constants/environments.ts`.
- Real driver (e.g. Resend/Mailgun) - Registered by the consumer from `instrumentation.ts` (NOT shipped in template). SDK imports live in the consumer's adapter file.

**File Upload (adapter pattern — `src/modules/upload/`):**
- Provider - None wired. Ships a `mock` driver only (`src/modules/upload/server/adapters/mock.ts`), auto-registered from `src/modules/upload/index.ts`.
- Interface - `UploadService.put/getUrl/delete` (`src/modules/upload/types/service.ts`); `PutInput = { file: Buffer; mime; name; key? }`.
- Factory - `getUploadService()` / `registerUploadDriver()` (`src/modules/upload/server/factory.ts`).
- Selection env var - `UPLOAD_DRIVER` (unset → `"mock"`).
- Mock behavior - Writes to `.dev/uploads/<key>` and returns local URLs `/api/dev/uploads/<key>`; keys sanitized by `generateUploadKey()` (`src/modules/upload/helpers/key-generator.ts`).
- Real driver (S3, Vercel Blob, UploadThing) - Registered by consumer from `instrumentation.ts`; accepts `Buffer` directly.

**Observability (hooks only — no SDK):**
- `Logger.onLog(handler)` and `Exception.onReport(handler)` are pub/sub hooks (`src/services/logger.ts`, `src/services/exception.ts`) for the consumer to plug remote transports (Sentry/Axiom/Datadog) from `instrumentation.ts`. The template references no observability SDK.

## Data Storage

**Databases:**
- MongoDB (real integration) via Mongoose `8.24.0`.
  - Connection env var: `MONGODB_URI` (read only in `src/constants/environments.ts`).
  - Client: Mongoose. Connection established/cached in `src/modules/database/connect.ts` (`connect()` idempotent, cached on `globalThis.__mongoose` for HMR + serverless warm reuse; `bufferCommands: false`, `serverSelectionTimeoutMS: 5000`, `maxPoolSize: 10`).
  - Access rule: ALL data access goes through `import { db } from "@/modules/database"`. `db.Users` is a Mongoose `Model<DBUser>` (`src/modules/database/index.ts` → `src/modules/database/users/model.ts`).
  - Server actions call `await connect()` before touching `db` (e.g. `src/modules/session/server/actions.ts`).
  - Custom plugins: auto-increment (`src/modules/database/plugins/auto-increment.ts`) and soft-delete (`src/modules/database/plugins/soft-delete.ts`).
  - Local topology: `mongo:7` single-node replica set `rs0` via `docker-compose.yml`. Replica set is required by the connection URI.
  - Error: missing `MONGODB_URI` throws `Exception("DB_URI_REQUIRED", 500)`, masked to the client by the `DB_` sensitive prefix in `src/services/safe.ts`.

**File Storage:**
- Local filesystem only (dev), via the mock upload adapter writing to `.dev/uploads/` (git-ignored). Production requires a real registered driver.

**Caching:**
- None. (The only cache is the module-level Mongoose connection cache on `globalThis`.)

## Authentication & Identity

**Auth Provider:**
- Custom, in-module (`src/modules/session/`) — no external identity provider.
- Session token: opaque `crypto.randomUUID()` minted in `src/modules/session/server/actions.ts` (`signIn`/`signUp`). **v1 stores passwords in plaintext** (`src/modules/database/users/types.ts` notes Phase 8 will introduce argon2id) — placeholder, not production auth.
- Token transport: HTTP cookie named `SESSION_STORAGE` (`${APP_NAME}:auth:token`, `src/constants/index.ts`), read server-side via `cookies()` in `src/modules/session/server/queries.ts` (`authorization()` / `getSession()`).
- `SESSION_SECRET` env var is declared as a stub in `src/constants/environments.ts` (Phase 8, AUTH-10) — not yet load-bearing.
- Auth gate: protected server actions call `authorization()` before validating input.

## Monitoring & Observability

**Error Tracking:**
- None shipped. Pluggable via `Exception.onReport(handler)` (fire-and-forget from `safe.ts` catch path; handler receives the real error code even when masked to the client).

**Logs:**
- Structured `Logger` (`src/services/logger.ts`), one per file (`new Logger("module/file")`), ANSI-formatted to stdout. Remote log shipping via `Logger.onLog(handler)`.

**Tracing / Correlation:**
- Correlation-id (`x-request-id`) generated/sanitized in `src/proxy.ts` (inbound reused if it matches `/^[\w-]{1,128}$/`, else `nanoid(12)`). Auto-injected into every `LogEntry` and `Exception.details` via the reader pattern (`src/services/correlation.ts`, `AsyncLocalStorage`), scope re-established in `src/services/safe.ts` from the request header. Response always echoes `x-request-id`.

## CI/CD & Deployment

**Hosting:**
- Vercel (implicit — `.gitignore` ignores `.vercel`; README retains default deploy hint). No committed deploy config (`Dockerfile`/`vercel.json` absent).

**CI Pipeline:**
- None committed (no `.github/workflows/`, no CI config). Local verification via `bun run check:foundations` (`scripts/check-foundations.ts`) and `bun lint`.

**Container:**
- `docker-compose.yml` provides local MongoDB only (dev infra, not an app deploy artifact).

## Environment Configuration

**Required env vars (read exclusively in `src/constants/environments.ts`):**
- `NEXT_PUBLIC_APP_NAME` - App name / cookie namespace prefix (default `"_template"`).
- `MONGODB_URI` - MongoDB connection string (required for any DB-touching action).

**Stubbed / optional env vars (declared, phase-gated):**
- `SESSION_SECRET` - Phase 8 auth signing.
- `EMAIL_DRIVER` - Selects email adapter (default `mock`).
- `UPLOAD_DRIVER` - Selects upload adapter (default `mock`).
- `NODE_ENV` - Standard; gates dev-only routes/mocks.

**Secrets location:**
- `.env*` files (all git-ignored except `.env.example`). No secrets committed. `.pem` files git-ignored.

## Webhooks & Callbacks

**Incoming:**
- Dev-only route handler `src/app/api/dev/uploads/[...key]/route.ts` (`GET`) serves mock-uploaded files. Returns 404 under `NODE_ENV === "production"`; rejects `..`/NUL path segments. Not a real webhook — a local static-serve shim.

**Outgoing:**
- None.

## Locale / i18n Integration

- next-intl `4.12.0`, cookie-based. Plugin entry `src/modules/intl/request.ts` (custom path via `createNextIntlPlugin`).
- Locale cookie `LOCALE_COOKIE` (`${APP_NAME}:locale`, `src/constants/index.ts`). Resolution order: `user.preferences.locale` → cookie → `Accept-Language` → `DEFAULT_LOCALE` ("en"). Supported: `en`, `es` (`src/modules/intl/constants/locales.ts`).
- Catalogs `src/modules/intl/locales/{en,es}.json` are public (no secrets/PII).

---

*Integration audit: 2026-07-21*
