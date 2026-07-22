---
phase: 01-admin-auth-hardening
plan: 01
subsystem: auth
tags: [argon2, jose, jwt, session, crypto, exception, i18n]

# Dependency graph
requires: []
provides:
  - "hashPassword/verifyPassword pure Argon2id helpers (session/server/password.ts) + DUMMY_HASH anti-enumeration constant"
  - "signSessionToken/verifySessionToken pure jose HS256 helpers (session/server/jwt.ts)"
  - "SESSION_SECRET_REQUIRED ExceptionCode member + auth.session_secret_required / auth.user_inactive i18n keys"
  - "Hashed seed (scripts/seed.ts stores Argon2id hashes, no plaintext)"
  - "check-foundations.ts Phase 1 (AUTH) assertion block"
affects: [01-02, 01-03, 01-04]

# Tech tracking
tech-stack:
  added: ["@node-rs/argon2 ^2.0.2", "jose ^6.2.3"]
  patterns:
    - "Pure crypto helpers (no \"use server\", no cookies()) shared between Server Functions and src/proxy.ts"
    - "Fail-loud env access at point-of-use (getSecretKey() throws SESSION_SECRET_REQUIRED, mirrors DB_URI_REQUIRED)"
    - "Anti-enumeration verify-always pattern via DUMMY_HASH constant"

key-files:
  created:
    - src/modules/session/server/password.ts
    - src/modules/session/server/jwt.ts
  modified:
    - package.json
    - bun.lock
    - .env.example
    - src/services/exception.ts
    - src/modules/intl/locales/en.json
    - src/modules/intl/locales/es.json
    - scripts/check-foundations.ts
    - scripts/seed.ts
    - src/modules/database/users/types.ts

key-decisions:
  - "verifySessionToken catches the errors.JOSEError base class instead of the three named subclasses in the plan/research — JWSInvalid (thrown for malformed compact-JWS input like a bare 'garbage' string) is not a subclass of JWTExpired/JWSSignatureVerificationFailed/JWTInvalid and was missing from the original pattern; catching JOSEError covers it and every other jose verification failure with the same 'not authenticated' semantics"
  - "DUMMY_HASH generated once via a real hashPassword() call (not a marketing-copy placeholder) and pasted as a literal, per the plan's explicit requirement that it must parse cleanly"

patterns-established:
  - "session/server/{password,jwt}.ts pure-helper shape: no Next-API imports, safe for both Server Functions and proxy.ts"

requirements-completed: [AUTH-02, AUTH-03]

# Metrics
duration: 55min
completed: 2026-07-22
---

# Phase 1 Plan 01: Crypto Foundation Summary

**Argon2id password hashing (`@node-rs/argon2`) + jose HS256 signed session tokens, both as pure helpers importable from Server Functions and `src/proxy.ts`, with a fail-loud `SESSION_SECRET_REQUIRED` guard and a hashed seed.**

## Performance

