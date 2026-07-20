---
phase: 13-form-fields-styling-ui-de-forms
verified: 2026-07-20T02:00:00Z
status: human_needed
score: 13/13 code-level must-haves verified (0 blockers, 0 gaps); 3 items remain human-verification-only
overrides_applied: 0
re_verification:
  previous_status: gaps_found
  previous_score: "10/10 UAT gaps (G-01..G-10) code-verified closed, 2 new blockers (CR-01 Calendar focus, WR-02 i18n strings)"
  gaps_closed:
    - "CR-01 (original, 13-VERIFICATION.md) — Calendar roving-tabindex now imperatively calls .focus() via 13-17 (calendar.tsx useLayoutEffect + calendar-grid.tsx cellRef plumbing)"
    - "WR-02 (original, 13-VERIFICATION.md) — hardcoded English strings in Select/Combobox/DatePicker/DateRangePicker extracted to next-intl via 13-18 (ui.select.selectedCount, ui.combobox.{removeChip,noResults}, ui.datePicker.openCalendar, ui.dateRangePicker.openCalendar)"
    - "CR-01 (new regression found by 13-REVIEW.md re-review) — 13-17's containment gate (document.activeElement.contains) broke when a keyboard-focused cell unmounts on cross-month navigation into a startOffset=0 month; fixed by commit e6e9d15 replacing the gate with a keyboardNavRef boolean set on ArrowLeft/Right/Up/Down/PageUp/PageDown and consumed+reset inside the useLayoutEffect"
    - "WR-01 (13-REVIEW.md) — DateRangePicker's visible 'From'/'To' labels were left hardcoded by 13-18's scope cut; fixed by commit 5175b1d adding ui.dateRangePicker.{from,to} keys to both catalogs and consuming via t('from')/t('to')"
    - "WR-02 (13-REVIEW.md, header-nav focus sync — distinct from the original WR-02 i18n gap) — chevron/month-select/year-select header controls only updated displayedMonth, leaving focusedDate stale and potentially absent from the rendered grid (breaking roving-tabindex's tab-reachability guarantee); fixed by commit a160469 introducing a shared goToMonth() that syncs both displayedMonth and focusedDate (clamped to day 28) across all four header controls"
    - "WR-03 (13-REVIEW.md) — getYearOptions could exclude the displayed year when minDate/maxDate is inconsistent with the current displayedMonth, producing a controlled <select> with no matching <option>; fixed by commit d8c6702 which computes minYear/maxYear via Math.min/Math.max against displayedYear, guaranteeing inclusion"
    - "IN-01 (13-REVIEW.md) — select.tsx's selectedCount used plain interpolation producing grammatically-incorrect '1 seleccionados'; fixed by commit d7b66c5 switching both catalogs to ICU plural syntax ({count, plural, one {...} other {...}})"
  gaps_remaining: []
  regressions: []
human_verification:
  - test: "Calendar keyboard navigation end-to-end in a real browser: Tab into a DatePicker/DateRangePicker's open calendar grid, press ArrowRight repeatedly across a month boundary where the destination month's day-1 falls on the locale's week-start day (e.g. en locale, Feb 2026 starts on Sunday), confirm the focus-visible ring visibly follows the cell instead of dropping to <body>; also test PageUp/PageDown and the header's month/year <select> jumps, then Tab away and confirm exactly one grid cell was ever tab-stopped through."
    expected: "Focus-visible ring moves cell-to-cell continuously including across the startOffset=0 month-boundary case that caused the original regression (CR-01 new); after any header jump (chevron or select), Tab into the grid lands on a real cell, never on nothing (WR-02 fix); Enter/Space still selects the focused day; opening the popover never steals focus from the trigger button."
    why_human: "No browser automation tool available to this verifier. The fix is code-correct by static analysis (keyboardNavRef set exactly on the six navigation keys, read-and-reset inside the useLayoutEffect keyed on focusedDate, goToMonth synchronizing focusedDate on all four header controls) and matches the exact repro scenario described in 13-REVIEW.md, but the live DOM focus movement itself requires a real rendering engine to confirm."
  - test: "Visual/theme review of all 7 rich fields (Select, Combobox, DatePicker, DateRangePicker, Switch, Checkbox, RadioGroup/Radio) in light and dark themes on /showcase/form, with particular attention to the Calendar header's two new <select> elements (month/year) and the es-locale rendering of the newly-added i18n strings (From/Desde, To/Hasta, N seleccionado(s), Quitar, Sin resultados, Abrir calendario)."
    expected: "All catalog additions render correctly in both locales without layout shift, truncation, or contrast issues; the header selects match the surrounding nav-button styling in both themes."
    why_human: "No browser available to this verifier; tsc/eslint/build confirm the code compiles and the i18n keys resolve with no drift between catalogs, but visual polish/contrast/layout cannot be assessed statically. Carried over from the prior verification pass (this item is unaffected by the CR-01/WR-01/WR-02/WR-03/IN-01 fixes)."
  - test: "DateRangePicker end-to-end interaction (typing both from/to inputs, picking a start+end day in the shared range calendar) and Checkbox indeterminate-dash / RadioGroup orientation demos in toggles-section.tsx."
    expected: "Typing either input updates controller.value.{from,to} without clobbering the other endpoint; picking two days updates both inputs; popover auto-closes only when both endpoints are set; the forced-indeterminate Checkbox shows a dash icon; the two RadioGroup orientation demos visibly differ (row vs. column)."
    why_human: "Carried over unresolved from the prior verification pass (G-09 live-browser proof, checkbox/radio visual confirmation) — code-level correctness for these was already independently confirmed in the previous cycle and is unaffected by this cycle's fixes; no browser available to close them out."
