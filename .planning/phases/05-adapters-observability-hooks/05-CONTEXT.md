# Phase 5: Adapters & Observability Hooks - Context

**Gathered:** 2026-05-30
**Status:** Ready for planning

<domain>
## Phase Boundary

Construir las dos primeras infra modules de adapter pattern (`src/modules/email/` + `src/modules/upload/`), extender `Logger`/`Exception` de `src/services/` con hooks pub/sub para transports remotos (Sentry/Axiom/Datadog/etc) sin atar la plantilla a ningún SDK, y establecer un mecanismo de correlation-id per-request via `AsyncLocalStorage` que se auto-inyecta en cada log entry y cada `Exception.details` para que el dueño de un proyecto pueda trazar todos los logs/exceptions de una request en su error tracker.

**In scope:**
- Módulo `src/modules/email/` (5to infra module, pre-registrado en `eslint.config.mjs:18` desde Phase 1 D-18) — ADPT-01, ADPT-02
- Módulo `src/modules/upload/` (6to infra module, pre-registrado) — ADPT-03, ADPT-04
- `EmailService` interface con **discriminated union tipado por template** + `getEmailService()` consumption + `registerEmailDriver(name, factory)` runtime registry
- `UploadService` interface con `put({ file: Buffer, mime, name, key? })` + `getUrl(key)` + `delete(key)` + `getUploadService()` + `registerUploadDriver(name, factory)`
- Mocks default: email loguea + escribe a `.dev/email-outbox/<ts>-<to>.json`; upload escribe a `.dev/uploads/<key>` y sirve via route handler `/api/dev/uploads/[...key]`
- Hook `Logger.onLog(handler)` static — múltiples subscribers, fire-and-forget, structured entry (`{level, tag, timestamp, messages[], correlationId?}`) — ADPT-05
- Hook `Exception.onReport(handler)` static — múltiples subscribers, fire-and-forget, payload `(exception, context: {correlationId?, source: "safe-catch", capturedAt})` — ADPT-06
- Desacoplar masking vs reporting en `safe.ts`: nuevo `REPORT_PREFIXES`/`REPORT_CODES` separado de `SENSITIVE_PREFIXES`/`SENSITIVE_CODES`, helper `shouldReport()` paralelo a `isSensitive()`
- `src/services/correlation.ts` con `AsyncLocalStorage` singleton + helpers `correlation.run(id, fn)` / `correlation.get()` — ADPT-07
- `src/proxy.ts` activado: genera `nanoid(12)` correlation-id (o reusa inbound `x-request-id`), wrappea el response en `correlation.run(id, () => NextResponse.next())`, agrega `x-request-id: <id>` al response header
- Read-time auto-inject: `Logger` lee `correlation.get()` cada emit; `Exception` constructor lo escribe a `details.correlationId`
- 6 nuevos `ExceptionCode`: `EMAIL_SEND_FAILED` (424), `EMAIL_DRIVER_NOT_REGISTERED` (500), `UPLOAD_FAILED` (424), `UPLOAD_DRIVER_NOT_REGISTERED` (500), `UPLOAD_TOO_LARGE` (413), `INVALID_MIME_TYPE` (415)
- 4 nuevas i18n keys: `errors.email_send_failed`, `errors.upload_failed`, `errors.upload_too_large`, `errors.invalid_mime_type` en `en.json` + `es.json`
- Route handler dev `app/api/dev/uploads/[...key]/route.ts` que sirve los uploads mock (chequea `NODE_ENV !== "production"`)
- `nanoid` devDep (~3KB) — generación de correlation-id + upload keys
- Update `AGENTS.md` con sub-secciones: "adapters" + "observability" + "correlation-id"
- Smoke check additions: hooks fire orden, ALS scope isolation entre requests, mock-email + mock-upload contracts, masking vs reporting decoupling

**Out of scope:**
- SDKs concretos de vendors (Sentry, Axiom, Datadog, Resend, S3, UploadThing, Vercel Blob) — adapter pattern los excluye explícitamente (PROJECT.md vendor lock-in mínimo)
- Adapter concretos más allá de los mocks — cada proyecto consumidor agrega su `resend.ts`, `s3.ts`, `sentry-transport.ts` cuando lo necesite
- Template strings reales (HTML/text bodies) — Phase 5 solo entrega el interface tipado + un template registry vacío; Phase 8 (auth) agrega `verify-email`/`reset-password` templates concretos cuando se necesiten
- Templating engine (handlebars, mjml, react-email) — la plantilla NO impone uno; cada adapter resuelve `template + data → payload` como prefiera. v1 puede ship template registry como type-only (sin runtime renderer)
- UI de upload (dropzone, progress bar, preview) — Phase 6 (UI primitives) + Phase 9 (settings/profile avatar)
- E-mail UI (verify-email page, reset-password page, forgot-password form) — Phase 9
- Rate-limit primitive — diferido a Phase 8 (auth) que es donde se usa concretamente
- Feature-flag adapter — diferido a v2 (mencionado en research FEATURES.md como S-tier optional)
- Open Telemetry integration — owner-side via `Logger.onLog`/`Exception.onReport` handlers; la plantilla no la enchufa
- Bundle analyzer / health endpoint / security headers — Phase 11 (DevX + SEO + Security + Observability)
- Test infrastructure para los hooks — Phase 10 (testing) levanta Vitest + escribe los tests reales; Phase 5 deja `scripts/check-foundations.ts` extendido como smoke
- `Logger.__resetHandlers()` test helper — diferido a Phase 10 cuando se integre Vitest

</domain>

<decisions>
## Implementation Decisions

### Module shape: `email/` + `upload/` como infra modules (D-01..D-05)

- **D-01:** Email y Upload se entregan como **infra modules** en `src/modules/email/` y `src/modules/upload/` (NO `src/services/email.ts` que mencionaba REQUIREMENTS-ADPT-01 — esa formulación está superseded por Phase 1 D-18 que pre-registró ambos paths en la lista `infra` de `eslint.config.mjs:18`). Razón: services pueden importar de modules → boundary violation; modules pueden importar services + otros infra modules → coherente con `intl/` y `theme/`.
- **D-02:** Mirror estricto del shape Phase 3/4: `server/`, `constants/`, `types/`, `helpers/` cuando aplique. **CERO carpetas `client/` o `interfaces/`** — la regla retroactiva de Phase 4 Plan 04-09 aplica a CADA nuevo módulo (ver `src/modules/AGENTS.md`).
- **D-03:** Estructura concreta:
  ```
  src/modules/email/
  ├── index.ts                          # barrel: getEmailService, registerEmailDriver, EmailService, EmailTemplate
  ├── server/
  │   ├── factory.ts                    # registry + register/get + module-scope cache
  │   ├── adapters/
  │   │   └── mock.ts                   # default mock — console + .dev/email-outbox/<ts>-<to>.json
  │   └── validator.ts                  # (placeholder, sin actions en v1)
  ├── constants/
  │   └── drivers.ts                    # MOCK_DRIVER constant + (futuro) lista de driver names conocidos
  ├── types/
  │   ├── service.ts                    # EmailService interface
  │   └── template.ts                   # EmailTemplate discriminated union (type-only registry)
  └── helpers/
      └── format-email-payload.ts       # opcional — adapter implementer helper

  src/modules/upload/
  ├── index.ts                          # barrel: getUploadService, registerUploadDriver, UploadService
  ├── server/
  │   ├── factory.ts                    # registry + register/get + cache
  │   ├── adapters/
  │   │   └── mock.ts                   # default mock — .dev/uploads/ + /api/dev/uploads/ route
  │   └── validator.ts                  # (placeholder)
  ├── constants/
  │   └── drivers.ts                    # MOCK_DRIVER constant
  ├── types/
  │   └── service.ts                    # UploadService interface + PutInput
  └── helpers/
      └── key-generator.ts              # nanoid + slugify para keys auto-generadas
  ```
  Planner puede ajustar la lista de archivos finos (ej. fold `validator.ts` placeholder si no hay actions, fold `helpers/` si una sola función); la invariante es la jerarquía de carpetas.
