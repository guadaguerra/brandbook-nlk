# Phase 13: Form Fields Styling (UI-de-Forms) - Context

**Gathered:** 2026-07-18
**Status:** Ready for planning

<domain>
## Phase Boundary

Entregar la **capa estilada de campos de formulario** en `src/components/forms/`, con `Fieldset`
como caja visual "a la cabeza" de cada campo — mismo patrón de composición que ya estableció
`TextField` (`Fieldset` + primitive del motor `@/modules/forms`). La estética vive en
`src/components/forms/`; el motor reactivo de `src/modules/forms/` (functions/hooks/contexts/types)
NO se toca.

**Reconciliación de scope (IMPORTANTE):** el Goal original de la Phase 13 en ROADMAP.md
("los primitives del módulo Input/Textarea/Select/Checkbox/Radio adoptan tokens") quedó
DESACTUALIZADO — la estética terminó viviendo en `components/forms/` vía `Fieldset`/`TextField`
(construidos por quicks recientes `260715…260718`), no en el módulo. Este CONTEXT supersede ese
goal. El ROADMAP se reconcilia como parte de esta phase.

**En scope:**
- Refactor de `Fieldset` (perf + valores no-string + disabled real + focus con popup portaleado + a11y).
- Rename de los primitives NATIVOS del módulo a `Native*` (libera los nombres limpios para los styled).
- `TextField` gana `type="textarea"`.
- Rich fields estilados nuevos: `Select` (single+multi), `Combobox`, `DatePicker`, `DateRangePicker`
  (calendario PROPIO, sin librería externa, tipeable + picker).
- `Switch` / `Checkbox` / `Radio` estilados (basados en variants de `Fieldset`).
- Sumar cada componente al showcase dev-only `src/app/(dev)/showcase/form`.

**Fuera de scope:**
- El motor reactivo (`src/modules/forms/functions|hooks|contexts|types`) y el bridge de errores de `<Form>`.
- Librería externa de fechas (calendario 100% propio).
- `NumberField`, `RangeSlider`, `OTPField`, `TagsInput` — candidatos de una phase futura.

</domain>

<decisions>
## Implementation Decisions

### Arquitectura de dos capas (locked por el contrato de discusión)
- **D-01:** Los rich fields estilados viven en `src/components/forms/`, cada uno con `Fieldset` a la
  cabeza (patrón `TextField`). Bindeo al motor vía `useFormControl(schema ?? z.any(), { name, control })`;
  se conecta `controller.value` ↔ la API *controlled* del widget Base UI (`value` + `onValueChange`),
  con `controller.markAsTouched()` en blur/close. El motor NO se toca.
- **D-02:** Base UI 1.5.0 (ya instalado) provee `select`, `autocomplete`/`combobox` (chips/multi),
  `popover`, `switch`, `checkbox`, `radio-group` — SIEMPRE detrás de wrappers propios en `@/components/*`.
  Base UI NO tiene calendario → el calendario es 100% propio (`Date` + `Intl`), envuelto en `Popover`.

### Naming (D-03 — decidido en discusión)
- **D-03:** Los wrappers estilados usan **nombres directos**: `Select`, `Combobox`, `DatePicker`,
  `DateRangePicker`, `Switch`, `Checkbox`, `Radio` (en `@/components/forms`). `TextField` se mantiene
  con ese nombre (grandfathered — es más rico: incluye textarea y admite componer un `Select` dentro de
  su `startContent`/`endContent`).
- **D-04:** Los primitives **nativos** del módulo se renombran a `Native*` para evitar colisión de
  imports: `native-input.tsx`→`NativeInput`, `native-textarea.tsx`→`NativeTextarea`,
  `native-select.tsx`→`NativeSelect`, `native-checkbox.tsx`→`NativeCheckbox`, `native-radio.tsx`→`NativeRadio`.
  Regla resultante: **raw = `Native*`, styled = nombre limpio**. Ripple a actualizar: barrel
  `src/modules/forms/components/index.ts`, consumers (`textfield.tsx` + 4 secciones del showcase) y las
  referencias en AGENTS.md / `src/modules/AGENTS.md`.

### Fieldset refactor (D-05..D-09 — prerequisito, del contrato)
- **D-05:** Perf — reemplazar `useStore(resolvedControl)` sin selector ([fieldset.tsx:114]) por selector
  `useShallow` que tome sólo `{ error, isTouched, isDirty, value, isDisabled }`. Preservar el snapshot
  estable `EMPTY_CONTROL_STATE` (que el selector no rompa la identidad del snapshot vacío).
