---
phase: 13-form-fields-styling-ui-de-forms
plan: 08
subsystem: ui
tags: [date-picker, imask, calendar, popover, intl, forms, react-19]

# Dependency graph
requires:
  - phase: 13-06
    provides: "Calendar submodule (src/components/forms/calendar/) -- finalized CalendarProps discriminated union, mode=\"single\" contract consumed unmodified here."
  - phase: 13-07
    provides: "Rich-field recipe (Fieldset-head + controlled Root + Portal/Positioner/Popup + active/labelId hand-off) that Select/Combobox established, mirrored here with Popover instead of a Base UI primitive."
  - phase: 13-02
    provides: "Fieldset's D-06 hasFieldValue fix (Date-typed values float the label correctly) and the active/labelId prop hand-off contract."
provides:
  - "DatePicker (@/components/forms) -- hybrid typeable + picker date field: raw <input> with its own locale-driven IMask instance (reads/writes .typedValue, a Date, never .value, a string) + Calendar (mode=\"single\") inside a Popover triggered by an icon button in Fieldset's endContent."
  - "deriveDateMaskPattern(locale) (date-picker/helpers.ts) -- locale-driven imask Date pattern/blocks/format/parse derived from Intl.DateTimeFormat's formatToParts field order and separator, with a corrected zero-padded format() (see key-decisions)."
  - "First proof, in real interactive use, that Calendar's mode=\"single\" contract (13-06) and serialize()'s Date-to-ISO submit-boundary conversion (unchanged) both work end-to-end with a live reactive control."
affects: ["13-09 (DateRangePicker) -- will reuse deriveDateMaskPattern's zero-padding fix and the same Popover+Calendar recipe with mode=\"range\""]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Rich field with a non-string bound value (Date): own IMask instance (useLayoutEffect keyed on [locale]) reading/writing .typedValue exclusively, mirrored by a second useLayoutEffect that syncs the mask's displayed text whenever controller.value changes from OUTSIDE typing (calendar pick), compared by getTime() to avoid clobbering in-progress typing."
    - "Zero-padded format() for imask MaskedDate: Intl.DateTimeFormat(locale).format(date) does not zero-pad single-digit day/month, but a fixed-width mask (blocks maxLength 2/2/4) always produces zero-padded text -- MaskedDate.isDateExist()'s format(parse(str)).indexOf(str) substring check silently rejects the mask's last character whenever day or month is 1-9 unless format() is built with explicit .padStart() using the same order/sep already derived from formatToParts."
key-files:
  created:
    - src/components/forms/date-picker/types.ts
    - src/components/forms/date-picker/variants.ts
    - src/components/forms/date-picker/helpers.ts
    - src/components/forms/date-picker/date-picker.tsx
    - src/components/forms/date-picker/index.ts
    - src/app/(dev)/showcase/form/components/date-picker-section.tsx
  modified:
    - src/components/forms/index.ts
    - src/app/(dev)/showcase/form/page.tsx

key-decisions:
  - "deriveDateMaskPattern's format() does NOT use new Intl.DateTimeFormat(locale).format(date) as the plan's illustrative snippet showed -- spike-verified (throwaway scripts/dev/ script, run then deleted, same convention as 13-01/13-06) that Intl's natural output is unpadded (\"1/15/2024\", not \"01/15/2024\"), which permanently froze typed input one digit short for any date with a single-digit day or month (imask's internal MaskedDate.isDateExist substring check never matched). Fixed by building the formatted string manually with explicit .padStart(2/2/4, \"0\") per segment, reusing the same order/sep this function already derives from Intl.DateTimeFormat's formatToParts -- keeps the round-trip symmetric with what the fixed-width mask actually typed, for both en (m/d/Y) and es (d/m/Y)."
  - "helpers.ts's deriveDateMaskPattern gained an explicit DateMaskPattern return type (Omit<MaskedDateOptions,\"mask\"> & { mask: DateConstructor }, exported) instead of an inferred return -- an untyped return produced a TS union-inference mismatch when passed to IMask()'s generic Opts extends FactoryArg, and format's signature was narrowed to accept null (imask's DateValue = Date | null) instead of Date-only, satisfying MaskedDateOptions.format's strict contravariant property-function type. DatePicker's own maskRef is typed InputMask<DateMaskPattern> (not InputMask<any>, unlike the pre-existing NativeInput precedent) to avoid a new @typescript-eslint/no-explicit-any error in a file this plan created."

