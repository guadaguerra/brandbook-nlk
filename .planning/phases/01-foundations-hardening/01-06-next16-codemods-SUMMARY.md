---
phase: 01-foundations-hardening
plan: 06
subsystem: infra
tags: [next16, codemod, migration, audit-trail]

# Dependency graph
requires:
  - phase: 01-foundations-hardening
    provides: "src/proxy.ts (Plan 05 — must survive codemod 2)"
  - phase: 01-foundations-hardening
    provides: "rename enviroments → environments (Plan 01 — must not regress)"
provides:
  - "Audit trail: two dedicated codemod commits prove Next 16 transforms were applied at this SHA."
  - "Verified baseline: zero sync `cookies()`/`headers()`/`params`/`searchParams` accesses in `src/`."
  - "Verified pin preservation: `next: \"16.2.6\"` and `react: \"19.2.4\"` untouched."
  - "Verified `src/proxy.ts` survival post-`middleware-to-proxy` codemod."
affects: [02-database-mongoose, 03-i18n, all-future-feature-phases-using-cookies-headers-params]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Codemod-as-baseline: run official transforms even when zero changes expected, to lock the audit trail and catch regressions in future code."
    - "Version-pinned upgrade invocation: `@next/codemod upgrade <currentVersion>` to honor PROJECT.md `versiones congeladas en este v1`."

key-files:
  created: []
  modified: []

key-decisions:
  - "Invocation of `upgrade` codemod corrected: pinned to current version (16.2.6) instead of default `minor` — preserves version pin per CLAUDE.md."
  - "Added `middleware-to-proxy` codemod as the second canonical Next 16 transform (covers PITFALLS.md Pitfall 6), since `upgrade` is a Next.js version-upgrade tool (not a code transform) and would be redundant when already on target version."
  - "Both codemods committed as empty (`--allow-empty`) commits — they ran cleanly with zero modifications. Empty commits preserve the audit trail without polluting diffs."

patterns-established:
  - "Pattern: For each Next-version-bump phase in the future, run `npx @next/codemod@latest upgrade <pinnedVersion>` to verify the codebase is on-target without triggering interactive prompts."
  - "Pattern: After codemods, run manual sweep `grep -rn 'cookies()|headers()|searchParams.|params.' src/ | grep -v await` to catch any access the codemod missed (D-16)."

requirements-completed: [FOUND-05]

# Metrics
duration: 3min
completed: 2026-05-11
---

# Phase 01 Plan 06: Next 16 Codemods Summary

**Two official Next 16 codemods executed against the codebase (`next-async-request-api` + `upgrade` pinned to 16.2.6), with `middleware-to-proxy` added as a guardrail to verify `src/proxy.ts` survives. Zero file modifications, two dedicated audit-trail commits.**

## Performance

- **Duration:** 3 min
- **Started:** 2026-05-11T01:57:51Z
- **Completed:** 2026-05-11T02:00:29Z
- **Tasks:** 2
- **Files modified:** 0 (both codemods were no-ops — expected given pre-codemod sweep was already empty)

## Accomplishments

- Ran `npx @next/codemod@latest next-async-request-api .` — processed 27 source files, 0 modifications. Codebase has no `cookies()`/`headers()`/`params`/`searchParams` call sites yet, so the codemod had nothing to transform. Audit trail established for future code that does use these APIs.
- Ran `npx @next/codemod@latest upgrade 16.2.6` — confirmed "Current Next.js version is already on the target version v16.2.6". Zero version bumps, zero file modifications. Honors PROJECT.md version pin.
- Ran `npx @next/codemod@latest middleware-to-proxy .` (additional Next 16 transform from PITFALLS.md Pitfall 6) — processed 27 files, 0 modifications. `src/proxy.ts` (from Plan 05) survived intact with the canonical `export function proxy(_request: NextRequest)` signature. No `middleware.ts` was created.
- D-16 manual sweep returned 0 hits for non-`await`-ed sync API access in `src/`.
- `bun build` exits 0 with **zero** Next 16 async-API or middleware deprecation warnings.
- `npx tsc --noEmit` exits 0.

