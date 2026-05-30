# Phase 5: Adapters & Observability Hooks - Research

**Researched:** 2026-05-30
**Domain:** Next.js 16 proxy + Node.js async_hooks + Adapter pattern + Logger/Exception pub-sub
**Confidence:** HIGH on stack/structure, **HIGH on a critical risk** that contradicts CONTEXT.md D-33

## Summary

Phase 5 implements two infra adapter modules (`email/`, `upload/`), pub-sub hooks on `Logger`/`Exception`, masking-vs-reporting decoupling in `safe.ts`, and a correlation-id system. The factory/adapter/discriminated-union shape locked in CONTEXT is sound and implementable as designed — the design respects existing module boundaries, the existing safe.ts already has the prefix scaffolding (Phase 2 D-7 foresight), and the `nanoid` dep is already in `package.json` (D-45 is a no-op).

**The single critical finding** is that CONTEXT.md D-33 specifies a pattern (`correlation.run(id, () => NextResponse.next())` in `src/proxy.ts`) that **does NOT propagate the ALS scope to Server Actions, Route Handlers, or Server Components in Next.js 16**. This is explicitly documented in Next 16 proxy.md (line 19: *"Proxy is meant to be invoked separately of your render code [...] you should not attempt relying on shared modules or globals"*) and confirmed by long-running issues vercel/next.js#67305 and vercel/next.js#69298. The pattern that DOES work in Next 16 is **header propagation** via `NextResponse.next({ request: { headers: requestHeaders } })` (which Next encodes as `x-middleware-override-headers` and unwraps as real request headers downstream), then re-establishing the ALS scope inside `safe()` by reading `headers().get("x-request-id")` and wrapping the user function. The correlation-id semantics owner specified are preserved; only the wiring location changes.

**Primary recommendation:** Adopt the locked CONTEXT design as-is for D-01..D-31, D-34..D-51. **Reshape D-32..D-33 + D-38** to use the header-bridge pattern documented in §Architecture Patterns → "Pattern: ALS bridged from request header". This is a wiring change, not a semantic change — `correlation.get()` still returns the id inside server actions, Logger still auto-injects it, Exception constructor still reads it. The id still flows end-to-end. The only difference is WHERE `correlation.run(...)` is called: inside `safe()`'s wrapper, not inside `proxy.ts`.

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| **ADPT-01** | Interfaz `EmailService` con `send(...)`. Mock default loguea con `Logger`. | §Standard Stack (factory pattern) + §Code Examples (EmailService discriminated union). Note: ADPT-01 says `src/services/email.ts` — superseded by Phase 1 D-18 (`src/modules/email/**` in ESLint infra list). |
| **ADPT-02** | Factory `getEmailService()` lee `EMAIL_DRIVER` env; cada proyecto enchufa Resend/Mailgun/Nodemailer. | §Code Examples → "Factory with runtime register". `EMAIL_DRIVER` already declared in `src/constants/environments.ts:9` (Phase 1 D-14). |
| **ADPT-03** | Interfaz `UploadService` con `put(file, key)` + `getUrl(key)`. Mock escribe a public/uploads/. | §Code Examples → UploadService. CONTEXT D-42 chose `.dev/uploads/` over `public/uploads/` to avoid Next static-asset side-effects. |
| **ADPT-04** | Factory `getUploadService()` lee `UPLOAD_DRIVER` env. | §Code Examples. `UPLOAD_DRIVER` already declared in `environments.ts:10`. |
| **ADPT-05** | `Logger.onLog(handler)` para transports remotos. | §Code Examples → "Logger.onLog pub-sub". §Architecture → "fire-and-forget handler dispatch". |
| **ADPT-06** | `Exception.onReport(handler)` para error tracker. | §Code Examples → "Exception.onReport static". §Architecture → "masking-vs-reporting decoupling". |
| **ADPT-07** | Correlation-ID en `proxy.ts`, propagado via `AsyncLocalStorage`, auto-injectado en Logger + Exception.details. | §Architecture Patterns → **"ALS bridged from request header"** (this overrides CONTEXT D-33 implementation — see §Common Pitfalls Pitfall 1). Semantics preserved; mechanism changes. |

</phase_requirements>

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

The full 51-decision context is in `05-CONTEXT.md`. Summary of locks with implications for research:

- **D-01..D-05** — modules live under `src/modules/email/` + `src/modules/upload/` (NOT `src/services/email.ts` per ADPT-01 wording); strict module structure mirror; no `client/`/`interfaces/` folders; ESLint config NOT touched (already pre-registered Phase 1 D-18).
- **D-06..D-10** — `EmailService.send<T>(input)` with discriminated union by `template` literal; mock returns `{ id: "mock-" + nanoid(8) }`; subject derivation per-adapter; v1 union holds only `{ template: "_placeholder"; data: Record<string, never> }`.
- **D-11..D-15** — `UploadService.put({ file: Buffer, mime, name, key? })` + `getUrl(key)` + `delete(key)` (best-effort); key generation `${nanoid(10)}/${slugify(name)}`.
- **D-16..D-20** — `registerEmailDriver(name, factory)` + `registerUploadDriver(name, factory)` runtime registry; mock auto-registers eagerly from barrel; consumer registers real adapter from `instrumentation.ts`; module-scope cache busted on register; default driver = `"mock"` when env unset (no warning).
- **D-21..D-25** — `Logger` gains `LogEntry { level, tag, timestamp, messages, correlationId? }`, `LogHandler`, `static handlers[]`, `static onLog(h)` returning unsubscribe; emit dispatches fire-and-forget after console.*.
- **D-26..D-31** — `Exception.onReport(h)` + `ExceptionReportContext { correlationId?, source: "safe-catch", capturedAt }`; report fires from `safe()` catch only (not constructor); **`shouldReport()` decoupled from `isSensitive()`** with prefixes inherited + `_FAILED` suffix added; report dispatch BEFORE masking so handlers see real code; 6 new ExceptionCodes (`EMAIL_SEND_FAILED` 424, `EMAIL_DRIVER_NOT_REGISTERED` 500, `UPLOAD_FAILED` 424, `UPLOAD_DRIVER_NOT_REGISTERED` 500, `UPLOAD_TOO_LARGE` 413, `INVALID_MIME_TYPE` 415).
- **D-32..D-40** — `src/services/correlation.ts` with ALS singleton + `run(id, fn)` / `get()`; **proxy.ts activates with `correlation.run(id, () => NextResponse.next())` per locked text** ← see §Common Pitfalls Pitfall 1: this exact wiring does not propagate in Next 16. Semantic intent (id auto-injects into Logger entries + Exception details, inbound `x-request-id` respected + regex-sanitized, generated with `nanoid(12)` if missing, response header set, `undefined` outside scope) is preserved; implementation moves to a header-bridge pattern.
- **D-41..D-46** — Mock email writes `.dev/email-outbox/<ts>-<to>.json`; mock upload writes `.dev/uploads/<key>` and serves via `app/api/dev/uploads/[...key]/route.ts` (NODE_ENV !== "production" guard); `.gitignore` adds `/.dev/` (verified: not present currently); `nanoid` dep — **already installed at 5.1.11** in package.json (D-45 is no-op).
- **D-47..D-50** — 4 new i18n keys (`errors.email_send_failed`, `errors.upload_failed`, `errors.upload_too_large`, `errors.invalid_mime_type`) in `en.json` + `es.json`; AGENTS.md gains 3 sub-sections.
- **D-51** — 10 new smoke invariants in `scripts/check-foundations.ts`.

### Claude's Discretion

- Order of commits (suggested 14-step list in CONTEXT, planner may adjust).
- `nanoid` version — already pinned to `^5` (D-45 already satisfied).
- Buffer↔File interop helper deferred to Phase 7/9.
- `generateUploadKey` slugify policy details (extension handling).
- Mock cleanup script deferred to Phase 11.
- **Fold-in fix of the `supportColors` inverted-flag bug** during Logger.emit() refactor (recommended fold-in; verified inverted in source — see §Common Pitfalls).
- `Exception.from()` correlationId rehydration behavior (already correct by construction).
- `__resetHandlers()` test helpers deferred to Phase 10.

### Deferred Ideas (OUT OF SCOPE)

- Templates concretos (Phase 8).
- Email subject derivation helper (Phase 8 if duplication emerges).
- Templating engine helper.
- Test helpers (Phase 10).
- `.dev/` cleanup script (Phase 11).
- ESLint rule custom for `getEmailService()` enforcement.
- `Sec-CH-Request-Id` client hint.
- Rate-limit primitive (Phase 8).
- Feature-flag adapter (v2).
- OpenTelemetry integration (consumer-side via handlers).
- `Logger.onLog(prefix-pattern, handler)` filtering API.
- `Exception.onReport({ throwSite: true })`.
- JSON log default output (Phase 11).
- Additional CorrelationStore tags (`userId`, `sessionId`, `traceId`).
- Mock production-safe warn.
- Buffer→File helper.
- `.dev/` cleanup during tests (Phase 10).
- `Logger.color` flag rename — fold-in opportunistic.

