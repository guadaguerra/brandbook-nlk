---
phase: 13-form-fields-styling-ui-de-forms
plan: 14
subsystem: ui
tags: [datepicker, imask, browser-platform-research, gap-closure]

# Dependency graph
requires:
  - phase: 13-form-fields-styling-ui-de-forms
    provides: "13-08/13-09 shipped DatePicker/DateRangePicker (custom `<input type=\"text\">` + IMask + custom Calendar-in-Popover)"
provides:
  - "Documented, citable Vía A/Vía B verdict (Vía B) for the G-08 native-date-picker-suppression question, recorded both as a code comment in date-picker/helpers.ts and in this SUMMARY.md"
  - "Unused default IMask import in date-picker/helpers.ts removed (VERIFICATION.md Info-level anti-pattern fixed)"
affects: ["13-15 (DatePicker rework -- gated implementation path via depends_on)"]

# Tech tracking
tech-stack:
  added: []
  patterns: ["Wave-0-style gating spike documented as a code comment + SUMMARY citation before dependent implementation work begins (mirrors 13-01's `.and()` escape-hatch spike)"]

key-files:
  created: []
  modified: ["src/components/forms/date-picker/helpers.ts"]

key-decisions:
  - "Vía B (native picker suppression NOT reliable cross-browser) -- DatePicker/DateRangePicker retain the existing custom `<input type=\"text\">` + IMask + custom Calendar/Popover architecture; 13-15 refines it to mimic native date-input conventions (locale-ordered placeholder text) instead of switching to `type=\"date\"`/`\"datetime-local\"`/`\"time\"`."

patterns-established: []

requirements-completed: [UI-03]

# Metrics
duration: 5min
completed: 2026-07-20
---

# Phase 13 Plan 14: G-08 Native-Picker-Suppression Verdict Summary

**Resolved the G-08 gating question (Vía B: keep custom IMask+Calendar DatePicker) before any 13-15 implementation code is written, backed by three independently-sufficient browser-platform citations.**

## Performance

- **Duration:** 5 min
- **Started:** 2026-07-20T01:36:00Z
- **Completed:** 2026-07-20T01:41:25Z
- **Tasks:** 1
- **Files modified:** 1

## Accomplishments
- Reached and documented the binary Vía A/Vía B verdict the owner's fallback rule requires ("si es imposible suprimir el picker nativo en TODOS los browsers, se conserva imask, mimetizando lo nativo") — **Vía B**.
- Recorded the verdict as a top-of-file comment block in `date-picker/helpers.ts`, prepended above `deriveDateMaskPattern` without disturbing the existing function/comments.
- Folded in the pre-existing ℹ️ Info anti-pattern from `13-VERIFICATION.md` (unused default `IMask` import) in the same file-open pass.

## Task Commits

Each task was committed atomically:

1. **Task 1: Cross-browser native-picker-suppression verdict + unused-import fold-in** - `1dbaa9b` (docs)

**Plan metadata:** (this commit) `docs(13-14): complete G-08 verdict plan`

## Files Created/Modified
- `src/components/forms/date-picker/helpers.ts` - Added the Vía B decision-comment block (three platform-constraint citations) above `deriveDateMaskPattern`; changed `import IMask, { MaskedRange, type MaskedDateOptions } from "imask";` to `import { MaskedRange, type MaskedDateOptions } from "imask";` (named-only, unused default export removed). Confirmed via grep that `date-picker.tsx` imports its own separate default `IMask` for the actual `IMask(el, ...)` call-site — this file's default import was genuinely dead.

## Decisions Made

**Vía B verdict, with the three citations 13-15 can reference directly:**

1. **Desktop Chrome/Edge (Blink) click-anywhere-opens-dropdown:** Blink opens its native inline date-picker dropdown on a click anywhere in a `type="date"`/`"datetime-local"`/`"time"` field's text portion, not only on the calendar-icon affordance. `::-webkit-calendar-picker-indicator` styling only affects the icon's own visibility/hit-target — it does not prevent the click-anywhere-opens-dropdown behavior on the rest of the field, and there is no supported CSS/JS API to disable it.
2. **Mobile Safari (iOS) / mobile Chrome (Android) always launch the OS-native picker:** Any tap on a `type="date"`/`"datetime-local"`/`"time"` field launches the OS-native picker UI (iOS wheel picker / Android native dialog) unconditionally — an unconfigurable platform UI convention with no override mechanism (no relevant CSS pseudo-element, no JS suppression API).
3. **`HTMLInputElement.showPicker()` is opt-in only, no inverse API:** `showPicker()` lets application code explicitly OPEN the picker; it is not a suppression mechanism and has no opposite/inverse API to prevent the picker from opening.

Constraints (1) and (2) each independently violate the owner's "ALL required browsers" bar (desktop Chrome AND every mobile browser) — since native suppression fails on at least one required browser family, per the owner's own fallback rule the verdict is **Vía B**: DatePicker/DateRangePicker retain the shipped 13-08/13-09 architecture (custom `<input type="text">` + IMask + custom `Calendar`-in-`Popover`), which 13-15 will refine to more closely mimic native date-input conventions (locale-ordered placeholder text matching the derived mask pattern's field order, e.g. `mm/dd/yyyy` for `en` / `dd/mm/yyyy` for `es`) rather than switching to a native `type="date"` input.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- 13-15 (DatePicker rework) is unblocked and gated to the Vía B implementation path via `depends_on: ["13-14"]` — it must NOT attempt a native `type="date"`/`"datetime-local"`/`"time"` rewrite, and should instead focus on locale-ordered placeholder text + native-date-input-mimicking refinements atop the existing IMask/Calendar architecture.
- No blockers.

---
*Phase: 13-form-fields-styling-ui-de-forms*
*Completed: 2026-07-20*