## Task Commits

Each task committed atomically:

1. **Task 1: Run `next-async-request-api` codemod** — `90d28b5` (chore, empty commit, no changes)
2. **Task 2: Run `upgrade` codemod (+ `middleware-to-proxy` survival check)** — `dd99ea4` (chore, empty commit, no changes)

**Plan metadata (this SUMMARY + STATE/ROADMAP updates):** _committed below_

## Files Created/Modified

None. Both codemods made zero file modifications. This is the expected outcome given:

1. The codebase has no `cookies()`/`headers()`/`params`/`searchParams` call sites yet (verified by pre-codemod grep).
2. `src/proxy.ts` was already manually created in Plan 05 with the correct shape — `middleware-to-proxy` had nothing to rename.
3. `next: "16.2.6"` is already on target — `upgrade 16.2.6` is a no-op.

## Decisions Made

- **Pinned `upgrade` invocation to `16.2.6` instead of plan's `.` argument.** The plan documented `npx @next/codemod@latest upgrade .` but `upgrade` is a sub-command that interprets its positional argument as a version revision (not a path). Default is `minor` — which would prompt to bump 16.2.6 → 16.3.x and violate the project's "versiones congeladas en este v1" rule (CLAUDE.md). Pinning to current version (`16.2.6`) preserves the audit trail without triggering version churn or interactive prompts.
- **Added `middleware-to-proxy` codemod as a third invocation.** The plan's intent (per `<context>` + D-15 + PITFALLS Pitfall 6) was to run all Next-16-specific transforms relevant to this codebase. With `upgrade` being a non-applicable version-bump tool when on-target, `middleware-to-proxy` is the canonical second Next 16 codemod that verifies our `src/proxy.ts` (Plan 05) survives untouched. Bundled into the same Task 2 commit (`chore(01-06): run @next/codemod upgrade`) since both share the same audit intent.
- **Both task commits use `--allow-empty`.** Zero modifications were expected — the value of the commits is the audit-trail evidence that the codemods ran at this SHA, not the diff.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 — Blocking] Corrected `upgrade` codemod invocation to honor version pin**

- **Found during:** Task 2 (run upgrade codemod)
- **Issue:** Plan documented `npx @next/codemod@latest upgrade .`, which fails with `"Invalid revision provided: '.'"`. `upgrade` is a sub-command of `@next/codemod` that takes a Next.js version revision (e.g. `patch`, `minor`, `16.2.6`) as its argument — not a path. The default revision is `minor`, which would bump Next from 16.2.6 to 16.3.x and violate CLAUDE.md "versiones congeladas en este v1" + the plan's own acceptance criterion `grep '"next":' package.json` must still show `"16.2.6"`.
- **Fix:** Invoked `npx @next/codemod@latest upgrade 16.2.6` — pins the upgrade target to the currently-installed version. Output: `"✓ Current Next.js version is already on the target version v16.2.6."` Zero modifications, zero prompts, version pin preserved.
- **Files modified:** None
- **Verification:** `grep '"next":' package.json` returns `"16.2.6"` (unchanged). `grep '"react":' package.json` returns `"19.2.4"` (unchanged). `git status --porcelain` is empty.
- **Committed in:** `dd99ea4` (Task 2 commit)

**2. [Rule 2 — Missing critical] Added `middleware-to-proxy` codemod execution**

