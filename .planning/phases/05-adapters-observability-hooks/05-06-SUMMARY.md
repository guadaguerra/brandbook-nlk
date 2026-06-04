---
phase: 05-adapters-observability-hooks
plan: "06"
subsystem: infra
tags: [phase-5, email, adapter, factory, mock, nanoid]

requires:
  - phase: 05-01-foundations-correlation-codes-i18n
    provides: EMAIL_SEND_FAILED + EMAIL_DRIVER_NOT_REGISTERED ExceptionCodes + .dev/ gitignore
  - phase: 05-02-logger-onlog-hook
    provides: Logger.emit() + LogHandler so factory/mock warn dispatches to onLog handlers
  - phase: 05-04-safe-als-bridge
    provides: SENSITIVE_PREFIXES in safe.ts masking EMAIL_DRIVER_NOT_REGISTERED to client

provides:
  - "src/modules/email/ infra module with factory registry, mock adapter, discriminated union types"
  - "getEmailService() — returns mock by default, no throw when EMAIL_DRIVER unset (D-20)"
  - "registerEmailDriver(name, fn) — runtime-register pattern; busts module-scope cache; warns on duplicate"
  - "MOCK_DRIVER constant + eager side-effect registration from barrel on first import"
  - "mockEmailService — logs via Logger(email/mock) + writes .dev/email-outbox/<ISO>-<safeTo>-<id>.json"
  - "EmailTemplate discriminated union (_placeholder v1; Phase 8 extends with verify-email/reset-password)"
  - "EmailService interface — send<T> typed by template literal generic"

affects: [05-07-upload-adapter, 05-08-smoke-docs, 08-auth-server]

tech-stack:
  added: []
  patterns:
    - "Runtime-register factory pattern: Map<string, () => EmailService> + module-scope cache + bust on register"
    - "Eager side-effect barrel registration: barrel imports + calls registerEmailDriver before re-exports"
    - "Discriminated union EmailTemplate: one variant per template shape; v1 ships _placeholder to avoid never type"
    - "Sanitized filename: safeTo regex [^a-z0-9@.-] → _ prevents path traversal in .dev/email-outbox writes"

key-files:
  created:
    - src/modules/email/index.ts
    - src/modules/email/server/factory.ts
    - src/modules/email/server/adapters/mock.ts
    - src/modules/email/constants/drivers.ts
    - src/modules/email/types/service.ts
    - src/modules/email/types/template.ts
  modified:
    - src/services/serialize.ts

key-decisions:
  - "MOCK_DRIVER registered eagerly from barrel side-effect so getEmailService() works in dev with zero wiring (D-17/D-20)"
  - "Factory uses EMAIL_DRIVER ?? MOCK_DRIVER nullish coalesce — undefined (unset) and null both fall back to mock"
  - "Mock filename includes nanoid(8) id suffix to prevent same-millisecond filename collision for same recipient (Pitfall 10)"
  - "mockEmailService NOT re-exported from barrel — gateway discipline enforced (D-48 anti-pattern)"
  - "serialize.ts Keys generic narrowing bug fixed with dataAny cast + (omitedKeys as string[]).includes() [Rule 1]"

patterns-established:
  - "Email infra module: server/ + constants/ + types/ only — zero client/, store/, components/, hooks/ folders"
  - "Driver registration from instrumentation.ts for real adapters — template ships zero real driver dependencies"

requirements-completed: [ADPT-01, ADPT-02]

duration: 25min
completed: "2026-06-03"
---

# Phase 05 Plan 06: Email Adapter Module Summary

