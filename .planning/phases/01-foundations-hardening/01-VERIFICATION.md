---
phase: 01-foundations-hardening
verified: 2026-05-10T23:15:00Z
status: passed
score: 6/6 must-haves verified
overrides_applied: 0
re_verification: null
---

# Phase 01: Foundations & Hardening — Verification Report

**Phase Goal:** Toda primitiva server-side se comporta correctamente en runtime y los guardrails (boundaries lint, codemods Next 16, ExceptionCode emit) están en su lugar antes de construir cualquier feature encima.

**Verified:** 2026-05-10T23:15:00Z
**Status:** passed
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Plain primitive `{ code: "USER_NOT_FOUND" }` is correctly classified by `Exception.isException()` and reconstructed by `Exception.from()` preserving the code (regression test for `declare enum` bug) | VERIFIED | `bun run check:foundations` exit 0 with 20 OK lines including: `Exception.isException reconoce un primitive con code válido`, `Exception.from devuelve una instancia de Exception sobre primitive válido`, `Exception.from preserva el code original` (status: 404 preserved). `grep -rn 'declare enum' src/` returns 0. `src/services/exception.ts:1-24` declares real `export enum ExceptionCode` co-located with class. |
| 2 | All 9 new codes (`INVALID_CREDENTIALS`, `EMAIL_NOT_VERIFIED`, `USER_ALREADY_EXISTS`, `INVALID_RESET_TOKEN`, `EXPIRED_RESET_TOKEN`, `WEAK_PASSWORD`, `TOKEN_INVALID`, `RATE_LIMITED`, `EMAIL_TAKEN`) usable in `new Exception(...)` without type errors | VERIFIED | `src/services/exception.ts:15-23` declares all 9 codes (lines verified). Smoke check confirms each emits at runtime (9 FOUND-02 OK lines). `npx tsc --noEmit` exit 0; constructor accepts `ExceptionCode \| keyof typeof ExceptionCode` so string-literal call sites also typecheck. |
| 3 | `bun build` finishes with no Next 16 deprecation warnings about sync access to `cookies()`, `headers()`, `params`, `searchParams` | VERIFIED | `bun run build` exit 0. Build output: `✓ Compiled successfully in 1861ms`, `Finished TypeScript in 1159ms`, route table shows `ƒ Proxy (Middleware)`. Stderr contains no deprecation warnings. D-16 manual sweep `grep -rn -E '(cookies\(\)\|headers\(\)\|searchParams\.\|params\.)' src/ \| grep -v await` returns 0 matches. |
| 4 | `src/proxy.ts` exists as a Node-only proxy WITHOUT `export const runtime`; rename `enviroments → environments` complete | VERIFIED | `src/proxy.ts` exists (22 lines). `grep -n 'export const runtime' src/proxy.ts` returns 0 (D-13 override applied correctly per Next 16 docs which throw on `runtime` in proxy files). `grep -rn 'enviroments' src/` returns 0; `src/constants/environments.ts` exists and is imported by `src/constants/index.ts` and `src/services/validate.ts`. No legacy `middleware.ts` exists at root or in src/. Build output confirms `ƒ Proxy (Middleware)` registered. |
| 5 | `bun lint` blocks (fails) when a domain module imports another domain module | VERIFIED | Synthetic test executed: created `src/modules/tasks/index.ts` importing from `@/modules/projects` (both domain). `bun lint` exited 1 with: `error  There is no rule allowing dependencies from elements of type "domain" to elements of type "domain"  boundaries/element-types`. After cleanup, `bun lint` exits 0. `eslint.config.mjs` declares all 6 categories (infra, domain, services, app, constants, types) with 7 infra patterns BEFORE the domain catch-all (correct first-match-wins order). |
| 6 | `safe()` propagates `redirect()` and `notFound()` — covers BOTH `NEXT_REDIRECT` and `NEXT_HTTP_ERROR_FALLBACK` digests for Next 16 | VERIFIED | `src/services/safe.ts:1` imports `unstable_rethrow` from `next/navigation` (public API). `src/services/safe.ts:47` calls `unstable_rethrow(error)` at the top of catch. Verified Next 16 source: `unstable_rethrow` invokes `isNextRouterError` which is `isRedirectError \|\| isHTTPAccessFallbackError` — both `NEXT_REDIRECT` and `NEXT_HTTP_ERROR_FALLBACK` digests are covered. Zero `as any` casts in safe.ts (`grep -c 'as any' src/services/safe.ts` returns 0). |

**Score:** 6/6 truths verified

