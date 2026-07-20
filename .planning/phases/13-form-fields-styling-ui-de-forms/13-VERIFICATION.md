---
phase: 13-form-fields-styling-ui-de-forms
verified: 2026-07-19T22:17:58Z
status: gaps_found
score: 16/16 code-level must-haves verified, but human UAT (2026-07-19) found 10 gaps requiring closure — see ## Gaps (Human UAT)
overrides_applied: 0
human_verification:
  - test: "DateRangePicker (13-09) end-to-end interaction: type both `from`/`to` inputs, pick a start+end day in the shared calendar, confirm both inputs and the calendar span stay in sync, and the popover closes only once both endpoints are set."
    expected: "Typing either input updates `controller.value.{from,to}` without clobbering the other endpoint; picking two days in the calendar updates both typed inputs' displayed text; popover auto-closes only when both `from` and `to` are non-null; no runtime error (`controller.markAsTouched is not a function`) occurs, proving the object-shape `.and()` escape hatch holds live."
    why_human: "13-09-SUMMARY.md explicitly records that its interactive Playwright pass was not performed (executor hit an API cutoff) — this is the one rich field in the phase with zero live-browser confirmation, unlike 13-07/13-08 which closed this gap for themselves."
  - test: "Visual review of all seven new rich fields (Select, Combobox, DatePicker, DateRangePicker, Switch, Checkbox, Radio) in both light and dark themes on /showcase/form."
    expected: "Popup surfaces (solid/outline/glass), Fieldset ring (data-active), chips, and toggle controls render with correct contrast/tokens in both themes, matching the established showcase `ThemePair` convention."
    why_human: "No browser available to this verifier; grep/tsc/build confirm the code paths exist and compile, but visual polish/contrast cannot be assessed statically."
  - test: "Calendar keyboard navigation (ArrowLeft/Right/Up/Down, Enter/Space, PageUp/PageDown) inside DatePicker's and DateRangePicker's popover."
    expected: "Roving tabindex moves focus one day/week at a time, crosses month boundaries correctly, Enter/Space selects the focused day, PageUp/PageDown shifts the displayed month without changing focused day-of-month."
    why_human: "Logic is present and grep-verified in calendar.tsx/calendar-grid.tsx, but focus-management correctness (DOM focus actually following `tabIndex={0}`) needs a live browser to confirm — jsdom/static review cannot observe real focus behavior."
  - test: "Checkbox indeterminate dash and Radio horizontal/vertical orientation demos in toggles-section.tsx."
    expected: "The second Checkbox demo (forced `indeterminate()`) shows a dash icon instead of a checkmark; the Radio group visibly re-flows between row and column layout across the two orientation demos."
    why_human: "Visual-only confirmation; code wiring (`controller.isIndeterminate` → `<Minus>`, `orientation` → flex-direction class) is verified in source but the rendered result needs a browser."
---

# Phase 13: Form Fields Styling (UI de Forms) Verification Report

**Phase Goal:** Entregar la capa estilada de campos de formulario en `src/components/forms/`, con `Fieldset` "a la cabeza" de cada campo. Incluye: (a) refactor de `Fieldset` (perf useShallow, hasValue no-string, data-disabled real, prop `active` para focus con popup portaleado, a11y aria-labelledby); (b) rename de los primitives NATIVOS del módulo a `Native*`; (c) `TextField` gana `type="textarea"`; (d) rich fields estilados nuevos `Select` (single+multi), `Combobox`, `DatePicker` y `DateRangePicker` (calendario PROPIO sin librería externa, tipeable + picker, valor `Date`); (e) `Switch`/`Checkbox`/`Radio` estilados. Base UI detrás de wrappers propios; el motor reactivo de `src/modules/forms` y el bridge de errores de `<Form>` NO se tocan.

**Verified:** 2026-07-19T22:17:58Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Gaps (Human UAT)

El código verificó 16/16 must-haves, pero el pase manual del dueño (2026-07-19, ver `13-HUMAN-UAT.md`) encontró 10 gaps. La fase NO se marca completa hasta cerrarlos.

