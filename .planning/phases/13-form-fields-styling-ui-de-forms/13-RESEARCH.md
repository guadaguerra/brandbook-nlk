# Phase 13: Form Fields Styling (UI-de-Forms) - Research

**Researched:** 2026-07-19
**Domain:** React 19 form-field UI components (Base UI 1.5.0 wrappers) over an existing Zustand+Zod reactive-forms engine; a hand-rolled `Date`+`Intl` calendar sub-module.
**Confidence:** HIGH for Base UI API surface and existing codebase mechanics (all read directly from `node_modules` and source); MEDIUM for the calendar/timezone/locale-mask design (synthesized from `Intl`/imask docs, no precedent in this repo); one **HIGH-confidence structural risk** identified that the discuss-phase session did not surface (see Pitfall 1 / Open Question 1).

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Arquitectura de dos capas:**
- **D-01:** Los rich fields estilados viven en `src/components/forms/`, cada uno con `Fieldset` a la cabeza (patrón `TextField`). Bindeo al motor vía `useFormControl(schema ?? z.any(), { name, control })`; se conecta `controller.value` ↔ la API *controlled* del widget Base UI (`value` + `onValueChange`), con `controller.markAsTouched()` en blur/close. El motor NO se toca.
- **D-02:** Base UI 1.5.0 (ya instalado) provee `select`, `autocomplete`/`combobox` (chips/multi), `popover`, `switch`, `checkbox`, `radio-group` — SIEMPRE detrás de wrappers propios en `@/components/*`. Base UI NO tiene calendario → el calendario es 100% propio (`Date` + `Intl`), envuelto en `Popover`.

**Naming:**
- **D-03:** Los wrappers estilados usan nombres directos: `Select`, `Combobox`, `DatePicker`, `DateRangePicker`, `Switch`, `Checkbox`, `Radio` (en `@/components/forms`). `TextField` se mantiene con ese nombre (grandfathered).
- **D-04:** Los primitives nativos del módulo se renombran a `Native*`: `native-input.tsx`→`NativeInput`, `native-textarea.tsx`→`NativeTextarea`, `native-select.tsx`→`NativeSelect`, `native-checkbox.tsx`→`NativeCheckbox`, `native-radio.tsx`→`NativeRadio`. Regla resultante: raw = `Native*`, styled = nombre limpio.

**Fieldset refactor (D-05..D-09, prerequisito):**
- **D-05:** Perf — reemplazar `useStore(resolvedControl)` sin selector por selector `useShallow` que tome sólo `{ error, isTouched, isDirty, value, isDisabled }`. Preservar el snapshot estable `EMPTY_CONTROL_STATE`.
- **D-06:** `hasValue` no-string — extraer helper `hasFieldValue(value)`: `[]`/`""`/`null`/`undefined` = SIN valor; `0`, `Date`, objeto no vacío = CON valor.
- **D-07:** Disabled real — derivar de `state.isDisabled` → `data-disabled` en el `<fieldset>` + estilos `group`; quitar el `disabled:*` muerto del `<div>`.
- **D-08:** Focus con popup portaleado — nueva prop `active?: boolean` → `data-active` en el `<fieldset>`; reglas `data-[active=true]:` en `fieldsetVariants` que espejen el `focus-within:ring`. Los rich fields pasan `active={open}`.
- **D-09:** A11y — `Fieldset` genera un `useId` para el label y expone `labelId` para que el widget hijo se asocie con `aria-labelledby`. El `<label>` wrapper se conserva.

**Multi-select display:**
- **D-10:** Render de valores múltiples es configurable por prop (`renderValue`/`summary`), default = chips removibles (Base UI Combobox trae chips nativos). Fallback compacto disponible vía la misma prop.

**Valor de fecha:**
- **D-11:** `DatePicker`/`DateRangePicker` guardan `Date` nativo en `controller.value` (rango = `{ from: Date | null, to: Date | null }`). `serialize()` del motor ya pasa `Date`→ISO en submit gate. Formato tipeado del input es locale-driven por default (máscara imask derivada del locale activo de `@/modules/intl`).

**Comportamiento DatePicker:**
- **D-12:** Híbrido tipeable + picker (imask, ya en deps) O calendario (Popover). Input y calendario sincronizados por el mismo control. Nombres de mes/día locale-aware vía `Intl`/formatters de `@/modules/intl`. Inicio de semana derivado del locale (discreción de Claude).

### Claude's Discretion
- Estructura interna del sub-módulo `calendar/` (navegación mes/año, teclado, grilla) — reutilizable por `DatePicker` y `DateRangePicker`.
- Inicio de semana (lun/dom) — derivar del locale.
- Si el calendario emite `Date` a medianoche local vs UTC — resolver cuidando timezone drift.
- Detalle de la prop `renderValue` de multi (firma exacta).

### Deferred Ideas (OUT OF SCOPE)
- `NumberField` (Base UI number-field, stepper + formato locale) — phase futura.
- `RangeSlider` (Base UI slider, rango numérico) — phase futura.
- `OTPField` (Base UI otp-field), `TagsInput` (Combobox chips standalone) — phase futura.
- El motor reactivo (`src/modules/forms/functions|hooks|contexts|types`) y el bridge de errores de `<Form>` — NO se tocan.
- Librería externa de fechas — calendario 100% propio.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| UI-03 | Form fields primitives: `Input`, `Textarea`, `Select`, `Checkbox`, `Radio` — todos consumen `useFormField`/equivalente para estado de error i18n. | Existing `NativeInput`/`NativeTextarea`/`NativeSelect`/`NativeCheckbox`/`NativeRadio` (post-rename) already consume `useFormControl` + `<FieldError>` (D-15, input-only). Phase 13 adds the styled layer: `TextField` (existing, extended with textarea), `Select`, `Combobox`, `DatePicker`, `DateRangePicker`, `Switch`, `Checkbox`, `Radio` — each composing `Fieldset` + a `Native*`/Base UI primitive. §Architecture Patterns, §Code Examples, §Don't Hand-Roll. |
| UI-04 | Form composition primitives: `FormField`, `FormLabel`, `FormError`, `FormHint`, `FormDescription`. | Already satisfied structurally by `Fieldset` (box + label + startContent/endContent + infoTip, D-16 folder-per-primitive) + `<FieldError>` (i18n error, D-15). Phase 13's Fieldset refactor (D-05..D-09) hardens this composition (perf, a11y, disabled, active-while-portaled). §Fieldset Refactor Mechanics. |
</phase_requirements>
</user_constraints_close>

## Summary

Phase 13 is a **wrapping and composition** phase, not a new-engine phase. Every rich field follows one recipe: `Fieldset` (visual box, already built and battle-tested across 6 prior quicks) at the head, a Base UI primitive (or the hand-rolled calendar) in the body, and `useFormControl(schema ?? z.any(), { name, control })` bridging the two to the existing Zustand/Zod engine. Base UI 1.5.0 is already installed and its `select`, `combobox`/`autocomplete`, `switch`, `checkbox`, `radio-group`, `popover` modules all expose a **fully controlled** `value`/`onValueChange` (or `checked`/`onCheckedChange`) API plus a controlled `open`/`onOpenChange` — verified directly against `node_modules/@base-ui/react/*/root/*.d.ts`, not assumed. The wrapping recipe itself (Portal → Positioner → Popup, `data-starting-style`/`data-ending-style` CSS transitions, `motion-reduce:` degrade, surface variants solid/outline/glass driven by `--ui-*`) is already established twice in this repo (`dropdown/`, `popover/`) and should be copied verbatim into each new rich field's `variants.ts`.

