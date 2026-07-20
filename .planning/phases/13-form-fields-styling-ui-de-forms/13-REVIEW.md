---
phase: 13-form-fields-styling-ui-de-forms
reviewed: 2026-07-19T00:00:00Z
depth: standard
files_reviewed: 24
files_reviewed_list:
  - src/components/forms/select/select.tsx
  - src/components/forms/select/types.ts
  - src/components/forms/select/variants.ts
  - src/components/forms/select/option.tsx
  - src/components/forms/select/index.ts
  - src/components/forms/combobox/combobox.tsx
  - src/components/forms/combobox/types.ts
  - src/components/forms/combobox/variants.ts
  - src/components/forms/combobox/option.tsx
  - src/components/forms/combobox/index.ts
  - src/components/forms/date-picker/date-picker.tsx
  - src/components/forms/date-picker/helpers.ts
  - src/components/forms/date-picker/types.ts
  - src/components/forms/date-picker/variants.ts
  - src/components/forms/date-picker/index.ts
  - src/components/forms/date-range-picker/date-range-picker.tsx
  - src/components/forms/date-range-picker/types.ts
  - src/components/forms/date-range-picker/variants.ts
  - src/components/forms/date-range-picker/index.ts
  - src/components/forms/calendar/calendar.tsx
  - src/components/forms/calendar/calendar-grid.tsx
  - src/components/forms/calendar/helpers.ts
  - src/components/forms/calendar/functions.ts
  - src/components/forms/calendar/types.ts
  - src/components/forms/calendar/index.ts
  - src/components/forms/radio/radio-group.tsx
  - src/components/forms/radio/radio.tsx
  - src/components/forms/radio/types.ts
  - src/components/forms/radio/variants.ts
  - src/components/forms/radio/index.ts
  - src/components/forms/checkbox/checkbox.tsx
  - src/components/forms/checkbox/variants.ts
  - src/components/forms/checkbox/index.ts
  - src/components/forms/index.ts
  - src/components/forms/variants.ts
  - src/components/forms/fieldset.tsx
  - src/components/forms/helper.ts
  - src/components/forms/types.ts
  - src/modules/forms/hooks/use-change-value.ts
  - src/modules/intl/locales/en.json
  - src/modules/intl/locales/es.json
  - src/app/(dev)/showcase/form/components/select-section.tsx
  - src/app/(dev)/showcase/form/components/combobox-section.tsx
  - src/app/(dev)/showcase/form/components/date-picker-section.tsx
  - src/app/(dev)/showcase/form/components/date-range-picker-section.tsx
  - src/app/(dev)/showcase/form/components/toggles-section.tsx
findings:
  critical: 1
  warning: 4
  info: 2
  total: 7
status: issues_found
---

# Phase 13: Code Review Report

**Reviewed:** 2026-07-19
**Depth:** standard
**Files Reviewed:** 24 (+ showcase demos, lower priority)
**Status:** issues_found

## Summary