| ID | Componente | Sev | Gap |
|----|-----------|-----|-----|
| G-01 | Showcase | 🟡 | Logs vía `useChangeValue` para componentes sin `<button>` de emisión (Select standalone, Radio, Switch, Checkbox, DatePicker, DateRangePicker). |
| G-02 | Select | 🟡 | El item seleccionado en el dropdown no muestra check/marca — no se identifica la selección. |
| G-03 | Select | 🔴 | El ancho del box no incluye la zona del chevron (la flecha queda fuera). |
| G-04 | Select + Combobox | 🟡 | API: aceptar `children` con `<Option>` + props `items?: T[]` (T user-defined) y `children: ReactNode \| ((item: T, i: number, arr: T[]) => ReactNode)` (render-prop). |
| G-05 | Combobox | 🔴 | `<div role="status">` (live region Base UI) mete un hueco arriba del primer item. Colapsar. |
| G-06 | Combobox | 🟡 | Chips deben ir ABAJO del input, alineados a la derecha. |
| G-07 | Combobox | 🔴 | Bug: click en cualquier parte del fieldset elimina chips. |
| G-08 | DatePicker | 🟡 | Usar `<input type="date"\|"datetime-local"\|"time">` + custom calendar como picker, DESHABILITANDO el picker nativo (spike Wave-0 para verificar si es suprimible cross-browser; fallback: imask mimetizando nativo). Agregar variantes datetime/time + navegación granular mes/año. |
| G-09 | DateRangePicker | 🔴 | CRÍTICO — sync from/to roto: escribir una fecha borra la otra; el picker resetea ambas. |
| G-10 | Radio | 🟡 | Split en `RadioGroup` + `Radio` (compound flat named exports, D-18) con la misma API `items`/`children` de G-04. |

