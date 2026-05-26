---
phase: 03-internationalization-cookie-based-no-url-routing
plan: 07
subsystem: intl
tags: [intl, server-queries, locale, next-headers, safe-wrapper, resolution-chain, infra]

# Dependency graph
requires:
  - phase: 03-internationalization-cookie-based-no-url-routing/01
    provides: src/modules/intl/ module scaffolding + `LOCALE_COOKIE` export in src/constants
  - phase: 03-internationalization-cookie-based-no-url-routing/02
    provides: SUPPORTED_LOCALES tuple, SupportedLocale type, DEFAULT_LOCALE
  - phase: 03-internationalization-cookie-based-no-url-routing/03
    provides: matchAcceptLanguage helper (RFC 4647 lookup matcher)
  - phase: 03-internationalization-cookie-based-no-url-routing/04
    provides: helpers barrel + types/locale.ts re-export (intl module structure)
  - phase: 01-foundation
    provides: safe() wrapper + Logger primitive + boundaries config permitting infra→infra imports
provides:
  - "getUserLocale safe-wrapped query (Phase 3 mock returns null; Phase 8 will populate from authorization())"
  - "getRequestLocale safe-wrapped query (reads LOCALE_COOKIE → falls back to Accept-Language matcher)"
  - "getLocale orchestrator (non-safe-wrapped, non-nullable return: user → cookie → AL → DEFAULT_LOCALE)"
  - "Public re-export from @/modules/intl barrel"
affects:
  - 03-08-next-intl-plugin-wire (src/i18n/request.ts consumes getLocale from getRequestConfig)
  - 03-09-set-locale-action (setLocale persists locale to cookie + user.locale)
  - 03-10-provider-mount-and-augmentation (root layout calls getLocale + getMessages)
  - 08-auth-real (Phase 8 populates getUserLocale body with real session lookup)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Resolution chain orchestrator pattern: a non-safe-wrapped public helper consumes safe-wrapped private helpers and degrades to a non-nullable default. Idiomatic for read-only multi-source lookups where the only failure mode is unrecoverable infra error."
    - "Next 16 async cookies()/headers(): both must be awaited (RESEARCH Pitfall 1). Establishes the pattern for any future infra module that needs request-scoped data."
    - "D-08 defensive degradation: invalid cookie values are logged at warn and fall through — never auto-deleted from a query (cookies().delete is forbidden in queries; only actions/route handlers may mutate)."

key-files:
  created:
    - "src/modules/intl/server/queries.ts — getUserLocale (safe, Phase 3 mock), getRequestLocale (safe, cookie+AL fallback), getLocale (non-safe orchestrator)"
  modified:
    - "src/modules/intl/index.ts — barrel re-exports the three queries for `@/modules/intl` consumers"

key-decisions:
  - "D-03 honored: 4-step resolution order (getUserLocale → cookie → Accept-Language → DEFAULT_LOCALE). Implemented in getLocale, NOT distributed across the helpers — keeps the chain readable in one place."
  - "D-04 honored: getUserLocale Phase 3 mock unconditionally returns null. The Phase 8 integration is captured in a `// TODO Phase 8` comment with the exact authorization() call site so it's a one-line change later."
  - "D-05 honored: getLocale is the single public entry point — getRequestConfig (plan 03-08) consumes it directly, no leaking of the safe-wrapped helpers to the next-intl runtime."
  - "D-08 honored: cookie with unsupported value is ignored and falls through; no cookieStore.delete() call (writes forbidden in queries, plus this preserves the cookie for users who toggle SUPPORTED_LOCALES across deploys)."
  - "RESEARCH A7 honored: getLocale is NOT wrapped in safe(). Rationale — it orchestrates already-safe helpers and returns a non-nullable SupportedLocale. Wrapping it would force callers (getRequestConfig) into the [error, value] tuple shape for no benefit, since the only failure modes (cookies/headers throwing outside request context) are unrecoverable and getRequestConfig is expected to receive a plain string."
  - "Threat T-03-07-01 mitigated: invalid cookie values are filtered by `SUPPORTED_LOCALES.includes(cookieValue)` before being returned as a typed SupportedLocale. The `as SupportedLocale` cast is safe because the includes check narrows the runtime value."
  - "Logger usage: instantiated once at module level (`new Logger(\"intl/queries\")`) AND actually used in the D-08 warn path. Avoids the ESLint no-unused-vars warning while preserving the convention that every server file declares a logger."

requirements-completed: [I18N-01, I18N-02]

# Metrics
duration: ~13min
completed: 2026-05-26
---

# Phase 03 Plan 07: intl-server-queries Summary

**Implemented the locale resolution chain (`getUserLocale` → cookie → `Accept-Language` → `DEFAULT_LOCALE`) as three exports in `src/modules/intl/server/queries.ts`, with the safe-wrapped helpers feeding a non-safe-wrapped `getLocale` orchestrator that returns a non-nullable `SupportedLocale` for direct consumption by next-intl's `getRequestConfig`.**

## Performance

- **Duration:** ~13 minutes
- **Started:** 2026-05-26T00:57:40Z
- **Completed:** 2026-05-26T01:10:06Z
- **Tasks:** 2 (1 file-edit + commit; 1 verification-only smoke)
- **Files modified:** 2 (1 created, 1 barrel updated)

## Accomplishments

