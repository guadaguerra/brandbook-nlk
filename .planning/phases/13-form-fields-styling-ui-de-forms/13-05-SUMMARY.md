---
phase: 13-form-fields-styling-ui-de-forms
plan: 05
subsystem: ui
tags: [react, base-ui, zod, zustand, tailwind, cva, forms, select, accessibility]

# Dependency graph
requires:
  - phase: 13-form-fields-styling-ui-de-forms
    provides: "13-01 Wave-0 .and() self-intersection escape hatch (verified) + 13-02 Fieldset's active/labelId prop contract"
provides:
  - "Select (@/components/forms/select/) -- the template's first rich field: Fieldset-head + controlled Base UI `select`, single and multi (`multiple`) value modes, wired via useFormControl(schema ?? z.any(), { name, control })"
  - "The two-layer rich-field recipe (Fieldset-head + controlled Base UI Root + Portal/Positioner/Popup surface + active/labelId wiring) that Combobox/DatePicker/DateRangePicker in later plans of this phase copy directly"
  - "Real-usage proof (not just a throwaway spike) that the Wave-0 .and() escape hatch keeps a z.array(...) field flat (FormControl<string[]>) inside a useFormObject shape, including two Select instances syncing the same field by name"
affects: ["13-06 Combobox", "13-08 DatePicker", "13-09 DateRangePicker"]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Rich field recipe: Fieldset renders as the head (box/label/error), a controlled Base UI Root lives inside it, Portal/Positioner/Popup duplicate the dropdown/ surface cva per D-16, and `active={open}` + a self-generated `labelId` (useId()) passed to both Fieldset and the field's own Trigger keep the focus ring and aria-labelledby correct despite the popup being portaled outside the Fieldset's DOM subtree."
    - "Portaled popup items carry their own `color-{name}` class (mirrors DropdownItem) instead of relying on inheriting --ui-bg from an ancestor -- the portal breaks DOM ancestry, so CSS custom properties set on the Fieldset's <fieldset> never reach content mounted under document.body."
key-files:
  created:
    - src/components/forms/select/types.ts
    - src/components/forms/select/variants.ts
    - src/components/forms/select/select.tsx
    - src/components/forms/select/index.ts
    - src/app/(dev)/showcase/form/components/select-section.tsx
  modified:
    - src/components/forms/index.ts
    - src/app/(dev)/showcase/form/page.tsx

key-decisions:
  - "Item color derives from a `color-{name}` class applied directly to each `<Select.Item>` (same mechanism as DropdownItem), NOT inherited from the Fieldset's own `color-${resolvedColor}` class -- Base UI's Portal mounts the popup under document.body, outside the Fieldset's DOM subtree, so CSS custom properties set there cannot cascade into the portaled content."
  - "Popup surface variant falls back to `solid` whenever the Fieldset `variant` is `soft`/`underline`/unset -- those two axes have no popup-surface precedent in dropdown/popover/dialog/sheet (all restricted to solid/outline/glass), matching Task 1's documented mapping."
  - "Multi-value display uses a plain local function (`renderMultiSummary`), not a chip renderer -- verified during planning that `node_modules/@base-ui/react/select/` has no `chip`/`chips` subdirectory (Combobox-exclusive, built in the next plan). Default (no `summary` prop) matches Base UI's own default multi-value rendering (comma-joined labels via its internal `resolveMultipleLabels`), so the override is additive, not a behavior change from the unstyled baseline."
  - "Showcase's multi-select demo uses TWO `<Select multiple name=\"tags\">` instances bound to the same `useFormObject` field by name (mirrors the pre-existing Select/Radio `role` sync pattern in forms-section.tsx) to demonstrate both the default-summary and the `summary={(count) => ...}` custom-render paths without needing two separate forms."
  - "The demo's `action` is a local, non-server async function that mimics the `safe()` tuple contract (`Promise<[null, T]>`) instead of a new `\"use server\"` file -- keeps the plan's declared `files_modified` list accurate (no new action file) while still exercising `<Form>`'s real `onSuccess` typed-callback path exactly as the plan's task text describes."

requirements-completed: [UI-03, UI-04]

# Metrics
duration: 7min
completed: 2026-07-19
---

# Phase 13 Plan 05: Select (Fieldset-head + Base UI select, single + multi) Summary

