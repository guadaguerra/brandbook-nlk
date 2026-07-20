---
phase: 13-form-fields-styling-ui-de-forms
verified: 2026-07-19T23:59:00Z
status: gaps_found
score: 10/10 UAT gaps (G-01..G-10) code-verified closed, but 2 new blockers surfaced by fresh code review (13-REVIEW.md) + 3 human-verification items remain open
overrides_applied: 0
re_verification:
  previous_status: human_needed
  previous_score: "16/16 code must-haves, 10 UAT gaps found (G-01..G-10), 4 human-verification items pending"
  gaps_closed:
    - "G-01 — useChangeValue live-value logging wired for Select/RadioGroup/Switch/Checkbox/DatePicker/DateRangePicker standalone demos"
    - "G-02 — Select dropdown shows a real selection check mark (BaseSelect.ItemIndicator + lucide Check)"
    - "G-03 — Select chevron stays inside the Fieldset box (min-w-0/truncate/shrink-0 fix)"
    - "G-04 — Select/Combobox/RadioGroup all accept items?:T[] + children render-prop (or static children) collection API"
    - "G-05 — Combobox's role=status Empty live-region no longer leaves a visible gap above the first item"
    - "G-06 — Combobox chips render below/right of the input"
    - "G-07 — Combobox click-anywhere-removes-a-chip bug fixed via Input-before-Chips DOM reorder"
    - "G-08 — Vía B verdict documented + DatePicker gains type=date|datetime|time + Calendar gains granular month/year <select> navigation"
    - "G-09 — DateRangePicker stale-closure fix: accept handlers now read controller.store.getState().value instead of the stale render-closure controller.value"
    - "G-10 — Radio split into RadioGroup (container) + Radio (item) compound flat named exports (D-18) with the same items/children API"
  gaps_remaining:
    - "G-09 live-browser confirmation of the fix itself was never performed (13-16-SUMMARY.md explicitly flags this) — moved to human_verification"
    - "Visual/theme review of all 7 rich fields in light/dark on /showcase/form — still open (carried over)"
    - "Checkbox indeterminate dash + Radio orientation visual confirmation — still open (carried over)"
  regressions: []
gaps:
  - truth: "Calendar keyboard navigation (roving tabindex) actually moves real DOM focus, not just the tabIndex attribute"
    status: failed
    reason: "CR-01 (13-REVIEW.md, Critical): CalendarGrid toggles tabIndex={0|-1} per cell on ArrowLeft/Right/Up/Down/PageUp/PageDown, but no code anywhere in src/components/forms/calendar/ ever calls .focus() on the newly-active cell. grep -rn \"focus()\" src/components/forms/calendar/ returns zero matches. Changing tabIndex does not move real browser focus off an already-focused element, so arrow-key navigation is non-functional for sighted keyboard users (focus-visible ring never moves) and screen-reader users (announced element never changes), even though Enter/Space still selects the logically-correct focusedDate via state."
    artifacts:
      - path: "src/components/forms/calendar/calendar.tsx"
        issue: "moveFocus/handleKeyDown update focusedDate state (lines ~65-109) but never imperatively call .focus() on the corresponding DOM button"
      - path: "src/components/forms/calendar/calendar-grid.tsx"
        issue: "Renders tabIndex={isSameDay(day, focusedDate) ? 0 : -1} per cell (line 45) with no ref/cellRef callback to let the parent move focus"
    missing:
      - "A ref-per-cell mechanism (e.g. Map<number, HTMLButtonElement> keyed by day.getTime(), or a cellRef callback prop) plus a useEffect/useLayoutEffect keyed on focusedDate that calls .focus() on the matching cell"
  - truth: "New rich-field UI strings follow the project's mandatory i18n convention (AGENTS.md: 'Hardcodear strings UI en componentes' is an explicit anti-pattern — usá t(\"namespace.key\"))"
    status: failed
    reason: "WR-02 (13-REVIEW.md): four hardcoded English strings ship in this phase's own new rich-field code, with no i18n key in src/modules/intl/locales/{en,es}.json, even though this same phase's Calendar component (same file set) already correctly uses useTranslations(\"ui.calendar\") for equivalent copy. grep -rn 'aria-label=\"[A-Z]' src/components/ confirms zero hits anywhere else in src/components/, i.e. this is a first-of-its-kind convention violation introduced by Phase 13's rich fields."
    artifacts:
      - path: "src/components/forms/select/select.tsx"
        issue: "Line 60: `${values.length} selected` — hardcoded multi-select summary fallback"
      - path: "src/components/forms/combobox/combobox.tsx"
        issue: "Line 109: aria-label=\"Remove\" on chip-remove button; Line 131: <span>No results</span> empty-state text"
      - path: "src/components/forms/date-picker/date-picker.tsx"
        issue: "Line 78: aria-label=\"Open calendar\""
      - path: "src/components/forms/date-range-picker/date-range-picker.tsx"
        issue: "Line 98: aria-label=\"Open calendar\""
    missing:
      - "New keys under ui.select/ui.combobox/ui.datePicker/ui.dateRangePicker (mirroring ui.calendar's existing shape) in both en.json/es.json, consumed via useTranslations(...) exactly like calendar.tsx already does in this same phase"