- **D-04:** Logger tags por archivo siguen `"modulo/archivo"`: `"email/factory"`, `"email/mock"`, `"upload/factory"`, `"upload/mock"`, `"services/correlation"`, `"services/safe"` (ya existe).
- **D-05:** `eslint.config.mjs` ya tiene `src/modules/email/**` y `src/modules/upload/**` en `infra` (Phase 1 D-18). **No tocar el config.**

### EmailService API: discriminated union tipado (D-06..D-10)

- **D-06:** `EmailService` interface:
  ```ts
  // src/modules/email/types/service.ts
  export interface EmailService {
      send<T extends EmailTemplate["template"]>(
          input: Extract<EmailTemplate, { template: T }> & { to: string | string[] }
      ): Promise<{ id: string }>;
  }
  ```
  Sin método `sendVerification`/`sendResetPassword` separados — Phase 8 los invoca como `getEmailService().send({ to, template: "verify-email", data: { token, name } })`. Subject lo deriva el adapter del template (cada adapter mapea `template → subject`); el caller NO pasa subject explícito.
- **D-07:** `EmailTemplate` discriminated union vacío en v1:
  ```ts
  // src/modules/email/types/template.ts
  export type EmailTemplate =
      | { template: "_placeholder"; data: Record<string, never> };
  // Phase 8 agrega:
  //   | { template: "verify-email"; data: { token: string; name: string } }
  //   | { template: "reset-password"; data: { token: string; name: string; expiresAt: Date } }
  ```
  El `_placeholder` mantiene el tipo válido (TS unions necesitan ≥1 variant). Phase 8 lo reemplaza/extiende. Ningún call site real en v1 (los emails reales arrancan en Phase 8).
- **D-08:** Mock retorna `{ id: "mock-" + nanoid(8) }` para emular el ack-id de Resend/Mailgun. Permite que el caller registre el id en DB sin tener que adaptar shape entre mock y real.
- **D-09:** Adapter implementer pattern (para que la doc del AGENTS.md sea concreta):
  ```ts
  // ejemplo de cómo un consumer agregaría Resend en su proyecto (NO ship en plantilla):
  import { Resend } from "resend";
  import type { EmailService, EmailTemplate } from "@/modules/email";

  const resend = new Resend(process.env.RESEND_API_KEY);

  export function createResendEmailService(): EmailService {
      return {
          async send(input) {
              const { subject, html } = renderTemplate(input);
              const result = await resend.emails.send({
                  from: "no-reply@example.com",
                  to: Array.isArray(input.to) ? input.to : [input.to],
                  subject,
                  html,
              });
              return { id: result.data?.id ?? "" };
          },
      };
  }
  ```
  La plantilla NO ship `renderTemplate` — cada adapter decide su engine (handlebars/mjml/react-email/inline strings). Documentado como tradeoff en AGENTS.md.
- **D-10:** Subject derivation: convención = `template → subject` mapping queda en cada adapter. Por ahora la plantilla no provee helper. Si Phase 8 detecta que dos adapters duplican el mapping, suben un `getEmailSubject(template, data): string` helper. Diferido por ahora.

### UploadService API: Buffer + metadata, key opcional (D-11..D-15)

- **D-11:** `UploadService` interface:
  ```ts
  // src/modules/upload/types/service.ts
  export type PutInput = {
      file: Buffer;
      mime: string;       // ej. "image/png"
      name: string;       // nombre original (para preservar extension + para slug)
      key?: string;       // opcional — si se omite, adapter genera `${nanoid(10)}/${slug(name)}`
  };

  export interface UploadService {
      put(input: PutInput): Promise<{ url: string; key: string }>;
      getUrl(key: string): Promise<string>;
      delete(key: string): Promise<void>;
  }
  ```
- **D-12:** `Buffer` (Node-native) en vez de `File`/`Blob` Web API porque:
  1. Server actions son Node-runtime; Buffer es nativo.
  2. Caller convierte `FormData.get("file")` (que llega como `File`) con `Buffer.from(await file.arrayBuffer())` — Phase 7/9 helpers absorben esto.
  3. Adapters reales (S3 SDK, Vercel Blob, UploadThing) aceptan Buffer directamente — cero conversion adicional.
- **D-13:** Key generation cuando se omite: `${nanoid(10)}/${slugify(name)}` donde:
  - `nanoid(10)` → 10 chars, ~58 bits entropy (suficiente para uniqueness intra-app).
  - `slugify(name)` → lowercase, `[a-z0-9.-]` only, max 64 chars (preserva extension via `.png` etc).
  - Helper en `src/modules/upload/helpers/key-generator.ts`. Adapter mock lo usa; adapter reales pueden ignorarlo si tienen su propio scheme (S3 path-style, etc.).
- **D-14:** `delete(key)` es **best-effort** — si el key no existe, el adapter NO debe throw (igual semántica que `rm -f`). Caller que necesite verificar existence usa `getUrl(key)` primero (devuelve `null` o throws). Esto evita patrones tipo "delete then handle 404".
- **D-15:** Tamaño máximo + mime allowlist NO viven en la interface — son business policy de cada adapter (S3 lifecycle policy, mock con env var, etc.). Los `ExceptionCode UPLOAD_TOO_LARGE` (413) e `INVALID_MIME_TYPE` (415) están disponibles para que cada adapter los throw cuando aplique. La plantilla NO impone defaults.

### Factory: runtime register pattern (D-16..D-20)

- **D-16:** `registerEmailDriver(name, factory)` + `registerUploadDriver(name, factory)`:
  ```ts
  // src/modules/email/server/factory.ts
  type EmailDriverFactory = () => EmailService;
  const drivers = new Map<string, EmailDriverFactory>();
  let cached: EmailService | null = null;

  export function registerEmailDriver(name: string, factory: EmailDriverFactory): void {
      if (drivers.has(name)) {
          new Logger("email/factory").warn(`driver "${name}" already registered — overwriting`);
      }
      drivers.set(name, factory);
      cached = null;  // bust cache when registry changes
  }

  export function getEmailService(): EmailService {
      if (cached) return cached;
      const name = EMAIL_DRIVER ?? "mock";
      const factory = drivers.get(name);
      if (!factory) {
          throw new Exception("EMAIL_DRIVER_NOT_REGISTERED", 500, { details: { driver: name } });
      }
      cached = factory();
      return cached;
  }
  ```
- **D-17:** Mock se autoregistra eagerly al cargar el barrel:
  ```ts
  // src/modules/email/index.ts
  import { registerEmailDriver } from "./server/factory";
  import { mockEmailService } from "./server/adapters/mock";
  registerEmailDriver("mock", () => mockEmailService);
  export { getEmailService, registerEmailDriver } from "./server/factory";
  // ...
  ```
  Garantiza que `getEmailService()` siempre funciona en dev sin que el consumer registre nada (mock es el default `EMAIL_DRIVER`).