**Server-only email infra module with factory registry, eager mock registration from barrel, and discriminated-union-typed send interface writing structured JSON to .dev/email-outbox/**

## Performance

- **Duration:** ~25 min
- **Started:** 2026-06-03T21:00:00Z
- **Completed:** 2026-06-03T21:25:00Z
- **Tasks:** 3
- **Files modified:** 7 (6 created + 1 fix)

## Accomplishments

- Scaffolded complete `src/modules/email/` infra module (server/, constants/, types/ — zero forbidden folders)
- Barrel eagerly registers mock driver on import so `getEmailService()` is always callable in dev without wiring
- Factory enforces `EMAIL_DRIVER ?? MOCK_DRIVER` fallback + warns on duplicate registration (T-V10 auditable via Logger.onLog) + busts module-scope cache on `registerEmailDriver`
- Mock adapter writes collision-safe `.dev/email-outbox/<ISO>-<safeTo>-<id>.json` via nanoid(8) id suffix (Pitfall 10 fix) with sanitized recipient path segment

## Task Commits

1. **Task 1: Scaffold email types + constants** — `1304e97` (feat) — includes serialize.ts fix [Rule 1]
2. **Task 2: Build factory.ts + mock adapter** — `cd0f210` (feat)
3. **Task 3: Wire index.ts barrel with eager mock register** — `4716eac` (feat)

## Files Created/Modified

- `src/modules/email/index.ts` — Public barrel; eager `registerEmailDriver(MOCK_DRIVER, () => mockEmailService)` side-effect before re-exports
- `src/modules/email/server/factory.ts` — Map-based driver registry; `registerEmailDriver` + `getEmailService`; `EMAIL_DRIVER ?? MOCK_DRIVER` + cache bust
- `src/modules/email/server/adapters/mock.ts` — Logs via `Logger("email/mock")`; writes `.dev/email-outbox/<ISO>-<safeTo>-<id>.json`; returns `{ id: "mock-" + nanoid(8) }`
- `src/modules/email/constants/drivers.ts` — `MOCK_DRIVER = "mock" as const`
- `src/modules/email/types/service.ts` — `EmailService` interface with `send<T extends EmailTemplate["template"]>` generic
- `src/modules/email/types/template.ts` — `EmailTemplate` discriminated union; v1 ships `{ template: "_placeholder"; data: Record<string, never> }`
- `src/services/serialize.ts` — Fix `Keys` generic narrowing bug (Array.isArray + else-if branches narrowed `data` to `never`; cast via `dataAny` + `(omitedKeys as string[]).includes()`)

## Decisions Made

- **Eager side-effect barrel**: `registerEmailDriver` called BEFORE `export {}` lines so the mock is in the registry the moment any consumer imports `@/modules/email` (ESM top-level evaluation order).
- **`() => mockEmailService` thunk**: The factory contract requires a `() => EmailService` function. The mock is a singleton; real adapters (Resend, Mailgun) may construct a new SDK client per resolution.
- **`_placeholder` variant is load-bearing**: Without at least one variant, `EmailTemplate["template"]` resolves to `never` and `send<T>` generic breaks compilation (plan 05-08 smoke invariant E asserts this).
- **Pitfall 6 caveat documented**: Tests that import from `./server/factory` directly (bypassing the barrel) won't trigger the eager registration side-effect. Phase 10 will add `__resetDrivers()` test helper.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed serialize.ts Keys generic breaking Array.isArray narrowing**
- **Found during:** Task 1 verification (`bun run build`)
- **Issue:** The uncommitted `serialize.ts` changes introduced a `Keys extends string` generic. TypeScript strict narrowing: after `Array.isArray(data)`, the `else if` branch narrows `data` to `never` (T-after-array-case is irreconcilable with `T extends object` without the array branch). Additionally `omitedKeys.includes(key)` failed because `Keys[]` won't accept a `string` argument.
- **Fix:** Cast to `const dataAny = data as any` (single cast point), use `dataAny` in all conditional branches; cast `(omitedKeys as string[]).includes(key)` to accept `string` key from `for..in`
- **Files modified:** `src/services/serialize.ts`
- **Verification:** `bun run build` exits 0; `bun run check:foundations` passes
- **Committed in:** `1304e97` (part of Task 1 commit)

---

**Total deviations:** 1 auto-fixed (Rule 1 — bug in pre-existing uncommitted serialize.ts changes)
**Impact on plan:** Fix was necessary to unblock `bun run build`. The serialize.ts changes were already in the working tree from a prior plan but had a TypeScript strict-mode incompatibility. No scope creep beyond the type-level fix.

## Issues Encountered

- `serialize.ts` had uncommitted generic changes from prior plans that broke TypeScript strict compilation. Stashing to confirm pre-existing state, then applying the minimal type-safety fix before proceeding.

## Cross-Plan Dependencies

- **Plan 05-08 (smoke + docs)** imports `@/modules/email` and uses `registerEmailDriver` + a custom factory that throws `EMAIL_SEND_FAILED` to verify that `Exception.onReport` fires for visible business failures (D-30 table smoke #5). The eager mock registration from this plan (side-effect ordering) is smoke invariant F.
- **Plan 05-07 (upload adapter)** ships a parallel pattern; no dependency between 05-06 and 05-07.
- **Phase 8 (auth)** extends `EmailTemplate` with `verify-email` and `reset-password` variants.

## Known Stubs

- `EmailTemplate._placeholder` variant is intentional v1 scaffolding — it makes the discriminated union non-never. Phase 8 adds real variants. The mock writes `{ template: "_placeholder", data: {} }` to outbox during any v1 call that exercises the type path.

## Next Phase Readiness

- `@/modules/email` is importable from any infra consumer or from `src/app/`
- `getEmailService()` returns the mock without configuration — dev usage is zero-friction
- Real adapter wiring: `registerEmailDriver("resend", () => createResendService())` from `instrumentation.ts`
- Plan 05-07 (upload adapter) ships in parallel and follows the same factory pattern
- Plan 05-08 smoke will validate: mock auto-register, cache bust on registerEmailDriver, EMAIL_DRIVER_NOT_REGISTERED masking, Logger.warn on duplicate register

---
*Phase: 05-adapters-observability-hooks*
*Completed: 2026-06-03*