---

# Phase 13: Form Fields Styling (UI de Forms) Verification Report

**Phase Goal:** Entregar la capa estilada de campos de formulario en `src/components/forms/`, con `Fieldset` "a la cabeza" de cada campo. Incluye: (a) refactor de `Fieldset`; (b) rename de los primitives NATIVOS del módulo a `Native*`; (c) `TextField` gana `type="textarea"`; (d) rich fields estilados nuevos `Select` (single+multi), `Combobox`, `DatePicker` y `DateRangePicker` (calendario PROPIO, sin librería externa, tipeable + picker, valor `Date`); (e) `Switch`/`Checkbox`/`Radio` estilados. Base UI 1.5.0 detrás de wrappers propios; el motor reactivo de `src/modules/forms` NO se toca.

**Verified:** 2026-07-20T02:00:00Z (against current `HEAD`, commit `8ad4bfe`)
**Status:** human_needed
**Re-verification:** Yes — this run only covers the gap-closure plans 13-17/13-18 plus a subsequent code-review-and-fix cycle (13-REVIEW.md, commits `46d3c76`..`8ad4bfe`) that closed both blockers from the prior `13-VERIFICATION.md` (`gaps_found`) pass.

## Goal Achievement

### Observable Truths — Blockers Closed This Cycle

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Calendar roving-tabindex imperatively moves real DOM focus on arrow-key/PageUp/PageDown navigation (original CR-01) | ✓ VERIFIED | `calendar.tsx:63-67` — `useLayoutEffect` keyed on `[focusedDate]` calls `cellRefs.current.get(focusedDate.getTime())?.focus()`; `calendar-grid.tsx:17,43` — `cellRef` prop wired to `ref={(el) => cellRef(day, el)}` on every day button |
| 2 | The CR-01 fix's containment gate does not drop focus to `<body>` when the focused cell unmounts across a `startOffset===0` month boundary (new regression found by 13-REVIEW.md) | ✓ VERIFIED | `calendar.tsx:49,64,66` — gate replaced with `keyboardNavRef` (`useRef(false)`) set to `true` on all six navigation keys (`handleKeyDown` lines 107,112,117,122,132,138) and read-then-reset inside the effect, independent of `document.activeElement`; commit `e6e9d15` |
| 3 | New rich-field UI copy (Select/Combobox/DatePicker/DateRangePicker) routes through next-intl, no hardcoded strings | ✓ VERIFIED | `grep -rn 'aria-label="[A-Z]\|values.length} selected\|>No results<\|aria-label="Remove"\|aria-label="Open calendar"' src/components/forms/` → 0 matches; `select.tsx:62` `t("selectedCount", {count})`, `combobox.tsx` `t("removeChip")`/`t("noResults")`, `date-picker.tsx`/`date-range-picker.tsx` `t("openCalendar")` |
| 4 | DateRangePicker's visible "From"/"To" labels are localized (WR-01) | ✓ VERIFIED | `date-range-picker.tsx:125,129` — `{t("from")}` / `{t("to")}`; `ui.dateRangePicker.{from,to}` present in both `en.json`/`es.json` (`"From"`/`"To"` and `"Desde"`/`"Hasta"`) |
| 5 | Calendar header navigation (chevrons + month/year selects) keeps `focusedDate` synced so the grid never loses its single tab-reachable cell (WR-02, header-nav) | ✓ VERIFIED | `calendar.tsx:98-101,155,166,178,187` — `goToMonth()` sets both `displayedMonth` and `focusedDate` (clamped to day 28), consumed by all four header controls (prev chevron, month select, year select, next chevron) |
| 6 | `getYearOptions` always includes the currently displayed year, even when `minDate`/`maxDate` are inconsistent with `displayedMonth` (WR-03) | ✓ VERIFIED | `calendar.tsx:25-31` — `minYear`/`maxYear` computed via `Math.min`/`Math.max` against `displayedYear`, guaranteeing inclusion regardless of prop values |
| 7 | Select's multi-select summary count is grammatically correct in both languages (IN-01) | ✓ VERIFIED | `en.json:90`/`es.json:90` — ICU plural syntax `"{count, plural, one {# selected} other {# selected}}"` / `"{count, plural, one {# seleccionado} other {# seleccionados}}"` |