**First rich field of the phase: styled `Select` composing `Fieldset` with Base UI's controlled `select` primitive (single + `multiple` modes), wired to `useFormControl` exactly like `TextField`, with the multi-select Wave-0 `.and()` escape hatch proven live in `/showcase/form` via two synced `Select` instances on one `useFormObject` field.**

## Performance

- **Duration:** ~7 min
- **Started:** 2026-07-19T02:01Z (approx, immediately after 13-04's metadata commit)
- **Completed:** 2026-07-19T02:08Z
- **Tasks:** 3/3 completed
- **Files modified:** 7 (5 created, 2 modified)

## Accomplishments

- `Select` (`src/components/forms/select/`) composes `Fieldset` (D-08 `active`, D-09 `labelId` prop hand-off from 13-02) at the head with Base UI's controlled `Select.Root` in the body, supporting single-value (`controller.setValue(string)`) and multi-value (`multiple`, `controller.setValue(string[])`) binding via `useFormControl(schema ?? z.any(), { name, control })`.
- Closing the popup without selecting marks the control touched exactly once (`onOpenChange(false, ...)` guard checks `!controller.isTouched` before calling `markAsTouched()`), mirroring the `onBlur -> markAsTouched` idiom every other field primitive uses.
- `active={open}` on `Fieldset` keeps the focus ring visible while the portaled popup is open (no real DOM focus inside the `<fieldset>` subtree); `labelId` is a self-generated `useId()` passed to both `Fieldset` (label `<span>`) and the `Select.Trigger`'s `aria-labelledby`, per the corrected 13-02 prop-hand-off contract (not React Context).
- Multi-value display is a small local `renderMultiSummary` function: default comma-joined option labels, `summary={true}` renders `"N selected"`, `summary={(count) => string}` calls the caller's function -- confirmed no chip renderer exists in Base UI's `select` module (chips are `Combobox`-exclusive, next plan).
- `select/types.ts`/`select/variants.ts` duplicate the `dropdown/` surface cva shape verbatim (D-16, no `_lib/` import) for `selectPopupVariants`/`selectItemVariants`; `selectTriggerVariants` is bare/transparent since `Fieldset` already provides the box.
- Live demo in `/showcase/form`: a standalone single-value `Select` (via `useFormControl` + `control` prop, mirroring `control-section.tsx`'s entrypoint-1 pattern) and an object-form demo with `tags: z.array(z.string()).and(z.array(z.string())).default([])` rendered as two `<Select multiple name="tags">` instances (default summary + custom `summary`) inside a real `<Form>`, proving the field materializes as a flat `FormControl<string[]>`, not a nested `FormArray`.

## Task Commits

Each task was committed atomically:

1. **Task 1: Contracts -- select/types.ts + select/variants.ts** - `2cb16cc` (feat)
2. **Task 2: Select component -- Fieldset-head + controlled Base UI Root, single+multi** - `326a6a1` (feat)
3. **Task 3: Showcase -- Select single + multi, proving the Wave-0 escape hatch in real usage** - `63dbcee` (docs)

**Plan metadata:** (this commit, follows)

## Files Created/Modified

- `src/components/forms/select/types.ts` - `SelectOption` (`{value, label, disabled?}`), `SelectPopupVariant` (`"solid" | "outline" | "glass"`, narrower than `FieldVariant`).
- `src/components/forms/select/variants.ts` - `selectTriggerVariants` (bare), `selectPopupVariants`/`selectItemVariants` (duplicated from `dropdown/variants.ts`'s `dropdownSurfaceVariants`/`dropdownItemVariants`, per D-16). Item variant reads `--ui-bg` from its own `color-{name}` class (see key-decisions).
- `src/components/forms/select/select.tsx` - `Select` component: `Fieldset` head + `BaseSelect.Root` (controlled `value`/`onValueChange`/`open`/`onOpenChange`/`multiple`/`disabled`) + `Trigger`/`Value`/`Icon` + `Portal`/`Positioner`/`Popup`/`Item`/`ItemText`. `popupVariant` resolves `Fieldset.variant` to the narrower `SelectPopupVariant` (fallback `solid`).
- `src/components/forms/select/index.ts` - Re-exports `Select`, `SelectProps`, `SelectOption`, `SelectPopupVariant`.
- `src/components/forms/index.ts` - Adds `Select`/`SelectProps`/`SelectOption`/`SelectPopupVariant` to the top-level forms barrel.
- `src/app/(dev)/showcase/form/components/select-section.tsx` - New showcase section: standalone single-value demo + object-form multi-select demo (Wave-0 escape hatch, two synced `Select` instances).
- `src/app/(dev)/showcase/form/page.tsx` - Registers `SelectSection` (import + JSX, matching the existing 5 sections' pattern).

## Decisions Made

See `key-decisions` in frontmatter -- summarized: (1) item color via per-item `color-{name}` class instead of inherited `--ui-bg` (portal breaks DOM ancestry); (2) popup surface falls back to `solid` for `soft`/`underline`/unset `Fieldset.variant`; (3) multi-value summary is a plain local function, not chips; (4) showcase demonstrates both summary modes via two `Select` instances synced by `name` on the same object-form field; (5) demo `action` is a local non-server function (not a new `"use server"` file) to keep the plan's declared `files_modified` accurate while still exercising `<Form>`'s typed `onSuccess` path.

## Deviations from Plan

None -- plan executed as written. The `action` implementation choice above (local function vs. a new server-action file) stays within the plan's own declared `files_modified` list and fulfills the task's literal intent ("a submit button whose `onSuccess` logs the aggregated array value") without introducing an undeclared file; not tracked as a Rule 1-4 deviation since no bug/gap/blocker/architectural question was involved.

## Issues Encountered

None. `bun run tsc --noEmit`, targeted `eslint`, and `bun run build` all passed clean on the first pass for every task; no auto-fix cycles were needed.

## User Setup Required

None - no external service configuration required.

## Known Stubs

None -- both showcase demos are fully wired to real reactive controls (`useFormControl`/`useFormObject`), not placeholder/mock data.

## Threat Flags

None -- both threats identified in this plan's own `<threat_model>` (T-13-07 XSS via unescaped option label, T-13-08 stale `aria-labelledby` association) are `mitigate` dispositions already covered by the implementation as written (React's default JSX escaping for `opt.label`; synchronous same-render `labelId` hand-off to both `Fieldset` and `Trigger`). No new undocumented surface was introduced.

## Self-Check: PASSED

- `src/components/forms/select/types.ts` - FOUND
- `src/components/forms/select/variants.ts` - FOUND
- `src/components/forms/select/select.tsx` - FOUND
- `src/components/forms/select/index.ts` - FOUND
- `src/app/(dev)/showcase/form/components/select-section.tsx` - FOUND
- `src/components/forms/index.ts` - FOUND
- `src/app/(dev)/showcase/form/page.tsx` - FOUND
- Commit `2cb16cc` - FOUND (`git log --oneline --all | grep 2cb16cc`)
- Commit `326a6a1` - FOUND (`git log --oneline --all | grep 326a6a1`)
- Commit `63dbcee` - FOUND (`git log --oneline --all | grep 63dbcee`)
- `bun run tsc --noEmit` - exits 0
- `bun run build` - compiles successfully; `/showcase/form` renders 200 with the new Select section present in the HTML output

## Next Phase Readiness

- `Select` is exported from `@/components/forms`, establishes the rich-field recipe (Fieldset-head + controlled Base UI Root + portaled Popup surface + `active`/`labelId` wiring) that 13-06 (Combobox), 13-08 (DatePicker), and 13-09 (DateRangePicker) copy directly.
- The Wave-0 `.and()` escape hatch is now proven in real `useFormObject` usage (not just the 13-01 throwaway spike), unblocking Combobox-multi and DateRangePicker's range field with the same confidence.
- Automated verification (`tsc`, targeted `eslint`, `bun run build`, dev-server 200 render of `/showcase/form` with the new section present) all passed. The plan's own "Manual:" interactive click-through step (open popup, select single value, select multiple values, confirm no `controller.markAsTouched is not a function` runtime error) was not executed via browser automation in this session -- no browser/Playwright tooling was available to the executor. Recommend a quick manual pass in `/showcase/form` (light + dark) before treating 13-06/13-08/13-09 as fully de-risked on this recipe.
- No blockers.

---
*Phase: 13-form-fields-styling-ui-de-forms*
*Completed: 2026-07-19*
