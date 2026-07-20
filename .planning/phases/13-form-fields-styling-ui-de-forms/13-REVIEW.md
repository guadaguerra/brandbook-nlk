---
phase: 13-form-fields-styling-ui-de-forms
reviewed: 2026-07-20T00:00:00Z
depth: standard
files_reviewed: 8
files_reviewed_list:
  - src/components/forms/calendar/calendar.tsx
  - src/components/forms/calendar/calendar-grid.tsx
  - src/modules/intl/locales/en.json
  - src/modules/intl/locales/es.json
  - src/components/forms/select/select.tsx
  - src/components/forms/combobox/combobox.tsx
  - src/components/forms/date-picker/date-picker.tsx
  - src/components/forms/date-range-picker/date-range-picker.tsx
findings:
  critical: 1
  warning: 3
  info: 1
  total: 5
status: resolved
resolved_note: "Todos los hallazgos (CR-01, WR-01, WR-02, WR-03, IN-01) corregidos y commiteados atómicamente (e6e9d15..d7b66c5)."
---

# Phase 13: Code Review Report (re-review — gap-closure plans 13-17 / 13-18)

**Reviewed:** 2026-07-20
**Depth:** standard
**Files Reviewed:** 8
**Status:** issues_found

## Summary

Re-review de los dos planes de cierre de gaps de la fase 13, que atacan los hallazgos previos:
13-17 (wiring de foco imperativo roving-tabindex en `Calendar`, cierra el CR-01 original) y 13-18
(extracción de strings UI hardcodeadas a los catálogos i18n, cierra el WR-02 original).

**Lo que quedó bien:** el wiring i18n de `Calendar`, `Select`, `Combobox`, `DatePicker` y el
`openCalendar` de `DateRangePicker` es correcto — los namespaces (`ui.calendar`, `ui.select`,
`ui.combobox`, `ui.datePicker`, `ui.dateRangePicker`) coinciden con las keys consumidas, todas las
keys existen en `en.json` y `es.json`, y las shapes de ambos catálogos son idénticas (sin drift).
El fix de foco agrega el `.focus()` imperativo vía refs + `useLayoutEffect` que faltaba, con un gate
de containment razonable para no robar foco al abrir el popover.

**Lo que sigue roto / incompleto:** (1) el gate de containment del fix de foco tiene una regresión
concreta y reproducible — deja caer el foco al `<body>` al cruzar a ciertos meses (CR-01 nuevo);
(2) el plan i18n dejó "From"/"To" hardcodeados en inglés en `DateRangePicker` (WR-01); (3) los
controles de navegación del header no sincronizan `focusedDate`, lo que puede dejar la grilla sin
celda tab-alcanzable (WR-02).

## Critical Issues

### CR-01: El foco de teclado se pierde al `<body>` al cruzar ciertos límites de mes

**File:** `src/components/forms/calendar/calendar.tsx:61-64`

**Issue:**
El gate de containment fue agregado para no robar foco al montar / abrir el popover:

```ts
useLayoutEffect(() => {
    if (!gridContainerRef.current?.contains(document.activeElement)) return;
    cellRefs.current.get(focusedDate.getTime())?.focus();
}, [focusedDate]);
```

El problema: cuando `moveFocus` cruza a otro mes, `setDisplayedMonth(next)` re-renderiza la grilla
para el mes destino. La celda actualmente enfocada (el día del mes de origen) sólo sobrevive en la
nueva grilla si aparece como celda "outside-month" de relleno inicial. Si el día 1 del mes destino
cae **exactamente** en la columna de inicio de semana, la nueva grilla NO tiene celdas de relleno
inicial (`startOffset === 0`), por lo que la celda enfocada se desmonta. Al remover del DOM el nodo
enfocado, el browser mueve `document.activeElement` a `<body>` **antes** de que corra el
`useLayoutEffect`. El gate `contains(document.activeElement)` da `false` → `return` temprano → el
foco NO se restaura sobre la nueva celda. El usuario de teclado pierde por completo su posición
(foco en `<body>`), rompiendo justo la feature que 13-17 vino a arreglar.

**Reproductor concreto (verificado con `buildMonthMatrix`):** locale `"en"` → `weekStartsOn = 0`
(domingo). El 1 de febrero de 2026 cae domingo → `startOffset = (0 - 0 + 7) % 7 = 0` → cero celdas
de relleno inicial → el 31 de enero no se renderiza en la grilla de febrero. Navegar con ArrowRight
desde el 31-ene-2026 al 1-feb-2026 desmonta la celda del 31 y tira el foco al `<body>`. Lo mismo
aplica a ArrowDown que cruce a un mes con `startOffset === 0`.

**Fix:** No depender de que el nodo viejo sobreviva al re-render (el gate por `document.activeElement`
ya fue invalidado por el desmontaje). Gatear por una ref booleana que registre "el usuario navegó
por teclado", en vez del `activeElement`:

```ts
const keyboardNavRef = useRef(false);

function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    switch (event.key) {
        case "ArrowLeft":
        case "ArrowRight":
        case "ArrowUp":
        case "ArrowDown":
        case "PageUp":
        case "PageDown":
            keyboardNavRef.current = true; // marca navegación explícita
            break;
    }
    // ...resto igual
}

useLayoutEffect(() => {
    if (!keyboardNavRef.current) return; // no roba foco al montar / abrir popover
    cellRefs.current.get(focusedDate.getTime())?.focus();
    keyboardNavRef.current = false;
}, [focusedDate]);
```

Así el foco se restaura aunque el nodo previo se haya desmontado y `activeElement` ya sea `<body>`,
sin robar foco en el montaje inicial ni al abrir el popover de `DatePicker`/`DateRangePicker`.

