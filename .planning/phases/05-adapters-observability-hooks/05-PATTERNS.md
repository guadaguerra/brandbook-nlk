# Phase 5: Adapters & Observability Hooks - Pattern Map

**Mapped:** 2026-05-30
**Files analyzed:** 17 new + 11 modified = 28 total
**Analogs found:** 17 / 17 new (100%) — all new files have a direct codebase analog. All 11 modified files are themselves the canonical patterns to extend.

---

## File Classification

### NEW FILES (17)

| New File | Role | Data Flow | Closest Analog | Match Quality |
|----------|------|-----------|----------------|---------------|
| `src/services/correlation.ts` | service (ALS primitive) | request-scoped storage | `src/services/safe.ts` | role-match (small service primitive with named exports + JSDoc en español) |
| `src/modules/email/index.ts` | barrel + eager side-effect register | module entry | `src/modules/intl/index.ts` + `src/modules/theme/index.ts` | exact (infra barrel) |
| `src/modules/email/server/factory.ts` | factory + runtime registry | request-response (lazy resolution) | `src/modules/database/index.ts` (registry pattern) | partial (registry shape; new mutation pattern) |
| `src/modules/email/server/adapters/mock.ts` | mock adapter | file-I/O | none (precedent set by Phase 5) | none — code excerpt from CONTEXT D-41 + RESEARCH §Code Examples |
| `src/modules/email/server/validator.ts` | validator placeholder | input-validation | `src/modules/intl/server/validator.ts` | exact (Zod + i18n key + `z.input`) |
| `src/modules/email/constants/drivers.ts` | constants | static | `src/modules/intl/constants/locales.ts` | exact (`as const` + literal union + DEFAULT) |
| `src/modules/email/types/service.ts` | type interface | type-only | `src/modules/intl/types/locale.ts` (shape only — re-export from constants) | partial (new interface, not re-export) |
| `src/modules/email/types/template.ts` | discriminated union type | type-only | none (TS-only — precedent set) | none |
| `src/modules/email/helpers/format-email-payload.ts` | helper (optional) | transform | `src/modules/intl/helpers/format-date.ts` | role-match (pure helper, JSDoc en español, named exports) |
| `src/modules/upload/index.ts` | barrel + eager side-effect register | module entry | `src/modules/email/index.ts` (sibling) + `src/modules/intl/index.ts` | exact (infra barrel, mirror of email) |
| `src/modules/upload/server/factory.ts` | factory + runtime registry | request-response | `src/modules/email/server/factory.ts` (sibling) | exact (mirror of email factory) |
| `src/modules/upload/server/adapters/mock.ts` | mock adapter | file-I/O | `src/modules/email/server/adapters/mock.ts` (sibling) | exact (mirror) |
| `src/modules/upload/server/validator.ts` | validator placeholder | input-validation | `src/modules/intl/server/validator.ts` | exact |
| `src/modules/upload/constants/drivers.ts` | constants | static | `src/modules/email/constants/drivers.ts` (sibling) + `src/modules/intl/constants/locales.ts` | exact |
| `src/modules/upload/types/service.ts` | type interface | type-only | `src/modules/email/types/service.ts` (sibling) | exact |
| `src/modules/upload/helpers/key-generator.ts` | helper (key gen) | transform | `src/modules/intl/helpers/accept-language.ts` | role-match (pure helper, JSDoc en español, named export, no React) |
| `src/app/api/dev/uploads/[...key]/route.ts` | route handler (catch-all) | request-response (file streaming) | none in repo — pattern from `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md` | none — first route handler in `src/app/api/**` |

### MODIFIED FILES (11)

| Modified File | Role | Current Shape (Preserve) | Where New Behavior Plugs In |
|---------------|------|--------------------------|------------------------------|
| `src/services/logger.ts` | service | `export class Logger` with constructor `(service, options)` + 4 methods (log/info/warn/error) + `timer()` + 8 ANSI color helpers | (1) New `static handlers: LogHandler[]` + `static onLog(h)` + `static dispatchLog(entry)`. (2) New `private emit(level, ...messages)` that builds `LogEntry` (reads `correlation.get()`), calls existing console formatting, dispatches handlers. (3) The 4 public methods (`log`/`info`/`warn`/`error`) delegate to `emit()`. (4) Opportunistic fix: invert `supportColors` ternary (current code yields plain text when `true`; ANSI when `false` — backwards). |
| `src/services/exception.ts` | service | `enum ExceptionCode` (lines 1-28), `ExceptionPrimitive` type (30-34), `isKnownExceptionCode` guard (42-43), `class Exception` with constructor (45-53), `static from`, `static isException`, `toJSON`, `toString` | (1) Append 6 new codes to `ExceptionCode` enum at line 27 (after `DB_URI_REQUIRED`): `EMAIL_SEND_FAILED`, `EMAIL_DRIVER_NOT_REGISTERED`, `UPLOAD_FAILED`, `UPLOAD_DRIVER_NOT_REGISTERED`, `UPLOAD_TOO_LARGE`, `INVALID_MIME_TYPE`. (2) Add `ExceptionReportContext` + `ExceptionReportHandler` types after `ExceptionPrimitive`. (3) Add `static reportHandlers`, `static onReport(h)`, `static dispatchReport(exc, ctx)` as new static members of class. (4) Modify constructor (lines 46-53) to read `correlation.get()` and write to `this.details.correlationId` when scope is active. **Critical:** `static from()` must NOT overwrite an existing `details.correlationId` (rehydration safety — Wave 0 assertion C). |
| `src/services/safe.ts` | service | `SENSITIVE_PREFIXES` (line 24) already includes `EMAIL_DRIVER_` and `UPLOAD_DRIVER_`; `SENSITIVE_CODES` empty set (26-28); `isSensitive()` (30-34); `safe<T>(fn)` wrapper (74-106) with catch path at lines 80-104 (unstable_rethrow → Exception.from → isSensitive masking) | (1) Add `REPORT_PREFIXES` constant + `shouldReport()` helper paralleling lines 24/30. (2) In the wrapper body (line 75), before the `try`, read `headers().get(CORRELATION_HEADER)` inside a try/catch (script-safe), build a `runner` that conditionally wraps in `correlation.run(id, work)`. (3) Wrap the existing try/catch inside `runner(async () => { ... })`. (4) Inside the catch (after `Exception.from(error)` at line 86, BEFORE `isSensitive` check at line 90), insert `if (shouldReport(exception)) Exception.dispatchReport(exception.toJSON(), { correlationId: correlation.get(), source: "safe-catch", capturedAt: new Date() })`. Mask order preserved (5). |
| `src/proxy.ts` | entry-point | `export function proxy(_request: NextRequest)` returning `NextResponse.next()` pass-through. Phase 1 D-13 marker comment in JSDoc | REWRITE body. Replace `_request` with `request: NextRequest`. Read `request.headers.get(CORRELATION_HEADER)`, regex-validate against `/^[\w-]{1,128}$/`, fall back to `nanoid(CORRELATION_ID_LENGTH)`. Clone headers (`new Headers(request.headers)`), set `CORRELATION_HEADER`, call `NextResponse.next({ request: { headers: requestHeaders } })`, set response header, return. **NO `correlation.run` wrapper here** (RESEARCH override of CONTEXT D-33 — ALS does not propagate across Next proxy boundary; bridge is via header read in `safe.ts`). **NO `runtime` export** (proxy.md:215-225 — Next 16 throws). Update JSDoc to reflect activation. |
| `src/constants/index.ts` | constants | 4 derived constants (`SESSION_STORAGE`, `SESSION_EXPIRES_IN`, `LOCALE_COOKIE`, `LOCALE_COOKIE_MAX_AGE`, `THEME_STORAGE`, `THEME_STORAGE_MAX_AGE`) | Append `export const CORRELATION_HEADER = "x-request-id"` + `export const CORRELATION_ID_LENGTH = 12` at end. Static literals (no env). |
| `src/modules/intl/locales/en.json` | i18n catalog | flat key tree under `errors.*` namespace (lines 33-37) with 3 keys: `internal`, `locale_invalid`, `theme_invalid` | Add 4 new keys inside `errors.*` namespace (lexicographic order suggested): `email_send_failed: "Email could not be sent"`, `invalid_mime_type: "File type not allowed"`, `upload_failed: "Upload failed"`, `upload_too_large: "File is too large"`. |
| `src/modules/intl/locales/es.json` | i18n catalog | mirror of en.json (lines 33-37) | Mirror: `email_send_failed: "El email no pudo ser enviado"`, `invalid_mime_type: "Tipo de archivo no permitido"`, `upload_failed: "La subida falló"`, `upload_too_large: "El archivo es demasiado grande"`. Catalog parity enforced by `scripts/check-foundations.ts` line 234. |
| `scripts/check-foundations.ts` | smoke harness | sequential `assert(condition, message)` calls; current file ends at line 357 with `logger.info("All foundations checks passed.")` + `process.exit(0)`; per-phase sections separated by `===== Phase N — ...` comment banner (line 268) | Append a new banner `=== Phase 5 — Adapters & Observability ===` before the final `logger.info(...)`. Insert 10 invariants (D-51) + 6 Wave 0 extra (RESEARCH A-F). Imports added at top in alphabetical group: `correlation` from `@/services/correlation`, `getEmailService, registerEmailDriver` from `@/modules/email`, `getUploadService, registerUploadDriver` from `@/modules/upload`. |
| `AGENTS.md` | docs | existing sub-sections for i18n + theming | Append 3 new sub-sections after "Theming": "adapters" (D-48), "observability" (D-49), "correlation-id" (D-50). Structure: heading + bullets of patterns + bullets of anti-patterns. |
| `.gitignore` | config | currently lacks `/.dev/` (verified absent) | Add `/.dev/` line under a `# dev mocks (email outbox + uploads)` comment block, placed near `/.docker/` line 45 (other dev-time scratch directories). |
| `package.json` | config | `nanoid: "^5"` ALREADY present (line 16 of dependencies). **D-45 is a no-op** per RESEARCH §Standard Stack. | No change needed unless owner wants to bump or pin a different version. Lockfile `bun.lock` regenerates only if version changes. |