The one non-obvious, HIGH-confidence risk this research surfaced (not covered in CONTEXT.md) is a genuine conflict between D-01's binding pattern and the engine's own D-36 nested-materialization rule: **any field whose Zod schema is literally `z.array(...)` or `z.object(...)` at the top level, when placed inside a parent object shape consumed by `useFormObject`, is NOT materialized as a scalar `FormControl` — it is materialized as a nested `FormArray`/`FormObject`, which does not share the `FormControl` contract** (`.setValue(value)`, `.markAsTouched()`, `.isDisabled`, `.isTouched` are absent or have different signatures on `FormArray`/`FormObject`). This affects exactly the fields this phase adds: Select-multi (array-valued), Combobox-multi (array-valued), and `DateRangePicker` (object-valued `{from,to}`). A verified escape hatch already exists in the codebase's own conventions (D-28 uses `.and()` intersections to force scalar classification) — see Pitfall 1 for the concrete recommendation.

The calendar sub-module has no external dependency to lean on (D-02 forbids one) but the two building blocks needed — day-grid generation and week-start-by-locale — are both native-`Intl`-only problems with clean, verifiable solutions: `Intl.DateTimeFormat` for month/day names, and the `Intl.Locale.prototype.weekInfo` getter (verified working in this repo's Node 22 runtime, part of the Intl Locale Info proposal, Baseline-available in evergreen browsers as of 2024) for week-start. Both `en` and `es` — the project's only two supported locales — resolve correctly (`en` → Sunday-first, `es` → Monday-first). TypeScript's bundled `lib.esnext.intl.d.ts` (TS 5.9.3) does **not** type `weekInfo` yet, so a small ambient augmentation in `src/types/global.d.ts` is required.

**Primary recommendation:** Treat this phase as 8 sequential, independently-shippable plans exactly as CONTEXT's proposed order lays out (Fieldset refactor → Native rename → TextField textarea → Select → Combobox → DatePicker+calendar → DateRangePicker → Switch/Checkbox/Radio), and resolve Open Question 1 (array/object field binding) explicitly in the Select/Combobox/DateRangePicker plans before writing the widget code, since it changes the shape of every multi-value/range field's public API.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Visual field box (border, label, notch, error slot) | Browser / Client (`Fieldset`, already `"use client"` via `useStore`) | — | Pure presentation + reactive subscription to control state; no server concern. |
| Rich field interaction (Select/Combobox/DatePicker open state, keyboard nav, filtering) | Browser / Client | — | Base UI primitives are all client components (`"use client"` mandatory — interactive, stateful, portaled). |
| Calendar day-grid generation, week-start resolution | Browser / Client (pure functions, no DOM) | — | Pure `Date`+`Intl` math; framework-agnostic, testable in isolation, but only invoked from client components (Popover body). |
| Locale-driven date mask pattern derivation | Browser / Client | — | Depends on `useTypedLocale()` (client hook reading `next-intl`'s client context). |
| Field validation (sync/async) | N/A (already owned by `src/modules/forms` engine) | — | Out of scope — Phase 13 does not touch validation. |
| Value serialization (`Date`→ISO) for submit | API / Backend boundary (already owned by `services/serialize.ts` invoked inside `safe()`) | — | Out of scope — `serialize()` already handles `Date`; Phase 13 only needs to guarantee `controller.value` is a real `Date`. |

## Standard Stack

### Core (already installed, versions frozen per CLAUDE.md — do not upgrade)

| Library | Installed Version | Purpose | Why Standard (for this repo) |
|---------|---------|---------|--------------|
| `@base-ui/react` | 1.5.0 | Unstyled behavior primitives: `select`, `combobox`, `autocomplete`, `popover`, `switch`, `checkbox`, `radio-group` | Already the sole interaction-primitive dependency for `dropdown/`, `popover/`, `dialog/`, `tabs/`, etc. (D-02, Out of Scope table explicitly excludes Radix/shadcn). |
| `imask` | ^7.6.1 | Locale-driven typeable date mask | Already a dependency, already wired into `NativeInput`'s `mask` prop (`src/modules/forms/components/input.tsx`). Supports `mask: Date` with custom `pattern`/`blocks`/`format`/`parse` — exactly the typeable+picker requirement of D-12. [VERIFIED: Context7 `/unmanner/imaskjs`, "Date Masking with Custom Format" snippets] |
| `lucide-react` | 1.17.0 | Icons: `ChevronDown` (Select trigger), `ChevronLeft`/`ChevronRight` (calendar month nav), `Calendar`/`CalendarDays` (DatePicker trigger icon), `X` (Combobox chip remove), `Check` (Select/Checkbox indicator) | Already the project's only icon source (D-24, named imports only, no dynamic registry). |
| `zod` | ^4.4.3 (installed 4.4.3) | Field schemas for `useFormControl(schema ?? z.any(), ...)` | Already the engine's schema source of truth; no new usage pattern needed except the `.and()`-self-intersection escape hatch (see Pitfall 1). |
| `zustand` | ^5.0.13 | `useShallow` selector for the Fieldset perf fix (D-05) | Already imported project-wide; `useShallow` lives at `zustand/shallow` (already used in `use-control-context.ts`). |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `class-variance-authority` | 0.7.1 | `variants.ts` per new component (D-16 folder-per-primitive) | Every new rich field folder needs its own `cva` definitions, mirroring `dropdown/variants.ts`/`popover/variants.ts`. |
| `tailwind-merge` (via `cn()`) | 3.6.0 | className merging | Standard `cn(xxxVariants(...), color && \`color-${color}\`, className)` per D-20. |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Hand-rolled calendar (`Date`+`Intl`) | `date-fns`, `react-day-picker`, `@internationalized/date` | Explicitly forbidden by D-02 ("calendario 100% propio, sin librería externa") and the project's Out of Scope table (vendor lock-in minimization, audit-by-inspection value). Not evaluated further. |
| `imask` `mask: Date` | Native `<input type="date">` | Native date input can't be styled to match the Fieldset box (browser-native picker UI, no locale-formatted typing UX per D-12's explicit ask), and doesn't support range. Rejected implicitly by D-12's "estilo `<input type=date>`" wording, which describes the *behavior contract*, not the literal element. |

**Installation:** No new packages required — everything is already in `package.json`.

**Version verification:** All versions above read directly from the installed `node_modules/*/package.json` and the project's own `package.json` (2026-07-19). Per `CLAUDE.md`/`AGENTS.md`, versions are frozen for v1 — this research does NOT recommend bumping any of them.

## Architecture Patterns

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│  Consumer (page / showcase section)                                  │
│    <Form store={form.store} action={...}>                            │
│      <Select name="role" options={...} />                            │
│      <DatePicker name="birthday" />                                  │
│      <DateRangePicker name="stay" />                                 │
│    </Form>                                                            │
└───────────────────────────┬────────────────────────────────────────┘
                             │ name (resolved via FormObjectContext)
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│  Rich Field (src/components/forms/{select,combobox,date-picker,...}) │
│                                                                        │
│   useFormControl(schema ?? z.any(), { name, control })               │
│         │ FormControl<T>: value, setValue, markAsTouched,            │
│         │                 isDisabled, isTouched, isDirty, error       │
│         ▼                                                             │
│   <Fieldset name control={controller.store} active={open}>           │
│         │ box + label + error slot (existing, D-05..D-09 refactored) │
│         ▼                                                             │
│   Base UI Root (controlled: value={controller.value}                 │
│                  onValueChange={controller.setValue}                 │
│                  open={open} onOpenChange={setOpen})                 │
│         │                                                             │
│         ├─▶ Trigger (button, inside Fieldset box, aria-labelledby)   │
│         └─▶ Portal → Positioner → Popup (surface variant,            │
│                       data-starting/ending-style transitions)        │
│                  │                                                    │
│                  ▼ (DatePicker/DateRangePicker only)                 │
│            calendar/ (pure Date+Intl day-grid, own keyboard nav)     │
└─────────────────────────────────────────────────────────────────────┘
                             │ controller.setValue(...) on select/type
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│  src/modules/forms engine (UNCHANGED — createControl / createObject) │
│    FormControl.value → aggregated by parent FormObject → submit gate │
│    (zodSchema.safeParseAsync) → safe()-wrapped action → serialize()  │
│    (Date → ISO)                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

### Recommended Project Structure

```
src/components/forms/
├── fieldset.tsx                    # existing — refactored (D-05..D-09)
├── variants.ts                     # existing — gains data-active rules
├── types.ts                        # existing
├── helper.ts                       # existing — gains hasFieldValue
├── field-error.tsx                 # existing, untouched
├── textfield.tsx                   # existing — gains type="textarea"
├── index.ts                        # barrel — grows with every new export
├── select/
│   ├── select.tsx                  # Select.Root/Trigger/Portal/Positioner/Popup/Item wrap
│   ├── variants.ts                 # surface (solid/outline/glass) + item + trigger
│   ├── types.ts                    # SelectOption, SelectColor/Variant/Size aliases
│   └── index.ts
├── combobox/
│   ├── combobox.tsx                # Combobox.Root/Input/Chips/Popup/Item wrap (single+multi)
│   ├── variants.ts
│   ├── types.ts
│   └── index.ts
├── date-picker/
│   ├── date-picker.tsx             # typeable input (imask) + Popover trigger + Calendar
│   ├── variants.ts
│   ├── types.ts
│   ├── helpers.ts                  # deriveDateMaskPattern(locale), formatForInput, parseFromInput
│   └── index.ts
├── date-range-picker/
│   ├── date-range-picker.tsx       # reuses calendar/, two typeable inputs or one range input
│   ├── variants.ts
│   ├── types.ts
│   └── index.ts
├── calendar/                       # shared sub-module (Claude's Discretion — internal structure)
│   ├── calendar.tsx                # <Calendar> — month/year header + day grid, keyboard nav
│   ├── calendar-grid.tsx           # pure day-cell rendering, given a resolved month matrix
│   ├── functions.ts                # buildMonthMatrix(year, month, weekStartsOn), isSameDay, etc.
│   ├── helpers.ts                  # resolveWeekStart(locale) via Intl.Locale.weekInfo + fallback
│   ├── types.ts
│   └── index.ts                    # internal-only barrel (NOT re-exported from @/components/forms
│                                    # unless a standalone <Calendar> is explicitly wanted — Claude's
│                                    # discretion; default to internal-only, consumed by date-picker/
│                                    # and date-range-picker/)
├── switch/
│   ├── switch.tsx                  # Base UI Switch.Root/Thumb wrap, Fieldset variant reuse
│   ├── variants.ts
│   └── index.ts
├── checkbox/
│   ├── checkbox.tsx                # Base UI Checkbox.Root/Indicator wrap (styled, distinct from NativeCheckbox)
│   ├── variants.ts
│   └── index.ts
└── radio/
    ├── radio.tsx                   # Base UI RadioGroup.Root + Radio.Root/Indicator wrap
    ├── variants.ts
    └── index.ts
```

This is a **superset** of D-16's folder-per-primitive convention already used by `src/components/dropdown/`, `src/components/popover/`, etc. — nothing new to invent, just apply it consistently to 7 new folders under `src/components/forms/`.

### Pattern 1: Controlled Base UI Root bound to `FormControl`

**What:** Every rich field's Base UI `Root` component receives `value`/`onValueChange` (or `checked`/`onCheckedChange`) wired directly to the `FormControl` returned by `useFormControl`, plus a locally-owned `open` state (`useState`) passed to `open`/`onOpenChange` and mirrored into `Fieldset`'s `active` prop.

**When to use:** Every Select/Combobox/DatePicker/DateRangePicker/Switch/Checkbox/Radio wrapper.

**Example:**
```tsx
// Source: node_modules/@base-ui/react/select/root/SelectRoot.d.ts (verified controlled API)
"use client";
import { useState } from "react";
import { Select as BaseSelect } from "@base-ui/react/select";
import z, { ZodType } from "zod";
import { useFormControl } from "@/modules/forms";
import { Fieldset, FieldsetProps } from "../fieldset";

export function Select({ name, control, schema, options, ...fieldsetProps }: SelectProps) {
	const controller = useFormControl(schema ?? z.any(), { name, control });
	const [open, setOpen] = useState(false);

	return (
		<Fieldset name={controller.name.toString()} control={controller.store} active={open} {...fieldsetProps}>
			<BaseSelect.Root
				value={controller.value}
				onValueChange={(value) => controller.setValue(value)}
				open={open}
				onOpenChange={(nextOpen, details) => {
					setOpen(nextOpen);
					// close-without-select still counts as "touched", mirrors native <select> blur behavior
					if (!nextOpen && !controller.isTouched) controller.markAsTouched();
				}}
			>
				<BaseSelect.Trigger aria-labelledby={controller.labelId /* from Fieldset context, D-09 */}>
					<BaseSelect.Value placeholder={fieldsetProps.placeholder} />
					<BaseSelect.Icon />
				</BaseSelect.Trigger>
				<BaseSelect.Portal>
					<BaseSelect.Positioner>
						<BaseSelect.Popup>
							{options.map((opt) => (
								<BaseSelect.Item key={opt.value} value={opt.value}>
									<BaseSelect.ItemText>{opt.label}</BaseSelect.ItemText>
								</BaseSelect.Item>
							))}
						</BaseSelect.Popup>
					</BaseSelect.Positioner>
				</BaseSelect.Portal>
			</BaseSelect.Root>
		</Fieldset>
	);
}
```

### Pattern 2: Surface/popup wrapping recipe (copy from `dropdown/`/`popover/`)

**What:** Portal → Positioner → Popup nesting, with the surface `cva` (`solid`/`outline`/`glass` — the Fieldset's `variant` axis minus `soft`/`underline`, matching D-09's precedent in `dropdownSurfaceVariants`), `data-starting-style`/`data-ending-style` enter/exit transitions, and `motion-reduce:` degrade.

**When to use:** Select popup, Combobox popup, DatePicker/DateRangePicker calendar popup (via `Popover`).

**Example:** (verbatim recipe, copied and adapted from `src/components/dropdown/dropdown-content.tsx`)
```tsx
// Source: src/components/dropdown/dropdown-content.tsx (existing pattern, HIGH confidence — already shipped)
<BaseSelect.Portal>
	<BaseSelect.Positioner className="z-50" sideOffset={6}>
		<BaseSelect.Popup
			className={cn(
				"relative z-10 min-w-[var(--anchor-width)] overflow-hidden rounded-md p-xs shadow-lg origin-(--transform-origin)",
				dropdownSurfaceVariants({ variant }), // reuse or duplicate per D-16 "duplicación deliberada"
				"transition-[opacity,transform] duration-(--duration-base) ease-emphasized",
				"data-starting-style:opacity-0 data-starting-style:scale-95",
				"data-ending-style:opacity-0 data-ending-style:scale-95",
				"motion-reduce:transition-none motion-reduce:data-starting-style:scale-100 motion-reduce:data-ending-style:scale-100",
			)}
		>
			{/* items */}
		</BaseSelect.Popup>
	</BaseSelect.Positioner>
</BaseSelect.Portal>
```
Per D-16 ("NO existe `src/components/_lib/`"), each new folder's `variants.ts` **duplicates** this surface `cva` rather than importing it from `dropdown/`. This is deliberate per the repo's established anti-coupling convention — do not "fix" the duplication.

### Pattern 3: Calendar day-grid generation (pure, no timezone drift)

**What:** Build a 6×7 matrix of `Date` objects for a given `(year, month, weekStartsOn)` using **only local-time `Date` constructors** (`new Date(year, month, day)`), never `Date.UTC` or ISO-string parsing — this avoids the classic off-by-one bug where `new Date("2026-07-19")` parses as UTC midnight and shifts a day backward in negative-UTC-offset timezones.

**Resolution of D-11's Claude's Discretion item (local midnight vs UTC):** emit **local midnight** `Date` objects (`new Date(year, month, day, 0, 0, 0, 0)`). Rationale: `serialize()` (already shipped, `src/services/serialize.ts`) converts any `Date` to ISO on the submit boundary — a local-midnight `Date` serializes to an ISO string that, when re-parsed with `new Date(isoString)` and re-displayed with `Intl.DateTimeFormat(locale)` in the **same browser timezone**, round-trips to the same calendar day. The alternative (UTC midnight) would display one day earlier for any user west of UTC when the value round-trips through a server that reads the date back in a different timezone context (or when the client's local formatting is naively re-applied). Local midnight is also what native `<input type="date">`'s `valueAsDate` and most date-picker libraries (react-day-picker, MUI) default to. **[ASSUMED — no server-side date-only (no-time) consumer exists yet in this codebase to validate the round-trip against; flag for confirmation once AUTH/PAGE phases add a date-of-birth-style field.]**

**Example:**
```ts
// Source: synthesized from Intl.DateTimeFormat + native Date semantics — [VERIFIED: node -e sanity checks against Node 22 / V8, this repo's runtime]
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

### Pattern 4: Week-start derivation from locale (`Intl.Locale.weekInfo`)

**What:** `new Intl.Locale(locale).weekInfo.firstDay` returns `1`–`7` (`1` = Monday, `7` = Sunday, ISO 8601 numbering) [VERIFIED: `node -e` against this repo's Node 22 runtime — `en` → `7` (Sunday), `es` → `1` (Monday)]. TypeScript's bundled `lib.esnext.intl.d.ts` (project's installed `typescript@5.9.3`) does **not** declare this property — requires an ambient augmentation.

**When to use:** `calendar/helpers.ts`, to convert `firstDay` (ISO 1–7) into the `0`–`6` (`Date.getDay()`-compatible) `weekStartsOn` used by Pattern 3.

**Example:**
```ts
// src/types/global.d.ts — ambient augmentation (this file's stated purpose per AGENTS.md)
declare global {
	namespace Intl {
		interface Locale {
			/** Not yet in TS's bundled Intl lib types (TS 5.9.3) — Baseline-available in evergreen
			 *  browsers + Node 20+ (V8). https://github.com/tc39/proposal-intl-locale-info */
			readonly weekInfo: { firstDay: number; weekend: number[]; minimalDays: number };
		}
	}
}
export {};
```
```ts
// calendar/helpers.ts
import type { SupportedLocale } from "@/modules/intl";

/** ISO firstDay (1=Mon..7=Sun) → Date.getDay()-compatible (0=Sun..6=Sat). Falls back to Monday (1)
 *  if weekInfo throws (older engines without the getter) — Baseline support assumed but not guaranteed. */
export function resolveWeekStart(locale: SupportedLocale): 0 | 1 {
	try {
		const firstDay = new Intl.Locale(locale).weekInfo.firstDay;
		return firstDay === 7 ? 0 : 1; // only 0(Sun)/1(Mon) needed — no locale in SUPPORTED_LOCALES uses Sat-first
	} catch {
		return 1; // Monday fallback
	}
}
```

### Pattern 5: Locale-driven date mask (imask `mask: Date`)

**What:** Derive an imask `pattern` (e.g. `` `m{/}`d{/}`Y `` for `en-US`, `` `d{/}`m{/}`Y `` for `es`) by inspecting `Intl.DateTimeFormat(locale).formatToParts(new Date())` for field order, and the literal separator between them.

**Example:**
```ts
// Source: pattern syntax verified via Context7 /unmanner/imaskjs "Date Masking with Custom Format"
export function deriveDateMaskPattern(locale: SupportedLocale) {
	const parts = new Intl.DateTimeFormat(locale).formatToParts(new Date(2000, 0, 2)); // Jan 2, 2000 — unambiguous d/m
	const order = parts.filter((p) => ["day", "month", "year"].includes(p.type)).map((p) => p.type);
	const sep = parts.find((p) => p.type === "literal")?.value ?? "/";
	const tokenFor = { day: "d", month: "m", year: "Y" } as const;
	const pattern = order.map((t) => "`" + tokenFor[t as "day" | "month" | "year"]).join("{" + sep + "}");

	return {
		mask: Date,
		pattern,
		blocks: {
			d: { mask: IMaskRange, from: 1, to: 31, maxLength: 2 },
			m: { mask: IMaskRange, from: 1, to: 12, maxLength: 2 },
			Y: { mask: IMaskRange, from: 1900, to: 2999 },
		},
		format: (date: Date) => new Intl.DateTimeFormat(locale).format(date),
		parse: (str: string) => {
			// imask calls parse with its own formatted string; safest robust parse is to re-run
			// the same order/sep detection rather than trust a fixed field order.
			const segments = str.split(sep);
			const get = (type: "day" | "month" | "year") => Number(segments[order.indexOf(type)]);
			return new Date(get("year"), get("month") - 1, get("day"));
		},
	};
}
```
**CRITICAL gotcha (verified against `src/modules/forms/components/input.tsx`):** `NativeInput`'s existing `mask` prop syncs the mask's **string** value (`maskRef.current.value = String(controller.value)`), because that component's `controller.value` is always a `string`. A `DatePicker`'s `controller.value` is a `Date`. **Do NOT reuse `NativeInput`'s built-in `mask` prop for `DatePicker`.** `DatePicker` must own its own `IMask` instance directly (same pattern as `NativeInput`'s `useLayoutEffect`, but reading/writing `maskRef.current.typedValue` — the `Date`-typed accessor imask exposes when `mask: Date` — instead of `.value`, the formatted string accessor).

### Anti-Patterns to Avoid
- **Importing Base UI directly in a page/showcase section:** always through `@/components/forms/*` (mirrors the email/upload adapter anti-pattern and D-24's icon rule).
- **`useMemo`/`useCallback` in any new component:** React Compiler handles it (already enforced project-wide).
- **`forwardRef`:** `ref` as a prop (React 19), consistent with every existing primitive.
- **Reusing `NativeInput`'s `mask` prop for `DatePicker`:** see Pattern 5 gotcha above — different value type (`Date` vs `string`) breaks the existing sync logic silently (garbage string like `"Mon Jan 15 2024..."` fed into the mask).
- **Declaring `z.array(...)`/`z.object(...)` directly on a multi-select/range field inside a parent `useFormObject` shape without the `.and()` escape hatch:** see Pitfall 1 — silently materializes the wrong store kind.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Popup positioning (anchor, flip, collision) | Custom `getBoundingClientRect` + scroll-listener logic | Base UI `Positioner` (already used by `dropdown/`, `popover/`, `tooltip/`) | Base UI wraps Floating UI internally (`node_modules/@base-ui/react/floating-ui-react/`) — battle-tested, handles viewport collision, RTL, scroll containers. |
| Combobox filtering/highlight/keyboard nav | Custom `onKeyDown` arrow-key state machine | `@base-ui/react/combobox` (`Combobox.Root` + `Combobox.Item` + built-in `autoHighlight`) | Base UI's combobox already implements ARIA 1.2 combobox pattern (roving tabindex, `aria-activedescendant`), verified in `node_modules`. |
| Multi-select chip rendering/removal | Custom chip list component | `Combobox.Chips`/`Combobox.Chip`/`Combobox.ChipRemove` (verified present in `node_modules/@base-ui/react/combobox/{chips,chip,chip-remove}/`) | Native to the installed version — D-10's "chips nativos" claim is verified true, not assumed. |
| Date parsing/formatting/relative time | `date-fns`, `dayjs`, `luxon` | `Intl.DateTimeFormat`, `Intl.RelativeTimeFormat` (already the pattern in `src/modules/intl/helpers/format-date.ts`) | D-02 explicitly forbids an external date library; the existing `formatDate`/`formatDateTime` helpers already prove the `Intl`-only pattern works for this codebase. |
| Focus trap / ESC-to-close / click-outside for popups | Custom event listeners | Base UI `Root` (built-in, same as every other overlay primitive in this repo) | Already proven correct for Dialog/Sheet/Popover/Dropdown — zero reason to diverge for Select/Combobox/Date popups. |
| Checkbox indeterminate visual state | Custom CSS pseudo-state hacks | `Checkbox.Root`'s native `indeterminate` prop, bridged from `controller.isIndeterminate` (already a first-class field on `FormControl`, `src/modules/forms/types/control.ts`) | The engine already tracks `isIndeterminate` reactively (`indeterminate()`/`undeterminate()` actions in `functions/control.ts`) — no new state needed, just wire it through. |

**Key insight:** Nothing in this phase requires solving a genuinely new interaction problem — Base UI 1.5.0 already ships every behavior needed (verified against its actual `.d.ts` files, not training-data assumptions about an older Base UI/Radix API shape). The only genuinely custom code is the calendar day-grid (forbidden-by-design to outsource) and the locale mask-pattern derivation (thin `Intl.DateTimeFormat.formatToParts` wrapper).

## Fieldset Refactor Mechanics (D-05..D-09)

Read directly from `src/components/forms/fieldset.tsx` (current, pre-refactor) and `variants.ts`:

- **D-05 (`useShallow`):** Current code is `const state = useStore(resolvedControl);` (line 114, no selector — full-object subscription). Replace with:
  ```ts
  import { useShallow } from "zustand/shallow";
  const state = useStore(resolvedControl, useShallow((s) => ({ error: s.error, isTouched: s.isTouched, isDirty: s.isDirty, value: s.value, isDisabled: s.isDisabled })));
  ```
  **Constraint:** `EMPTY_CONTROL_STATE` (module-level constant, line 19) must keep being returned by-reference from `emptyControlStore.getState()`/`getInitialState()` unchanged — `useShallow` does its own shallow-equality check on the *selected* slice, so the empty-store path is actually safe either way (the selector will produce a new plain object each render, but `useShallow` memoizes it by shallow-comparing the 5 keys — `EMPTY_CONTROL_STATE`'s 3 keys are a subset already `undefined` for `value`/`isDisabled`, so the shape after selection is stable). Verify this in Wave 0 with a render-count assertion in the showcase (no automated test infra — see Validation Architecture).
- **D-06 (`hasFieldValue`):** Current: `const hasValue = state.value !== null && state.value !== undefined && state.value !== "";` (line 127). New helper (recommend `src/components/forms/helper.ts`, alongside `resolveShowError`/`resolveColor`):
  ```ts
  export function hasFieldValue(value: unknown): boolean {
  	if (value === null || value === undefined || value === "") return false;
  	if (Array.isArray(value)) return value.length > 0;
  	if (value instanceof Date) return true; // any valid Date counts as "has value"
  	if (typeof value === "object") return Object.keys(value).length > 0; // e.g. { from, to } range
  	return true; // covers 0, false-as-valid-checkbox-value edge cases, non-empty strings/numbers
  }
  ```
  Note: `{ from: null, to: null }` (an *empty* DateRangePicker) must resolve to "no value" — `Object.keys({from:null,to:null}).length` is `2`, not `0`, so the naive `typeof value === "object"` branch above is **insufficient** for the range case. Recommend a dedicated check: treat a plain object as "has value" only if at least one of its own enumerable values passes `hasFieldValue` recursively, OR special-case the `{from,to}` shape explicitly. **Flag for the planner to decide the exact generic-vs-special-cased tradeoff** — this is a real edge case CONTEXT's D-06 wording ("objeto no vacío = CON valor") doesn't fully resolve for the range shape it itself introduces in D-11.
- **D-07 (`data-disabled`):** Current dead code: `disabled:pointer-events-none disabled:opacity-60` on the outer `<div>` (line 140) — a `<div>` never receives `:disabled` (only form-associated elements do). Fix: add `data-disabled={state.isDisabled || undefined}` to the `<div>` (or better, to the `<fieldset>` since that's the semantically disable-able element) and replace the dead Tailwind pseudo-class with `data-disabled:pointer-events-none data-disabled:opacity-60`.
- **D-08 (`active` prop):** New `active?: boolean` prop on `FieldsetProps`, threaded to a `data-active` attribute on the `<fieldset>` element (alongside existing `data-has-error`/`data-floating`). New `fieldsetVariants` compound/base rule: `data-[active=true]:ring-2 data-[active=true]:ring-(--ui-bg) data-[active=true]:ring-offset-2 data-[active=true]:ring-offset-background` mirroring the existing `focus-within:` block per-variant. Rich fields pass `active={open}` (the Base UI Root's controlled open state) so the ring persists visually while the trigger itself isn't focused (portaled popup content has DOM focus instead).
- **D-09 (`aria-labelledby`):** `Fieldset` currently renders `<span className="px-2xs text-label text-foreground/70">{label}</span>` (outside) or the floating `<span>` (inside) with no `id`. Add `const labelId = useId();` and set `id={labelId}` on whichever label `<span>` is active; expose `labelId` to children — CONTEXT says "context liviano o render-prop". Given `Fieldset`'s `children` prop is currently a plain `React.ReactNode` (not a render-prop) and changing that signature would ripple into `TextField` and every future rich field, **recommend a lightweight React Context** (`FieldsetLabelContext`, default `undefined`) scoped inside `Fieldset`, consumed by rich fields via a new `useFieldsetLabelId()` hook — this avoids a breaking `children` signature change and matches the existing `useControlContext` precedent (context-based, not render-prop-based, elsewhere in this same module).

## Native* Rename Ripple (D-04) — Verified Consumer List

Grep-verified (not from CONTEXT's canonical_refs list alone — cross-checked against actual imports):

**Files to rename** (module-internal):
1. `src/modules/forms/components/input.tsx` → `native-input.tsx`, export `Input`→`NativeInput`, `InputProps`→`NativeInputProps`, `InputRef`→`NativeInputRef`
2. `src/modules/forms/components/textarea.tsx` → `native-textarea.tsx`, `Textarea`→`NativeTextarea`
3. `src/modules/forms/components/select.tsx` → `native-select.tsx`, `Select`→`NativeSelect`
4. `src/modules/forms/components/checkbox.tsx` → `native-checkbox.tsx`, `Checkbox`→`NativeCheckbox`
5. `src/modules/forms/components/radio.tsx` → `native-radio.tsx`, `Radio`→`NativeRadio`
6. `src/modules/forms/components/index.ts` — barrel, update all 5 export lines

**Consumers requiring import/usage updates** (grep-verified against `import.*{.*\b(Input|Select|Checkbox|Radio|Textarea)\b.*}.*from "@/modules/forms"`):
7. `src/components/forms/textfield.tsx` — imports `Input`, `InputProps` → becomes `NativeInput`, `NativeInputProps`
8. `src/app/(dev)/showcase/form/components/forms-section.tsx` — imports `Checkbox, Form, Input, Radio, Select, Textarea, useFormObject`
9. `src/app/(dev)/showcase/form/components/profile-section.tsx` — imports `Form, Input, useFormObject`
10. `src/app/(dev)/showcase/components/fieldset-section.tsx` — imports `Input, useFormControl`
11. `src/app/(dev)/showcase/form/components/experience-section.tsx` — imports `Input, useFormArray, ...`

**NOT affected** (verified — these only import hooks, not primitives): `control-section.tsx` (only `useFormControl`), `array-methods-section.tsx` (only `useFormArray`), `src/components/forms/fieldset.tsx`/`field-error.tsx`/`helper.ts`/`types.ts` (only import `ControlStore`/`FormControl`/`useControlContext` types, not the primitive components).

**AGENTS.md prose requiring updates** (exact line matches, `grep -n` verified against the current file):
- Line 411: "`src/components/` NO tiene ni debe tener su propio `Input`/`Textarea`/`Select`/`Checkbox`/`Radio`" — must clarify this now refers to `Native*`, since `src/components/forms/` **will** have styled `Select`/`Checkbox`/`Radio` (D-03) after this phase.
- Line 419: "`Input`/`Textarea`/etc." in the `<FieldError>` D-15 sentence → `NativeInput`/`NativeTextarea`.
- Line 423: barrel surface list "`Form`/`Input`/`Textarea`/`Select`/`Checkbox`/`Radio`/`FieldError`" → rename to `Native*` variants.
- Line 463: "El masking en vivo (imask, dentro de `Input`)" → `NativeInput`.
- Line 490: "**Field primitives (D-26/D-27/D-31):** `Input`/`Textarea`/`Select`/`Checkbox`/`Radio` YA NO aceptan..." → rename to `Native*`.

This AGENTS.md update is itself part of D-04's stated ripple ("Ripple a actualizar: ... referencias en AGENTS.md") — the planner should include it as an explicit task, not an incidental side-effect.

## Common Pitfalls

### Pitfall 1: Multi-select/range fields silently break the `FormControl` contract when nested inside `useFormObject`

**What goes wrong:** A field declared as `z.array(z.string())` (Select-multi, Combobox-multi) or `z.object({ from: z.date().nullable(), to: z.date().nullable() })` (`DateRangePicker`) inside a parent shape consumed by `useFormObject` gets materialized by the engine's `materializeField` (`src/modules/forms/functions/materialize.ts`, D-36) as a nested **`FormArray`** or **`FormObject`**, not a scalar `FormControl`. `useFormControl`'s context-resolution path (`useControlContext(name)` → `getControlByPath`) returns whatever store is actually registered — no runtime discrimination. A rich field written against the `FormControl` contract (`controller.setValue(value)` with single-arg full-replace semantics, `controller.markAsTouched()`, `controller.isDisabled`, `controller.isTouched`) will find those methods/fields **missing or semantically different** on a `FormArray`/`FormObject` (`FormArray.setValue` takes `Partial<T>[]`, not `T`; no `markAsTouched`/`isTouched`/`isDisabled` at all — only `markAllAsTouched`/`isAllTouched`).

**Why it happens:** D-36's blanket structural rule (any `z.object`/`z.array` at the top level of a shape entry nests) predates Phase 13 and was designed for genuinely nested sub-forms (address objects, tag arrays of independently-editable items) — not for "one opaque value that happens to be array/object-shaped," which is what a multi-select or date-range value actually is.

**How to avoid:** Use the exact escape hatch already established by this codebase for the sync/async split (D-28): wrap the field's schema in a **self-intersection** via `.and()`, which changes Zod 4's `_zod.def.type` to `"intersection"` — `getSchemaKind` falls through to its `"scalar"` default for any type other than literal `"object"`/`"array"` [VERIFIED: `node -e` against installed `zod@4.4.3` — `z.array(z.string()).and(z.array(z.string()))._zod.def.type === "intersection"`; `.refine()` does NOT work for this purpose — it leaves `def.type` as `"array"`/`"object"` unchanged, also verified]. Concretely, a Select-multi field inside a parent object shape should be declared as:
```ts
const RoleTags = z.array(z.string()).and(z.array(z.string())); // self-intersection forces scalar classification
```
and a `DateRangePicker` field as:
```ts
const Stay = z.object({ from: z.date().nullable(), to: z.date().nullable() }).and(z.object({ from: z.date().nullable(), to: z.date().nullable() }));
```
This needs to be verified against `getFieldConfig`'s default/debounce derivation logic (`functions/zod-adapter.ts`) in Wave 0 of whichever plan builds Select-multi/Combobox-multi/DateRangePicker — the intersection-flattening code path (`flattenIntersection`) is proven correct for scalar leaves (the D-28 sync/async split), but has not been exercised with array/object leaves in this codebase yet.

**Warning signs:** `controller.markAsTouched is not a function` at runtime; `controller.isDisabled` always `undefined`; a Select-multi's selected values not appearing in the parent form's aggregated submit value; TypeScript accepting the code (because `useFormControl`'s return type is force-cast) but the component crashing on first interaction.

### Pitfall 2: Reusing `NativeInput`'s generic `mask` prop for `DatePicker`

**What goes wrong:** `NativeInput`'s mask-sync `useChangeValue` effect does `maskRef.current.value = String(state.value)` — for a `Date`-valued controller this produces `"Mon Jan 15 2024 00:00:00 GMT-0300 (...)"` fed into the masked input, corrupting the display.

**Why it happens:** `NativeInput` was built for `string`-valued fields; its mask sync assumes `String(value)` round-trips through the mask's formatted-string representation.

**How to avoid:** `DatePicker` must own its own `IMask` instance (same `useLayoutEffect` shape as `NativeInput`, see `input.tsx`), but read/write imask's `typedValue` accessor (the `Date`-typed getter/setter that `mask: Date` configurations expose), not `.value` (the formatted string). See Pattern 5.

**Warning signs:** Date input showing `"Mon Jan..."` garbage text instead of a locale-formatted date.

### Pitfall 3: `weekInfo` typed as missing by TypeScript despite working at runtime

**What goes wrong:** `new Intl.Locale(locale).weekInfo` compiles-fails (`Property 'weekInfo' does not exist on type 'Locale'`) even though the property works correctly at runtime in this repo's Node 22 / evergreen-browser target.

**Why it happens:** TypeScript's bundled `lib.esnext.intl.d.ts` (project's `typescript@5.9.3`) has not caught up to the Intl Locale Info proposal.

**How to avoid:** Ambient augmentation in `src/types/global.d.ts` (see Pattern 4) — this file's stated purpose per `AGENTS.md`/`src/modules/AGENTS.md` is exactly this kind of `declare global` addition.

**Warning signs:** `tsc` failing on `calendar/helpers.ts` with a "property does not exist" error.

### Pitfall 4: `Combobox`'s `inputValue` (typed text) is a separate concern from `value` (selected item)

**What goes wrong:** Naively binding `controller.value` to both the Combobox's `value` (selection) prop AND treating filter-input text as the same thing causes the input to reset/fight the user while typing, especially in single-select mode where Base UI's Combobox distinguishes "what's typed" from "what's committed."

**Why it happens:** `ComboboxRoot` exposes `value`/`onValueChange` (committed selection) and a separate uncontrolled-by-default input value (controllable via `onInputValueChange` if needed) — verified in `node_modules/@base-ui/react/combobox/root/ComboboxRoot.d.ts`. These are two different pieces of state.

**How to avoid:** Bind only `value`/`onValueChange` to `controller.value`/`controller.setValue`; leave the input's own filter-text state uncontrolled unless a specific product requirement needs it controlled (e.g. server-driven async filtering, which is out of this phase's explicit scope per CONTEXT — CONTEXT mentions "filtro/async" only in the plan-order list, not as a locked requirement; treat async remote filtering as a stretch goal, not a hard requirement, if it introduces scope beyond D-01/D-02).

**Warning signs:** Cursor jumping, typed characters disappearing, filter list not updating while typing.

## Code Examples

### Fieldset `active` + `aria-labelledby` wiring (Select example, full loop)
```tsx
// Source: synthesized from node_modules/@base-ui/react/select/*.d.ts + existing fieldset.tsx contract
"use client";
import { useId, useState } from "react";
import { Select as BaseSelect } from "@base-ui/react/select";
// ... imports elided, see Pattern 1

export function Select({ name, control, schema, options, placeholder, ...fieldsetProps }: SelectProps) {
	const controller = useFormControl(schema ?? z.any(), { name, control });
	const [open, setOpen] = useState(false);
	const labelId = useId();

	return (
		<Fieldset name={controller.name.toString()} control={controller.store} active={open} labelId={labelId} {...fieldsetProps}>
			<BaseSelect.Root value={controller.value} onValueChange={(v) => controller.setValue(v)} open={open} onOpenChange={setOpen}>
				<BaseSelect.Trigger aria-labelledby={labelId} className={cn(selectTriggerVariants({ variant, size }))}>
					<BaseSelect.Value placeholder={placeholder} />
					<BaseSelect.Icon>
						<ChevronDown className="size-4" aria-hidden />
					</BaseSelect.Icon>
				</BaseSelect.Trigger>
				{/* Portal/Positioner/Popup per Pattern 2 */}
			</BaseSelect.Root>
		</Fieldset>
	);
}
```

### Checkbox `indeterminate` bridge (verified engine field)
```tsx
// Source: src/modules/forms/types/control.ts (isIndeterminate is a real FormControl field)
<BaseCheckbox.Root
	checked={controller.value ?? false}
	indeterminate={controller.isIndeterminate}
	onCheckedChange={(checked) => controller.setValue(checked)}
	disabled={controller.isDisabled}
	readOnly={controller.isReadonly}