- `src/modules/intl/server/queries.ts` exports the three queries with the exact signatures from RESEARCH § Example 1.
- `getUserLocale` is safe-wrapped, Phase 3 mock returns `null`, carries the `// TODO Phase 8` carry-forward note.
- `getRequestLocale` is safe-wrapped: reads `LOCALE_COOKIE` via `await cookies()`, validates against `SUPPORTED_LOCALES`, falls back to `matchAcceptLanguage(header, SUPPORTED_LOCALES)`.
- `getLocale` is a plain `async function` (NOT safe-wrapped — RESEARCH A7) that orchestrates the four-step chain and returns a non-nullable `SupportedLocale`.
- `D-08` invariant verified: an unsupported cookie value is logged at warn and falls through to Accept-Language; no `cookies().delete` call is present (writes are forbidden in queries).
- Barrel `src/modules/intl/index.ts` re-exports the three queries — consumers can `import { getLocale, getUserLocale, getRequestLocale } from "@/modules/intl"`.
- Logger instantiation `new Logger("intl/queries")` follows Phase 1 D-3 naming + is actually used in the D-08 warn path (no lint warnings).
- `npx tsc --noEmit` exits 0 — strict mode passes including the `as readonly string[]` cast for `Array.includes` and the post-narrowed `as SupportedLocale` cast.
- `bun lint` exits 0 — eslint-plugin-boundaries permits the intl→constants import (intl is infra; constants is constants-leaf) and the intl→services import (intl→services allowed).
- `bun run build` exits 0 — the file participates in the production graph cleanly (Turbopack 16.2.6 + Next 16 async `cookies()`/`headers()` resolved).
- Task 2 bun smoke (`import { getUserLocale, getRequestLocale, getLocale }; await getUserLocale()`) confirms the module evaluates without error and Phase 3 mock returns `[null, null]`.

## Task Commits

Each task was committed atomically:

1. **Task 1 + 2 (combined): Create queries.ts + verify smoke** — `7a01f92` (feat) — Task 2 was verification-only; no separate commit.

## Function Signatures (for downstream plans)

```ts
// Safe-wrapped (consumer sees [error, value] tuple)
export const getUserLocale: () => Promise<SafeResult<SupportedLocale | null>>;
export const getRequestLocale: () => Promise<SafeResult<SupportedLocale | null>>;

// Plain async (consumer sees non-nullable value)
export async function getLocale(): Promise<SupportedLocale>;
```

Downstream consumers:
- **Plan 03-08** (`src/i18n/request.ts`): `const locale = await getLocale(); return { locale, messages: ... }`. getRequestConfig contract expects a plain locale string, which is why `getLocale` is the non-safe-wrapped entrypoint.
- **Plan 03-09** (`setLocale` action): after writing the cookie, will optionally check `await authorization()` and update `user.locale` if a session exists. Will NOT consume getLocale (the new locale is the source of truth, not what's currently resolved).
- **Plan 03-10** (root layout): may call `await getLocale()` for `<html lang={locale}>` if next-intl's `getLocale()` from `next-intl/server` doesn't match (it should — that's the whole reason for plugging getRequestConfig).

## Safe-wrapped vs Non-wrapped Rationale (RESEARCH A7)

| Function           | safe()? | Why                                                                                                                                                                |
| ------------------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `getUserLocale`    | yes     | Phase 8 will call `authorization()` (which throws Exception on infra failure). Safe wraps + serializes the eventual response, preserving the project-wide tuple contract. |
| `getRequestLocale` | yes     | `cookies()` / `headers()` can throw if invoked outside a request context (edge-runtime cold start, mistakenly imported from client). Safe catches + masks.        |
| `getLocale`        | NO      | Orchestrates already-safe helpers; returns non-nullable; consumed by next-intl `getRequestConfig` which expects a plain string. Wrapping would force the consumer into tuple-handling for no benefit, and the only "failure" path is "all helpers failed" which already degrades to `DEFAULT_LOCALE`. |

## Phase 8 TODO

Single carry-forward note inside `getUserLocale`:

```ts
// TODO Phase 8: const [err, auth] = await authorization(); if (auth?.user.locale) return auth.user.locale;
```

When Phase 8 lands real auth + populates the `user.locale` field (already declared on `DBUser` in plan 03-06), the body of `getUserLocale` becomes a single conditional read. No changes needed to `getLocale` or `getRequestLocale` — the chain is stable.

## No Exception Throws

`grep -c 'Exception' src/modules/intl/server/queries.ts` returns 0. Queries are read-only; the only failure modes are infra (cookies/headers throwing outside request) and those are handled by `safe()`'s `unstable_rethrow` + masking pipeline. There are no business-error conditions to express as `Exception` codes in this file.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical functionality] Logger declared but originally unused**
- **Found during:** Task 1 (lint pass after first write)
- **Issue:** Verbatim RESEARCH Example 1 shape declares `const logger = new Logger("intl/queries");` without consuming it, triggering the project's `@typescript-eslint/no-unused-vars` warning (eslint.config.mjs:66). The plan invariant requires the logger to exist for consistency, but the template's core value ("convenciones tan claras y replicables") demands clean lint output.
- **Fix:** Added a `logger.warn("unsupported locale in cookie, falling back to Accept-Language", { cookieValue })` call in the `D-08` branch of `getRequestLocale`. This is a real diagnostic worth surfacing — it signals stale cookies from a removed locale or attacker-crafted values (threat T-03-07-01).
- **Files modified:** `src/modules/intl/server/queries.ts`
- **Commit:** `7a01f92`

## Self-Check: PASSED

- `src/modules/intl/server/queries.ts` exists.
- `src/modules/intl/index.ts` re-exports the three queries.
- Commit `7a01f92` is on the branch.
- `npx tsc --noEmit` exits 0.
- `bun lint` exits 0 (no errors; only pre-existing `boundaries/element-types` deprecation warnings in the plugin itself).
- `bun run build` exits 0.
- Task 2 bun smoke prints `OK`.