---

## Pattern Assignments — NEW FILES

### `src/services/correlation.ts` (service, ALS singleton)

**Closest analog:** `src/services/safe.ts` — same role (small service primitive, named exports, JSDoc en español, single responsibility).

**Why this is the closest:** Both are leaf service primitives sitting under `src/services/`, exposing a tiny named-export surface without classes, that are consumed read-time by Logger/Exception/safe. No prior ALS file exists in the codebase — this is the first.

**Imports pattern** (extracted from `src/services/safe.ts:1-4`):
```ts
import { unstable_rethrow } from "next/navigation";
import { Exception, ExceptionCode, ExceptionPrimitive } from "./exception";
import { Logger } from "./logger";
import { serialize, Serialized } from "./serialize";
```
→ Phase 5 file: `import { AsyncLocalStorage } from "node:async_hooks";` (single Node built-in import; no `@/`-alias needed for sibling-free primitive).

**JSDoc convention** (from `src/services/safe.ts:42-50` + project rule: Spanish only when intent isn't derivable):
```ts
/**
 * Wrapper para ejecutar funciones de forma segura.
 * Captura errores y los convierte en Exception, serializa la respuesta.
 * Útil para Server Actions y Queries.
 */
```
→ Phase 5 file: write a short Spanish paragraph on `correlation.run`/`correlation.get` semantics and `undefined` outside scope.

**Named-export shape to follow** (CONTEXT D-32 verbatim):
```ts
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

---

### `src/modules/email/index.ts` and `src/modules/upload/index.ts` (barrel + eager mock register)

**Closest analog:** `src/modules/intl/index.ts` (lines 1-12) and `src/modules/theme/index.ts` (lines 1-16).

**Why this is the closest:** All four are infra-module barrels. The intl/theme barrels already establish: leading comment block describing public surface intent + `export { ... } from "..."` + `export type { ... } from "..."` + `export *` for grouped exports.

**Imports pattern (intl barrel, `src/modules/intl/index.ts:1-12`):**
```ts
// Public surface — populated incrementalmente por plans 03-02 (constants/types),
// 03-04..03-07 (helpers/queries), 03-06 (setLocale action), 03-12 (LocaleSwitcher).
// Mantiene el import path `@/modules/intl` válido desde día uno.
export { SUPPORTED_LOCALES, DEFAULT_LOCALE } from "./constants/locales";
export type { SupportedLocale } from "./types/locale";
export * from "./helpers";
export { getLocale, getUserLocale, getRequestLocale } from "./server/queries";
export { setLocale } from "./server/actions";
export type { SetLocaleBody } from "./server/validator";
export { LocaleSwitcher } from "./components/locale-switcher";
export * from "./hooks";
```

**Pattern to follow** (CONTEXT D-17 — eager side-effect register precedes re-exports):
```ts
// src/modules/email/index.ts
// Public surface — getEmailService + registerEmailDriver. El mock se autoregistra
// eagerly al cargar el barrel para que getEmailService() funcione sin wiring en dev.
import { registerEmailDriver } from "./server/factory";
import { mockEmailService } from "./server/adapters/mock";
import { MOCK_DRIVER } from "./constants/drivers";

registerEmailDriver(MOCK_DRIVER, () => mockEmailService);

export { getEmailService, registerEmailDriver } from "./server/factory";
export { MOCK_DRIVER } from "./constants/drivers";
export type { EmailService } from "./types/service";
export type { EmailTemplate } from "./types/template";
```

**Difference from intl/theme:** No `components/` or `hooks/` exports — these are server-only adapter modules (RESEARCH §Architectural Responsibility Map: "Infrastructure-adapter sub-flavor" — `src/modules/AGENTS.md` § "no `client/`").

---

### `src/modules/email/server/factory.ts` and `src/modules/upload/server/factory.ts` (factory + runtime registry)

**Closest analog:** `src/modules/database/index.ts` (the `db` registry export, lines 13-22) — same role (runtime registry exposing a typed surface). No exact analog for the cache-bust-on-register pattern; this is precedent-setting.

**Why this is the closest:** Database module also centralizes a static registry (`db.Users`). Factory uses the same "single source of truth for a service" idea but with mutation (register).

**Imports pattern** (synthesized from `src/modules/theme/server/queries.ts:1-7` + RESEARCH §Pattern 1):
```ts
import { EMAIL_DRIVER } from "@/constants/environments";
import { Exception } from "@/services/exception";
import { Logger } from "@/services/logger";
import type { EmailService } from "../types/service";
import { MOCK_DRIVER } from "../constants/drivers";
```

**Logger tag convention** (Phase 1 D-3, used throughout):
```ts
const logger = new Logger("email/factory");
// mirror for upload:
const logger = new Logger("upload/factory");
```

**Core pattern** (CONTEXT D-16, RESEARCH §Pattern 1):
```ts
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
    const name = EMAIL_DRIVER ?? MOCK_DRIVER;
    const factory = drivers.get(name);
    if (!factory) {
        throw new Exception("EMAIL_DRIVER_NOT_REGISTERED", 500, { driver: name });
    }
    cached = factory();
    return cached;
}
```

**Exception-throw pattern** (matches `src/modules/database/connect.ts` precedent of throwing `Exception` with i18n-key + masked prefix):
- `EMAIL_DRIVER_NOT_REGISTERED` has prefix `EMAIL_DRIVER_` → already in `SENSITIVE_PREFIXES` (Phase 2 D-7 foresight) → masked by safe.ts.

---

### `src/modules/email/server/adapters/mock.ts` (mock adapter — file I/O)

**Closest analog:** None in the codebase — Phase 5 is the first module to write to filesystem from a module. Use CONTEXT D-41 + RESEARCH §Code Examples as the spec; cross-reference logger tag convention from theme/intl actions.

**Imports pattern** (synthesized from CONTEXT D-41 + Phase 1 logger convention):
```ts
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { nanoid } from "nanoid";
import { Logger } from "@/services/logger";
import type { EmailService } from "../../types/service";
```

**Tag convention:** `new Logger("email/mock")`.

**Core pattern** (RESEARCH §Code Examples — refined with Pitfall 10 fix to append id to filename for collision safety):
```ts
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