- **D-18:** Consumer registra el adapter real desde `instrumentation.ts` (Next 16 hook que corre antes de cualquier request):
  ```ts
  // instrumentation.ts del proyecto consumidor (NO ship en plantilla)
  export async function register() {
      if (process.env.EMAIL_DRIVER === "resend") {
          const { registerEmailDriver } = await import("@/modules/email");
          const { createResendEmailService } = await import("./adapters/resend");
          registerEmailDriver("resend", () => createResendEmailService());
      }
  }
  ```
  `instrumentation.ts` es el lugar canónico Next 16 para wire-up de adapters/transports.
- **D-19:** Cache: el factory cachea la primer resolución por module-scope (`let cached: EmailService | null = null`). `registerEmailDriver` bust el cache. Esto garantiza que tests pueden registrar mocks/spies sin que el cache anterior persista.
- **D-20:** `EMAIL_DRIVER` env unset → fallback a `"mock"` (sin warning — es el comportamiento esperado en dev). `EMAIL_DRIVER="resend"` pero nadie registró "resend" → throws `EMAIL_DRIVER_NOT_REGISTERED` con `details.driver = "resend"`. Masked + dispara `Exception.onReport` por prefix `EMAIL_DRIVER_`.

### Logger.onLog hook (D-21..D-25)

- **D-21:** Hook **global static**:
  ```ts
  // src/services/logger.ts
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
              Logger.handlers = Logger.handlers.filter(h => h !== handler);
          };
      }

      // ... existing log/info/warn/error/timer ...
  }
  ```
  Devuelve un `unsubscribe` function (pattern estándar pub/sub).
- **D-22:** Cada `logger.log/info/warn/error` arma el entry estructurado y lo dispatcha:
  ```ts
  private emit(level: LogLevel, ...messages: unknown[]): void {
      const entry: LogEntry = {
          level,
          tag: this.service,
          timestamp: new Date(),
          messages,
          correlationId: correlation.get(),  // read-time injection — undefined si no hay ALS scope
      };
      // 1. console.* (orden: console primero, handlers después — handlers no bloquean dev UX)
      // ... existing console formatting ...
      // 2. dispatch a handlers (fire-and-forget, try/catch interno)
      for (const handler of Logger.handlers) {
          try {
              const result = handler(entry);
              if (result instanceof Promise) {
                  result.catch(err => console.warn("[logger.onLog handler rejected]", err));
              }
          } catch (err) {
              console.warn("[logger.onLog handler threw]", err);
          }
      }
  }
  ```
  Refactor de los 4 métodos (`log`/`info`/`warn`/`error`) a delegar en `emit()`. Aprovecha para fix de la duplicación del current `padEnd` boilerplate (CONCERNS.md Logger Low item).
- **D-23:** **Múltiples subscribers**: array internal, llamada secuencial. Cero limit duro (consumer-decision). Cada handler en try/catch independiente: un handler que throw no rompe a los otros.
- **D-24:** **Fire-and-forget async**: el `emit()` NO `await`a los handlers. Sentry/Axiom calls que tardan 200ms no bloquean el request path. Si un handler async rejecta, lo capturamos con `.catch(...)` y warningueamos a console — pero el flow del log original siempre completa síncrono.
- **D-25:** **No interfiere con console.\***: `console.log/error/warn/info` siguen ejecutándose primero (dev UX no cambia). Los handlers son additive.

### Exception.onReport hook + masking-vs-reporting decoupling (D-26..D-31)

- **D-26:** Hook static en `Exception`:
  ```ts
  // src/services/exception.ts
  export interface ExceptionReportContext {
      correlationId?: string;
      source: "safe-catch";  // v1 solo se dispara desde safe(); v2 puede agregar "manual-throw"
      capturedAt: Date;
  }

  export type ExceptionReportHandler = (
      exception: ExceptionPrimitive,
      context: ExceptionReportContext,
  ) => void | Promise<void>;

  export class Exception extends Error {
      private static reportHandlers: ExceptionReportHandler[] = [];

      static onReport(handler: ExceptionReportHandler): () => void {
          Exception.reportHandlers.push(handler);
          return () => {
              Exception.reportHandlers = Exception.reportHandlers.filter(h => h !== handler);
          };
      }

      static dispatchReport(exception: ExceptionPrimitive, context: ExceptionReportContext): void {
          for (const handler of Exception.reportHandlers) {
              try {
                  const result = handler(exception, context);
                  if (result instanceof Promise) {
                      result.catch(err => console.warn("[Exception.onReport handler rejected]", err));
                  }
              } catch (err) {
                  console.warn("[Exception.onReport handler threw]", err);
              }
          }
      }

      // ... existing toJSON/from/isException/constructor ...
  }
  ```
- **D-27:** **Fire timing**: SOLO desde `safe()` en su catch path. NO dispara desde el constructor. Razón: muchas Exceptions se construyen sin throw (validate() devuelve una en la tupla sin throw); solo nos importan las que efectivamente bubblearon y se capturaron.
- **D-28:** **MASKING-VS-REPORTING DESACOPLADO** — esto es el cambio más importante de Phase 5 al `safe.ts` actual. Hoy `isSensitive()` decide ambas cosas (masking + lo que pasaría a `onReport` si existiera). Los splittimos:
  ```ts
  // src/services/safe.ts — NUEVO shape:

  // (1) Masking: lo que se oculta del cliente
  const SENSITIVE_PREFIXES = ["DB_", "INFRA_", "STRIPE_", "S3_", "EMAIL_DRIVER_", "UPLOAD_DRIVER_"] as const;
  const SENSITIVE_CODES = new Set<ExceptionCode>([]);  // override explícito; vacío v1

  function isSensitive(exception: Exception): boolean {
      if (exception.status >= 500) return true;
      if (SENSITIVE_CODES.has(exception.code as ExceptionCode)) return true;
      return SENSITIVE_PREFIXES.some(prefix => String(exception.code).startsWith(prefix));
  }

  // (2) Reporting: lo que dispara Exception.onReport
  const REPORT_PREFIXES = [...SENSITIVE_PREFIXES, "_FAILED"] as const;  // hereda sensitive + agrega _FAILED suffix-ish
  // Nota: "_FAILED" matchea prefix-wise NO funciona — usamos un check distinto:
  function shouldReport(exception: Exception): boolean {
      // Todo lo sensible se reporta + business-failure user-facing que el dueño igual quiere trackear.
      if (isSensitive(exception)) return true;
      // _FAILED suffix: EMAIL_SEND_FAILED, UPLOAD_FAILED, futuro STRIPE_PAYMENT_FAILED, etc.
      // Visible al cliente (status 424) pero el dueño SI quiere alerta operacional.
      return String(exception.code).endsWith("_FAILED");
  }
  ```
- **D-29:** Catch path de `safe()`:
  ```ts
  catch (error) {
      unstable_rethrow(error);
      const exception = Exception.from(error);

      // dispatch report ANTES de masking (handlers reciben el code real, no "INTERNAL_SERVER_ERROR")
      if (shouldReport(exception)) {
          Exception.dispatchReport(exception.toJSON(), {
              correlationId: correlation.get(),
              source: "safe-catch",
              capturedAt: new Date(),
          });
      }

      if (isSensitive(exception)) {
          logger.error("masked internal error", { ... });
          return [new Exception("INTERNAL_SERVER_ERROR", 500, { message: "errors.internal" }).toJSON(), null];
      }
      return [exception.toJSON(), null];
  }
  ```
  **Critical:** report dispatch va ANTES de masking — el handler recibe `EMAIL_SEND_FAILED` real, no `INTERNAL_SERVER_ERROR` enmascarado. Esto permite que Sentry agrupe por code real.
