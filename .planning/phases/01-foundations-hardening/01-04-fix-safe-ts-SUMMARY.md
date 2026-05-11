---
phase: 01-foundations-hardening
plan: 04
subsystem: services
tags: [typescript, next16, error-handling, safe-wrapper, navigation-signals]

# Dependency graph
requires:
  - phase: 01-foundations-hardening
    provides: "Plan 01-02 co-located `enum ExceptionCode` at `src/services/exception.ts`; this plan imports `ExceptionPrimitive` from there (unchanged path) and depends on the `Exception.from` factory."
  - external: "Next 16.2.6 — `unstable_rethrow` re-exported from `next/navigation` (verified against `node_modules/next/dist/client/components/navigation.d.ts:128` and `node_modules/next/dist/client/components/unstable-rethrow.server.d.ts:1`)."
provides:
  - "`safe()` wrapper that correctly propagates BOTH `redirect()` (digest `NEXT_REDIRECT`) AND `notFound()` / `forbidden()` / `unauthorized()` (digest `NEXT_HTTP_ERROR_FALLBACK` — the Next 16 digest)."
  - "Cero `as any` and cero `any` type parameters in `src/services/safe.ts` — `SafeFn<T>` uses `(...args: never[]) => unknown` (canonical TS pattern for 'any callable' under strict mode)."
  - "Public API `safe<T extends SafeFn<T>>(fn: T)` and `SafeResult<T>` unchanged — all 7 call sites in `src/modules/session/server/*` typecheck without modification."
  - "Inline JSDoc documenting the D-09 override (vendored predicate plan retired in favor of the public `unstable_rethrow` API)."
affects: [phase-01-05-create-proxy-placeholder, phase-01-06-next16-codemods, phase-01-07-eslint-boundaries, phase-01-08-foundations-smoke-check, phase-08-authentication]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Use `next/navigation`'s `unstable_rethrow(error)` inside the `safe()` catch block to propagate Next.js navigation/dynamic-render signals without an `as any` digest check."
    - "Constrain 'any-callable' generics with `(...args: never[]) => unknown` instead of `(...args: any) => any`. The `never[]` parameters are contravariant and accept any function signature; `unknown` return preserves strict mode."
    - "Rename local `Awaited<T>` alias to `AwaitedResult<T>` to avoid shadowing the TS 4.5+ built-in `Awaited<T>`."

key-files:
  created: []
  modified:
    - "src/services/safe.ts (26 insertions, 27 deletions — full rewrite within file)"

key-decisions:
  - "Used `next/navigation`'s `unstable_rethrow` (public API, subpath documented) instead of `isRedirectError` / `isHTTPAccessFallbackError` from `next/dist/client/components/...` (internal paths). Two reasons: (1) public API surface is less likely to break across Next minors; (2) `unstable_rethrow` covers ALL navigation + dynamic-render signals in one call (redirect, notFound, forbidden, unauthorized, plus dynamic bailouts) without enumerating each. Overrides CONTEXT.md D-09 — documented inline via JSDoc per D-10."
  - "Changed `SafeFn<T extends (...args: unknown[]) => unknown>` (the plan's verbatim target) to `SafeFn<T extends (...args: never[]) => unknown>`. Reason: `unknown[]` as a parameter constraint is contravariantly incompatible with concrete function types like `(body: SignInBody) => Promise<Auth>`, breaking all 7 consumer call sites. `never[]` is the canonical TS pattern for 'any callable' under strict mode — it accepts any tuple of any types because every type is assignable to `never[]` contravariantly. `unknown` return is preserved (D-21 cero-any compliance)."
  - "Renamed local `Awaited<T>` → `AwaitedResult<T>` (3 occurrences). The plan called for this rename to avoid shadowing the TS built-in `Awaited<T>` (TS 4.5+). The plan listed 3 occurrences; final file shows 4 references to `AwaitedResult` (3 in the wrapper signature + 1 in the catch-block null cast) — same semantic intent."
  - "Preserved the two non-`any` casts (`serialize(result as object)` and `null as unknown as Serialized<...>`). PATTERNS.md explicitly notes these are out of scope for Phase 1 — `serialize.ts` will be tightened in Phase 2 (CONCERNS.md 'Tightening adicional de serialize.ts types — Low, diferido')."

