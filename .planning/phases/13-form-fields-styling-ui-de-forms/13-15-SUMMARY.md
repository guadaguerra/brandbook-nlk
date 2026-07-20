---
phase: 13-form-fields-styling-ui-de-forms
plan: 15
subsystem: ui
tags: [datepicker, calendar, imask, i18n, gap-closure]

# Dependency graph
requires:
  - phase: 13-form-fields-styling-ui-de-forms
    provides: "13-14's Vía B verdict (G-08): DatePicker/DateRangePicker keep the custom <input type=\"text\"> + IMask + Calendar-in-Popover architecture instead of native type=\"date\"/\"datetime-local\"/\"time\""
provides:
  - "DatePicker `type` prop (\"date\" | \"datetime\" | \"time\", default \"date\"), each backed by its own IMask pattern"
  - "deriveDateTimeMaskPattern / deriveTimeMaskPattern mask-derivation helpers alongside the existing deriveDateMaskPattern"
  - "Calendar header granular month + year <select> navigation (getMonthOptions helper + local getYearOptions, clamped to minDate/maxDate)"
  - "DatePicker showcase demonstrating all three type variants with useChangeValue live-value logging (G-01)"
affects: ["future phases touching DatePicker/DateRangePicker or src/modules/forms/types/abstract.ts's AbstractStore/AbstractControl generics"]

# Tech tracking
tech-stack:
  added: []
  patterns: ["Date-scalar controls (D-11) passed directly to useChangeValue via ControlStore<T> as an explicit non-distributive alternative to AbstractStore<T>'s distributive conditional"]

key-files:
  created: []
  modified:
    - src/components/forms/date-picker/helpers.ts
    - src/components/forms/date-picker/types.ts
    - src/components/forms/date-picker/date-picker.tsx
    - src/components/forms/calendar/calendar.tsx
    - src/components/forms/calendar/helpers.ts
    - src/modules/intl/locales/en.json
    - src/modules/intl/locales/es.json
    - src/app/(dev)/showcase/form/components/date-picker-section.tsx
    - src/modules/forms/hooks/use-change-value.ts

key-decisions:
  - "Minute mask block keyed `i` (not `m`) in deriveDateTimeMaskPattern to avoid colliding with the month block `m` already in use by the date portion when both are combined in a single pattern -- a bug in the plan's own illustrative h/m suggestion, fixed during Task 1."
  - "Calendar header's read-only month/year <span> label REPLACED (not kept alongside) by the two functional <select> dropdowns -- their own visible text already conveys the month/year, avoiding duplicate content in the same row."
  - "useChangeValue's control param widened to accept ControlStore<T> alongside AbstractStore<T> (scoped, minimal fix) instead of touching AbstractStore<T>'s core distributive conditional in types/abstract.ts, which is relied upon elsewhere in the forms engine for any/unknown-typed internals."

patterns-established: []

requirements-completed: [UI-03]

# Metrics
duration: 9min
completed: 2026-07-20
---

# Phase 13 Plan 15: DatePicker datetime/time Variants + Calendar Granular Navigation Summary

