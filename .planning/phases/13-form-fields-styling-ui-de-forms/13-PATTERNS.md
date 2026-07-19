# Phase 13: Form Fields Styling (UI-de-Forms) - Pattern Map

**Mapped:** 2026-07-19
**Files analyzed:** ~34 (5 renames + 6 refactor/extend + ~23 new files across 7 folders + showcase)
**Analogs found:** 34 / 34 (every file has a direct or role-match analog already in this repo)

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `src/components/forms/fieldset.tsx` (refactor D-05..D-09) | component (presentational box) | request-response (reactive store subscription) | itself (pre-refactor version, read in full) | exact — mechanical edit |
| `src/components/forms/variants.ts` (add `data-active` rules) | config (CVA variants) | transform | itself | exact — mechanical edit |
| `src/components/forms/helper.ts` (add `hasFieldValue`) | utility | transform | itself (`resolveShowError`/`resolveColor`) | exact — same file, new export |
| `src/components/forms/textfield.tsx` (add `type="textarea"`) | component | request-response | itself + `src/modules/forms/components/textarea.tsx` (post-rename `NativeTextarea`) | exact |
| `src/modules/forms/components/input.tsx` → `native-input.tsx` (rename `Input`→`NativeInput`) | component (rename only) | request-response | itself | exact — rename, zero logic change |
| `src/modules/forms/components/textarea.tsx` → `native-textarea.tsx` (`Textarea`→`NativeTextarea`) | component (rename only) | request-response | itself | exact |
| `src/modules/forms/components/select.tsx` → `native-select.tsx` (`Select`→`NativeSelect`) | component (rename only) | request-response | itself | exact |
| `src/modules/forms/components/checkbox.tsx` → `native-checkbox.tsx` (`Checkbox`→`NativeCheckbox`) | component (rename only) | request-response | itself | exact |
| `src/modules/forms/components/radio.tsx` → `native-radio.tsx` (`Radio`→`NativeRadio`) | component (rename only) | request-response | itself | exact |
| `src/modules/forms/components/index.ts` (barrel update) | config (barrel) | transform | itself | exact |
| `src/components/forms/select/select.tsx` | component (rich field, controlled popup) | request-response | `src/components/dropdown/dropdown.tsx` + `dropdown-content.tsx` (Portal/Positioner/Popup recipe) + `src/components/forms/textfield.tsx` (Fieldset-head composition) | role-match, composite |
| `src/components/forms/select/variants.ts` | config (CVA) | transform | `src/components/dropdown/variants.ts` (surface + item cva) | exact recipe |
| `src/components/forms/select/types.ts` | types | — | `src/components/dropdown/types.ts` (`DropdownVariant`/`DropdownColor` aliases) | exact recipe |
| `src/components/forms/select/index.ts` | config (barrel) | — | `src/components/dropdown/index.ts` | exact recipe |
| `src/components/forms/combobox/combobox.tsx` | component (rich field, filter+chips popup) | request-response | Base UI `combobox`/`autocomplete` node_modules + `select/select.tsx` (sibling, same phase) + `dropdown-content.tsx` (popup recipe) | role-match, composite |
| `src/components/forms/combobox/variants.ts` | config (CVA) | transform | `select/variants.ts` (sibling) + `dropdown/variants.ts` | exact recipe |
| `src/components/forms/combobox/types.ts` | types | — | `select/types.ts` | exact recipe |
| `src/components/forms/combobox/index.ts` | config (barrel) | — | `dropdown/index.ts` | exact recipe |
| `src/components/forms/date-picker/date-picker.tsx` | component (rich field, typeable + Popover) | request-response | `src/components/popover/popover.tsx` + `popover-content.tsx` (Popover recipe) + `src/modules/forms/components/input.tsx` (imask `useLayoutEffect` pattern — value-type differs, see Pitfall 2) | role-match, composite (no direct calendar analog exists) |
| `src/components/forms/date-picker/variants.ts` | config (CVA) | transform | `src/components/popover/variants.ts` | role-match |
| `src/components/forms/date-picker/types.ts` | types | — | `select/types.ts` | role-match |
| `src/components/forms/date-picker/helpers.ts` | utility (pure, mask derivation) | transform | `src/modules/intl/helpers/format-date.ts` (Intl-only formatting pattern) | role-match |
| `src/components/forms/date-picker/index.ts` | config (barrel) | — | `dropdown/index.ts` | exact recipe |
| `src/components/forms/date-range-picker/date-range-picker.tsx` | component (rich field, dual date) | request-response | `date-picker/date-picker.tsx` (sibling, same phase) | role-match |
| `src/components/forms/date-range-picker/{variants,types,index}.ts` | config/types | transform | `date-picker/{variants,types,index}.ts` | role-match |
| `src/components/forms/calendar/calendar.tsx` | component (internal, day-grid + nav) | transform | none in repo — new interaction pattern (calendar has no precedent); wrapping shell mirrors `popover-content.tsx`'s body-slot usage | **no analog** (flagged below) |
| `src/components/forms/calendar/calendar-grid.tsx` | component (pure day-cell render) | transform | none in repo | **no analog** |
| `src/components/forms/calendar/functions.ts` | utility (pure `Date` math) | transform | `src/modules/intl/helpers/format-date.ts` (pure `Intl`-only helper pattern) | role-match |
| `src/components/forms/calendar/helpers.ts` (`resolveWeekStart`) | utility (pure, locale-derived) | transform | `src/modules/intl/helpers/format-date.ts` + `src/modules/intl/hooks/*` (locale-aware helper pattern) | role-match |
| `src/components/forms/calendar/types.ts` | types | — | `select/types.ts` | role-match |
| `src/components/forms/calendar/index.ts` | config (internal barrel, NOT re-exported from `@/components/forms`) | — | `dropdown/index.ts` (structure only) | role-match |
| `src/components/forms/switch/switch.tsx` | component (toggle) | request-response | `src/modules/forms/components/checkbox.tsx` (post-rename `NativeCheckbox`, controlled boolean pattern) + Base UI `switch` node_modules | role-match |
| `src/components/forms/switch/{variants,index}.ts` | config | transform | `dropdown/variants.ts` (cva shape only, not the surface semantics) | role-match |
| `src/components/forms/checkbox/checkbox.tsx` (styled) | component (toggle) | request-response | `src/modules/forms/components/checkbox.tsx` (`NativeCheckbox` post-rename) + Base UI `checkbox` node_modules (`indeterminate` prop) | role-match |
| `src/components/forms/checkbox/{variants,index}.ts` | config | transform | `dropdown/variants.ts` (cva shape) | role-match |
| `src/components/forms/radio/radio.tsx` (styled) | component (toggle group) | request-response | `src/modules/forms/components/radio.tsx` (`NativeRadio` post-rename) + Base UI `radio-group` node_modules | role-match |
| `src/components/forms/radio/{variants,index}.ts` | config | transform | `dropdown/variants.ts` (cva shape) | role-match |
| `src/components/forms/index.ts` (barrel, grows) | config (barrel) | — | itself | exact |
| `src/app/(dev)/showcase/form/components/{select,combobox,date-picker,date-range-picker,switch,checkbox,radio}-section.tsx` (new) | test (dev-only showcase) | request-response | `src/app/(dev)/showcase/components/fieldset-section.tsx` (`Section`+`Card`+grid-of-variants pattern) | exact recipe |
| `src/app/(dev)/showcase/form/page.tsx` (add new sections) | route (RSC composition) | — | itself | exact |
| Rename-ripple consumers: `forms-section.tsx`, `profile-section.tsx`, `fieldset-section.tsx`, `experience-section.tsx` | test (dev-only showcase) | — | themselves (import statement edit only) | exact |
| `AGENTS.md` prose update (Native* rename ripple, lines ~411/419/423/463/490) | config (docs) | — | itself | exact |