human_verification:
  - test: "DateRangePicker (G-09 fix) live end-to-end interaction: type both from/to inputs, pick a start+end day in the shared range calendar, confirm both inputs and the calendar span stay in sync, and the popover closes only once both endpoints are set."
    expected: "Typing either input updates controller.value.{from,to} without clobbering the other endpoint (the bug 13-16 fixed); picking two days updates both inputs' displayed text; popover auto-closes only when both from and to are non-null; no runtime error occurs."
    why_human: "13-16-SUMMARY.md explicitly states the live-browser manual verification of the fix itself was NOT performed during execution (no Playwright/browser-automation tool available) — the code fix is grep-verified correct (controller.store.getState().value replaces the stale controller.value in both accept handlers, 0 remaining `...(controller.value ?? EMPTY_RANGE)` matches) and independently confirmed correct by the fresh 13-REVIEW.md code review, but the actual regression proof in a running browser is still outstanding."
  - test: "Visual review of all 7 rich fields (Select, Combobox, DatePicker, DateRangePicker, Switch, Checkbox, RadioGroup/Radio) in both light and dark themes on /showcase/form, focusing on the elements changed by this gap-closure cycle: Select's new check-mark indicator and chevron positioning, Combobox's repositioned chips and collapsed Empty gap, DatePicker's new datetime/time variants and Calendar's month/year <select> dropdowns."
    expected: "Popup surfaces, check marks, chips, and the new Calendar granular-navigation selects render with correct contrast/tokens/spacing in both themes, matching the showcase's ThemePair convention, with no visual regression from the DOM reorders (G-06/G-07) or new sub-components (G-02/G-10)."
    why_human: "No browser available to this verifier; tsc/eslint/build confirm the code paths exist, compile, and are wired, but visual polish/contrast/layout cannot be assessed statically."
  - test: "Checkbox indeterminate dash and RadioGroup horizontal/vertical orientation demos in toggles-section.tsx."
    expected: "The forced-indeterminate Checkbox demo shows a dash icon (not a checkmark); the two RadioGroup orientation demos visibly differ (row vs. column layout)."
    why_human: "Code wiring is confirmed in source (controller.isIndeterminate → <Minus>, orientation prop → flex-row/flex-col class) but the rendered result needs a browser to confirm."
---

# Phase 13: Form Fields Styling (UI de Forms) — Gap-Closure Verification Report