>
	<BaseCheckbox.Indicator>
		<Check className="size-3.5" aria-hidden />
	</BaseCheckbox.Indicator>
</BaseCheckbox.Root>
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|---------------|--------|
| `src/components/` has no field primitives at all (per old AGENTS.md line 411 wording) | `src/components/forms/` gains styled `Select`/`Combobox`/`DatePicker`/`DateRangePicker`/`Switch`/`Checkbox`/`Radio` (D-03) alongside the existing `Fieldset`/`TextField` | This phase (13) | AGENTS.md line 411 needs an explicit correction/clarification — see rename ripple section — otherwise it actively contradicts the shipped code. |
| Module's native primitives named `Input`/`Select`/`Checkbox`/`Radio`/`Textarea` | Renamed to `Native*` (D-04) | This phase (13) | Frees the clean names for the styled layer; 11 files touched (verified list above). |

**Deprecated/outdated:** None — this is additive, not a migration away from a prior approach.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Calendar should emit local-midnight `Date` objects (not UTC midnight) for round-trip correctness through `serialize()`. | Pattern 3 | If wrong, dates could display one day off after a submit→re-render round-trip in certain timezone/server combinations. Low blast radius (v1 has no date-of-birth-style consumer yet to validate against), but should be confirmed once a concrete date field lands in a real page (post-Phase-13). |
| A2 | `Intl.Locale.prototype.weekInfo` is Baseline-available in the evergreen browser targets this template assumes (no explicit browserslist/support matrix exists in the repo). | Pattern 4, Pitfall 3 | If a target browser lacks it, `resolveWeekStart`'s `try/catch` fallback (Monday) silently activates — low risk, degrades gracefully, but worth a comment flagging it's an assumption. |
| A3 | The `.and()` self-intersection escape hatch (Pitfall 1) works cleanly through `getFieldConfig`'s default-value and debounce derivation for array/object leaves, not just the scalar leaves it was originally built for (D-28). | Pitfall 1 | If `flattenIntersection`/`getFieldConfig` has an array/object-specific edge case, Select-multi/DateRangePicker's `.default()` handling could silently misbehave. This is flagged explicitly as a Wave-0-verification item, not stated as fact. |
| A4 | Async remote filtering for `Combobox` is out of this phase's locked scope (CONTEXT mentions "filtro/async" only in the proposed plan-order list, not in the `<decisions>` block). | Pitfall 4 | If the user actually wants server-backed async filtering in this phase, the plan needs an explicit debounce+abort pattern (mirroring the engine's own async-validator debounce, D-29) — currently treated as a stretch goal. |

