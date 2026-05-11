---
phase: 01-foundations-hardening
plan: 05
subsystem: infra-entry-point
tags: [next16, proxy, middleware-rename, file-convention, placeholder]

# Dependency graph
requires:
  - phase: 01-foundations-hardening
    provides: "Plan 01-02 finished the `ExceptionCode`/`DBCollection` enum migration; nothing in this plan needs runtime enums, but the `src/types/global.d.ts` precedent (file convention + AGENTS.md subsection) was followed when documenting `src/proxy.ts`."
  - external: "Next 16.2.6 — `proxy.ts` file convention. Verified verbatim against `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md:215-225` (runtime restriction) and lines 27-39 (named-export primary example). `NextRequest` + `NextResponse` re-exported from `next/server` (confirmed in `node_modules/next/server.d.ts:7-9`)."
provides:
  - "`src/proxy.ts` — Next 16 file convention placeholder. Named export `proxy(_request: NextRequest)` returning `NextResponse.next()`. No-op pass-through; runs for every request (no matcher) on the Node.js runtime (default)."
  - "Anchor point for Phase 3 (i18n locale negotiation: cookie + Accept-Language) and Phase 5 (correlation-id wrapper via `AsyncLocalStorage`) — both can extend the function body without restructuring the file."
  - "AGENTS.md subsection `src/proxy.ts (Next 16 — antes middleware.ts)` documenting: named export rule, `runtime` prohibition, ban on heavy-native imports (`@node-rs/argon2`, `bcrypt`, `sharp`), and Phase 3/5 lifecycle."
affects: [phase-03-internationalization, phase-05-adapters-observability, phase-08-authentication]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Next 16 `src/proxy.ts` file convention: file lives under `src/` (alongside `src/app/`), exports a named `proxy` function, never declares `runtime` (Next 16 throws), Node.js is the default runtime."
    - "Underscore-prefixed parameters (`_request`) signal 'intentionally unused for now' in placeholder primitives — the parameter type is preserved so future phases (3, 5) can use it without changing the signature."
    - "Spanish JSDoc for primitive intent (extending the convention already in `safe.ts`, `serialize.ts`)."

key-files:
  created:
    - "src/proxy.ts (22 lines — 2 imports + 1 JSDoc block + 1 named export function returning `NextResponse.next()`)"
  modified:
    - "AGENTS.md (+13 lines — new subsection inserted between `src/types/global.d.ts` and `## Patrones obligatorios`; no existing content rewritten)"

key-decisions:
  - "Overrode CONTEXT.md D-13. CONTEXT.md decided: 'contenido mínimo: `export const runtime = \"nodejs\";`' — invalid per Next 16 docs (`proxy.md:215-225`: 'Setting the `runtime` config option in Proxy will throw an error'). Plan applied PATTERNS.md Shape A (named export, no `runtime`) as documented in `01-05-create-proxy-placeholder-PLAN.md` line 29 and verified during research. The semantic intent of FOUND-04 ('runtime nodejs') is still satisfied because Node.js is Next 16's proxy default runtime."
  - "Chose Shape A (named export `proxy`) over Shape B (default export). Three reasons: (1) primary example in Next 16 docs uses the named form (`proxy.md:27-39`); (2) repo convention 'Named exports only' allows default exports only for `src/app/page.tsx`/`layout.tsx` — `proxy.ts` is a Next file convention but lives outside `src/app/`; (3) named export is what Phase 3 and Phase 5 can extend cleanly (`proxy.ts` keeps the same export name as it grows)."
  - "Did NOT add `export const config = { matcher: ... }`. Phase 1 wants pass-through for all routes. Phase 3 / Phase 5 will add a matcher if their lookups warrant excluding `_next/static`, `_next/image`, `api/*`, etc. — the decision is theirs, not the placeholder's."
  - "Did NOT introduce a separate `next/server` type re-export indirection. The two-line import block (`import type { NextRequest } from \"next/server\";` + `import { NextResponse } from \"next/server\";`) is the canonical Next 16 idiom (`proxy.md:27-29`), and creating an indirection layer would invent a pattern with no in-repo precedent."