---

### `src/modules/upload/server/adapters/mock.ts` (mock adapter — file I/O)

**Closest analog:** `src/modules/email/server/adapters/mock.ts` (sibling, Phase 5).

**Pattern** (CONTEXT D-42 + RESEARCH §Code Examples refinement using `dirname()`):
```ts
import { mkdir, writeFile, unlink } from "node:fs/promises";
import { dirname, join } from "node:path";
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
        await mkdir(dirname(path), { recursive: true });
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
            // best-effort: silent on ENOENT (rm -f semantics)
            if (!(err instanceof Error && "code" in err && (err as { code: string }).code === "ENOENT")) throw err;
        }
    },
};
```

---

### `src/modules/email/server/validator.ts` and `src/modules/upload/server/validator.ts` (placeholders)

**Closest analog:** `src/modules/intl/server/validator.ts` (verified, 7 lines).

**Exact pattern** (`src/modules/intl/server/validator.ts:1-7`):
```ts
import { z } from "zod";
import { SUPPORTED_LOCALES } from "../constants/locales";

export const SetLocaleBody = z.object({
    locale: z.enum(SUPPORTED_LOCALES, { message: "errors.locale_invalid" }),
});
export type SetLocaleBody = z.input<typeof SetLocaleBody>;
```

**For Phase 5 (placeholder per CONTEXT D-03):** since v1 has no email/upload actions, the validator file may either:
- (a) be an empty stub with just `export {};` plus a short JSDoc en español indicating "Placeholder — Phase 8 (email) / Phase 7|9 (upload) populates Zod schemas here.";
- (b) be skipped entirely if planner folds it (CONTEXT D-03 allows this).

The shape they MUST match when populated: schema name === type name, `z.input<typeof X>`, i18n-key messages.

---

### `src/modules/email/constants/drivers.ts` and `src/modules/upload/constants/drivers.ts`

**Closest analog:** `src/modules/intl/constants/locales.ts` (verified, 18 lines) and `src/modules/theme/constants/themes.ts` (verified, 18 lines).

**Exact pattern** (`src/modules/intl/constants/locales.ts:1-18`):
```ts
/**
 * Source of truth de los locales soportados v1.
 *
 * `as const` permite reuso como tuple readonly (matcher, switcher) Y como enum runtime
 * para el schema de Mongoose (`enum: SUPPORTED_LOCALES` en users/model.ts — CONTEXT D-12).
 * Agregar un locale requiere sumar acá + crear messages/{locale}.json + un commit nada más.
 */
export const SUPPORTED_LOCALES = ["en", "es"] as const;

/**
 * Literal union derivada de SUPPORTED_LOCALES. Hoy: `"en" | "es"`.
 */
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

/**
 * Locale usado cuando el cookie está vacío, el Accept-Language no matchea, y `user.locale` es null.
 */
export const DEFAULT_LOCALE: SupportedLocale = "en";
```

**For Phase 5 (CONTEXT D-Claude Discretion + D-17 — MOCK_DRIVER establishes the convention):**
```ts
/**
 * Nombre canónico del driver mock. Se autoregistra eagerly desde el barrel
 * `src/modules/email/index.ts` para que `getEmailService()` funcione sin wiring en dev.
 * Consumers que registren drivers reales pueden usar este string para sobreescribirlo
 * en tests, o ignorarlo si su `EMAIL_DRIVER` env apunta a otro nombre.
 */
export const MOCK_DRIVER = "mock" as const;
```

Upload mirrors exactly. No `SUPPORTED_DRIVERS` tuple yet — the registry is dynamic via `register*Driver()`.

---

### `src/modules/email/types/service.ts` (interface)

**Closest analog:** None for interface shape; closest file-shape is `src/modules/intl/types/locale.ts` (1 line re-export). The interface itself is unique.

**Pattern to follow** (CONTEXT D-06, type-only file):
```ts
import type { EmailTemplate } from "./template";

export interface EmailService {
    send<T extends EmailTemplate["template"]>(
        input: Extract<EmailTemplate, { template: T }> & { to: string | string[] },
    ): Promise<{ id: string }>;
}
```

**Convention compliance:** PascalCase type, named export, no default export, no JSX. Co-located with discriminated union (`./template`).

---

### `src/modules/email/types/template.ts` (discriminated union)

**Closest analog:** None — TS-only discriminated union sets new precedent.

**Pattern to follow** (CONTEXT D-07 verbatim):
```ts
/**
 * Discriminated union de templates de email.
 *
 * v1 ship solo `_placeholder` para mantener el tipo válido (TS unions necesitan ≥1 variant).
 * Phase 8 (auth) extiende con `verify-email` y `reset-password`. Cada variant fija la
 * shape de `data`, garantizando type-safety end-to-end desde el call site hasta el adapter.
 */
export type EmailTemplate =
    | { template: "_placeholder"; data: Record<string, never> };
// Phase 8 (planned):
//   | { template: "verify-email"; data: { token: string; name: string } }
//   | { template: "reset-password"; data: { token: string; name: string; expiresAt: Date } }
```

---

### `src/modules/upload/types/service.ts` (interface + input shape)

**Closest analog:** `src/modules/email/types/service.ts` (sibling).

**Pattern to follow** (CONTEXT D-11):
```ts
/**
 * Input para UploadService.put.
 *
 * `file` es Buffer (Node-native): server actions corren en Node runtime y los adapters
 * reales (S3 SDK, Vercel Blob, UploadThing) aceptan Buffer directamente. `name` preserva
 * la extension del file original. `key` es opcional — el adapter lo autogenera con
 * `generateUploadKey(name)` cuando se omite.
 */
export type PutInput = {
    file: Buffer;
    mime: string;
    name: string;
    key?: string;
};

export interface UploadService {
    put(input: PutInput): Promise<{ url: string; key: string }>;
    getUrl(key: string): Promise<string>;
    delete(key: string): Promise<void>;
}
```

