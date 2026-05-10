# Testing Patterns

**Analysis Date:** 2026-05-10

> **No tests exist in this template.** This is a deliberate gap to document, not fabricate. The Wolfden template ships as a strict-conventions scaffold with zero test infrastructure: no test runner, no spec files, no fixtures, no coverage tooling. This document captures the current state honestly and outlines what would naturally fit the existing architecture if/when testing is added.

---

## Test Framework

**Runner:** None configured.

**Assertion Library:** None configured.

**Run Commands:**

```bash
# No test script exists in package.json.
# Available scripts (package.json:5-10):
bun dev      # next dev
bun build    # next build
bun start    # next start
bun lint     # eslint
```

### Evidence of the gap

- `package.json` has **no `test` script** (`/Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/package.json:5-10`).
- `package.json` `devDependencies` contains no test framework: no `vitest`, `jest`, `mocha`, `ava`, `node:test`, or related types like `@types/jest` (`/Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/package.json:18-28`).
- No assertion library (`chai`, `expect`, `@testing-library/*`).
- No browser/E2E tooling (`playwright`, `cypress`, `puppeteer`, `webdriverio`).
- No test config files at the repo root: no `vitest.config.*`, `jest.config.*`, `playwright.config.*`, `cypress.config.*`.
- No test files anywhere under `src/`: zero matches for `*.test.*` or `*.spec.*` (verified across the whole tree).
- No `__tests__/`, `__mocks__/`, `tests/`, `e2e/`, `fixtures/` directories.
- No `coverage/`, `.nyc_output/`, or coverage config.
- Neither `AGENTS.md` nor `src/modules/AGENTS.md` references testing — the mandatory pre-commit checklists do not include any "tests pass" item.

---

## Test File Organization

**Location:** Not applicable — no tests exist.

**Naming:** Not applicable.

**Structure:** Not applicable.

---

## Test Structure

Not applicable — no tests exist.

---

## Mocking

**Framework:** None.

**Existing mock-like primitives in the repo (NOT for testing):**

- `src/modules/database/models/user.ts` is a hand-written in-memory `DBUser[]` array used as the actual data source while the database integration is stubbed (`src/modules/database/models/user.ts:3-6`). It is production code, not a test fixture, but its shape is the natural seed for future test data.
- `src/modules/database/index.ts` exposes `db` as `{ Users: UserModel }`. Because this is the single chokepoint for all data access (`AGENTS.md` mandates "Cero acceso a datos fuera de `@/modules/database`"), it is the natural mocking boundary for any future test setup.

**What to Mock (when tests are added):**

- `db` from `@/modules/database` — the only sanctioned data boundary; replace `db.Users` with a fixture array per test.
- The session resolver from `@/modules/session/server/queries` (`authorization`, `getSession`) — currently stubs that return `null` (`src/modules/session/server/queries.ts:11, 23`). Tests of any other module's auth-gated action will need to override these.
- Next.js navigation primitives (`redirect`, `notFound` from `next/navigation`) when verifying that `safe()` propagates them (`src/services/safe.ts:14-22, 48`).

**What NOT to Mock:**

- `Exception`, `Logger`, `safe`, `serialize`, `validate` — these are pure primitives meant to be exercised by tests, not stubbed.
- Zod schemas — assert real validation behavior end-to-end through `validate(Schema, body)`.

---

## Fixtures and Factories

**Test Data:** Not applicable — no test infrastructure.

**Existing seed data that maps cleanly to fixtures:**

```ts
// src/modules/database/models/user.ts:3-6
export const UserModel: DBUser[] = [
    { id: 1, uid: "1", createdAt: new Date(), updatedAt: new Date(), deletedAt: null, isEnabled: true, name: "Joe Doe", email: "joe.doe@example.com", password: "12345", avatar: null },
    { id: 2, uid: "2", createdAt: new Date(), updatedAt: new Date(), deletedAt: null, isEnabled: true, name: "Jane Doe", email: "jane.doe@example.com", password: "12345", avatar: null },
];
```