## Open Questions

1. **How should multi-value (array) and range (object) field schemas be declared to avoid the D-36 nested-materialization conflict (Pitfall 1)?**
   - What we know: The conflict is real and verified (`getSchemaKind` classification tested directly against installed `zod@4.4.3`). The `.and()` self-intersection escape hatch is a natural fit, already precedented by D-28.
   - What's unclear: Whether `getFieldConfig`'s default-value extraction (`_zod.def.defaultValue`, used for `.default()` unwrapping) and the intersection-flattening code correctly handle an array/object leaf inside the intersection — this has only been exercised with scalar leaves (email format + async refine) in the shipped code.
   - Recommendation: The Select-multi/Combobox-multi/DateRangePicker plan(s) should include a Wave-0 spike: write a minimal `useFormObject` shape with a `.and()`-wrapped array field, confirm `materializeField` classifies it as `"scalar"` (not `"array"`), confirm `.default([])` resolves correctly, and confirm the resulting `FormControl.value` behaves as a plain `string[]`/range-object before writing the widget code against it. If it does NOT work cleanly, the fallback is to accept D-36's nesting for these fields and give Select-multi/DateRangePicker their own bespoke binding code (not `useFormControl`) that manually aggregates a `FormArray`'s `.value` / a `FormObject`'s two child controls into the shape the widget needs — a larger scope change than D-01 implies, and should be raised back to the user if the Wave-0 spike fails.

