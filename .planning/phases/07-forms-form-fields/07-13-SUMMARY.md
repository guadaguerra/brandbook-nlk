---
phase: 07-forms-form-fields
plan: 13
subsystem: forms
tags: [zod, forms, control, debounce, validation, zustand]

# Dependency graph
requires:
  - phase: 07-forms-form-fields (07-12)
    provides: "getFieldConfig/zodAsyncValidator (functions/zod-adapter.ts) + types retipados a ZodType + DebounceFn con delay"
provides:
  - "createControl(schema: ZodType<T>): motor hoja 100% Zod-nativo via getFieldConfig (D-27)"
  - "CreateControlOptions.initialValue: override de valor inicial reservado al motor de arrays (07-14, D-30)"
  - "setValue/reset/asyncValidate consumen debounceMs por-campo (D-29)"
  - "useDebounce/useDebounceMap resuelven delay por-invocacion (sin delay fijo al crear el hook)"
  - "ControlSchema/parse/setParse eliminados del control (D-31)"
affects: [07-14, 07-15, 07-16, 07-17, 07-18, 07-19]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "createControl deriva value/flags/validators/asyncValidators/debounceMs de un unico Zod schema via getFieldConfig"
    - "debounce delay viaja por-llamada (fn, delay), no fijo al crear el hook -- habilita debounceMs por-campo"
    - "control guarda el input crudo (sin parse intermedio); el transform de Zod vive solo en el submit gate (07-16)"

key-files:
  created: []
  modified:
    - src/modules/forms/hooks/use-debounce.ts
    - src/modules/forms/contexts/control.ts
    - src/modules/forms/functions/control.ts

key-decisions:
  - "initialValue documentado inline como uso exclusivo del motor de arrays (D-30); campos objeto/control derivan value de .default() del schema"
  - "reset(newSchema?) escribe tambien schema en el update para que el control recuerde el schema nuevo re-derivado"

patterns-established:
  - "getFieldConfig como unica fuente de config del control en creacion y reset"
  - "debounceMs por-campo aplicado en los 3 sitios de debounce (setValue/reset/asyncValidate)"

requirements-completed: [FORM-01, FORM-04]

# Metrics
duration: ~12min
completed: 2026-07-11
---

# Phase 7 Plan 13: createControl Zod-nativo + debounce por-campo Summary

**`createControl` y todo el ciclo de vida de un control (setValue/reset/asyncValidate) derivan ahora su configuracion de un unico Zod schema via `getFieldConfig`, sin `ControlSchema`/`parse`/`setParse`, y el debounce se resuelve por-campo (`debounceMs`) en vez de un delay fijo al crear el hook.**

## Performance

- **Duration:** ~12 min
- **Completed:** 2026-07-11
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments
- `hooks/use-debounce.ts`: `useDebounce()`/`useDebounceMap()` ya no reciben `delay` al crearse; la funcion devuelta lo recibe como ultimo argumento por-invocacion (D-29). El `timerRef`/cleanup se mantienen identicos.
- `contexts/control.ts`: `createControl(schema: ZodType<T>)` deriva toda su config inicial (`value`/`isDisabled`/`isReadonly`/`isIndeterminate`/`validators`/`asyncValidators`/`debounceMs`) via `getFieldConfig`. Se agrego `CreateControlOptions.initialValue` (override reservado al motor de arrays 07-14, D-30). Se eliminaron `parse` del estado y `setParse` de las acciones; el estado ahora expone `debounceMs`.
- `functions/control.ts`: `setValue`/`reset`/`asyncValidate` pasan `debounceMs` como segundo argumento en cada invocacion de `debounce(...)`. `reset(newSchema?: ZodType<T>)` re-deriva config completa via `getFieldConfig` y persiste el `schema` nuevo en el update. Se elimino la funcion `setParse` y el transform intermedio `value = parse ? parse(value) : value` (D-31). Se quitaron los imports `ControlSchema`/`ParseFn`.
- Los 3 guards last-wins (`equals(get().value, value)` en `setValue.applyResult`, `reset.applyResult` y `asyncValidate`) del Audit Finding 3 (07-02) siguen intactos.

## Task Commits

1. **Task 1: useDebounce/useDebounceMap resuelven delay por-invocacion** - `490945d` (refactor)
2. **Task 2: createControl + setValue/reset/asyncValidate Zod-nativos** - `3cd1777` (refactor)

## Files Created/Modified
- `src/modules/forms/hooks/use-debounce.ts` - firmas sin `delay`; delay por-invocacion en ambas funciones devueltas
- `src/modules/forms/contexts/control.ts` - `createControl(ZodType)` via `getFieldConfig`; `initialValue` option; `debounceMs` en estado; sin `parse`/`setParse`
- `src/modules/forms/functions/control.ts` - `reset(ZodType)` via `getFieldConfig`; `debounceMs` en los 3 debounce; `setParse`/`parse` eliminados; imports limpiados

## Decisions Made
- `reset` incluye `schema` en el `update` para que el control recuerde el schema nuevo cuando se le pasa uno; sin `newSchema` re-usa `get().schema` (comportamiento default preservado).
- `initialValue` usa el chequeo `!== undefined` (no truthy) para permitir sembrar valores falsy (`0`/`""`/`false`) desde el motor de arrays.

## Deviations from Plan
None - plan executed exactly as written.

## Issues Encountered
- **tsc baseline 29 -> 22.** Cero errores originados en los 3 archivos de este plan (`contexts/control.ts`, `functions/control.ts`, `hooks/use-debounce.ts`). Los 22 restantes viven todos en consumidores downstream aun no migrados y son cerrados por las waves siguientes:
  - `contexts/array.ts` (3), `contexts/object.ts` (2), `functions/array.ts` (1), `functions/object.ts` (1) -> 07-14/07-15
  - `hooks/use-form-array.ts` (3), `hooks/use-form-control.ts` (2), `hooks/use-form-object.ts` (3) -> pasan `delay` a `useDebounce(...)` que ya no lo acepta; rewire en 07-15
  - `components/{checkbox,input,radio,select,textarea}.tsx` (1 c/u) -> 07-17/07-18
- **Prettier semicolons (preexistente, NO introducido por este plan).** `bunx prettier --check` marca los 3 archivos por falta de semicolons, pero el modulo `forms/` completo es codigo preexistente del dueno escrito sin semicolons (inconsistente con `.prettierrc` a nivel modulo). Los cambios de este plan respetan el estilo del archivo circundante; reformatear anadiria semicolons a archivos enteros -> fuera de scope y ruidoso. Se difiere una normalizacion Prettier module-wide de `forms/` a un cleanup dedicado (candidato 07-19).

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- `createControl` es el nodo hoja 100% Zod-nativo: 07-14 (arrays) y 07-15 (objects/hooks) pueden construir encima consumiendo `getFieldConfig` + `initialValue` + `debounceMs`.
- Blocker esperado y planificado: 22 errores tsc en consumidores downstream, resueltos progresivamente hasta 07-19.

## Self-Check: PASSED

- Los 3 archivos modificados existen en disco; `getFieldConfig` presente en `contexts/control.ts` (2 usos) y `debounceMs` en `functions/control.ts` (7 usos); cero residuo de `ControlSchema`/`setParse`/`parse`.
- Commits `490945d` (Task 1) y `3cd1777` (Task 2) verificados en git log.

---
*Phase: 07-forms-form-fields*
*Completed: 2026-07-11*
