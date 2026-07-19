---
phase: 13-form-fields-styling-ui-de-forms
plan: 07
subsystem: ui
tags: [react, base-ui, zod, zustand, tailwind, cva, forms, combobox, accessibility]

# Dependency graph
requires:
  - phase: 13-form-fields-styling-ui-de-forms
    provides: "13-05 rich-field recipe (Fieldset-head + controlled Base UI Root + Portal/Positioner/Popup + active/labelId wiring) + the Wave-0 .and() escape hatch proven live in Select's showcase"
provides:
  - "Combobox (@/components/forms/combobox/) -- filterable, typeable rich field: Fieldset-head + controlled Base UI `combobox`, single (typed filter, built-in) and multiple (native removable chips, D-10) value modes, wired via useFormControl(schema ?? z.any(), { name, control })"
  - "The verified requirement that Base UI's Combobox items MUST be rendered via `Combobox.List`'s render-prop (which implicitly wraps `Combobox.Collection`) when the Root receives an `items` prop -- a static `options.map()` (as the plan's illustrative snippet showed) does NOT filter, because `ComboboxItem`'s own visibility bookkeeping effect only runs when the Root has NO `items` prop (verified against `combobox/item/ComboboxItem.js`)"
  - "Confirmation that `Combobox.ChipRemove` needs no `onClick` wiring -- it calls `store.state.setSelectedValue(...)` internally, which dispatches through the Root's `onValueChange` exactly like a manual removal would, so `controller.setValue` receives the filtered array automatically"