2. **Exact `renderValue`/`summary` prop signature for multi-select display (Claude's Discretion, D-10).**
   - What we know: Default = chips (native to `Combobox.Chips`); must be overridable to a compact "N selected" summary.
   - What's unclear: Whether this prop is a single `renderValue?: (values: T[]) => React.ReactNode` (full override, consumer builds both chip-or-summary UI) or a narrower `summary?: boolean | ((count: number) => string)` (opt-in compact mode only, chips remain the structural default rendering path).
   - Recommendation: Prefer the narrower `summary` prop — it composes better with the chip-removal interaction (a full `renderValue` override would force the consumer to reimplement `ComboboxChipRemove` wiring themselves to keep removability). Reserve a full `renderValue` escape hatch only if a concrete future need emerges.

3. **Does `DatePicker`'s typeable input live inside `Fieldset`'s box alongside a calendar-trigger icon-button, or does the whole Fieldset box act as the Popover trigger?**
   - What we know: D-12 says "estilo `<input type=date>`" — implies a text input with an adjacent icon/button that opens the picker, not the whole box being clickable-to-open (which would conflict with the typing interaction).
   - What's unclear: Whether clicking anywhere in the Fieldset box (not just the icon) should also open the calendar (many date-picker UX patterns do this), and whether that conflicts with allowing text selection/cursor placement for typing.
   - Recommendation: Icon-button-only trigger (via `endContent`, already a `Fieldset` prop) is the safer default — avoids the click-vs-type conflict entirely, matches `<input type=date>`'s actual browser behavior (native calendar icon is the only click-to-open affordance; the text portion is for typing).

## Environment Availability

No new external dependencies are required — this phase only consumes what's already installed. All tools/dependencies are code-level (no CLI/service/runtime dependency beyond the existing Bun+Next toolchain).

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| `@base-ui/react` (`select`, `combobox`, `autocomplete`, `switch`, `checkbox`, `radio-group`, `popover`) | Select/Combobox/Switch/Checkbox/Radio/DatePicker popup | ✓ | 1.5.0 (installed, verified via `node_modules`) | — |
| `imask` | DatePicker/DateRangePicker typeable input | ✓ | 7.6.1 (installed) | — |
| `lucide-react` | Icons across all new widgets | ✓ | 1.17.0 (installed) | — |
| `Intl.Locale.prototype.weekInfo` (browser/runtime API, not an npm package) | Calendar week-start derivation | ✓ in this repo's Node 22 dev runtime (verified) | — | Hardcoded Monday-first fallback (`resolveWeekStart`'s `try/catch`) if a target runtime lacks it |
| TypeScript types for `Intl.Locale.weekInfo` | Type-checking `calendar/helpers.ts` | ✗ (not in `typescript@5.9.3`'s bundled libs) | — | Ambient augmentation in `src/types/global.d.ts` (Pattern 4) — required, not optional |

**Missing dependencies with no fallback:** None.

**Missing dependencies with fallback:** `Intl.Locale.weekInfo`'s TS types — mitigated by the ambient augmentation, which must be included as an explicit task in whichever plan builds `calendar/`.

## Validation Architecture

This template has **no automated test tooling** (`REQUIREMENTS.md` TEST-01..TEST-10 are all still `[ ]` Pending, scheduled for Phase 10, not yet built as of Phase 13). Per `AGENTS.md`, the project's own verification surface for UI work is the dev-only showcase route.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | None installed (no Vitest/RTL/Playwright config exists yet — confirmed via `package.json`, no `vitest`/`@testing-library/*`/`playwright` deps) |
| Config file | none — see Wave 0 note below |
| Quick run command | `bun dev` → manually visit `/showcase/form` (and `/showcase` for `fieldset-section.tsx`) |
| Full suite command | N/A — no automated suite exists for this phase's scope |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| UI-03 | `NativeInput`/`NativeTextarea`/`NativeSelect`/`NativeCheckbox`/`NativeRadio` render + bind to control (rename regression) | manual (showcase) | none — visual check at `/showcase/form` after `bun dev` | ❌ no test infra (Phase 10) |
| UI-03 | Styled `Select`/`Combobox`/`DatePicker`/`DateRangePicker`/`Switch`/`Checkbox`/`Radio` bind value + validation + i18n error render | manual (showcase) | none | ❌ no test infra (Phase 10) |
| UI-04 | `Fieldset` composition (box/label/error/info slots) continues to work post-refactor (D-05..D-09) | manual (showcase, `fieldset-section.tsx`) | none | ❌ no test infra (Phase 10) |
| UI-04 | `data-active` ring persists while a portaled Select/Combobox/DatePicker popup is open | manual (showcase, visual — open a Select, confirm ring stays while popup has DOM focus) | none | ❌ no test infra (Phase 10) |

### Sampling Rate
- **Per task commit:** `bun lint` + `tsc --noEmit` (both already scripted/available; no test command exists to run).
- **Per wave merge:** Manual visual pass of the relevant showcase section(s) in a real browser (`bun dev`), across both `en`/`es` locales (calendar month/day names, week-start) and both `light`/`dark` themes (surface variants).
- **Phase gate:** Full manual sweep of `/showcase/form` (all sections) + `/showcase` (`fieldset-section.tsx`) before `/gsd-verify-work`, since there is no automated suite to gate on.

### Wave 0 Gaps
- No test framework exists — this is a known, accepted project-wide gap (Phase 10 addresses it later), not something Phase 13 should introduce ad-hoc. Do not add a one-off Vitest config just for this phase; that decision belongs to Phase 10 per the roadmap.
- The Select-multi/Combobox-multi/DateRangePicker Wave-0 spike described in Open Question 1 is a **manual** verification step (temporary throwaway component in the showcase, or a scratch script run via `bun run`), not an automated test, given the absence of test infra.

*(No automated gaps to list beyond the above — this phase's verification surface is entirely the dev-only showcase by design, consistent with how Phases 4/6/7/07.1 were verified per `STATE.md`'s Quick Tasks Completed log, which repeatedly references "verificación visual con Playwright/Chromium" as an ad-hoc, not-committed verification technique rather than a checked-in test suite.)*

## Security Domain

`security_enforcement: true` in `.planning/config.json`, but this phase is UI-only (client-side rendering + existing engine bindings) with a narrow security surface.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | Out of scope — no auth logic touched. |
| V3 Session Management | no | Out of scope. |
| V4 Access Control | no | Out of scope. |
| V5 Input Validation | yes (indirect) | Already owned by the existing Zod schemas passed into `useFormControl`/`useFormObject` — Phase 13 does not change validation logic, only adds UI. The one new validation-adjacent surface is the `.and()` self-intersection escape hatch (Pitfall 1) — this changes *classification*, not validation rules, so it does not weaken V5. |
| V6 Cryptography | no | Not applicable — no crypto in this phase. |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| XSS via unescaped rich-field option labels/`renderValue` output | Tampering/Information Disclosure | React's default JSX escaping already covers this as long as no new component uses `dangerouslySetInnerHTML` — none of the patterns in this research require it (Select/Combobox item labels, calendar day numbers, chip text are all plain React children). Flag as a code-review checklist item, not a new control to build. |
| Client-side date-mask `parse`/`format` functions receiving malformed input | Tampering | imask's `Date` mask + `blocks` range constraints (`from`/`to` on day/month/year) already reject out-of-range input at the UI layer; the actual trust boundary is server-side Zod validation on submit (unchanged, already enforced by the existing engine) — client-side masking is UX only, never the security boundary (same principle already documented in `AGENTS.md`'s Adapters section for `fileSchema`: "Tamaño/mime/extensión client-side es UX ... NO seguridad"). |
| Combobox/autocomplete option lists sourced from user-controlled or remote data reflected into the DOM | Information Disclosure | Not applicable to this phase's locked scope (no remote/async option-fetching is a locked requirement per Open Question 4/A4) — if a future phase adds server-backed Combobox options, standard React escaping + existing `safe()`/`Exception` error boundary already covers the trust boundary. |

