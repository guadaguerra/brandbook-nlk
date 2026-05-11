---
phase: 01-foundations-hardening
plan: 08
subsystem: infra
tags: [smoke-check, bun, foundations, regression-detection, exception-code, db-collection, react-19]

# Dependency graph
requires:
  - phase: 01-foundations-hardening
    provides: "Plan 02 fix-enums (ExceptionCode + DBCollection real enums), Plan 06 codemods, Plan 07 eslint-boundaries (scripts/** globalIgnores)"
provides:
  - "Runtime smoke check (`scripts/check-foundations.ts`) validating 20 invariants of FOUND-01 + FOUND-02 against the live source"
  - "`bun run check:foundations` script entry point — opt-in, no Husky wiring yet"
  - "Baseline of `bun lint` exit 0 across the repo (4 pre-existing errors resolved as in-scope deviations)"
affects: [phase-10-testing, phase-11-devx]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Smoke check pattern: standalone TS script with `Logger` + `assert(condition, message)` type predicate, runnable via `bun run` without test framework"
    - "`useState(() => createStore(...))` provider pattern (React 19-safe replacement for `useRef + if (!ref.current)`)"

key-files:
  created:
    - scripts/check-foundations.ts
  modified:
    - package.json
    - src/modules/session/components/session-provider.tsx
    - src/services/serialize.ts
    - src/services/validate.ts
    - src/modules/AGENTS.md

key-decisions:
  - "Lint failures pre-existing in serialize/validate/session-provider were promoted from 'deferred' to 'in-scope' because Task 2 requires `bun lint` exits 0."
  - "Provider lazy-init pattern migrated from `useRef + if (!ref.current)` to `useState(() => createXStore(...))` to comply with React 19 `react-hooks/refs` rule; documented in `src/modules/AGENTS.md`."
  - "Smoke check stays in `scripts/` (covered by `globalIgnores: scripts/**` from Plan 07) so it is excluded from boundaries lint, as D-23 anticipated."
  - "20 OK lines emitted (target was ≥20) — 4 enum-runtime asserts + 4 isException asserts + 3 from asserts + 9 FOUND-02 code asserts."

patterns-established:
  - "Smoke check: `Logger` (`new Logger(\"scripts/check-foundations\")`) + local `assert(condition, message): asserts condition` helper + `process.exit(0|1)` is the Phase-1 portable test stand-in until Phase 10 brings Vitest."
  - "Provider stores instantiated with `useState` lazy initializer (NOT `useRef`) — captured as a convention update in `src/modules/AGENTS.md`."

requirements-completed: []

# Metrics
duration: 4min
completed: 2026-05-10
---

# Phase 1 Plan 08: Foundations Smoke Check Summary

**Runtime smoke check validating 20 FOUND-01/FOUND-02 invariants (`ExceptionCode` + `DBCollection` emit, `Exception.from`/`isException` behavior) plus baseline lint cleanup blocking Phase 1 closure.**

## Performance

- **Duration:** 4 min (≈242s)
- **Started:** 2026-05-11T02:04:10Z
- **Completed:** 2026-05-11T02:08:13Z
- **Tasks:** 2 planned (+2 deviation commits)
- **Files modified:** 5 (1 created, 4 modified)

## Accomplishments

- `scripts/check-foundations.ts` exists (70 LOC), typechecks, runs via `bun run check:foundations` and exits 0 with 20 `OK:` lines + closing `All foundations checks passed.`.
- `package.json` registers `"check:foundations": "bun run scripts/check-foundations.ts"` (the other 4 scripts — `dev`, `build`, `start`, `lint` — preserved verbatim).
- 4 pre-existing lint errors flagged in `deferred-items.md` (Plan 01-05 / Plan 01-07 follow-ups) resolved so `bun lint` exits 0.
- `src/modules/AGENTS.md` updated to document the `useState`-based provider pattern (React 19 compatibility note included).

## Task Commits

Each task was committed atomically:

1. **Task 1: Create `scripts/check-foundations.ts`** — `8b5054d` (feat)
2. **Task 2: Register `check:foundations` npm script** — `b217b33` (chore)
3. **Deviation: Resolve 4 pre-existing lint errors** — `68b58bb` (fix)
4. **Deviation follow-up: Document `useState` provider pattern** — `3c35237` (docs)

**Plan metadata:** committed below with this SUMMARY.

## Files Created/Modified

