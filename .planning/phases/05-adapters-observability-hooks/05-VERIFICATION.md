---
phase: 05-adapters-observability-hooks
verified: 2026-06-04T00:46:57Z
status: passed
score: 7/7 must-haves verified
overrides_applied: 0
---

# Phase 5: Adapters & Observability Hooks — Verification Report

**Phase Goal:** Cualquier proyecto consumidor puede enchufar Resend/Mailgun/Nodemailer (email), S3/UploadThing/Vercel Blob (uploads) y Sentry/Axiom (error tracking) sin que la plantilla mencione ningún SDK específico; los logs y exceptions cargan automáticamente un correlation-id por request.
**Verified:** 2026-06-04T00:46:57Z
**Status:** passed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | ADPT-01/02: `EmailService` interface + `getEmailService()` factory — consumer can plug in any email driver without the template mentioning Resend/Mailgun/Nodemailer SDK | VERIFIED | `src/modules/email/types/service.ts` exports `EmailService` interface; `src/modules/email/server/factory.ts` exports `getEmailService()` + `registerEmailDriver()`. Factory reads `EMAIL_DRIVER ?? MOCK_DRIVER`. No vendor SDK imported anywhere in the template. |
| 2 | ADPT-03/04: `UploadService` interface + `getUploadService()` factory — consumer can plug in S3/UploadThing/Vercel Blob without SDK in the template | VERIFIED | `src/modules/upload/types/service.ts` exports `UploadService` + `PutInput`; `src/modules/upload/server/factory.ts` exports `getUploadService()` + `registerUploadDriver()`. No S3/Blob/UploadThing SDK imported in template. |
| 3 | ADPT-05: `Logger.onLog(handler)` hook for remote transports (Sentry/Axiom/Datadog) — no SDK shipped | VERIFIED | `src/services/logger.ts` line 30: `static onLog(handler: LogHandler): () => void`. Fire-and-forget dispatch loop at lines 87-96. Returns unsubscribe. `LogEntry` + `LogHandler` types exported. |
| 4 | ADPT-06: `Exception.onReport(handler)` hook for error trackers — dispatch before masking so handler sees real code, not `INTERNAL_SERVER_ERROR` | VERIFIED | `src/services/exception.ts` lines 82-100: `static onReport` + `static dispatchReport`. `src/services/safe.ts` lines 136-141: `dispatchReport` fires BEFORE `isSensitive` masking branch. Smoke invariant D-51 #5 confirms `EMAIL_DRIVER_NOT_REGISTERED` fires onReport with real code while client receives `INTERNAL_SERVER_ERROR/500`. |
| 5 | ADPT-07: Request correlation-id auto-injected into every `LogEntry.correlationId` and `Exception.details.correlationId` without caller doing anything | VERIFIED | Inversion-of-control pattern: `correlation.ts` self-registers via `Logger.setCorrelationReader(correlation.get)` + `Exception.setCorrelationReader(correlation.get)` as side-effect. `safe.ts` reads `x-request-id` header and wraps work fn in `correlation.run(id, work)`. Smoke invariants D-51 #7 and Wave-0 A confirm auto-injection. |
| 6 | Correlation-id generated per-request in `proxy.ts`, propagated downstream via `NextResponse.next({ request: { headers } })` and upstream via response header | VERIFIED | `src/proxy.ts`: `nanoid(CORRELATION_ID_LENGTH)` generated or inbound validated against `/^[\w-]{1,128}$/`. `NextResponse.next({ request: { headers: requestHeaders } })` propagates downstream. `response.headers.set(CORRELATION_HEADER, id)` propagates upstream. No `correlation.run` in proxy.ts (intentional — known deviation, inversion-of-control). |
| 7 | Mocks write to `.dev/` (gitignored, never committed), not to `public/uploads/` | VERIFIED | `src/modules/email/server/adapters/mock.ts` line 7: `OUTBOX_DIR = ".dev/email-outbox"`. `src/modules/upload/server/adapters/mock.ts` line 7: `UPLOAD_DIR = ".dev/uploads"`. `.gitignore` line 48: `/.dev/` rule present. |

