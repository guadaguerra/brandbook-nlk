---
status: partial
phase: 13-form-fields-styling-ui-de-forms
source: [13-VERIFICATION.md]
started: 2026-07-19
updated: 2026-07-20
---

## Current Test

[awaiting human testing]

## Tests

_Re-verificación 2026-07-20: los 10 gaps del pase manual del dueño (G-01..G-10, sección Gaps abajo) fueron cerrados por los planes 13-11..13-16, y los 2 blockers de la verificación previa (CR-01 foco de Calendar, WR-02 strings i18n) por 13-17/13-18 + fixes del re-review (CR-01 nuevo, WR-01/02/03, IN-01). Quedan estos 3 ítems solo-humano (requieren browser real)._

### 1. Navegación por teclado del Calendar (DatePicker + DateRangePicker) — end-to-end en browser
expected: Con Tab entrás a la grilla del calendario abierto; ArrowLeft/Right/Up/Down mueve el ring focus-visible celda a celda de forma continua, INCLUSO cruzando el borde de mes donde el día 1 del mes destino cae en la columna de inicio de semana del locale (ej. locale `en`, febrero 2026 arranca domingo → `startOffset === 0`) — el foco NO debe caer al `<body>`. PageUp/PageDown cambia el mes sin cambiar el día enfocado. Tras un salto por el header (chevrons o `<select>` mes/año), volver a Tab a la grilla aterriza en una celda real (nunca en nada). Enter/Space selecciona el día enfocado. Abrir el popover no roba el foco del trigger.
why: Escenario exacto de la regresión CR-01 (nueva) arreglada por `e6e9d15` (gate por `keyboardNavRef` en vez de `document.activeElement`) y del sync de foco del header (WR-02, `a160469`). Código correcto por análisis estático (tsc/eslint/build limpios), pero el movimiento real del foco DOM requiere un motor de render.
result: [pending]

### 2. Review visual/tema de los 7 rich fields en light/dark
expected: Select, Combobox, DatePicker, DateRangePicker, Switch, Checkbox y RadioGroup/Radio renderizan con contraste/tokens correctos en ambos temas en `/showcase/form`. Atención especial a los dos `<select>` nuevos del header del Calendar (mes/año) y al render en locale `es` de los strings i18n nuevos (Desde, Hasta, "N seleccionado(s)", Quitar, Sin resultados, Abrir calendario) sin layout shift, truncamiento ni problemas de contraste.
why: El verifier no tiene browser; tsc/eslint/build confirman compilación y resolución de keys i18n sin drift entre catálogos, pero el polish visual no se evalúa estáticamente. Carry-over del ciclo previo.
result: [pending]

### 3. DateRangePicker end-to-end + Checkbox indeterminate / RadioGroup orientación
expected: Tipear cualquiera de los inputs (`from`/`to`) actualiza `controller.value.{from,to}` sin pisar el otro endpoint; elegir dos días en el calendario de rango compartido actualiza ambos inputs; el popover se auto-cierra solo cuando ambos endpoints están seteados. El Checkbox forzado a `indeterminate()` muestra un dash en vez de checkmark; los dos demos de orientación de RadioGroup difieren visiblemente (row vs column).
why: Carry-over sin resolver del ciclo previo (prueba live-browser de G-09 + confirmación visual de checkbox/radio); corrección a nivel código ya confirmada independientemente y no afectada por este ciclo; sin browser para cerrarlo.
result: [pending]

## Summary

total: 3
passed: 0
issues: 0
pending: 3
skipped: 0
blocked: 0

Nota: pase manual previo (2026-07-19) catalogó 10 gaps (G-01..G-10, abajo), todos cerrados por los planes 13-11..13-16. Estos 3 ítems restantes son solo-humano (browser real requerido).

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
