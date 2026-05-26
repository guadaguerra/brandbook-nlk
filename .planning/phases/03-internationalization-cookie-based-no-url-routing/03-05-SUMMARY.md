---
phase: 03-internationalization-cookie-based-no-url-routing
plan: 05
subsystem: infra
tags: [zod, validation, exception, i18n, services]

# Dependency graph
requires:
  - phase: 01-foundations-and-hardening
    provides: "ExceptionCode enum + Exception class with arbitrary details Record<string, unknown>"
  - phase: 02-database-mongoose
    provides: "no direct dep; phase 2 untouched by shape change"
provides:
  - "validate() returns Exception.details.fields: Record<string, string> (was params: [[path, msg], ...])"
  - "dot-notation path keys via issue.path.map(String).join('.') (supports nested array elements: items.0.name)"
  - "first-wins policy for duplicate paths (zod schema-order — required wins over min_length)"
  - "catch-fallback semantic separation: details.error (parser fault) vs details.fields (validation issue)"
affects: ["phase-07-forms-and-form-fields", "phase-08-authentication"]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Server returns i18n keys flat — frontend translates via useTranslations() (D-13 boundary preserved)"
    - "First-wins per-path message dictionary (D-46)"
    - "details.error string for parser/internal faults — distinct from details.fields for validation"

key-files:
  created: []
  modified:
    - "src/services/validate.ts"

key-decisions:
  - "Shape: Record<string, string> flat dictionary (D-14) — Phase 7 FormStore consumes directly without unwrap"
  - "Path key flattening: dot-notation (D-46) — items.0.name encodes nested arrays without delimiter ambiguity"
  - "First-wins (D-46): zod emits issues in schema order; first per-path is the most actionable (required before min_length)"
  - "Catch-fallback uses details.error (String(error)) not details.fields — semantic separation so consumers can distinguish parser fault from validation issue"
  - "Boundary preserved: zero new imports — services/validate.ts still imports only from constants/services/zod (D-13 — no @/modules/intl)"

patterns-established:
  - "Validation error shape: { fields: Record<string, string> } where values are i18n keys (auth.email.required), keys are dot-paths (email, items.0.name)"
  - "Parser-fault error shape: { error: string } — emitted only by catch branch when safeParseAsync itself throws"

requirements-completed: [I18N-03]

# Metrics
duration: 3min
completed: 2026-05-25
---

# Phase 03 Plan 05: validate() Shape Refactor Summary

**`validate()` now emits `Exception.details.fields: Record<string, string>` (dot-notation keys, first-wins policy) instead of `details.params: [[path, msg], ...]` tuples — unblocks Phase 7 FormStore field-error routing without changing any callers.**

## Performance

- **Duration:** ~3 min
- **Started:** 2026-05-26T00:27:56Z
- **Completed:** 2026-05-26T00:30:18Z
- **Tasks:** 3 (1 audit + 1 refactor + 1 smoke)
- **Files modified:** 1 (`src/services/validate.ts`)

## Accomplishments

- `src/services/validate.ts` rewritten with new shape — old `issues.map(...)` tuple construction replaced with first-wins `for...of` builder producing flat `Record<string, string>`.
- Catch-fallback semantically separated: parser-fault errors now use `details.error: string`, distinct from validation-issue `details.fields`.
- Boundary check confirmed: zero new imports (still 4: NODE_ENV, Logger, z, Exception). `services -> modules` boundary preserved.
- Runtime smoke confirms three independent shape guarantees: simple field path, nested array element (`items.0.name`), first-wins per-path.

## Task Commits

Each task was committed atomically (Task 1 was read-only audit, no commit):

1. **Task 1: Audit zero callers of details.params** — no commit (read-only verification: `grep` returned only the self-reference in `validate.ts:23`, confirming zero external consumers)
2. **Task 2: Refactor validate.ts emit details.fields + catch fallback details.error** — `7024f13` (refactor)
3. **Task 3: Smoke-test the new shape end-to-end** — no commit (runtime verification only; bun -e script proved (a) details.fields exists, (b) details.params absent, (c) dot-notation works for `items.0.name`, (d) first-wins ordering verified separately)

**Plan metadata:** TBD (final commit after this SUMMARY + STATE/ROADMAP/REQUIREMENTS updates)

## Files Created/Modified

- `src/services/validate.ts` — Shape refactored: `if (validated.error)` branch now builds `fields: Record<string, string>` via first-wins for-loop with dot-notation keys; catch branch now uses `{ error: String(error) }` instead of `{ params: error }`. Dev-warn line updated to log `error.details?.fields`. Same 4 imports, same signature, same return tuple shape, same Exception code/status.

## Audit Result (Task 1)

```
$ grep -rn 'details\.params\|details?.params' src/ --include='*.ts' --include='*.tsx'
src/services/validate.ts:23:			if (NODE_ENV === "development") logger.warn(validate.name, error.details?.params);
```