patterns-established:
  - "**`src/proxy.ts` shape (Next 16):** Place file under `src/`. Named export `proxy(request: NextRequest)`. Never declare `runtime`. Return `NextResponse.next()` as the no-op pass-through. Spanish JSDoc documents Phase 3/5 lifecycle. The placeholder above is the canonical reference."
  - "**Underscore-prefix for placeholder params:** when a primitive ships with a typed signature that future phases will use, the parameter keeps its type but is prefixed with `_` to mark 'intentionally unused'. The ESLint config does NOT auto-honor this today (see deferred-items.md) — plan 01-07 will configure `argsIgnorePattern: '^_'`."

requirements-completed: [FOUND-04]

# Metrics
duration: ~10min
completed: 2026-05-11
---

# Phase 01 Plan 05: create-proxy-placeholder Summary

**Created `src/proxy.ts` as a Next 16 file-convention placeholder (named export `proxy`, Node.js default runtime, pass-through `NextResponse.next()`) and documented the convention in AGENTS.md, overriding CONTEXT.md D-13's invalid `export const runtime = "nodejs"` per the Next 16 docs' explicit prohibition.**

## Performance

- **Duration:** ~10 min (2 task commits + this docs commit)
- **Started:** 2026-05-11T01:36Z (approx)
- **Completed:** 2026-05-11T01:47Z (approx)
- **Tasks:** 2 (Task 1: create `src/proxy.ts`; Task 2: document in AGENTS.md)
- **Files created:** 1 (`src/proxy.ts`)
- **Files modified:** 1 (`AGENTS.md`)
- **Files deleted:** 0

## Accomplishments

- **FOUND-04 satisfied.** `src/proxy.ts` exists with the correct Next 16 shape. `bun build` output explicitly shows `ƒ Proxy (Middleware)` — Next 16 detected and registered the proxy route. Zero deprecation warnings about `middleware.ts`. Zero errors about `runtime` config.
- **Two errors pre-empted at file-creation time:**
  - **`export const runtime = "nodejs"`** — Next 16 throws a build error if declared. The placeholder omits it entirely, preventing a foot-gun before any code is written that could trigger it (threat T-01-05-03 mitigated).
  - **Heavy-native imports in proxy bundle** — `@node-rs/argon2`, `bcrypt`, `sharp` etc. would run on every request and tank latency. The placeholder imports nothing beyond `next/server`, and AGENTS.md now prohibits adding any (threat T-01-05-04 mitigated; ASVS L1 V14.1).
- **Override of CONTEXT.md D-13 documented in two places:** the plan's `<objective>` section called out the override against the verbatim Next 16 docs (`proxy.md:215-225`), and this SUMMARY's `key-decisions[0]` records the override permanently. CONTEXT.md remains unedited (decisions are immutable history) — future readers will see "D-13 says X" cross-referenced with "Plan 01-05 overrode X to Y because Z (Next 16 throws)".
- **AGENTS.md flow preserved.** New subsection inserted between `src/types/global.d.ts` and `## Patrones obligatorios` (lines 109-121 of the post-edit file). No existing content was rewritten or deleted (+13 net lines). The natural reading order is now: `src/app/ → src/modules/ → src/services/ → src/constants/ → src/types/global.d.ts → src/proxy.ts → Patrones obligatorios`.
- **Public surface unchanged.** No consumer files modified. `npx tsc --noEmit` exits 0. `bun build` exits 0 with output showing the Proxy route correctly registered.

## Task Commits

1. **Task 1: Create `src/proxy.ts` as Node.js no-op pass-through (named `proxy` export)** — `7d14f98` (`feat(01-05): create src/proxy.ts as Next 16 no-op pass-through`)
2. **Task 2: Document the proxy.ts convention in AGENTS.md** — `ae0bbab` (`docs(01-05): document src/proxy.ts convention in AGENTS.md`)

## Files Created/Modified

| Path | Action | Lines | Notes |
|------|--------|-------|-------|
| `src/proxy.ts` | created | 22 | Named export `proxy(_request: NextRequest)` returning `NextResponse.next()`. Spanish JSDoc documents Phase 3/5 lifecycle and the `runtime` prohibition. No `runtime`, no `config`, no native imports. |
| `AGENTS.md` | modified | +13 / -0 | New subsection `src/proxy.ts (Next 16 — antes middleware.ts)` inserted after the `src/types/global.d.ts` subsection. |

