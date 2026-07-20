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
passed: 2
issues: 10
pending: 0
skipped: 0
blocked: 0

Nota: exploración manual completa de los 7 rich fields. Switch/Checkbox OK. 10 gaps catalogados (G-01..G-10). La navegación por teclado del Calendar (test 3) no se probó exhaustivamente pero no se reportaron defectos.

## Gaps

Hallazgos del pase manual del dueño (2026-07-19), catalogados por componente. Severidad: 🔴 bug · 🟡 mejora/feature (gusto del dueño).

### Showcase (infra de verificación)
- **G-01** 🟡 — Los componentes que NO emiten vía un `<button>` (Select standalone, Radio, Switch, Checkbox, DatePicker, DateRangePicker) deben loguear su valor vía `useChangeValue` (o equivalente del motor) para comprobar funcionamiento en vivo. Hoy solo los que tienen botón "Log X" son verificables.

### Select
- **G-02** 🟡 — El item seleccionado en el dropdown no muestra ningún check/marca → no se puede identificar cuál está seleccionado. Agregar indicador de selección (check).
- **G-03** 🔴 — El ancho de la caja no incluye la zona del trigger que contiene la flecha (chevron) — la flecha queda fuera del box.
- **G-04** 🟡 (compartido con Combobox) — API por gusto del dueño: `Select` y `Combobox` deben aceptar `children` con sus `<Option>` respectivos, MÁS props `items?: T[]` (T definido por el usuario) y `children: ReactNode | ((item: T, index: number, array: T[]) => ReactNode)` (render-prop). Coexistencia items + render-prop.

### Combobox
- **G-05** 🔴 — Espacio espurio arriba del primer item del dropdown: es un `<div role="status">` (live region de Base UI) que ocupa alto. Colapsar/ocultar visualmente.
- **G-06** 🟡 — Los Chips deben ir ABAJO del input (hoy van arriba) y alineados a la derecha, en línea con el input.
- **G-07** 🔴 — Bug: clickear en CUALQUIER parte del fieldset elimina chips (no importa dónde toques el token/box). El click se propaga a un chip-remove.
- **G-04** — (ver arriba, misma API que Select).

### DatePicker
- **G-08** 🟡/decisión — El dueño esperaba un `input type="date"` nativo, no imask+calendario hand-rolled. Además: soportar `datetime` y `time` (agregar ejemplos), y granularidad (pickers de mes y año). Requiere decisión arquitectónica (ver DECISIÓN abajo).

### DateRangePicker
- **G-09** 🔴 CRÍTICO — No funciona: al escribir una fecha se borra la otra; al seleccionar dos fechas en el picker se restablecen ambas. El sync from/to está roto (regresión del corte de API en 13-09 — nunca se verificó en vivo).

### Switch / Checkbox
- ✅ OK — el dueño los ve funcionar (apariencia + código correcto). Sin cambios.

### Radio
- **G-10** 🟡 — Separar el componente en DOS: `RadioGroup` (contenedor) + `Radio` (item), como compound flat named exports (D-18). Agregar la MISMA API de G-04: `items?: T[]` + `children: ReactNode | ((item: T, index, array) => ReactNode)`. Unifica la API de las tres collection-style fields (Select, Combobox, Radio).

### DECISIÓN resuelta (G-08) — 2026-07-19
DatePicker: **mantener el calendario custom** como picker y usar `<input type="date"|"datetime-local"|"time">` para el campo de texto, **deshabilitando el picker nativo del browser** (solo debe abrir NUESTRO calendario). Regla de fallback del dueño: **si es imposible suprimir el picker nativo en TODOS los browsers**, entonces se conserva imask, pero el input debe **asemejarse a cómo se comportan/formatean los inputs nativos**.
- Implica un **spike Wave-0** que determine si el picker nativo (`::-webkit-calendar-picker-indicator`, `showPicker()`, focus/tap en Firefox y mobile) puede suprimirse de forma confiable cross-browser. El verdicto del spike bifurca la implementación:
  - **Vía A (native suprimible):** `type=date/datetime-local/time` nativo + native picker off + custom calendar como único picker.
  - **Vía B (no suprimible):** imask (enfoque actual) mimetizando formato/comportamiento nativo.
- En ambas vías: agregar variantes **datetime** y **time**, navegación **granular mes/año** (dropdowns) en el calendario, y ejemplos en el showcase.