affects: ["13-08 DatePicker", "13-09 DateRangePicker"]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Combobox items require `Combobox.List` (render-prop over `item => <Combobox.Item value={item.value}>`, which Base UI implicitly wraps in `Combobox.Collection` reading `filteredItems` from the root's derived-items context) instead of a manual `options.map()`, whenever the Root is given an `items` prop -- otherwise typed filtering silently does nothing (all options stay visible)."
    - "Native multi-value chips (D-10): `Combobox.Chips` (container) > `Combobox.Chip` (per-value pill, styled via new `comboboxChipVariants`) > `Combobox.ChipRemove` (self-wired removal button, no onClick needed) -- the only rich field in this phase with a chip module (Select has none)."
key-files:
  created:
    - src/components/forms/combobox/types.ts
    - src/components/forms/combobox/variants.ts
    - src/components/forms/combobox/combobox.tsx
    - src/components/forms/combobox/index.ts
    - src/app/(dev)/showcase/form/components/combobox-section.tsx
  modified:
    - src/components/forms/index.ts
    - src/app/(dev)/showcase/form/page.tsx

key-decisions:
  - "Items render via `<Combobox.List>{(option) => <Combobox.Item value={option.value}>...}</Combobox.List>` instead of the plan's illustrative `options.map()` snippet -- verified against `node_modules/@base-ui/react/combobox/item/ComboboxItem.js` that `ComboboxItem`'s own filtered-visibility registration effect explicitly no-ops when the Root has an `items` prop set (comment in the source: \"Assume that no filtering had occurred at this point; otherwise, an `items` prop is required\"). `Combobox.List` (function children) implicitly wraps `Combobox.Collection`, which reads `filteredItems` from the root's derived-items context -- this is the only path that actually narrows the rendered list as the user types. A static map would have rendered all options unfiltered, silently breaking the plan's first must-have truth."
  - "`Combobox.ChipRemove` renders with no `onClick` prop -- read `combobox/chip-remove/ComboboxChipRemove.js` in full and confirmed its internal `removeChip` handler already calls `store.state.setSelectedValue(selectedValue.filter(...), eventDetails)`, which is wired to the Root's `onSelectedValueChange` (= our `onValueChange` prop, confirmed in `combobox/root/ComboboxRoot.js`: `onSelectedValueChange: onValueChange`). Wiring a redundant `onClick={() => controller.setValue(...)}` would have double-fired the removal."
  - "`comboboxChipVariants` (new cva, not duplicated from an existing component) uses the same tonal treatment as `badgeVariants`'s `soft` variant (`bg-(--ui-bg)/15 text-(--ui-bg)`, verified by reading `src/components/badge/variants.ts`) but with chip-specific pill sizing (`px-xs py-2xs text-label rounded-full`, `gap-2xs` for the label/remove-button spacing) rather than badge's own size scale."
  - "`comboboxInputVariants` mirrors `textFieldVariants` (`src/components/forms/variants.ts`) reduced to the same solid/underline/outline/soft/glass axis -- `underline` maps to the `solid` text treatment since the input itself never draws a border (the `Fieldset` box does)."
  - "Showcase demo action (`submitSkillsDemo`) is a local non-server async function mimicking the `safe()` tuple contract, same choice 13-05's Select showcase made for its own action -- keeps the plan's declared `files_modified` list accurate (no new `\"use server\"` file) while still exercising `<Form>`'s typed `onSuccess` path."

requirements-completed: [UI-03]

# Metrics
duration: ~25min
completed: 2026-07-19
---

# Phase 13 Plan 07: Combobox (Fieldset-head + Base UI combobox, filter + native chips) Summary

**Filterable, typeable rich field composing `Fieldset` with Base UI's controlled `combobox` primitive -- single-value typed filtering (built-in) and multi-value native removable chips (D-10, the only rich field in this phase with chip support), verified live in `/showcase/form` via Playwright interaction (typing narrows 10 options to 2, selection commits, empty state shows, chip add/remove works in both themes).**

## Performance

- **Duration:** ~25 min (including Base UI `.d.ts`/`.js` source verification for the filtering mechanism and chip-remove wiring, plus a live Playwright interaction pass)
- **Tasks:** 3/3 completed
- **Files modified:** 7 (5 created, 2 modified)

## Accomplishments

- `Combobox` (`src/components/forms/combobox/`) composes `Fieldset` (D-08 `active`, D-09 `labelId`) at the head with Base UI's controlled `Combobox.Root` in the body, supporting single-value (`controller.setValue(string)`, typed filtering built-in) and multi-value (`multiple`, `controller.setValue(string[])`, native chips) binding via `useFormControl(schema ?? z.any(), { name, control })` -- same recipe as `Select` (13-05), `active={open}`/`labelId` wiring copied verbatim.
- **Critical deviation from the plan's illustrative snippet, verified against Base UI source before implementing:** items are rendered via `<Combobox.List>{(option) => <Combobox.Item value={option.value}>...}</Combobox.List>`, not a static `options.map()`. Read `combobox/item/ComboboxItem.js` in full and confirmed the item's own filtered-visibility bookkeeping effect is a no-op whenever the Root has an `items` prop (our case) -- only `Combobox.List`'s implicit `Combobox.Collection` wrapper (which reads `filteredItems` from the derived-items context) actually narrows the rendered list as the user types. A literal `options.map()` would have compiled and rendered fine but silently shown all options regardless of the typed query, breaking the plan's first must-have truth ("filters the option list as the user types").
- `inputValue`/`onInputValueChange` are left entirely unwired (Pitfall 4) -- confirmed via `grep -c "onInputValueChange={.*controller.setValue"` returning 0. Typing never calls `controller.setValue`; only committing a selection (click or Enter on a highlighted item) does, via `value`/`onValueChange`.
- Multi-mode renders native chips: `Combobox.Chips` (flex-wrap container) wraps one `Combobox.Chip` (styled with the new `comboboxChipVariants`, a `badgeVariants`-`soft`-tonal pill) per selected value, each with a `Combobox.ChipRemove` button (icon-only `X` from lucide-react). Read `combobox/chip-remove/ComboboxChipRemove.js` in full and confirmed it needs **no** `onClick` prop -- its internal handler already calls `store.state.setSelectedValue(...)`, which the Root wires to `onValueChange` (`onSelectedValueChange: onValueChange` in `combobox/root/ComboboxRoot.js`), so `controller.setValue` receives the filtered array automatically on chip-remove clicks.
- `Combobox.Empty` renders a visible "No results" message for zero filtered matches (not a silently blank popup).
- `combobox/types.ts`/`combobox/variants.ts` duplicate the `ComboboxOption`/`ComboboxPopupVariant` shape and `comboboxPopupVariants`/`comboboxItemVariants` cva verbatim from `select/` (D-16, no shared `_lib/`); `comboboxInputVariants` mirrors `textFieldVariants`'s axis; `comboboxChipVariants` is new (no chip precedent existed before this plan).
- Live demo in `/showcase/form`: a standalone single-value `Combobox` (10-item language list, via `useFormControl` + `control` prop) demonstrating filter-as-you-type, and an object-form demo (`useFormObject`) with `skills: z.array(z.string()).and(z.array(z.string())).default([])` (same Wave-0 escape hatch 13-05 proved) rendered as `<Combobox multiple name="skills">` inside a real `<Form>`, showing native chip add/remove.
- **Manually verified interactively via a scratch Playwright script** (not just static HTML/build checks): typing "script" narrowed 10 options to 2 (`TypeScript`, `JavaScript`) without resetting the input's typed text; selecting an item committed the value; typing a non-matching query showed the "No results" empty state; selecting two skills rendered two removable chips, and clicking one chip's remove button reduced the chip count from 2 to 1. Screenshots confirmed correct rendering in both `light` and `dark` themes (chip pill styling, focus ring, popup surface).

## Task Commits

Each task was committed atomically:

1. **Task 1: Contracts -- combobox/types.ts + combobox/variants.ts** - `0aaf647` (feat)
2. **Task 2: Combobox component -- filter input + chips (multi) + Fieldset-head** - `70e029d` (feat)
3. **Task 3: Showcase -- Combobox single filterable + multi with chips** - `ecf40db` (docs)

**Plan metadata:** (this commit, follows)

## Files Created/Modified

- `src/components/forms/combobox/types.ts` - `ComboboxOption` (`{value, label, disabled?}`), `ComboboxPopupVariant` (`"solid" | "outline" | "glass"`, duplicated from Select's precedent per D-16).
- `src/components/forms/combobox/variants.ts` - `comboboxInputVariants` (bare/transparent, mirrors `textFieldVariants`), `comboboxPopupVariants`/`comboboxItemVariants` (duplicated from `select/variants.ts`), `comboboxChipVariants` (new -- chip pill styling, `badgeVariants`-soft-tonal).
- `src/components/forms/combobox/combobox.tsx` - `Combobox` component: `Fieldset` head + `BaseCombobox.Root` (controlled `value`/`onValueChange`/`open`/`onOpenChange`/`multiple`/`disabled`, `inputValue` left uncontrolled) + `Chips`/`Chip`/`ChipRemove` (multi only) + `Input` + `Portal`/`Positioner`/`Popup`/`Empty`/`List`/`Item`.
- `src/components/forms/combobox/index.ts` - Re-exports `Combobox`, `ComboboxProps`, `ComboboxOption`, `ComboboxPopupVariant`.
- `src/components/forms/index.ts` - Adds `Combobox`/`ComboboxProps`/`ComboboxOption`/`ComboboxPopupVariant` to the top-level forms barrel.
- `src/app/(dev)/showcase/form/components/combobox-section.tsx` - New showcase section: standalone single-value filterable demo + object-form multi-select demo with native chips (Wave-0 escape hatch).
- `src/app/(dev)/showcase/form/page.tsx` - Registers `ComboboxSection` (import + JSX, matching the existing 6 sections' pattern).

## Decisions Made

See `key-decisions` in frontmatter -- summarized: (1) `Combobox.List` render-prop required for real filtering, not a static map (verified against Base UI source, deviation from the plan's illustrative snippet); (2) `Combobox.ChipRemove` needs no `onClick` -- it self-wires through the Root's `onValueChange`; (3) `comboboxChipVariants` is new, styled after `badgeVariants`'s soft tone; (4) `comboboxInputVariants` mirrors `textFieldVariants`'s axis; (5) showcase demo action is a local non-server function, same choice as 13-05.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Item rendering via `Combobox.List` instead of a static `options.map()`**
- **Found during:** Task 2, while reading `node_modules/@base-ui/react/combobox/item/ComboboxItem.js` in full as the plan's `<read_first>` instructed.
- **Issue:** The plan's task action snippet showed items rendered as `{options.map((opt) => <BaseCombobox.Item key={opt.value} value={opt.value} ...>{opt.label}</BaseCombobox.Item>)}` directly inside `Popup`. Verified this does NOT filter: `ComboboxItem`'s own visibility-registration effect (`visibleMap`/`allValuesRef` bookkeeping) explicitly `return`s early whenever the Root has an `items` prop set (our case, since `items={options}` is required for the built-in filter engine to exist at all). Without `Combobox.List`, the popup would have rendered every option regardless of the typed query -- a functional regression against the plan's own first must-have truth.
- **Fix:** Rendered items via `<BaseCombobox.List>{(option: ComboboxOption) => (<BaseCombobox.Item key={option.value} value={option.value} disabled={option.disabled} className={...}>{option.label}</BaseCombobox.Item>)}</BaseCombobox.List>`. `List`'s function-children form implicitly wraps `Combobox.Collection`, which reads `filteredItems` from the root's derived-items context and maps only the currently-matching items.
- **Files modified:** `src/components/forms/combobox/combobox.tsx`
- **Commit:** `70e029d`

**2. [Rule 1 - Bug avoided, not introduced] No `onClick` on `Combobox.ChipRemove`**
- **Found during:** Task 2, per the plan's own explicit instruction to "confirm the exact `ComboboxChipRemove`'s click-handling prop against its `.d.ts`... it may expose its own dedicated removal callback via the Root rather than a plain `onClick`."
- **Issue:** N/A (this was a verification step the plan itself flagged as needed, not a bug found after the fact) -- read both the `.d.ts` (shows only generic `NativeButtonProps`/`BaseUIComponentProps`, no removal-specific prop) and the `.js` implementation (shows the internal `removeChip` handler already dispatches through `store.state.setSelectedValue`, wired to the Root's `onValueChange`).
- **Resolution:** Rendered `<BaseCombobox.ChipRemove aria-label="Remove" className={...}><X .../></BaseCombobox.ChipRemove>` with no `onClick` -- adding one would have been redundant/risked double-firing the removal.
- **Files modified:** `src/components/forms/combobox/combobox.tsx`
- **Commit:** `70e029d`

## Issues Encountered

- **`bun lint` (whole-project, bare `eslint`) reports 222 pre-existing problems (192 errors, 30 warnings) unrelated to this plan** -- confirmed via `git stash` that the exact same count exists on the pre-plan commit (`44456e6`), entirely in `src/modules/forms/**`, `src/types/global.d.ts` (pre-existing `any`/wrapper-object-type debt, same baseline noted informally in prior plans' targeted-lint workarounds). Out of scope per the executor's scope-boundary rule (only auto-fix issues directly caused by this plan's own files). Targeted `bunx eslint` on every file this plan created/modified (`combobox/*.ts(x)`, `forms/index.ts`, `showcase/form/components/combobox-section.tsx`, `showcase/form/page.tsx`) passed clean (only pre-existing `eslint-plugin-boundaries` deprecation warnings, no errors). `bun run tsc --noEmit` and `bun run build` both passed clean project-wide.

## User Setup Required

None - no external service configuration required.

## Known Stubs

None -- both showcase demos are fully wired to real reactive controls (`useFormControl`/`useFormObject`), not placeholder/mock data. Verified interactively (not just statically) via Playwright: filtering, selection commit, empty state, and chip add/remove all work against live component state.

## Threat Flags

None -- the only threat this plan's own `<threat_model>` identifies (T-13-11, XSS via unescaped option/chip label) is a `mitigate` disposition already covered by the implementation as written (plain React children via JSX, no `dangerouslySetInnerHTML` anywhere in `combobox.tsx`). T-13-12 (future async filtering) is explicitly `accept (out of scope)` and nothing in this plan builds toward it. No new undocumented surface was introduced.

## Self-Check: PASSED

- `src/components/forms/combobox/types.ts` - FOUND
- `src/components/forms/combobox/variants.ts` - FOUND
- `src/components/forms/combobox/combobox.tsx` - FOUND
- `src/components/forms/combobox/index.ts` - FOUND
- `src/app/(dev)/showcase/form/components/combobox-section.tsx` - FOUND
- `src/components/forms/index.ts` - FOUND
- `src/app/(dev)/showcase/form/page.tsx` - FOUND
- Commit `0aaf647` - FOUND (`git log --oneline --all | grep 0aaf647`)
- Commit `70e029d` - FOUND (`git log --oneline --all | grep 70e029d`)
- Commit `ecf40db` - FOUND (`git log --oneline --all | grep ecf40db`)
- `bun run tsc --noEmit` - exits 0
- `bun run build` - compiles successfully; `/showcase/form` renders 200 with the new Combobox section present in the HTML output
- Interactive Playwright pass against a running dev server (`localhost:3001`) confirmed: filter narrows 10→2 options on "script" query, input text is never reset while typing, selection commits (`typescript` shown after picking TypeScript), empty state ("No results") shows for zero matches, and multi-chip add/remove works (2 chips added, 1 removed) -- verified in both `light` and `dark` themes via screenshots.

## Next Phase Readiness

- `Combobox` is exported from `@/components/forms`, correctly separates `value` from `inputValue` (Pitfall 4), wires `active`/`labelId` per the 13-02 contract, and is the only rich field in this phase with native multi-value chips (D-10) -- established as an additional reference recipe alongside `Select` for 13-08 (DatePicker) and 13-09 (DateRangePicker), which do not need filtering or chips but do share the Fieldset-head + controlled-Root + portaled-Popup skeleton.
- The `Combobox.List`/`Combobox.Collection` filtering requirement (this plan's key finding) has no direct bearing on DatePicker/DateRangePicker (neither uses `items`-driven filtering), so it is not expected to recur, but is documented here in case a future rich field reintroduces an `items` + custom-list pattern.
- Automated verification (`tsc`, targeted `eslint`, `bun run build`) all passed clean. Unlike 13-05 (which could not run browser automation), this plan's showcase was interactively verified end-to-end via a scratch Playwright script against the already-running dev server, closing the manual-verification gap 13-05 flagged as a recommendation for this recipe family.
- No blockers.

---
*Phase: 13-form-fields-styling-ui-de-forms*
*Completed: 2026-07-19*