---

### `src/modules/upload/helpers/key-generator.ts` (helper)

**Closest analog:** `src/modules/intl/helpers/accept-language.ts` (verified — pure helper, JSDoc en español with `@example` block, named export, no React).

**Imports pattern** (mirrors `src/modules/intl/helpers/accept-language.ts:1`):
```ts
// accept-language.ts:
import type { SupportedLocale } from "../types/locale";
```
→ Phase 5 file:
```ts
import { nanoid } from "nanoid";
```

**JSDoc + signature shape** (from `accept-language.ts:3-13` — Spanish JSDoc + example block):
```ts
/**
 * Parsea el header Accept-Language y devuelve el primer locale soportado.
 * @example
 *   matchAcceptLanguage("es-AR,es;q=0.9", ["en", "es"]) // "es"
 */
export function matchAcceptLanguage(header: string | null | undefined, ...) {}
```

**Pattern for Phase 5** (CONTEXT D-13 + RESEARCH §Code Examples):
```ts
/**
 * Genera una key estable y URL-safe a partir del nombre original del file.
 * Formato: `<nanoid(10)>/<slug>`. El slug preserva la extension cuando hay una.
 *
 * @example
 *   generateUploadKey("My Photo.PNG")  // "A1bC2dE3fG/my-photo.png"
 *   generateUploadKey("../etc/passwd") // "X9y8Z7w6v5/etc-passwd"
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

---

### `src/modules/email/helpers/format-email-payload.ts` (optional helper)

**Closest analog:** `src/modules/intl/helpers/format-date.ts` (verified, 75 lines — pure helper, multiple named exports).

**Pattern** (mirror of `format-date.ts:1` import + `format-date.ts:31-35` shape):
```ts
import type { SupportedLocale } from "../types/locale";