patterns-established:
  - "**Next.js signal propagation in `safe()`:** any wrapper that catches errors thrown inside a Server Action / Server Component MUST call `unstable_rethrow(error)` at the top of its catch block. Skipping this swallows `redirect()`, `notFound()`, `forbidden()`, `unauthorized()`, and dynamic-render bailouts — the user-facing route never renders the intended page."
  - "**Strict-mode 'any-callable' constraint:** when you need a generic that accepts 'any function', the strict-mode equivalent of `(...args: any) => any` is `(...args: never[]) => unknown`. This is the pattern to use in this codebase going forward."

requirements-completed: [FOUND-07]

# Metrics
duration: ~7min
completed: 2026-05-11
---

# Phase 01 Plan 04: fix-safe-ts Summary

**`safe()` wrapper rewritten with `unstable_rethrow` from `next/navigation` — closes a Critical Next-16 swallow bug (`notFound()` / `forbidden()` / `unauthorized()` were silently captured because the digest prefix `NEXT_NOT_FOUND` no longer exists; Next 16 emits `NEXT_HTTP_ERROR_FALLBACK`), removes all `as any` and `any`-typed generics from the file, and preserves the public API across all 7 consumer call sites.**

## Performance

- **Duration:** ~7 min (1 task commit + 1 final docs commit)
- **Started:** 2026-05-11T01:38:00Z
- **Completed:** 2026-05-11T01:45:00Z (approx)
- **Tasks:** 1
- **Files modified:** 1 (`src/services/safe.ts`)

## Accomplishments

- **Closed Critical bug (FOUND-07 / threat T-01-04-01):** pre-fix, the digest check `digest.startsWith("NEXT_NOT_FOUND")` was looking for a prefix that no longer exists in Next 16. Confirmed via the Next 16.2.6 source:
  - `node_modules/next/dist/client/components/redirect-error.d.ts:2` → `REDIRECT_ERROR_CODE = "NEXT_REDIRECT"` (the only digest that matched pre-fix)
  - `node_modules/next/dist/client/components/http-access-fallback/http-access-fallback.d.ts:6` → `HTTP_ERROR_FALLBACK_ERROR_CODE = "NEXT_HTTP_ERROR_FALLBACK"` (the digest emitted by `notFound()`, `forbidden()`, `unauthorized()` — none of which the pre-fix code matched)
  - `node_modules/next/dist/client/components/navigation.d.ts:128` → confirms `unstable_rethrow` is re-exported from `next/navigation` (public subpath).
- **D-21 satisfied (cero `any` in `safe.ts`):**
  - `SafeFn<T>` constraint: `(...args: any) => any` → `(...args: never[]) => unknown`
  - `(error as any).digest` cast: eliminated entirely (replaced by `unstable_rethrow(error)`)
  - `isNextNavigationError` helper deleted (no longer needed)
- **Public API preserved at 100%:** `git diff --stat src/modules/` returns empty. Consumer files (`src/modules/session/server/actions.ts`, `queries.ts`) typecheck unchanged. `npx tsc --noEmit` exits 0.
- **JSDoc override marker added (D-10):** inline doc explains why D-09 was overridden (vendored `isRedirectError`/`isNotFoundError` from internal paths → public `unstable_rethrow` from `next/navigation`). If Next ever stabilizes/renames `unstable_rethrow`, the comment marks the swap site (would be ~5 lines).
- **Lint count for `safe.ts` dropped from 3 errors to 0.** Total project lint now 4 errors (was 7), all 4 remaining are pre-existing out-of-scope items in `session-provider.tsx`, `serialize.ts`, `validate.ts` — documented in 01-01 / 01-02 / 01-03 summaries.

## Task Commits

1. **Task 1: Rewrite `safe.ts` with `unstable_rethrow` + cero `any`** — `355d0a5` (`fix(01-04): replace deprecated digest check + cero any en safe.ts`)

## Files Created/Modified

- `src/services/safe.ts` — Full rewrite within the file (26 insertions, 27 deletions). New top-line import `import { unstable_rethrow } from "next/navigation";`. `SafeFn<T>` constraint relaxed to `(...args: never[]) => unknown`. Local `Awaited<T>` renamed to `AwaitedResult<T>`. `isNextNavigationError` helper deleted (replaced by inline `unstable_rethrow(error);` at the top of the catch). JSDoc rewritten in Spanish with explicit D-09 override note and updated `@example`. Public exports `safe` and `SafeResult<T>` unchanged.

