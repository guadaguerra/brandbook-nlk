---
phase: 07-forms-form-fields
plan: 14
subsystem: forms
tags: [zod, forms, object, array, zustand, validation]

# Dependency graph
requires:
  - phase: 07-forms-form-fields (07-13)
    provides: "createControl(schema: ZodType) Zod-nativo + CreateControlOptions.initialValue + debounce por-campo"
  - phase: 07-forms-form-fields (07-12)
    provides: "getFieldConfig + FormObjectFieldSchema/FormObjectSchema (types/object.ts) + types retipados a ZodType"
provides:
  - "createObject(schema: FormObjectSchema<T>): construye un control por campo via createControl(zodSchema), preservando composicion avanzada AbstractStore-como-field (D-03)"
  - "createArray(elementSchema: ZodType<T>, { initial }): construye un control por item desde un elementSchema uniforme; push/unshift/insert/replace reciben valores (D-21/D-27)"
  - "getObjectControl(path, ZodType|AbstractStore, parent, debounce) / getArrayControl(index, elementSchema, value, parent, debounce)"
affects: [07-15, 07-16, 07-17, 07-18, 07-19]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "objeto y array 100% Zod-nativos: cada control hijo se materializa via createControl(zodSchema) sin ControlSchema intermedio"
    - "arrays seedean items desde valores + un elementSchema uniforme (initialValue del motor de control); nunca desde stores pre-construidos por-item"
    - "composicion avanzada de objetos preservada: un field puede ser un AbstractStore ya creado (D-03), con el guard de aliasing (console.warn) intacto"

key-files:
  created: []
  modified:
    - src/modules/forms/functions/object.ts
    - src/modules/forms/contexts/object.ts
    - src/modules/forms/functions/array.ts
    - src/modules/forms/contexts/array.ts

key-decisions:
  - "getObjectControl conserva el branch de aliasing (Finding 5 / T-07-23) exactamente; getArrayControl lo elimina como dead code (T-07-24: arrays no aceptan AbstractStore por-item)"
  - "pushValue fusionado en push: bajo el contrato Zod-nativo push/unshift/insert/replace reciben valores y derivan el control del elementSchema del array"

patterns-established:
  - "createObject/createArray consumen createControl como unico materializador de controles hoja"
  - "debounceFn de objeto/array actualizado a la firma con delay por-invocacion (DebounceFn)"

requirements-completed: [FORM-01, FORM-02, FORM-04]

# Metrics
duration: ~10min
completed: 2026-07-11
---

# Phase 7 Plan 14: createObject/createArray Zod-nativos Summary

**`createObject` y `createArray` derivan ahora cada control hijo de un Zod schema directo via `createControl` (sin `ControlSchema`/`ArraySchema`), preservando la composicion avanzada de objetos (D-03, `AbstractStore` como field) y simplificando arrays a un `elementSchema` uniforme + `initial` (D-27), con `pushValue` fusionado en `push`.**

## Performance

- **Duration:** ~10 min
- **Completed:** 2026-07-11
- **Tasks:** 2
- **Files modified:** 4

## Accomplishments
- `functions/object.ts`: `getObjectControl` acepta `ZodType<any> | AbstractStore<any>` (import `ControlSchema` -> `ZodType` de `"zod"`). El branch `"getState" in fieldSchema` (deteccion de store pre-construido, escape hatch D-03) y su `console.warn` de aliasing (Finding 5 / T-07-23) quedan identicos; cuando no aplica, `createControl(fieldSchema as ZodType<any>, {...})` pasa el Zod schema directo. `getObjectState` sin cambios.
- `contexts/object.ts`: `createObject` tipa `FormObjectSchema<T>` (import de `"../types/object"`, ya no `ObjectSchema` de `"../types/schema"`); `debounceFn` actualizado a la firma `DebounceFn` con `delay` por-invocacion. El loop de creacion y el metodo `add` conservan su forma; solo cambia el tipo aceptado.
- `functions/array.ts`: `getArrayControl(index, elementSchema, value, parent, debounce)` implementado como `createControl(elementSchema, { name: index, parent, debounce, initialValue: value })`. El branch de aliasing se ELIMINO (dead code bajo el contrato nuevo, T-07-24: los arrays siempre seedean desde valores + un elementSchema uniforme). `getArrayState` sin cambios.
- `contexts/array.ts`: `createArray(schema: ZodType<T>, { initial })` (imports `ArraySchema`/`zodSyncValidator` removidos); `CreateArrayOptions` pierde `elementSchema` y gana `initial?: T[]`. El loop de init pasa a `initial.map((value, index) => getArrayControl(index, schema, value, ...))`. `pushValue` se fusiono en `push`; `push/unshift/insert/replace` reciben valores (no schemas) y derivan cada control del `elementSchema` del array. `debounceFn` actualizado a la firma con `delay`.