## Pattern Assignments

### `src/components/forms/fieldset.tsx` (component, refactor D-05..D-09)

**Analog:** itself, pre-refactor (already fully read above)

**D-05 — `useShallow` selector** (replaces line 114 `const state = useStore(resolvedControl);`):
```tsx
import { useShallow } from "zustand/shallow";

const state = useStore(
	resolvedControl,
	useShallow((s) => ({ error: s.error, isTouched: s.isTouched, isDirty: s.isDirty, value: s.value, isDisabled: s.isDisabled })),
);
```
Keep `EMPTY_CONTROL_STATE` module-level constant (lines 19-26) untouched — it stays the by-reference stable snapshot for the unresolved-control path.

**D-06 — `hasFieldValue` helper** (new export in `src/components/forms/helper.ts`, alongside `resolveShowError`/`resolveColor` which are already there):
```ts
// src/components/forms/helper.ts — same file pattern as resolveShowError/resolveColor
export function hasFieldValue(value: unknown): boolean {
	if (value === null || value === undefined || value === "") return false;
	if (Array.isArray(value)) return value.length > 0;
	if (value instanceof Date) return true;
	if (typeof value === "object") {
		// { from: null, to: null } (empty DateRangePicker) must resolve to "no value" —
		// recurse into own enumerable values rather than trusting Object.keys().length.
		return Object.values(value as Record<string, unknown>).some((v) => hasFieldValue(v));
	}
	return true; // 0, false-as-checkbox-value, non-empty strings/numbers
}
```
Replaces fieldset.tsx line 127 (`const hasValue = state.value !== null && ...`) with `const hasValue = hasFieldValue(state.value);`.

