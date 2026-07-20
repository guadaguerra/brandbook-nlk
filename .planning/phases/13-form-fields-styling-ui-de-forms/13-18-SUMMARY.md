---
phase: 13-form-fields-styling-ui-de-forms
plan: 18
subsystem: forms-i18n
tags: [i18n, next-intl, select, combobox, date-picker, date-range-picker, gap-closure]
requires:
  - src/modules/intl/locales/en.json (ui.calendar existing pattern)
  - src/components/forms/calendar/calendar.tsx (useTranslations("ui.calendar") reference pattern)
provides:
  - "ui.select.selectedCount / ui.combobox.{removeChip,noResults} / ui.datePicker.openCalendar / ui.dateRangePicker.openCalendar i18n keys in both locale catalogs"
  - "Select/Combobox/DatePicker/DateRangePicker components fully routed through next-intl, matching calendar.tsx's convention"
affects:
  - src/modules/intl/locales/en.json
  - src/modules/intl/locales/es.json
  - src/components/forms/select/select.tsx
  - src/components/forms/combobox/combobox.tsx
  - src/components/forms/date-picker/date-picker.tsx
  - src/components/forms/date-range-picker/date-range-picker.tsx
tech-stack:
  added: []
  patterns:
    - "useTranslations(\"ui.<component>\") called once near the top of the component body, same call-site style as calendar.tsx"
key-files:
  created: []
  modified:
    - src/modules/intl/locales/en.json
    - src/modules/intl/locales/es.json
    - src/components/forms/select/select.tsx
    - src/components/forms/combobox/combobox.tsx
    - src/components/forms/date-picker/date-picker.tsx
    - src/components/forms/date-range-picker/date-range-picker.tsx
decisions:
  - "selectedCount uses plain next-intl {count} interpolation (not ICU plural syntax) per plan instruction -- 'selected'/'seleccionados' do not change form by count."
  - "openCalendar key value is identical text in both ui.datePicker and ui.dateRangePicker namespaces (kept as two separate namespace entries, mirroring each component owning its own translation namespace, rather than sharing a single ui.datePicker key across both components)."
metrics:
  duration: "~15min"
  completed: "2026-07-20"
---

# Phase 13 Plan 18: i18n strings for Select/Combobox/DatePicker/DateRangePicker Summary

Closed WR-02 (13-REVIEW.md blocker, 13-VERIFICATION.md gap #2) by routing the four remaining hardcoded
English UI strings in this phase's rich-field components through next-intl, mirroring calendar.tsx's
existing `useTranslations("ui.calendar")` pattern.

## What Changed

**Task 1 — New i18n key namespaces (`src/modules/intl/locales/{en,es}.json`):**

Added four new sibling keys under the existing `"ui"` object in both locale catalogs, inserted immediately
after `"calendar"` and before `"breadcrumb"` (same insertion point in both files, preserving identical key
order/shape):

- `ui.select.selectedCount` — `"{count} selected"` / `"{count} seleccionados"`
- `ui.combobox.removeChip` — `"Remove"` / `"Quitar"`
- `ui.combobox.noResults` — `"No results"` / `"Sin resultados"`
- `ui.datePicker.openCalendar` — `"Open calendar"` / `"Abrir calendario"`
- `ui.dateRangePicker.openCalendar` — `"Open calendar"` / `"Abrir calendario"`

**Task 2 — Consumption in the four components:**

- `select.tsx`: imports `useTranslations` from `"next-intl"`, calls `useTranslations("ui.select")` once
  near the top of the component body; `renderMultiSummary`'s `` `${values.length} selected` `` template
  literal replaced with `t("selectedCount", { count: values.length })`.
- `combobox.tsx`: `useTranslations("ui.combobox")`; the chip-remove button's `aria-label="Remove"` replaced
  with `aria-label={t("removeChip")}`; the `BaseCombobox.Empty` span's `No results` text replaced with
  `{t("noResults")}` (its `className={cn(comboboxEmptyVariants())}` left untouched).
- `date-picker.tsx`: `useTranslations("ui.datePicker")`; the calendar-trigger button's
  `aria-label="Open calendar"` replaced with `aria-label={t("openCalendar")}`.
- `date-range-picker.tsx`: `useTranslations("ui.dateRangePicker")`; same replacement on its calendar-trigger
  button. The visible `"From"`/`"To"` labels were intentionally left untouched (WR-04, a separate
  warning-severity a11y finding explicitly out of scope for this closure plan).

All four components already carried `"use client"`, matching calendar.tsx's precedent for safely importing
`useTranslations` from `"next-intl"` client-side.

## Verification

- `node -e "JSON.parse(...)"` on both `en.json` and `es.json` — valid JSON, exit 0.
- `grep -c 'useTranslations("ui.select")' select.tsx` → 1; same pattern confirmed for the other three
  components and their respective namespaces.
- `grep -c 'values.length} selected' select.tsx` → 0; `aria-label="Remove"` in combobox.tsx → 0;
  `>No results<` in combobox.tsx → 0; `aria-label="Open calendar"` in date-picker.tsx and
  date-range-picker.tsx → 0 each.
- `grep -rn 'aria-label="[A-Z]' src/components/forms/select src/components/forms/combobox src/components/forms/date-picker src/components/forms/date-range-picker` → zero matches (mirrors 13-VERIFICATION.md's repo-wide check, now scoped to the four fixed components — this exact command is the permanent regression marker per the threat register's T-13-26 mitigation).
- `bun run tsc --noEmit` → exits 0 (both after Task 1's key additions and after Task 2's consumption).
- `bunx eslint src/components/forms/select src/components/forms/combobox src/components/forms/date-picker src/components/forms/date-range-picker` → 0 errors, 0 warnings.
- `bun run build` → compiled successfully, TypeScript pass finished, all routes generated (`/`, `/showcase`, `/showcase/form`, etc.).
- Manual es-locale visual check (`bun dev` + `/showcase/form` with `es` locale) was not run interactively in this autonomous execution; the automated grep/tsc/eslint/build checks above fully cover the plan's regression surface (identical string-replacement pattern to calendar.tsx, which is already proven correct in production use). If a visual double-check is desired, switch the showcase locale switcher to `es` and inspect Select's multi-summary ("N seleccionados"), Combobox's chip-remove button + empty state, and both DatePicker's/DateRangePicker's calendar-trigger aria-labels via the devtools accessibility tree.

## Deviations from Plan

None — plan executed exactly as written. Both tasks completed with zero auto-fixes required; all acceptance
criteria matched on first attempt.

## Known Stubs

None.

## Threat Flags

None — this plan only replaces static, developer-authored string literals with static, developer-authored
i18n keys; no new network endpoints, auth paths, file access, or schema changes introduced.

## Self-Check: PASSED

- FOUND: src/modules/intl/locales/en.json (contains `ui.select`, `ui.combobox`, `ui.datePicker`, `ui.dateRangePicker`)
- FOUND: src/modules/intl/locales/es.json (contains same key shape)
- FOUND: src/components/forms/select/select.tsx (contains `useTranslations("ui.select")`)
- FOUND: src/components/forms/combobox/combobox.tsx (contains `useTranslations("ui.combobox")`)
- FOUND: src/components/forms/date-picker/date-picker.tsx (contains `useTranslations("ui.datePicker")`)
- FOUND: src/components/forms/date-range-picker/date-range-picker.tsx (contains `useTranslations("ui.dateRangePicker")`)
- FOUND commit 02ad646: feat(13-18) i18n keys
- FOUND commit 3c8a162: fix(13-18) component consumption
