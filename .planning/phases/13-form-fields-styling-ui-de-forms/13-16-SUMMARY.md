---
phase: 13-form-fields-styling-ui-de-forms
plan: 16
subsystem: ui
tags: [react, zustand, imask, forms, date-range-picker]

# Dependency graph
requires:
  - phase: 13-form-fields-styling-ui-de-forms
    provides: DateRangePicker component (13-09) and its stale-closure bug (G-09), flagged unverified live in VERIFICATION.md
provides:
  - DateRangePicker mask "accept" handlers reading the live controller value via controller.store.getState().value instead of a stale render-closure snapshot
  - Showcase demo emitting a live, submit-independent {from,to} console log via useChangeValue (G-01)
affects: [13-VERIFICATION, 13-HUMAN-UAT]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Read live store state inside an effect closure that intentionally does not re-run on every value change (deps=[locale]-only) via `controller.store.getState().value`, instead of the stale `controller.value` snapshot captured when the closure was created."

key-files:
  created: []
  modified:
    - src/components/forms/date-range-picker/date-range-picker.tsx
    - src/app/(dev)/showcase/form/components/date-range-picker-section.tsx

key-decisions:
  - "Fixed the stale-closure spread by swapping the read source (controller.store.getState().value) without touching the mask-instantiation effect's [locale]-only dependency array, preserving cursor-position stability on every keystroke."

patterns-established:
  - "Pattern: when an effect deliberately has a narrow dependency array and its callback needs the CURRENT value of a reactive control (not the value at effect-creation time), read via controller.store.getState() (the stable vanilla zustand store API) rather than the destructured controller.value snapshot."

requirements-completed: [UI-03]

# Metrics
duration: ~10min
completed: 2026-07-20
---

# Phase 13 Plan 16: DateRangePicker stale-closure fix (G-09) + live value logging (G-01) Summary

**Fixed a stale-closure bug where typing into one DateRangePicker endpoint (from/to) silently cleared the other, by swapping the mask "accept" handlers' read source from the render-time `controller.value` snapshot to the live `controller.store.getState().value`.**

## Performance

- **Duration:** ~10 min
- **Started:** 2026-07-20T01:44:42Z
- **Completed:** 2026-07-20T01:47:19Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments
- Root-caused and fixed G-09: `DateRangePicker`'s two `IMask` "accept" handlers were reading `controller.value` — a value captured once when the mask-instantiation `useLayoutEffect` last ran (keyed on `[locale]` only, by design, to avoid destroying/recreating the mask and losing cursor position on every keystroke). Since the effect never re-runs on value changes, that `controller.value` read became stale after the first keystroke, so spreading it as the base for the OTHER endpoint clobbered whatever had been typed there. Both handlers now read `controller.store.getState().value` — the stable, always-current zustand store getter already used elsewhere (`Fieldset control={controller.store}`) — with zero change to the effect's dependency array or lifecycle.
- Closed the DateRangePicker portion of G-01: the showcase demo now logs its live `{from,to}` value via `useChangeValue(stayForm.controls.stay, ...)`, independent of the existing submit-time readout, matching the pattern `select-section.tsx`'s standalone demo established.

## Task Commits

Each task was committed atomically:

1. **Task 1: Fix the stale-closure spread in both mask "accept" handlers** - `ff5dd86` (fix)
2. **Task 2: Showcase — useChangeValue logging for the live {from,to} value (G-01)** - `1c86159` (feat)

**Plan metadata:** (pending — final docs commit)

## Files Created/Modified
- `src/components/forms/date-range-picker/date-range-picker.tsx` - Both `fromMaskRef`/`toMaskRef` "accept" handlers now spread `controller.store.getState().value ?? EMPTY_RANGE` instead of `controller.value ?? EMPTY_RANGE`; the second effect (`controller.value`-external-sync, deps `[controller.value]`) and the mask-instantiation effect's `[locale]`-only deps are unchanged.
- `src/app/(dev)/showcase/form/components/date-range-picker-section.tsx` - Added `useChangeValue(stayForm.controls.stay, (state) => console.log("[date-range-picker-demo] value changed", state.value))` inside `DateRangePickerSection`, imported from `@/modules/forms`.

## Decisions Made
- Confirmed via `src/modules/forms/functions/control.ts` (`setValue`'s `get()`-based live read) and `src/modules/forms/contexts/control.ts` (`store` in the returned `FormControl` state is the vanilla zustand store API object itself) that `controller.store.getState()` is always live regardless of when the enclosing closure was created — this is the mechanism the fix relies on, consistent with the plan's `<interfaces>` analysis.
- Kept the `EMPTY_RANGE` fallback pattern exactly as before (`?? EMPTY_RANGE`), only swapping the source object read.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- **Live-browser manual verification (the actual G-09 regression proof) was NOT performed during this execution.** This session has no browser-automation tool available (no Playwright MCP or equivalent) — the same limitation 13-09-SUMMARY.md documented when it shipped `DateRangePicker` without a live pass (the exact gap VERIFICATION.md flagged and this plan exists to close). All automated verification is complete and green: `bun run tsc --noEmit` exits 0, `bun build` succeeds and compiles `/showcase/form`, both grep-based acceptance criteria pass (`controller.store.getState().value` appears in both handlers, `...(controller.value ?? EMPTY_RANGE)` count is 0, the `[locale]`-only dependency array is untouched), and scoped `bunx eslint src/components/forms/date-range-picker "src/app/(dev)/showcase/form/components/date-range-picker-section.tsx"` passes with 0 errors. A manual interactive pass on `/showcase/form` (type a complete `from` date and confirm `to` is untouched; type a complete `to` date and confirm `from` is untouched; pick a start day then an end day in the calendar and confirm both inputs update without either resetting to empty; confirm no console/runtime error) is **required before closing G-09 in VERIFICATION.md** and should be run by the human reviewer or a future session with browser tooling.
- `bun lint` (bare, whole-project) continues to fail on the same pre-existing baseline documented in every prior plan of this phase (`src/modules/forms/{hooks,types}/*.ts`, `src/types/global.d.ts`). Out of scope — the scoped eslint run above is the relevant signal for this plan's files.

## User Setup Required

None - no external service configuration required.

## Known Stubs

None.

## Next Phase Readiness
- G-09's root-cause fix and G-01's DateRangePicker live-logging gap are both closed at the code level; the live-browser confirmation step remains open (see Issues Encountered) and should be the first thing verified in the next human-UAT/verification pass on this phase.
- No blockers for continuing phase 13 gap-closure work.

---
*Phase: 13-form-fields-styling-ui-de-forms*
*Completed: 2026-07-20*

## Self-Check: PASSED

- FOUND: `src/components/forms/date-range-picker/date-range-picker.tsx`
- FOUND: `src/app/(dev)/showcase/form/components/date-range-picker-section.tsx`
- FOUND: `.planning/phases/13-form-fields-styling-ui-de-forms/13-16-SUMMARY.md`
- FOUND commit: `ff5dd86`
- FOUND commit: `1c86159`
- FOUND commit: `606b11a`