**Decisión clave (G-08)** resuelta con el dueño: mantener el calendario custom + inputs nativos con picker nativo deshabilitado; si no es suprimible en todos los browsers, imask mimetizando nativo. Detalle en `13-HUMAN-UAT.md`.

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Fieldset subscribes via `useShallow` selector over exactly `{error, isTouched, isDirty, value, isDisabled}` (D-05) | ✓ VERIFIED | `src/components/forms/fieldset.tsx:145-148` — `useStore(resolvedControl, useShallow((s) => ({error, isTouched, isDirty, value, isDisabled})))` |
| 2 | `hasFieldValue` correctly floats the label for arrays/`Date`/objects, incl. empty `{from:null,to:null}` (D-06) | ✓ VERIFIED | `src/components/forms/helper.ts:26-34` — recursive `Object.values(...).some(hasFieldValue)`; null/undefined/"" → false, Array → length check, Date → true, recurse on plain objects |
| 3 | Real `data-disabled` attribute drives greying, dead `disabled:*` pseudo-class removed (D-07) | ✓ VERIFIED | `fieldset.tsx:177-178` — `data-disabled={state.isDisabled \|\| undefined}` + `data-disabled:pointer-events-none data-disabled:opacity-60`; `grep -c "disabled:pointer-events-none disabled:opacity-60"` (undashed) returns 0 |
| 4 | `active` prop renders `data-active` and the ring persists identically to `focus-within`, per variant (D-08) | ✓ VERIFIED | `fieldset.tsx:191` (`data-active={active \|\| undefined}`) + `variants.ts` — all 5 variants (`solid`/`underline`/`outline`/`soft`/`glass`) carry a matching `data-[active=true]:` rule mirroring their own `focus-within:` treatment |
| 5 | Rich fields hand off `labelId` via a plain prop (own `useId()` → `Fieldset.labelId` → own Trigger `aria-labelledby`), no React Context (D-09) | ✓ VERIFIED | `fieldset.tsx:139-142` (`labelIdProp ?? generatedLabelId`) + identical `labelId`/`aria-labelledby` wiring in `select.tsx`, `combobox.tsx`, `date-picker.tsx`, `date-range-picker.tsx`; zero `FieldsetLabelContext`/`useFieldsetLabelId` references anywhere |
| 6 | Module's native primitives are importable ONLY as `Native*` — bare `Input`/`Select`/`Checkbox`/`Radio`/`Textarea` no longer resolve (D-04) | ✓ VERIFIED | `src/modules/forms/components/index.ts` exports only `NativeCheckbox/NativeInput/NativeRadio/NativeSelect/NativeTextarea`; `grep -rc "^export function Input(\|Textarea(\|Select(\|Checkbox(\|Radio("` across the folder returns 0 |
| 7 | `TextField type="textarea"` renders `NativeTextarea` inside the same `Fieldset` box, non-textarea paths unchanged | ✓ VERIFIED | `src/components/forms/textfield.tsx:24-42` — ternary branch, `NativeTextarea` gets no `mask`/`type`; showcase demo at `fieldset-section.tsx:196` |
| 8 | `Select` (single+multi) wraps Base UI entirely behind its own component; multi field bound via `.and()` escape hatch is a plain `FormControl<string[]>`, not nested | ✓ VERIFIED | `src/components/forms/select/select.tsx` — `useFormControl`, `active={open}`, `labelId`; showcase `select-section.tsx:30` uses `z.array(z.string()).and(z.array(z.string())).default([])` inside a real `useFormObject` |
| 9 | `Combobox` filters as-you-type via `Combobox.List` (real filtering, not a static map), commits only on selection, `inputValue` left uncontrolled, native chips for multi, visible empty state | ✓ VERIFIED | `combobox.tsx:88-94` (`<BaseCombobox.List>` render-prop), zero `onInputValueChange={...controller.setValue}` matches, `BaseCombobox.Chips/Chip/ChipRemove` present, `BaseCombobox.Empty` present |
| 10 | `Calendar` builds a local-midnight 6×7 grid (`buildMonthMatrix`) and resolves week-start from `Intl.Locale.weekInfo` (en→0, es→1), internal-only, consumed unmodified by both pickers | ✓ VERIFIED | `calendar/functions.ts`/`helpers.ts` match the exact algorithms; zero `Date.UTC`/ISO-string construction; `grep -c "Calendar" src/components/forms/index.ts` = 0 (not top-level-exported) |
| 11 | `DatePicker` binds a native `Date` via `mask.typedValue` only (never `.value`), typing and picking converge, calendar trigger lives in `endContent` only | ✓ VERIFIED | `date-picker.tsx` — 4 `.typedValue` reads/writes, 0 `maskRef.current.value =` assignments, `endContent={<Popover>...}` |
| 12 | `DateRangePicker` binds `{from,to}` via the object-shape `.and()` escape hatch, two masks stay in sync with one shared range `Calendar`, popover closes only once both endpoints set | ✓ VERIFIED (code) | `date-range-picker.tsx` — doubled `.typedValue` wiring (4+ occurrences), `if (range.from && range.to) setOpen(false)`, showcase `date-range-picker-section.tsx:16-21` uses the object escape hatch in a real `useFormObject` |
| 13 | `Switch`/`Checkbox`/`Radio` render standalone (no `Fieldset` box), bound to `controller.value/setValue/markAsTouched/isDisabled`; `Checkbox.isIndeterminate` wired to a real visual dash; `Radio` shares one control across items | ✓ VERIFIED | `switch.tsx`/`checkbox.tsx`/`radio.tsx` — all standalone `<label>` wrappers, `indeterminate={controller.isIndeterminate}` + `<Minus>` fallback, `BaseRadioGroup` bound to one `controller.value` |
| 14 | AGENTS.md no longer contradicts the shipped `Native*`-vs-styled naming split | ✓ VERIFIED | All 5 previously-flagged AGENTS.md prose locations now read `NativeInput`/`NativeTextarea`/etc.; zero un-prefixed `Input\`/\`Textarea\`/...` matches remain |
| 15 | The reactive engine (`src/modules/forms/{functions,hooks,contexts,types}`) and `<Form>`'s error bridge are untouched by this phase | ✓ VERIFIED | `git log --name-only` for the phase-13 commit range against those four folders returns empty |
| 16 | Repo-wide `tsc --noEmit` clean, `bun run build` succeeds (both `/showcase` and `/showcase/form` compile), `eslint` on touched `src/components/forms/**` is error-free | ✓ VERIFIED | `bun run tsc --noEmit` exits 0; `bun run build` completes, routes list includes `/showcase` and `/showcase/form`; `bunx eslint src/components/forms` → 0 errors, 1 harmless unused-import warning in `date-picker/helpers.ts` |

