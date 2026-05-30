# Phase 5: Adapters & Observability Hooks - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-05-30
**Phase:** 5-adapters-observability-hooks
**Areas discussed:** Email/Upload API + factory, Logger + Exception hooks, Correlation-ID + AsyncLocalStorage, Mocks + new ExceptionCodes + i18n

---

## Email/Upload API + factory

### Q1: EmailService API shape respecto a templates

| Option | Description | Selected |
|--------|-------------|----------|
| Discriminated union tipado | `send({ to, template: "verify-email", data: { token, name } })` con literal union de templates y data shape per-template | ✓ |
| Genérico con subject explícito | `send({ to, subject, template, vars })` opaco; `template` string, `vars` `Record<string, unknown>` | |
| Split por método semántico | `sendVerificationEmail`, `sendPasswordResetEmail`, `sendRaw` | |
| Solo send crudo (sin templates v1) | `send({ to, subject, html, text? })` plano sin registry | |

**User's choice:** Discriminated union tipado (recomendado)
**Notes:** Coherente con la preferencia type-safety end-to-end del owner (Zod schema/type pareados, etc.).

### Q2: UploadService API shape (file type + key ownership)

| Option | Description | Selected |
|--------|-------------|----------|
| `put({ file: File, key? })` | Web API `File`; key opcional generada por adapter | |
| `put({ file: Buffer, mime, name, key? })` | Buffer Node-native + metadata explícita; key opcional | ✓ |
| `put(file: Blob, key: string)` | Blob + key requerida (caller controla scheme) | |
| Owner-decides en planning | Planner propone basado en research; owner revisa | |

**User's choice:** Free-text — combinó la forma Buffer + metadata (opción B) con la key policy de opción A (caller opcional, adapter genera `${uid}/${slug}` fallback). Métodos: put + getUrl + delete. Devuelve {url, key}.
**Notes:** Buffer es nativo de server actions Node-runtime; adapters reales (S3/Blob/UploadThing) lo aceptan directo.

### Q3: Factory dispatch + driver-not-found behavior

| Option | Description | Selected |
|--------|-------------|----------|
| Static registry edit-one-file | `Record<string, () => Service>` editado a mano por consumer; throws si env→driver no existe | |
| Static + silent fallback a mock | Mismo shape pero cae a mock con warn cuando driver missing | |
| Runtime `registerEmailDriver(name, factory)` | Plantilla expone registrar; consumer registra desde instrumentation.ts | ✓ |
| Sólo mock hardcoded en v1 | Factory devuelve siempre mock; consumer reemplaza el barrel al integrar | |

**User's choice:** Runtime `registerEmailDriver(name, factory)`
**Notes:** Wiring visible en un solo lugar del proyecto (instrumentation.ts), no escondido en un edit a la plantilla.

### Q4: Service consumption pattern desde call sites

| Option | Description | Selected |
|--------|-------------|----------|
| `getEmailService()` function call | Cada caller invoca; resuelve driver activo con module-scope cache | ✓ |
| `emailService` singleton via Proxy | Method invocation resuelve dinámicamente; late-bound al driver | |
| Lazy const `export const emailService = createEmailService()` | Eager singleton al cargar módulo; fragile a import order | |
| Owner-decides en planning | Planner pesa tradeoffs; owner revisa | |

**User's choice:** `getEmailService()` function call (recomendado)
**Notes:** Explicitness > ergonomy. Consistente con la preferencia de la plantilla.

---

## Logger + Exception hooks

### Q1 (re-asked con explicación previa): Logger.onLog scope

| Option | Description | Selected |
|--------|-------------|----------|
| Global static (`Logger.onLog(handler)`) | Una subscripción captura logs de TODA la app; cada `new Logger("tag")` emite al mismo handler | ✓ |
| Per-instance (`logger.onLog(handler)`) | Cada Logger expone su propio onLog | |
| Ambos | Global static + per-instance override | |