requirements-completed: [UI-03]

# Metrics
duration: ~19min
completed: 2026-07-19
---

# Phase 13 Plan 08: DatePicker (Fieldset-head, typeable input + Popover calendar) Summary

**Hybrid typeable + picker `DatePicker` binding a native `Date` (not a string) to `controller.value` -- own locale-driven `IMask` instance for direct typing, `Calendar` (`mode="single"`, 13-06) inside a `Popover` (Phase 6) for point-and-click, both paths verified converging on the identical value via a live Playwright pass against the running dev server, including a real bug fix in imask's date-format round-trip.**

## Performance

- **Duration:** ~19 min
- **Started:** 2026-07-19T05:32:51Z
- **Completed:** 2026-07-19T05:51:02Z
- **Tasks:** 3/3 completed
- **Files modified:** 8 (6 created, 2 modified)

## Accomplishments

- `DatePicker` (`src/components/forms/date-picker/`) composes `Fieldset` (D-08 `active`, D-09 `labelId`) with a raw `<input>` driven by its own `IMask` instance (`useLayoutEffect` keyed on `[locale]`) reading/writing `.typedValue` exclusively -- confirmed zero occurrences of `NativeInput`'s `.value`-string sync bug (Pitfall 2, `grep -c "maskRef.current.value\s*="` returns `0`).
- A second `useLayoutEffect` syncs the mask's displayed text whenever `controller.value` changes from OUTSIDE typing (a calendar pick), comparing by `getTime()` to avoid clobbering in-progress typing with an equal value.
- The calendar trigger is an icon-only button in `Fieldset`'s `endContent` (not the whole box) -- the text input remains directly typeable/selectable at all times, and `active={open}` keeps the Fieldset ring visible while the portaled Popover is open (confirmed visually via screenshot).
- **Critical bug found and fixed via a spike script (Rule 1), not present in the plan's illustrative snippet:** `deriveDateMaskPattern`'s `format` function, if built with `new Intl.DateTimeFormat(locale).format(date)` as the plan literally showed, silently and permanently rejects the last typed character of any date whose day or month is a single digit (1-9) -- roughly half of all real dates. Root cause: imask's internal `MaskedDate.isDateExist()` does a substring check between the mask's always-zero-padded typed text (fixed-width blocks, maxLength 2/2/4) and this `format()`'s output; `Intl.DateTimeFormat` does not zero-pad (`"1/15/2024"`, not `"01/15/2024"`), so the check never matches once the mask reaches its final character, and `doValidate` rolls back that keystroke forever. Verified with a throwaway `scripts/dev/13-08-mask-spike*.mjs` script (multiple iterations, run then deleted before each task commit, same convention as 13-01/13-06) that isolated the exact mechanism (traced through `imask/esm/masked/{date,range,pattern}.js`) before and after the fix, for both a double-digit date (`12/25/2024`, worked either way) and a single-digit one (`01/15/2024`, only worked after the fix). Fixed by building the formatted string manually with explicit `.padStart()` per segment, reusing the same `order`/`sep` already derived from `Intl.DateTimeFormat`'s `formatToParts`.
- Live demo in `/showcase/form`: a standalone `DatePicker` (`useFormControl(z.date().nullable().default(null))`, `minDate`/`maxDate` ±5 years) with a readout of `controller.value?.toISOString()`. **Manually verified interactively via a scratch Playwright script against the already-running dev server** (same closing-the-manual-verification-gap pattern 13-07 established): typing `"01152024"` produces `"01/15/2024"` in the input and updates the readout to `2024-01-15T03:00:00.000Z`; opening the calendar (screenshot confirms January 2024 displayed with the 15th highlighted, matching the typed value, and the Fieldset ring active) and clicking day 10 updates BOTH the input display (`"01/10/2024"`) and the readout (`2024-01-10T03:00:00.000Z`) to the same `Date`; switching the locale cookie to `es` reorders the mask to day/month/year (typing `"05"` fills the day block first) and re-renders the calendar header/weekdays in Spanish with a Monday-first week (screenshot: "Julio De 2026", "L M X J V S D").

