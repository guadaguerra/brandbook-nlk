# Testing Patterns

**Analysis Date:** 2026-07-21

## Current Testing State (honest assessment)

**No formal test framework is installed.** This is a deliberate v1 decision, not an oversight.

Verified against `package.json` (2026-07-21):
- No `jest`, `vitest`, `@testing-library/*`, `playwright`, or `cypress` in `dependencies` or `devDependencies`.
- No `test` script — only `dev`, `build`, `start`, `lint`, `check:foundations`, `seed`.
- No `*.test.*` or `*.spec.*` files exist anywhere in the repo (confirmed via filesystem scan).
- No `jest.config.*` / `vitest.config.*` present.

Instead, the template ships a **hand-rolled smoke check**: `scripts/check-foundations.ts`.

## Smoke Check — `scripts/check-foundations.ts`

**Runner:** Bun. Run with:
```bash
bun run check:foundations    # package.json → "bun run scripts/check-foundations.ts"
```

**What it is:** A single ~700-line executable script that asserts runtime invariants of the foundational primitives (`Exception`, `ExceptionCode`, `DBCollection`, `safe`, `serialize`, `validate`, `Logger`, correlation-id, i18n formatters, theme, email/upload adapters, forms engine). It is NOT a unit-test suite — it is a linear sequence of assertions that aborts on the first failure.

**Structure — the `assert` primitive** (`scripts/check-foundations.ts:52-58`):
```ts
const logger = new Logger("scripts/check-foundations");

function assert(condition: unknown, message: string): asserts condition {
    if (!condition) {
        logger.error(`FAIL: ${message}`);
        process.exit(1);
    }
    logger.info(`OK:   ${message}`);
}
```

**Assertion style** (linear, top-to-bottom, grouped by numbered concern):
```ts
// 1. ExceptionCode emits at runtime (regression of the `declare enum` bug)
assert(typeof ExceptionCode === "object", "ExceptionCode existe en runtime (no es undefined)");
assert(ExceptionCode.USER_NOT_FOUND === "USER_NOT_FOUND", "ExceptionCode.USER_NOT_FOUND emite en runtime con el valor correcto");

// 3. Exception.isException recognises a serialized ExceptionPrimitive
assert(Exception.isException({ code: "USER_NOT_FOUND" }), "Exception.isException reconoce un primitive con `code` válido");
assert(!Exception.isException({ code: "toString" }), "Exception.isException rechaza `toString` (Object.prototype)");
```

**Exit codes:** `0` = all invariants passed (`process.exit(0)` at end); `1` = first failure aborts the script.

**Async invariants** are also asserted by invoking `safe()`-wrapped functions and inspecting the returned tuple (`scripts/check-foundations.ts:516-518`):
```ts
const sendFailedResult = await safe(async () => { throw new Exception("EMAIL_SEND_FAILED", 424, { message: "errors.email_send_failed" }); })();
assert(sendFailedResult[0]?.code === "EMAIL_SEND_FAILED" && sendFailedResult[0]?.status === 424, "EMAIL_SEND_FAILED status 424 is VISIBLE to client (not masked)");
```

Reporting hooks (`Exception.onReport`) are tested by registering a handler into a local array and asserting membership after triggering `safe()` catches (`scripts/check-foundations.ts:442-475`).

**Coverage focus (what the smoke check guards):**
- Runtime emission of enums (`ExceptionCode`, `DBCollection`) — regression of the retired `declare enum` bug.
- `Exception.isException` / `Exception.from` over serialized primitives, including prototype-pollution rejection (`__proto__`, `toString`, `hasOwnProperty`) and non-numeric `status` fallback.
- `safe()` masking + reporting policy (sensitive prefixes, `_FAILED` suffix, 424 visible vs 500 masked).
- i18n formatters, theme resolution, email/upload adapter registration, forms engine helpers.

## Import-only override exception

The ONE sanctioned place to import a mock adapter directly (bypassing `getEmailService()`/`getUploadService()`) is `scripts/check-foundations.ts`, for adapter-override tests. This is commented inline. Everywhere else, mocks are consumed via the getter (`getEmailService()`).

## Planned / Deferred (from source docs)

`scripts/check-foundations.ts:11-13` states the intent explicitly:
> "Phase 10 (Testing) migrará estos asserts a Vitest formal. Mientras tanto, este script puede engancharse a Husky pre-commit (Phase 11 / DEVX) o correrse manualmente."

So the roadmap is:
- **Phase 10 (Testing):** migrate these asserts to a formal **Vitest** suite.
- **Phase 11 (DEVX):** hook the check into Husky pre-commit.

Until then, treat `check:foundations` as the regression gate to run after touching foundational primitives (especially `src/services/exception.ts`, `src/services/safe.ts`).

## Test Framework

Not installed. Vitest is the intended future runner (per `check-foundations.ts` header). When Phase 10 lands, it should mirror the existing conventions: kebab-case files, `@/*` alias, tabs width 4, named exports.

## Assertion Library

Not installed. Current assertions use a hand-rolled `assert(condition, message): asserts condition` helper with TypeScript assertion signatures.

## Run Commands

```bash
bun run check:foundations    # Run the foundations smoke check (only "test-like" command)
bun run seed                 # Seed script (scripts/seed.ts) — not a test
bun lint                     # ESLint (static analysis, closest thing to a quality gate)
```

## Mocking

No mocking framework. The template's testability comes from the **adapter pattern**: `email` and `upload` infra modules ship a default mock adapter registered eagerly from the barrel; the real driver is wired from the consumer's `instrumentation.ts`. Tests/checks exercise the mock by calling `getEmailService()` / `getUploadService()`.

## Test Types

- **Unit tests:** none.
- **Integration tests:** none (the smoke check exercises real primitives in-process, closest analogue).
- **E2E tests:** none.

## Dev-only Showcase (manual verification surface)

Not automated tests, but the primary manual QA surface: the dev-only routes under `src/app/(dev)/showcase/` render every UI primitive and every forms capability (`/showcase`, `/showcase/form`). Use these to visually verify component behavior during development.

---

*Testing analysis: 2026-07-21*