**User's choice:** Global static
**Notes:** El owner inicialmente pidió que le explique el propósito de los hooks antes de elegir. Tras la explicación de "para qué sirven" (pub/sub para Sentry/Axiom transport sin atar la plantilla a SDKs), aceptó global static.

### Q2: Exception.onReport fire timing (caso real: INVALID_AMOUNT NO debe alertar)

| Option | Description | Selected |
|--------|-------------|----------|
| Solo sensitive (reutiliza isSensitive) | Fire cuando `safe()` decide sensitive: status>=500 OR SENSITIVE_CODES OR SENSITIVE_PREFIXES | ✓ |
| Caller decide via opts en constructor | `new Exception(..., { report: true })` opt-in per throw | |
| Todas las exceptions capturadas por safe() | Handler filtra internamente | |
| Solo en throw site (constructor) | Cada `new Exception()` dispara; captura también throws fuera de safe() | |

**User's choice:** Solo sensitive (recomendado)
**Notes:** El owner trajo el caso real `INVALID_AMOUNT` — error UX-facing que el user corrige en form, NO debe alertar. Esto motivó la decisión + posteriormente el desacople masking-vs-reporting (ver Q5).

### Q3: Log entry payload shape

| Option | Description | Selected |
|--------|-------------|----------|
| Entry estructurado | `{ level, tag, timestamp, messages[], correlationId? }` sin ANSI colors | ✓ |
| Entry pre-formateado | `{ level, tag, timestamp, formatted: string }` console-line ready | |
| Crudo + helper de format | Entry estructurado + `formatEntry(entry, { color: false })` helper | |

**User's choice:** Entry estructurado
**Notes:** Sentry/Axiom/Datadog necesitan structure para queries. Console formatting queda interno de la clase.

### Q4: Exception report handler payload shape

| Option | Description | Selected |
|--------|-------------|----------|
| `(exception, context)` | context = `{ correlationId?, source, capturedAt }` | ✓ |
| Solo exception | El correlationId vive en `exception.details.correlationId` (auto-injected) | |
| `(exception, originalError)` | Incluye el error crudo pre-`Exception.from()` | |

**User's choice:** `(exception, context)` (recomendado)
**Notes:** Context separa metadata de runtime que la Exception NO conoce (timing, source).

### Q5: Múltiples subscribers + sync/async behavior

| Option | Description | Selected |
|--------|-------------|----------|
| Múltiples + fire-and-forget | N handlers, try/catch interno, no awaiteamos | ✓ |
| Solo un handler (override pisa anterior) | onLog/onReport reemplaza el handler previo | |
| Múltiples + await secuencial | Bloquea request path si handler lento | |

**User's choice:** Múltiples + fire-and-forget (recomendado)
**Notes:** El owner agregó "o radio button" como side-comment — confirmando que radio buttons (single-select AskUserQuestion) son la presentación preferida para opciones mutuamente excluyentes.

---

## Correlation-ID + AsyncLocalStorage

### Q1: ALS singleton location + generation point

| Option | Description | Selected |
|--------|-------------|----------|
| ALS en services/correlation.ts + se genera en proxy.ts | Servicio transversal; proxy.ts entry point per-request | ✓ |
| ALS embedded en proxy.ts | Singleton + exports desde proxy.ts | |
| ALS en services + lazy en server actions | Cada safe() genera si no hay scope | |
| Solo safe() lo maneja — nada de proxy.ts | Diferentes correlation-ids por safe() call en la misma request | |

**User's choice:** ALS en `src/services/correlation.ts` + se genera en `src/proxy.ts` (recomendado)
**Notes:** Materializa el TODO Phase 1 D-13 en proxy.ts.

### Q2: Inbound header policy + ID format

| Option | Description | Selected |
|--------|-------------|----------|
| Respeta x-request-id + nanoid(12) fallback | Trace cross-system + URL-safe + corto | ✓ |
| Siempre genera fresh — ignora inbound | Cero confianza en inputs | |
| Respeta x-request-id + uuid v4 | UUID 36 chars largos en logs | |
| Configurable via constants | Header name + generator behind constants | |