## Decisions Made

- **`unstable_rethrow` over vendored `isRedirectError` (override of D-09).** CONTEXT.md D-09 originally specified `isRedirectError` + `isNotFoundError` imports from `next/dist/client/components/...`. PATTERNS.md flagged this as an internal path and recommended Option A (`unstable_rethrow` from `next/navigation`). Chose Option A. Two concrete advantages: (1) it's a public subpath, so upgrades are safer; (2) it covers `notFound()` / `forbidden()` / `unauthorized()` in one call without enumerating each digest prefix.
- **`never[]` over `unknown[]` for the `SafeFn` parameter constraint.** The plan's verbatim target used `unknown[]`, but this failed `tsc` immediately: `Type 'T' does not satisfy the constraint '(...args: unknown[]) => unknown'`. Switched to `never[]` — the canonical TS strict-mode equivalent of `any` for "accept any callable". Both options keep D-21 (cero `any`) intact; only `never[]` actually typechecks against concrete consumer signatures.
- **Kept `null as unknown as Serialized<...>` and `serialize(result as object)`.** These are NOT `as any` casts. PATTERNS.md explicitly defers tightening `serialize.ts`'s types to Phase 2 (CONCERNS.md "Tightening adicional de serialize.ts types — Low, diferido"). Out of scope here.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug in plan's verbatim target] `SafeFn<T extends (...args: unknown[]) => unknown>` doesn't typecheck against concrete consumers**

- **Found during:** Task 1 (running `npx tsc --noEmit` after first write)
- **Issue:** The plan's verbatim target code at line 140 of the PLAN (`type SafeFn<T extends (...args: unknown[]) => unknown> = ...`) makes `safe<T extends SafeFn<T>>(fn: T)` fail to typecheck:
  - `src/services/safe.ts(38,39): error TS2344: Type 'T' does not satisfy the constraint '(...args: unknown[]) => unknown'. Type 'SafeFn<T>' is not assignable to type '(...args: unknown[]) => unknown'. Types of parameters 'args' and 'args' are incompatible. Type 'unknown[]' is not assignable to type 'Parameters<T>'.`
  - Root cause: parameter types in `extends` constraints are contravariant. `unknown[]` is the BROADEST possible parameter type, so any function with a NARROWER parameter type (e.g., `(body: SignInBody) => Promise<Auth>`) is NOT assignable to it.
- **Fix:** Changed to `(...args: never[]) => unknown`. This is the canonical TS strict-mode pattern for "accept any callable": `never[]` is the NARROWEST possible parameter type, so every function signature is contravariantly assignable to it. `unknown` return preserves D-21 cero-any compliance.
- **Files modified:** `src/services/safe.ts` (the same file the plan targets — no scope expansion).
- **Commit:** `355d0a5` (squashed into the single Task 1 commit before push, since the plan-bug fix and the rewrite are the same change).

### Acceptance-criteria grep numbers updated

The plan's `<acceptance_criteria>` block listed three grep expectations that contradict the verbatim target code the SAME plan dictates:

- `grep -c "NEXT_NOT_FOUND" src/services/safe.ts` returned 1 (not 0) — because the plan's JSDoc explicitly mentions `NEXT_NOT_FOUND` in prose explaining what was retired. This is intentional and documentary, not a deprecated check.
- `grep -c "unstable_rethrow" src/services/safe.ts` returned 6 (not 2) — because the plan's JSDoc explicitly references `unstable_rethrow` 4 additional times to explain the D-09 override.
- `grep -c "AwaitedResult" src/services/safe.ts` returned 4 (not 3) — because there are 4 actual references (signature, two casts in try/catch).

The **semantic intent** (no deprecated digest CHECK in code paths, single `unstable_rethrow(error)` call, no `isNextNavigationError` helper) is fully satisfied. These grep mismatches are minor documentation-vs-code arithmetic — the JSDoc was a `must_have` in the plan's frontmatter; following both at once was impossible.

## Issues Encountered