- **D-06:** `hasValue` no-string — extraer helper `hasFieldValue(value)`: `[]`/`""`/`null`/`undefined`
  = SIN valor; `0`, `Date`, objeto no vacío = CON valor. Fix del label flotante para multi-select y date
  ([fieldset.tsx:127]).
- **D-07:** Disabled real — derivar de `state.isDisabled` → `data-disabled` en el `<fieldset>` + estilos
  `group`; quitar el `disabled:*` muerto del `<div>` ([fieldset.tsx:140], un div nunca recibe `:disabled`).
- **D-08:** Focus con popup portaleado — nueva prop `active?: boolean` → `data-active` en el `<fieldset>`;
  reglas `data-[active=true]:` en `fieldsetVariants` que espejen el `focus-within:ring`. Los rich fields
  pasan `active={open}` para mantener el ring mientras el popup (en portal) está abierto.
- **D-09:** A11y — `Fieldset` genera un `useId` para el label y expone `labelId` (context liviano o
  render-prop) para que el widget hijo se asocie con `aria-labelledby`. El `<label>` wrapper se conserva.

### Multi-select display (D-10 — decidido)
- **D-10:** El render de valores múltiples (Select multi / Combobox multi) es **configurable por prop**
  (ej. `renderValue`/`summary`), **default = chips removibles** (Base UI Combobox trae chips nativos).
  El fallback compacto ("N seleccionados") queda disponible vía la misma prop.

### Valor de fecha (D-11 — decidido)
- **D-11:** `DatePicker`/`DateRangePicker` guardan **`Date` nativo** en `controller.value`
  (rango = `{ from: Date | null, to: Date | null }`). El `serialize()` del motor ya pasa `Date`→ISO en
  el submit gate. El formato tipeado del input es **locale-driven por default** (máscara imask derivada
  del locale activo de `@/modules/intl`).

### Comportamiento DatePicker (del contrato)
- **D-12:** Híbrido **tipeable + picker** (estilo `<input type=date>`): se puede escribir la fecha (imask,
  ya en deps) O elegirla en el calendario (Popover). Input y calendario sincronizados por el mismo control.
  Nombres de mes/día locale-aware vía `Intl` / formatters de `@/modules/intl`. Inicio de semana derivado
  del locale (discreción de Claude).

### Claude's Discretion
- Estructura interna del sub-módulo `calendar/` (navegación mes/año, teclado, grilla) — decidir en
  research/plan, reutilizable por `DatePicker` y `DateRangePicker`.
- Inicio de semana (lun/dom) — derivar del locale.
- Si el calendario emite `Date` a medianoche local vs UTC — resolver en research cuidando timezone drift.
- Detalle de la prop `renderValue` de multi (firma exacta).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Convenciones del template (INVIOLABLES)
- `AGENTS.md` §"UI Primitives (`src/components/` + `src/modules/toast/`)" — folder-per-primitive (D-16),
  color×variant vía CSS vars `--ui-*` (D-09), `ref` como prop (no `forwardRef`), no `useMemo/useCallback`
  (React Compiler), `"use client"` sólo en interactivos (D-21), regla de iconos lucide (D-24), focus ring
  = `ring-(--ui-divider)`.
- `AGENTS.md` §"Forms (Zustand reactivo + Zod)" — contrato del motor: `useFormControl`, field primitives
  exponen `schema?`, binding por contexto/`name`, `<FieldError>` input-only (D-15). El motor NO se toca.
- `AGENTS.md` §"Theming (CSS vars + Tailwind 4)" — tokens en `@theme` de `globals.scss`, `[data-theme]`,
  surface tokens permitidos (no `border`/`ring`/`card`).
- `src/modules/AGENTS.md` — estructura por módulo (a actualizar por el rename `Native*`).
- `CLAUDE.md` — naming kebab-case archivos, Prettier tabs-4 printWidth 180, alias `@/*`.

### Código base a leer
- `src/components/forms/fieldset.tsx` — la caja visual a refactorizar (D-05..D-09).
- `src/components/forms/variants.ts` — `fieldsetVariants`, `fieldFloatingLabelVariants`,
  `fieldContentRevealVariants`, `textFieldVariants` (mecánica de floating-label/notch a preservar).
- `src/components/forms/textfield.tsx` — patrón de composición a replicar + extender con textarea.
- `src/components/forms/{types.ts,helper.ts,field-error.tsx}` — tipos de eje y resolución de error/color.
- `src/modules/forms/components/{input,textarea,select,checkbox,radio}.tsx` — primitives a renombrar `Native*`.
- `src/modules/forms/components/index.ts` — barrel a actualizar.
- `src/modules/forms/hooks/use-form-control.ts`, `src/modules/forms/types/control.ts` — contrato del controller.
- `src/components/dropdown/{variants.ts,dropdown-content.tsx}` y `src/components/popover/*` — surface
  variants + patrón de portal/positioner de Base UI a reusar en los popups de Select/Combobox/Date.