export function formatDate(value: Date | string, locale: SupportedLocale, options?: Intl.DateTimeFormatOptions): string {
    const date = toValidDate(value);
    if (!date) return "";
    return new Intl.DateTimeFormat(locale, { dateStyle: "medium", ...options }).format(date);
}
```

**For Phase 5 (CONTEXT D-09 marks as optional — planner can fold):** if shipped, it would be a placeholder receiving an `EmailTemplate` discriminated-union variant and returning a normalized payload that adapter implementers can use. No call sites in v1; safe to defer.

---

### `src/app/api/dev/uploads/[...key]/route.ts` (route handler)

**Closest analog:** None in the codebase (`src/app/` has only `layout.tsx`, `page.tsx`, `globals.scss`, `favicon.ico`). First route handler in `src/app/api/**`.

**Reference pattern from Next 16 docs** (verified `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md:80-103`):
```ts
// catch-all: app/blog/[...slug]/route.ts → params: Promise<{ slug: ['1', '2'] }>
export async function GET(
    request: Request,
    { params }: { params: Promise<{ slug: string }> }
) {
    const { slug } = await params;
}
```

**Pattern for Phase 5** (CONTEXT D-43 + RESEARCH refinement for path-traversal sanitization):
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
    // Path-traversal sanitization (RESEARCH §Pitfall 6 — additive hardening for dev route)
    if (key.some((seg) => seg === ".." || seg.includes("\0"))) {
        return new NextResponse(null, { status: 400 });
    }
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

**Boundary note:** `src/app/api/dev/uploads/[...key]/route.ts` falls under the `app` element in `eslint.config.mjs:33` and can import from `@/constants/environments` (allowed: `app → constants`). No config change.

---

## Pattern Assignments — MODIFIED FILES

### `src/services/logger.ts` (service refactor — emit + onLog static)

**Current shape to preserve** (from read at `src/services/logger.ts:1-111`):

```ts
type Message = Message[] | string | number | object | boolean | undefined | null | Error | unknown;

type LoggerOptions = {
    supportColors?: boolean;
};

export class Logger {
    private supportColors: boolean;

    constructor(
        private service: string,
        options: LoggerOptions = {},
    ) {
        this.supportColors = options.supportColors ?? false;
    }

    public blue = (message: string | number) => (this.supportColors ? `${message}` : `\x1b[34m${message}\x1b[0m`);
    // ... 7 more color helpers (red, green, yellow, cyan, magenta, gray, white) — line 17-24

    public log(...message: Message[]) {
        const type = this.green("LOG").padEnd(this.supportColors ? 0 : 13);
        const date = new Date().toLocaleString().padEnd(this.supportColors ? 0 : 10);
        const service = this.green(`[${this.service}]`).padEnd(this.supportColors ? 0 : 10);
        message = message.map((message) => {
            if (typeof message === "string") return this.green(message);
            return message;
        });
        console.log(`${type} - ${date} - ${service}`, ...message);
    }
    // ... 3 more methods (error/warn/info) line 39-76 — duplicated boilerplate

    public timer(label: string) { /* lines 78-89 */ }
    private diffTimeSmart(...) { /* lines 91-110 */ }
}
```

**Public API to preserve:**
- Constructor `(service: string, options?: LoggerOptions)` — every call site uses positional `service`; options optional and default-empty.
- 4 public methods: `log`, `info`, `warn`, `error` — same `(...messages: Message[])` signature.
- `timer(label)` — unchanged.
- Color helpers `blue`/`red`/etc. — kept (some tags use them via `logger.green(...)` inline).

**Where new behavior plugs in:**

1. **At top of file (after `type Message`):** add imports + new types.
   ```ts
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
   ```

2. **Inside `class Logger` body (top, before constructor):** add static state + `onLog`.
   ```ts
   private static handlers: LogHandler[] = [];

   static onLog(handler: LogHandler): () => void {
       Logger.handlers.push(handler);
       return () => {
           Logger.handlers = Logger.handlers.filter((h) => h !== handler);
       };
   }
   ```

3. **In constructor (line 14):** invert the `supportColors` flag — fold-in fix per CONTEXT Claude's Discretion + RESEARCH §Pitfall 2.
   - Current (line 17): `(this.supportColors ? \`${message}\` : \`\x1b[34m${message}\x1b[0m\`)` returns plain text when `true`.
   - Fix: invert the ternary so `true` means "colors supported → emit ANSI" and `false` means "plain text fallback" (semantically matching the name).
   - Alternative: rename constructor option to `noColors` (semantic clarity). Owner discretion — RESEARCH recommends invert-in-place.

4. **Add `private emit(level: LogLevel, ...messages: unknown[]): void` method** between the color helpers and the existing public methods:
   ```ts
   private emit(level: LogLevel, ...messages: unknown[]): void {
       const entry: LogEntry = {
           level,
           tag: this.service,
           timestamp: new Date(),
           messages,
           correlationId: correlation.get(),
       };

       // 1. Console output — extract the existing formatting (color + padEnd + console.*)
       //    into a writeConsole(level, ...messages) helper or inline per-level branch.
       //    Preserves dev UX (devs still see colored console output first).

       // 2. Dispatch handlers (fire-and-forget, isolated try/catch per handler)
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
   ```

5. **Refactor each of `log`/`info`/`warn`/`error` (lines 26-76)** to a single-line delegate:
   ```ts
   public log(...messages: unknown[])  { this.emit("log",  ...messages); }
   public info(...messages: unknown[]) { this.emit("info", ...messages); }
   public warn(...messages: unknown[]) { this.emit("warn", ...messages); }
   public error(...messages: unknown[]){ this.emit("error",...messages); }
   ```

6. **Preserve:** `timer(label)` (line 78) and `diffTimeSmart()` (line 91) — no change needed.

**Audit note:** No call site in `src/` currently constructs `Logger` with `{ supportColors: true }` (grep confirmed in RESEARCH §Pitfall 2). The flag inversion has no consumer side-effects.

---

### `src/services/exception.ts` (service — add onReport + correlation inject)

**Current shape to preserve** (from read at `src/services/exception.ts:1-95`):

```ts
export enum ExceptionCode {
    INTERNAL_SERVER_ERROR = "INTERNAL_SERVER_ERROR",
    // ... 17 codes total (lines 2-27)
    DB_URI_REQUIRED = "DB_URI_REQUIRED",
}

export type ExceptionPrimitive = {
    code: ExceptionCode | keyof typeof ExceptionCode;
    status: number;
    details?: Record<string, unknown>;
};

const isKnownExceptionCode = (code: unknown): code is ExceptionCode =>
    typeof code === "string" && (Object.values(ExceptionCode) as string[]).includes(code);

export class Exception extends Error {
    constructor(
        public code: ExceptionCode | keyof typeof ExceptionCode = "INTERNAL_SERVER_ERROR",
        public status: number = 500,
        public details?: Record<string, unknown>,
    ) {
        super(code);
        this.name = code;
    }

    static from = (error: unknown) => { /* lines 55-73 — preserve as-is */ };
    static isException = (error: unknown): error is Exception => { /* lines 75-81 — preserve */ };
    toJSON(): ExceptionPrimitive { return { code: this.code, status: this.status, details: this.details }; }
    toString(): string { return JSON.stringify(this.toJSON()); }
}
```

**Public API to preserve:**
- Enum membership at runtime (verified by `scripts/check-foundations.ts:48`).
- Constructor signature `(code, status, details)` with defaults.
- `static from` and `static isException` — exact signatures.
- `toJSON()` returns `ExceptionPrimitive`.

**Where new behavior plugs in:**

1. **In the enum (after `DB_URI_REQUIRED` line 27):** append 6 codes.
   ```ts
   // Phase 5 (D-30) — adapter + observability codes.
   EMAIL_SEND_FAILED = "EMAIL_SEND_FAILED",
   EMAIL_DRIVER_NOT_REGISTERED = "EMAIL_DRIVER_NOT_REGISTERED",
   UPLOAD_FAILED = "UPLOAD_FAILED",
   UPLOAD_DRIVER_NOT_REGISTERED = "UPLOAD_DRIVER_NOT_REGISTERED",
   UPLOAD_TOO_LARGE = "UPLOAD_TOO_LARGE",
   INVALID_MIME_TYPE = "INVALID_MIME_TYPE",
   ```

2. **After `ExceptionPrimitive` type (line 34):** add report types + import.
   ```ts
   import { correlation } from "./correlation";

   export interface ExceptionReportContext {
       correlationId?: string;
       source: "safe-catch"; // v1 only safe(); v2 may add "manual-throw"
       capturedAt: Date;
   }

   export type ExceptionReportHandler = (
       exception: ExceptionPrimitive,
       context: ExceptionReportContext,
   ) => void | Promise<void>;
   ```

3. **Inside `class Exception` body (after constructor, before `static from`):** add static hooks.
   ```ts
   private static reportHandlers: ExceptionReportHandler[] = [];

   static onReport(handler: ExceptionReportHandler): () => void {
       Exception.reportHandlers.push(handler);
       return () => {
           Exception.reportHandlers = Exception.reportHandlers.filter((h) => h !== handler);
       };
   }

   static dispatchReport(exception: ExceptionPrimitive, context: ExceptionReportContext): void {
       for (const handler of Exception.reportHandlers) {
           try {
               const result = handler(exception, context);
               if (result instanceof Promise) {
                   result.catch((err) => console.warn("[Exception.onReport handler rejected]", err));
               }
           } catch (err) {
               console.warn("[Exception.onReport handler threw]", err);
           }
       }
   }
   ```

4. **Modify constructor (lines 46-53)** to read correlation and write to details:
   ```ts
   constructor(
       public code: ExceptionCode | keyof typeof ExceptionCode = "INTERNAL_SERVER_ERROR",
       public status: number = 500,
       details?: Record<string, unknown>,
   ) {
       super(code);
       this.name = code;
       const correlationId = correlation.get();
       this.details = correlationId
           ? { ...details, correlationId }
           : details;
   }
   ```
   Note: `details` is no longer a `public` constructor parameter — it's assigned in the body. To preserve the public field, declare `public details?: Record<string, unknown>` on the class itself OR keep the parameter `public` and reassign in body (TS allows both, but the reassign-in-body form is cleaner with the conditional).

5. **`static from` (lines 55-73) — rehydration safety:** when reconstructing from a primitive that already has `details.correlationId`, the constructor will run AGAIN and write `correlation.get()` on top. To preserve original (RESEARCH Wave 0 assertion C), either:
   - (a) Only inject `correlationId` in constructor when `details.correlationId` is absent. Recommended.
   - (b) Refactor `from` to bypass the constructor's correlation injection (e.g., set `details` post-construction). More invasive.
   Choose (a):
   ```ts
   // inside constructor
   const correlationId = correlation.get();
   const hasExistingId = details && typeof details.correlationId === "string";
   this.details = correlationId && !hasExistingId
       ? { ...details, correlationId }
       : details;
   ```

---

### `src/services/safe.ts` (catch path — decouple masking from reporting + ALS bridge)

**Current shape to preserve** (from read at `src/services/safe.ts:1-106`):

```ts
const SENSITIVE_PREFIXES = ["DB_", "INFRA_", "STRIPE_", "S3_", "EMAIL_DRIVER_", "UPLOAD_DRIVER_"] as const;

const SENSITIVE_CODES = new Set<ExceptionCode>([
    // Edge cases que escapan a status/prefix. Vacío en v1; sumar a futuro si aparecen.
]);

function isSensitive(exception: Exception): boolean {
    if (exception.status >= 500) return true;
    if (SENSITIVE_CODES.has(exception.code as ExceptionCode)) return true;
    return SENSITIVE_PREFIXES.some((prefix) => String(exception.code).startsWith(prefix));
}

export function safe<T extends SafeFn<T>>(fn: T) {
    return async (...args: Parameters<T>): Promise<SafeResult<AwaitedResult<ReturnType<T>>>> => {
        try {
            const result = await fn(...args);
            return [null, serialize(result as object) as Serialized<AwaitedResult<ReturnType<T>>>];
        } catch (error) {
            // 1. Propaga signals de Next (redirect/notFound/forbidden/unauthorized/bailout).
            //    DEBE ir antes que cualquier otra lógica.
            unstable_rethrow(error);

            // 2. Normaliza a Exception.
            const exception = Exception.from(error);

            // 3. Masking: si el error es sensible, el cliente recibe genérico
            //    `INTERNAL_SERVER_ERROR/500` y el Logger guarda el original.
            if (isSensitive(exception)) {
                logger.error("masked internal error", {
                    code: exception.code,
                    status: exception.status,
                    details: exception.details,
                });
                return [
                    new Exception("INTERNAL_SERVER_ERROR", 500, { message: "errors.internal" }).toJSON(),
                    null as unknown as Serialized<AwaitedResult<ReturnType<T>>>,
                ];
            }

            // 4. Errores de cliente (4xx no-sensible) pasan transparentes.
            return [exception.toJSON(), null as unknown as Serialized<AwaitedResult<ReturnType<T>>>];
        }
    };
}
```

**Where new behavior plugs in:**

1. **Add imports at top (after line 4):**
   ```ts
   import { headers } from "next/headers";
   import { CORRELATION_HEADER } from "@/constants";
   import { correlation } from "./correlation";
   ```

2. **After `SENSITIVE_PREFIXES` (line 24) — add reporting set:**
   ```ts
   /**
    * Política de reporting (CONTEXT D-28).
    * shouldReport() es independiente de isSensitive(): todo lo sensible se reporta
    * + todo lo que termina en `_FAILED` (business-failure visible al user que el dueño
    * igual quiere alertar a Sentry/Axiom). Dispatch va ANTES de masking — el handler
    * recibe el code real, no `INTERNAL_SERVER_ERROR`.
    */
   function shouldReport(exception: Exception): boolean {
       if (isSensitive(exception)) return true;
       return String(exception.code).endsWith("_FAILED");
   }
   ```

3. **Modify the wrapper body (line 75) — wrap try/catch in ALS scope bridge per RESEARCH override of D-33:**
   ```ts
   export function safe<T extends SafeFn<T>>(fn: T) {
       return async (...args: Parameters<T>): Promise<SafeResult<AwaitedResult<ReturnType<T>>>> => {
           // ALS bridge: read x-request-id from proxy-injected request header.
           // Outside Next request scope (scripts, build), headers() throws → fall through to "no scope".
           let correlationId: string | undefined;
           try {
               const h = await headers();
               correlationId = h.get(CORRELATION_HEADER) ?? undefined;
           } catch {
               correlationId = undefined;
           }

           const work = async (): Promise<SafeResult<AwaitedResult<ReturnType<T>>>> => {
               try {
                   const result = await fn(...args);
                   return [null, serialize(result as object) as Serialized<AwaitedResult<ReturnType<T>>>];
               } catch (error) {
                   unstable_rethrow(error);
                   const exception = Exception.from(error);

                   // Phase 5 (D-29) — report ANTES de masking. Handler recibe el code real.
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
                           null as unknown as Serialized<AwaitedResult<ReturnType<T>>>,
                       ];
                   }
                   return [exception.toJSON(), null as unknown as Serialized<AwaitedResult<ReturnType<T>>>];
               }
           };

           return correlationId ? correlation.run(correlationId, work) : work();
       };
   }
   ```

4. **Preserve:** the existing JSDoc block (lines 42-73) — extend it with a short paragraph on `shouldReport`/ALS bridge.

---

### `src/proxy.ts` (entry-point — full body rewrite per RESEARCH override of D-33)

**Current shape** (from read at `src/proxy.ts:1-23`):

```ts
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

/**
 * Proxy de Next.js 16 (rename del archivo deprecado de Next ≤15).
 *
 * Hoy es un pass-through. Las fases siguientes le agregan lógica:
 *   - Phase 3 (i18n): negociación de locale via cookie + `Accept-Language`.
 *   - Phase 5 (observability): wrapper de correlation-id con `AsyncLocalStorage`.
 *
 * Runtime: Node.js por default. NO exportar `runtime` — Next 16 lanza error si lo declarás.
 * Sin `matcher` por ahora — corre para TODAS las requests.
 * Restricciones de imports: NUNCA importar librerías nativas pesadas.
 */
export function proxy(_request: NextRequest) {
    return NextResponse.next();
}
```

**Where new behavior plugs in (full body rewrite — keeps the named export `proxy` and the no-runtime rule):**

```ts
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { CORRELATION_HEADER, CORRELATION_ID_LENGTH } from "@/constants";

/**
 * Proxy de Next.js 16 — activo desde Phase 5 (observability).
 *
 * Genera/respeta un correlation-id por request y lo escribe en:
 *   1. los request headers via NextResponse.next({ request: { headers } }) — Next 16
 *      los encodea como `x-middleware-override-headers` internally; downstream
 *      (server actions, route handlers, RSC) los lee con `await headers()`.
 *   2. el response header `x-request-id` — habilita tracing cross-system (LB, CDN).
 *
 * NO usa `correlation.run` acá. El ALS scope NO se propaga desde proxy.ts a server
 * actions / route handlers / RSC en Next 16 (issue vercel/next.js#67305 + proxy.md
 * línea 19: "Proxy is meant to be invoked separately of your render code"). El scope
 * se re-establece en `src/services/safe.ts` leyendo el header inyectado.
 *
 * Runtime: Node.js por default. NO exportar `runtime` — Next 16 lanza error
 * (ref: node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md:215-225).
 *
 * Restricciones de imports: NUNCA librerías nativas pesadas (argon2, bcrypt, sharp) — corre por request.
 */
const INBOUND_REGEX = /^[\w-]{1,128}$/;

export function proxy(request: NextRequest) {
    const inbound = request.headers.get(CORRELATION_HEADER);
    const id = inbound && INBOUND_REGEX.test(inbound) ? inbound : nanoid(CORRELATION_ID_LENGTH);

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set(CORRELATION_HEADER, id);

    const response = NextResponse.next({ request: { headers: requestHeaders } });
    response.headers.set(CORRELATION_HEADER, id);
    return response;
}
```

**Verified upstream pattern** (`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md:387-395`):
```ts
// Clone the request headers and set a new header `x-hello-from-proxy1`
const requestHeaders = new Headers(request.headers)
requestHeaders.set('x-hello-from-proxy1', 'hello')

// You can also set request headers in NextResponse.next
const response = NextResponse.next({
    request: {
        // New request headers
        headers: requestHeaders,
    },
})
```

---

### `src/constants/index.ts` (append constants)

**Current shape** (from read at `src/constants/index.ts:1-11`):
```ts
import { APP_NAME } from "./environments";

export const SESSION_STORAGE = `${APP_NAME}:auth:token`;
export const SESSION_EXPIRES_IN = 1000 * 60 * 60 * 24 * 7;

export const LOCALE_COOKIE = `${APP_NAME}:locale`;
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export const THEME_STORAGE = `${APP_NAME}:theme`;
export const THEME_STORAGE_MAX_AGE = 60 * 60 * 24 * 365;
```

**Append** (after THEME_STORAGE_MAX_AGE):
```ts
// Phase 5 (D-34) — correlation-id header + id length. Static literals, no env.
export const CORRELATION_HEADER = "x-request-id";
export const CORRELATION_ID_LENGTH = 12;
```

---

### `src/modules/intl/locales/en.json` and `es.json` (i18n catalog extension)

**Current shape** (verified, `en.json:33-37`):
```json
"errors": {
    "internal": "Something went wrong, please try again",
    "locale_invalid": "Invalid locale",
    "theme_invalid": "Invalid theme"
},
```

**Add 4 keys** (CONTEXT D-47, lexicographic order recommended for diff readability):
```json
"errors": {
    "email_send_failed": "Email could not be sent",
    "internal": "Something went wrong, please try again",
    "invalid_mime_type": "File type not allowed",
    "locale_invalid": "Invalid locale",
    "theme_invalid": "Invalid theme",
    "upload_failed": "Upload failed",
    "upload_too_large": "File is too large"
},
```

Mirror for `es.json`:
```json
"errors": {
    "email_send_failed": "El email no pudo ser enviado",
    "internal": "Algo salió mal, intentá de nuevo",
    "invalid_mime_type": "Tipo de archivo no permitido",
    "locale_invalid": "Idioma inválido",
    "theme_invalid": "Tema inválido",
    "upload_failed": "La subida falló",
    "upload_too_large": "El archivo es demasiado grande"
},
```

**Catalog parity guard:** `scripts/check-foundations.ts:234` already asserts `JSON.stringify(enKeys) === JSON.stringify(esKeys)` — any miss in one catalog tripwires CI.

---

### `scripts/check-foundations.ts` (smoke harness — extend with Phase 5 invariants)

**Current shape** (from read, file has 358 lines):
- Header JSDoc (lines 1-18) + `assert()` helper (39-45).
- Each phase has a banner comment `// ============= Phase N — Topic =============` followed by sequential `assert(condition, message)` calls.
- Phase 4 section ends at line 355; final `logger.info("All foundations checks passed.")` + `process.exit(0)` (lines 357-358).
- Imports grouped at top (lines 19-35), alphabetical-ish: node built-ins → zod → `@/constants` → `@/modules/database` → `@/modules/intl/...` → `@/modules/theme` → `@/services/...`.

**Pattern to follow when extending:**

1. **Add imports (after line 35), alphabetical group placement:**
   ```ts
   import { CORRELATION_HEADER, CORRELATION_ID_LENGTH } from "@/constants";
   import { getEmailService, registerEmailDriver, MOCK_DRIVER as EMAIL_MOCK } from "@/modules/email";
   import { getUploadService, registerUploadDriver } from "@/modules/upload";
   import { correlation } from "@/services/correlation";
   ```

2. **Insert banner before line 357 (`logger.info("All foundations checks passed.")`):**
   ```ts
   // =============================================================================
   // Phase 5 — Adapters & Observability Hooks
   // =============================================================================
   ```

3. **Add 10 D-51 invariants + 6 Wave-0 extras (A-F from RESEARCH §Phase Requirements → Test Map):**
   - Pattern: each `assert(condition, message)` is one line or a short block setting up state then asserting.
   - Example (D-51 #1 — mock default):
     ```ts
     const emailSvc = getEmailService();
     assert(typeof emailSvc.send === "function", "Phase 5 (D-51 #1) — getEmailService() returns mock by default sans throw");
     ```
   - Example (D-51 #7 — correlation in Logger entry):
     ```ts
     let captured: LogEntry | null = null;
     const unsubscribe = Logger.onLog((e) => { captured = e; });
     correlation.run("X-abc", () => new Logger("test").info("hi"));
     unsubscribe();
     assert(captured?.correlationId === "X-abc", "Phase 5 (D-51 #7) — Logger entry includes correlationId from correlation.run scope");
     ```
   - Example (Wave-0 extra A — Exception constructor reads correlation):
     ```ts
     const exWithId = correlation.run("abc", () => new Exception("USER_NOT_FOUND", 404));
     assert((exWithId.details as { correlationId?: string })?.correlationId === "abc", "Phase 5 (Wave-0 A) — Exception constructor reads correlation.get() and writes to details");
     ```

4. **Preserve:** all existing assertions (Phases 1-4) unchanged; insertion is purely additive between the Phase 4 final assert (line 355) and the success log (357).

---

### `AGENTS.md` (docs — 3 new sub-sections)

**Current shape:** has existing "i18n (next-intl 4, cookie-based)" and "Theming (CSS vars + Tailwind 4)" sub-sections under the "Patrones obligatorios" heading, each with patterns + anti-patterns bullet lists.

**Append after "Theming"** 3 sub-sections matching CONTEXT D-48/D-49/D-50:

```markdown
### Adapters (`src/modules/email/` + `src/modules/upload/`)

Patterns:
- Consumption: `import { getEmailService, getUploadService } from "@/modules/<adapter>";` desde server actions.
- Wire-up: registrar adapter real desde `instrumentation.ts` con `registerEmailDriver(name, factory)`.
- Adapter implementer: archivo nuevo en `src/modules/<adapter>/server/adapters/<vendor>.ts`. NUNCA importar SDK vendor desde el core del módulo.
- Mocks: autoregistered eagerly desde el barrel. Default cuando `EMAIL_DRIVER`/`UPLOAD_DRIVER` unset.
- Email types: `EmailService.send` discriminated por `template` literal — Phase 8 extiende la unión.
- Upload types: `PutInput = { file: Buffer, mime, name, key? }` — Buffer porque server actions corren Node y los SDKs reales aceptan Buffer.

Anti-patterns:
- ❌ `import { mockEmailService } from "@/modules/email/server/adapters/mock"` — usar `getEmailService()`.
- ❌ Importar SDK vendor (Resend, S3, etc.) desde `src/modules/email/` o `src/modules/upload/` core.
- ❌ Asumir filesystem writable en producción — el consumer DEBE registrar driver real en `instrumentation.ts`.
```

```markdown
### Observability (Logger.onLog + Exception.onReport)

Patterns:
- `Logger.onLog(handler)` — handler estructurado `(entry: LogEntry) => void | Promise<void>`. Devuelve unsubscribe.
- `Exception.onReport(handler)` — handler `(exception: ExceptionPrimitive, context: ExceptionReportContext) => void | Promise<void>`. Fire-and-forget desde safe() catch path.
- **Masking vs reporting decoupling**: client ve solo lo no-sensible; handler recibe el code real incluso si masked. Dispatch ocurre ANTES de masking.
- Wire-up en `instrumentation.ts` del proyecto consumer (Sentry/Axiom/Datadog SDK acá, nunca en el template).

Anti-patterns:
- ❌ `console.*` directo en `src/modules/` — usar `new Logger("modulo/archivo")`.
- ❌ `await Logger.onLog(...)` — la función es síncrona y devuelve unsubscribe.
- ❌ Handlers que feedback al request flow (push a queue que el cliente lee) — leaken codes enmascarados.
- ❌ Loguear secrets/PII en `Logger.messages` — el handler externo los va a transportar.
```

```markdown
### Correlation-ID (ALS read-time inject)

Patterns:
- ALS singleton en `src/services/correlation.ts`. Auto-inject en `Logger.emit()` y `Exception` constructor — caller no toca nada.
- `proxy.ts` genera `nanoid(12)` o respeta inbound `x-request-id` (regex-validado `/^[\w-]{1,128}$/`).
- Header bridge: `proxy.ts` escribe el id a request headers via `NextResponse.next({ request: { headers } })`. `safe()` lee el header con `await headers()` y wrappea la función en `correlation.run(id, fn)`. **NO usar `correlation.run` en proxy.ts** — el scope ALS no propaga a server actions en Next 16.
- Behavior sin scope (scripts, seed, build): `correlation.get()` devuelve `undefined`. Cero error, cero warning.
- Opt-in para background tasks: `correlation.run("bg-" + nanoid(), () => job())`.

Anti-patterns:
- ❌ `correlation.run` en `proxy.ts` — el scope no propaga (Next 16 issue #67305).
- ❌ Llamar `correlation.run` manualmente dentro de modules — `safe()` ya lo hace.
- ❌ Asumir que `correlation.get()` siempre tiene id — scripts y RSC fuera de safe() devuelven undefined; usar nullable handling.
```

---

### `.gitignore` (add `/.dev/`)

**Current state:** `/.docker/` is present at line 45 as a "dev-time scratch directory" precedent. `/.dev/` is absent.

**Append** (near line 45, under a comment):
```gitignore
# dev mocks (email outbox + uploads)
/.dev/
```

---

### `package.json` (nanoid — verify only)

**Current:** `nanoid: "^5"` already at dependency line 16 (verified). **D-45 is a no-op.**

**Only action needed:** verify no version mismatch. If owner wants a specific minor (5.1.x), they can pin — but lockfile already resolves 5.1.11 per RESEARCH §Standard Stack.

---

## Shared Patterns

### Logger tag naming convention
**Source:** Phase 1 D-3 + every existing `Logger` instantiation.
**Apply to:** all new files that instantiate `Logger`.

| File | Tag |
|------|-----|
| `src/modules/email/server/factory.ts` | `"email/factory"` |
| `src/modules/email/server/adapters/mock.ts` | `"email/mock"` |
| `src/modules/upload/server/factory.ts` | `"upload/factory"` |
| `src/modules/upload/server/adapters/mock.ts` | `"upload/mock"` |
| `src/services/correlation.ts` | no Logger (pure primitive) |
| `scripts/check-foundations.ts` Phase 5 section | reuses existing `"scripts/check-foundations"` |

Convention enforced by reading `src/services/safe.ts:6` (`new Logger("services/safe")`) and all module actions/queries.

### JSDoc en español for primitives + helpers
**Source:** `src/modules/database/types/common.ts` (precedent) + `src/services/safe.ts:42-73` + `src/modules/intl/helpers/accept-language.ts:3-13`.
**Apply to:** `src/services/correlation.ts`, `src/modules/upload/helpers/key-generator.ts`, both `factory.ts` files, both `types/service.ts` interface docs.

Style: short paragraph explaining intent (not what the code does — the type already says that); include `@example` for helpers; keep tight (3-8 lines).

### Named exports only (no default)
**Source:** AGENTS.md + every existing `src/modules/*/index.ts` + `src/services/*.ts`.
**Apply to:** all 17 new files. The route handler at `src/app/api/dev/uploads/[...key]/route.ts` is the only exception — it uses `export async function GET` (Next.js file convention, not a default export).

### Exception throw with `details` shape
**Source:** `src/modules/database/connect.ts` (precedent for infra exception) + `src/modules/intl/server/actions.ts:54-55` (catch pattern).
**Apply to:**
- `factory.ts` files when throwing `EMAIL_DRIVER_NOT_REGISTERED` / `UPLOAD_DRIVER_NOT_REGISTERED`: `new Exception("EMAIL_DRIVER_NOT_REGISTERED", 500, { driver: name })`.
- Mock adapters when throwing user-visible failures: `new Exception("EMAIL_SEND_FAILED", 424, { message: "errors.email_send_failed" })`.

Pattern: when the throw is in a primitive (no `safe()` outer wrapper), Exception goes up to the caller's `safe()` which masks/reports.

### Kebab-case file naming
**Source:** AGENTS.md + every file in `src/modules/intl/helpers/` (`accept-language.ts`, `format-date.ts`, etc.).
**Apply to:** `format-email-payload.ts`, `key-generator.ts`. PascalCase types (e.g., `EmailService`) live inside kebab-case files (`service.ts`).

### Validator pattern (Zod + i18n key + `z.input`)
**Source:** `src/modules/intl/server/validator.ts:1-7` + `src/modules/theme/server/validator.ts:1-10`.
**Apply to:** any future email/upload server actions. Phase 5 ships only placeholders, so the schemas don't exist yet — the convention is documented for Phase 7/8/9 when they activate.

---

## No Analog Found

Files with no close codebase analog (use RESEARCH.md + Next docs as the spec source):

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `src/modules/email/types/template.ts` | discriminated union | type-only | First discriminated union in `src/modules/*/types/`. Pattern source: CONTEXT D-07 + TS handbook. |
| `src/modules/email/server/adapters/mock.ts` | mock adapter | file-I/O | First module to write to `.dev/` filesystem. Pattern source: CONTEXT D-41 + RESEARCH §Code Examples (refined with Pitfall 10 collision fix). |
| `src/modules/upload/server/adapters/mock.ts` | mock adapter | file-I/O | Mirror of email mock. Pattern source: CONTEXT D-42 + RESEARCH §Code Examples (refined with `dirname()` fix). |
| `src/app/api/dev/uploads/[...key]/route.ts` | route handler (catch-all) | request-response (file streaming) | First route handler in `src/app/api/**`. Pattern source: `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md:80-103` (catch-all + `Promise<{ key: string[] }>` shape) + CONTEXT D-43 + RESEARCH §Pitfall 6 (path-traversal sanitization). |
| `src/services/correlation.ts` | ALS primitive | request-scoped storage | First ALS use in the codebase. Pattern source: CONTEXT D-32 + Node `node:async_hooks` docs. Closest structural analog is `src/services/safe.ts` (small service with named exports + JSDoc en español). |

---

## Metadata

**Analog search scope:**
- `src/modules/intl/` — full directory (10 files) — primary infra-module analog.
- `src/modules/theme/` — full directory (9 files) — secondary infra-module analog.
- `src/modules/database/` — `index.ts` for registry shape.
- `src/modules/session/` — directory listing only (Phase 5 doesn't depend on session).
- `src/services/` — all 5 files (`exception.ts`, `logger.ts`, `safe.ts`, `validate.ts`, `serialize.ts`) — modified file context.
- `src/app/` — `layout.tsx`, `page.tsx`, route handler analog search (none found).
- `src/constants/` — `index.ts`, `environments.ts`.
- `src/proxy.ts` — current pass-through.
- `scripts/check-foundations.ts` — full 358 lines.
- `eslint.config.mjs` — verify infra registration of `email` + `upload`.
- `.gitignore` — verify absence of `/.dev/`.
- `package.json` — verify `nanoid` already present.
- `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md` — Next 16 catch-all route handler spec.
- `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md` — Next 16 `NextResponse.next({ request: { headers } })` header-bridge spec.

**Files scanned:** ~35 (source) + 2 (Next docs) + 1 (eslint config) + 1 (gitignore) + 1 (package.json).

**Pattern extraction date:** 2026-05-30.

**Critical RESEARCH override flagged for planner:**
- **CONTEXT D-33** (proxy.ts wraps response in `correlation.run`) — DOES NOT WORK in Next 16; ALS does not propagate proxy → server action.
- **RESEARCH §Pattern 3** — header-bridge pattern via `NextResponse.next({ request: { headers } })` in proxy.ts + `correlation.run` re-established in `safe.ts` reading `headers().get(CORRELATION_HEADER)`.
- The semantics CONTEXT specifies (auto-inject, `undefined` outside scope, inbound respect, response header) are preserved. Only the `correlation.run` call site moves from `proxy.ts` to `safe.ts`.
- **Planner action:** the plan that covers `src/proxy.ts` and the plan that covers `src/services/safe.ts` must reference Pattern 3, not CONTEXT D-33 verbatim. The PATTERNS.md sections for both files reflect this override.