## Sources

### Primary (HIGH confidence)
- `node_modules/@base-ui/react/select/root/SelectRoot.d.ts` — controlled `value`/`onValueChange`/`open`/`onOpenChange`/`multiple` API, read directly.
- `node_modules/@base-ui/react/combobox/root/ComboboxRoot.d.ts`, `.../AriaCombobox.d.ts` — controlled API, `open`, `onInputValueChange` vs `onValueChange` distinction.
- `node_modules/@base-ui/react/combobox/{chips,chip,chip-remove}/*.d.ts` — verified native chips support for D-10.
- `node_modules/@base-ui/react/{switch,checkbox,radio-group}/*.d.ts` — `checked`/`onCheckedChange`/`indeterminate`, `value`/`onValueChange`.
- `node_modules/@base-ui/react/select/trigger/SelectTriggerDataAttributes.d.ts` — `data-popup-open` and other data-attributes exposed by the Trigger.
- `src/components/forms/{fieldset.tsx,variants.ts,textfield.tsx,types.ts,helper.ts,field-error.tsx}` — current implementation, read in full.
- `src/modules/forms/components/{input,select,checkbox,radio,textarea}.tsx`, `hooks/use-form-control.ts`, `types/control.ts`, `types/array.ts`, `types/object.ts` — engine contract, read in full.
- `src/modules/forms/functions/{materialize,zod-adapter}.ts` — D-36 nested-materialization logic underlying Pitfall 1.
- `src/components/dropdown/{variants.ts,dropdown-content.tsx,dropdown.tsx}`, `src/components/popover/{popover.tsx,popover-content.tsx,variants.ts}` — wrapping recipe source, read in full.
- Direct `node -e` sanity checks against this repo's installed `zod@4.4.3` (`getSchemaKind` classification of `.and()`/`.refine()`/`.pipe()`) and Node 22 runtime's `Intl.Locale.prototype.weekInfo` for `en`/`es` — executed in this research session, not assumed.
- `package.json`, `node_modules/@base-ui/react/package.json`, `node_modules/imask/package.json` — installed versions.

