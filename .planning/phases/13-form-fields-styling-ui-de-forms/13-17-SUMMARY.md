---
phase: 13-form-fields-styling-ui-de-forms
plan: 17
subsystem: ui
tags: [react, calendar, a11y, keyboard-navigation, roving-tabindex]

# Dependency graph
requires:
  - phase: 13-form-fields-styling-ui-de-forms
    provides: Calendar component with roving-tabindex state management (focusedDate/moveFocus/handleKeyDown) from earlier 13-XX plans
provides:
  - Imperative DOM focus (.focus()) call completing Calendar's roving-tabindex pattern
  - cellRef plumbing from CalendarGrid to Calendar via a Map<number, HTMLButtonElement>
  - Containment-gated useLayoutEffect that only moves focus when the grid already owns real DOM focus
affects: [DatePicker, DateRangePicker, any future consumer of the shared Calendar component]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Roving-tabindex completion pattern: tabIndex toggle (state) + imperative .focus() (useLayoutEffect) + containment gate (document.activeElement check) to avoid focus-stealing on mount/popover-open"

key-files:
  created: []
  modified:
    - src/components/forms/calendar/calendar-grid.tsx
    - src/components/forms/calendar/calendar.tsx

key-decisions:
  - "Used useLayoutEffect (not useEffect) keyed on [focusedDate] so the focus move happens synchronously before paint, avoiding a visible flash of stale focus."
  - "Containment gate reads document.activeElement via gridContainerRef.current?.contains(...) rather than tracking a boolean 'hasRealFocus' state, keeping the fix side-effect-free and stateless."
  - "cellRefs stored in a plain useRef(Map) rather than component state -- ref identity changes don't need to trigger re-renders, only to be read inside the effect."

requirements-completed: [UI-03]

# Metrics
duration: 8min
completed: 2026-07-20
---

# Phase 13 Plan 17: Calendar Roving-Tabindex Focus Fix (CR-01) Summary

**Completed Calendar's roving-tabindex pattern with the missing imperative `.focus()` call, gated by a real-DOM-focus containment check so it never steals focus on mount or popover-open.**

## Performance

- **Duration:** 8 min
- **Started:** 2026-07-20T04:00:00Z
- **Completed:** 2026-07-20T04:07:26Z
- **Tasks:** 1
- **Files modified:** 2

## Accomplishments
- `CalendarGrid` gained a `cellRef: (date, el) => void` prop, wired to a `ref={(el) => cellRef(day, el)}` callback on every day button alongside the existing `tabIndex`/`onFocus`/`onClick` attributes -- no other attribute, class, or the "renderer puro" doc comment changed.
- `Calendar` now tracks all rendered day buttons in a `useRef(new Map<number, HTMLButtonElement>())` keyed by `date.getTime()`, plus a `gridContainerRef` on the existing keydown wrapper `<div>`.
- A new `useLayoutEffect` keyed on `[focusedDate]` calls `cellRefs.current.get(focusedDate.getTime())?.focus()` -- but ONLY when `gridContainerRef.current?.contains(document.activeElement)` is true, so the fix never fires on initial mount or when a DatePicker/DateRangePicker popover first opens (nothing inside the grid holds real focus yet in either case).
- This closes CR-01 (13-REVIEW.md Critical finding, 13-VERIFICATION.md gap #1): before this fix, `grep -rn "focus()" src/components/forms/calendar/` returned zero matches -- toggling `tabIndex` alone never moves real browser focus off an already-focused element, so arrow-key/PageUp/PageDown navigation never actually moved the focus-visible ring or the screen-reader-announced cell, even though `focusedDate` state and Enter/Space selection were always logically correct.

## Task Commits

Each task was committed atomically:

1. **Task 1: Wire imperative DOM focus into Calendar's roving-tabindex (CR-01)** - `46d3c76` (fix)

**Plan metadata:** (this commit, docs)

## Files Created/Modified
- `src/components/forms/calendar/calendar-grid.tsx` - Added `cellRef` prop to `CalendarGridProps` and destructuring; attached `ref={(el) => cellRef(day, el)}` to each day button.
- `src/components/forms/calendar/calendar.tsx` - Added `useLayoutEffect`/`useRef` imports; added `cellRefs` Map ref, `gridContainerRef`, `setCellRef` helper, and the containment-gated `useLayoutEffect`; wired `ref={gridContainerRef}` on the keydown wrapper div and `cellRef={setCellRef}` on `<CalendarGrid>`.

## Decisions Made
- `useLayoutEffect` over `useEffect` to move focus synchronously pre-paint, avoiding a visible flash where the stale cell still shows the focus-visible ring for one frame.
- Containment check via `document.activeElement` rather than an explicit "has real focus" boolean state -- keeps the mechanism stateless and derived purely from the DOM at the moment `focusedDate` changes.
- No changes to `moveFocus`, `handleKeyDown`, or `handleSelectDay` -- this task strictly completes the missing focus-move half of the pattern without touching selection logic, per the plan's explicit scope boundary.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None. `bun run tsc --noEmit`, `bunx eslint src/components/forms/calendar`, and `bun run build` all passed cleanly on the first attempt; all grep-based acceptance criteria matched exactly as specified in the plan.

## Manual Verification Note

Per the plan's own verification section, no browser-automation tool is available to this executor, so the live keyboard-navigation check (Tab into a DatePicker's calendar grid, press arrow keys, confirm the focus-visible ring visibly moves cell-to-cell, Enter/Space still selects, and popover-open doesn't steal focus) remains a human-observable confirmation step -- same convention 13-16 used for its own live-browser proof. The code-level proof (containment gate present, `.focus()` call present, tsc/eslint/build all clean) is complete; the owner should spot-check `/showcase/form`'s DatePicker in a real browser before treating CR-01 as fully closed end-to-end.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- CR-01 (Critical, 13-REVIEW.md) is code-complete. Combined with 13-16 (WR-02 i18n strings, completed earlier), this closes the two gaps found by 13-VERIFICATION.md's re-verification pass.
- No blockers for treating Phase 13 as fully complete pending the manual browser spot-check noted above.

## Self-Check: PASSED

- FOUND: src/components/forms/calendar/calendar.tsx
- FOUND: src/components/forms/calendar/calendar-grid.tsx
- FOUND: commit 46d3c76

---
*Phase: 13-form-fields-styling-ui-de-forms*
*Completed: 2026-07-20*