**Score:** 7/7 blockers from the prior verification cycle + fresh re-review are closed at the code level, cross-checked directly against source (not SUMMARY/REVIEW claims).

### Observable Truths — Regression Check (Previously-Passed Items)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 8 | Repo type-checks clean | ✓ VERIFIED | `bun run tsc --noEmit` — exit 0, no output |
| 9 | Production build succeeds, both showcase routes compile | ✓ VERIFIED | `bun run build` — compiled successfully; route table lists `/showcase`, `/showcase/form` |
| 10 | Touched forms components lint clean | ✓ VERIFIED | `bunx eslint src/components/forms` — 0 errors, 0 warnings |
| 11 | i18n catalogs stay in sync (no key drift between `en.json`/`es.json`) | ✓ VERIFIED | Programmatic key-set diff (recursive) — `only in en: []`, `only in es: []`, both catalogs 65 leaf keys |
| 12 | No debt markers (`TBD`/`FIXME`/`XXX`) in phase-13 touched files | ✓ VERIFIED | `grep -rn "TBD\|FIXME\|XXX" src/components/forms/ src/app/(dev)/showcase/form/` — 0 matches |
| 13 | UI-03/UI-04 requirement traceability intact (no regression to `Fieldset`/`FormField`/`FormError` composition) | ✓ VERIFIED | This cycle's diffs are scoped to `calendar/`, locale JSON, and 4 rich-field consumers; no changes to `fieldset.tsx`/`field-error.tsx`/form composition primitives |

**Score:** 6/6 regression checks passed — no new breakage introduced by this cycle's fixes.

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/components/forms/calendar/calendar.tsx` | `keyboardNavRef`-gated imperative focus + `goToMonth` header sync + clamped year options | ✓ VERIFIED | All three present, wired, commits `e6e9d15`/`a160469`/`d8c6702` |
| `src/components/forms/calendar/calendar-grid.tsx` | `cellRef` callback plumbing (from 13-17, unchanged this cycle) | ✓ VERIFIED | Present, wired |
| `src/components/forms/date-range-picker/date-range-picker.tsx` | `ui.dateRangePicker.{from,to}` consumption | ✓ VERIFIED | Present, wired, commit `5175b1d` |
| `src/modules/intl/locales/{en,es}.json` | `ui.dateRangePicker.{from,to}` keys + ICU plural `ui.select.selectedCount` | ✓ VERIFIED | Present in both, identical shape, valid JSON |

### Key Link Verification

| From | To | Via | Status | Details |
|------|-----|-----|--------|---------|
| `calendar.tsx handleKeyDown` | `useLayoutEffect` focus move | `keyboardNavRef` boolean flag | ✓ WIRED | Set true on 6 nav keys, read+reset in effect |
| `calendar.tsx` header controls (×4) | `focusedDate` state | `goToMonth()` helper | ✓ WIRED | All 4 controls (prev/month-select/year-select/next) call `goToMonth`, none call `setDisplayedMonth` directly anymore |
| `select.tsx`/`combobox.tsx`/`date-picker.tsx`/`date-range-picker.tsx` | `next-intl` catalogs | `useTranslations("ui.<component>")` | ✓ WIRED | Namespaces match catalog structure exactly, keys resolve, no drift |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Repo type-checks | `bun run tsc --noEmit` | exit 0, no output | ✓ PASS |
| Production build succeeds | `bun run build` | compiled successfully, `/showcase`, `/showcase/form` in route table | ✓ PASS |
| Touched forms components lint clean | `bunx eslint src/components/forms` | 0 errors, 0 warnings | ✓ PASS |
| No hardcoded rich-field UI strings remain | `grep -rn 'aria-label="[A-Z]...` (see truth #3) | 0 matches | ✓ PASS |
| i18n catalogs have no key drift | recursive key-set diff | `[]`/`[]`, 65/65 | ✓ PASS |
| Fix commits present in git history | `git log e6e9d15..d7b66c5 --oneline` | `e6e9d15, 5175b1d, a160469, d8c6702, d7b66c5` all present | ✓ PASS |
| No debt markers in touched files | `grep -rn "TBD\|FIXME\|XXX"` | 0 matches | ✓ PASS |