**DatePicker gains a `type="date"|"datetime"|"time"` prop (implementing 13-14's Vía B verdict) and Calendar's header gets native month+year `<select>` dropdowns, closing G-08's full scope.**

## Performance

- **Duration:** 9 min
- **Started:** 2026-07-20T02:04:40Z
- **Completed:** 2026-07-20T02:13:47Z
- **Tasks:** 3
- **Files modified:** 9 (7 planned + 2 Rule 1 fixes: locale JSON aria-labels, use-change-value.ts)

## Accomplishments
- `deriveDateTimeMaskPattern`/`deriveTimeMaskPattern` added to `date-picker/helpers.ts`, sharing the exact date-part derivation (`order`/`sep`) `deriveDateMaskPattern` already established, via a new internal `deriveDatePatternParts` helper (DRY refactor, no public API change).
- `DatePicker` wires all three `type` variants: `type="time"` omits the calendar-trigger `Popover` entirely (no date-grid picker for a solo-hour field); `type="datetime"` merges the currently-typed hour/minute onto a calendar-picked day instead of resetting it to midnight.
- `Calendar`'s header replaces the static "julio de 2026"-style label with two native `<select>` dropdowns (month + year), letting a user jump to a distant month/year without repeated chevron clicks -- year range defaults to ±100 years, clamped to `minDate`/`maxDate`'s year when provided (T-13-23 mitigation).
- Showcase (`date-picker-section.tsx`) now demonstrates all three variants (date/datetime/time) in three separate Cards, with `useChangeValue` wired on the original date-only demo per G-01 (previously had zero live-value logging).

## Task Commits

Each task was committed atomically:

1. **Task 1: Mask helpers -- deriveDateTimeMaskPattern + deriveTimeMaskPattern** - `4c079ac` (feat)
2. **Task 2: DatePicker wiring (type prop) + Calendar granular month/year navigation** - `198ee68` (feat)
3. **Task 3: Showcase -- date/datetime/time examples + useChangeValue logging (G-01)** - `77b5416` (feat)

**Plan metadata:** (this commit) `docs(13-15): complete DatePicker type variants + Calendar navigation plan`

_Note: Task 2's commit also includes the two new `ui.calendar.selectMonth`/`selectYear` i18n keys (en/es) required by the new `<select>` elements' `aria-label`s -- bundled with Task 2 since they're the same header change, not a separate deviation._

## Files Created/Modified
- `src/components/forms/date-picker/helpers.ts` - Added `deriveDatePatternParts` (extracted, shared date-part derivation), `DATE_BLOCKS`/`TIME_BLOCKS` shared block constants, `formatDatePart`/`formatTimePart`/`parseDatePart`/`parseTimePart` shared formatters, and the two new public functions `deriveDateTimeMaskPattern`/`deriveTimeMaskPattern`.
- `src/components/forms/date-picker/types.ts` - `DatePickerProps` gains `type?: "date" | "datetime" | "time"` (default `"date"`).
- `src/components/forms/date-picker/date-picker.tsx` - Mask-instantiation effect selects the pattern by `type` (dep array includes `type`); `endContent` omitted when `type === "time"`; Calendar's `onChange` merges typed hour/minute onto the picked day when `type === "datetime"`.
- `src/components/forms/calendar/calendar.tsx` - Header's `<span>` label replaced by two native `<select>`s (month + year) with a new `NAV_SELECT_CLASS`; local `getYearOptions` helper; width bumped `w-64` → `w-72` for breathing room.
- `src/components/forms/calendar/helpers.ts` - Added `getMonthOptions` (12 locale-labeled entries).
- `src/modules/intl/locales/{en,es}.json` - `ui.calendar.selectMonth`/`selectYear` keys for the two new selects' `aria-label`.
- `src/app/(dev)/showcase/form/components/date-picker-section.tsx` - Two new demo Cards (`type="datetime"`, `type="time"`), `useChangeValue` on the original date-only demo (G-01).
- `src/modules/forms/hooks/use-change-value.ts` - `control` param widened to `AbstractStore<T> | ControlStore<T>` (Rule 1 fix, see Deviations).

## Decisions Made

- **Minute block key `i`, not `m`** in `deriveDateTimeMaskPattern`: the plan's own illustrative snippet suggested 24h `h`/`m` blocks for hour/minute, but the date portion already uses block key `m` for MONTH -- reusing it for minutes would silently clobber IMask's block config when both are combined into one pattern. Used `i` (PHP `date()`-style minute convention) instead, documented inline.
- **Calendar header label removed, not duplicated**: replaced the read-only `getMonthYearLabel` `<span>` with the two functional `<select>`s rather than keeping both, since the selects' own visible text already serves the same informational role -- avoids redundant content in the same header row. `getMonthYearLabel` remains exported (unused within `calendar.tsx` now, kept as a public locale helper in case a future consumer wants a static-label variant).
- **useChangeValue widened, AbstractStore untouched**: see Deviations below.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Minute mask block collision with month block avoided**
- **Found during:** Task 1
- **Issue:** The plan's `<action>` text for `deriveDateTimeMaskPattern` suggested 24h blocks keyed `h`/`m` for hour/minute, but the date-part derivation this function reuses already keys MONTH as block `m` -- combining both into a single `blocks` object under the same key `m` would silently overwrite one of them.
- **Fix:** Minute block keyed `i` instead of `m` (documented inline in `TIME_BLOCKS`'s comment).
- **Files modified:** `src/components/forms/date-picker/helpers.ts`
- **Verification:** `bun run tsc --noEmit` clean; pattern string inspected manually (`` `Y{/}`m{/}`d{ }`h{:}`i `` for `en`, no duplicate block keys).
- **Committed in:** `4c079ac` (Task 1 commit)

**2. [Rule 1 - Bug] useChangeValue's control param couldn't type-check a nullable Date scalar control**
- **Found during:** Task 3
- **Issue:** `useChangeValue(birthdateControl.store, (state) => ...)` (required by G-01/Task 3) failed to compile. Root cause: `AbstractStore<T>` (`src/modules/forms/types/abstract.ts`) is a distributive conditional over `T`; `Date` satisfies `T extends object`, so for `T = Date | null` (the type of a `useFormControl(z.date().nullable()...)` control -- exactly D-11's established Date-value pattern), the distributed result is `FormObjectStore<Date> | ControlStore<null>`, which structurally mismatches the REAL runtime type `ControlStore<Date | null>` a plain scalar control's `.store` always is. This had never surfaced before because no prior `useChangeValue` call site passed a raw `useFormControl(z.date()...)`-produced store directly (this plan's Task 3 is the first).
- **Fix considered but rejected:** Adding an explicit `T extends Date` branch (and switching to non-distributive `[T] extends [X]` checks) directly in `AbstractStore`/`AbstractControl`/`AbstractError` in `types/abstract.ts` -- this is the semantically "more correct" fix (it would also align with `getSchemaKind`'s runtime classification, which never distributes over unions). However, `bun run tsc --noEmit` across the WHOLE repo revealed this breaks several internal call sites in `functions/{array,object,materialize}.ts` and `contexts/{array,object}.ts` that rely on the distributive form for `T = any`/`unknown` inference during generic engine internals -- too invasive a change for this gap-closure plan's scope.
- **Fix applied:** `useChangeValue`'s `control` parameter type widened to `AbstractStore<T> | ControlStore<T>` -- gives TS a non-distributive alternative branch that unifies `T` directly against a concrete `ControlStore<T>` argument, without touching the shared `AbstractStore` definition other call sites depend on.
- **Files modified:** `src/modules/forms/hooks/use-change-value.ts`
- **Verification:** `bun run tsc --noEmit` exits 0 across the whole repo (previously failed only at the showcase call site); `bun build` succeeds; scoped `bunx eslint` clean (same 2 pre-existing `any`-related lint errors confirmed present before this change too, via `git stash` diff -- out of scope per the Scope Boundary rule, not touched).
- **Committed in:** `77b5416` (Task 3 commit)

---

**Total deviations:** 2 auto-fixed (2 bugs). Both isolated, minimal-blast-radius fixes required for the plan's own stated acceptance criteria (compiling `deriveDateTimeMaskPattern`'s blocks correctly; `bun run tsc --noEmit` exiting 0 for Task 3's `useChangeValue` call). No scope creep -- the `AbstractStore` core-type fix was explicitly evaluated and rejected in favor of the narrower, safer alternative.

## Issues Encountered

- **Port collision during manual showcase verification:** `localhost:3000` in this sandbox belongs to an unrelated sibling project (`inekzhi-tattoo`)'s dev server, not this repo -- an initial `curl localhost:3000/showcase/form` returned a misleading `307 → /login` from the OTHER project. This repo's own dev server was already running on port 3001 (pre-existing background process); switching to that port confirmed a `200 OK` render of `/showcase/form` with all three demo labels ("Birthdate (standalone)", "Appointment (datetime)", "Reminder time") present in the response, and exactly 3 "Open calendar" trigger buttons total across the page (2 from this plan's date+datetime demos, 1 from the pre-existing `DateRangePickerSection`; correctly 0 from the `type="time"` demo). Full interactive verification (clicking the month/year selects, confirming the datetime demo preserves a typed time-of-day across a calendar pick, visually confirming the time demo has no calendar icon) requires a real browser/human pass -- deferred to the project's standard UAT flow (same pattern as prior 13-XX plans' `13-HUMAN-UAT.md`).

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- G-08 (native-picker-suppression gap) is now FULLY closed: 13-14 resolved the architecture verdict (Vía B), this plan (13-15) delivered both requested capabilities (datetime/time variants + granular month/year navigation) on top of it.
- Full interactive/visual confirmation of the three DatePicker variants and the Calendar's new selects is recommended during the phase's next human UAT pass (see Issues Encountered).
- No blockers for closing out the remaining Phase 13 gap-closure plans.

## Self-Check: PASSED

All 9 modified files confirmed present on disk; all 3 task commits (`4c079ac`, `198ee68`, `77b5416`) confirmed in git log.

---
*Phase: 13-form-fields-styling-ui-de-forms*
*Completed: 2026-07-20*