**Phase Goal:** Entregar la capa estilada de campos de formulario en `src/components/forms/`, con `Fieldset` "a la cabeza" de cada campo, incluyendo rich fields (`Select`, `Combobox`, `DatePicker`, `DateRangePicker`) y toggles (`Switch`/`Checkbox`/`Radio`) estilados sobre Base UI. Este ciclo de verificación cubre el cierre de los 10 gaps (G-01..G-10) hallados en el pase manual de UAT del dueño (`13-HUMAN-UAT.md`), ejecutado por los planes 13-11..13-16.

**Verified:** 2026-07-19T23:59:00Z (re-run against current `HEAD`, commit `ccda015`)
**Status:** gaps_found
**Re-verification:** Yes — after gap-closure cycle (plans 13-11..13-16), following up on `human_needed` initial verification

## Goal Achievement

### Observable Truths — UAT Gap Closure (G-01..G-10)

| # | Gap | Truth | Status | Evidence |
|---|-----|-------|--------|----------|
| 1 | G-01 | Non-button-emitting rich fields log their value via `useChangeValue` in the showcase | ✓ VERIFIED | `grep -rn "useChangeValue" src/app/(dev)/showcase/form/components/*.tsx` — present in `select-section.tsx:50`, `date-picker-section.tsx:22`, `date-range-picker-section.tsx:41`, `toggles-section.tsx:37-39` (switch/checkbox/radio); Combobox correctly excluded — G-01's own text never listed it |
| 2 | G-02 | Select dropdown shows a real check mark on the selected item | ✓ VERIFIED | `src/components/forms/select/option.tsx:25-27` — `BaseSelect.ItemIndicator` wrapping a lucide `Check`, mounted only when Base UI's own `selected` state is true |
| 3 | G-03 | Select chevron never escapes the Fieldset's bordered box | ✓ VERIFIED | `select/variants.ts:12` (`min-w-0` on `selectTriggerVariants`) + `select.tsx:97/101` (`min-w-0 truncate` on `BaseSelect.Value`) + `select.tsx:103` (`shrink-0` on `BaseSelect.Icon`) |
| 4 | G-04 | Select/Combobox/RadioGroup all accept `items?: T[]` + `children` render-prop or static-JSX children | ✓ VERIFIED | `items?: T[]` present in `select.tsx:18`, `combobox.tsx:18`, `radio/types.ts:53`; three-branch resolution rule (function-children+items / items-only-auto-render / static-children) confirmed in all three `key-decisions` and source |
| 5 | G-05 | Combobox's `role="status"` Empty live-region no longer leaves a visible gap above the first item | ✓ VERIFIED | `combobox/variants.ts:66-69` — visual classes moved to an inner `<span>` (`comboboxEmptyVariants`), `BaseCombobox.Empty` root stays bare (`combobox.tsx:130-132`) |
| 6 | G-06 | Combobox chips render below/right of the input | ✓ VERIFIED | `combobox.tsx:103-114` — `BaseCombobox.Input` (line 103) precedes `BaseCombobox.Chips` (line 105) in DOM order, wrapped in a `flex flex-col` column |
| 7 | G-07 | Clicking anywhere in the Fieldset box no longer deletes a chip | ✓ VERIFIED | Same DOM reorder as G-06 (Input-before-Chips) — the native `<label>`'s first labelable descendant is now the input, not a chip's remove button; independently confirmed correct by `13-REVIEW.md`'s fresh code review |
| 8 | G-08 | DatePicker/Calendar gain `type="date"\|"datetime"\|"time"` + granular month/year navigation, per the resolved Vía B decision | ✓ VERIFIED | `date-picker/types.ts` `type?: "date"\|"datetime"\|"time"`; `date-picker/helpers.ts` `deriveDateTimeMaskPattern`/`deriveTimeMaskPattern`; `calendar/calendar.tsx` two native `<select>`s (month/year) replacing the static label, `calendar/helpers.ts` `getMonthOptions` |
| 9 | G-09 | DateRangePicker's from/to sync bug (typing one endpoint clobbers the other) is fixed | ✓ VERIFIED (code) | `date-range-picker.tsx:50,56` — both `IMask` `"accept"` handlers now spread `controller.store.getState().value` (live read) instead of the stale `controller.value` closure snapshot; `grep -c "controller.value ?? EMPTY_RANGE"` inside the accept handlers = 0; independently confirmed correct by `13-REVIEW.md` ("G-09 ... is correctly fixed"). **Live-browser proof of the fix still outstanding — see Human Verification.** |
| 10 | G-10 | Radio split into `RadioGroup` (container) + `Radio` (item) compound flat named exports | ✓ VERIFIED | `radio/index.ts` — `export { Radio } from "./radio"; export { RadioGroup } from "./radio-group";` — two separate flat exports (D-18), `RadioGroup` owns the single `useFormControl` + `RadioGroupContext.Provider`, `Radio` is a pure context consumer |

