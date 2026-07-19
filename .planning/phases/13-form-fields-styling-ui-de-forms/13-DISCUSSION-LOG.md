# Phase 13: Form Fields Styling (UI-de-Forms) - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-07-18
**Phase:** 13-form-fields-styling-ui-de-forms
**Areas discussed:** Multi-select display, Valor de fecha, Naming de wrappers, Scope de toggles

> Nota: la mayoría del contexto (arquitectura de dos capas, refactor de `Fieldset`, constraints de
> AGENTS.md, out-of-scope, comportamiento tipeable+picker de fechas) se acordó en una discusión previa
> con el dueño y quedó fijada en el contrato autoritativo. Este log cubre las 4 gray areas genuinas
> restantes que ese contrato no cerraba.

---

## Multi-select display (Select multi / Combobox multi)

| Option | Description | Selected |
|--------|-------------|----------|
| Chips removibles | Tags con × dentro del box (Base UI nativo). Editable, altura variable. | |
| Resumen "N seleccionados" | Texto compacto. Altura fija, menos editable. | |
| Configurable (prop) | Prop `renderValue`/`summary`; ambos, default chips. | ✓ |

**User's choice:** Configurable (prop).
**Notes:** Default chips; el resumen compacto queda disponible por la misma prop.

---

## Valor de fecha (DatePicker / DateRangePicker)

| Option | Description | Selected |
|--------|-------------|----------|
| Date nativo | `controller.value` = Date; `serialize()` lo pasa a ISO en submit. | ✓ |
| ISO string yyyy-mm-dd | value = string; evita drift de timezone, hay que parsear a Date para el calendario. | |

**User's choice:** Date nativo.
**Notes:** Formato tipeado locale-driven; resolver medianoche local vs UTC en research (timezone drift).

---

## Naming de los wrappers estilados

| Option | Description | Selected |
|--------|-------------|----------|
| Sufijo `Field` | `SelectField`/`ComboboxField`/`DateField`… evita colisión con los nativos. | |
| Nombres directos | `Select`/`Combobox`/`DatePicker`… en `@/components/forms`. | ✓ |

**User's choice:** Nombres directos.
**Notes:** Decisión clave adicional del dueño — los primitives NATIVOS del módulo se renombran a
`Native*` (ej. `native-select` → `NativeSelect`) para evitar confusión de imports. Regla resultante:
raw = `Native*`, styled = nombre limpio. `TextField` se mantiene con ese nombre (no `Text`) a propósito:
es más rico (incluye textarea) y admite componer un `Select` dentro de su `startContent`/`endContent`.

---

## Scope de los toggles (Switch/Checkbox/Radio)

| Option | Description | Selected |
|--------|-------------|----------|
| Todo en Phase 13 | Los 8 planes juntos, phase cohesiva. | ✓ |
| Phase 13.1 aparte | Toggles en una phase insertada después. | |

**User's choice:** Todo en Phase 13.
**Notes:** —

## Claude's Discretion

- Estructura interna del sub-módulo `calendar/` (navegación, teclado, grilla) — reutilizable por
  DatePicker y DateRangePicker.
- Inicio de semana (lun/dom) — derivar del locale.
- Emisión de `Date` medianoche local vs UTC — resolver en research cuidando timezone drift.
- Firma exacta de la prop `renderValue` de multi.

## Deferred Ideas

- `NumberField`, `RangeSlider`, `OTPField`, `TagsInput` — phase futura.
