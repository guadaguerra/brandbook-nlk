---
phase: 13
slug: form-fields-styling-ui-de-forms
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-07-19
---

# Phase 13 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | none — no automated test tooling in this template (Phase 10 territory) |
| **Config file** | none |
| **Quick run command** | `bun lint` (ESLint + boundaries) |
| **Full suite command** | `bun lint && bun run tsc --noEmit && bun build` |
| **Estimated runtime** | ~60 seconds (build dominates) |

The primary verification surface is the **dev-only showcase** at `src/app/(dev)/showcase/form` (per-capability sections) plus `fieldset-section.tsx` under `/showcase`, consistent with how Phases 4/6/7/07.1 were verified per STATE.md. There is NO unit/e2e framework — do not invent one in this phase.

---

## Sampling Rate

- **After every task commit:** Run `bun lint` (must pass — boundaries + core-web-vitals).
- **After every plan wave:** Run `bun run tsc --noEmit` (strict types green) + visually verify the wave's new showcase section renders and interacts.
- **Before verification:** `bun build` succeeds AND every new/changed field has a working showcase section (float label, error, disabled, focus ring incl. portaled-popup `active`).
- **Max feedback latency:** ~60 seconds.

---

## Per-Capability Verification Map

Automated commands are lint/type/build only (no runtime assertions exist). Behavioral proof is manual via the showcase.

| Capability | Requirement | Type | Automated Command | Manual Showcase Proof | Status |
|-----------|-------------|------|-------------------|-----------------------|--------|
| Fieldset refactor (D-05..D-09) | UI-03 | static | `bun lint && bun run tsc --noEmit` | `fieldset-section.tsx`: float label with non-string value (multi/date), `data-disabled` greys box, ring persists while portaled popup open (`active`) | ⬜ pending |
| `Native*` rename (D-04) | UI-03 | static | `bun lint` (no unresolved imports) | showcase still builds + renders all native sections | ⬜ pending |
| `TextField type="textarea"` | UI-03 | static | `bun run tsc --noEmit` | textarea variant in form showcase, floats + errors | ⬜ pending |
| `Select` single+multi (D-10) | UI-04 | static | `bun lint && bun build` | select section: single value binds, multi renders removable chips, `active={open}` keeps ring | ⬜ pending |
| `Combobox` (filter/multi) | UI-04 | static | `bun build` | combobox section: filter narrows, chips add/remove, empty state | ⬜ pending |
| `DatePicker` (typeable+picker, `Date`, D-11/D-12) | UI-04 | static | `bun build` | date section: typing (imask) and calendar both update the same `Date`; no timezone off-by-one | ⬜ pending |
| `DateRangePicker` (reuses `calendar/`) | UI-04 | static | `bun build` | range section: `{from,to}` selects, typed input syncs | ⬜ pending |
| `Switch`/`Checkbox`/`Radio` styled | UI-04 | static | `bun build` | toggles section: bind boolean/value, disabled, focus ring | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] **Nesting spike (RESEARCH Pitfall 1 / Open Question 1):** confirm the schema-declaration escape hatch so `z.array` (multi-select) and `z.object({from,to})` (date-range) fields bind as a scalar `FormControl` (D-01 contract) instead of being nested as `FormArray`/`FormObject` by the engine's D-36 rule. Blocks Select-multi / Combobox-multi / DateRangePicker widget code.
- [ ] **`weekInfo` ambient type:** augment `src/types/global.d.ts` for `Intl.Locale.prototype.weekInfo` (TS 5.9.3 doesn't type it) before the calendar uses it.

*No test framework install — this template has none by design.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Floating label with non-string value | UI-03 | No render-assertion tooling | In `fieldset-section.tsx`, set a multi-select/date value → label stays floated (`hasFieldValue`) |
| Focus ring persists while portaled popup open | UI-03 | Visual/portal behavior | Open Select/Date popup → `Fieldset` ring stays (`active={open}` → `data-active`) |
| Typed date ⇄ calendar sync to one `Date` | UI-04 | Interaction timing | Type a date then open calendar → both reflect same value; no off-by-one across timezones |
| Multi-select removable chips | UI-04 | Visual/interaction | Select ≥2 options → chips render + remove; swap to compact `summary` prop |
| a11y `aria-labelledby` wiring | UI-03 | Requires DOM/AT inspection | Inspect widget → associated to `Fieldset` `labelId` |

---

## Validation Sign-Off

- [ ] Every capability maps to a lint/type/build command AND a showcase section
- [ ] Wave 0 nesting spike resolved before multi/range widget plans execute
- [ ] `weekInfo` ambient type landed before calendar plans
- [ ] `bun build` green with all showcase sections rendering
- [ ] No new test-framework dependencies introduced (template has none by design)
- [ ] `nyquist_compliant: true` set in frontmatter once above hold

**Approval:** pending