**Score:** 10/10 UAT gaps closed at the code level, all cross-checked directly against source (not SUMMARY claims).

### Observable Truths — Fresh Code Review Cross-Reference (13-REVIEW.md)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 11 | Calendar roving-tabindex actually moves real DOM focus on arrow-key navigation | ✗ FAILED | `grep -rn "focus()" src/components/forms/calendar/` returns **zero matches**. `calendar-grid.tsx:45` toggles `tabIndex={isSameDay(day, focusedDate) ? 0 : -1}` but nothing calls `.focus()` on the newly-active cell when `focusedDate` state changes — this is a code-verifiable structural absence (roving tabindex requires an imperative `.focus()` call), not merely a live-browser-only concern. Confirmed as CR-01 (Critical) in `13-REVIEW.md`. |
| 12 | New rich-field UI copy routes through the project's `next-intl` i18n convention (no hardcoded UI strings) | ✗ FAILED | 4 hardcoded English strings confirmed present: `select.tsx:60` (`` `${values.length} selected` ``), `combobox.tsx:109` (`aria-label="Remove"`), `combobox.tsx:131` (`<span>No results</span>`), `date-picker.tsx:78` + `date-range-picker.tsx:98` (`aria-label="Open calendar"`). None of these keys exist in `src/modules/intl/locales/{en,es}.json`. This directly violates AGENTS.md §i18n's explicit anti-pattern list ("Hardcodear strings UI en componentes"), and this same phase's own `calendar.tsx` (same file set) correctly uses `useTranslations("ui.calendar")` for equivalent copy — proving the convention was known and available. |
| 13 | Repo-wide `tsc --noEmit` clean, `bun run build` succeeds, `eslint` on touched `src/components/forms/**` is error-free | ✓ VERIFIED | `bun run tsc --noEmit` exits 0, no output. `bun run build` completes, both `/showcase` and `/showcase/form` listed in the route table. `bunx eslint src/components/forms` — 0 errors, 0 warnings (the prior Info-level `IMask` unused-import warning was fixed in 13-14). |

**Score:** 1/3 additional truths verified; 2 FAILED (both are real, code-confirmed defects, not speculative).

