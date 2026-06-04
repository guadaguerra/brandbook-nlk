---
phase: 05-adapters-observability-hooks
plan: "07"
subsystem: infra
tags: [phase-5, upload, adapter, factory, mock, route-handler, nanoid]

requires:
  - phase: 05-01-foundations-correlation-codes-i18n
    provides: UPLOAD_FAILED + UPLOAD_DRIVER_NOT_REGISTERED + UPLOAD_TOO_LARGE + INVALID_MIME_TYPE ExceptionCodes + .dev/ gitignore
  - phase: 05-02-logger-onlog-hook
    provides: Logger.emit() + LogHandler so factory/mock warn dispatches to onLog handlers
  - phase: 05-04-safe-als-bridge
    provides: SENSITIVE_PREFIXES in safe.ts masking UPLOAD_DRIVER_NOT_REGISTERED to client

provides:
  - "src/modules/upload/ infra module with factory registry, mock adapter, key-generator helper, types"
  - "getUploadService() — returns mock by default, no throw when UPLOAD_DRIVER unset (D-20)"
  - "registerUploadDriver(name, fn) — runtime-register pattern; busts module-scope cache; warns on duplicate"
  - "MOCK_DRIVER constant + eager side-effect registration from barrel on first import"
  - "mockUploadService — put writes .dev/uploads/<key> via mkdir+writeFile; getUrl returns /api/dev/uploads/<key>; delete best-effort (silences ENOENT)"
  - "generateUploadKey(name) — nanoid(10)/<slug> with [a-z0-9.-] sanitize chain + 64-char slug cap"
  - "PutInput type — { file: Buffer; mime: string; name: string; key?: string }"
  - "UploadService interface — put/getUrl/delete"
  - "src/app/api/dev/uploads/[...key]/route.ts — dev-only catch-all serving .dev/uploads files"

affects: [05-08-smoke-docs]

tech-stack:
  added: []
  patterns:
    - "Runtime-register factory pattern: Map<string, () => UploadService> + module-scope cache + bust on register (mirror of email D-20)"
    - "Eager side-effect barrel registration: barrel imports + calls registerUploadDriver before re-exports"
    - "generateUploadKey slug chain: toLowerCase → replace [^a-z0-9.-]+ → collapse dashes → trim → slice(64) → fallback 'file'"
    - "Dev route handler: NODE_ENV production guard first → path-traversal sanitization → readFile → Buffer as unknown as BodyInit"
    - "best-effort delete: instanceof Error && 'code' in err && cast → ENOENT check (canonical Node fs error shape)"

key-files:
  created:
    - src/modules/upload/index.ts
    - src/modules/upload/server/factory.ts
    - src/modules/upload/server/adapters/mock.ts
    - src/modules/upload/constants/drivers.ts
    - src/modules/upload/types/service.ts
    - src/modules/upload/helpers/key-generator.ts
    - src/app/api/dev/uploads/[...key]/route.ts

key-decisions:
  - "MOCK_DRIVER registered eagerly from barrel side-effect so getUploadService() works in dev with zero wiring (D-17/D-20)"
  - "Factory uses UPLOAD_DRIVER ?? MOCK_DRIVER nullish coalesce — undefined (unset) falls back to mock without warning"
  - "mkdir(dirname(path)) instead of key.split('/').slice(0,-1).join('/') — dirname handles both flat and nested keys correctly (RESEARCH refinement of CONTEXT D-42)"
  - "generateUploadKey uses nanoid(10)/<slug> — forward slash creates single-level folder so .dev/uploads/<nanoid>/<file.ext> disk layout matches URL segments in [...key] catch-all"
  - "PutInput.key is server-side-trusted (no sanitization in mock put) — consumer convention is to omit key and let generateUploadKey sanitize; documented for Phase 7/9 form helpers"
  - "Buffer as unknown as BodyInit cast in route handler — Buffer extends Uint8Array which is valid BodyInit at runtime; two-step cast is the project escape pattern (Pitfall 8)"
  - "params: Promise<{ key: string[] }> in route handler — Next 16 always async; pre-15 sync signature fails type-check (Pitfall 7)"
  - "mockUploadService NOT re-exported from barrel — gateway discipline (adapter-implementer helper)"

requirements-completed: [ADPT-03, ADPT-04]

duration: 15min
completed: "2026-06-03"
---

# Phase 05 Plan 07: Upload Adapter Module Summary

**Upload infra module with factory registry, eager mock registration from barrel, Buffer-typed put/getUrl/delete interface, and dev-only catch-all route handler serving mock-uploaded files with NODE_ENV guard and path-traversal sanitization**

## Performance

- **Duration:** ~15 min
- **Started:** 2026-06-03T21:20:00Z
- **Completed:** 2026-06-03T21:35:00Z
- **Tasks:** 4
- **Files created:** 7 (6 module + 1 route handler)

## Accomplishments

- Scaffolded complete `src/modules/upload/` infra module (server/, constants/, helpers/, types/ — zero forbidden folders)
- Barrel eagerly registers mock driver on import so `getUploadService()` is always callable in dev without wiring
- Factory enforces `UPLOAD_DRIVER ?? MOCK_DRIVER` fallback + warns on duplicate registration (T-V10 auditable via Logger.onLog) + busts module-scope cache on `registerUploadDriver`
- Mock adapter writes to `.dev/uploads/<nanoid>/<slug>` via `mkdir(dirname(path), { recursive: true }) + writeFile`, returns `{ url: "/api/dev/uploads/<key>", key }`, best-effort delete silencing ENOENT
- `generateUploadKey(name)` produces URL-safe keys with `nanoid(10)/<slug>` format; slug chain sanitizes arbitrary filenames (including path-traversal attempts like `../etc/passwd`)
- Dev route handler at `src/app/api/dev/uploads/[...key]/route.ts` serves mock files: production-guarded (404), path-traversal sanitized (400 on `..` or NUL), `Buffer as unknown as BodyInit` cast, `Cache-Control: no-store`