- `src/types/ui.d.ts` — `ColorUI`/`SizeUI`/`VariantUI`.

### Base UI (leer parts antes de envolver)
- `node_modules/@base-ui/react/select/` — Select.Root/Trigger/Positioner/Popup/Item…
- `node_modules/@base-ui/react/combobox/` y `.../autocomplete/` — filtrado, chips, multi, empty.
- `node_modules/@base-ui/react/popover/` — para el calendario.
- `node_modules/@base-ui/react/{switch,checkbox,radio-group}/` — toggles.

### Verificación de APIs Next 16 (si aplica)
- `node_modules/next/dist/docs/` — verificar antes de asumir patrones.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `Fieldset` ([src/components/forms/fieldset.tsx]) — caja visual con variants/color/label flotante/notch,
  error XOR info, `startContent`/`endContent`. Es la cabeza de TODOS los campos.
- `useFormControl` — devuelve el controller reactivo (value/setValue/isTouched/error/isDisabled/markAsTouched);
  el puente universal al motor para cualquier widget.
- Surface variants de `dropdown`/`popover` (solid/soft/outline/glass) — reusar en los popups.
- `imask` (dep) — máscara para el input tipeable de fechas.
- Formatters locale-aware de `@/modules/intl` (`useFormatDate`, etc.) + `Intl` para nombres de mes/día.
- `cn()` ([src/helpers/cn]) — ya registra los font-sizes custom del `@theme` (no romper).

### Established Patterns
- Folder-per-primitive: `{name}/{name}.tsx` + `variants.ts` + `types.ts` + `index.ts`, import por sub-path
  `@/components/{name}` (ver `dropdown/`, `popover/`).
- Wrapping de Base UI: componente propio que renderea `X.Root`/`X.Portal`/`X.Positioner`/`X.Popup`
  con `cn(surfaceVariants(...), animación enter/exit data-starting/ending-style, motion-reduce)`.
- Color×variant vía `--ui-bg/fg/divider` + clase `color-${color}`; NUNCA `compoundVariants` para el cruce.

### Integration Points
- `components/forms` importa el motor `@/modules/forms` (controller) y otros `@/components/*` (surface).
  El lint de boundaries lo permite (app/components → cualquier `@/components/*` + infra).
- Consumers del rename `Native*`: `src/components/forms/textfield.tsx` + showcase
  (`forms-section.tsx`, `profile-section.tsx`, `experience-section.tsx`, `fieldset-section.tsx`).

</code_context>

<specifics>
## Specific Ideas

- `TextField` no sigue la regla de naming directo (no es `Text`) a propósito: es un campo más rico
  (incluye `type="textarea"`) y admite componer un `Select` u otro control dentro de su `startContent`/
  `endContent`. Los rich fields deben ser razonablemente autocontenidos/composables para ese caso.
- Multi-select por default con chips removibles (Base UI Combobox nativo), pero swappable a resumen compacto.
- DatePicker: la clave de UX es que se pueda **tipear** la fecha tan cómodo como abrir el picker
  (dos entradas al mismo controller).

## Orden de planes propuesto (para el planner)
1. **Refactor `Fieldset`** (D-05..D-09) — prerequisito.
2. **Rename `Native*`** (D-04) — barrel + consumers + AGENTS.md; libera nombres limpios.
3. **`TextField` `type="textarea"`** — usa `NativeTextarea`.
4. **`Select`** styled (Base UI, single+multi, D-10 renderValue) + Fieldset + `active={open}`.
5. **`Combobox`** styled (Base UI, filtro/async/multi chips) + Fieldset.
6. **`DatePicker`** + sub-módulo `calendar/` (tipeable+picker, `Date`, D-11/D-12).
7. **`DateRangePicker`** (reusa `calendar/`).
8. **`Switch` / `Checkbox` / `Radio`** styled (variants de Fieldset).
   (Cada plan suma su sección al showcase `src/app/(dev)/showcase/form`.)

</specifics>

<deferred>
## Deferred Ideas

- `NumberField` (Base UI number-field, stepper + formato locale) — phase futura.
- `RangeSlider` (Base UI slider, rango numérico) — phase futura.
- `OTPField` (Base UI otp-field), `TagsInput` (Combobox chips standalone) — phase futura.

None de estas se implementa en Phase 13; anotadas para no perderlas.

</deferred>

---

*Phase: 13-form-fields-styling-ui-de-forms*
*Context gathered: 2026-07-18*
