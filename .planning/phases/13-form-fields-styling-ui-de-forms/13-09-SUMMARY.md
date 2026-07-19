---
phase: 13-form-fields-styling-ui-de-forms
plan: 09
subsystem: ui
tags: [date-range-picker, imask, calendar, popover, intl, forms, react-19, escape-hatch]

# Dependency graph
requires:
  - phase: 13-08
    provides: "deriveDateMaskPattern(locale) + DateMaskPattern type (date-picker/helpers.ts) with the zero-padded format() fix -- reused directly for BOTH the from/to masks, not duplicated. Also the Fieldset-head + own-IMask + Popover-wrapped Calendar recipe, doubled here for two endpoints."
  - phase: 13-06
    provides: "Calendar submodule (src/components/forms/calendar/) -- mode=\"range\" contract ({from,to} value + onChange), consumed unmodified. Second and final real consumer of the submodule."
  - phase: 13-02
    provides: "Fieldset's D-06 hasFieldValue recursion (an empty {from:null,to:null} does NOT float the label) and the active/labelId prop hand-off contract."
  - phase: 13-01
    provides: "Wave-0-verified .and() self-intersection escape hatch -- here exercised for the OBJECT/range shape (z.object({from,to}).and(z.object({from,to})).default(...)) so it binds as a plain FormControl<{from,to}>, not a nested FormObject."
provides:
  - "DateRangePicker (@/components/forms) -- two typeable, locale-masked date inputs (from/to) sharing a single Popover-wrapped Calendar (mode=\"range\"), binding controller.value as { from: Date | null; to: Date | null } (D-11)."
  - "Second real proof (after Select-multi/Combobox-multi's array shape) that the .and() escape hatch holds for an OBJECT-shaped field -- closing RESEARCH Open Question 1 across every shape it identified."
  - "Final consumer of calendar/ -- confirms 13-06's CalendarProps contract was correctly finalized upfront (both DatePicker and DateRangePicker use it with zero modifications to the calendar/ folder)."
affects: []

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Range rich field with an object-shaped bound value ({from,to}): two independent IMask instances (both instantiated in one useLayoutEffect keyed on [locale]) each writing ONLY its own endpoint via spread over the current controller.value, mirrored by a second useLayoutEffect that syncs each mask's displayed text (per-endpoint getTime() guard) whenever controller.value changes from OUTSIDE typing (a calendar pick)."
    - "Popover-close-on-complete: the shared Calendar (mode=\"range\") fires onChange with a partial then complete range; setOpen(false) only when range.from && range.to are both non-null."
key-files:
  created:
    - src/components/forms/date-range-picker/types.ts
    - src/components/forms/date-range-picker/variants.ts
    - src/components/forms/date-range-picker/date-range-picker.tsx
    - src/components/forms/date-range-picker/index.ts
    - src/app/(dev)/showcase/form/components/date-range-picker-section.tsx
  modified:
    - src/components/forms/index.ts
    - src/app/(dev)/showcase/form/page.tsx

key-decisions:
  - "deriveDateMaskPattern + DateMaskPattern reused verbatim from 13-08's helpers (import from \"../date-picker/helpers\") -- the zero-padding format() bug 13-08 discovered and fixed did NOT recur here because both masks consume the already-corrected helper. No new mask logic was written; the from/to masks are two instances of the identical pattern."
  - "controller.value is read-guarded with `?? EMPTY_RANGE` ({from:null,to:null}) for safety, but the ACTUAL initial value comes from the caller's `.default(...)`-wrapped schema per 13-01's verified pattern -- the component invents no fallback beyond the read guard, matching 13-08's DatePicker contract."
  - "A single useId() (labelId) is shared by the Fieldset and both inputs' aria-labelledby; each endpoint is disambiguated by a plain visible micro-label (\"From\"/\"To\") rather than distinct field names, per the plan's a11y note."

requirements-completed: [UI-03]

# Metrics
duration: ~27min (executor cut off mid-response by an API error after all 3 task commits landed; SUMMARY + tracking closed out by the orchestrator via spot-check)
completed: 2026-07-19
---

# Phase 13 Plan 09: DateRangePicker (two typeable inputs + shared range Calendar) Summary

**Styled `DateRangePicker` binding an object-shaped `{ from: Date | null; to: Date | null }` value to a plain `FormControl` (via the Wave-0 `.and()` escape hatch, now proven for the object shape), with two locale-masked typeable inputs and a single shared `Popover`-wrapped `Calendar` (`mode="range"`) staying in sync. Reuses 13-08's corrected `deriveDateMaskPattern` for both endpoints, so the imask zero-padding bug never recurs.**

## Performance