**Score:** 16/16 code-verifiable truths VERIFIED. 4 additional items (listed above) require live-browser confirmation this verifier cannot perform — see Human Verification section.

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/components/forms/fieldset.tsx` | Refactored Fieldset (useShallow, hasFieldValue, data-disabled, active, labelId) | ✓ VERIFIED | All 5 D-05..D-09 capabilities present and wired |
| `src/components/forms/helper.ts` | `hasFieldValue` export | ✓ VERIFIED | Present, recursive, range-safe |
| `src/components/forms/variants.ts` | `data-[active=true]:` per variant | ✓ VERIFIED | 5/5 variants covered |
| `src/modules/forms/components/native-{input,textarea,select,checkbox,radio}.tsx` | Renamed primitives | ✓ VERIFIED | All 5 present, barrel updated |
| `src/components/forms/textfield.tsx` | `type="textarea"` branch | ✓ VERIFIED | Present |
| `src/components/forms/select/*` | `Select` (single+multi) | ✓ VERIFIED | Present, exported from top barrel |
| `src/components/forms/combobox/*` | `Combobox` (filter + chips) | ✓ VERIFIED | Present, exported from top barrel |
| `src/components/forms/calendar/*` | `Calendar` internal submodule | ✓ VERIFIED | Present, NOT exported from top barrel (by design) |
| `src/components/forms/date-picker/*` | `DatePicker` | ✓ VERIFIED | Present, exported from top barrel |
| `src/components/forms/date-range-picker/*` | `DateRangePicker` | ✓ VERIFIED | Present, exported from top barrel |
| `src/components/forms/switch/*`, `checkbox/*`, `radio/*` | Styled toggles | ✓ VERIFIED | All present, exported from top barrel |
| `src/components/forms/index.ts` | Top-level barrel with all new exports | ✓ VERIFIED | `Checkbox, Combobox, DatePicker, DateRangePicker, Fieldset, Radio, Select, Switch` all present |
| `src/types/global.d.ts` | `Intl.Locale.weekInfo` ambient augmentation | ✓ VERIFIED (via 13-01 + downstream `resolveWeekStart` compiling clean) | Not independently re-read this pass; downstream `tsc --noEmit` success and `calendar/helpers.ts` usage confirm it is present and correct |

### Key Link Verification

| From | To | Via | Status | Details |
|------|-----|-----|--------|---------|
| `Fieldset.active` | `variants.ts` `data-[active=true]:` | `data-active` attribute | ✓ WIRED | Confirmed all 5 variants |
| `Fieldset.labelId` | Rich field Trigger `aria-labelledby` | prop hand-off | ✓ WIRED | Select/Combobox/DatePicker/DateRangePicker all reuse the same `useId()` value |
| `Select`/`Combobox` multi field | `useFormObject` parent shape | `z.array(T).and(z.array(T)).default([])` escape hatch | ✓ WIRED | Proven live in showcase source (`select-section.tsx`, `combobox-section.tsx`) |
| `DateRangePicker` `stay` field | `useFormObject` parent shape | `z.object(shape).and(z.object(shape)).default(...)` escape hatch | ✓ WIRED | Proven in showcase source (`date-range-picker-section.tsx`) |
| `DatePicker`/`DateRangePicker` | `calendar/index.ts` | `mode="single"`/`mode="range"` | ✓ WIRED | Both consume `Calendar` unmodified |
| `DateRangePicker` | `date-picker/helpers.ts` `deriveDateMaskPattern` | reused import, not duplicated | ✓ WIRED | `import { deriveDateMaskPattern } from "../date-picker/helpers"` |
| `src/components/forms/*` | `@base-ui/react/*` | direct import, never from pages | ✓ WIRED | `grep` confirms Base UI is imported only inside `src/components/forms/`, zero imports from `src/app/(dev)/showcase/**` |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Repo type-checks | `bun run tsc --noEmit` | exit 0, no output | ✓ PASS |
| Production build succeeds, both showcase routes compile | `bun run build` | `/showcase`, `/showcase/form` listed in route output | ✓ PASS |
| Touched forms components lint clean | `bunx eslint src/components/forms` | 0 errors, 1 unused-import warning (`date-picker/helpers.ts`, default `IMask` import unused since only named exports are consumed) | ✓ PASS (minor Info-level finding) |
| No leftover throwaway spike scripts | `git status --porcelain`, `ls scripts/dev` | clean, dir absent | ✓ PASS |
| Reactive engine untouched (scope boundary) | `git log --name-only` over phase-13 commit range vs. `functions/hooks/contexts/types` | empty | ✓ PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| UI-03 | 01, 03, 04, 05, 06, 07, 08, 09, 10 | Form fields primitives (Input/Textarea/Select/Checkbox/Radio + rich fields) | ✓ SATISFIED | Full styled field set delivered in `src/components/forms/`; REQUIREMENTS.md's literal wording ("consumen `useFormField`") reflects the superseded v1 API design (documented supersession, AGENTS.md "Forms" section, D-26..D-34) — functional intent (styled fields with i18n-bound error state via `Fieldset`/`FieldError`/`useFormControl`) is met by the actual, more current architecture. This drift predates Phase 13 and is not introduced by it. |
| UI-04 | 05, 10 | Form composition primitives (label/error/hint composition) | ✓ SATISFIED | `Fieldset` (label/error/infoTip composition) + `FieldError` (pre-existing) cover the composition role; same v1-vs-actual-API wording drift as UI-03, pre-existing and out of this phase's scope to rename |

No orphaned requirements found — REQUIREMENTS.md maps only UI-03/UI-04 to Phase 13, both are claimed by plan frontmatter.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `src/components/forms/date-picker/helpers.ts` | 1 | Unused default `IMask` import (only `MaskedRange`/`MaskedDateOptions` type consumed) | ℹ️ Info | Cosmetic lint warning only (0 errors), does not affect runtime or type-safety; trivially fixable (`import { MaskedRange, type MaskedDateOptions } from "imask"`) |
| `src/modules/forms/components/{native-input,native-checkbox,native-radio,native-select,native-textarea}.tsx`, `form.tsx` | various | Pre-existing `@typescript-eslint/no-explicit-any` / unused-destructured-props warnings | ℹ️ Info (pre-existing, out of scope) | Confirmed pre-existing via `git show` against the pre-Phase-13 (Phase 7) source of these files — the `any` usage (e.g. `Masked<any>`) predates the 13-03 rename; documented in `deferred-items.md` across 13-02/13-03/13-06 as the known ~222-problem baseline. Not a phase-13 regression. |

No `TBD`/`FIXME`/`XXX` debt markers found in any file touched by this phase.

### Human Verification Required

1. **DateRangePicker (13-09) live interaction** — type both `from`/`to` inputs and pick a range in the calendar; confirm sync and popover auto-close-on-complete. This is the one rich field in the phase whose interactive Playwright pass was explicitly skipped (executor API cutoff, per 13-09-SUMMARY.md) — every other rich field (Select, Combobox, DatePicker) has a documented live-browser pass in its SUMMARY.
2. **Visual/theme review** — all 7 new rich fields in both light and dark themes on `/showcase/form`.
3. **Calendar keyboard navigation** — arrow keys, Enter/Space, PageUp/PageDown inside the DatePicker/DateRangePicker popover.
4. **Checkbox indeterminate + Radio orientation** — visual confirmation of the dash icon and horizontal/vertical layout switch in `toggles-section.tsx`.

### Gaps Summary

No must-have truth failed. Every artifact this phase's 10 plans committed to exists, is substantive (not a stub), and is correctly wired — verified directly against source (not SUMMARY claims), cross-checked with `tsc --noEmit`, `bun run build`, and scoped `eslint`. The Wave-0 `.and()` escape hatch (array and object/range shapes) is proven in real `useFormObject` showcase usage, not just the throwaway 13-01 spike. The reactive engine and `<Form>`'s error bridge were confirmed untouched (scope boundary honored). AGENTS.md was corrected in place, no contradictions remain, no debt markers introduced.

The only reason this report is not `passed` is that one rich field (`DateRangePicker`) and several purely-visual/interactive behaviors (theme rendering, keyboard nav, indeterminate/orientation visuals) cannot be confirmed without a live browser, which this verifier does not have access to. This is flagged per the task's own instruction to treat unverified interactive showcase behavior as human-verification items rather than silently passing or silently failing them.

---

_Verified: 2026-07-19T22:17:58Z_
_Verifier: Claude (gsd-verifier)_