## Task Commits

Each task was committed atomically:

1. **Task 1: Contracts -- date-picker/types.ts + variants.ts + helpers.ts (mask derivation)** - `4e75734` (feat)
2. **Task 2: DatePicker component -- typeable input (own IMask) + Popover-wrapped Calendar** - `d018b15` (feat)
3. **Task 3: Showcase -- DatePicker typing + picking sync, en/es locale check** - `3369788` (docs, includes the format() zero-padding fix)

**Plan metadata / this summary:** (this commit, follows)

_Note: An unrelated commit (`c9a089f "change: styles"`) landed between Task 2 and Task 3 -- made directly by the repository owner outside this plan's execution (touching `experience-section.tsx`/`profile-section.tsx`, pre-existing working-tree changes unrelated to `date-picker/`), not created or staged by this execution. Left untouched, out of this plan's scope._

## Files Created/Modified

- `src/components/forms/date-picker/types.ts` - `DatePickerProps` (`Omit<FieldsetProps, ... | "endContent">` -- the component owns that slot).
- `src/components/forms/date-picker/variants.ts` - `dateInputVariants` (bare/transparent, mirrors `textFieldVariants`).
- `src/components/forms/date-picker/helpers.ts` - `deriveDateMaskPattern(locale)` + exported `DateMaskPattern` type; zero-padded `format()` (Rule 1 fix, see key-decisions).
- `src/components/forms/date-picker/date-picker.tsx` - `DatePicker` component: `Fieldset` head + own `IMask` instance + `Popover`-wrapped `Calendar` (`mode="single"`) triggered by an icon button in `endContent`.
- `src/components/forms/date-picker/index.ts` - Re-exports `DatePicker`, `DatePickerProps`.
- `src/components/forms/index.ts` - Adds `DatePicker`/`DatePickerProps` to the top-level forms barrel.
- `src/app/(dev)/showcase/form/components/date-picker-section.tsx` - New showcase section: standalone demo with live `toISOString()` readout.
- `src/app/(dev)/showcase/form/page.tsx` - Registers `DatePickerSection` (import + JSX, 8th section).

## Decisions Made