## Verification Evidence

```text
=== 1. proxy.ts shape ===
  file exists: OK
  named export count:           1   (== 1)
  export const runtime count:   0   (== 0)
  export default count:         0   (== 0)
  export const config count:    0   (== 0)
  NextResponse.next() count:    1   (== 1)
  import type NextRequest:      1   (== 1)
  import NextResponse:          1   (== 1)
  argon2/bcrypt mentions:       0   (== 0)
  line count:                  22   (>= 15)

=== 2. no middleware.ts ===
  ! test -f middleware.ts && ! test -f src/middleware.ts  →  OK

=== 3. tsc ===
  npx tsc --noEmit  →  exit 0 (no output)

=== 4. AGENTS.md docs ===
  src/proxy.ts mentions:        1   (>= 1)
  NO exportar `runtime`:        1   (== 1)
  middleware.ts references:     2   (>= 1)  ← in the new subsection header + body
  @node-rs/argon2 mentions:     1   (>= 1)
  line count delta:           +13   (>= 0)

=== 5. bun build ===
  exit 0; output includes:  ƒ Proxy (Middleware)
  stderr scan for 'middleware.ts is deprecated' or 'runtime config option':  none
```

## Deviations from Plan

### Auto-fixed Issues

None — the plan was executed exactly as written. The override of CONTEXT.md D-13 was already baked into the plan's `<objective>` (not a deviation; an intentional planner correction documented in `01-05-create-proxy-placeholder-PLAN.md:29`).

### Deferred Issues

**1. ESLint warning `_request is defined but never used` in `src/proxy.ts:20`**
- **Cause:** `eslint-config-next/typescript` enables `@typescript-eslint/no-unused-vars: 'warn'` without `argsIgnorePattern: '^_'`. The underscore-prefix convention for "intentionally unused" args is therefore not honored by the current lint config.
- **Why deferred:** changing ESLint config is plan 01-07's scope (`01-07-eslint-boundaries-PLAN.md` already owns ESLint config edits for module boundaries).
- **Resolution:** logged to `.planning/phases/01-foundations-hardening/deferred-items.md`. Plan 01-07 should add `argsIgnorePattern: '^_'` (and matching `varsIgnorePattern`) to the rule's options. Once that lands, the warning disappears without touching `src/proxy.ts`.

**2. Pre-existing lint errors (4) in `src/modules/session/components/session-provider.tsx`, `src/services/serialize.ts`, `src/services/validate.ts`**
- **Cause:** Pre-existing; confirmed by isolating my changes — running `bun lint` with `src/proxy.ts` temporarily removed reproduced the same 4 errors and 0 warnings.
- **Why deferred:** out of scope per executor SCOPE BOUNDARY rule (only auto-fix issues caused by the current task).
- **Resolution:** logged to deferred-items.md. Plan 01-08 (foundations-smoke-check) should either fix them or document them as a baseline.

## Threat Surface Scan

No new threat surface introduced beyond what is already in the plan's `<threat_model>`. The two `mitigate`-disposition items (T-01-05-03 `export const runtime`, T-01-05-04 native crypto imports) are satisfied:

- `grep -c 'export const runtime' src/proxy.ts` → 0
- `grep -cE '@node-rs/argon2|argon2|bcrypt' src/proxy.ts` → 0
- AGENTS.md update explicitly prohibits both patterns going forward.

## Self-Check: PASSED

- ✓ `src/proxy.ts` exists (verified with `test -f`)
- ✓ `src/proxy.ts` contains `export function proxy(_request: NextRequest)` (named export form)
- ✓ `src/proxy.ts` does NOT contain `export const runtime`
- ✓ `src/proxy.ts` returns `NextResponse.next()` exactly once
- ✓ `AGENTS.md` documents the new convention (subsection found by `grep 'src/proxy.ts' AGENTS.md`)
- ✓ Commit `7d14f98` exists (`git log --oneline | grep 7d14f98`)
- ✓ Commit `ae0bbab` exists (`git log --oneline | grep ae0bbab`)
- ✓ `npx tsc --noEmit` exits 0
- ✓ `bun build` exits 0 with `ƒ Proxy (Middleware)` in route table, no proxy/middleware/runtime warnings in stderr