---

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/services/exception.ts` | Real `export enum ExceptionCode` with 19 members co-located with Exception class | VERIFIED | 19 members verified (10 original + 9 new). Constructor signature preserved (`ExceptionCode \| keyof typeof ExceptionCode`). `Exception.from`, `Exception.isException`, `toJSON`, `toString` all present. |
| `src/services/safe.ts` | `unstable_rethrow` from `next/navigation`; zero `any`; `SafeFn<T>` typed | VERIFIED | Single `unstable_rethrow(error)` call at top of catch. `SafeFn<T extends (...args: never[]) => unknown>` (canonical strict-mode pattern). Zero `as any`. Public API `safe<T extends SafeFn<T>>(fn: T)` and `SafeResult<T>` preserved. |
| `src/types/global.d.ts` | Empty placeholder with JSDoc, NO `declare enum` | VERIFIED | File contains `export {}` + Spanish JSDoc documenting the retirement. `grep -rn 'declare enum' src/` returns 0. |
| `src/constants/environments.ts` | Renamed from `enviroments.ts`; declares MONGODB_URI, SESSION_SECRET, EMAIL_DRIVER, UPLOAD_DRIVER, THEME_STORAGE | VERIFIED | File exists with all 7 exports (NODE_ENV, APP_NAME + 5 new stubs). Old `enviroments.ts` gone; 0 references in src/. |
| `src/modules/database/index.ts` | Real `export enum DBCollection { USERS = "users" }` co-located | VERIFIED | Enum present at lines 3-5; `db` registry preserved. Smoke check confirms `DBCollection.USERS === "users"` at runtime. |
| `src/proxy.ts` | Named `proxy(_request: NextRequest)` returning `NextResponse.next()`; no `export const runtime` | VERIFIED | All requirements met. Spanish JSDoc documents Phase 3/5 lifecycle. No heavy native imports (`argon2/bcrypt/sharp` count = 0). |
| `eslint.config.mjs` | `boundaries` plugin with 6 categories, deny rules per D-19, `argsIgnorePattern: '^_'`, `scripts/**` in globalIgnores | VERIFIED | All 6 categories declared (infra/domain/services/app/constants/types). 7 infra patterns before domain catch-all. `boundaries/element-types` rule with `default: "disallow"` and from→allow tuples matching D-19 exactly. `argsIgnorePattern: "^_"` rule block present. `scripts/**` in globalIgnores. |
| `scripts/check-foundations.ts` | Smoke check script with 4+ asserts | VERIFIED | 70-line script with 20 invariants (4 enum-runtime + 4 isException + 3 from + 9 FOUND-02). `package.json` registers `check:foundations` script. |
| `package.json` | `eslint-plugin-boundaries` devDep, `check:foundations` script, pinned versions intact | VERIFIED | `eslint-plugin-boundaries: ^6.0.2` present. `check:foundations` script present. `next: 16.2.6`, `react: 19.2.4`, `react-dom: 19.2.4` pins intact. |

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|----|--------|---------|
| `src/services/safe.ts` | `next/navigation` | `import { unstable_rethrow }` | WIRED | Import on line 1; single call on line 47. |
| `src/services/safe.ts` | `./exception` | `import { Exception, ExceptionPrimitive }` | WIRED | Line 2; used in `Exception.from(error)` and `ExceptionPrimitive` in `SafeResult`. |
| `src/services/validate.ts` | `src/constants/environments` | `import { NODE_ENV }` | WIRED | Confirmed by grep; rename applied successfully. |
| `src/constants/index.ts` | `./environments` | `import { APP_NAME }` | WIRED | Relative import preserved per CONVENTIONS.md. |
| `src/modules/session/server/actions.ts` | `@/services/exception`, `@/services/safe`, `@/modules/database`, `@/constants` | imports | WIRED | All 4 imports resolve correctly; `npx tsc --noEmit` exit 0; build succeeds. |
| `scripts/check-foundations.ts` | `@/services/exception`, `@/modules/database`, `@/services/logger` | imports | WIRED | All resolve; `bun run check:foundations` exits 0 with 20 OK lines. |
| `eslint.config.mjs` | `eslint-plugin-boundaries` | `import boundaries from "eslint-plugin-boundaries"` | WIRED | Import on line 4; configured in flat-config block at lines 9-58. Synthetic violation test confirmed rule fires. |

---

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| `Exception.isException({ code: "USER_NOT_FOUND" })` returns true (FOUND-01 regression) | `bun run check:foundations` | Exit 0 with `OK: Exception.isException reconoce un primitive con code válido` | PASS |
| `Exception.from({ code: "USER_NOT_FOUND", status: 404 })` reconstructs with code+status preserved | `bun run check:foundations` | Exit 0 with `OK: Exception.from preserva el code original` + `status` original | PASS |
| `ExceptionCode.USER_NOT_FOUND === "USER_NOT_FOUND"` at runtime | `bun run check:foundations` | Exit 0 with `OK: ExceptionCode.USER_NOT_FOUND emite en runtime con el valor correcto` | PASS |
| `DBCollection.USERS === "users"` at runtime | `bun run check:foundations` | Exit 0 with `OK: DBCollection.USERS emite en runtime con el valor correcto` | PASS |
| All 9 FOUND-02 codes emit at runtime | `bun run check:foundations` | 9 OK lines, one per new code | PASS |
| Next.js build registers proxy without deprecation | `bun run build` | Exit 0; output `ƒ Proxy (Middleware)`; no async-API or middleware warnings in stderr | PASS |
| TypeScript strict mode passes | `npx tsc --noEmit` | Exit 0 (no output) | PASS |
| ESLint passes (only 2 known plugin v5→v6 migration warnings) | `bun lint` | Exit 0; only deprecation warnings from plugin itself | PASS |
| Boundary rule blocks domain → domain | Synthetic test (tasks importing projects) | `bun lint` exit 1 with `boundaries/element-types` error; cleanup restored | PASS |
| No sync `cookies()/headers()/params/searchParams` access | `grep -rn -E "(cookies\(\)\|headers\(\)\|searchParams\.\|params\.)" src/ \| grep -v await` | 0 matches | PASS |
| No `process.env` outside environments.ts | `grep -rn 'process.env' src/ \| grep -v environments.ts` | 0 matches | PASS |
| No legacy `enviroments` typo | `grep -rn 'enviroments' src/` | 0 matches | PASS |
| No `middleware.ts` (only `proxy.ts`) | `ls middleware.ts src/middleware.ts` | Both not found | PASS |

---

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|------------|-------------|-------------|--------|----------|
| FOUND-01 | 01-02-fix-enums | `ExceptionCode` real enum, emits runtime; `Exception.isException/.from` classify correctly | SATISFIED | `src/services/exception.ts` real `export enum`; smoke check confirms `Exception.isException({code:...})` returns true; `Exception.from({code,status})` preserves both. REQUIREMENTS.md marks complete. |
| FOUND-02 | 01-02-fix-enums | 9 new codes added to ExceptionCode | SATISFIED | All 9 codes present in `src/services/exception.ts:15-23`; smoke check verifies each emits at runtime. |
| FOUND-03 | 01-01-rename-environments | Rename `enviroments → environments`, all imports work | SATISFIED | File renamed via `git mv` (history preserved); 2 importers updated; 0 `enviroments` matches in src/; build green. |
| FOUND-04 | 01-05-create-proxy-placeholder | `src/proxy.ts` exists for Next 16 (runtime nodejs default) | SATISFIED | File exists; `proxy(_request)` named export; Node.js default runtime (NO `export const runtime` per Next 16 docs); build registers `ƒ Proxy (Middleware)`. The REQUIREMENTS.md text "runtime nodejs" is satisfied by Next 16's default — explicit declaration would throw. |
| FOUND-05 | 01-06-next16-codemods | All `cookies()`/`headers()`/`params`/`searchParams` `await`-ed; build has no Next 16 deprecation warnings | SATISFIED | Both codemods ran (audit-trail commits `90d28b5`, `dd99ea4`); D-16 sweep returns 0 sync accesses; `bun run build` has no async-API warnings. |
| FOUND-06 | 01-07-eslint-boundaries | `eslint-plugin-boundaries` configured; blocks cross-domain imports | SATISFIED | Plugin v6.0.2 installed; 6 categories + deny rules per D-19; synthetic violation test confirms `bun lint` fails on `domain → domain`. |
| FOUND-07 | 01-04-fix-safe-ts | `safe.ts` propagates redirect/notFound without swallowing (correct digest check) | SATISFIED | `unstable_rethrow` covers both `NEXT_REDIRECT` and `NEXT_HTTP_ERROR_FALLBACK` (the Next 16 digest, replacing the broken pre-fix `NEXT_NOT_FOUND` check); zero `as any`. |

**Coverage:** 7/7 requirements satisfied. Zero orphans (all FOUND-IDs in REQUIREMENTS.md mapped to plans; all plans declared their FOUND-IDs in frontmatter).

---

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| (eslint config) | n/a | Two deprecation warnings from `eslint-plugin-boundaries` v6: `boundaries/element-types` was renamed to `boundaries/dependencies`; legacy selector syntax | Info | Cosmetic only — the deprecated rule name is still fully functional in v6; rule fires correctly (synthetic violation test passes). Logged in `deferred-items.md` as "Outstanding (deferred to v2)" — explicitly out of scope for Phase 1. No behavioral impact. |

No blocker or warning-level anti-patterns. No TODOs/FIXMEs/placeholders in modified source files. No empty handlers, no `console.log`-only implementations, no hardcoded empty data flowing to rendering, no `any` types in `safe.ts`/`exception.ts`/`validate.ts`/`serialize.ts`.

---

### Data-Flow Trace (Level 4)

N/A for this phase. Phase 1 produces primitives (`Exception`, `safe()`, enums, env-var stubs, lint config, proxy placeholder) — no dynamic data-rendering artifacts. The smoke check script (`scripts/check-foundations.ts`) IS the data-flow trace: it asserts at runtime that the primitives produce the correct values (`ExceptionCode.USER_NOT_FOUND === "USER_NOT_FOUND"`, `DBCollection.USERS === "users"`, `Exception.from` preserves `code`/`status`). All 20 asserts pass.

---

### Human Verification Required

None. All must-haves verified programmatically via:
- `bun run check:foundations` (runtime smoke check — 20 invariants pass)
- `npx tsc --noEmit` (TypeScript strict mode exit 0)
- `bun lint` (ESLint exit 0)
- `bun run build` (Next.js build exit 0, no Next 16 deprecation warnings)
- Synthetic boundary-violation test (confirmed lint blocks `domain → domain`)
- Grep audits (zero `declare enum`, zero `enviroments`, zero `process.env` outside environments.ts, zero `as any` in safe.ts, zero sync `cookies()/headers()` access)

Phase 1 is a primitives/guardrails phase — no UI, no runtime behavior that requires manual visual or UX testing. The runtime smoke check (D-22) is the agreed-upon Phase 1 acceptance harness, and it passes with 20/20 OKs.

---

### Gaps Summary

No gaps. Phase 1 goal is fully achieved:

1. **Primitives behave correctly at runtime.** The `declare enum` bug is fixed (`ExceptionCode` and `DBCollection` are real co-located enums that emit at runtime). `Exception.isException()`/`Exception.from()` correctly classify and reconstruct serialized error primitives. `safe()` uses `unstable_rethrow` to propagate BOTH `redirect()` (digest `NEXT_REDIRECT`) AND `notFound()/forbidden()/unauthorized()` (digest `NEXT_HTTP_ERROR_FALLBACK`, the Next 16 replacement for the broken `NEXT_NOT_FOUND` check).

2. **Guardrails are in place.** `eslint-plugin-boundaries` blocks `domain → domain` cross-imports (verified with synthetic violation). The Next 16 codemods (`next-async-request-api`, `middleware-to-proxy`) ran cleanly and committed an audit trail; D-16 manual sweep confirms zero sync API access. `ExceptionCode` emits at runtime so future call sites can safely use both string-literal and enum-member shapes.

3. **Renames/declarations expected by downstream phases are present.** `src/constants/environments.ts` (corrected typo) holds the 5 new env-var stubs (`MONGODB_URI`, `SESSION_SECRET`, `EMAIL_DRIVER`, `UPLOAD_DRIVER`, `THEME_STORAGE`). `src/proxy.ts` is the Next 16 proxy entry point ready to host i18n (Phase 3) and correlation-id (Phase 5) logic. The smoke check script is registered (`bun run check:foundations`) and can be wired to Husky in Phase 11.

4. **Conventions updated.** `AGENTS.md` retires the "ambient enums sin import" rule (now: explicit imports from co-located files); documents `src/proxy.ts` shape and prohibitions (no `runtime`, no heavy native imports); documents the machine-side boundary enforcement; documents the `useState`-lazy-init provider pattern (React 19 compatibility). `CLAUDE.md` mirrors all 7 updated occurrences.

The 2 remaining ESLint warnings are plugin-internal v5→v6 migration deprecations explicitly logged as v2 cleanup in `deferred-items.md` — no behavioral impact, rule still fires correctly, build is green.

Phase 1 is closed and ready to unblock all downstream phases (Phase 2 Mongoose, Phase 3 i18n, Phase 4 theming, Phase 5 adapters, Phase 8 auth).

---

_Verified: 2026-05-10T23:15:00Z_
_Verifier: Claude (gsd-verifier)_