**D-07 — real `data-disabled`** (replaces the dead `disabled:*` pseudo-class on the outer `<div>`, fieldset.tsx line 140):
```tsx
// fieldset.tsx root div — was: className={cn("... disabled:pointer-events-none disabled:opacity-60", className)}
<div ref={ref} data-disabled={state.isDisabled || undefined} className={cn("flex flex-col gap-2xs border-0 p-0 data-disabled:pointer-events-none data-disabled:opacity-60", className)} {...props}>
```

**D-08 — `active` prop → `data-active`** (new prop on `FieldsetProps`, threaded next to existing `data-has-error`/`data-floating` on the `<fieldset>` element, fieldset.tsx lines 144-148):
```tsx
<fieldset
	data-has-error={hasVisibleError || undefined}
	data-floating={isLabelFloating || undefined}
	data-active={active || undefined}
	className={cn(fieldsetVariants({ variant, size, labelPosition, notch: hasNotch }), `color-${resolvedColor}`)}
>
```
Mirror `variants.ts`'s existing `focus-within:ring-2 focus-within:ring-(--ui-bg) focus-within:ring-offset-2 focus-within:ring-offset-background` block (per-variant in `fieldsetVariants`) with a `data-[active=true]:` twin on each variant (see variants.ts pattern below).