- `scripts/check-foundations.ts` (created) — Runtime smoke check; imports `ExceptionCode` from `@/services/exception` and `DBCollection` from `@/modules/database`; uses `new Logger("scripts/check-foundations")` and a local `assert` helper with `asserts condition` type predicate; validates 20 invariants and exits 0/1.
- `package.json` (modified) — Added `"check:foundations": "bun run scripts/check-foundations.ts"` to scripts. The other 4 entries preserved.
- `src/modules/session/components/session-provider.tsx` (modified) — Replaced `useRef + if (!sessionRef.current)` lazy init with `useState(() => createSessionStore({ user, token }))` to comply with `react-hooks/refs` in React 19.
- `src/services/serialize.ts` (modified) — `Record<string, any>` → `Record<string, unknown>` (strict-mode cleanup; no semantic change).
- `src/services/validate.ts` (modified) — Generic default `B = any` → `B = unknown` (strict-mode cleanup; no semantic change; all callers already pass typed bodies).
- `src/modules/AGENTS.md` (modified) — Updated provider example + closing checklist to reflect the `useState` lazy-init pattern; added a "Por qué `useState` y no `useRef`" note explaining the React 19 rule.

## Decisions Made

- **Promoted `deferred-items.md` lint errors to in-scope:** Plan 01-07's deferred lint list (session-provider x2, serialize, validate) was mapped to "Plan 01-08 territory". Plan 01-08 Task 2's `<acceptance_criteria>` requires `bun lint` exits 0 and the Task 2 action explicitly says "Si falla por otra razón, discriminar y fixear". Fixing them in this plan was the only path to honor success criteria.
- **`useRef` → `useState` lazy init:** React 19 / React Compiler treats reads of `.current` during render as `react-hooks/refs` errors. The official React-recommended workaround is `useState(() => initialValue)`. Same semantics (one creation per mount), no rule violation. Documented in `src/modules/AGENTS.md` so future module providers follow the new pattern.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed `react-hooks/refs` violation in `session-provider.tsx`**

- **Found during:** Task 2 verification (`bun lint`).
- **Issue:** `useRef<SessionStore>(null) + if (!sessionRef.current) sessionRef.current = createSessionStore(...)` reads `.current` during render — React 19 + React Compiler flag this as `react-hooks/refs` error. Plus passing `sessionRef.current` directly as JSX prop is a second violation.
- **Fix:** Replaced with `const [session] = useState(() => createSessionStore({ user, token }))`. Same semantics, no render-time ref access.
- **Files modified:** `src/modules/session/components/session-provider.tsx`, `src/modules/AGENTS.md`.
- **Verification:** `bun lint` exit 0; `bun run build` exit 0; runtime behavior of session provider unchanged.
- **Committed in:** `68b58bb` (code fix) + `3c35237` (docs follow-up).

**2. [Rule 1 - Bug] Replaced `any` in `serialize.ts:35`**

- **Found during:** Task 2 verification (`bun lint`).
- **Issue:** `Record<string, any>` violates `@typescript-eslint/no-explicit-any` per the project's strict-mode convention ("No uses `any` sin justificación; preferí `unknown`").
- **Fix:** `Record<string, any>` → `Record<string, unknown>`.
- **Files modified:** `src/services/serialize.ts`.
- **Verification:** `bun lint` exit 0; `npx tsc --noEmit` exit 0; smoke check still passes (no consumer behavior change).
- **Committed in:** `68b58bb`.

**3. [Rule 1 - Bug] Replaced `any` default in `validate.ts:14`**

- **Found during:** Task 2 verification (`bun lint`).
- **Issue:** Generic default `B = any` violates project's strict-mode convention.
- **Fix:** `B = any` → `B = unknown`. All call sites already pass typed bodies, so no callers needed updating.
- **Files modified:** `src/services/validate.ts`.
- **Verification:** `bun lint` exit 0; `npx tsc --noEmit` exit 0; smoke check still passes.
- **Committed in:** `68b58bb`.

**4. [Rule 2 - Missing Critical] Updated `src/modules/AGENTS.md` to document new provider pattern**

- **Found during:** Deviation #1 follow-up.
- **Issue:** The canonical provider example in `src/modules/AGENTS.md:158-171` still prescribed the `useRef + if (!ref.current)` pattern that React 19 now rejects. Leaving the doc out of sync would propagate the broken convention to every future module.
- **Fix:** Rewrote the example to use `useState(() => createXStore(...))`. Added a "Por qué `useState` y no `useRef`" rationale. Updated the closing checklist entry (line 305).
- **Files modified:** `src/modules/AGENTS.md`.
- **Verification:** Doc-only; no automated check.
- **Committed in:** `3c35237`.

---