### Secondary (MEDIUM confidence)
- Context7 `/unmanner/imaskjs` — `mask: Date` + `pattern`/`blocks`/`format`/`parse` snippets, cross-checked against the pattern already live in `NativeInput`'s existing (string-only) `mask` prop usage.

### Tertiary (LOW confidence)
- Cross-browser Baseline support claim for `Intl.Locale.prototype.weekInfo` (A2) — based on general knowledge of the TC39 Intl Locale Info proposal's rollout timeline, not verified against a specific browser compatibility table in this session. Flagged in the Assumptions Log.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all versions read directly from installed `node_modules`/`package.json`; no external research needed since nothing new is being added.
- Architecture (wrapping recipe, Fieldset mechanics, rename ripple): HIGH — read directly from source files in this repo, cross-referenced with grep for completeness.
- Calendar/date design: MEDIUM — `Intl` APIs verified to work in this repo's runtime, but the overall calendar UX pattern (Pattern 3/4) is synthesized, not copied from an existing precedent in this codebase.
- Pitfall 1 (array/object nesting conflict): HIGH for the diagnosis (directly reproduced via `node -e` against installed `zod`), MEDIUM for the exact fix's completeness (the `.and()` escape hatch's interaction with `getFieldConfig`'s default/debounce derivation for non-scalar leaves is flagged as needing a Wave-0 spike, not fully traced through the code in this session).

**Research date:** 2026-07-19
**Valid until:** ~30 days (stable — no fast-moving external dependency; the one time-sensitive claim, `Intl.Locale.weekInfo` Baseline support, changes slowly).