**User's choice:** Respeta x-request-id si viene, sino genera con nanoid(12) (recomendado)
**Notes:** Pattern OpenTelemetry-aligned. Header de salida `x-request-id: <id>` en response.

### Q3: Auto-attach mechanism a Logger + Exception

| Option | Description | Selected |
|--------|-------------|----------|
| Read-time injection | Logger lee `correlation.get()` cada emit; Exception constructor lo escribe a details | ✓ |
| safe() injection en catch | safe() merge el id en exception.details después | |
| Manual en cada call site | `logger.error("...", { correlationId: correlation.get() })` | |
| ALS read solo en Logger | Exception no escribe id en details; viaja via context del onReport | |

**User's choice:** Read-time injection (recomendado)
**Notes:** Cero acoplamiento de call sites — el id "aparece mágicamente" en entries + details.

### Q4: Behavior fuera de scope ALS (scripts/seed/build)

| Option | Description | Selected |
|--------|-------------|----------|
| Sin id — field omitido | `correlation.get()` devuelve undefined; field no aparece en entries | ✓ |
| Genera sintético on-demand | Prefijo `bg-` o `sc-` cacheado por process-lifetime | |
| Default estático `"no-request"` | Siempre presente, sin generación | |
| Throw si Logger/Exception se usan sin scope | Forces wrappear todo | |

**User's choice:** Sin id — field omitido (recomendado)
**Notes:** Comportamiento honesto. Scripts pueden opt-in con `correlation.run(...)` si quieren agrupar.

---

## Mocks + new ExceptionCodes + i18n

### Q1: Mock Email behavior

| Option | Description | Selected |
|--------|-------------|----------|
| Console + .dev/email-outbox/<ts>-<to>.json | Loguea estructurado + escribe payload para inspección | ✓ |
| Solo console | Mínimo, sin filesystem | |
| Solo console + warn loud si NODE_ENV=production | Defensa contra deploys mal configurados | |

**User's choice:** Console + escribe `.dev/email-outbox/<ts>-<to>.json` (recomendado)
**Notes:** Permite inspeccionar templates concretos en dev sin abrir clientes externos.

### Q2: Mock Upload behavior

| Option | Description | Selected |
|--------|-------------|----------|
| .dev/uploads/ + /api/dev/uploads/[...key] route handler | gitignored + dedicado route + production-safe | ✓ |
| public/uploads/ servido por Next nativo | Aprovecha static-serve pero ensucia el repo | |
| Memoria-solo Map + route handler | Cero filesystem, pierde on restart | |

**User's choice:** Escribe a `.dev/uploads/<key>` + sirve via route handler `/api/dev/uploads/[...key]` (recomendado)
**Notes:** Production-safe via NODE_ENV check.

### Q3: ExceptionCodes nuevos Phase 5 (multi-select)

| Option | Description | Selected |
|--------|-------------|----------|
| EMAIL_SEND_FAILED (500) + EMAIL_DRIVER_NOT_REGISTERED (500) | Ambos masked por prefix EMAIL_DRIVER_ | ✓ (parcial) |
| UPLOAD_FAILED (500) + UPLOAD_DRIVER_NOT_REGISTERED (500) + UPLOAD_TOO_LARGE (413) + INVALID_MIME_TYPE (415) | Mix de masked + user-facing | ✓ (parcial) |
| Solo EMAIL_SEND_FAILED y UPLOAD_FAILED — lo mínimo | Skip los _DRIVER_NOT_REGISTERED + skip too-large/invalid-mime | |
| Owner-decides en planning | Planner enumera de los mocks/factories | |