**Score:** 7/7 truths verified

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/services/correlation.ts` | ALS singleton + `correlation.run/get` helpers | VERIFIED | Exports `correlation` const with `run<T>(id, fn): T` and `get(): string \| undefined`. Contains `AsyncLocalStorage` from `node:async_hooks`. Self-registers IoC readers as side-effect. |
| `src/services/exception.ts` | `ExceptionCode` enum with 6 new Phase 5 members + `onReport`/`dispatchReport` + constructor reads correlationReader | VERIFIED | Lines 30-35: all 6 new codes present. Lines 82-100: `onReport` + `dispatchReport`. Lines 115-120: constructor reads `Exception.correlationReader()`. `public details` field at line 66. |
| `src/services/logger.ts` | `Logger.onLog` pub-sub + `emit()` reads correlationReader + `LogEntry`/`LogHandler` exported | VERIFIED | Lines 7-15: `LogEntry` + `LogHandler` exported. Line 30: `static onLog`. Line 55: `private emit`. Line 61: `correlationId: Logger.correlationReader()`. |
| `src/services/safe.ts` | ALS bridge (reads `x-request-id` header + wraps in `correlation.run`) + `shouldReport` + `dispatchReport` before masking | VERIFIED | Lines 111-117: `await headers()` try/catch. Line 163: `correlation.run(correlationId, work)` ternary. Lines 53-56: `shouldReport`. Lines 136-141: `dispatchReport` before `isSensitive` branch. |
| `src/proxy.ts` | Active proxy with correlation-id generation + header propagation | VERIFIED | `nanoid` imported. `INBOUND_REGEX` validation. `NextResponse.next({ request: { headers: requestHeaders } })`. Response header set. No `correlation.run`. No `runtime` export. |
| `src/constants/index.ts` | `CORRELATION_HEADER` + `CORRELATION_ID_LENGTH` exports | VERIFIED | Lines 13-14: `export const CORRELATION_HEADER = "x-request-id"` and `export const CORRELATION_ID_LENGTH = 12`. |
| `src/modules/email/index.ts` | Public barrel + eager mock register side-effect | VERIFIED | Line 9: `registerEmailDriver(MOCK_DRIVER, () => mockEmailService)` before exports. Exports `getEmailService`, `registerEmailDriver`, `MOCK_DRIVER`, type-only `EmailService`, `EmailTemplate`. |
| `src/modules/email/server/factory.ts` | Registry Map + `getEmailService` + `registerEmailDriver` + cache bust | VERIFIED | Line 11: `Map<string, EmailDriverFactory>`. Lines 25-31: `registerEmailDriver` with warn on duplicate + `cached = null`. Lines 43-52: `getEmailService` with `EMAIL_DRIVER ?? MOCK_DRIVER`. Throws `EMAIL_DRIVER_NOT_REGISTERED` when driver missing. |
| `src/modules/email/server/adapters/mock.ts` | Mock logs + writes to `.dev/email-outbox/` | VERIFIED | Lines 7-8: `OUTBOX_DIR = ".dev/email-outbox"`. Line 25: `"mock-" + nanoid(8)` ack-id. Collision-safe filename with id suffix. |
| `src/modules/email/types/service.ts` | `EmailService` interface typed by discriminated union | VERIFIED | `send<T extends EmailTemplate["template"]>` generic. Returns `Promise<{ id: string }>`. |
| `src/modules/email/types/template.ts` | Discriminated union with `_placeholder` variant | VERIFIED | `{ template: "_placeholder"; data: Record<string, never> }`. Phase 8 variants commented for extension. |
| `src/modules/email/constants/drivers.ts` | `MOCK_DRIVER = "mock" as const` | VERIFIED | File exists with correct export. |
| `src/modules/upload/index.ts` | Public barrel + eager mock register | VERIFIED | Line 10: `registerUploadDriver(MOCK_DRIVER, () => mockUploadService)` before exports. Exports `getUploadService`, `registerUploadDriver`, `MOCK_DRIVER`, `UploadService`, `PutInput`. |
| `src/modules/upload/server/factory.ts` | Registry + `getUploadService` + `registerUploadDriver` + `UPLOAD_DRIVER ?? MOCK_DRIVER` | VERIFIED | Mirror of email factory with upload-specific identifiers. Throws `UPLOAD_DRIVER_NOT_REGISTERED`. |
| `src/modules/upload/server/adapters/mock.ts` | Mock writes `.dev/uploads/<key>`, returns `/api/dev/uploads/<key>`, best-effort `delete` | VERIFIED | `UPLOAD_DIR = ".dev/uploads"`, `URL_PREFIX = "/api/dev/uploads"`. `put`, `getUrl`, `delete` implemented. `dirname(path)` fix for nested keys. ENOENT silenced in delete. |
| `src/modules/upload/helpers/key-generator.ts` | `generateUploadKey(name)` → `<nanoid(10)>/<slug>` | VERIFIED | File at correct path. `nanoid(10)` + slug regex chain. Fallback to `"file"` when slug empty. |
| `src/app/api/dev/uploads/[...key]/route.ts` | Dev-only route handler with `NODE_ENV` production guard + path-traversal sanitization | VERIFIED | Lines 24-26: production 404 guard. Lines 31-33: `..` and NUL char sanitization → 400. Line 36: `readFile(join(".dev/uploads", ...key))`. `Cache-Control: no-store`. `file as unknown as BodyInit` cast. |
| `scripts/check-foundations.ts` | Phase 5 smoke section — 16+ invariants covering all ADPT-01..07 | VERIFIED | Lines 363-555: Phase 5 banner + all D-51 #1-10 and Wave-0 A-F invariants. All pass: `bun run check:foundations` exits 0. |
| `AGENTS.md` | Three new sub-sections: Adapters, Observability, Correlation-ID | VERIFIED | Line 343: `### Adapters`. Line 382: `### Observability`. Line 420: `### Correlation-ID`. Each contains Patrones + Anti-patterns blocks. RESEARCH §Pitfall 1 override documented prominently in Correlation-ID anti-patterns. |
| `src/modules/intl/locales/en.json` + `es.json` | 4 new `errors.*` i18n keys with catalog parity | VERIFIED | Both catalogs contain `email_send_failed`, `invalid_mime_type`, `upload_failed`, `upload_too_large`. Parity confirmed by `bun run check:foundations`. |
| `.gitignore` | `/.dev/` ignore rule | VERIFIED | Line 48: `/.dev/` present. |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `src/services/correlation.ts` | `src/services/logger.ts` | `Logger.setCorrelationReader(correlation.get)` side-effect | VERIFIED | IoC inversion — logger does NOT import correlation; correlation registers itself |
| `src/services/correlation.ts` | `src/services/exception.ts` | `Exception.setCorrelationReader(correlation.get)` side-effect | VERIFIED | Same IoC pattern — client-safe since exception.ts has no `node:async_hooks` edge |
| `src/services/safe.ts` | `next/headers` | `await headers()` inside try/catch | VERIFIED | Line 113: `const requestHeaders = await headers()`. Caught when outside Next request scope |
| `src/services/safe.ts` | `src/services/correlation.ts` | `correlation.run(correlationId, work)` ternary | VERIFIED | Line 163: `return correlationId ? correlation.run(correlationId, work) : work()` |
| `src/services/safe.ts catch path` | `Exception.dispatchReport` | Called when `shouldReport(exception)` returns true, BEFORE `isSensitive` masking | VERIFIED | Ordering gate: `dispatchReport` at line ~137 precedes `isSensitive` at line ~146 |
| `src/proxy.ts` | `nanoid` | `nanoid(CORRELATION_ID_LENGTH)` for id generation | VERIFIED | Line 39: `nanoid(CORRELATION_ID_LENGTH)` |
| `src/proxy.ts` | `src/services/safe.ts` (downstream) | `NextResponse.next({ request: { headers: requestHeaders } })` → `headers().get(CORRELATION_HEADER)` | VERIFIED | Proxy sets header, safe.ts reads it. End-to-end correlation bridge. |
| `src/modules/email/index.ts` | `src/modules/email/server/factory.ts` + `adapters/mock.ts` | Eager side-effect `registerEmailDriver(MOCK_DRIVER, () => mockEmailService)` | VERIFIED | Line 9: register call is a top-level statement before re-exports |
| `src/modules/upload/index.ts` | `src/modules/upload/server/factory.ts` + `adapters/mock.ts` | Eager side-effect `registerUploadDriver(MOCK_DRIVER, () => mockUploadService)` | VERIFIED | Line 10: register call before exports |
| `src/modules/email/server/factory.ts` | `src/constants/environments.ts` | `EMAIL_DRIVER` read via `@/constants/environments` | VERIFIED | Line 1: `import { EMAIL_DRIVER } from "@/constants/environments"`. No `process.env` directly. |
| `src/modules/upload/server/factory.ts` | `src/constants/environments.ts` | `UPLOAD_DRIVER` read via `@/constants/environments` | VERIFIED | Line 1: `import { UPLOAD_DRIVER } from "@/constants/environments"`. No `process.env` directly. |
| `src/app/api/dev/uploads/[...key]/route.ts` | `src/constants/environments.ts` | `NODE_ENV` read for production guard | VERIFIED | Line 4: `import { NODE_ENV } from "@/constants/environments"`. |