This is the obvious template for a `DBUser` factory. The `CommonID + CommonMetadata + CommonEnable` intersections in `src/modules/database/types/common.ts:1-20` make a generic factory pattern straightforward.

---

## Coverage

**Requirements:** None — no tooling installed.

**View Coverage:** Not applicable.

---

## Test Types

**Unit Tests:** Not configured.

**Integration Tests:** Not configured.

**E2E Tests:** Not configured.

---

## Common Patterns

Not applicable. The repo establishes no async-testing, error-testing, or component-testing conventions because no tests exist.

---

## What Would Naturally Fit the Existing Architecture

This section is **forward-looking guidance**, not current state. If/when testing is added, these are the high-leverage targets implied by the codebase shape. They are listed in priority order based on how much downstream code depends on them.

### 1. `safe()` wrapper (`src/services/safe.ts`)

The single most important primitive — wraps every server action/query. Worth testing because every other server-side test would otherwise have to re-prove its behavior.

Worth covering:
- Returns `[null, serialized data]` on success.
- Returns `[ExceptionPrimitive, null]` on a thrown `Exception`.
- Wraps unknown thrown values via `Exception.from()` (`src/services/safe.ts:50`).
- Re-throws Next.js `NEXT_REDIRECT` / `NEXT_NOT_FOUND` errors uncaught (`src/services/safe.ts:14-22, 48`).
- Calls `serialize()` on the success payload (verify Date → ISO string, `_id`/`__v`/`password` stripped).

### 2. `validate()` (`src/services/validate.ts`)

Worth covering:
- Returns `[null, parsed data]` on valid input.
- Returns `[Exception("INVALID_REQUEST_BODY", 400, { params })]` on schema failure, with `params` shaped as `[path, message]` pairs (`src/services/validate.ts:21-25`).
- Logs a warning only in `NODE_ENV === "development"` (`src/services/validate.ts:23`).

### 3. `Exception` (`src/services/exception.ts`)

Worth covering:
- `Exception.from()` correctly upcasts: existing `Exception` (passthrough), `Error` (wrap), plain object with `code`/`status`/`details`, primitives.
- `Exception.isException()` recognizes both real instances and serialized objects with a known `ExceptionCode`.
- `toJSON()` and `toString()` round-trip the primitive shape `{ code, status, details }`.

### 4. `serialize()` (`src/services/serialize.ts`)

Worth covering:
- `Date` → ISO string.
- Default omitted keys (`_id`, `__v`, `password`) are stripped at every depth.
- Custom `omitedKeys` option overrides defaults.
- Non-plain objects (anything with a non-`Object.prototype`) are coerced via `toString()`.
- Arrays recurse element-wise.

### 5. Zod validators per module (`src/modules/*/server/validator.ts`)

Schemas are pure data; testing them is cheap and codifies the i18n keys as a contract. Example targets in `src/modules/session/server/validator.ts`: `SignInBody`, `SignUpBody`, `ForgotPasswordBody`, `ResetPasswordBody`. Worth asserting:
- Required fields reject missing/empty values with the expected i18n key (`"auth.email.required"`, `"auth.password.required"`, etc.).
- Email-shape validation rejects malformed addresses with the same key.

### 6. Session module behavior (`src/modules/session/`)

Once `db` is mockable, the session actions become integration-test candidates:
- `signIn` returns `Auth` for matching credentials and throws `WRONG_CREDENTIALS` (401) otherwise (`src/modules/session/server/actions.ts:14-31`).
- `signUp` rejects duplicate emails with `USER_EXISTS` (409) (`src/modules/session/server/actions.ts:40-41`).
- `authorization` and `getSession` once they grow real logic beyond their current `return null` stubs (`src/modules/session/server/queries.ts:11, 23`).

### 7. Recommended toolchain (consistent with the stack)

If/when adding a runner, **Vitest** is the natural choice: it integrates cleanly with TypeScript strict mode, supports ESM out of the box (matches `module: esnext` in `tsconfig.json:10`), and is widely paired with React 19 + Next 16 codebases. For component tests, `@testing-library/react` + `jsdom`. For E2E, `playwright`. None of these are installed today.

---

*Testing analysis: 2026-05-10*