- **D-30:** ExceptionCodes nuevos + statuses:
  | Code | Status | Cliente ve | Dispara onReport |
  |------|--------|------------|------------------|
  | `EMAIL_SEND_FAILED` | 424 | Sí | Sí (suffix `_FAILED`) |
  | `EMAIL_DRIVER_NOT_REGISTERED` | 500 | NO (masked) | Sí (prefix `EMAIL_DRIVER_`) |
  | `UPLOAD_FAILED` | 424 | Sí | Sí (suffix `_FAILED`) |
  | `UPLOAD_DRIVER_NOT_REGISTERED` | 500 | NO (masked) | Sí (prefix `UPLOAD_DRIVER_`) |
  | `UPLOAD_TOO_LARGE` | 413 | Sí | No (business UX) |
  | `INVALID_MIME_TYPE` | 415 | Sí | No (business UX) |
- **D-31:** Todos los codes nuevos se agregan al enum en `src/services/exception.ts` (co-located, Phase 1 D-02). Import explícito desde el lugar que los throw: `import { ExceptionCode, Exception } from "@/services/exception"`.

### Correlation-ID + AsyncLocalStorage (D-32..D-40)

- **D-32:** Nuevo file `src/services/correlation.ts`:
  ```ts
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
  Tipo `CorrelationStore` extensible (Phase 8 puede sumar `userId`, `sessionId`; Phase 5 solo `id` por ahora).
- **D-33:** `src/proxy.ts` se activa para Phase 5:
  ```ts
  import type { NextRequest } from "next/server";
  import { NextResponse } from "next/server";
  import { nanoid } from "nanoid";
  import { correlation } from "@/services/correlation";

  const CORRELATION_HEADER = "x-request-id";

  export function proxy(request: NextRequest) {
      const inbound = request.headers.get(CORRELATION_HEADER);
      const id = inbound && /^[\w-]{1,128}$/.test(inbound) ? inbound : nanoid(12);

      return correlation.run(id, () => {
          const response = NextResponse.next();
          response.headers.set(CORRELATION_HEADER, id);
          return response;
      });
  }
  ```
  - Respeta inbound `x-request-id` si pasa un regex sanity-check (alphanumeric + hyphen/underscore, 1-128 chars) — evita header poisoning con payloads exóticos.
  - Sino genera con `nanoid(12)` (~71 bits entropy, URL-safe, 12 chars).
  - Header de salida `x-request-id: <id>` en cada response — habilita que upstream proxies (LB, CDN) loguen el mismo id que el app.
- **D-34:** Constants para Phase 5 — agregar a `src/constants/index.ts`:
  ```ts
  export const CORRELATION_HEADER = "x-request-id";
  export const CORRELATION_ID_LENGTH = 12;
  ```
  `proxy.ts` y los tests los consumen — single source of truth.
- **D-35:** `Logger.emit()` lee `correlation.get()` al construir el entry (D-22). Sin scope activo → field omitido (undefined). En el formato console actual, el id NO se imprime — pero el handler estructurado lo recibe vía el LogEntry. Si el dueño quiere ver el id en stdout, lo configura en su handler que escribe `process.stdout.write(JSON.stringify(entry))`.
- **D-36:** `Exception` constructor lee correlation-id y lo escribe a details:
  ```ts
  constructor(code = "INTERNAL_SERVER_ERROR", status = 500, details?: Record<string, unknown>) {
      super(code);
      this.name = code;
      this.code = code;
      this.status = status;
      const correlationId = correlation.get();
      this.details = correlationId
          ? { ...details, correlationId }
          : details;
  }
  ```
  Una sola fuente: el constructor. Cuando la Exception viaja al cliente vía `toJSON()`, el correlationId va incluido en `details` — el cliente puede mostrarlo en error UI ("Reference: abc123…").
- **D-37:** Behavior fuera de scope ALS:
  - Scripts (`scripts/seed.ts`, `scripts/check-foundations.ts`): `correlation.get()` devuelve `undefined`. Field omitido en log entries. Exception details sin la key. **Cero error**, cero warning.
  - Background tasks (futuro): el caller puede opt-in con `correlation.run("bg-" + nanoid(), () => job())` para agrupar logs de la tarea.
  - Build time (Next.js static rendering, RSC compile): mismo behavior — sin scope, sin id.
  - Tests Phase 10: cada test puede wrappear con `correlation.run("test-" + name, () => testFn())` para que los logs/exceptions del test sean trazables.
- **D-38:** **Edge case Server Components fuera de proxy**: si un RSC se renderiza fuera del flow de request (ej. `generateStaticParams`, `generateMetadata` static), proxy.ts NO ejecuta — no hay scope. Mismo comportamiento que scripts (undefined). No es bug — es semánticamente correcto: no hay request, no hay id.
- **D-39:** **Phase 1 D-13 cumplido**: el TODO en `src/proxy.ts` ("Phase 5 (observability): wrapper de correlation-id con `AsyncLocalStorage`") se materializa en este código. El comment Phase 1 puede actualizarse a "activado en Phase 5" o eliminarse.
- **D-40:** ESLint boundary: `src/services/correlation.ts` es servicio transversal — está bajo `services/`, lo importan `Logger`, `Exception`, `proxy.ts`. Cero módulos lo importan directamente (read-only auto-inject por Logger/Exception). Ningún cambio al `eslint.config.mjs`.

### Mocks (D-41..D-46)

- **D-41:** **Mock Email** (`src/modules/email/server/adapters/mock.ts`):
  ```ts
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

          // Escribir el payload completo para inspección
          await mkdir(OUTBOX_DIR, { recursive: true });
          const filename = `${timestamp.replace(/[:.]/g, "-")}-${to.replace(/[^a-z0-9@.-]/gi, "_")}.json`;
          await writeFile(
              join(OUTBOX_DIR, filename),
              JSON.stringify({ id, timestamp, ...input }, null, 2),
          );

          return { id };
      },
  };
  ```
  - `.dev/email-outbox/` debe estar en `.gitignore` (agregar regla `/.dev/` si no existe — verifique planner).
  - Filename = `<ISO-timestamp>-<to>.json` — fácil de browsear cronológicamente.
- **D-42:** **Mock Upload** (`src/modules/upload/server/adapters/mock.ts`):
  ```ts
  import { mkdir, writeFile, unlink, access } from "node:fs/promises";
  import { join } from "node:path";
  import { Logger } from "@/services/logger";
  import { generateUploadKey } from "../../helpers/key-generator";
  import type { UploadService } from "../../types/service";

  const UPLOAD_DIR = ".dev/uploads";
  const URL_PREFIX = "/api/dev/uploads";
  const logger = new Logger("upload/mock");

  export const mockUploadService: UploadService = {
      async put(input) {
          const key = input.key ?? generateUploadKey(input.name);
          const path = join(UPLOAD_DIR, key);
          await mkdir(join(UPLOAD_DIR, key.split("/").slice(0, -1).join("/")), { recursive: true });
          await writeFile(path, input.file);
          logger.info("upload mock put", { key, size: input.file.byteLength });
          return { url: `${URL_PREFIX}/${key}`, key };
      },
      async getUrl(key) {
          return `${URL_PREFIX}/${key}`;
      },
      async delete(key) {
          try {
              await unlink(join(UPLOAD_DIR, key));
              logger.info("upload mock delete", { key });
          } catch (err) {
              // best-effort — no throw si no existe
              if (!(err instanceof Error && "code" in err && err.code === "ENOENT")) throw err;
          }
      },
  };
  ```
- **D-43:** **Route handler dev** `src/app/api/dev/uploads/[...key]/route.ts`:
  ```ts
  import { readFile } from "node:fs/promises";
  import { join } from "node:path";
  import { NextResponse } from "next/server";
  import { NODE_ENV } from "@/constants/environments";

  type Params = { params: Promise<{ key: string[] }> };

  export async function GET(_request: Request, { params }: Params) {
      if (NODE_ENV === "production") {
          return new NextResponse(null, { status: 404 });
      }
      const { key } = await params;
      try {
          const file = await readFile(join(".dev/uploads", ...key));
          return new NextResponse(file as unknown as BodyInit, {
              headers: { "Cache-Control": "no-store" },
          });
      } catch {
          return new NextResponse(null, { status: 404 });
      }
  }
  ```
  Guard `NODE_ENV !== "production"` — bajo ningún concepto sirve files locales en producción. Mock = dev-only.
- **D-44:** `.gitignore` debe incluir `/.dev/` (cubre tanto `.dev/email-outbox/` como `.dev/uploads/`). Verificar si ya existe (planner) y agregar si no.
- **D-45:** `nanoid` se suma como **dependency** (no devDep) — `nanoid` se usa en runtime (correlation-id en proxy.ts + key generation en uploads + ack-id en email mock). Versión `^5.x` (ESM-only, ~3KB).
- **D-46:** Mocks NO emiten warning si corren en producción — la decisión "qué pasa si el adapter mock corre en prod" la toma cada consumer (su `instrumentation.ts` debe registrar el driver real). La plantilla por default tiene `EMAIL_DRIVER` unset → fallback a "mock" → loguea via Logger pero NO escribe filesystem en producción (porque el dir `.dev/` no debería existir en un container prod). Si el consumer quiere fail-loud, agrega un check en su `instrumentation.ts`.

### i18n + AGENTS.md (D-47..D-50)

- **D-47:** **i18n keys nuevas** (agregar a `messages/en.json` + `messages/es.json` bajo `errors.*`):
  | Key | en | es |
  |-----|-----|-----|
  | `errors.email_send_failed` | "Email could not be sent" | "El email no pudo ser enviado" |
  | `errors.upload_failed` | "Upload failed" | "La subida falló" |
  | `errors.upload_too_large` | "File is too large" | "El archivo es demasiado grande" |
  | `errors.invalid_mime_type` | "File type not allowed" | "Tipo de archivo no permitido" |
  Phase 3 D-48 (`IntlMessages` augmentation) garantiza autocomplete automático.
- **D-48:** `AGENTS.md` sub-section **"adapters"**:
  - Pattern: `getEmailService()` / `getUploadService()` desde call sites.
  - Pattern: `registerEmailDriver(name, factory)` desde `instrumentation.ts` del consumer.
  - Adapter implementer: archivo nuevo en `src/modules/<adapter>/server/adapters/<vendor>.ts`.
  - Mocks siempre eagerly registered (default fallback en dev).
  - Tipos: discriminated union para email templates; PutInput Buffer-based para uploads.
  - Anti-pattern: importar adapter concreto directo (`import { mockEmailService } from "..."`); siempre via `getEmailService()`.
  - Anti-pattern: importar SDK de vendor (Resend, S3, etc.) desde `src/modules/email/` o `src/modules/upload/` core — esos imports viven en el archivo del adapter del consumer.
- **D-49:** `AGENTS.md` sub-section **"observability"**:
  - `Logger.onLog(handler)` static — handler recibe `LogEntry` estructurado.
  - `Exception.onReport(handler)` static — handler recibe `(exception, context)`.
  - Pattern wire-up en `instrumentation.ts`.
  - **Masking vs reporting decoupling**: client ve solo lo no-sensible, handler recibe el code real incluso si masked.
  - Anti-pattern: usar `console.*` directo en `src/modules/`; siempre `new Logger("tag")`.
  - Anti-pattern: `await Logger.onLog(...)` — los handlers son fire-and-forget, no se awaiteam.
- **D-50:** `AGENTS.md` sub-section **"correlation-id"**:
  - ALS en `src/services/correlation.ts`.
  - Auto-inject en Logger + Exception — caller no toca nada.
  - Header `x-request-id` inbound respetado (regex-validado), sino `nanoid(12)`.
  - Behavior sin scope: `undefined` (scripts/seed/build OK; no throw).
  - Opt-in para background tasks: `correlation.run(id, fn)` explícito.

### Smoke check additions (D-51)

- **D-51:** `scripts/check-foundations.ts` extender con Phase 5 invariants:
  1. `getEmailService()` y `getUploadService()` devuelven mock por default sin throw.
  2. `registerEmailDriver("test", () => fakeAdapter)` reemplaza el cache y `getEmailService()` devuelve fakeAdapter después.
  3. `Logger.onLog(handler)` recibe entries con el shape `{ level, tag, timestamp, messages, correlationId }`.
  4. `Logger.onLog` unsubscribe function efectivamente lo remueve.
  5. `Exception.onReport(handler)` se dispara desde un `safe()` que captura `EMAIL_SEND_FAILED` (visible) y `EMAIL_DRIVER_NOT_REGISTERED` (sensible) — ambos.
  6. `Exception.onReport` NO se dispara para `WRONG_CREDENTIALS` (4xx, no `_FAILED`, no sensitive).
  7. `correlation.run("X", () => Logger("test").info("hi"))` produce un entry con `correlationId: "X"`.
  8. Sin `correlation.run` wrap, el entry tiene `correlationId: undefined`.
  9. Dos `correlation.run("A", ...)` y `correlation.run("B", ...)` en paralelo NO se contaminan entre sí (test concurrencia básica con `setImmediate`).
  10. `EMAIL_SEND_FAILED` status 424 + es visible al cliente cuando `safe()` lo captura (NO masked); `EMAIL_DRIVER_NOT_REGISTERED` status 500 + es masked.

### Claude's Discretion

- **Order de commits sugerido** (planner puede ajustar):
  1. `feat(05-XX): add nanoid dep + correlation-id constants`
  2. `feat(05-XX): add src/services/correlation.ts with AsyncLocalStorage`
  3. `feat(05-XX): activate src/proxy.ts with correlation-id generation`
  4. `refactor(05-XX): Logger.emit() + onLog static hook + LogEntry shape + read-time correlationId inject`
  5. `refactor(05-XX): Exception.onReport static hook + ReportContext + constructor read-time correlationId inject`
  6. `refactor(05-XX): safe.ts decouple masking from reporting (REPORT_PREFIXES + shouldReport + dispatchReport ANTES de masking)`
  7. `feat(05-XX): add ExceptionCode {EMAIL_SEND_FAILED, EMAIL_DRIVER_NOT_REGISTERED, UPLOAD_FAILED, UPLOAD_DRIVER_NOT_REGISTERED, UPLOAD_TOO_LARGE, INVALID_MIME_TYPE}`
  8. `feat(05-XX): add errors.* i18n keys to en/es catalogs`
  9. `feat(05-XX): scaffold src/modules/email/ infra module (factory + types + mock)`
  10. `feat(05-XX): scaffold src/modules/upload/ infra module (factory + types + mock + key-generator)`
  11. `feat(05-XX): add /api/dev/uploads/[...key] route handler (dev-only)`
  12. `chore(05-XX): add /.dev/ to .gitignore`
  13. `docs(05-XX): update AGENTS.md (adapters + observability + correlation-id)`
  14. `chore(05-XX): extend check-foundations.ts with Phase 5 invariants`
- **`nanoid` versión**: `^5.x` (ESM-only). Si el dueño quiere version más conservadora (4.x CJS-compat), planner ajusta sin problema.
- **Buffer vs File interop helper**: si Phase 7/9 lo necesita repetidamente, agregar `helpers/from-form-data.ts` ahí — Phase 5 NO entrega ese helper.
- **`generateUploadKey` slugify policy**: si planner quiere `slug + extension` separado (`${nanoid()}/${slug(basename)}${ext}`) vs `slug` único — owner-flexible. Convención propuesta: `nanoid()/safe-name-with-extension`.
- **Mock email outbox cleanup**: ningún script en v1 (`.dev/` se borra a mano). Si crece demasiado, dueño borra manual. Phase 10 puede agregar `bun run clean:dev` si testing E2E lo necesita.
- **Logger color refactor**: opportunity to fix the `supportColors` inverted-flag bug (CONCERNS Logger Low). Planner decide si fold-in en este refactor o difiere a v2. Recomendación: **fold-in** porque ya estamos refactoreando los 4 métodos para usar `emit()`.
- **`Exception.from()` rehydration de correlationId**: cuando una Exception cruza la red (server→client) y el client la rehidrata via `Exception.from()`, el `details.correlationId` viaja en el JSON — `Exception.from()` no lo descarta. Pero el `correlation.get()` del client devolverá `undefined` (no hay ALS en browser); el rehidratado preserva el id original del request. Comportamiento correcto.
- **Test helper `Logger.__resetHandlers()` + `Exception.__resetHandlers()`** — Phase 10 los agrega cuando integre Vitest. Phase 5 NO los ship (YAGNI hasta tener tests).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project-level

- `AGENTS.md` — convenciones inviolables; especialmente: `safe()` + `Exception` + `Logger` + `validate` en server actions; cero `process.env` fuera de `src/constants/environments.ts`; eslint-plugin-boundaries enforza infra ↔ infra; no class `.dark`, no `next-themes`, etc.
- `src/modules/AGENTS.md` — estructura per-module obligatoria. **Cero `client/` o `interfaces/`** (regla retroactiva de Phase 4 Plan 04-09). Email + Upload deben respetarla desde Plan #1.
- `.planning/PROJECT.md` — Core Value "audit by inspection" + "vendor lock-in mínimo" → adapter pattern es la salida explícita; cero SDK de Resend/Sentry/S3/etc en `package.json`.
- `.planning/REQUIREMENTS.md` § Adapters (ADPT-01..07) — los 7 reqs que Phase 5 cumple. **Nota:** ADPT-01/ADPT-03 mencionan `src/services/email.ts`/`src/services/upload.ts` — esto está **superseded** por Phase 1 D-18 que pre-registró `src/modules/email/**` y `src/modules/upload/**` en la lista `infra` de `eslint.config.mjs:18`. Los módulos viven en `src/modules/`, no en `src/services/`.
- `.planning/ROADMAP.md` § Phase 5 (líneas 169-179) — 5 success criteria definitivos. Especial: criterio #2 ("agregar adapter Resend creando un archivo nuevo en `modules/email/server/adapters/` y modificando sólo `factory.ts`") + criterio #5 ("dos requests concurrentes generan correlation-ids distintos").

### Phase 1 carry-forward

- `.planning/phases/01-foundations-hardening/01-CONTEXT.md` D-13 — `src/proxy.ts` placeholder con TODO explícito para Phase 5 correlation-id. Phase 5 lo activa.
- `.planning/phases/01-foundations-hardening/01-CONTEXT.md` D-14 — env vars stubs `EMAIL_DRIVER` y `UPLOAD_DRIVER` ya declarados en `src/constants/environments.ts`. Phase 5 los consume (línea 9-10).
- `.planning/phases/01-foundations-hardening/01-CONTEXT.md` D-18..D-20 — eslint-plugin-boundaries con `email` y `upload` pre-registrados en `infra` (`eslint.config.mjs:18`). **No tocar el config.**
- `src/constants/environments.ts:9-10` — `EMAIL_DRIVER` + `UPLOAD_DRIVER` env stubs.
- `src/proxy.ts` — el archivo Phase 1 D-13 que Phase 5 activa con el wrapper ALS.

### Phase 2 carry-forward

- `.planning/phases/02-database-mongoose/02-CONTEXT.md` — convención `connect-before-DB` (Phase 5 no toca DB pero `Exception.onReport` handler de un consumidor podría querer leer user-context — fuera de scope v1).

### Phase 3 carry-forward

- `.planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md` D-13..D-15 — `validate()` shape (`details.fields`). Phase 5 nuevos exception details siguen el mismo pattern.
- `.planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md` D-36..D-38 — catalog structure y `errors.*` namespace. Phase 5 agrega 4 keys nuevas siguiendo el mismo flat-under-errors pattern.
- `.planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md` D-48 — `IntlMessages` augmentation auto-completa las keys nuevas.
- `src/modules/intl/locales/en.json` + `es.json` — los catalogs a extender.

### Phase 4 carry-forward

- `.planning/phases/04-theming-css-vars-tailwind-4/04-CONTEXT.md` D-19..D-25 — module structure infra mirror. Email + Upload siguen el mismo shape (server/, constants/, types/, helpers/).

### Research

- `.planning/research/SUMMARY.md` líneas 74-100 — Phase 5 features summary: `modules/email/` + `modules/upload/` + Logger transport + Exception report + correlation-id via `AsyncLocalStorage`. Coincide 1:1 con CONTEXT.
- `.planning/research/ARCHITECTURE.md` § Pattern 4 (Adapter pattern for EmailService / UploadService, líneas 405-462) — patrón exacto que Phase 5 implementa. Especial: el shape de `factory.ts` con `Record<string, () => Service>` está documentado ahí. Note: research escribió el factory con registry **estático** (edit-one-file); Phase 5 owner picked runtime register (D-16) por mayor flexibilidad.
- `.planning/research/ARCHITECTURE.md` § "Infrastructure-adapter sub-flavor" (línea 462) — "no `store/`, `components/`, `hooks/`, `types/` (client side). All consumption is server-side." Phase 5 lo respeta — solo server-side.
- `.planning/research/FEATURES.md` líneas 51, 119-120, 167-169 — descripción de los 3 hooks (Logger transport + Exception report + correlation-id middleware). Coincide con CONTEXT.
- `.planning/research/PITFALLS.md` líneas 807-808, 838 — adapter leakage masking pattern. Phase 5 lo respeta + extiende con el masking-vs-reporting decoupling.
- `.planning/research/STACK.md` líneas 285-295 — adapter shapes propuestos. Phase 5 ajusta: `send(to, subject, template, vars)` propuesto en research → Phase 5 owner picked **discriminated union** (`send({ to, template, data })`) por type-safety.

### Codebase intel

- `.planning/codebase/CONCERNS.md` § Logger Low items (líneas 46-58) — `supportColors` inverted flag + `padEnd` boilerplate dup. **Opportunity to fix during D-22 refactor** (planner decide si fold-in o defer; recomendación: fold-in).
- `.planning/codebase/CONCERNS.md` § "No observability hooks" (líneas 222-226) — exactamente lo que Phase 5 resuelve.
- `.planning/codebase/CONVENTIONS.md` — kebab-case files, JSDoc en español cuando aporta intent.
- `.planning/codebase/STRUCTURE.md` — module + services layout.

### Code files que Phase 5 modifica

- `src/services/logger.ts` — MAJOR refactor: agregar `LogEntry` type, `LogHandler` type, `static onLog/handlers/emit`, dedupear los 4 métodos a delegar en `emit()`. Fold-in opcional: fix `supportColors` inverted flag.
- `src/services/exception.ts` — agregar `ExceptionReportContext` + `ExceptionReportHandler` types, `static onReport/reportHandlers/dispatchReport`, modificar constructor para leer `correlation.get()` y escribir `details.correlationId`.
- `src/services/safe.ts` — agregar `REPORT_PREFIXES` y `shouldReport()`, modificar catch path para dispatch `onReport` ANTES de masking, pasar `correlationId` al context.
- `src/proxy.ts` — REWRITE: agregar `correlation.run(id, ...)` wrapper, `nanoid` generation, inbound header respect + sanity check, response header set.
- `src/constants/index.ts` — ADD `CORRELATION_HEADER = "x-request-id"` + `CORRELATION_ID_LENGTH = 12`.
- `src/modules/intl/locales/en.json` + `es.json` — ADD 4 keys nuevas bajo `errors.*`.
- `AGENTS.md` — ADD sub-secciones "adapters", "observability", "correlation-id".
- `scripts/check-foundations.ts` — EXTEND con 10 invariants Phase 5 (D-51).
- `.gitignore` — ADD `/.dev/` si no existe.
- `package.json` — ADD `nanoid` como dependency.

### Code files que Phase 5 CREA

- `src/services/correlation.ts` — ALS singleton + run/get helpers
- `src/modules/email/index.ts` — barrel + eager mock register
- `src/modules/email/server/factory.ts` — registry + register/get + cache
- `src/modules/email/server/adapters/mock.ts` — mock con `.dev/email-outbox/`
- `src/modules/email/server/validator.ts` — placeholder
- `src/modules/email/constants/drivers.ts` — `MOCK_DRIVER` constant
- `src/modules/email/types/service.ts` — `EmailService` interface
- `src/modules/email/types/template.ts` — `EmailTemplate` discriminated union
- `src/modules/email/helpers/format-email-payload.ts` — opcional (planner decide)
- `src/modules/upload/index.ts` — barrel + eager mock register
- `src/modules/upload/server/factory.ts` — registry + register/get + cache
- `src/modules/upload/server/adapters/mock.ts` — mock con `.dev/uploads/`
- `src/modules/upload/server/validator.ts` — placeholder
- `src/modules/upload/constants/drivers.ts` — `MOCK_DRIVER` constant
- `src/modules/upload/types/service.ts` — `UploadService` + `PutInput`
- `src/modules/upload/helpers/key-generator.ts` — `generateUploadKey(name)` con nanoid + slug
- `src/app/api/dev/uploads/[...key]/route.ts` — route handler dev-only

### External docs (verificar al planear)

- `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md` — confirmar API de `proxy(request)`, runtime constraints, `unstable_after`/middleware vs proxy diferencias en Next 16.
- `node_modules/next/dist/docs/` § App Router route handlers — confirmar shape de `[...key]/route.ts` catch-all + `NextResponse` body types para Buffer.
- Node.js `node:async_hooks` docs — `AsyncLocalStorage` API exacta + edge cases (`enterWith`, `disable`, `exit`).
- `node_modules/nanoid/` — API exacta + ESM imports + collision-prob calc para tamaño 10/12.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets

- **`Logger("modulo/archivo")`** (Phase 1 D-3) — patrón establecido. Email/upload mocks usan `"email/mock"`, `"email/factory"`, `"upload/mock"`, `"upload/factory"`.
- **`Exception` masking en `safe.ts:24` `SENSITIVE_PREFIXES`** — ya incluye `EMAIL_DRIVER_` y `UPLOAD_DRIVER_` desde Phase 2 D-7 (foresight para Phase 5). Phase 5 agrega `_FAILED` semantica via el nuevo `shouldReport()` separado.
- **`safe()` wrapper** — catch path actual ya hace masking + logueo. Phase 5 inserta `Exception.dispatchReport()` ANTES de masking + agrega `correlationId` al context.
- **`unstable_rethrow`** en `safe.ts:83` — Phase 5 NO toca esta línea; sigue siendo first-step del catch.
- **`Exception.from()` y `.isException()`** en `exception.ts:55-81` — Phase 5 NO toca. El constructor sí cambia (read-time correlation inject).
- **`db.Users.findOneAndUpdate`** (Phase 2) — Phase 5 NO toca DB.
- **`authorization()` mock** (`session/server/queries.ts`) — Phase 5 NO la usa; los adapters son public-API neutros (no requieren auth).
- **`MOCK_DRIVER` precedent**: ningún módulo previo definió un constant nombrado; Phase 5 establece la convención.
- **`revalidatePath`** — Phase 5 NO la usa (los adapters no mutan UI cache).
- **kebab-case files**: `key-generator.ts`, `format-email-payload.ts`, `theme-script.tsx` (precedent Phase 4).
- **Module barrel `index.ts`** — re-exporta público. Email/upload siguen el shape (sin client imports porque son server-only).

### Established Patterns

- **Cross-infra imports allowed**: `email/` y `upload/` pueden importar entre sí, importar `services/`, importar `database/` y `session/` (no lo necesitan en v1). Pueden importarse desde `app/` (route handler dev).
- **JSDoc en español** para primitives — los nuevos helpers en `correlation.ts`, `key-generator.ts`, `factory.ts` llevan JSDoc cuando aportan intent.
- **Constants derived from env**: `EMAIL_DRIVER`, `UPLOAD_DRIVER` ya están en `environments.ts`. Phase 5 los consume + agrega `CORRELATION_HEADER` derivado a `constants/index.ts`.
- **Logger static-method precedent**: la clase ya tiene métodos public; agregar static `onLog` + `static handlers: LogHandler[]` no rompe el shape.
- **Exception static-method precedent**: ya tiene `static from` y `static isException`. Agregar `static onReport`, `static dispatchReport`, `static reportHandlers` sigue el pattern.
- **Schema<T> explicit typing** (Phase 2 D-15) — N/A para Phase 5 (no hay schemas; los validators de email/upload son placeholders).

### Integration Points

- **`src/services/safe.ts` línea 80-104** (catch path) — el cambio más sensible. Toda la app fluye por ahí. Insertar `Exception.dispatchReport(...)` con context que incluye `correlation.get()` ANTES de masking. Verificar que el orden no afecta el masking output (masking pisa code/details ANTES de devolver al cliente; report ya recibió el original).
- **`src/proxy.ts` línea 20-22** (current proxy fn) — REWRITE completo. `proxy(request)` ahora wrappea el response en `correlation.run(id, () => ...)`. **Verificar:** que `correlation.run` ejecuta el callback SYNCHRONOUSLY y el `NextResponse.next()` se construye dentro del scope. Sino el scope se cierra antes de que la respuesta sea consumida por el resto del pipeline Next.
- **`src/services/logger.ts` líneas 26-76** (los 4 métodos log/info/warn/error) — refactor a delegar en `emit()`. Audit que ninguna call site pase un argumento opcional raro (tipo `Error` o `null`) que rompa al dispatcher. Buscar `\.log\(`, `\.info\(`, `\.warn\(`, `\.error\(` en `src/`.
- **`src/services/exception.ts:45-54` (constructor)** — agregar read de `correlation.get()` antes de setear `details`. Verificar que `Exception.from()` (que también construye Exceptions) preserva el correlationId del JSON original cuando rehidrata (NO lo sobrescribe con el del momento).
- **`src/modules/intl/locales/en.json` + `es.json`** — agregar 4 keys nuevas sin romper estructura existente. JSON shape se valida vía `IntlMessages` type augmentation (Phase 3 D-48); cualquier typo se cazaría en compile-time del consumer.
- **`scripts/check-foundations.ts`** (Phase 1 + Phase 2 + Phase 3 + Phase 4 invariants) — agregar Phase 5 sin romper assertions anteriores.
- **`AGENTS.md`** — ya tiene secciones para "i18n" + "theming" (Phase 3 + 4). Sumar "adapters" + "observability" + "correlation-id" como sub-secciones nuevas. Estructura: heading + bullets de patterns + bullets de anti-patterns.
- **`.gitignore`** — verificar que `/.dev/` no exista ya (probable que no); agregar regla.
- **`package.json`** — `nanoid` como dep + el `bun.lock` se regenera.

### Risks

- **`AsyncLocalStorage` perf overhead**: `als.run(...)` envuelve cada request. Overhead reportado ~5-10μs por scope creation. Negligible vs latencia de cualquier server action (>1ms). NO es problema en producción.
- **`proxy.ts` corre en CADA request** (no matcher en v1 por D-33). Generar `nanoid(12)` + correr regex sanity-check en inbound header = ~50μs overhead. Aceptable. Si el dueño lo siente excesivo en prod, agregar matcher para skip static assets — pero Next 16 ya skip estáticos por su routing antes de proxy.
- **Hydration risk de correlationId**: el `Exception` viaja al cliente via `toJSON()` con `details.correlationId` incluido. El cliente puede mostrarlo en error UI ("Reference: abc123"). Si el `<ErrorBoundary>` del cliente serializa para reportar a Sentry-from-browser, el id queda como tag (consumer wires). No es bug, es feature.
- **Order-of-import-vs-register**: con runtime register, si un test importa `getEmailService()` antes de registrar el driver requerido por env, throws. Mock se autoregistra eagerly al cargar el barrel (D-17) → safe por default. Adapter consumer debe registrar antes del primer call — `instrumentation.ts` garantiza eso.
- **Mock filesystem en prod**: si por error `EMAIL_DRIVER` queda unset en prod, fallback a mock → mock intenta `mkdir + writeFile` a `.dev/email-outbox/` → falla por permissions en Vercel/Lambda (no hay writable filesystem). El logger loguea + el handler tira `EMAIL_SEND_FAILED` (424) al cliente. Comportamiento aceptable (degraded but obvious). Documentar en AGENTS.md.
- **`Logger.handlers` y `Exception.reportHandlers` arrays leakeables**: si un handler nunca se unsubscribe, persiste por la vida del proceso. En tests Phase 10, los `__resetHandlers()` helpers (D-Claude Discretion) los limpian entre tests. En producción, los handlers se registran una vez en `instrumentation.ts` y viven todo el proceso — comportamiento esperado.
- **`shouldReport` regex de `_FAILED` suffix**: matchea `EMAIL_SEND_FAILED`, `UPLOAD_FAILED`, futuro `STRIPE_PAYMENT_FAILED`. Si en el futuro alguien nombra un code `_FAILED_RECOVERY_ATTEMPTED` o similar exótico, también dispara onReport. Acceptable — el namespacing es intencional ("if it ends in _FAILED, it's worth knowing about").

</code_context>

<specifics>
## Specific Ideas

- **Owner picked `getEmailService()` function-call over Proxy/eager-singleton** — quiere explicitness (saber qué módulo importa qué) sobre ergonomy (puro `emailService.send(...)`). Refleja la preferencia general de la plantilla: explicit > magic.
- **Owner picked runtime `registerEmailDriver`** sobre static registry edit-one-file — quiere que el consumer registre desde `instrumentation.ts` para que el wiring sea visible en un solo lugar del proyecto, no escondido en un edit a la plantilla. Trade-off: pierde el "literal nothing to edit" del static registry; gana visibilidad y testability.
- **Owner separated masking from reporting** post-discussion — su caso de uso real era "INVALID_AMOUNT visible al user, NO alerta a Sentry; EMAIL_SEND_FAILED visible al user Y alerta a Sentry". Esto forzó el `REPORT_PREFIXES` separado + `shouldReport()` paralelo a `isSensitive()`. Cambio arquitectónico importante respecto al diseño inicial.
- **Owner picked discriminated union para EmailTemplate** sobre genérico + string IDs — coherente con su preferencia por type-safety end-to-end (mismo espíritu que Zod schema/type pareados nombre).
- **Owner picked Buffer + metadata para Upload** sobre `File` Web API directo — coherente con que server actions son Node-runtime, y los adapters reales (S3/Blob/UploadThing) aceptan Buffer.
- **Owner picked `.dev/email-outbox/` + `.dev/uploads/`** sobre `public/uploads/` — quiere repo limpio + dev-only sin static-asset side-effects.
- **Owner picked read-time injection de correlation-id en Logger + Exception constructor** — cero acoplamiento del caller, el id "aparece mágicamente" en los entries. Coherente con la preferencia de minimalismo en call sites.
- **Owner picked respetar inbound `x-request-id`** — pattern OpenTelemetry-aligned + permite tracing cross-system (load balancer → app → otro servicio).
- **Owner picked `undefined` cuando no hay ALS scope** sobre throw/synthetic-id — comportamiento honesto. Si no hay request, no hay id; scripts/tests no se rompen, pueden opt-in con `correlation.run()` cuando quieran.

</specifics>

<deferred>
## Deferred Ideas

- **Templates concretos (verify-email, reset-password)** — Phase 8 (auth) los agrega cuando los necesite. Phase 5 deja el discriminated union vacío (`_placeholder` solo).
- **Email subject derivation centralizada** — si Phase 8 ve duplicación entre adapters, mete un `getEmailSubject(template, data)` helper en la plantilla.
- **Templating engine helper** (`renderEmailTemplate`) — la plantilla NO impone; cada adapter resuelve. Si emerge patrón común post-Phase 8, agregar helper.
- **`Logger.__resetHandlers()` + `Exception.__resetHandlers()` test helpers** — Phase 10 los suma cuando integre Vitest.
- **Cleanup script `bun run clean:dev`** para `.dev/email-outbox/` + `.dev/uploads/` — Phase 11 (DevX) territory.
- **ESLint rule custom para enforce `getEmailService()` over direct adapter import** — diferido (mock se autoregistra; importarlo directo sería violación de convention pero no rompe nada).
- **`Sec-CH-Request-Id` client hint** — diferido (no es estándar todavía).
- **Rate-limit primitive** — Phase 8 (auth) territory.
- **Feature-flag adapter** — diferido a v2.
- **OpenTelemetry integration** — owner-side via handlers; la plantilla no la enchufa.
- **`Logger.onLog(prefix-pattern, handler)`** — premature; los handlers pueden filtrar internamente.
- **`Exception.onReport(opts: { throwSite: true })`** para dispatch desde el throw site adicional al safe-catch — premature; v1 solo safe-catch.
- **JSON-structured log default output** — Phase 11 (DevX/Observability) puede swapear el output console-friendly por JSON cuando NODE_ENV=production. Phase 5 deja la salida default colorida; el dueño puede swapearla desde su `Logger.onLog` handler si quiere antes.
- **Request tags más allá de correlationId** (userId, sessionId, traceId, spanId) — Phase 8 (auth) puede extender `CorrelationStore` con userId cuando authorization() devuelva session. Phase 5 deja la shape extensible.
- **Mock email "production-safe" loud warn** — diferido al consumer (decisión local).
- **Buffer→File helper para Form upload** — Phase 7/9 territory.
- **Cleanup automático de `.dev/` durante tests** — Phase 10.
- **`Logger.color` flag rename fix** (CONCERNS Low) — fold-in oportunista durante el refactor de `emit()` (D-Claude Discretion). Si planner prefiere mantener el bug, lo deja para v2.

</deferred>

---

*Phase: 5-Adapters & Observability Hooks*
*Context gathered: 2026-05-30*