See `key-decisions` in frontmatter -- summarized: (1) `format()` rebuilt with explicit zero-padding instead of `Intl.DateTimeFormat(locale).format()` directly (Rule 1 bug fix, the single most significant deviation in this plan); (2) `deriveDateMaskPattern` given an explicit exported return type (`DateMaskPattern`) to satisfy `IMask()`'s generic inference and `format`'s strict contravariant signature, and reused in `DatePicker`'s `maskRef` typing to avoid introducing a new `any`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] `deriveDateMaskPattern`'s `format()` silently rejected typed dates with a single-digit day or month**
- **Found during:** Task 3, during the manual Playwright verification step the plan itself requires -- typing `"01152024"` froze at `"01/15/202"` (last digit never accepted) and the live readout stayed `"unset"`.
- **Issue:** The plan's `<interfaces>` block reproduces `format: (date: Date) => new Intl.DateTimeFormat(locale).format(date)` verbatim as "verified... implement exactly this." `Intl.DateTimeFormat("en").format(new Date(2024,0,15))` returns `"1/15/2024"` (no leading zero), while the mask's fixed-width blocks (`d`/`m` `maxLength: 2`) always produce zero-padded text (`"01/15/2024"`). imask's internal `MaskedDate.doValidate` calls `isDateExist(this.value)` once the mask is fully typed (`isComplete`), which does `this.format(this.parse(str), this).indexOf(str) >= 0` -- the unpadded format output never contains the padded typed string as a substring, so the mask's own validation rejects (rolls back) the final keystroke, permanently. Isolated the exact mechanism with a throwaway `scripts/dev/13-08-mask-spike*.mjs` script (multiple iterations tracing `imask/esm/masked/{date,range,pattern}.js`), confirmed double-digit dates (`12/25/2024`) worked fine (format output happens to match) while single-digit ones (`01/15/2024`) did not -- proving the bug is universal to ~half of all real dates, not an edge case.
- **Fix:** Rebuilt `format()` to construct the string manually with `.padStart(2/2/4, "0")` per segment (day/month/year), joined via the SAME `order`/`sep` this function already derives from `Intl.DateTimeFormat(locale).formatToParts()` -- keeping the round-trip symmetric with what the mask actually typed, for any locale.
- **Files modified:** `src/components/forms/date-picker/helpers.ts`
- **Verification:** Re-ran the spike script (fixed version): `01152024` → `01/15/2024`, `typedValue: 2024-01-15T03:00:00.000Z`. Re-ran the full Playwright verification against the live dev server: typing now produces the correct readout, calendar picking still converges to the same value, `es` locale still reorders correctly. `bun run tsc --noEmit` and `bun run build` both pass.
- **Committed in:** `3369788` (Task 3 commit -- the fix and the showcase section were verified/committed together since the bug was only surfaced by Task 3's own required manual verification step).

**2. [Rule 1 - Type fix] `deriveDateMaskPattern` needed an explicit return type**
- **Found during:** Task 2, `bun run tsc --noEmit` after writing `date-picker.tsx`.
- **Issue:** An inferred (untyped) return from `deriveDateMaskPattern` caused `IMask(el, deriveDateMaskPattern(locale))`'s generic `Opts extends FactoryArg` to resolve to the wrong union branch during inference, producing a spurious `mask: MaskedDate` mismatch error unrelated to the actual runtime-correct config. Additionally, `format`'s inferred `(date: Date) => string` signature failed strict property-function contravariance against `MaskedDateOptions.format`'s declared `(value: DateValue, masked: Masked) => string` (`DateValue = Date | null`).
- **Fix:** Added an explicit, exported `DateMaskPattern` return type (`Omit<MaskedDateOptions, "mask"> & { mask: DateConstructor }`, reproducing imask's internal, non-exported `MaskedDateFactoryOptions`) and widened `format`'s parameter to accept `null`. `date-picker.tsx`'s `maskRef` is typed `useRef<InputMask<DateMaskPattern> | null>` (not `InputMask<any>`, which would have introduced a new `@typescript-eslint/no-explicit-any` error in a file this plan created, unlike the pre-existing `any` in `NativeInput` which is out of scope).
- **Files modified:** `src/components/forms/date-picker/helpers.ts`, `src/components/forms/date-picker/date-picker.tsx`
- **Verification:** `bun run tsc --noEmit` exits 0; targeted `bunx eslint src/components/forms/date-picker/` reports 0 errors (1 pre-existing, plan-mandated warning, see Issues Encountered).
- **Committed in:** `d018b15` (Task 2 commit).

---

**Total deviations:** 2 auto-fixed (both Rule 1 -- one a real functional bug affecting typed input for most dates, one a TS type-inference fix). No scope creep -- both fixes were required for the plan's own must-have truths ("the user can type a date directly into DatePicker's input... OR pick one from the calendar... both paths update the exact same controller.value") to actually hold.

## Issues Encountered

- `bun lint` (bare, whole-project invocation, as literally specified in this plan's `<verify>` block) fails with the same pre-existing baseline documented in every prior plan of this phase (225 problems as of this plan, all in `src/modules/forms/{hooks,types}/*.ts`, `src/types/global.d.ts`, and one unrelated file touched by the repository owner's own concurrent commit `c9a089f` -- none in this plan's own files). Scoped `bunx eslint src/components/forms/date-picker/ "src/app/(dev)/showcase/form/components/date-picker-section.tsx" "src/app/(dev)/showcase/form/page.tsx" src/components/forms/index.ts` passes with 0 errors, 1 warning (see below). Logged as out-of-scope per the SCOPE BOUNDARY rule, consistent with 13-06/13-07's own documented workaround.
- `helpers.ts` line 1 (`import IMask, { MaskedRange } from "imask"`) carries one pre-existing `@typescript-eslint/no-unused-vars` warning for the default `IMask` import -- this exact import line is required verbatim by Task 1's own acceptance criteria (`grep -n "import IMask, { MaskedRange } from \"imask\""`), and `IMask` (the runtime value) is only actually invoked in `date-picker.tsx` (a different file), not in `helpers.ts` itself. It's a warning, not an error (project's `@typescript-eslint/no-unused-vars` is configured as `"warn"`, and `bun lint` has no `--max-warnings`), so it does not affect any exit code. Left as-is per the plan's literal, explicit requirement.

## User Setup Required

None - no external service configuration required.

## Known Stubs

None -- the showcase demo is fully wired to a real reactive control (`useFormControl`), not placeholder/mock data. Verified interactively (not just statically) via Playwright: typing, calendar picking, sync between both paths, and locale switching all work against live component state, including a real bug fix discovered and resolved during that verification.

## Threat Flags

None -- this plan's own `<threat_model>` identifies two `mitigate`-disposition threats (T-13-13 malformed typed input, T-13-14 IMask instance leak across locale changes/unmounts), both already covered by the implementation as written: `imask`'s `blocks` constrain each segment's numeric range before `parse` ever runs (client-side UX only, server-side Zod `safeParseAsync` remains the real trust boundary, unchanged), and the `useLayoutEffect` cleanup calls `maskRef.current?.destroy()` on every `[locale]` change and unmount. No new undocumented surface was introduced.

## Next Phase Readiness

- `DatePicker` is exported from `@/components/forms`, binds a native `Date` (never a string) to `controller.value`, and both its typing and calendar-picking paths are verified -- via live Playwright interaction, not just static/type checks -- to converge on the identical value.
- `Calendar`'s `mode="single"` contract (13-06) is now proven correct in real interactive use for the first time, and `serialize()`'s unchanged `Date`→ISO submit-boundary conversion needed zero modification.
- **The zero-padding `format()` fix and the `DateMaskPattern` typing pattern are directly reusable by 13-09 (DateRangePicker)**, which will face the identical imask date-format round-trip issue for its two `MaskedDate` instances (from/to) -- flagging this explicitly so 13-09 does not have to re-discover the same bug from scratch.
- Automated verification (`tsc`, targeted `eslint`, `bun run build`) all passed clean. No blockers.

---
*Phase: 13-form-fields-styling-ui-de-forms*
*Completed: 2026-07-19*

## Self-Check: PASSED

- `src/components/forms/date-picker/types.ts` - FOUND
- `src/components/forms/date-picker/variants.ts` - FOUND
- `src/components/forms/date-picker/helpers.ts` - FOUND
- `src/components/forms/date-picker/date-picker.tsx` - FOUND
- `src/components/forms/date-picker/index.ts` - FOUND
- `src/app/(dev)/showcase/form/components/date-picker-section.tsx` - FOUND
- `src/components/forms/index.ts` - FOUND
- `src/app/(dev)/showcase/form/page.tsx` - FOUND
- Commit `4e75734` - FOUND (`git log --oneline --all | grep 4e75734`)
- Commit `d018b15` - FOUND (`git log --oneline --all | grep d018b15`)
- Commit `3369788` - FOUND (`git log --oneline --all | grep 3369788`)
- `bun run tsc --noEmit` - exits 0
- `bun run build` - compiles successfully; `/showcase/form` renders with the new DatePicker section present
- Interactive Playwright pass against the running dev server (`localhost:3001`) confirmed: typing "01152024" produces "01/15/2024" and updates the readout to `2024-01-15T03:00:00.000Z`; picking day 10 from the calendar updates both the input display and the readout to `2024-01-10T03:00:00.000Z`; switching the locale cookie to `es` reorders the mask to day/month/year and renders the calendar header/weekdays in Spanish (Monday-first week) -- screenshots confirmed visually.