Reviewed the rich-field components delivered by the phase-13 gap-closure plans (13-11..13-16):
`Select`, `Combobox`, `DatePicker`, `DateRangePicker`, `Calendar`, `RadioGroup`/`Radio`, `Checkbox`,
plus `Fieldset`/`variants.ts`/`helper.ts` and `use-change-value.ts`. `bun run tsc --noEmit` and
`bunx eslint` both come back clean on every file touched by this phase's actual rich-field code
(the only ESLint hits are two pre-existing `no-explicit-any` errors in `use-change-value.ts` that
predate 13-15's one-line type-widening change, and unrelated unused-var warnings in Phase-7
showcase files outside this phase's scope).

The previously-flagged critical regression **G-09 (DateRangePicker stale-closure clobbering)
is correctly fixed** — both `IMask` `"accept"` handlers now read `controller.store.getState().value`
fresh instead of a closed-over `controller.value`, exactly as `13-16-SUMMARY.md` describes. **G-07
(Combobox chip-deletion via label-forwarding) is also correctly fixed** by reordering
`BaseCombobox.Input` before `BaseCombobox.Chips` in the DOM so the native `<label>`'s "first
labelable descendant" is the input, not a chip's remove button.

However, this pass surfaced a **new, unverified-in-UAT correctness bug in `Calendar`'s keyboard
navigation** (roving `tabIndex` is updated on state changes but real DOM focus is never
imperatively moved, so arrow-key navigation is effectively non-functional for any user relying on
visible focus or screen readers) — this is exactly the class of defect UAT test #3 flagged as
"not verified live" in `13-HUMAN-UAT.md`. Additionally, several rich fields introduce **hardcoded
English UI strings** where the project's own i18n convention (and this same phase's `Calendar`
component, in the very same file set) already establishes the `next-intl` `t()` pattern, and two
accessibility gaps (ARIA grid structure, `DateRangePicker`'s unlabelled From/To inputs) reduce
usability for assistive-technology users.

## Critical Issues

### CR-01: Calendar roving-tabindex never moves real DOM focus — arrow-key navigation is non-functional

**File:** `src/components/forms/calendar/calendar.tsx:65-109`, `src/components/forms/calendar/calendar-grid.tsx:45`

**Issue:** `CalendarGrid` implements the standard roving-tabindex pattern by toggling `tabIndex={isSameDay(day, focusedDate) ? 0 : -1}` per cell, and `Calendar.moveFocus`/`handleKeyDown` update `focusedDate` state on `ArrowLeft/Right/Up/Down`/`PageUp/PageDown`. This correctly changes *which* button is next in the Tab order, but it never calls `.focus()` on the newly active DOM node. Changing an element's `tabIndex` from `0` to `-1` does **not** move actual browser focus away from it if it already has focus — the browser keeps real focus on the original element.

Concretely: a user Tabs into the grid (focus lands on the initial `focusedDate` cell), then presses `ArrowRight`. `handleKeyDown` fires (keydown bubbles from the truly-focused button), `moveFocus` updates state, React re-renders swapping `tabIndex` values — but the actual DOM-focused element never changes. The `focus-visible` ring (styled purely via CSS `:focus-visible`, `calendar-grid.tsx:52`) stays stuck on the first cell no matter how many arrow presses occur; a screen reader also keeps announcing the original cell. `Enter`/`Space` still happens to select the logically-correct `focusedDate` (state-driven), but the visible/announced focus target is wrong for the entire session, making keyboard navigation appear completely broken to any real user or screen-reader user. There is no `useRef`/`useEffect` anywhere in `calendar.tsx` or `calendar-grid.tsx` that imperatively calls `.focus()` when `focusedDate` changes (`grep -rn "focus()" src/components/forms/calendar/` returns nothing).

This is precisely the risk `13-HUMAN-UAT.md` test #3 ("Navegación por teclado del Calendar") flagged as never verified live ("la corrección del focus-management ... necesita un browser real").

**Fix:** Attach a `ref` per day-button (e.g. a `Map<string, HTMLButtonElement>` keyed by `day.getTime()`, or forward individual refs) and call `.focus()` imperatively in a `useEffect`/`useLayoutEffect` keyed on `focusedDate` in `Calendar`:

```tsx
// calendar-grid.tsx
export function CalendarGrid({ ..., cellRef }: CalendarGridProps & { cellRef: (date: Date, el: HTMLButtonElement | null) => void }) {
  return (
    <div className="grid grid-cols-7 gap-2xs" role="grid">
      {weeks.flatMap((week) =>
        week.map((day) => (
          <button
            key={day.getTime()}
            ref={(el) => cellRef(day, el)}
            ...
          />
        )),
      )}
    </div>
  );
}

// calendar.tsx
const cellRefs = useRef(new Map<number, HTMLButtonElement>());
useEffect(() => {
  cellRefs.current.get(focusedDate.getTime())?.focus();
}, [focusedDate]);
```

## Warnings

### WR-01: `minDate`/`maxDate` are enforced only for mouse clicks — keyboard selection and typed input bypass them entirely

**File:** `src/components/forms/calendar/calendar.tsx:48-63` (`handleSelectDay`), `src/components/forms/calendar/calendar-grid.tsx:32,41`, `src/components/forms/date-picker/date-picker.tsx`, `src/components/forms/date-range-picker/date-range-picker.tsx`

**Issue:** `CalendarGrid` disables a day's `<button>` when `(minDate && day < minDate) || (maxDate && day > maxDate)` — but this only blocks the mouse `onClick` path (disabled buttons don't fire click). `Calendar.moveFocus` performs no bounds check, and `handleKeyDown`'s `Enter`/`Space` case calls `handleSelectDay(focusedDate)` directly, which also never checks `minDate`/`maxDate`. A keyboard user can arrow-navigate past the calendar's visual/mouse boundary and press Enter to select a date that a mouse user cannot — the constraint is inconsistently enforced across input modalities. Separately, the typed `<input>` in both `DatePicker` and `DateRangePicker` (IMask-driven) has no awareness of `minDate`/`maxDate` at all — a user can type any date within the mask's static bounds (year 1900–2999), fully bypassing the prop.