**User's choice:** Free-text — todos los 6 codes, pero corrigió los statuses: EMAIL_SEND_FAILED y UPLOAD_FAILED deben ser VISIBLES al cliente (no masked como `INTERNAL_SERVER_ERROR`). Solo los `*_DRIVER_*` deben ser sensibles. Status finales: EMAIL_SEND_FAILED 424, UPLOAD_FAILED 424, los demás según mi propuesta.
**Notes:** Insight clave del owner — distingue **business errors UX-facing** ("email failed, retry") de **config errors infra** ("driver not registered"). Forzó la decisión del Q4 siguiente.

### Q4: Decoupling masking vs reporting (raised por la nota de Q3)

| Option | Description | Selected |
|--------|-------------|----------|
| Desacoplar masking de reporting | Dos sets separados en safe.ts: SENSITIVE_PREFIXES (masking) + REPORT_PREFIXES (reporting, incluye _FAILED suffix) | ✓ |
| Opt-in via constructor flag | `new Exception(..., { report: true })` per throw | |
| NO disparar — user-visible nunca alerta | Email/upload failed quedan solo como UX feedback | |

**User's choice:** Sí — desacoplar masking de reporting (recomendado)
**Notes:** EMAIL_SEND_FAILED y UPLOAD_FAILED son visibles al cliente (status 424) Y disparan onReport (suffix _FAILED). Cambio arquitectónico importante en safe.ts respecto al diseño actual.

### Q5: i18n keys namespace

| Option | Description | Selected |
|--------|-------------|----------|
| Todo bajo errors.* | `errors.email_send_failed`, `errors.upload_failed`, etc. flat | ✓ |
| Namespace dedicado por adapter | `email.send_failed`, `upload.failed`, etc. | |
| Mixed (errors para técnicos + email/upload para UI strings) | Phase 9 introduce UI namespaces cuando los necesite | |

**User's choice:** Todo bajo `errors.*` (recomendado)
**Notes:** Coherente con precedent Phase 3 + 4.

---

## Claude's Discretion

Áreas donde owner explícitamente delegó al planner:

- **Naming de `MOCK_DRIVER` constant** vs string literal `"mock"` — planner decide.
- **Estructura interna exacta de cada adapter** (split helpers, sub-files) — planner decide pegado al patrón propuesto en D-03.
- **Order de commits** — planner ajusta el orden sugerido en D-Claude Discretion de CONTEXT.md.
- **Fold-in del fix `supportColors` inverted-flag de Logger** durante el refactor a `emit()` — recomendación: fold-in, pero planner decide.
- **Test helpers `Logger.__resetHandlers()` / `Exception.__resetHandlers()`** — diferido a Phase 10 explícito.
- **`generateUploadKey` slugify policy exacta** (chars válidos, max length) — planner decide pegado a nanoid+slug-name-with-extension propuesto.

---

## Deferred Ideas

Ideas que emergieron durante la discusión pero pertenecen a otras phases:

- Templates concretos (verify-email, reset-password) → Phase 8 (auth).
- Email subject derivation centralizada → Phase 8 si emerge duplicación.
- Templating engine helper (renderEmailTemplate) → Phase 8 si emerge patrón común.
- Cleanup script `bun run clean:dev` → Phase 11 (DevX).
- ESLint rule custom para enforce `getEmailService()` over direct adapter import → diferido (low-value).
- Rate-limit primitive → Phase 8 (auth) territory.
- Feature-flag adapter → v2.
- OpenTelemetry integration → consumer-side via handlers; plantilla no enchufa.
- Logger.onLog(prefix-pattern, handler) → premature (handlers filtran internamente).
- Exception.onReport(opts: { throwSite: true }) para dispatch fuera de safe() → premature.
- JSON-structured log output default → Phase 11.
- Request tags adicionales (userId, sessionId) → Phase 8 (CorrelationStore extensible).
- Buffer→File helper para Form upload → Phase 7/9.
- Logger color flag rename fix → fold-in oportunista durante refactor o v2.
- Cleanup automático de `.dev/` durante tests → Phase 10.

---

*Audit trail closed: 2026-05-30*