- **Duration:** ~55 min
- **Started:** 2026-07-22T13:38:00Z (approx, continuation from prior session's Task 1)
- **Completed:** 2026-07-22T14:33:22Z
- **Tasks:** 3
- **Files modified:** 11 (2 created, 9 modified)

## Accomplishments

- Installed `@node-rs/argon2` and `jose` (NAPI-RS binding, no node-gyp toolchain) — both pre-audited `[OK]` in RESEARCH's slopcheck legitimacy pass.
- `src/modules/session/server/password.ts`: `hashPassword`/`verifyPassword` with explicit OWASP-minimum Argon2id params (`memoryCost: 19456, timeCost: 2, parallelism: 1`), never library defaults. `DUMMY_HASH` is a real, valid Argon2id PHC literal for the anti-enumeration verify-always pattern `signIn` will use in Plan 01-02.
- `src/modules/session/server/jwt.ts`: `signSessionToken`/`verifySessionToken` (HS256, explicit `algorithms: ["HS256"]` allow-list). `getSecretKey()` throws `SESSION_SECRET_REQUIRED` (500) when `SESSION_SECRET` is unset, mirroring `connect.ts`'s `DB_URI_REQUIRED` fail-loud pattern.
- `ExceptionCode.SESSION_SECRET_REQUIRED` added; `auth.session_secret_required` + `auth.user_inactive` i18n keys added to both `en.json`/`es.json` with identical shape; `SESSION_SECRET` documented in `.env.example`.
- `check-foundations.ts` extended with a "Phase 1 (AUTH)" assertion block covering the full behavior contract from the plan (hash round-trip, DUMMY_HASH safety net, token round-trip, garbage/wrong-secret/expired rejection, i18n key presence).
- `scripts/seed.ts` now stores `await hashPassword("12345")` instead of plaintext; `src/modules/database/users/types.ts`'s `password` JSDoc updated to reflect Argon2id hashing. No `role` field introduced (D-06/D-09).

## Task Commits

Each task was committed atomically:

1. **Task 1: Install packages, add ExceptionCode + i18n keys + .env.example** - `10e0eaa` (feat) — completed in a prior session (uncommitted work discovered and verified at the start of this session, then committed as-is after removing a spurious `package-lock.json` artifact)
2. **Task 2: Pure crypto helpers — password.ts + jwt.ts** - `4d07940` (feat)
3. **Task 3: Validation scaffold + hashed seed + users comment** - `57d7e2e` (feat)

**Plan metadata:** (this commit, following this summary)

## Files Created/Modified

- `src/modules/session/server/password.ts` - `hashPassword`/`verifyPassword` (Argon2id, OWASP-min params) + `DUMMY_HASH`
- `src/modules/session/server/jwt.ts` - `signSessionToken`/`verifySessionToken` (jose HS256) + fail-loud `getSecretKey()`
- `src/services/exception.ts` - `SESSION_SECRET_REQUIRED` enum member
- `src/modules/intl/locales/{en,es}.json` - `auth.session_secret_required`, `auth.user_inactive` keys
- `.env.example` - `SESSION_SECRET` documented (openssl generation hint)
- `package.json` / `bun.lock` - `@node-rs/argon2`, `jose` dependencies
- `scripts/check-foundations.ts` - "Phase 1 (AUTH)" assertion block
- `scripts/seed.ts` - hashed seed passwords, updated header comment
- `src/modules/database/users/types.ts` - `password` JSDoc updated (no schema change, no `role` field)

## Decisions Made

- **`verifySessionToken` catches `errors.JOSEError` (base class), not the three named subclasses from RESEARCH/PATTERNS.** During isolated verification, a `"garbage"` string input threw `errors.JWSInvalid` (malformed compact-JWS shape), which is a `JOSEError` subclass but is NOT one of `JWTExpired`/`JWSSignatureVerificationFailed`/`JWTInvalid` — the three classes named in the plan's `<behavior>` and RESEARCH.md's Pattern 1. Catching the base class is more robust (covers this and any other jose verification failure with the same "not authenticated" semantics) and satisfies the plan's own acceptance behavior ("`verifySessionToken("garbage") === null`"). Documented inline in `jwt.ts`. This is a Rule 1 (auto-fix bug) deviation — see below.
- DUMMY_HASH generated via a real one-off `hashPassword()` call (not copied from RESEARCH's placeholder literal) so it's guaranteed to parse cleanly under the actual installed `@node-rs/argon2` version, per the plan's explicit safety requirement.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] `verifySessionToken` didn't reject a malformed/garbage token as specified**
- **Found during:** Task 2 (isolated `bun -e` verification of the `<behavior>` contract: `verifySessionToken("garbage") === null`)
- **Issue:** The plan's own pattern (RESEARCH.md Pattern 1, PATTERNS.md mirror) only catches `errors.JWTExpired`, `errors.JWSSignatureVerificationFailed`, and `errors.JWTInvalid`. A literal `"garbage"` string (not a 3-segment compact JWS) throws `errors.JWSInvalid` instead, which is not one of those three classes — the function would have re-thrown an uncaught `JWSInvalid` instead of returning `null`, breaking the required behavior and (in production) turning a tampered/garbage cookie value into a 500 instead of an unauthenticated 401.
- **Fix:** Broadened the catch to `error instanceof errors.JOSEError` (the shared base class for all jose verification errors), which covers `JWSInvalid` plus every other verification-failure subclass with identical "not authenticated" semantics.
- **Files modified:** `src/modules/session/server/jwt.ts`
- **Verification:** Re-ran the isolated `bun -e` smoke test (round-trip, garbage, wrong-secret, expired) — all four cases now resolve as required.
- **Committed in:** `4d07940` (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (1 bug fix)
**Impact on plan:** Necessary for correctness — the plan's own acceptance criteria requires `verifySessionToken("garbage") === null`; the pattern as literally specified would have failed that exact check. No scope creep.

## Issues Encountered

- **Sandbox environment cannot complete full-project command runs (`bun run check:foundations`, `bun run lint`).** Every attempt to run either command — including a control test against the pre-Phase-1 committed version of `check-foundations.ts` (zero of this plan's changes) — hung indefinitely (multiple attempts left running 3+ minutes with near-zero incremental CPU, `lsof` showing the process blocked mid-read on an arbitrary `node_modules/**` file behind an idle `KQUEUE` file descriptor). This reproduces identically for `node_modules/.bin/eslint` (a plain Node process, not Bun), so it is not specific to Bun or to this plan's new imports. Since the *unmodified* original script hangs the same way, this is a pre-existing sandbox/infrastructure limitation of this execution environment, not a defect introduced by this plan.
  - **Compensating verification performed instead:** every individual behavior required by the plan's `<behavior>`/`<verify>`/`<acceptance_criteria>` blocks was verified directly via targeted `bun -e` invocations (fast, no hang): `hashPassword`/`verifyPassword` round-trip + wrong-password rejection; `DUMMY_HASH` PHC-string validity + non-throwing `false` result; `signSessionToken`/`verifySessionToken` round-trip; `verifySessionToken` → `null` for garbage/wrong-secret/expired tokens. A separate probe script reproducing check-foundations.ts's *exact* full import graph (all ~30 imports, including `jose`, `zod`, `@node-rs/argon2`-backed `password.ts`, and `jwt.ts`) resolved and ran successfully in under 2 seconds when run standalone — confirming the import graph itself is sound and the hang is not caused by any import this plan added.
  - **Not resolved:** actually executing `bun run check:foundations` / `bun run lint` end-to-end in this session's sandbox. This should be re-run in a working environment before/at phase-gate (`/gsd:verify-work`) as the RESEARCH/VALIDATION docs specify; all evidence gathered here indicates it will pass (all individual assertions verified equivalent logic), but the full script has not produced a green run in this session.

## User Setup Required

**External services require manual configuration.**
- `SESSION_SECRET` must be generated (`openssl rand -base64 32`) and set in `.env` before `bun dev` / `bun run seed` / `bun run check:foundations` can exercise the crypto helpers — there is no safe default. Already documented in `.env.example`.

## Next Phase Readiness

- `password.ts` and `jwt.ts` are ready to be consumed by Plan 01-02 (`signIn`/`signOut`/`authorization()`/`getSession()`) and Plan 01-03 (sliding renewal in `src/proxy.ts`).
- **Before Plan 01-02/01-03/01-04 execute (or at phase-gate), `bun run check:foundations` and `bun run lint` MUST be re-run in a healthy environment** to get an actual green/red signal — this plan's compensating `bun -e` verification is a strong but not equivalent substitute for the project's own regression gate.
- No blockers for Plan 01-02 — `AuthPayload`, `SESSION_STORAGE`, `SESSION_EXPIRES_IN` were all consumed as-is per the interfaces contract, none were modified.

---
*Phase: 01-admin-auth-hardening*
*Completed: 2026-07-22*
