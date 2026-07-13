# Deferred Items — Phase 07.1

## 07.1-01: Pre-existing eslint debt in `src/modules/forms`

**Found during:** Plan 07.1-01 (Task 1 verification step).

**Issue:** Plan 07.1-01's `<verification>` section asserts `bunx eslint src/modules/forms` exits `0`. Baseline check (via `git stash` before any 07.1-01 edits) shows this was already failing before this plan started: 202 problems (177 errors, 25 warnings), overwhelmingly `@typescript-eslint/no-explicit-any` and `@typescript-eslint/no-wrapper-object-types` across `contexts/array.ts`, `types/array.ts`, `types/common.ts`, `types/control.ts`, `types/object.ts`, and others.

**Scope decision:** Out of scope for 07.1-01 per the executor's scope boundary rule — these violations are not caused by Task 1 or Task 2 of this plan (confirmed via `git stash` baseline diff). Task 1 added two new `any` usages (`StoreApi<any>` casts) to `contexts/array.ts` that are consistent with the file's pre-existing style (the file already used `any` extensively before this plan).

**Not fixed. Not blocking.** `bunx tsc --noEmit` (the plan's actual per-task `<verify>` command) passes clean after both tasks.

**Recommendation:** A future hardening plan (or a dedicated lint-debt plan) should either relax `@typescript-eslint/no-explicit-any` for the forms engine's necessarily-generic internals, or do a systematic pass replacing `any` with `unknown` + narrower generics across `src/modules/forms/{types,contexts,functions}`.

## 07.1-01: STATE.md structural drift blocking GSD SDK state verbs

**Found during:** Plan 07.1-01 (mandatory `state_updates` execution step, after task commits).

**Issue:** `.planning/STATE.md` has accumulated significant structural drift unrelated to this plan:
- Two conflicting `Plan:` fields under `## Current Position` — a plain-text line (`Plan: 1 of 4`, accurate) and a stale bold bullet (`- **Plan:** Not started`, leftover from a Phase 5 tracking block that was never cleaned up when Phase 07.1 started). The SDK's `stateExtractField` bold-pattern match takes priority, so `gsd-sdk query state.advance-plan` failed with `"Cannot parse Current Plan or Total Plans in Phase from STATE.md"` until the stale bullet was corrected to `1 of 4` to match reality (fixed inline as a Rule 3 blocking-issue auto-fix, committed as part of this plan's metadata commit).
- The `## Current Position` block still contains an entire stale Phase 5 status sub-block (`- **Phase:** 05-adapters-observability-hooks...`, `Open Override` note about a Phase 5 decision-coverage gate) that contradicts the file's own `## Current Focus` section (which correctly says Phase 07.1 executing). Left untouched — out of scope for this plan.
- `gsd-sdk query state.add-decision` fails with `"Decisions section not found in STATE.md"` — the file has `### Key Decisions (project-wide, frozen at init)` inside `## Accumulated Context`, not a `## Decisions` heading the verb expects. Decisions for this plan are recorded in `07.1-01-SUMMARY.md`'s "Decisions Made" section instead.

**Scope decision:** Out of scope for 07.1-01 (a forms-engine code plan). Recommend a dedicated STATE.md cleanup pass (or a `/gsd-transition`-style structural repair) before the next milestone boundary.

## 07.1-04: Pre-existing eslint debt in `src/app/(dev)/showcase/components` (UI-primitives sections)

**Found during:** Plan 07.1-04 (Task 1 verification step, `bunx eslint "src/app/(dev)/showcase"`).

**Issue:** 11 pre-existing errors + 2 pre-existing warnings across files this plan never touched: `@typescript-eslint/no-empty-object-type` in `kbd-section.tsx`, `skeleton-section.tsx`, `spinner-section.tsx`, `table-section.tsx`, `tabs-section.tsx`; `@typescript-eslint/no-explicit-any` + an unused-var warning in `tooltip-section.tsx`. None of these files were created, moved, or edited by this plan (Task 1 only touched `forms-section.tsx`, `profile-section.tsx`, `experience-section.tsx`, the new `form/` directory, and `showcase/page.tsx`).

**Also found:** `src/app/(dev)/showcase/page.tsx` line 23 — `const t = await getTranslations("ui")` is assigned but never used (`@typescript-eslint/no-unused-vars` warning). Confirmed via `git show HEAD:"src/app/(dev)/showcase/page.tsx" | grep "t("` (before this plan's edits) that `t` was already dead — the removed `<FormsSection />`/`<ProfileSection />`/`<ExperienceSection />` JSX never called `t()` either (each section component resolves its own translations internally). Not a regression introduced by removing the forms sections.

**Scope decision:** Out of scope for 07.1-04 per the executor's scope-boundary rule — none of these violations are caused by this plan's file moves/edits. `bunx tsc --noEmit` (the plan's actual verification gate) passes clean.

**Recommendation:** A future lint-debt sweep should replace the `{}` empty-object-type patterns with `Record<string, never>` or remove the unused generic constraint, fix the `tooltip-section.tsx` `any`, and either wire `t` into `showcase/page.tsx`'s JSX or drop the unused `getTranslations` call.