### Required Artifacts (gap-closure files)

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/components/forms/select/option.tsx` | New `SelectOption` item with check mark (G-02) | ✓ VERIFIED | Present, wired |
| `src/components/forms/select/select.tsx`, `variants.ts` | `items`/children API + chevron fix (G-03/G-04) | ✓ VERIFIED | Present, wired |
| `src/components/forms/combobox/option.tsx` | New `ComboboxOption` item (G-04) | ✓ VERIFIED | Present, wired |
| `src/components/forms/combobox/combobox.tsx`, `variants.ts` | Empty-gap fix, chip reorder, `items` API (G-04/G-05/G-06/G-07) | ✓ VERIFIED | Present, wired |
| `src/components/forms/radio/radio-group.tsx` | New `RadioGroup` container (G-10) | ✓ VERIFIED | Present, wired |
| `src/components/forms/radio/radio.tsx`, `types.ts`, `index.ts` | `Radio` item + shared contracts + compound exports (G-10) | ✓ VERIFIED | Present, wired |
| `src/components/forms/date-picker/helpers.ts`, `types.ts`, `date-picker.tsx` | `type` prop + datetime/time mask derivation (G-08) | ✓ VERIFIED | Present, wired |
| `src/components/forms/calendar/calendar.tsx`, `helpers.ts` | Granular month/year `<select>` navigation (G-08) | ✓ VERIFIED | Present, wired — but see Truth #11 (focus bug) |
| `src/components/forms/date-range-picker/date-range-picker.tsx` | Stale-closure fix (G-09) | ✓ VERIFIED | Present, wired — live-browser confirmation pending |
| `src/app/(dev)/showcase/form/components/*.tsx` | All 6 showcase sections migrated to `items` API + `useChangeValue` logging | ✓ VERIFIED | Present, wired |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Repo type-checks | `bun run tsc --noEmit` | exit 0, no output | ✓ PASS |
| Production build succeeds, both showcase routes compile | `bun run build` | `/showcase`, `/showcase/form` listed in route output | ✓ PASS |
| Touched forms components lint clean | `bunx eslint src/components/forms` | 0 errors, 0 warnings | ✓ PASS |
| Calendar imperatively moves DOM focus on arrow-key nav | `grep -rn "focus()" src/components/forms/calendar/` | 0 matches | ✗ FAIL (CR-01) |
| New rich-field strings route through i18n | `grep -rn 'aria-label="[A-Z]\|`.*selected`\|<span>No results' src/components/forms/{select,combobox,date-picker,date-range-picker}/` | 4 hardcoded strings found | ✗ FAIL (WR-02) |
| All 10 UAT gap-closure commits present in git history | `git log --oneline` | `73dc3da, f974db3, 106674f` (11); `1b69c1f, 8a4d309, 64bb7f6` (12); `a687e23, 57b1d99, 5e29081` (13); `1dbaa9b` (14); `4c079ac, 198ee68, 77b5416` (15); `ff5dd86, 1c86159` (16) — all present | ✓ PASS |
| No debt markers in phase-13 touched files | `grep -rn "TBD\|FIXME\|XXX" src/components/forms/ src/app/(dev)/showcase/form/` | 0 matches | ✓ PASS |

### Requirements Coverage

| Requirement | Description | Status | Evidence |
|-------------|-------------|--------|----------|
| UI-03 | Form fields primitives (`Input`/`Textarea`/`Select`/`Checkbox`/`Radio` + rich fields) | ⚠️ SATISFIED WITH KNOWN GAPS | The full styled field set exists, all 10 UAT gaps are closed, and the architecture (Fieldset-head, Base UI wrappers, `useFormControl` binding) is sound. However, two defects genuinely introduced within this phase's own rich-field code remain unresolved: broken keyboard-focus management in `Calendar` (CR-01, affects `DatePicker`/`DateRangePicker` keyboard usability) and hardcoded UI strings bypassing the mandatory i18n convention (WR-02, affects `Select`/`Combobox`/`DatePicker`/`DateRangePicker`). These are quality/completeness gaps within an otherwise-delivered requirement, not missing artifacts. |
| UI-04 | Form composition primitives (label/error/hint composition) | ✓ SATISFIED | `Fieldset`/`FieldError` composition role unaffected by this gap-closure cycle; no regressions found |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `src/components/forms/calendar/calendar.tsx`, `calendar-grid.tsx` | n/a | Roving-tabindex pattern implemented without the required imperative `.focus()` call | 🛑 Blocker | Keyboard/screen-reader navigation inside `DatePicker`/`DateRangePicker`'s calendar popover is non-functional in practice — the visible/announced focus target never moves |
| `select/select.tsx:60`, `combobox/combobox.tsx:109,131`, `date-picker/date-picker.tsx:78`, `date-range-picker/date-range-picker.tsx:98` | — | Hardcoded English UI strings, no i18n key | 🛑 Blocker | Violates AGENTS.md's explicit, inviolable i18n anti-pattern rule; Spanish-locale users see English text mid-field; first occurrence of this pattern anywhere in `src/components/` |
| `src/components/forms/calendar/calendar.tsx`, `calendar-grid.tsx` | — | `minDate`/`maxDate` enforced only for mouse-click (`disabled` attribute); keyboard `Enter`/`Space` and typed-input paths bypass the bound | ⚠️ Warning | Inconsistent constraint enforcement across input modalities (WR-01, `13-REVIEW.md`) — not part of the G-01..G-10 UAT scope, flagged for backlog |
| `src/components/forms/calendar/calendar-grid.tsx:28-65` | — | `role="grid"` without `role="row"` children per week; weekday headers not associated to cells | ⚠️ Warning | ARIA grid structural contract violation (WR-03) — assistive tech loses week-grouping context; not part of G-01..G-10 UAT scope |
| `src/components/forms/date-range-picker/date-range-picker.tsx:121-129` | — | Both `from`/`to` inputs share the identical `aria-labelledby={labelId}`, visible "From"/"To" spans have no `id` | ⚠️ Warning | Screen-reader users hear the same accessible name twice for both endpoints (WR-04) — not part of G-01..G-10 UAT scope |

No `TBD`/`FIXME`/`XXX` debt markers found in any file touched by this gap-closure cycle.

### Human Verification Required

See frontmatter `human_verification` for the structured version. Summary:

1. **DateRangePicker G-09 fix — live end-to-end proof.** The code fix is verified correct by both this pass and the fresh code review, but no live-browser regression test was ever run against it.
2. **Visual/theme review of all 7 rich fields in light + dark** on `/showcase/form`, focused on this cycle's new UI (check marks, repositioned chips, granular Calendar navigation).
3. **Checkbox indeterminate dash + RadioGroup orientation** — visual-only confirmation, code wiring already verified.

### Gaps Summary

All 10 gaps the owner's manual UAT pass catalogued (G-01..G-10) are closed at the code level: verified directly against source, not SUMMARY claims, with matching commits present in git history, `tsc --noEmit` clean, `bun run build` succeeding for both showcase routes, and scoped `eslint` fully clean (0 errors, 0 warnings — improved from the prior pass's 1 Info-level warning).

However, this report does **not** mark the phase `passed`, for two reasons:

1. **CR-01 (blocker):** A fresh, independent code review (`13-REVIEW.md`) surfaced a real, code-verifiable defect that predates this gap-closure cycle but was never caught by the owner's UAT (test #3, "no se probó exhaustivamente"): `Calendar`'s roving-tabindex implementation updates the `tabIndex` attribute but never imperatively moves real DOM focus. This is not a live-browser-only concern — the absence of any `.focus()` call anywhere in `src/components/forms/calendar/` is directly observable via static analysis and structurally required by the roving-tabindex pattern. Keyboard/screen-reader navigation of the Calendar (used by both `DatePicker` and `DateRangePicker`) is non-functional as shipped.
2. **WR-02 (blocker):** Four hardcoded English UI strings ship in this phase's own new rich-field code, directly violating AGENTS.md's explicit, inviolable i18n anti-pattern rule — and doing so inconsistently with this same phase's own `Calendar` component, which correctly uses `useTranslations()` in the same file set.

Both are must-fix before the phase can be marked `passed`: they are genuine, code-confirmed defects in artifacts this phase claims to deliver, not merely unconfirmed human-verification items. The three remaining human-verification items (G-09 live proof, visual/theme review, checkbox/radio visual confirmation) are legitimate `human_needed` items and do not block a closure plan for CR-01/WR-02 — they should simply be re-run together once CR-01/WR-02 are fixed.

---

_Verified: 2026-07-19T23:59:00Z_
_Verifier: Claude (gsd-verifier)_