**D-09 — `aria-labelledby` via lightweight Context** (new, `useId()` + Context — matches the `useControlContext` precedent already in this same module rather than a render-prop, per RESEARCH's explicit recommendation):
```tsx
// New: FieldsetLabelContext (module-scoped, default undefined) + useFieldsetLabelId() hook,
// same shape as useControlContext (src/modules/forms/hooks/use-control-context.ts pattern)
const labelId = useId();
// ... set id={labelId} on whichever <span> label is active (outside or floating variant)
<FieldsetLabelContext.Provider value={labelId}>
	{/* existing box JSX */}
</FieldsetLabelContext.Provider>
```
Rich fields consume via `useFieldsetLabelId()` and pass to `aria-labelledby` on their Base UI Trigger (see Select/Combobox/DatePicker patterns below).

---

### `src/components/forms/variants.ts` (config, add `data-active` rules to `fieldsetVariants`)

**Analog:** itself — the existing `focus-within:` block per variant (lines 15-40, already read above)

Pattern to copy verbatim per variant, e.g. for `solid` (variants.ts line 15-20):
```ts
solid: cx(
	"rounded-xl border border-transparent shadow-md",
	"bg-surface hover:brightness-110",
	"hover:ring-1 hover:ring-(--ui-bg)/60 hover:ring-offset-2 hover:ring-offset-background hover:focus-within:ring-(--ui-bg) hover:focus-within:ring-2",
	"focus-within:ring-2 focus-within:ring-(--ui-bg) focus-within:ring-offset-2 focus-within:ring-offset-background",
	// NEW — mirrors focus-within: exactly, for the portaled-popup-open case (D-08)
	"data-[active=true]:ring-2 data-[active=true]:ring-(--ui-bg) data-[active=true]:ring-offset-2 data-[active=true]:ring-offset-background",
),
```
Apply the same twin rule to `outline` (which already has a `data-[has-error=true]:` compound to follow as syntax precedent) and `underline`/`soft`/`glass` per their existing focus treatment.

---

### `src/components/forms/textfield.tsx` (component, add `type="textarea"`)

**Analog:** itself (fully read above) + `src/modules/forms/components/textarea.tsx` (post-rename `NativeTextarea`)

**Current composition pattern to extend** (textfield.tsx lines 13-28):
```tsx
export function TextField({ name, control, schema, type, mask, ref, variant, color = "neutral", placeholder, ...props }: TextFieldProps) {
	const controller = useFormControl(schema || z.any(), { name, control });

	return (
		<Fieldset name={controller.name.toString()} control={controller.store} variant={variant} color={color} {...props}>
			<Input /* → NativeInput post-rename */
				ref={ref}
				className={cn(textFieldVariants({ variant }))}
				name={controller.name.toString()}
				control={controller.store}
				type={type}
				mask={mask}
				placeholder={placeholder}
			/>
		</Fieldset>
	);
}
```
Extend `type` to accept `"textarea"` as a sentinel, branching to render `NativeTextarea` (`src/modules/forms/components/textarea.tsx`, post-rename) instead of `NativeInput` when `type === "textarea"` — same `className={cn(textFieldVariants({ variant }))}` + `name`/`control` props (Textarea's prop shape at lines 11-17 of `textarea.tsx` already matches: `control`, `schema`, `ref`, plus native `ComponentProps<"textarea">`).

---

### `src/modules/forms/components/*.tsx` → `native-*.tsx` rename (D-04)

**Analog:** itself, mechanical rename — zero logic changes, only identifier + filename + barrel updates.

**Rename map** (verified against RESEARCH's grep):
```
input.tsx     → native-input.tsx     : Input → NativeInput, InputProps → NativeInputProps, InputRef → NativeInputRef
textarea.tsx  → native-textarea.tsx  : Textarea → NativeTextarea, TextareaProps → NativeTextareaProps, TextareaRef → NativeTextareaRef
select.tsx    → native-select.tsx    : Select → NativeSelect, SelectProps → NativeSelectProps, SelectRef → NativeSelectRef
checkbox.tsx  → native-checkbox.tsx  : Checkbox → NativeCheckbox, CheckboxProps → NativeCheckboxProps, CheckboxRef → NativeCheckboxRef
radio.tsx     → native-radio.tsx     : Radio → NativeRadio, RadioProps → NativeRadioProps, RadioRef → NativeRadioRef
```

**Barrel update** (`src/modules/forms/components/index.ts`, currently):
```ts
export { Form, type FormProps } from "./form"

export { Checkbox, type CheckboxProps } from "./checkbox"
export { Input, type InputProps } from "./input"
export { Radio, type RadioProps } from "./radio"
export { Select, type SelectProps } from "./select"
export { Textarea, type TextareaProps } from "./textarea"
```
becomes:
```ts
export { Form, type FormProps } from "./form"

export { NativeCheckbox, type NativeCheckboxProps } from "./native-checkbox"
export { NativeInput, type NativeInputProps } from "./native-input"
export { NativeRadio, type NativeRadioProps } from "./native-radio"
export { NativeSelect, type NativeSelectProps } from "./native-select"
export { NativeTextarea, type NativeTextareaProps } from "./native-textarea"
```

**Consumers requiring import updates** (grep-verified in RESEARCH, do NOT re-derive — use this list):
- `src/components/forms/textfield.tsx` — `Input, InputProps` → `NativeInput, NativeInputProps`
- `src/app/(dev)/showcase/form/components/forms-section.tsx` — `Checkbox, Form, Input, Radio, Select, Textarea, useFormObject` → prefix `Native*` on the five primitives (`Form`/`useFormObject` unaffected)
- `src/app/(dev)/showcase/form/components/profile-section.tsx` — `Form, Input, useFormObject` → `Input`→`NativeInput`
- `src/app/(dev)/showcase/components/fieldset-section.tsx` — `Input, useFormControl` → `Input`→`NativeInput`
- `src/app/(dev)/showcase/form/components/experience-section.tsx` — `Input, useFormArray, ...` → `Input`→`NativeInput`

**NOT affected** (verified — only import hooks, not primitives): `control-section.tsx`, `array-methods-section.tsx`, `src/components/forms/fieldset.tsx`/`field-error.tsx`/`helper.ts`/`types.ts`.

---

### `src/components/forms/select/select.tsx` (component, request-response)

**Analog (composite):** `src/components/dropdown/dropdown.tsx` + `dropdown-content.tsx` (Portal/Positioner/Popup + surface recipe) bound via `src/components/forms/textfield.tsx`'s Fieldset-head composition pattern + `useFormControl`.

**Imports pattern** (mirrors `textfield.tsx` lines 1-5 + `dropdown-content.tsx` lines 1-6):
```tsx
"use client";
import { cn } from "@/helpers/cn";
import { useFormControl } from "@/modules/forms";
import { Select as BaseSelect } from "@base-ui/react/select";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import z, { ZodType } from "zod";
import { Fieldset, FieldsetProps, useFieldsetLabelId } from "../fieldset";
import { selectPopupVariants, selectTriggerVariants } from "./variants";
import { SelectOption } from "./types";
```

**Fieldset-head + controlled-Root pattern** (`src/components/forms/textfield.tsx` composition, D-01):
```tsx
export function Select({ name, control, schema, options, placeholder, multiple, variant, color = "neutral", ...fieldsetProps }: SelectProps) {
	const controller = useFormControl(schema ?? z.any(), { name, control });
	const [open, setOpen] = useState(false);

	return (
		<Fieldset name={controller.name.toString()} control={controller.store} variant={variant} color={color} active={open} {...fieldsetProps}>
			<BaseSelect.Root
				value={controller.value}
				onValueChange={(value) => controller.setValue(value)}
				open={open}
				onOpenChange={(nextOpen) => {
					setOpen(nextOpen);
					if (!nextOpen && !controller.isTouched) controller.markAsTouched();
				}}
				multiple={multiple}
				disabled={controller.isDisabled}
			>
				<BaseSelect.Trigger aria-labelledby={useFieldsetLabelId()} className={cn(selectTriggerVariants({ variant }))}>
					<BaseSelect.Value placeholder={placeholder} />
					<BaseSelect.Icon><ChevronDown className="size-4" aria-hidden /></BaseSelect.Icon>
				</BaseSelect.Trigger>
				{/* Portal/Positioner/Popup — see Popup wrapping recipe below (copied from dropdown-content.tsx) */}
			</BaseSelect.Root>
		</Fieldset>
	);
}
```

**Popup wrapping recipe** (verbatim from `src/components/dropdown/dropdown-content.tsx` lines 20-42, swap `Menu.*` → `BaseSelect.*`):
```tsx
<BaseSelect.Portal>
	<BaseSelect.Positioner className="z-50" sideOffset={6}>
		<BaseSelect.Popup
			className={cn(
				"relative z-10 min-w-[var(--anchor-width)] overflow-hidden rounded-md p-xs shadow-lg origin-(--transform-origin)",
				selectPopupVariants({ variant }),
				"transition-[opacity,transform] duration-(--duration-base) ease-emphasized",
				"data-starting-style:opacity-0 data-starting-style:scale-95",
				"data-ending-style:opacity-0 data-ending-style:scale-95",
				"motion-reduce:transition-none motion-reduce:data-starting-style:scale-100 motion-reduce:data-ending-style:scale-100",
			)}
		>
			{options.map((opt) => (
				<BaseSelect.Item key={opt.value} value={opt.value} className={cn(selectItemVariants())}>
					<BaseSelect.ItemText>{opt.label}</BaseSelect.ItemText>
				</BaseSelect.Item>
			))}
		</BaseSelect.Popup>
	</BaseSelect.Positioner>
</BaseSelect.Portal>
```

**D-10 multi-value display:** default chips via native Combobox chips (see Combobox pattern) OR narrower `summary?: boolean | ((count: number) => string)` prop per RESEARCH's Open Question 2 recommendation — plan should lock the exact signature.

**Pitfall 1 (array-valued multi-select binding):** for `multiple` Select nested inside a parent `useFormObject` shape, the field's Zod schema MUST use the `.and()` self-intersection escape hatch (same mechanism as D-28's sync/async split) to avoid D-36 nested-materialization:
```ts
const RoleTags = z.array(z.string()).and(z.array(z.string())); // forces "scalar" classification, not "array"
```

---

### `src/components/forms/combobox/combobox.tsx` (component, request-response)

**Analog:** sibling `select/select.tsx` (same phase, same recipe) + Base UI `combobox`/`autocomplete` node_modules + `dropdown-content.tsx` popup recipe.

**Core pattern (single+multi, chips):**
```tsx
"use client";
import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
// same Fieldset-head + controlled value/onValueChange + open/onOpenChange as Select above.
// KEY DIFFERENCE (Pitfall 4): bind ONLY value/onValueChange to controller.value/setValue.
// Leave inputValue uncontrolled (do not wire onInputValueChange to controller unless a
// concrete async-filter requirement lands — treat as stretch, not default).
<BaseCombobox.Root value={controller.value} onValueChange={(v) => controller.setValue(v)} open={open} onOpenChange={setOpen} multiple={multiple}>
	<BaseCombobox.Input aria-labelledby={useFieldsetLabelId()} className={cn(textFieldVariants({ variant }))} />
	{multiple && (
		<BaseCombobox.Chips>
			{/* controller.value.map — BaseCombobox.Chip + BaseCombobox.ChipRemove, verified present in
			    node_modules/@base-ui/react/combobox/{chips,chip,chip-remove}/ per RESEARCH D-10 verification */}
		</BaseCombobox.Chips>
	)}
	{/* Portal/Positioner/Popup — identical recipe to Select's, see above */}
</BaseCombobox.Root>
```

**Pitfall 1 applies identically** for multi-value Combobox — same `.and()` escape hatch as Select-multi.

---

### `src/components/forms/date-picker/date-picker.tsx` (component, request-response)

**Analog (composite, no single direct match):** `src/components/popover/popover.tsx` + `popover-content.tsx` (Popover recipe, theme-scoping via `data-theme` on portaled positioner) + `src/modules/forms/components/input.tsx`'s `useLayoutEffect` imask-instantiation shape (value-TYPE differs — see Pitfall 2, do NOT reuse `NativeInput`'s `mask` prop directly).

**Imports pattern:**
```tsx
"use client";
import { cn } from "@/helpers/cn";
import { useFormControl } from "@/modules/forms";
import { useTypedLocale } from "@/modules/intl";
import { Popover as BasePopover } from "@base-ui/react/popover";
import IMask, { type InputMask } from "imask";
import { Calendar as CalendarIcon } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import z, { ZodType } from "zod";
import { Calendar } from "../calendar";
import { Fieldset, FieldsetProps, useFieldsetLabelId } from "../fieldset";
import { deriveDateMaskPattern } from "./helpers";
```

**Own-`IMask`-instance pattern (Pitfall 2 fix — read/write `typedValue`, a `Date`, never `.value`, a string):**
```tsx
const maskRef = useRef<InputMask<any> | null>(null);
const locale = useTypedLocale();

useLayoutEffect(() => {
	if (!inputRef.current) return;
	maskRef.current = IMask(inputRef.current, deriveDateMaskPattern(locale));
	maskRef.current.typedValue = controller.value ?? undefined; // Date accessor, NOT .value (string)
	maskRef.current.on("accept", () => controller.setValue(maskRef.current?.typedValue ?? null));
	return () => maskRef.current?.destroy();
}, [locale, controller]);
```

**Popover trigger = icon-button only** (Open Question 3 resolution — icon in `endContent`, text portion stays typeable, avoids click-vs-type conflict):
```tsx
<Fieldset name={controller.name.toString()} control={controller.store} active={open} endContent={
	<BasePopover.Trigger aria-label="Open calendar" className="p-2xs rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--ui-divider)">
		<CalendarIcon className="size-4" aria-hidden />
	</BasePopover.Trigger>
} {...fieldsetProps}>
	<input ref={inputRef} aria-labelledby={useFieldsetLabelId()} className={cn(textFieldVariants({ variant }))} onBlur={() => !controller.isTouched && controller.markAsTouched()} />
	<BasePopover.Portal>
		<BasePopover.Positioner className="z-50" sideOffset={6}>
			<BasePopover.Popup className={cn(popoverPopupVariants({ variant: "solid" }))}>
				<Calendar value={controller.value} onChange={(date) => { controller.setValue(date); setOpen(false); }} />
			</BasePopover.Popup>
		</BasePopover.Positioner>
	</BasePopover.Portal>
</Fieldset>
```
Reuse `src/components/popover/popover.tsx`'s `data-theme` scoping trick (lines 17-24) if the calendar popup needs theme-correctness when portaled — copy verbatim, do not invent a new mechanism.

**D-11 local-midnight `Date` emission (calendar day-grid, `functions.ts`):**
```ts
// Source: RESEARCH Pattern 3 — verified against native Date semantics
export function buildMonthMatrix(year: number, month: number, weekStartsOn: 0 | 1): Date[][] {
	const firstOfMonth = new Date(year, month, 1);
	const startOffset = (firstOfMonth.getDay() - weekStartsOn + 7) % 7;
	const gridStart = new Date(year, month, 1 - startOffset);
	const weeks: Date[][] = [];
	for (let w = 0; w < 6; w++) {
		const week: Date[] = [];
		for (let d = 0; d < 7; d++) {
			const cellIndex = w * 7 + d;
			week.push(new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + cellIndex));
		}
		weeks.push(week);
	}
	return weeks;
}
```
Never use `Date.UTC`/ISO-string parsing — local-time constructors only (see RESEARCH Pattern 3 for full off-by-one rationale).

**Week-start via `Intl.Locale.weekInfo`** (`calendar/helpers.ts`, requires ambient augmentation in `src/types/global.d.ts` per Pitfall 3):
```ts
// src/types/global.d.ts — ambient augmentation
declare global {
	namespace Intl {
		interface Locale {
			readonly weekInfo: { firstDay: number; weekend: number[]; minimalDays: number };
		}
	}
}
export {};
```
```ts
// calendar/helpers.ts
export function resolveWeekStart(locale: SupportedLocale): 0 | 1 {
	try {
		const firstDay = new Intl.Locale(locale).weekInfo.firstDay;
		return firstDay === 7 ? 0 : 1;
	} catch {
		return 1; // Monday fallback
	}
}
```

**Locale-driven mask derivation** (`date-picker/helpers.ts`):
```ts
// Source: RESEARCH Pattern 5 — Context7 /unmanner/imaskjs "Date Masking with Custom Format"
export function deriveDateMaskPattern(locale: SupportedLocale) {
	const parts = new Intl.DateTimeFormat(locale).formatToParts(new Date(2000, 0, 2));
	const order = parts.filter((p) => ["day", "month", "year"].includes(p.type)).map((p) => p.type);
	const sep = parts.find((p) => p.type === "literal")?.value ?? "/";
	// ... full implementation in RESEARCH.md Pattern 5, copy verbatim including the blocks/format/parse shape.
}
```

**D-11 object-valued binding (`DateRangePicker`) — same `.and()` escape hatch as Select-multi:**
```ts
const Stay = z.object({ from: z.date().nullable(), to: z.date().nullable() }).and(z.object({ from: z.date().nullable(), to: z.date().nullable() }));
```

---

### `src/components/forms/switch/switch.tsx`, `checkbox/checkbox.tsx`, `radio/radio.tsx` (components, request-response)

**Analog:** `src/modules/forms/components/checkbox.tsx` / `radio.tsx` (post-rename `NativeCheckbox`/`NativeRadio` — controlled boolean/string pattern, `onBlur` → `markAsTouched` idiom) + Base UI `switch`/`checkbox`/`radio-group` node_modules for the visual indicator parts.

**Controlled-boolean pattern to preserve exactly** (from `src/modules/forms/components/checkbox.tsx` lines 33-45, only the JSX root changes — Base UI `Root`/`Indicator` instead of raw `<input>`):
```tsx
<BaseCheckbox.Root
	checked={controller.value ?? false}
	indeterminate={controller.isIndeterminate}
	onCheckedChange={(checked) => controller.setValue(checked)}
	disabled={controller.isDisabled}
	readOnly={controller.isReadonly}
	onBlur={() => !controller.isTouched && controller.markAsTouched()}
	className={cn(checkboxRootVariants({ variant, size }), color && `color-${color}`)}
>
	<BaseCheckbox.Indicator>
		<Check className="size-3.5" aria-hidden />
	</BaseCheckbox.Indicator>
</BaseCheckbox.Root>
```
`controller.isIndeterminate` is already a first-class `FormControl` field (`src/modules/forms/types/control.ts` line 39, `indeterminate()`/`undeterminate()` actions already exist) — wire it through directly, no new engine state needed (RESEARCH's "Don't Hand-Roll" table).

**Fieldset composition:** unlike Select/Combobox/DatePicker, these toggles typically render standalone (label beside the control, not inside a `Fieldset` box) — mirror `forms-section.tsx`'s existing Checkbox usage pattern (lines 79-85, plain `<label>` + `<FieldError name="terms" />` sibling), NOT the boxed `Fieldset` composition. Confirm this in the plan against CONTEXT D-01's "basados en variants de Fieldset" wording — likely means color/size token reuse, not the box itself.

**Radio-group specific:** `src/modules/forms/components/radio.tsx` shows the existing pattern of multiple `NativeRadio` instances sharing one `name` (same control, `value` discriminates) — the styled `Radio` should preserve this (`BaseRadioGroup.Root` wraps multiple `BaseRadio.Root value={...}` items, controller shared by `name`).

---

## Shared Patterns

### Fieldset-head composition (D-01 — the single most-reused pattern this phase)
**Source:** `src/components/forms/textfield.tsx` (full file, 29 lines)
**Apply to:** Every rich field (`Select`, `Combobox`, `DatePicker`, `DateRangePicker`) — always `useFormControl(schema ?? z.any(), { name, control })` → `<Fieldset name={controller.name.toString()} control={controller.store} active={open} {...fieldsetProps}>` wrapping the Base UI `Root`.
```tsx
const controller = useFormControl(schema || z.any(), { name, control });
return (
	<Fieldset name={controller.name.toString()} control={controller.store} variant={variant} color={color} {...props}>
		{/* Base UI Root, controlled */}
	</Fieldset>
);
```

### Base UI Portal/Positioner/Popup wrapping recipe (surface variants)
**Source:** `src/components/dropdown/dropdown-content.tsx` (lines 20-42) — copy verbatim, swap the namespace (`Menu.*` → `BaseSelect.*`/`BaseCombobox.*`), and `src/components/popover/popover-content.tsx` for the DatePicker/DateRangePicker calendar popup.
**Apply to:** Select popup, Combobox popup, DatePicker/DateRangePicker calendar popup.
```tsx
<X.Portal>
	<X.Positioner className="z-50" sideOffset={6}>
		<X.Popup className={cn(
			"relative z-10 overflow-hidden rounded-md p-xs shadow-lg origin-(--transform-origin)",
			surfaceVariants({ variant }),
			"transition-[opacity,transform] duration-(--duration-base) ease-emphasized",
			"data-starting-style:opacity-0 data-starting-style:scale-95",
			"data-ending-style:opacity-0 data-ending-style:scale-95",
			"motion-reduce:transition-none motion-reduce:data-starting-style:scale-100 motion-reduce:data-ending-style:scale-100",
		)}>
			{/* body */}
		</X.Popup>
	</X.Positioner>
</X.Portal>
```
Per D-16 ("NO existe `src/components/_lib/`"), **duplicate** this `cva` into each new folder's own `variants.ts` — do not import from `dropdown/`.

### Folder-per-primitive structure (D-16)
**Source:** `src/components/dropdown/` (7 files: `{name}.tsx`, `variants.ts`, `types.ts`, `index.ts`, plus sub-parts `-content`/`-trigger`/`-group`/`-item`/`-separator`, `store.ts`)
**Apply to:** Every new folder (`select/`, `combobox/`, `date-picker/`, `date-range-picker/`, `calendar/`, `switch/`, `checkbox/`, `radio/`).
```
{name}/
├── {name}.tsx     # component(s)
├── variants.ts     # CVA + defaultVariants — NEVER {name}.variants.ts
├── types.ts        # {Name}Color / {Name}Variant / {Name}Size aliases, option types
├── index.ts         # re-export public surface
└── helpers.ts       # optional, pure functions (date-picker/, calendar/)
```

### Color×variant via `--ui-*` CSS vars (D-09/AGENTS.md, never `compoundVariants`)
**Source:** `src/components/dropdown/variants.ts` lines 18-28 (`dropdownItemVariants`, `text-(--ui-bg)`, `data-highlighted:bg-(--ui-bg)/10`)
**Apply to:** All new component `variants.ts` files — `color` prop sets `color-${color}` class, `variant` prop consumes `--ui-bg/fg/divider`.

### `ref` as prop, no `forwardRef`, no `useMemo`/`useCallback`
**Source:** every existing component in `src/modules/forms/components/*.tsx` (e.g. `input.tsx` line 63, `ref` destructured directly from props, `useImperativeHandle` with `ref` prop) and `AGENTS.md` §UI Primitives D-19/D-21.
**Apply to:** All new rich field components.

### `onBlur` → `markAsTouched` idiom
**Source:** every `src/modules/forms/components/*.tsx` file, identical line: `onBlur={() => !controller.isTouched && controller.markAsTouched()}`
**Apply to:** Any new field whose Base UI primitive doesn't natively fire `onBlur` on its Root (Select/Combobox/DatePicker use `onOpenChange(false)` as the touch-trigger instead, per Pattern 1 in RESEARCH — Switch/Checkbox/Radio keep the native `onBlur`).

### Showcase section pattern
**Source:** `src/app/(dev)/showcase/components/fieldset-section.tsx` (`Section` wrapper + `Card`/`CardContent` + grid-of-variants demo, `"use client"` because Zod schema instances aren't RSC-serializable) and `src/app/(dev)/showcase/form/components/forms-section.tsx` (object-form demo inside `<Form>`).
**Apply to:** Every new `{name}-section.tsx` under `src/app/(dev)/showcase/form/components/`, registered in `src/app/(dev)/showcase/form/page.tsx` (import + JSX line, same pattern as existing 5 sections).
```tsx
"use client";
import { Section } from "@/app/(dev)/showcase/components/common";
import { Card, CardContent } from "@/components/card";
// ... new component import

export function XSection() {
	return (
		<Section title="X (...)">
			<Card><CardContent className="pt-lg">{/* demo */}</CardContent></Card>
		</Section>
	);
}
```

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `src/components/forms/calendar/calendar.tsx` | component | transform | No calendar/date-grid precedent exists anywhere in this repo — genuinely new interaction (day-grid nav, keyboard arrows). Build per RESEARCH Patterns 3/4; wrap the outer shell using `popover-content.tsx`'s body-slot convention as the closest structural precedent. |
| `src/components/forms/calendar/calendar-grid.tsx` | component | transform | Same as above — pure day-cell renderer, no existing grid-rendering component in the repo (`table-section.tsx`/`table/` renders tabular data, not a date matrix — too different a domain to treat as an analog). |

## Metadata

**Analog search scope:** `src/components/forms/`, `src/components/dropdown/`, `src/components/popover/`, `src/modules/forms/{components,hooks,types}/`, `src/app/(dev)/showcase/{components,form/components}/`, `node_modules/@base-ui/react/{select,combobox,autocomplete,switch,checkbox,radio-group,popover}/`, `src/modules/intl/helpers/`.
**Files scanned:** ~40 (all files listed as canonical_refs in CONTEXT.md/RESEARCH.md, read in full; no file was re-read across ranges).
**Pattern extraction date:** 2026-07-19