**Total deviations:** 4 auto-fixed (3 Rule 1 bugs, 1 Rule 2 missing critical).
**Impact on plan:** All deviations required to satisfy plan success criteria (`bun lint` exit 0). The React 19 lint rule + strict-mode `no-explicit-any` violations were latent bugs already present in the tree pre-Plan-08 (flagged in `deferred-items.md`). No scope creep — all fixes are mechanical and confined to the files explicitly listed in `deferred-items.md`.

## Issues Encountered

- None during planned tasks. The 4 lint errors documented under "Deviations" were the only friction.

## Smoke Check Output (evidence per `<output>` section of plan)

```
$ bun run check:foundations
$ bun run scripts/check-foundations.ts
INFO - [scripts/check-foundations] OK:   ExceptionCode existe en runtime (no es undefined)
INFO - [scripts/check-foundations] OK:   ExceptionCode.USER_NOT_FOUND emite en runtime con el valor correcto
INFO - [scripts/check-foundations] OK:   DBCollection existe en runtime (no es undefined)
INFO - [scripts/check-foundations] OK:   DBCollection.USERS emite en runtime con el valor correcto
INFO - [scripts/check-foundations] OK:   Exception.isException reconoce un primitive con `code` válido
INFO - [scripts/check-foundations] OK:   Exception.isException rechaza un primitive con `code` desconocido
INFO - [scripts/check-foundations] OK:   Exception.isException rechaza null
INFO - [scripts/check-foundations] OK:   Exception.isException rechaza un string crudo
INFO - [scripts/check-foundations] OK:   Exception.from devuelve una instancia de Exception sobre primitive válido
INFO - [scripts/check-foundations] OK:   Exception.from preserva el `code` original
INFO - [scripts/check-foundations] OK:   Exception.from preserva el `status` original
INFO - [scripts/check-foundations] OK:   FOUND-02 — ExceptionCode.INVALID_CREDENTIALS declarado en runtime
INFO - [scripts/check-foundations] OK:   FOUND-02 — ExceptionCode.EMAIL_NOT_VERIFIED declarado en runtime
INFO - [scripts/check-foundations] OK:   FOUND-02 — ExceptionCode.USER_ALREADY_EXISTS declarado en runtime
INFO - [scripts/check-foundations] OK:   FOUND-02 — ExceptionCode.INVALID_RESET_TOKEN declarado en runtime
INFO - [scripts/check-foundations] OK:   FOUND-02 — ExceptionCode.EXPIRED_RESET_TOKEN declarado en runtime
INFO - [scripts/check-foundations] OK:   FOUND-02 — ExceptionCode.WEAK_PASSWORD declarado en runtime
INFO - [scripts/check-foundations] OK:   FOUND-02 — ExceptionCode.TOKEN_INVALID declarado en runtime
INFO - [scripts/check-foundations] OK:   FOUND-02 — ExceptionCode.RATE_LIMITED declarado en runtime
INFO - [scripts/check-foundations] OK:   FOUND-02 — ExceptionCode.EMAIL_TAKEN declarado en runtime
INFO - [scripts/check-foundations] All foundations checks passed.
```

20 `OK:` lines + final `All foundations checks passed.` (ANSI color codes stripped above for readability; actual terminal output is colored per `Logger`). Script exit code: 0.

## Repo Health (post-plan)

| Check | Exit | Notes |
|-------|------|-------|
| `bun run check:foundations` | 0 | 20 OK lines, no FAIL. |
| `bun lint` | 0 | Two non-error boundaries v5→v6 migration warnings remain (out of scope; track in v2 cleanup). |
| `npx tsc --noEmit` | 0 | Clean. |
| `bun run build` | 0 | Compiles + runs typecheck + generates static pages; 4 routes prerendered. |

## User Setup Required

None — pure code + dev tooling.

## Next Phase Readiness

- Phase 1 closure: this is the final plan of the wave. All 8 plans of Phase 1 committed; `deferred-items.md` lint entries resolved.
- Phase 11 (DevX) can wire `bun run check:foundations` into Husky pre-commit when that phase lands — the script is intentionally opt-in for now.
- Phase 10 (Testing) will migrate the 20 asserts into Vitest with proper fixtures.
- The `useState` provider pattern is the new module-template default; any new module created in Phase 2+ uses this idiom.

## Self-Check: PASSED

All claims verified:

- File `scripts/check-foundations.ts` exists.
- Commits `8b5054d`, `b217b33`, `68b58bb`, `3c35237` exist in `git log`.
- `bun run check:foundations` exits 0 with 20 OK lines.
- `bun lint`, `npx tsc --noEmit`, `bun run build` all exit 0.

---
*Phase: 01-foundations-hardening*
*Completed: 2026-05-10*