**Fix:** Clamp `moveFocus`'s target date to `[minDate, maxDate]` (or skip disabled cells when moving), and add the same `disabled` check inside `handleSelectDay` before calling `props.onChange`. For the typed input, either validate `maskRef.current.typedValue` against `minDate`/`maxDate` on `"accept"` (rejecting/clamping out-of-range values) or document that `minDate`/`maxDate` are calendar-only affordances and range enforcement is the consuming Zod schema's responsibility (currently undocumented).

### WR-02: Hardcoded English UI strings bypass the project's i18n convention

**File:** `src/components/forms/select/select.tsx:60`, `src/components/forms/combobox/combobox.tsx:109,131`, `src/components/forms/date-picker/date-picker.tsx:78`, `src/components/forms/date-range-picker/date-range-picker.tsx:98`

**Issue:** `AGENTS.md` §i18n explicitly lists "Hardcodear strings UI en componentes" as an anti-pattern ("usá `t("namespace.key")`"), and this exact phase's own `src/components/forms/calendar/calendar.tsx` correctly follows it (`useTranslations("ui.calendar")` for `previousMonth`/`nextMonth`/`selectMonth`/`selectYear`, all present in both `en.json`/`es.json`). But four other rich fields shipped by this same phase hardcode raw English text with no i18n key:
- `select.tsx:60`: `` return `${values.length} selected`; `` (multi-select summary fallback)
- `combobox.tsx:109`: `aria-label="Remove"` on the chip-remove button
- `combobox.tsx:131`: `<span ...>No results</span>` (empty-state live region text)
- `date-picker.tsx:78` and `date-range-picker.tsx:98`: `aria-label="Open calendar"`

None of these keys exist in `src/modules/intl/locales/{en,es}.json`. A Spanish-locale user (or a screen-reader user on `es` locale) sees/hears English text in the middle of an otherwise fully localized field, and this is a codebase-wide first — `grep -rn 'aria-label="[A-Z]' src/components/` returns zero hits anywhere else in `src/components/`, confirming every other primitive already routes labels through `t()` (e.g. `pagination.tsx`, `popover-content.tsx`, `dialog-content.tsx`, `breadcrumb.tsx`).

