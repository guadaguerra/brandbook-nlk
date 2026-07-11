---
phase: 07-forms-form-fields
plan: 09
subsystem: forms
tags: [zustand, zod, forms, validation, server-actions]

# Dependency graph
requires:
  - phase: 07-forms-form-fields (07-03)
    provides: "getControlByPath export (nested dot-path control resolution) + markAllAsTouched fix for nested objects"
  - phase: 07-forms-form-fields (07-04)
    provides: "distillIssue(ZodIssue) -> ValidatorError distillation + ValidatorError {key,params?} shape"
provides:
  - "Form component with real submit gate (schema.safeParseAsync + isPending) closing Audit Findings 1 and 7"
  - "Server-error-to-field bridge: details.fields distributed to controls via getControlByPath (FORM-03)"
  - "isSubmitting/formError reactive slice on FormObject store (D-16)"
  - "resetOnSuccess opt-in (D-23) and formData opt-in via toFormData (D-22)"
affects: [07-10, 07-11, phase-08-authentication, phase-09-pages-layouts]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Form submit handler: markAllAsTouched -> schema.safeParseAsync gate -> isPending gate -> action() -> details.fields bridge -> formError fallback -> onSuccess/resetOnSuccess"
    - "children render-prop pattern: children?: ReactNode | ((state: {isSubmitting, formError}) => ReactNode)"

key-files:
  created: []
  modified:
    - src/modules/forms/types/object.ts
    - src/modules/forms/contexts/object.ts
    - src/modules/forms/components/form.tsx

key-decisions:
  - "Removed unnecessary 'store as unknown as FormObjectStore<any>' casts on the two new useStore() calls -- store is already typed FormObjectStore<T>, so the cast was redundant and would have added new any-lint debt beyond the file's pre-existing baseline"
  - "toFormData(state.value) payload cast to Record<string, unknown> instead of Record<string, any> to avoid introducing new any usage not already present in the file"

requirements-completed: [FORM-01, FORM-02, FORM-03]

# Metrics
duration: ~12min
completed: 2026-07-09
---

# Phase 07 Plan 09: Form submit gate + server-error bridge Summary

**Rewrote `<Form>`'s submit handler to run a real `schema.safeParseAsync` validation gate before ever calling a server action, added an `isSubmitting`/`formError` reactive slice to the FormObject store, and wired `details.fields` server errors back to individual controls via `getControlByPath` -- closing Audit Findings 1 and 7 and completing FORM-03 end-to-end.**

## Performance

- **Duration:** ~12 min
- **Started:** 2026-07-09T22:00Z (approx, worktree agent start)
- **Completed:** 2026-07-09
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments
- `FormObjectState`/`FormObjectAction` gained `isSubmitting: boolean` / `formError: ExceptionPrimitive | null` and `setSubmitting`/`setFormError`, implemented in `contexts/object.ts` via the existing wrapped `set()` (preserves parent-sync notification).
- `<Form>` now validates for real: `markAllAsTouched()` -> `schema.safeParseAsync(state.value)` -> if invalid, routes each issue to its control via `getControlByPath` + `distillIssue` and never calls `action` (Audit Finding 1 closed).
- `<Form>` blocks submit while any async validator is pending (`store.getState().isPending`), closing Audit Finding 7.
- New `action` prop (server action, `safe()`-shaped tuple return) is the D-13 path; legacy `onSubmit` (no server round-trip) is preserved for simple composition.
- Server validation errors (`error.details.fields`, a `Record<dotpath, i18nKey>`) are distributed field-by-field via `getControlByPath(...).getState().setError({ key })`; server business errors (no `fields`) are surfaced via the new `formError` store slice instead of being silently dropped.
- `resetOnSuccess` (default `false`, D-23) and `formData` (default `false`, D-22, emits `FormData` via the existing `toFormData` helper) are new opt-in props.
- `children` now also accepts a render-prop `(state: {isSubmitting, formError}) => ReactNode`, read reactively via `useStore` inside `Form` (not inside the submit handler).
- Verified `Form` never imports `@/modules/toast` / `useToast` (D-17, forms stays toast-agnostic) -- grep check returns 0.