- **Found during:** Task 2 (run upgrade codemod)
- **Issue:** With `upgrade 16.2.6` being a no-op (already on-target), only one of the two "canonical Next 16 transforms" referenced in the plan's `<context>` and PITFALLS.md (Pitfall 6 — middleware → proxy migration) was being exercised. The plan's stated goal (D-15) is "correr los dos codemods oficiales de Next 16"; running only `next-async-request-api` would leave the proxy-renaming transform un-verified. The acceptance criterion `test -f src/proxy.ts && grep -q '^export function proxy'` specifically targets this codemod's behavior.
- **Fix:** Ran `npx @next/codemod@latest middleware-to-proxy .` after `upgrade 16.2.6`. Output: `0 errors, 27 unmodified, 0 skipped, 0 ok`. `src/proxy.ts` (Plan 05) survived intact; no `middleware.ts` was rebrote.
- **Files modified:** None
- **Verification:** `grep -c '^export function proxy(_request: NextRequest)' src/proxy.ts` returns `1`. `! test -f middleware.ts && ! test -f src/middleware.ts` returns true.
- **Committed in:** `dd99ea4` (Task 2 commit, alongside `upgrade 16.2.6`)

---

**Total deviations:** 2 auto-fixed (1 blocking, 1 missing-critical)
**Impact on plan:** Both deviations preserve the plan's intent (run all Next 16 codemods, honor version pin, verify proxy survival) by adapting to the actual `@next/codemod` CLI surface. Zero scope creep — no extra functionality added, no files modified, the audit trail (two dedicated codemod commits) is exactly what D-15 required.

## Issues Encountered

- **`@next/codemod upgrade` is not a code transform but a Next.js version-upgrade tool.** The plan was written assuming `upgrade` would apply generic Next-16-patterns transforms (like other codemods in the `transforms/` directory). In reality `upgrade` orchestrates package manager updates + transform execution against a target Next version. Resolved by pinning the target to our current version (16.2.6) → tool exits early with "already on target" and makes zero changes.
- **`bun lint` has 4 pre-existing errors** in `src/modules/session/components/session-provider.tsx`, `src/services/serialize.ts`, `src/services/validate.ts`. These are out-of-scope for Plan 01-06 (codemod made zero modifications to any of these files; the errors were introduced in commit `b5b9235` during initial scaffolding). Already documented in `.planning/phases/01-foundations-hardening/deferred-items.md` from Plan 01-05; Plan 01-08 will resolve. The plan's success criteria explicitly allowed "only pre-existing out-of-scope errors documented" for `bun lint`.

## User Setup Required

None — no external service configuration required. This plan is a pure codebase audit / baseline-locking step.

## Next Phase Readiness

- **For Phase 1 (current) downstream plans:** No blockers. Plan 01-08 (foundations smoke check) can proceed.
- **For Phase 2 (Mongoose) and beyond:** Any new server code that uses `cookies()`, `headers()`, route handler `params`, or page `searchParams` MUST use the `await` form. The codemod baseline guarantees no existing code is in a half-migrated state.
- **For long-term maintenance:** Future Next 16.x patch releases can be applied via `npx @next/codemod@latest upgrade <newPatchVersion>` once the project owner approves a version bump. The pattern is now documented.

## TDD Gate Compliance

N/A — Plan 06 is a `type: execute` plan (no TDD frontmatter), and both tasks are infrastructure audits with no behavior changes. No `test(...)` or `feat(...)` commits expected.

## Self-Check: PASSED

- Commit `90d28b5` (Task 1): `git log --oneline --all | grep -q "90d28b5"` → FOUND
- Commit `dd99ea4` (Task 2): `git log --oneline --all | grep -q "dd99ea4"` → FOUND
- `src/proxy.ts` exists with canonical signature: FOUND
- No `middleware.ts` at root or in src/: confirmed absent
- `next: "16.2.6"` in package.json: confirmed
- `react: "19.2.4"` in package.json: confirmed
- D-16 manual sweep returns 0 hits: confirmed
- `bun build` exits 0 with no async-API/middleware deprecation warnings: confirmed
- `npx tsc --noEmit` exits 0: confirmed
- `bun lint` 4 pre-existing errors are out-of-scope (already in `deferred-items.md`): confirmed

---
*Phase: 01-foundations-hardening*
*Completed: 2026-05-11*