## Task Commits

1. **Task 1: createObject Zod-nativo (functions/object.ts + contexts/object.ts)** - `cc471a6` (refactor)
2. **Task 2: createArray con elementSchema unico (functions/array.ts + contexts/array.ts)** - `bf7a53d` (refactor)

## Files Created/Modified
- `src/modules/forms/functions/object.ts` - `getObjectControl` acepta `ZodType | AbstractStore`; aliasing guard preservado; `createControl` recibe el Zod schema directo
- `src/modules/forms/contexts/object.ts` - `createObject(FormObjectSchema<T>)`; `debounceFn` con delay por-invocacion
- `src/modules/forms/functions/array.ts` - `getArrayControl(index, elementSchema, value, ...)` via `initialValue`; branch de aliasing eliminado
- `src/modules/forms/contexts/array.ts` - `createArray(ZodType, { initial })`; `pushValue` fusionado en `push`; `unshift/insert/replace` reciben valores

## Decisions Made
- **Aliasing: preservado en objetos, eliminado en arrays.** `getObjectControl` mantiene el branch `"getState" in fieldSchema` + `console.warn` intacto (composicion avanzada D-03 es deliberada, T-07-23 disposition `accept`). `getArrayControl` lo elimina porque bajo el contrato Zod-nativo un array nunca recibe un `AbstractStore` por-item (T-07-24: el hazard queda categoricamente cerrado, no solo advertido).
- **`pushValue` -> `push`.** Ya no hay dos caminos (schema vs value): todos los mutadores reciben `value` y derivan el control del `elementSchema` unico del array.

## Deviations from Plan
None - plan executed exactly as written.

## Issues Encountered
- **tsc 22 -> 17.** Cero errores originados en los 4 archivos de este plan (`functions/object.ts`, `contexts/object.ts`, `functions/array.ts`, `contexts/array.ts`) -- verificado con `bunx tsc --noEmit` filtrado por archivo. Los 7 errores que esos archivos aportaban en el baseline 07-13 (object×3, array×4) quedaron cerrados. Los 17 restantes viven todos en consumidores downstream aun no migrados, cerrados por las waves siguientes:
  - `hooks/use-form-array.ts` (4), `hooks/use-form-object.ts` (3), `hooks/use-form-control.ts` (2) -> importan `../types/schema` (eliminado en 07-12) y pasan `delay`/`elementSchema` a las firmas viejas; rewire en **07-15**.
  - `components/{checkbox,input,radio,select,textarea}.tsx` (1 c/u) -> **07-17/07-18**.
  - `src/app/` showcase (2) -> **07-17..07-19**.
  - `scripts/check-foundations.ts` (1) -> invariantes v1 pasan la shape `{ value }` a `createObject`; ya anticipado en el SUMMARY de 07-12, se corrige en **07-19**.
- **Nuevos errores downstream introducidos por el cambio de API (esperados y planificados):** `use-form-array.ts` sumo +1 (`elementSchema` ya no existe en `CreateArrayOptions`) y `check-foundations.ts` aparecio con +1 (shape `{ value }`). Ambos son consumidores que se rewirean en 07-15/07-19, no regresiones en los archivos del plan.
- **Prettier semicolons (preexistente, NO introducido por este plan).** El modulo `forms/` es codigo preexistente del dueno escrito sin semicolons; los cambios respetan el estilo del archivo circundante. Normalizacion Prettier module-wide diferida a un cleanup dedicado (candidato 07-19), igual que en 07-13.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- El motor de objeto y array queda 100% Zod-nativo. 07-15 puede rewirear `hooks/use-form-object.ts`/`use-form-array.ts`/`use-form-control.ts` a las firmas nuevas (`createObject(FormObjectSchema)`, `createArray(ZodType, { initial })`) consumiendo `getFieldConfig`/`initialValue`/`debounceMs` de punta a punta.
- Blocker esperado y planificado: 17 errores tsc en consumidores downstream, resueltos progresivamente hasta 07-19.

## Self-Check: PASSED

- Los 4 archivos modificados existen en disco; `FormObjectSchema` presente en `contexts/object.ts` (3 usos), `ZodType` en `functions/object.ts`, `pushValue` = 0 en `contexts/array.ts` y `types/array.ts`, branch `"getState" in` = 0 en `functions/array.ts`.
- Smoke runtime (`bun run` puntual): `createObject({ street: z.string() })` -> `{"street":""}`; `createArray(z.string(), { initial: ["a","b"] })` -> length 2; `push`/`unshift`/`insert`/`replace` operan sobre valores -> `["REPLACED","x","y","a","b","nuevo"]`.
- Commits `cc471a6` (Task 1) y `bf7a53d` (Task 2) verificados en git log.

---
*Phase: 07-forms-form-fields*
*Completed: 2026-07-11*