### Data-Flow Trace (Level 4)

Not applicable — Phase 5 delivers service primitives, adapters, and a route handler that serves static file bytes, none of which render dynamic data from a DB query in the React rendering sense. The smoke script (`check-foundations.ts`) validates behavioral data flows end-to-end programmatically.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| All 16+ Phase 5 invariants pass (D-51 #1-10 + Wave-0 A-F) | `bun run check:foundations` | Exit 0, all `OK:` lines present including Phase 5 | PASS |
| Build compiles cleanly with all new types and wiring | `bun run build` | Exit 0, no errors in output | PASS |
| Phase 5 source files pass lint | `npx eslint src/services/correlation.ts src/services/exception.ts src/services/logger.ts src/services/safe.ts src/proxy.ts src/constants/index.ts src/modules/email/ src/modules/upload/ src/app/api/dev/` | No errors (only deprecation warnings from `boundaries` plugin, pre-existing) | PASS |
| No `process.env` access in email/upload modules | `grep -rn 'process.env' src/modules/email/ src/modules/upload/` | No output | PASS |
| No forbidden folders (client/, interfaces/, store/, components/, hooks/) in email/upload | `find src/modules/email src/modules/upload -type d | sort` | Only: constants, server, server/adapters, types, helpers (upload only) | PASS |
| `correlation.run` NOT present in `proxy.ts` as executable code | `grep -v comment src/proxy.ts \| grep correlation.run` | Only in JSDoc comment explaining WHY it is forbidden | PASS |
| No `runtime` export in `proxy.ts` | `grep 'export const runtime' src/proxy.ts` | No match | PASS |

### Probe Execution

No probe scripts declared in this phase. `scripts/check-foundations.ts` serves as the programmatic probe and was executed directly above with exit 0.

### Requirements Coverage

| Requirement | Source Plans | Description | Status | Evidence |
|-------------|-------------|-------------|--------|---------|
| ADPT-01 | 05-06 | `EmailService` interface in `src/services/email.ts` with `send(to, template, data)`. Implemented in `src/modules/email/types/service.ts`. | SATISFIED | `EmailService.send<T>` generic interface present; consumer calls `getEmailService().send({...})` |
| ADPT-02 | 05-06 | `getEmailService()` reads `EMAIL_DRIVER` env and returns implementation; projects plug in Resend/Mailgun/Nodemailer | SATISFIED | `email/server/factory.ts`: `EMAIL_DRIVER ?? MOCK_DRIVER`; `registerEmailDriver` available; no vendor SDK in template |
| ADPT-03 | 05-07 | `UploadService` interface with `put(file, key)` and `getUrl(key)`. Mock default writes to `.dev/` | SATISFIED | `upload/types/service.ts`: `put`, `getUrl`, `delete` methods. Mock writes to `.dev/uploads/`. Known deviation: `.dev/` not `public/uploads/` (intentional, documented in prompt) |
| ADPT-04 | 05-07 | `getUploadService()` reads `UPLOAD_DRIVER` env; projects plug in S3/UploadThing/Vercel Blob | SATISFIED | `upload/server/factory.ts`: `UPLOAD_DRIVER ?? MOCK_DRIVER`; `registerUploadDriver` available |
| ADPT-05 | 05-02 | `Logger` exposes `logger.onLog(handler)` for remote transport registration. No SDK shipped. | SATISFIED | `Logger.static onLog(handler)` returns unsubscribe. `LogEntry` includes `correlationId?`. Fire-and-forget dispatch. |
| ADPT-06 | 05-03, 05-04 | `Exception.onReport(handler)` for reporting to error trackers (Sentry/etc.) without vendor lock-in | SATISFIED | `Exception.onReport` + `Exception.dispatchReport`. Dispatch fires BEFORE masking (D-29 ordering verified by smoke #5 and #10). |
| ADPT-07 | 05-01, 05-02, 05-03, 05-04, 05-05 | Request correlation-id generated in `proxy.ts`, propagated via ALS, auto-injected in `Logger` and `Exception.details` | SATISFIED | Full IoC chain: proxy.ts → safe.ts (ALS bridge) → correlation.ts → Logger/Exception readers. Smoke invariants D-51 #7-9 + Wave-0 A-D all pass. |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| (none in Phase 5 files) | — | — | — | — |

Scan performed on all Phase 5 modified files. No TBD/FIXME/XXX markers. No hardcoded empty returns masquerading as real data. No placeholder stubs. The global `bun lint` shows 547 errors but all originate from `.claude/worktrees/` generated build artifacts and pre-existing generated files — not from Phase 5 source files. Phase 5 source files are lint-clean when scanned directly.

### Human Verification Required

The following behaviors require a live `bun dev` server to verify and cannot be confirmed programmatically in this context:

**1. End-to-end correlation-id flow (Manual M1)**

Test: Start `bun dev`. Trigger any `safe()`-wrapped server action. Inspect the response headers in browser dev-tools or via `curl -i`.
Expected: Response includes `x-request-id: <12-char-nanoid>`. The same id appears in server logs as `correlationId` on every `LogEntry` emitted within that request. Any `Exception` thrown inside that action's scope has `details.correlationId` matching the same id.
Why human: Requires live Next.js request cycle; `check-foundations.ts` exercises correlation in a script context without the Next headers pipeline.

**2. Dev upload route serving files (Manual M3)**

Test: Call `getUploadService().put({ file: Buffer.from("test"), mime: "text/plain", name: "test.txt" })`. Then `curl http://localhost:3000/api/dev/uploads/<returned-key>`.
Expected: Returns the file bytes with `Cache-Control: no-store` and HTTP 200.
Why human: Requires running Next dev server to serve the route handler.

**3. Production guard on dev route (Manual M4)**

Test: `NODE_ENV=production bun start`. `curl -i http://localhost:3000/api/dev/uploads/anything`.
Expected: HTTP 404 immediately.
Why human: Requires a production build served with `bun start`.

**4. Inbound `x-request-id` reuse (Manual M2)**

Test: `curl -H "x-request-id: my-trace-id" http://localhost:3000/api/any-endpoint`.
Expected: Response header `x-request-id: my-trace-id` (same id reused, not regenerated).
Why human: Requires live proxy + route to inspect response headers.

---

## Gaps Summary

No gaps. All 7 observable truths verified. All 20 required artifacts exist, are substantive, and are wired. All 7 ADPT requirements covered. All Phase 5 smoke invariants pass. The three known deviations documented in the verification prompt are intentional and correctly implemented:

1. **Correlation IoC wiring** — `exception.ts` and `logger.ts` expose `setCorrelationReader()` instead of importing `correlation` directly; `correlation.ts` self-registers via module side-effect. Observable behavior (auto-injected correlation-id server-side) is identical to the original plan intent.
2. **Mock writes to `.dev/`** — upload mock uses `.dev/uploads/`, email mock uses `.dev/email-outbox/`. The `.dev/` rule is in `.gitignore`. The known deviation from ROADMAP success-criterion text (`public/uploads/`) is superseded by the implemented design.
3. **`src/services/serialize.ts` unchanged** — no serialize changes in Phase 5, as confirmed. Not a gap.

4 human verification items identified above (M1-M4). These cover the live Next.js request cycle which cannot be exercised without a running server.

---

_Verified: 2026-06-04T00:46:57Z_
_Verifier: Claude (gsd-verifier)_