Only the self-reference in `validate.ts:23` (now removed by Task 2). Zero external callers of the old shape — refactor was safe. Confirms planning-time audit (2026-05-25) is still accurate at execution time.

## Shape Examples (Task 3 Smoke)

**Empty body** → `validate(Schema, {})`:

```ts
err.code === "INVALID_REQUEST_BODY"
err.status === 400
err.details.fields === { email: "auth.email.required" }
err.details.params === undefined  // old shape gone
```

**Nested array element** → `validate(Schema, { email: "x", items: [{ name: "" }] })`:

```ts
err.details.fields === { "items.0.name": "item.name.required" }
```

**First-wins** → `validate(Schema, { password: "abc" })` against `z.string().min(8, 'auth.password.min').regex(/[A-Z]/, 'auth.password.upper')`:

```ts
err.details.fields === { password: "auth.password.min" }   // first issue (min) wins over second (regex)
```

## Decisions Made

None new — all decisions inherited from planning (D-13 services boundary, D-14 flat shape, D-46 dot-notation + first-wins). Plan executed exactly as specified.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 — Smoke test schema correction] Smoke schema's `.min(1, 'i18n-key')` did not produce the expected i18n key for undefined values**

- **Found during:** Task 3 (smoke test execution)
- **Issue:** The plan's smoke test used `z.string().min(1, 'auth.email.required')`. When the property is `undefined`, zod 4 emits a default "Invalid input: expected string, received undefined" issue (the type-mismatch fires before `.min` even runs). The smoke assertion `fields.email !== 'auth.email.required'` therefore failed on the first run. This is a plan-side smoke-script typo, NOT a defect in the refactor — the new shape works correctly. Mirrors the canonical session validator pattern (`src/modules/session/server/validator.ts` uses `z.email("auth.email.required")` where the i18n key is bound to the type, not just `.min`).
- **Fix:** Re-ran the smoke with `z.string({ error: "auth.email.required" }).min(1, "auth.email.required")` (and `z.string({ error: "item.name.required" }).min(1, "item.name.required")` for the nested case) so the key surfaces for both missing-field and empty-string cases. Smoke output then matched expectations:
  ```
  validate.ts refactor smoke OK { email: "auth.email.required" } { "items.0.name": "item.name.required" }
  ```
- **Files modified:** None (Task 3 is runtime verification only; no source file changes).
- **Verification:** All four smoke assertions passed (code, status, fields shape, params absent, dot-notation, first-wins).
- **Committed in:** N/A (verification-only task; no commit).

---

**Total deviations:** 1 auto-fixed (smoke-script schema adjustment to match real consumer pattern).
**Impact on plan:** Zero scope impact — the refactor itself executed exactly as planned. The smoke deviation is documentation of an inline plan-side typo and confirms the refactor works correctly across all three intended cases (simple field, nested array, first-wins).

## Issues Encountered

None. tsc/lint/build/check:foundations all exited 0 on first run.

## User Setup Required

None — pure code refactor, no env vars or external services touched.

## Threat Surface Scan

No new threat surface introduced. The threat register in the plan (T-03-05-01 through T-03-05-04) was honored verbatim — boundary preservation (T-03-05-04) is enforced by `eslint-plugin-boundaries` (lint passed) and re-verified via grep (`grep -c 'from "@/modules' src/services/validate.ts` returns 0).

## Next Phase Readiness

- **Phase 7 (Forms)** can now consume `Exception.details.fields` directly in `FormStore` — the bridge from server validation error → field-level UI message resolves cleanly via single `Object.entries(fields)` iteration.
- **Phase 3 plans 03-08 / 03-09 / 03-10** (next-intl wire + setLocale + provider mount) are unblocked from this side.
- The smoke check extension scheduled for plan 03-11 will lift the Task 3 assertions into `scripts/check-foundations.ts` so the shape stays pinned for the rest of the milestone.

## Self-Check: PASSED

Verified after writing this SUMMARY:

- `src/services/validate.ts` exists and contains `fields: Record<string, string>` ✓
- `src/services/validate.ts` contains `path.map(String).join(".")` ✓
- `src/services/validate.ts` contains `{ error: String(error) }` ✓
- `grep -c '{ params:' src/services/validate.ts` returns 0 ✓
- `grep -c 'from "@/modules' src/services/validate.ts` returns 0 ✓
- `grep -c '^import' src/services/validate.ts` returns 4 ✓
- Commit `7024f13` exists in `git log` ✓
- `npx tsc --noEmit` exits 0 ✓
- `bun lint` exits 0 (boundaries plugin: services → modules check passed) ✓
- `bun build` exits 0 ✓
- `bun run check:foundations` exits 0 (no regression — Phase 2 assertions still pass) ✓
- Repo-wide `grep -rn 'details\.params\|details?.params' src/` returns 0 matches ✓

---
*Phase: 03-internationalization-cookie-based-no-url-routing*
*Completed: 2026-05-25*