## Task Commits

1. **Task 1: Scaffold upload types + constants + key-generator** — `7a459c2` (feat)
2. **Task 2: Build factory.ts + mock adapter** — `865781e` (feat)
3. **Task 3: Wire index.ts barrel with eager mock register** — `9e802bc` (feat)
4. **Task 4: Create dev-only route handler** — `38d3dec` (feat)

## Files Created

- `src/modules/upload/index.ts` — Public barrel; eager `registerUploadDriver(MOCK_DRIVER, () => mockUploadService)` side-effect; re-exports getUploadService, registerUploadDriver, MOCK_DRIVER, UploadService type, PutInput type
- `src/modules/upload/server/factory.ts` — Map-based driver registry; `registerUploadDriver` + `getUploadService`; `UPLOAD_DRIVER ?? MOCK_DRIVER` + cache bust; Logger("upload/factory")
- `src/modules/upload/server/adapters/mock.ts` — `put` writes .dev/uploads/<key>; `getUrl` returns /api/dev/uploads/<key>; `delete` best-effort ENOENT-silencing; Logger("upload/mock")
- `src/modules/upload/constants/drivers.ts` — `MOCK_DRIVER = "mock" as const`
- `src/modules/upload/types/service.ts` — `PutInput` type + `UploadService` interface (put/getUrl/delete)
- `src/modules/upload/helpers/key-generator.ts` — `generateUploadKey(name)` → `nanoid(10)/<slug>` with sanitize chain
- `src/app/api/dev/uploads/[...key]/route.ts` — Dev-only GET handler; NODE_ENV production guard; path-traversal `..`+NUL reject; readFile + Buffer cast; Cache-Control no-store

## Decisions Made

- **`mkdir(dirname(path))`**: CONTEXT D-42 used `key.split("/").slice(0,-1).join("/")` for the parent dir, which yields empty string for flat (no-slash) keys → `mkdir("")` fails. `dirname(join(UPLOAD_DIR, key))` handles both flat and nested keys correctly and is idiomatic Node.
- **`PutInput.key` is server-side-trusted**: Mock's `put` joins `key` directly into the path without sanitization because callers are server-side actions. The convention is to OMIT `key` and rely on `generateUploadKey(name)` for user-supplied filenames. Plan 05-08 AGENTS.md should document this in the "adapters" sub-section so Phase 7/9 form helpers know not to pass user-controlled key values.
- **`generateUploadKey` forward slash**: The `/` between nanoid and slug is intentional — creates a single-level folder hierarchy in `.dev/uploads/<nanoid>/<file.ext>` that aligns with `[...key]` URL segments decomposing to `["<nanoid>", "<file.ext>"]`.
- **`mockUploadService` not re-exported**: Gateway discipline — consumers use `getUploadService()` from the barrel, never the concrete adapter directly.

## Deviations from Plan

None — plan executed exactly as written.

## Cross-Plan Dependencies

- **Plan 05-08 (smoke + docs)** imports `@/modules/upload` for D-51 smoke invariants:
  - #1: `getUploadService()` returns mock without throw (eager registration via barrel)
  - #2: `registerUploadDriver(name, fn)` busts cache (second call returns new adapter)
  - invariant F: driver auto-register from barrel side-effect
- **Plan 05-08 AGENTS.md** should document in an "adapters" sub-section: `PutInput.key` is server-side-trusted; Phase 7/9 form helpers MUST NOT pass user-controlled key values — omit `key` and let `generateUploadKey(input.name)` sanitize.
- **Phase 7/9 form helpers** will use `PutInput` to type `Buffer.from(await formData.get("file").arrayBuffer())` before passing to `getUploadService().put(...)`.

## Known Stubs

None — the module is fully functional for dev usage. `getUploadService()` returns the mock adapter and `mockUploadService.put(...)` writes real files to `.dev/uploads/`.

## Threat Flags

| Flag | File | Description |
|------|------|-------------|
| threat_flag: path-traversal | src/app/api/dev/uploads/[...key]/route.ts | Mitigated: `..` segment + NUL char check → 400 before readFile; production guard → 404 for all paths |
| threat_flag: filesystem-write | src/modules/upload/server/adapters/mock.ts | Dev-only: mock writes caller-controlled bytes to .dev/uploads/; PutInput.key is server-side-trusted (documented) |

## Self-Check

Verifying created files and commits exist.

### Files

- `src/modules/upload/index.ts` — FOUND
- `src/modules/upload/server/factory.ts` — FOUND
- `src/modules/upload/server/adapters/mock.ts` — FOUND
- `src/modules/upload/constants/drivers.ts` — FOUND
- `src/modules/upload/types/service.ts` — FOUND
- `src/modules/upload/helpers/key-generator.ts` — FOUND
- `src/app/api/dev/uploads/[...key]/route.ts` — FOUND

### Commits

- `7a459c2` — feat(05-07): scaffold upload types + constants + key-generator helper — FOUND
- `865781e` — feat(05-07): build upload factory + mock adapter — FOUND
- `9e802bc` — feat(05-07): wire src/modules/upload/index.ts barrel with eager mock register — FOUND
- `38d3dec` — feat(05-07): create dev-only route handler for mock uploads — FOUND

## Self-Check: PASSED

---
*Phase: 05-adapters-observability-hooks*
*Completed: 2026-06-03*