</user_constraints>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Email send abstraction | infra module (`src/modules/email/`) | services (`Logger`, `Exception`) | CONTEXT D-01 places it in modules/, not services/, because services cannot import modules but modules can import services + other infra modules. |
| Upload storage abstraction | infra module (`src/modules/upload/`) | services + `app/api/dev/uploads/[...key]/route.ts` for mock serving | Same as email. Mock requires an `app/` route handler to serve files back. |
| Driver registry / factory cache | infra module (each module's `server/factory.ts`) | — | Each module owns its own registry; cross-module coupling intentionally avoided. |
| Logger pub-sub for transports | services (`src/services/logger.ts`) | — | Logger is transversal; the static `Logger.handlers` is process-global by design. |
| Exception pub-sub for error reporting | services (`src/services/exception.ts`) | services (`safe.ts` is the only dispatcher) | Exception is transversal. Dispatch site is centralized in `safe()` so coverage is uniform. |
| Masking-vs-reporting decoupling | services (`src/services/safe.ts`) | services (`exception.ts` for `dispatchReport`) | Already the only catch-and-mask choke point in the codebase. |
| Correlation-id storage (ALS) | services (`src/services/correlation.ts`) | — | Pure ALS primitive; consumed read-time by `Logger.emit()` and `Exception` constructor. |
| Correlation-id generation / inbound respect | `src/proxy.ts` (entry point) | services (re-establish ALS scope in `safe()`) | Generation belongs at the request boundary. **Scope establishment must move from proxy to safe()** because Next 16 proxy doesn't propagate ALS — see §Common Pitfalls Pitfall 1. |
| Mock upload static serving | `src/app/api/dev/uploads/[...key]/route.ts` | services (`NODE_ENV` constant) | App router catch-all; dev-only via NODE_ENV guard. |

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `nanoid` | `5.1.11` (installed; pinned `^5`) | Correlation-id + upload key + mock email ack-id | ESM-only, ~118 bytes, hardware random, URL-safe alphabet. `[VERIFIED: package.json + node_modules/nanoid/package.json]` |
| `next` | `16.2.6` (frozen v1) | Proxy file convention, App Router catch-all route handler | `[VERIFIED: package.json]` |
| Node `async_hooks` | built-in | `AsyncLocalStorage` for correlation scope | Stable since Node 16; ~1-2% overhead per scope in Node 22+ (current LTS). `[CITED: nodejs.org async_hooks docs + 1xAPI 2026 benchmark]` |
| `node:fs/promises` | built-in | Mock email outbox + mock upload writes | Standard Node API. |
| `node:path` | built-in | Path joining for mock files | Standard Node API. |
| Existing services | — | `Logger`, `Exception`, `safe`, `validate`, `serialize` (Phase 1) | All pre-existing — Phase 5 extends, does not introduce. |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Built-in `crypto.randomUUID()` | Node 19+ | Alternative correlation-id source | Not chosen — 36 chars vs nanoid(12) 12 chars. Owner picked nanoid for compact id. |
| `next/server` `NextResponse` / `NextRequest` | bundled with Next 16 | Proxy file API | Standard. `NextResponse.next({ request: { headers } })` is the documented header-propagation pattern. `[CITED: node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md:378-432]` |
| `next/headers` `headers()` | bundled with Next 16 | Read `x-request-id` inside server actions / RSC / route handlers to re-establish ALS scope | The mechanism that bridges proxy → server actions in Next 16. `[VERIFIED: Next 16 routes docs]` |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `nanoid(12)` for correlation-id | `crypto.randomUUID()` | UUID is built-in (no dep), 36 chars (3x longer) → less compact in log lines and headers; uses standardized format that some external collectors auto-recognize. Owner already locked nanoid for compactness. |
| `nanoid(8)` mock email ack-id | UUID | Mock-only — emulates Resend/Mailgun ack-id shape (alphanumeric ~10-20 chars). nanoid fits naturally. |
| ALS scope in `proxy.ts` (CONTEXT D-33) | **ALS scope bridged via request header in `safe()` wrapper** | **Locked CONTEXT pattern does not propagate to server actions in Next 16** — see §Common Pitfalls Pitfall 1. Header bridge is the canonical Next 16 workaround. |
| `public/uploads/` for mock | `.dev/uploads/` (CONTEXT D-42) | Owner picked `.dev/` to avoid Next picking up the files as static assets. |
| Hand-rolled `slugify` in `key-generator.ts` | `slugify` npm package | One function (~5 lines for ASCII + extension preserve). Avoid dep for trivial logic. |

**Installation:**

```bash
# nanoid already installed
# .gitignore needs: /.dev/   (verified absent)
```

**Version verification:** `nanoid` 5.1.11 verified in `node_modules/nanoid/package.json`. `next` 16.2.6 verified in `package.json`. No new packages required.

## Architecture Patterns

### System Architecture Diagram

```
                                  REQUEST FLOW
                                  ============

   Browser/External  ──── HTTP request (maybe with x-request-id header) ───┐
                                                                            │
                                                                            ▼
                                                              ┌──── src/proxy.ts ────┐
                                                              │ 1. read inbound      │
                                                              │    x-request-id      │
                                                              │ 2. regex-sanity check│
                                                              │ 3. nanoid(12) fallback│
                                                              │ 4. write id to:      │
                                                              │    - request headers │
                                                              │    - response headers│
                                                              │    via NextResponse  │
                                                              │    .next({ request:  │
                                                              │    { headers } })    │
                                                              └──────────┬───────────┘
                                                                         │
                                                                         │ (Next unwraps
                                                                         │  override into
                                                                         │  real request
                                                                         │  headers)
                                                                         ▼
                                                           ┌─ Server Action / Route Handler ─┐
                                                           │ — wrapped in safe(fn)            │
                                                           │ — safe() reads headers()         │
                                                           │   .get("x-request-id")           │
                                                           │ — safe() wraps fn() in           │
                                                           │   correlation.run(id, fn)        │
                                                           └────┬───────────────┬─────────────┘
                                                                │               │
                                                  inside scope: │               │ catch path:
                                                                ▼               ▼
                                              ┌─ new Logger("…")  ─┐    ┌─ Exception caught   ─┐
                                              │ .emit() reads      │    │ Exception.dispatch-  │
                                              │ correlation.get()  │    │ Report(exc, {        │
                                              │ → LogEntry includes│    │   correlationId,     │
                                              │ correlationId      │    │   source, capturedAt │
                                              │                    │    │ })                   │
                                              │ Logger.handlers[]  │    │                      │
                                              │ fire-and-forget    │    │ shouldReport(exc)?   │
                                              │ → ext transport    │    │ — before masking     │
                                              └─────────┬──────────┘    │ isSensitive(exc)?    │
                                                        │                │ — mask if yes        │
                                                        │                └──────────┬───────────┘
                                                        │                           │
                                                        ▼                           ▼
                                              ┌─ Adapter call ──┐         ┌─ Response to caller ─┐
                                              │ getEmailService │         │ tuple [err?, data?]  │
                                              │ → cached factory│         │ x-request-id header  │
                                              │ → mock writes to│         │ propagated by Next   │
                                              │   .dev/email-   │         │ from proxy           │
                                              │   outbox/<file> │         └──────────────────────┘
                                              │ getUploadService│
                                              │ → mock writes to│
                                              │   .dev/uploads/ │
                                              └─────────────────┘

   Scripts (seed, check-foundations, future tests):
     - no proxy execution → no x-request-id → correlation.get() returns undefined
     - LogEntry omits correlationId field
     - Exception.details omits correlationId
     - safe() wrapper still works (header read returns null → correlation.run("", fn) skipped or runs with undefined)
     - Test code may opt-in: correlation.run("test-foo", testFn)
```

### Recommended Project Structure

CONTEXT D-03 specifies this exactly; reproduced for the planner:

```
src/
├── proxy.ts                                    # MODIFIED — header-bridge pattern (see Pitfall 1)
├── services/
│   ├── correlation.ts                          # NEW — ALS singleton + run/get
│   ├── logger.ts                               # MODIFIED — emit() + onLog static + LogEntry
│   ├── exception.ts                            # MODIFIED — onReport static + constructor reads correlation.get()
│   └── safe.ts                                 # MODIFIED — shouldReport + dispatchReport + ALS scope bridge
├── modules/
│   ├── email/
│   │   ├── index.ts                            # NEW — barrel + eager mock register
│   │   ├── server/
│   │   │   ├── factory.ts                      # NEW
│   │   │   ├── adapters/mock.ts                # NEW
│   │   │   └── validator.ts                    # NEW — placeholder
│   │   ├── constants/drivers.ts                # NEW — MOCK_DRIVER
│   │   ├── types/
│   │   │   ├── service.ts                      # NEW — EmailService
│   │   │   └── template.ts                     # NEW — EmailTemplate discriminated union
│   │   └── helpers/format-email-payload.ts     # NEW — optional
│   └── upload/
│       ├── index.ts                            # NEW — barrel + eager mock register
│       ├── server/
│       │   ├── factory.ts                      # NEW
│       │   ├── adapters/mock.ts                # NEW
│       │   └── validator.ts                    # NEW — placeholder
│       ├── constants/drivers.ts                # NEW — MOCK_DRIVER
│       ├── types/service.ts                    # NEW — UploadService + PutInput
│       └── helpers/key-generator.ts            # NEW — generateUploadKey
├── modules/intl/locales/{en,es}.json           # MODIFIED — 4 new keys under errors.*
├── constants/index.ts                          # MODIFIED — CORRELATION_HEADER, CORRELATION_ID_LENGTH
└── app/api/dev/uploads/[...key]/route.ts       # NEW — dev-only catch-all
```

This satisfies `src/modules/AGENTS.md` § "Estructura estándar" + § "Carpetas NO permitidas" (zero `client/`, zero `interfaces/`). The `constants/`, `helpers/`, `types/`, `server/` folders are all listed allowed (intl + theme already established the precedent).

### Pattern 1: Factory with Runtime Register + Module-Scope Cache (CONTEXT D-16..D-20)

**What:** Each adapter module exposes `register{X}Driver(name, factory)` and `get{X}Service()`. The factory function returns the configured `EMAIL_DRIVER` (or `UPLOAD_DRIVER`) implementation, cached after first resolution. Mock is auto-registered when the barrel module is imported (eager-side-effect import in `index.ts`). Consumers register real adapters from `instrumentation.ts` so the wiring is visible in one place.

**When to use:** Per-adapter. Both modules follow the same skeleton.

**Example:**

```ts
// src/modules/email/server/factory.ts
// Source: CONTEXT D-16..D-20 + verified shape compatible with Phase 4 module patterns

import { EMAIL_DRIVER } from "@/constants/environments";
import { Exception } from "@/services/exception";
import { Logger } from "@/services/logger";
import type { EmailService } from "../types/service";

const logger = new Logger("email/factory");
type EmailDriverFactory = () => EmailService;

const drivers = new Map<string, EmailDriverFactory>();
let cached: EmailService | null = null;

export function registerEmailDriver(name: string, factory: EmailDriverFactory): void {
    if (drivers.has(name)) {
        logger.warn(`driver "${name}" already registered — overwriting`);
    }
    drivers.set(name, factory);
    cached = null; // invalidate cache on registry mutation
}

export function getEmailService(): EmailService {
    if (cached) return cached;
    const name = EMAIL_DRIVER ?? "mock";
    const factory = drivers.get(name);
    if (!factory) {
        throw new Exception("EMAIL_DRIVER_NOT_REGISTERED", 500, { driver: name });
    }
    cached = factory();
    return cached;
}
```

```ts
// src/modules/email/index.ts (barrel, eager mock register)
import { registerEmailDriver } from "./server/factory";
import { mockEmailService } from "./server/adapters/mock";

registerEmailDriver("mock", () => mockEmailService);

export { getEmailService, registerEmailDriver } from "./server/factory";
export type { EmailService } from "./types/service";
export type { EmailTemplate } from "./types/template";
```

### Pattern 2: EmailService Discriminated Union (CONTEXT D-06..D-07)

**What:** `EmailService.send<T>(input)` is generic over the `template` literal. Each template variant in the union dictates the shape of `data`. Phase 5 ships only the `_placeholder` variant; Phase 8 extends with `verify-email` and `reset-password`.

**When to use:** All email send sites. The discriminated union is the contract that Phase 8 extends.

**Example:**

```ts
// src/modules/email/types/template.ts
// Source: CONTEXT D-07
export type EmailTemplate =
    | { template: "_placeholder"; data: Record<string, never> };
// Phase 8 (planned):
//   | { template: "verify-email"; data: { token: string; name: string } }
//   | { template: "reset-password"; data: { token: string; name: string; expiresAt: Date } }
```

```ts
// src/modules/email/types/service.ts
// Source: CONTEXT D-06
import type { EmailTemplate } from "./template";

export interface EmailService {
    send<T extends EmailTemplate["template"]>(
        input: Extract<EmailTemplate, { template: T }> & { to: string | string[] },
    ): Promise<{ id: string }>;
}
```

**Critical TS gotcha:** TypeScript needs at least one variant for `EmailTemplate["template"]` to resolve to a non-`never` type. The `_placeholder` variant is load-bearing — removing it before Phase 8 ships `verify-email` would break compile.

### Pattern 3: ALS Bridged from Request Header — CORRECTED FROM CONTEXT D-33

**What:** Because Next 16 proxy.ts does NOT propagate ALS context to downstream server actions / route handlers / RSC (see §Common Pitfalls Pitfall 1), the correlation-id is bridged across that boundary using a request header. `proxy.ts` writes the id to the request headers via `NextResponse.next({ request: { headers: requestHeaders } })`; downstream code reads it via `headers()` from `next/headers` and re-establishes the ALS scope inside `safe()`'s wrapper. The semantics CONTEXT specified (auto-injection in Logger + Exception, `undefined` outside scope) are preserved.

**When to use:** Every `safe()`-wrapped function effectively gains the ALS scope automatically. No call-site changes needed in existing modules.

**Example:**

```ts
// src/proxy.ts  — REWRITE (replaces CONTEXT D-33 verbatim code)
// Source: Next 16 proxy.md lines 378-432 (Setting Headers) + §Common Pitfalls Pitfall 1
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { CORRELATION_HEADER, CORRELATION_ID_LENGTH } from "@/constants";

const INBOUND_REGEX = /^[\w-]{1,128}$/;

export function proxy(request: NextRequest) {
    const inbound = request.headers.get(CORRELATION_HEADER);
    const id = inbound && INBOUND_REGEX.test(inbound) ? inbound : nanoid(CORRELATION_ID_LENGTH);

    // Clone + inject the id so downstream server actions / route handlers
    // see it via headers().get("x-request-id"). Next encodes this as
    // x-middleware-override-headers internally and unwraps on the way out.
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set(CORRELATION_HEADER, id);

    const response = NextResponse.next({ request: { headers: requestHeaders } });
    response.headers.set(CORRELATION_HEADER, id);
    return response;
}
```

```ts
// src/services/correlation.ts — NEW
// Source: CONTEXT D-32 (file shape preserved as-is; only the .run() invocation site moves)
import { AsyncLocalStorage } from "node:async_hooks";

type CorrelationStore = { id: string };

const storage = new AsyncLocalStorage<CorrelationStore>();

export const correlation = {
    run<T>(id: string, fn: () => T): T {
        return storage.run({ id }, fn);
    },
    get(): string | undefined {
        return storage.getStore()?.id;
    },
};
```

```ts
// src/services/safe.ts — bridging block inside the wrapper
// Phase 5 inserts ALS scope establishment ONCE here. Every safe()-wrapped
// function gets the scope. Scripts / tests without next/headers context
// fall through to "no scope" (graceful — correlation.get() returns undefined).
import { headers } from "next/headers";
import { correlation } from "./correlation";
import { CORRELATION_HEADER } from "@/constants";

export function safe<T extends SafeFn<T>>(fn: T) {
    return async (...args: Parameters<T>): Promise<SafeResult<...>> => {
        // Read inbound header (proxy already wrote it to the request).
        // Outside Next request scope (scripts, build), headers() throws or
        // returns sync — wrap in try/null to keep scripts working.
        let correlationId: string | undefined;
        try {
            const h = await headers();
            correlationId = h.get(CORRELATION_HEADER) ?? undefined;
        } catch {
            correlationId = undefined;
        }

        const runner = correlationId
            ? <R>(work: () => Promise<R>) => correlation.run(correlationId!, work)
            : <R>(work: () => Promise<R>) => work();

        return runner(async () => {
            try {
                const result = await fn(...args);
                return [null, serialize(result as object) as ...];
            } catch (error) {
                unstable_rethrow(error);
                const exception = Exception.from(error);
                if (shouldReport(exception)) {
                    Exception.dispatchReport(exception.toJSON(), {
                        correlationId: correlation.get(),
                        source: "safe-catch",
                        capturedAt: new Date(),
                    });
                }
                if (isSensitive(exception)) {
                    logger.error("masked internal error", {
                        code: exception.code,
                        status: exception.status,
                        details: exception.details,
                    });
                    return [
                        new Exception("INTERNAL_SERVER_ERROR", 500, { message: "errors.internal" }).toJSON(),
                        null as ...,
                    ];
                }
                return [exception.toJSON(), null as ...];
            }
        });
    };
}
```

**Why this works in Next 16:** `headers()` from `next/headers` is the canonical way to read inbound headers from any server-side execution context (server actions, route handlers, RSC). It respects Next's per-request store. The `requestHeaders` we wrote in proxy.ts are surfaced through this exact API. The ALS scope is established at the start of every server-side execution, so `Logger.emit()` (which reads `correlation.get()`) and `Exception` constructor (same) get the id automatically. **No call-site changes anywhere in existing modules.**

**Caveat:** `headers()` is async in Next 16 (FOUND-05 already enforces this). Outside Next request context (`bun run scripts/...`), it throws — the try/catch handles that. The smoke check that "two parallel requests get distinct ids" (D-51 #9) tests `correlation.run` + concurrency directly, not via Next.

### Pattern 4: Logger.onLog Pub-Sub with Fire-and-Forget Dispatch (CONTEXT D-21..D-25)

**What:** Static handler array on `Logger` class. Handlers receive a structured `LogEntry`. Console output still happens first (dev UX preserved). Handler failures are isolated per-handler with try/catch + warn-to-console fallback. Async handler rejections are caught with `.catch(...)` so they don't crash the request.

**When to use:** Every log call automatically dispatches. Consumer registers handlers from `instrumentation.ts`.

**Example:**

```ts
// src/services/logger.ts (refactored skeleton, replaces 4 duplicated methods)
// Source: CONTEXT D-21..D-25 + verified existing logger.ts behavior
import { correlation } from "./correlation";

type LogLevel = "log" | "info" | "warn" | "error";

export interface LogEntry {
    level: LogLevel;
    tag: string;
    timestamp: Date;
    messages: unknown[];
    correlationId?: string;
}

export type LogHandler = (entry: LogEntry) => void | Promise<void>;

export class Logger {
    private static handlers: LogHandler[] = [];

    static onLog(handler: LogHandler): () => void {
        Logger.handlers.push(handler);
        return () => {
            Logger.handlers = Logger.handlers.filter((h) => h !== handler);
        };
    }

    constructor(private service: string, options: LoggerOptions = {}) {
        // FIX: invert the supportColors flag check (current code negates)
        this.supportColors = options.supportColors ?? false;
    }

    private emit(level: LogLevel, ...messages: unknown[]): void {
        const entry: LogEntry = {
            level,
            tag: this.service,
            timestamp: new Date(),
            messages,
            correlationId: correlation.get(),
        };

        // 1. Console output (existing behavior — extract format helpers from current code).
        this.writeConsole(level, ...messages);

        // 2. Dispatch handlers fire-and-forget.
        for (const handler of Logger.handlers) {
            try {
                const result = handler(entry);
                if (result instanceof Promise) {
                    result.catch((err) => console.warn("[logger.onLog handler rejected]", err));
                }
            } catch (err) {
                console.warn("[logger.onLog handler threw]", err);
            }
        }
    }

    public log(...messages: unknown[])  { this.emit("log",  ...messages); }
    public info(...messages: unknown[]) { this.emit("info", ...messages); }
    public warn(...messages: unknown[]) { this.emit("warn", ...messages); }
    public error(...messages: unknown[]){ this.emit("error",...messages); }
}
```

### Pattern 5: Exception.onReport with Masking-vs-Reporting Decoupling (CONTEXT D-26..D-30)

**What:** Report handler array static on `Exception`. Fires only from `safe()` catch path. `shouldReport()` is independent from `isSensitive()`: anything sensitive reports (sensitive is a superset), PLUS anything ending in `_FAILED` reports even though it's user-visible. Critical ordering: **dispatch report BEFORE masking** so handlers see the real code (e.g., `EMAIL_SEND_FAILED`), not the masked `INTERNAL_SERVER_ERROR`.

**When to use:** Automatic via `safe()`. Owner wires Sentry/etc. from `instrumentation.ts`.

**Example:** See CONTEXT D-26..D-30 verbatim — verified shape compatible with existing `Exception` class.

### Anti-Patterns to Avoid

- **Mounting a provider from a module:** Email/Upload have no UI — adapters are pure server-side. No provider/component code. Anti-pattern check.
- **Importing the mock directly:** `import { mockEmailService } from "@/modules/email/server/adapters/mock"` works but defeats the abstraction. Always go through `getEmailService()`. CONTEXT D-48 documents this.
- **Importing the vendor SDK from the template:** Resend/Mailgun/S3 SDKs MUST stay in consumer-side adapter files, never in `src/modules/email/` or `src/modules/upload/` core. Convention; not enforced by ESLint but auditable.
- **`await Logger.onLog(...)`:** Handlers are fire-and-forget. Awaiting the registration call is meaningless (it returns synchronously the unsubscribe fn). The handler itself can be async; safe() does not await it.
- **Calling `correlation.run()` outside the safe() wrapper or proxy:** scripts and tests can do it explicitly to opt-in (e.g. `correlation.run("test-" + name, fn)`); modules should not, because the wrapper already handles it.
- **Setting `data-theme` on response from proxy.ts:** Out-of-scope reminder — Phase 4 theme cookie work is done; proxy.ts only handles correlation now.
- **Putting `EMAIL_DRIVER`/`UPLOAD_DRIVER` reads anywhere other than `environments.ts`:** Stubs already declared (`environments.ts:9-10`); factory imports them. Don't re-read `process.env`.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Generating unique correlation-id | Custom `Math.random().toString(36)` | `nanoid(12)` | Already installed. Hardware random, no collision math to maintain. |
| Slugify upload filename | Full Unicode-aware slugify | Inline `[a-z0-9.-]` regex with extension preserve | One-liner, covers the mock use case. Don't pull a 30 KB dep. |
| ALS scope wiring across proxy → action | `setImmediate` / `Zone.js` / context maps in headers | `next/headers` + `correlation.run()` in `safe()` | The bridge is the documented Next 16 pattern. ALS plus `headers()` is supported; trying to share state through globals is explicitly called out as broken in proxy.md line 19. |
| Pub-sub for log transport | EventEmitter | Plain array + try/catch loop | EventEmitter adds `MaxListenersExceededWarning` noise and async semantics we don't want. The array+loop matches CONTEXT D-22 exactly. |
| Cookie/header parsing | Manual `request.headers.get` everywhere | `NextRequest.cookies` / `headers().get()` | Already standard in the codebase (Phase 3, Phase 4). |
| Sentry-style breadcrumbs | DIY | Consumer-side handler in `instrumentation.ts` | Out of scope. Phase 5 ships the hook, not the implementation. |
| Test isolation of handlers | DIY `__resetHandlers()` | Defer to Phase 10 (Vitest) | CONTEXT explicitly defers this. YAGNI until tests exist. |
| Per-request scope in route handlers | Pass id as function parameter through call tree | ALS read at `safe()` boundary | Avoid threading context through every signature. ALS is the Node-idiomatic solution. |

**Key insight:** Phase 5's biggest hand-roll risk is the ALS bridge. **The "obvious" implementation** (wrap `NextResponse.next()` inside `correlation.run()` in proxy.ts — exactly what CONTEXT D-33 specifies) **does NOT work in Next 16**. The bridge must use the documented `NextResponse.next({ request: { headers } })` header propagation. This is the single highest-confidence research finding.

## Common Pitfalls

### Pitfall 1: ALS context in proxy.ts does NOT propagate to Server Actions / Route Handlers / RSC in Next 16 (BLOCKS CONTEXT D-33)

**Confidence:** HIGH — verified against (1) Next 16 official `proxy.md` docs line 19, (2) issue vercel/next.js#67305 (open, Next 14+ unfixed), (3) issue vercel/next.js#69298 (confirmed bug for middleware → server components), (4) the Vercel docs callout *"Proxy is meant to be invoked separately of your render code"*.

**What goes wrong:** CONTEXT D-33 code reads:

```ts
return correlation.run(id, () => {
    const response = NextResponse.next();
    response.headers.set(CORRELATION_HEADER, id);
    return response;
});
```

`correlation.run` opens an ALS scope synchronously, but the scope closes immediately when the callback returns the response. Even if the scope stayed open longer, Next 16 isolates proxy execution from downstream rendering — the proxy may run on an edge worker / CDN node distinct from the server action runtime. The Server Action / Server Component / Route Handler that processes the request runs in a fresh async context where the ALS store is empty. `correlation.get()` returns `undefined` everywhere except inside `proxy.ts` itself.

**Why it happens:** Next.js explicitly designs proxy.ts to be deployable separately from rendering code (CDN edge, etc.). The docs say: *"you should not attempt relying on shared modules or globals."* AsyncLocalStorage IS a shared module/global. The reported issues #67305 and #69298 are exactly this scenario.

**How to avoid:** Use header propagation (Pattern 3 above). Write the id to the request headers via `NextResponse.next({ request: { headers } })` in proxy.ts. Read it back via `headers()` from `next/headers` inside `safe()`. Re-establish the ALS scope there. The semantics CONTEXT wants are preserved; only the wiring location changes.

**Warning signs:** Smoke check invariant D-51 #7 (`correlation.run("X", () => Logger("test").info("hi"))` produces entry with correlationId "X") will pass when called directly because ALS works fine within the same execution context. But invariant #5 (`Exception.onReport` fires from a `safe()` capture) will report `correlationId: undefined` if the bridge wasn't done. End-to-end test: hit a real server action via the dev server and verify the response includes `x-request-id` header AND the captured exception's `details.correlationId` matches. If only the response header has it but the exception doesn't, the bridge is broken.

**Action for planner:** **Override CONTEXT D-33** with Pattern 3. Update CONTEXT.md (or the plan that emerges from it) to reflect that the ALS scope is bridged in `safe()`, not opened in `proxy.ts`. Update D-38 ("Edge case Server Components outside proxy") with the corollary: outside of `safe()` wrappers, RSC has no scope either — same `undefined` behavior, which is still correct semantics.

### Pitfall 2: `Logger.supportColors` flag is inverted in current code (CONCERNS Logger Low — fold-in candidate)

**Confidence:** HIGH — verified directly in `src/services/logger.ts:17-24`. The expression `(this.supportColors ? \`${message}\` : \`\x1b[34m${message}\x1b[0m\`)` returns plain text when `supportColors` is `true` and ANSI escape codes when `supportColors` is `false`. The flag does the opposite of what the name says.

**What goes wrong:** Anyone constructing a Logger with `{ supportColors: true }` gets uncolored output. Anyone leaving the default (false) gets colored ANSI codes that may not render in non-TTY logs (CI, log aggregators).

**How to avoid:** Fold into the `emit()` refactor (Pattern 4). Either flip the ternary or rename to `noColors`. CONTEXT "Claude's Discretion" recommends fold-in; planner should commit this with the refactor commit so it's audit-attributable.

**Warning signs:** Any consumer that explicitly opted into colors via `{ supportColors: true }` will lose color after the fix — verify no such call sites exist (grep result: zero current call sites construct Logger with options).

### Pitfall 3: Mock filesystem writes fail on serverless / read-only FS (CONTEXT acknowledges)

**Confidence:** MEDIUM — based on Vercel/Lambda read-only filesystem semantics, not directly tested for this template.

**What goes wrong:** If `EMAIL_DRIVER` is unset in production deploy, factory falls back to mock. Mock tries `mkdir(".dev/email-outbox", { recursive: true })` → `EROFS` on Vercel/Lambda. Logger reports masked error, client gets `EMAIL_SEND_FAILED` (424). UX is degraded but visible.

**Why it happens:** Mocks are dev-only by design. Consumer must register a real driver in `instrumentation.ts` before deploying.

**How to avoid:** Document in AGENTS.md "adapters" sub-section (D-48): consumer's `instrumentation.ts` is mandatory in production. Optionally consider a planner-discretion fail-loud check at startup if `NODE_ENV === "production" && !EMAIL_DRIVER`. CONTEXT D-46 leaves the decision to the consumer; we don't add the check in v1.

**Warning signs:** Production deploy logs show repeated `EMAIL_SEND_FAILED` after first user signup.

### Pitfall 4: `Exception.dispatchReport` before masking — handler can leak code if it then forwards to client

**Confidence:** HIGH — by construction, dispatch fires BEFORE masking (CONTEXT D-29 explicitly requires this).

**What goes wrong:** Handler receives the original `EMAIL_DRIVER_NOT_REGISTERED`. Handler is async, awaits an HTTP call to Sentry. Meanwhile the safe() catch returns the masked envelope to the caller. Two paths now exist for the same exception: the real one in Sentry, the masked one to the client. This IS the desired behavior — but if a consumer writes a handler that re-throws or pushes to a queue read by the client, they leak the unmasked code.

**Why it happens:** Pub-sub handlers are arbitrary code; the template can't enforce purity.

**How to avoid:** Document in AGENTS.md "observability" (D-49) that handlers MUST be fire-and-forget side-effects to external systems (logging, error tracker). Do not return data the client will see.

**Warning signs:** Handler implementation modifies any state visible to the request flow.

### Pitfall 5: `_FAILED` suffix matcher catches more than intended (CONTEXT acknowledges)

**Confidence:** MEDIUM — by design per CONTEXT D-29 + code-context Risks line 767. Documented as accepted tradeoff.

**What goes wrong:** `shouldReport()` uses `.endsWith("_FAILED")`. Future code like `RECOVERY_ATTEMPT_FAILED_GRACEFULLY` would dispatch reports even if the owner didn't want it.

**How to avoid:** Owner accepted the tradeoff. If a false positive appears, add the specific code to a `REPORT_EXCLUDE` set (analogous to `SENSITIVE_CODES`). Don't pre-build that escape hatch.

### Pitfall 6: Eager mock register at barrel import is a side-effect — tests may pre-import in a different order

**Confidence:** MEDIUM — pattern works today but creates load-order dependency.

**What goes wrong:** Test file imports `import { registerEmailDriver } from "@/modules/email/server/factory"` directly (skipping the barrel), then asserts no drivers are registered. Fails — well, doesn't fail because the barrel wasn't imported. Conversely, a test that imports the barrel and the factory both gets the mock pre-registered.

**Why it happens:** ESM side-effects on import. CONTEXT D-17 chose eager-register for safer-by-default DX; trades determinism for ergonomics.

**How to avoid:** Document explicitly. Phase 10 `__resetHandlers()` helper will likely include a `__resetDrivers()` for the same reason. Until then, test discipline: always import from the barrel.

### Pitfall 7: Catch-all route handler params shape changed in Next 16 — must be `Promise<{ key: string[] }>`

**Confidence:** HIGH — verified in `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md:82-103`. Phase 3 + Phase 4 already use this pattern in other route handlers.

**What goes wrong:** Pre-Next-15 catch-all signatures used `{ params: { key: string[] } }` (sync). Next 16 requires `{ params: Promise<{ key: string[] }> }` — must `await params`.

**How to avoid:** CONTEXT D-43 already specifies `type Params = { params: Promise<{ key: string[] }> }` and `const { key } = await params;`. Verified correct.

### Pitfall 8: `new NextResponse(buffer)` requires `as unknown as BodyInit` cast in TS (CONTEXT acknowledges)

**Confidence:** HIGH — Buffer extends Uint8Array which is a valid BodyInit at runtime, but TS body types don't include it explicitly in Next's type defs. Two-step `as unknown as BodyInit` is the project's existing escape pattern.

**How to avoid:** Use the pattern in CONTEXT D-43 verbatim. Planner may centralize a helper if used in more places, but for one route handler it's not worth the abstraction.

### Pitfall 9: `headers()` is async in Next 16 — calling sync breaks types

**Confidence:** HIGH — FOUND-05 already enforces this project-wide. Phase 3 + Phase 4 establish the pattern.

**What goes wrong:** `const h = headers()` (sync) returns a Promise in Next 16. Reading `.get("x-request-id")` on a Promise returns undefined silently (the property doesn't exist on Promise.prototype). Bug masked as "no correlation id".

**How to avoid:** Always `await headers()`. Pattern 3 above includes the await.

### Pitfall 10: Mock email JSON file write race-condition (low severity)

**Confidence:** MEDIUM — file-system level concern; mock-only.

**What goes wrong:** Two concurrent test emails to the same `to` address within the same ISO-millisecond produce the same filename. Second write overwrites first.

**How to avoid:** Append the nanoid ack-id to the filename: `${timestamp}-${to}-${id}.json`. Planner-discretion fix; cheap to add.

## Code Examples

### Mock Email Adapter (CONTEXT D-41, refined)

```ts
// src/modules/email/server/adapters/mock.ts
// Source: CONTEXT D-41 + Pitfall 10 fix (append ack-id to filename)
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { nanoid } from "nanoid";
import { Logger } from "@/services/logger";
import type { EmailService } from "../../types/service";

const OUTBOX_DIR = ".dev/email-outbox";
const logger = new Logger("email/mock");

export const mockEmailService: EmailService = {
    async send(input) {
        const id = "mock-" + nanoid(8);
        const timestamp = new Date().toISOString();
        const to = Array.isArray(input.to) ? input.to.join(",") : input.to;

        logger.info("email mock send", { id, to, template: input.template });

        await mkdir(OUTBOX_DIR, { recursive: true });
        const safeTo = to.replace(/[^a-z0-9@.-]/gi, "_");
        const filename = `${timestamp.replace(/[:.]/g, "-")}-${safeTo}-${id}.json`;
        await writeFile(join(OUTBOX_DIR, filename), JSON.stringify({ id, timestamp, ...input }, null, 2));

        return { id };
    },
};
```

### Upload Key Generator (CONTEXT D-13)

```ts
// src/modules/upload/helpers/key-generator.ts
import { nanoid } from "nanoid";

/**
 * Genera una key estable y URL-safe a partir del nombre original del file.
 * Formato: <nanoid(10)>/<slug>. El slug preserva la extension.
 */
export function generateUploadKey(name: string): string {
    const slug = name
        .toLowerCase()
        .replace(/[^a-z0-9.-]+/g, "-")
        .replace(/-{2,}/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 64);
    return `${nanoid(10)}/${slug || "file"}`;
}
```

### Mock Upload + Dev Route Handler (CONTEXT D-42 + D-43)

See CONTEXT D-42 and D-43 verbatim. Both are correct as written. Two refinements suggested:

1. In `mock.ts` `put()`, the line `await mkdir(join(UPLOAD_DIR, key.split("/").slice(0, -1).join("/")), { recursive: true })` works but builds an empty path when the key has no slash. Add a guard or use `path.dirname()`:

   ```ts
   const path = join(UPLOAD_DIR, key);
   await mkdir(dirname(path), { recursive: true });
   await writeFile(path, input.file);
   ```

2. In the route handler, sanitize the `key` array against `..` segments (path traversal) even though it's dev-only:

   ```ts
   const { key } = await params;
   if (key.some((seg) => seg === ".." || seg.includes("\0"))) {
       return new NextResponse(null, { status: 400 });
   }
   ```

## Runtime State Inventory

Not applicable — Phase 5 is greenfield code addition. No rename, refactor, or migration. Skipped per template guidance.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | All — proxy, ALS, mocks | ✓ (Next 16 runtime) | 20+ | — |
| `nanoid` npm package | proxy id gen, upload keys, email ack | ✓ | 5.1.11 | — |
| `node:async_hooks` (built-in) | `AsyncLocalStorage` | ✓ | built-in | — |
| `node:fs/promises` | Mock writes | ✓ | built-in | — |
| `node:path` | Mock writes | ✓ | built-in | — |
| Next.js proxy.ts file convention | Correlation id generation | ✓ | 16.2.6 | — |
| Next.js catch-all route handler | Dev upload server | ✓ | 16.2.6 | — |
| Writable filesystem (mock only) | `.dev/email-outbox/`, `.dev/uploads/` | ✓ dev, ✗ Vercel prod | — | Consumer wires real adapter; see Pitfall 3 |

**Missing dependencies with no fallback:** None.

**Missing dependencies with fallback:** Writable FS in production — consumer must register a real adapter from `instrumentation.ts` before deploying. Documented in AGENTS.md "adapters" sub-section (D-48).

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `middleware.ts` (Next ≤15) | `proxy.ts` (Next 16) | Next 16.0.0 (mid-2025) | Phase 1 already migrated. Phase 5 just adds logic to the existing file. |
| ALS scope opened in middleware/proxy | ALS scope re-established in route handler / server action via header bridge | Documented as best practice 2024-2026 (issues #67305, #69298) | **This research finding overrides CONTEXT D-33**. |
| Hand-rolled middleware `runtime: "edge"` | Default Node runtime; NO `runtime` export allowed in proxy.ts | Next 16.0.0 (declared in proxy.md:219) | Phase 1 already enforces. |
| `next-themes` / `next-auth` SDK lock-in | Adapter pattern for vendors | Project convention (PROJECT.md vendor lock-in) | Phase 5 is the canonical adapter Phase. |
| `instanceof Error` for navigation rethrow | `unstable_rethrow` from `next/navigation` | Next 15+ (already in safe.ts) | Phase 5 preserves this — first step of catch. |
| `crypto.randomUUID()` (Node 19+) for ids | `nanoid(N)` for compact ids | Both valid; project pick is nanoid | nanoid wins on compactness for headers/log lines. |

**Deprecated/outdated:**

- Importing `isRedirectError` from `next/dist/...` internal path — replaced by `unstable_rethrow` (already in safe.ts).
- `middleware.ts` filename — renamed to `proxy.ts` (already migrated).

## Project Constraints (from CLAUDE.md / AGENTS.md)

This phase must satisfy every constraint below; non-negotiable. Planner verifies the plan against these.

- **kebab-case files:** `correlation.ts`, `key-generator.ts`, `format-email-payload.ts`, etc. — verified.
- **Identifiers camelCase, types PascalCase:** `getEmailService`, `EmailService`, `LogEntry`, `correlation`, `nanoid` — verified.
- **`safe()` + `Exception` + `Logger` + `validate` on every server action/query:** No server actions in Phase 5 (the adapters are server-side primitives, not actions). The mock + factory functions are direct exports, not wrapped in `safe()`. They throw `Exception` when something goes wrong, which is caught by the caller's `safe()` wrapper.
- **`ExceptionCode` enum at `src/services/exception.ts` (co-located):** Phase 5 adds 6 codes there. No `declare enum` regression. Import explicitly when used.
- **`process.env` ONLY in `src/constants/environments.ts`:** `EMAIL_DRIVER`/`UPLOAD_DRIVER` already declared. `CORRELATION_HEADER` is a string constant (not an env var) — lives in `src/constants/index.ts` per CONTEXT D-34.
- **Data access ONLY via `@/modules/database`:** Phase 5 does NOT touch DB. Mock email + upload write to filesystem; that is intentional non-DB I/O for dev only.
- **No vendor SDK in template:** Resend/Mailgun/S3/Sentry SDKs NEVER appear in `package.json`. Adapter consumers add them in their own projects. Verified — only `nanoid` added (it's already there).
- **No `client/` or `interfaces/` folders:** `email/` and `upload/` are server-only adapter modules; they have `server/`, `constants/`, `types/`, `helpers/` only. Verified.
- **No cross-domain imports:** `email/` and `upload/` are infra modules; both can import each other (cross-infra is allowed per eslint.config.mjs:48). Neither imports a domain module. Verified.
- **No `runtime` export in proxy.ts:** verified-by-construction; the rewrite (Pattern 3) does NOT add it. Next 16 throws if you do (proxy.md:219).
- **Tabs of 4, printWidth 180, semicolons, double quotes in JSX:** Prettier handles. No JSX in Phase 5 anyway.
- **JSDoc en español when added:** `correlation.ts`, `key-generator.ts`, `factory.ts` get short Spanish JSDoc when intent isn't obvious.
- **Boundaries (ESLint):** No config change. Both modules already pre-registered as infra (Phase 1 D-18). Verified `eslint.config.mjs:24-25`.
- **No `suppressHydrationWarning`:** Not relevant — Phase 5 has no UI.
- **No `next-themes` / `next-auth` / `react-hook-form`:** Not relevant.
- **Pre-commit checklist (AGENTS.md):** All items applicable: safe()/validate()/Logger/Exception (catch path of safe.ts); auth gate not needed (no protected actions); ExceptionCodes pre-added (6 new codes); zod messages = i18n keys (4 new keys); zero process.env outside env.ts; zero data access outside @/modules/database; no cross-domain imports.

## Validation Architecture

Validation for Phase 5 uses the existing `scripts/check-foundations.ts` smoke harness (Phase 1+) extended with 10 new invariants (CONTEXT D-51). No new framework. Phase 10 will migrate to Vitest.

### Test Framework

| Property | Value |
|----------|-------|
| Framework | `scripts/check-foundations.ts` (bun-runtime TS script with `assert(condition, message)` + `process.exit(1)` on failure) |
| Config file | none — single script |
| Quick run command | `bun run check:foundations` |
| Full suite command | `bun run check:foundations` + `bun lint` + `bun run build` (Phase 1+ convention) |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| ADPT-01 | `getEmailService()` returns mock by default sans throw | unit (smoke) | `bun run check:foundations` → D-51 #1 | ❌ Wave 0 |
| ADPT-02 | `registerEmailDriver("test", fake)` busts cache and `getEmailService()` returns the new driver | unit (smoke) | `bun run check:foundations` → D-51 #2 | ❌ Wave 0 |
| ADPT-03 | `getUploadService()` returns mock by default sans throw | unit (smoke) | `bun run check:foundations` → D-51 #1 (combined) | ❌ Wave 0 |
| ADPT-04 | `registerUploadDriver(...)` cache bust + lookup | unit (smoke) | extend D-51 #2 | ❌ Wave 0 |
| ADPT-05 | `Logger.onLog(h)` receives entries with `{level, tag, timestamp, messages, correlationId}`; unsubscribe works | unit (smoke) | D-51 #3 + #4 | ❌ Wave 0 |
| ADPT-06 | `Exception.onReport(h)` fires from safe() for `EMAIL_SEND_FAILED` (visible) AND `EMAIL_DRIVER_NOT_REGISTERED` (masked); NOT for `WRONG_CREDENTIALS` (4xx, no `_FAILED`, no sensitive) | unit (smoke) | D-51 #5 + #6 | ❌ Wave 0 |
| ADPT-07 | `correlation.run("X", ...)` produces LogEntry with `correlationId: "X"`; without run, `undefined`; two parallel runs don't contaminate | unit (smoke) | D-51 #7 + #8 + #9 | ❌ Wave 0 |
| ADPT-07 (success criterion #5) | "Two concurrent requests get distinct correlation-ids, traced via AsyncLocalStorage" | unit (smoke) using `Promise.all` of two `correlation.run` blocks with `setImmediate` to interleave | D-51 #9 | ❌ Wave 0 |
| D-30 status table | `EMAIL_SEND_FAILED` status 424 + visible after safe(); `EMAIL_DRIVER_NOT_REGISTERED` status 500 + masked | unit (smoke) | D-51 #10 | ❌ Wave 0 |

**Additional invariants (Wave 0 — extend check-foundations.ts beyond CONTEXT D-51):**

- **A.** `Exception` constructor reads `correlation.get()`: `correlation.run("abc", () => new Exception("USER_NOT_FOUND", 404)).details.correlationId === "abc"`.
- **B.** Outside `correlation.run`, `new Exception()` has no `correlationId` in details (details stays `undefined` or omits the key).
- **C.** `Exception.from()` rehydrates `details.correlationId` from a serialized primitive without overwriting (round-trip safety).
- **D.** `nanoid(12)` produces a URL-safe id matching the proxy regex `/^[\w-]{1,128}$/`.
- **E.** Type-level: the discriminated-union `EmailTemplate` resolves `template: "_placeholder"` to `data: Record<string, never>`. Express as `const _check: Extract<EmailTemplate, { template: "_placeholder" }>["data"] = {} as Record<string, never>;` — compile-only assertion; bun ignores at runtime, tsc validates.
- **F.** Module barrel side-effect: importing `@/modules/email` registers the mock driver — `drivers.has("mock") === true` immediately after import.

### Manual Verification Steps (cannot be automated in v1)

- **M1. ALS scope propagation through proxy → server action.** Start `bun dev`, add a temporary server action that does `new Logger("test").info("hello")` + `throw new Exception("EMAIL_SEND_FAILED", 424)`, register a `Logger.onLog` handler in a local `instrumentation.ts` that pushes entries to a global, hit the page that invokes the action, verify (a) response has `x-request-id: <id>`, (b) the LogEntry the handler received has `correlationId: <same id>`, (c) the Exception envelope from safe() has `details.correlationId: <same id>`. This is the end-to-end check that Pattern 3 (header bridge) works.
- **M2. Inbound `x-request-id` is respected.** `curl -H "x-request-id: my-trace-abc" http://localhost:3000/some-route` → response header should echo `my-trace-abc`. With invalid char `curl -H "x-request-id: bad!chars"` → response should have a generated nanoid (different).
- **M3. `.dev/` is gitignored.** Run mock email send, verify file appears, run `git status` — `.dev/` should NOT appear.
- **M4. Mock route handler 404 in production.** Set `NODE_ENV=production`, build, hit `/api/dev/uploads/foo` → 404 (regardless of file existence).
- **M5. Concurrent requests get distinct ids.** Open dev tools, fire two simultaneous server actions, check both responses have different `x-request-id` headers AND any captured exceptions point to the respective ids.

### Sampling Rate

- **Per task commit:** `bun run check:foundations`
- **Per wave merge:** `bun run check:foundations` + `bun lint` + `bun run build`
- **Phase gate:** All above + M1..M5 manual checks documented in VERIFICATION.md + `/gsd-verify-work`.

### Wave 0 Gaps

- [ ] Extend `scripts/check-foundations.ts` with 10 new invariants (CONTEXT D-51) + 6 additional (A-F above) — single file edit.
- [ ] No new framework, no new config — Phase 10 territory.
- [ ] Manual M1..M5 documented as VERIFICATION.md steps for the executor to run.

*(No new test files needed in Phase 5 — Phase 10 will add Vitest infrastructure.)*

## Security Domain

> CLAUDE.md / AGENTS.md do not configure `security_enforcement` explicitly. Including this section because (1) proxy.ts changes touch the request boundary, (2) upload handling has known threat classes, (3) error reporting may leak data.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | Phase 8 territory; Phase 5 has no auth surface |
| V3 Session Management | no | Phase 8 |
| V4 Access Control | partial | Mock route handler `NODE_ENV !== "production"` guard (D-43) — only protection layer for dev assets |
| V5 Input Validation | yes | Inbound `x-request-id` header regex sanitization (`/^[\w-]{1,128}$/`); upload mime/size policies (per-adapter); path-traversal sanitization in mock route handler (Pitfall 6 add) |
| V6 Cryptography | no — for correlation-id, **`nanoid` provides crypto-secure RNG**; not used for secrets | `nanoid` uses `crypto.getRandomValues` / `crypto.randomBytes`. NOT suitable for session tokens (that's Phase 8 with `jose`). |
| V7 Error Handling & Logging | yes | Masking-vs-reporting decoupling is precisely this control. Reports go to ops; client sees only safe envelope. |
| V8 Data Protection | yes — for logs | `LogEntry.messages` is `unknown[]` — callers may log secrets accidentally. Consumer-side handlers should redact. Documented in AGENTS.md "observability". |
| V9 Communication | no | TLS / cert handling not in scope |
| V10 Malicious Code | yes — minor | Header poisoning (V5 already covered). Vendor SDK injection via `instrumentation.ts` — out of scope (consumer's instrumentation). |
| V11 Business Logic | partial | Mock upload `delete()` is best-effort silent on ENOENT — intentional, not a TOCTOU vector here. |
| V12 File and Resources | yes | Mock upload route handler MUST sanitize `key` segments against `..` (path traversal). Currently CONTEXT D-43 doesn't include this; Pitfall 6 above adds it. |
| V13 API & Web Service | partial | `x-request-id` header propagation is standard cross-service tracing pattern (W3C trace context-adjacent). |
| V14 Configuration | yes | Env var stub pattern (Phase 1 carry-forward); no env reads outside `environments.ts`. |

### Known Threat Patterns for Next 16 + adapter + ALS

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Header poisoning of `x-request-id` (e.g., script injection via id echoed into HTML logs) | Tampering | Regex `/^[\w-]{1,128}$/` rejects non-alphanumeric / non-hyphen / non-underscore. Length cap prevents log line bloat. |
| Path traversal in `app/api/dev/uploads/[...key]` route | Tampering / Information Disclosure | Sanitize segments against `..` and `\0`; reject 400 (Pitfall 6 add). Plus existing `NODE_ENV !== "production"` guard. |
| Logged secrets in `LogEntry.messages` reaching external transport | Information Disclosure | Consumer-side redaction in `Logger.onLog` handler; documented anti-pattern. |
| Exception details leak via `Exception.onReport` to a client-visible queue | Information Disclosure | Documented in AGENTS.md "observability" — handlers MUST be side-effects to external systems, never feed back to client. |
| Memory exhaustion via concurrent ALS scopes (each `safe()` invocation opens one) | Denial of Service | Native Node `AsyncLocalStorage` overhead is ~5-10μs per scope, <1-2% in benchmarks. Not a vector at realistic traffic. |
| Driver register override (calling `registerEmailDriver("mock", evilFactory)`) | Tampering | Logger.warn on override per D-16 — auditable; runtime-trusted code only. No need to prevent. |
| `proxy.ts` runtime overhead (regex + nanoid per request, every request) | Denial of Service | ~50μs/request budget acknowledged in CONTEXT Risks; Next skips static asset routing before proxy. Acceptable. |

## Assumptions Log

> All assumptions tagged `[ASSUMED]` below should be confirmed by the user before locking the plan. Cited or verified claims are NOT in this list.

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The CONTEXT-owner intends correlation-id to propagate to Server Actions / Route Handlers / RSC (not just be visible inside proxy.ts execution). | §Common Pitfalls Pitfall 1 | If not — Pattern 3 is unnecessary; CONTEXT D-33 verbatim is sufficient. But Phase 5 success criterion #5 ("two requests traced via AsyncLocalStorage") strongly implies propagation is required. Confidence this is right: HIGH. |
| A2 | The `Logger.supportColors` flag SHOULD ANSI-color when set to `true` (i.e., the current code is wrong, not the intent). | §Common Pitfalls Pitfall 2 | If the intent was "supportColors=false means a terminal that does NOT support colors should still print ANSI"… that's not coherent. The fix is unambiguous. Confidence: HIGH. |
| A3 | Mock email outbox cleanup is not desired in v1 (CONTEXT defers to Phase 11). | §User Constraints → Deferred | Owner-confirmed deferred. Confidence: HIGH. |
| A4 | `_FAILED` suffix matching in `shouldReport()` is intentional even if it occasionally over-fires. | §Common Pitfalls Pitfall 5 | CONTEXT D-29 acknowledges. Confidence: HIGH. |
| A5 | Mock filesystem writes failing on Vercel/Lambda is acceptable degraded UX (consumer must wire real adapter). | §Common Pitfalls Pitfall 3 | CONTEXT D-46 explicitly defers fail-loud to consumer. Confidence: HIGH. |
| A6 | Path traversal sanitization in the dev mock route handler is desired (not in CONTEXT D-43 but trivially additive). | §Code Examples → Mock Upload + Dev Route | Low-risk additive hardening; if owner rejects, drop it. Confidence: LOW that owner thought about it; HIGH that adding it is harmless. |
| A7 | Append `-${id}` to mock email filename to avoid same-ms collisions (CONTEXT D-41 wrote `${ts}-${to}.json` only). | §Code Examples → Mock Email | Trivial; if owner prefers verbatim CONTEXT, drop. Confidence: LOW it matters at low traffic. |

**If A1 turns out wrong:** the entire Pitfall 1 / Pattern 3 finding becomes irrelevant; revert to CONTEXT D-33 verbatim. But success criterion #5 makes A1 nearly certain to be the right interpretation.

## Open Questions

1. **Should `CorrelationStore` extend now, or stay `{ id: string }` until Phase 8?**
   - CONTEXT D-32 says "Phase 8 puede sumar userId, sessionId" — explicit deferred.
   - Recommendation: ship `{ id: string }` only. Phase 8 can extend without breaking changes (additive field).

2. **Where does `instrumentation.ts` go — does Phase 5 ship an empty template, or zero?**
   - CONTEXT does NOT ship the file (D-18 shows it as consumer-side code).
   - Risk: planner needs to be explicit that Phase 5 does NOT ship `instrumentation.ts`; consumer wires it. AGENTS.md documents the pattern.
   - Recommendation: do NOT ship the file. Document in AGENTS.md "adapters" + "observability" sub-sections.

3. **Should `safe()` skip ALS bridging if not in a request scope (scripts/tests)?**
   - Pattern 3 already handles this via try/catch around `headers()`.
   - Recommendation: ship as written; the try/catch is the fallback.

4. **Does Pattern 3 break the `correlation.get()` semantics CONTEXT D-37 documents for scripts (returns undefined, no throw)?**
   - No — outside `correlation.run`, `getStore()` returns `undefined`. Scripts that don't explicitly `correlation.run(...)` get `undefined`. Behavior preserved.

5. **Should we ship a deterministic `crypto.randomUUID()` fallback if `nanoid` import fails?**
   - No. nanoid is a hard dep (already installed). YAGNI.

## Sources

### Primary (HIGH confidence)

- **Next.js 16 proxy.md** — `/Users/.../node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md` — verified: function signature, runtime constraint (line 219 — `runtime` export throws), matcher syntax, NextResponse.next({ request: { headers } }) pattern (lines 378-432), "Good to know: proxy is meant to be invoked separately of your render code [...] not rely on shared modules or globals" (line 19) — **this is the critical citation for Pitfall 1**.
- **Next.js 16 route.md** — `/Users/.../node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md` — verified: catch-all signature `{ params: Promise<{ slug: string[] }> }` (lines 82-103).
- **Next.js 16 instrumentation.md** — `/Users/.../node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/instrumentation.md` — verified: `register()` runs once on server start; `onRequestError` for observability transports.
- **`nanoid` package** — `node_modules/nanoid/package.json` (5.1.11) + `node_modules/nanoid/index.d.ts` — verified: ESM-only (`"type": "module"`), 118 bytes, `nanoid(N)` signature, crypto-secure hardware random.
- **`src/services/logger.ts`** — read directly — confirmed `supportColors` inverted flag bug (Pitfall 2).
- **`src/services/exception.ts`** — read directly — confirmed Exception class shape, ExceptionCode enum location, current 18 codes.
- **`src/services/safe.ts`** — read directly — confirmed SENSITIVE_PREFIXES already includes `EMAIL_DRIVER_` + `UPLOAD_DRIVER_` (Phase 2 D-7 foresight), unstable_rethrow as first catch step.
- **`src/proxy.ts`** — read directly — confirmed current pass-through; matches Phase 1 D-13 carry-forward.
- **`src/constants/environments.ts`** — read directly — confirmed `EMAIL_DRIVER` + `UPLOAD_DRIVER` stubs at lines 9-10.
- **`eslint.config.mjs`** — read directly — confirmed `src/modules/email/**` + `src/modules/upload/**` already in `infra` list (lines 24-25).
- **`src/modules/AGENTS.md`** — read directly — verified `helpers/`, `constants/`, `types/`, `server/` are allowed leaf folders; `client/` + `interfaces/` are banned.
- **`package.json`** — verified `nanoid: ^5` already in dependencies.
- **`.gitignore`** — verified `/.dev/` is NOT present; needs add per D-44.
- **`src/modules/intl/locales/en.json`** — verified `errors.*` namespace exists at line 33, currently has 3 keys.
- **`scripts/check-foundations.ts`** — verified existing structure: 30+ assertions across Phases 1-4, Phase 5 extends from line 319.

### Secondary (MEDIUM confidence)

- **GitHub issue vercel/next.js#67305** — "AsyncLocalStorage in Next.js 14: context not shared between middleware, handlers and SSR pages" — open, unresolved, multiple users confirm. Used as evidence for Pitfall 1.
- **GitHub issue vercel/next.js#69298** — "AsyncLocalStorage From middleware to server component" — confirmed bug, August 2024, no upstream fix. Used as evidence for Pitfall 1.
- **softpost.org "How to use correlation id to track the request flow in nextjs app"** — independent confirmation that header propagation (not ALS-from-middleware) is the working pattern.
- **1xAPI Blog "AsyncLocalStorage for API Context in Node.js" (2026)** — Node 22 LTS ALS overhead benchmark (~1-2%).
- **Next.js GitHub discussion #66176 "Understand NextResponse.next()"** — confirms `x-middleware-override-headers` internal mechanism.

### Tertiary (LOW confidence)

- General community articles on correlation-id patterns — used only as corroborating evidence for the header-bridge pattern, not as primary source.

## Metadata

**Confidence breakdown:**

- Standard stack: HIGH — verified all versions in `package.json` and `node_modules`. nanoid 5.1.11 confirmed, Next 16.2.6 confirmed.
- Architecture (factory + discriminated union + masking-vs-reporting): HIGH — patterns lift directly from CONTEXT decisions; verified shape compatibility with existing `safe.ts`/`Exception`/`Logger`.
- ALS bridge pattern (Pitfall 1 + Pattern 3): HIGH — Next 16 docs explicit, two GitHub issues confirm, header-propagation mechanism documented in proxy.md verbatim. **This contradicts CONTEXT D-33 implementation and the planner must address.**
- Logger inverted flag bug: HIGH — verified directly in source.
- Module structure: HIGH — verified against `src/modules/AGENTS.md` + ESLint config.
- Pitfalls list: HIGH overall — each has verified source or direct code reading. Pitfall 5 ("_FAILED" over-fire) is acknowledged by owner.
- Security domain: MEDIUM — ASVS mapping is generic but applied to the actual surface; path-traversal in dev route handler is the one assumption-driven addition.

**Research date:** 2026-05-30
**Valid until:** 2026-06-29 (30 days for stable Next 16.x + nanoid 5.x; revisit if Next minors land touching proxy or instrumentation).

## RESEARCH COMPLETE