- **Plan-verbatim type bug** (described above). Caught immediately by `npx tsc --noEmit` after the first write; fixed in a single edit before committing.
- **No `gsd-sdk` CLI present locally.** `which gsd-sdk` returned not-found; `node ./node_modules/@gsd-build/sdk/dist/cli.js` returned MODULE_NOT_FOUND. The local CLI at `~/.claude/get-shit-done/bin/gsd-tools.cjs` exists and was used for state updates instead. Plan execution itself did not require gsd-sdk runtime calls.
- **Pre-existing lint errors (4 remaining):** `src/modules/session/components/session-provider.tsx:14,16` (`react-hooks/refs`), `src/services/serialize.ts:35` (`any`), `src/services/validate.ts:14` (`any`). All four documented as out-of-scope in Plans 01-01 / 01-02 / 01-03 summaries. `serialize.ts` is explicitly deferred per CONCERNS.md "Tightening adicional de serialize.ts types — diferido". `validate.ts` is queued for Plan 01-05+. `session-provider.tsx` is queued for Phase 6/7 (UI primitives).

## User Setup Required

None — no external service configuration required. `unstable_rethrow` is already exported by the installed Next 16.2.6 (`node_modules/next/dist/client/components/unstable-rethrow.server.d.ts`).

## Next Phase Readiness

- **Wave 3 unblocked.** Plan 01-05 (create-proxy-placeholder) can proceed — its dependency was Wave 2 completion.
- **Phase 8 (Auth) unblocked for `safe()` semantics.** When auth server actions call `notFound()` / `forbidden()` / `unauthorized()` (e.g., a `getOrgMember` query that gates on missing role), `safe()` will now correctly propagate the signal to Next instead of swallowing it into a generic 500. This was previously a hidden landmine.
- **Plan 01-08 smoke check ready to assert this contract.** When `scripts/check-foundations.ts` is created in 01-08, it can include a behavioral assertion: `safe(async () => notFound())()` throws an error whose `digest` starts with `NEXT_HTTP_ERROR_FALLBACK`.
- **No new debt introduced.** `serialize.ts` and `validate.ts` `any` types remain — they were known and pre-existing.

## Verification Output

- `npx tsc --noEmit` → exit 0
- `bun run build` → exit 0 (`✓ Compiled successfully`, all 4 static pages generated)
- `bun lint` → exit 1 (4 pre-existing out-of-scope errors; 3 errors in `safe.ts` eliminated, dropping total from 7 to 4)
- `git diff --stat src/modules/ src/services/serialize.ts src/services/exception.ts src/services/validate.ts` → empty (no consumer or sibling-service changes)
- Behavioral expectation (deferred to Plan 01-08 smoke): `safe(async () => redirect("/x"))()` rethrows a `RedirectError` with digest prefix `NEXT_REDIRECT;...`; `safe(async () => notFound())()` rethrows an `HTTPAccessFallbackError` with digest prefix `NEXT_HTTP_ERROR_FALLBACK;404;...`.

## Self-Check: PASSED

- `src/services/safe.ts` exists and contains `import { unstable_rethrow } from "next/navigation";` at line 1 (verified by Read).
- `grep -c "as any" src/services/safe.ts` returns 0 (D-21 satisfied).
- `grep -c "isNextNavigationError" src/services/safe.ts` returns 0 (helper deleted).
- `grep -c "unstable_rethrow(error)" src/services/safe.ts` returns 1 (single call site in catch).
- `grep -c '^import { unstable_rethrow } from "next/navigation";' src/services/safe.ts` returns 1.
- `grep -c '^export function safe<T extends SafeFn<T>>(fn: T)' src/services/safe.ts` returns 1 (public signature preserved).
- `grep -c '^export type SafeResult<T>' src/services/safe.ts` returns 1 (public type preserved).
- `grep -c '\.\.\.args: never\[\]) => unknown' src/services/safe.ts` returns 1 (D-21 cleanup via the fixed `never[]` constraint).
- Task commit `355d0a5` found via `git log --oneline -5`.
- `npx tsc --noEmit` exits 0; `bun run build` exits 0.
- `git diff --stat src/modules/ src/services/serialize.ts src/services/exception.ts src/services/validate.ts` returns empty.

---
*Phase: 01-foundations-hardening*
*Completed: 2026-05-11*