### Requirements Coverage

| Requirement | Description | Status | Evidence |
|-------------|-------------|--------|----------|
| UI-03 | Form fields primitives (`Input`/`Textarea`/`Select`/`Checkbox`/`Radio` + rich fields) | ✓ SATISFIED | All 10 UAT gaps (G-01..G-10, prior cycle) + both blockers from the prior verification (CR-01, WR-02-i18n) + the fresh re-review's 5 findings (CR-01-regression, WR-01, WR-02-header-nav, WR-03, IN-01) are now closed at the code level; `bunx eslint`/`tsc`/`build` all clean |
| UI-04 | Form composition primitives (label/error/hint composition) | ✓ SATISFIED | Unaffected by this cycle's changes; no regressions found |

Orphaned requirements check: `REQUIREMENTS.md` maps only `UI-03`/`UI-04` to Phase 13 (lines 218-219, both marked "Complete (13-10)"); both are declared across multiple plans' `requirements:` frontmatter (13-01 through 13-18). No orphaned requirement IDs found.

### Anti-Patterns Found

None in files touched by this verification cycle (13-17, 13-18, and the subsequent CR-01/WR-01/WR-02/WR-03/IN-01 fix commits). The out-of-scope, uncommitted owner edits to `src/components/forms/checkbox/checkbox.tsx`, `src/components/forms/checkbox/variants.ts`, and `src/app/(dev)/showcase/form/components/toggles-section.tsx` (adding an error-state color override to `Checkbox`) are unrelated to this phase's gap-closure scope and were left untouched per the task's explicit instruction.

### Human Verification Required

See frontmatter `human_verification` for the structured version. Summary:

1. **Calendar keyboard navigation live proof** — the exact `startOffset===0` cross-month regression scenario from 13-REVIEW.md's CR-01, plus the header-nav-then-Tab scenario from WR-02, both need a real browser to confirm the focus-visible ring behaves as the code implies.
2. **Visual/theme review** of all 7 rich fields in light/dark, focused on the Calendar header's new selects and the newly localized strings rendering correctly in `es` locale — carried over from the prior cycle, unaffected by this cycle's fixes.
3. **DateRangePicker end-to-end interaction + Checkbox indeterminate/RadioGroup orientation visual confirmation** — carried over unresolved items from the prior verification pass, code-level correctness already independently confirmed, no browser available to close them out.

None of these are new gaps — all are either genuinely un-closeable without a browser, or explicitly carried over from the prior cycle's `human_verification` list without regression.

### Gaps Summary

No code-level gaps remain. This verification cycle traced both blockers reported by the immediately prior `13-VERIFICATION.md` (CR-01 focus, WR-02 i18n) through to their gap-closure plans (13-17, 13-18), confirmed a fresh code review (`13-REVIEW.md`) subsequently caught 5 additional issues — including a genuine regression in 13-17's own fix (CR-01, new) — and independently verified each of the 5 fix commits (`e6e9d15`, `5175b1d`, `a160469`, `d8c6702`, `d7b66c5`) against source, not against the review's or summaries' claims. All fixes are structurally sound: the `keyboardNavRef` approach correctly sidesteps the `document.activeElement` gate's unmount race, `goToMonth` correctly threads `focusedDate` sync through all four header controls, `getYearOptions` correctly guarantees inclusion of the displayed year, and both i18n catalogs are drift-free and ICU-plural-correct. `tsc`, `eslint`, and `build` are all clean.

The phase is held at `human_needed` (not `passed`) solely because 3 items require live-browser confirmation that no tool available to this verifier can perform — none of them are speculative or newly discovered; two are carried over unchanged from the prior verification cycle, and the third (Calendar focus/tab-reachability) is the direct live-browser counterpart of code that has now been independently confirmed correct by two separate review passes (13-REVIEW.md and this verification).

---

_Verified: 2026-07-20T02:00:00Z_
_Verifier: Claude (gsd-verifier)_