## Task Commits

Each task was committed atomically:

1. **Task 1: types/object.ts + contexts/object.ts -- slice isSubmitting/formError (D-16)** - `21063ba` (feat)
2. **Task 2: components/form.tsx -- submit gate + bridge + resetOnSuccess + FormData opt-in** - `ab84a87` (feat)

**Plan metadata:** (recorded by orchestrator after wave merge -- worktree agents do not write STATE.md/ROADMAP.md)

## Files Created/Modified
- `src/modules/forms/types/object.ts` - Added `isSubmitting`/`formError` to `FormObjectState`, `setSubmitting`/`setFormError` to `FormObjectAction`, imported `ExceptionPrimitive` from `@/services/exception`
- `src/modules/forms/contexts/object.ts` - Initialized `isSubmitting: false, formError: null` in `createObject`'s returned state; implemented `setSubmitting`/`setFormError` using the store's internal wrapped `set`
- `src/modules/forms/components/form.tsx` - Rewrote `BaseFormProps`/`FormProps` (added `schema`, `action`, `onSuccess`, `onError`, `resetOnSuccess`, `formData`; `children` now also accepts a render-prop) and `handleOnSubmit` (validation gate, pending gate, action invocation, error bridge, resetOnSuccess)

## Decisions Made
- Dropped the `store as unknown as FormObjectStore<any>` casts on the two new `useStore()` calls for `isSubmitting`/`formError` -- `store` is already `FormObjectStore<T>` in scope, so the cast was pure boilerplate that would have added two new `@typescript-eslint/no-explicit-any` violations not present in the original file. Verified via lint diff against the pre-existing baseline (4 `any` errors before and after -- same count, same pattern: the two `T extends object = any` generic defaults, one in `Form<T>`, one in `FormProps<T, E>`, and the pre-existing `FormObjectContext.Provider` value cast).
- Cast the `toFormData` payload argument as `Record<string, unknown>` rather than `Record<string, any>` for the same reason -- avoids widening the file's `any` lint debt beyond its pre-existing baseline while still satisfying `toFormData`'s generic constraint.

## Deviations from Plan

None - plan executed exactly as written. The two typing choices above are implementation details within Task 2's scope (they don't change behavior, props, or the documented contract) and were made specifically to avoid *adding* lint debt, so they're documented as decisions rather than deviations.

## Issues Encountered
- `bunx tsc --noEmit` reports a single pre-existing, unrelated error (`src/app/layout.tsx(38,56): error TS2304: Cannot find name 'LayoutProps'`) that predates this plan and is outside its file list -- confirmed out of scope per the executor's scope boundary rule; not touched.
- `bunx eslint` on `src/modules/forms/types/object.ts` and `src/modules/forms/contexts/object.ts` reports pre-existing `@typescript-eslint/no-explicit-any` / `@typescript-eslint/no-wrapper-object-types` / `prefer-const` errors. Verified via checkout-diff against the pre-Task-1 commit that these are 100% pre-existing (identical error set, only line numbers shifted by the new lines added) -- not introduced by this plan, left untouched per scope boundary rule.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- `<Form>` now has a complete, verifiable submit contract (validate -> gate -> action -> bridge -> success/reset) that Phase 8 (authentication pages) and Phase 9 (pages/layouts) can consume directly with `action={signIn}` etc.
- `isSubmitting`/`formError` are ready for UI consumption (e.g. a submit button `disabled={isSubmitting}` or a `<FormError>` component in a later plan) via the render-prop or a future `useFormState()`-style hook.
- No blockers for downstream plans in this wave.

---
*Phase: 07-forms-form-fields*
*Completed: 2026-07-09*

## Self-Check: PASSED

All created/modified files verified present on disk; all task commits (`21063ba`, `ab84a87`) and the summary commit (`b42743b`) verified present in `git log --oneline --all`.