## Warnings

### WR-01: "From"/"To" siguen hardcodeadas en inglés — el objetivo de 13-18 quedó incompleto

**File:** `src/components/forms/date-range-picker/date-range-picker.tsx:125,129`

**Issue:**
El componente ya llama `const t = useTranslations("ui.dateRangePicker")` (línea 34) y lo usa para
`openCalendar`, pero los dos labels visibles de los inputs siguen siendo literales en inglés:

```tsx
<span className="text-label text-foreground/60">From</span>
...
<span className="text-label text-foreground/60">To</span>
```

El namespace `ui.dateRangePicker` en `en.json`/`es.json` sólo tiene la key `openCalendar` — no
existen `from`/`to`. Este es exactamente el tipo de string que el plan 13-18 debía extraer; un
usuario en locale `es` verá "From"/"To" en inglés en medio de un campo por lo demás localizado.

**Fix:** Agregar las keys en ambos catálogos y consumirlas:

```jsonc
// en.json → ui.dateRangePicker
"dateRangePicker": { "openCalendar": "Open calendar", "from": "From", "to": "To" }
// es.json → ui.dateRangePicker
"dateRangePicker": { "openCalendar": "Abrir calendario", "from": "Desde", "to": "Hasta" }
```

```tsx
<span className="text-label text-foreground/60">{t("from")}</span>
...
<span className="text-label text-foreground/60">{t("to")}</span>
```

### WR-02: La navegación del header (chevrons + selects mes/año) no sincroniza `focusedDate` → la grilla puede quedar sin celda tab-alcanzable

**File:** `src/components/forms/calendar/calendar.tsx:137,148,160,169`

**Issue:**
Los cuatro controles de navegación del header sólo actualizan `displayedMonth`, nunca `focusedDate`:

- chevron previo: `onClick={() => setDisplayedMonth((prev) => addMonths(prev, -1))}` (línea 137)
- select mes: `onChange={... setDisplayedMonth(new Date(...))}` (línea 148)
- select año: `onChange={... setDisplayedMonth(new Date(...))}` (línea 160)
- chevron siguiente: `onClick={() => setDisplayedMonth((prev) => addMonths(prev, 1))}` (línea 169)

El roving-tabindex de `CalendarGrid` hace `tabIndex={isSameDay(day, focusedDate) ? 0 : -1}`
(`calendar-grid.tsx:48`). Si el usuario salta varios meses (o a un año lejano con el `<select>`
introducido en 13-15), `focusedDate` queda en el mes/año original. Cuando ese día ya no está en la
grilla mostrada, **ninguna** celda tiene `tabIndex={0}` → la grilla deja de ser alcanzable con Tab
(el patrón roving-tabindex requiere exactamente una celda con índice 0). Es la interacción entre los
selects (13-15) y el roving-tabindex (13-17) la que produce el gap.

**Fix:** Sincronizar `focusedDate` junto con `displayedMonth` en cada control del header, clampeando
el día al nuevo mes:

```tsx
function goToMonth(next: Date) {
    setDisplayedMonth(next);
    setFocusedDate((prev) => new Date(next.getFullYear(), next.getMonth(), Math.min(prev.getDate(), 28)));
}
// prev:  onClick={() => goToMonth(addMonths(displayedMonth, -1))}
// month: onChange={(e) => goToMonth(new Date(displayedMonth.getFullYear(), Number(e.target.value), 1))}
// year:  onChange={(e) => goToMonth(new Date(Number(e.target.value), displayedMonth.getMonth(), 1))}
```

### WR-03: `getYearOptions` puede excluir el año mostrado → `<select>` controlado con valor sin opción

**File:** `src/components/forms/calendar/calendar.tsx:25-31,159`

**Issue:**
Cuando el caller provee `minDate`/`maxDate`, el rango de años se acota a esos límites
(`minDate.getFullYear()`..`maxDate.getFullYear()`), pero `displayedMonth` no se clampea a ese rango.
Si el año mostrado cae fuera de `[minYear, maxYear]` (ej. `maxDate` en el pasado, o un `value`/
`defaultMonth` inconsistente con los límites), `yearOptions` no contendrá
`displayedMonth.getFullYear()`, y el `<select value={displayedMonth.getFullYear()}>` (línea 159)
queda con un valor sin `<option>` correspondiente — React emite el warning de select controlado y el
año visible no refleja el estado real. Además, si `minDate.getFullYear() > maxDate.getFullYear()`
(mal configurado), el loop produce un array vacío.

**Fix:** Garantizar que el año mostrado siempre esté en las opciones:

```ts
function getYearOptions(displayedYear: number, minDate?: Date, maxDate?: Date): number[] {
    const minYear = Math.min(minDate ? minDate.getFullYear() : displayedYear - 100, displayedYear);
    const maxYear = Math.max(maxDate ? maxDate.getFullYear() : displayedYear + 100, displayedYear);
    const years: number[] = [];
    for (let year = minYear; year <= maxYear; year++) years.push(year);
    return years;
}
```

## Info

### IN-01: `selectedCount` no maneja plural (1 seleccionados)

**File:** `src/modules/intl/locales/es.json:90` (y `en.json:90`)

**Issue:**
`"selectedCount": "{count} seleccionados"` produce "1 seleccionados" para `count === 1`
(gramaticalmente incorrecto en español; en inglés "1 selected" es aceptable). next-intl soporta ICU
plural, que sería la forma idiomática dado que el mensaje ya recibe `{ count }` (`select.tsx:62`).

**Fix:** Usar sintaxis plural ICU en ambos catálogos:
`"selectedCount": "{count, plural, one {# seleccionado} other {# seleccionados}}"`.

---

_Reviewed: 2026-07-20_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