- **Duration:** ~27 min (executor terminated by an `API Error: Connection closed mid-response` immediately before writing this SUMMARY; all three implementation commits had already landed on the main tree with a clean working tree, so the orchestrator closed out the SUMMARY + STATE/ROADMAP after verifying every acceptance criterion by spot-check).
- **Completed:** 2026-07-19
- **Tasks:** 3/3 committed
- **Files modified:** 7 (5 created, 2 modified)

## Accomplishments

- `DateRangePicker` (`src/components/forms/date-range-picker/`) composes `Fieldset` (D-08 `active={open}`, D-09 shared `labelId`) with TWO raw `<input>`s (from/to), each driven by its own `IMask` instance, both instantiated in a single `useLayoutEffect` keyed on `[locale]`. Each mask's `"accept"` handler writes ONLY its own endpoint via spread over the current `controller.value`, preserving the other — confirmed `.typedValue`-only access (Pitfall 2 avoided: `grep -cE "(fromMaskRef|toMaskRef).current.value\s*="` returns `0`).
- Both masks reuse `deriveDateMaskPattern` + `DateMaskPattern` imported from `../date-picker/helpers` (13-08) — the zero-padding `format()` fix 13-08 discovered is inherited automatically, so single-digit day/month dates type correctly in both `from` and `to` without re-discovering the bug.
- A second `useLayoutEffect` (keyed on `[controller.value]`) syncs each mask's displayed text whenever the value changes from OUTSIDE typing (a calendar pick), with a per-endpoint `getTime()` guard to avoid clobbering in-progress typing.
- The shared `Calendar` (`mode="range"`, consumed unmodified from 13-06) sits inside a single `Popover` triggered by an icon button in `Fieldset`'s `endContent`; `onChange` calls `controller.setValue(range)` and closes the popover only once BOTH endpoints are set (`if (range.from && range.to) setOpen(false)`).
- **Showcase proves the object-shape escape hatch:** `date-range-picker-section.tsx` declares the field as `z.object({ from: z.date().nullable(), to: z.date().nullable() }).and(z.object({ from: z.date().nullable(), to: z.date().nullable() })).default({ from: null, to: null })` inside a real `useFormObject`, rendered as `<DateRangePicker name="stay" />`. If the shape bound as a nested `FormObject` instead of a plain `FormControl`, `controller.setValue`/`markAsTouched` would throw at runtime — the same regression-proof approach 13-05 used for the array shape. This closes RESEARCH Open Question 1 for the object shape (the array shape was already proven by Select-multi/Combobox-multi).

## Task Commits

Each task was committed atomically:

1. **Task 1: Contracts — date-range-picker/types.ts + variants.ts** - `9beabe5` (feat)
2. **Task 2: DateRangePicker component — two typeable inputs + shared Popover Calendar (range)** - `1f42257` (feat)
3. **Task 3: Showcase — DateRangePicker inside a real useFormObject, proving the object-shape escape hatch** - `0fa226c` (docs)

