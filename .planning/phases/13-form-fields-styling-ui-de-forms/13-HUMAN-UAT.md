---
status: partial
phase: 13-form-fields-styling-ui-de-forms
source: [13-VERIFICATION.md]
started: 2026-07-19
updated: 2026-07-19
---

## Current Test

[awaiting human testing]

## Tests

### 1. DateRangePicker (13-09) interacción end-to-end
expected: Tipear cualquiera de los inputs (`from`/`to`) actualiza `controller.value.{from,to}` sin pisar el otro endpoint; elegir dos días en el calendario compartido actualiza el texto de ambos inputs; el popover se cierra solo cuando ambos `from` y `to` son no-null; sin error de runtime (`controller.markAsTouched is not a function`) — probando en vivo que el escape hatch `.and()` de shape-objeto se sostiene.
why: 13-09-SUMMARY.md registra que su pase interactivo con Playwright no se ejecutó (el executor tuvo un corte de API). Es el único rich field de la fase sin confirmación live-browser.
result: [pending]

### 2. Review visual de los 7 rich fields nuevos en light/dark
expected: Las superficies de popup (solid/outline/glass), el ring de `Fieldset` (`data-active`), los chips y los controles toggle renderizan con contraste/tokens correctos en ambos temas en `/showcase/form`, respetando la convención `ThemePair` del showcase.
why: El verifier no tuvo browser; grep/tsc/build confirman que los code paths existen y compilan, pero el polish visual / contraste no se puede evaluar estáticamente.
result: [pending]

### 3. Navegación por teclado del Calendar (DatePicker + DateRangePicker)
expected: Roving tabindex mueve el foco de a un día/semana con ArrowLeft/Right/Up/Down, cruza correctamente los bordes de mes, Enter/Space selecciona el día enfocado, PageUp/PageDown cambia el mes mostrado sin cambiar el día-del-mes enfocado.
why: La lógica está presente y grep-verificada en calendar.tsx/calendar-grid.tsx, pero la corrección del focus-management (foco DOM siguiendo `tabIndex={0}`) necesita un browser real; revisión estática no observa foco real.
result: [pending]

### 4. Checkbox indeterminate + orientación del Radio (toggles-section.tsx)
expected: El segundo demo de Checkbox (forzado a `indeterminate()`) muestra un dash en vez de checkmark; el grupo Radio re-fluye visiblemente entre layout row y column entre los dos demos de orientación.
why: Confirmación solo visual; el wiring de código (`controller.isIndeterminate` → `<Minus>`, `orientation` → clase flex-direction) está verificado en fuente pero el render necesita browser.
result: [pending]

## Summary

total: 4
passed: 0
issues: 0
pending: 4
skipped: 0
blocked: 0

## Gaps