**Fix:** Add keys under `ui.select`/`ui.combobox`/`ui.datePicker` (mirroring `ui.calendar`'s existing shape) to both locale catalogs, and consume via `useTranslations(...)` the same way `calendar.tsx` already does in this phase, e.g.:
```ts
const t = useTranslations("ui.combobox");
// ...
<BaseCombobox.ChipRemove aria-label={t("removeChip")}>
<span>{t("noResults")}</span>
```

### WR-03: `CalendarGrid` violates the ARIA grid structural contract (no `role="row"`, hidden column headers)

**File:** `src/components/forms/calendar/calendar-grid.tsx:28-65`, `src/components/forms/calendar/calendar.tsx:155-161`

**Issue:** The grid root has `role="grid"` (`calendar-grid.tsx:28`), but its `weeks.flatMap(...)` renders all day `<button role="gridcell">`s as **direct** children with no intervening `role="row"` wrapper per week. Per the WAI-ARIA grid pattern, a `grid` must own `row` children which in turn own `gridcell`/`columnheader` children — flattening rows away is an invalid "Required Owned Elements" structure that assistive tech either silently ignores (falling back to a flat list with no 7-day week grouping) or reports as broken. Compounding this, the weekday header row (`calendar.tsx:156-160`) marks every label `aria-hidden`, and it's not part of the `grid` at all nor associated to the day cells via `aria-labelledby`/`headers` — so a screen-reader user gets no day-of-week context for any cell whatsoever.

**Fix:** Wrap each `week` in a `<div role="row">`, and either give each cell an accessible name including the weekday (e.g. via `aria-label` built from `Intl.DateTimeFormat(locale, { weekday: "long" })`) or associate the header cells properly (`role="columnheader"` + `id` + `aria-describedby`/`headers` on each `gridcell`).

### WR-04: `DateRangePicker`'s "From"/"To" text labels aren't programmatically associated with their inputs

**File:** `src/components/forms/date-range-picker/date-range-picker.tsx:121-129`

**Issue:** Both the `from` and `to` `<input>` elements share the exact same `aria-labelledby={labelId}` — `labelId` only points to the single overall `Fieldset` label (e.g. "Stay dates"). The visible `<span className="text-label text-foreground/60">From</span>` / `<span>To</span>` text (lines 123, 127) has no `id` and is never referenced by either input's `aria-labelledby`. A screen-reader user tabbing between the two inputs hears the identical accessible name twice ("Stay dates", "Stay dates") with no way to distinguish which endpoint they're editing.

**Fix:** Give each span a unique `id` and combine it with `labelId` in the corresponding input's `aria-labelledby`:
```tsx
const fromLabelId = useId();
const toLabelId = useId();
// ...
<span id={fromLabelId} className="text-label text-foreground/60">From</span>
<input aria-labelledby={`${labelId} ${fromLabelId}`} ... />
// ...
<span id={toLabelId} className="text-label text-foreground/60">To</span>
<input aria-labelledby={`${labelId} ${toLabelId}`} ... />
```

## Info

### IN-01: Pre-existing `no-explicit-any` ESLint errors surfaced in a file touched by 13-15

**File:** `src/modules/forms/hooks/use-change-value.ts:35`

**Issue:** `bunx eslint` reports two `@typescript-eslint/no-explicit-any` errors on line 35 (`T = any` default generic, `deps: any[] = []`). These predate phase 13 (present since the module's original `5e75af0` commit) — 13-15's `77b5416` commit only widened the `control` parameter's union type and did not introduce these `any`s — but the file is in this phase's touched-file set and the errors are real (not warnings). Worth cleaning up opportunistically since the file is already being modified across this phase's plans.

**Fix:** Type the generic default more narrowly where feasible (`T = unknown`) and type `deps` as `unknown[]` if downstream usage allows; otherwise leave a `// eslint-disable-next-line` with a justification comment matching the module's existing convention for documented `any` escape hatches.

### IN-02: Multi-select label lookup risks a silent fallback with no diagnostic

**File:** `src/components/forms/select/select.tsx:62`, `src/components/forms/combobox/combobox.tsx:64`

**Issue:** `renderMultiSummary`/`renderChipLabel` locate an item's label via `items.find((item) => (item as SelectOptionData).value === value)?.["label" as keyof T] ?? value`. If a caller's custom `T` shape doesn't have a `value`/`label` field (a real possibility given the generic `items?: T[]` + render-prop API this phase introduced for G-04), this silently falls back to displaying the raw stored `value` with no warning — a caller could ship a broken chip/summary label without ever seeing an error or console warning during development.

**Fix:** Consider a `dev`-only `logger.warn`-style diagnostic (or a documented `resolveLabel` prop) when `items` is provided but the found item lacks a `label` field, to surface the misconfiguration during development rather than silently degrading the UI.

---

_Reviewed: 2026-07-19_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