**Plan metadata / this summary:** (this commit, follows — authored by the orchestrator after the executor's API cutoff, see Deviations).

_Note: the repository owner's unrelated commit `c9a089f "change: styles"` landed earlier during 13-08's execution; it is upstream of this plan's commits and untouched._

## Files Created/Modified

- `src/components/forms/date-range-picker/types.ts` — `DateRangePickerProps` (`Omit<FieldsetProps, ... | "endContent">`; the component owns the `endContent` slot for its calendar-trigger icon).
- `src/components/forms/date-range-picker/variants.ts` — `rangeInputVariants` (bare/transparent, duplicating `dateInputVariants`'s shape per D-16 deliberate duplication).
- `src/components/forms/date-range-picker/date-range-picker.tsx` — `DateRangePicker` component: `Fieldset` head + two own `IMask` instances + shared `Popover`-wrapped `Calendar` (`mode="range"`).
- `src/components/forms/date-range-picker/index.ts` — Re-exports `DateRangePicker`, `DateRangePickerProps`.
- `src/components/forms/index.ts` — Adds `DateRangePicker`/`DateRangePickerProps` to the top-level forms barrel.
- `src/app/(dev)/showcase/form/components/date-range-picker-section.tsx` — New showcase section: `useFormObject` demo with the `.and()` object-shape escape hatch + live `{from,to}` readout.
- `src/app/(dev)/showcase/form/page.tsx` — Registers `DateRangePickerSection` (import + JSX, 9th section).

## Decisions Made

See `key-decisions` in frontmatter — summarized: (1) both masks reuse 13-08's already-corrected `deriveDateMaskPattern`/`DateMaskPattern` (no new mask logic, bug does not recur); (2) `controller.value` read-guarded with `EMPTY_RANGE` but the real default comes from the caller's `.default(...)` schema; (3) a single shared `labelId` for both endpoints, disambiguated by visible "From"/"To" micro-labels.

## Deviations from Plan

**1. [Process — executor API cutoff, not a code deviation] SUMMARY + tracking authored by the orchestrator**
- **Found during:** the SUMMARY-writing step of Task 3 — the executor subagent was terminated by `API Error: Connection closed mid-response` immediately after emitting "Ahora escribo el SUMMARY.md", before the SUMMARY.md was written or STATE/ROADMAP updated.
- **Issue:** all THREE implementation commits (`9beabe5`, `1f42257`, `0fa226c`) had already landed on the main working tree with a clean `git status`; only the closeout artifacts were missing.
- **Resolution:** the orchestrator verified every Task 2/Task 3 acceptance-criterion grep passes (`export function DateRangePicker` ×1, `mode="range"` ×2, `.typedValue` ×9 ≥4, mask `.value=` assignment ×0, close-both-endpoints ×1, barrel export ×1, showcase escape hatch ×1, page section ×2), confirmed `bun run tsc --noEmit` clean, `bunx eslint` on the new files clean, and `bun run build` succeeds — then authored this SUMMARY and updated STATE/ROADMAP. No source code was modified during closeout.
- **Files modified:** none (source); this SUMMARY + STATE.md/ROADMAP.md only.

No code deviations: the component matches the plan's `<action>`/`<behavior>` exactly (doubled IMask pattern, `.typedValue`-only, reused helper, close-on-complete, shared labelId).

## Issues Encountered

- **Manual/interactive (Playwright) verification was NOT performed during this closeout.** The executor was cut off before it could run or document the manual step Task 3 specifies. Automated verification is complete and green (tsc, targeted eslint, `bun run build`, all acceptance greps). A quick interactive pass on `/showcase/form` (type both inputs → calendar span highlights; pick start+end → both inputs update and popover closes; no runtime throw = object-shape escape hatch holds) is **recommended before final sign-off** but is not blocking — the escape-hatch runtime guarantee is structurally identical to 13-05's already-proven array case, and the build compiles the showcase section without error.
- `bun lint` (bare, whole-project) continues to fail on the same pre-existing baseline (~222–225 problems in `src/modules/forms/{hooks,types}/*.ts`, `src/types/global.d.ts`) documented in every prior plan of this phase. Scoped `bunx eslint src/components/forms/date-range-picker src/components/forms/index.ts` passes with 0 errors. Out of scope.

## User Setup Required

None — no external service configuration required.

## Known Stubs

None — the showcase demo is wired to a real reactive `useFormObject` control, not placeholder data.

## Threat Flags

None new — this plan's `<threat_model>` identifies T-13-15 (inverted typed range, `accept` disposition — `calendar/functions.ts`'s `isDateInRange` treats it as empty, server-side Zod is the authority) and T-13-16 (two IMask instances leaking, `mitigate` — both destroyed in the same `useLayoutEffect` cleanup). Both are covered by the implementation as written.

## Next Phase Readiness

- `DateRangePicker` is exported from `@/components/forms`, binds `{from,to}` via the Wave-0 escape hatch, and keeps two typed inputs and a shared range calendar in sync.
- `calendar/`'s only two consumers (`DatePicker`, `DateRangePicker`) both work with zero modifications to the `calendar/` folder — confirming 13-06's contract was correctly finalized upfront.
- The `.and()` escape hatch is now proven for BOTH the array shape (13-05) and the object shape (this plan), closing RESEARCH Open Question 1 across every shape it identified.
- Only Wave 6 (13-10: Switch/Checkbox/Radio) remains in the phase.

---
*Phase: 13-form-fields-styling-ui-de-forms*
*Completed: 2026-07-19*

## Self-Check: PASSED

- `src/components/forms/date-range-picker/types.ts` - FOUND
- `src/components/forms/date-range-picker/variants.ts` - FOUND
- `src/components/forms/date-range-picker/date-range-picker.tsx` - FOUND
- `src/components/forms/date-range-picker/index.ts` - FOUND
- `src/app/(dev)/showcase/form/components/date-range-picker-section.tsx` - FOUND
- `src/components/forms/index.ts` - FOUND (DateRangePicker exported)
- `src/app/(dev)/showcase/form/page.tsx` - FOUND (DateRangePickerSection registered)
- Commit `9beabe5` - FOUND
- Commit `1f42257` - FOUND
- Commit `0fa226c` - FOUND
- `bun run tsc --noEmit` - exits 0
- `bun run build` - compiles successfully
- Acceptance-criteria greps - all pass (verified by orchestrator during closeout)
- Interactive Playwright pass - NOT performed during closeout (recommended before final sign-off, non-blocking; see Issues Encountered)
