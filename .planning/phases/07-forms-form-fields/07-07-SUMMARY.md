---
phase: 07-forms-form-fields
plan: 07
subsystem: forms
tags: [zustand, zod, forms, form-array]

# Dependency graph
requires:
  - phase: 07-forms-form-fields
    provides: "zodSyncValidator (07-04), createArray/getArrayControl/getArrayState + FormArrayAction contract (07-03)"
provides:
  - "useFormArray acepta z.array(elementSchema) para derivar el ArraySchema inicial via zodSyncValidator, con paridad total frente a control/object (D-21)"
  - "pushValue(value) en FormArray -- agrega items nuevos validados sin que el caller arme el ControlSchema a mano"
  - "createArray/CreateArrayOptions extendido con elementSchema?: ZodType<T> (closure-only) para que pushValue valide items agregados dinamicamente despues del montaje"
affects: [07-08, 07-09, 07-10, 07-11]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Zod-array overload en hooks de forms: type-guard `\"safeParse\" in schema` distingue ZodArray de ArraySchema reactivo crudo (mismo criterio usado en 07-06 para control/object)"
    - "elementSchema como closure-only en CreateArrayOptions -- no se expone en el state reactivo publico, solo se usa internamente para derivar validators en pushValue"

key-files:
  created: []
  modified:
    - src/modules/forms/types/array.ts
    - src/modules/forms/contexts/array.ts
    - src/modules/forms/hooks/use-form-array.ts

key-decisions:
  - "pushValue construye el ControlSchema internamente ({ value, validators: [zodSyncValidator(elementSchema)] }) reusando exactamente el mismo patron que push existente (mismo getArrayControl/getArrayState/set), solo que el caller ya no arma el ControlSchema a mano"
  - "Cast `as ArraySchema<T>` en use-form-array.ts al mapear opt.initial -- ArraySchema<T> es un tipo condicional (T extends object ? ObjectSchema<T> : ControlSchema<T>) que TS no puede resolver sobre un T generico; el mismo problema estructural ya existe en FormArrayAction.push, que usa ControlSchema<T> plano en vez del condicional"

requirements-completed: [FORM-01, FORM-02]

# Metrics
duration: ~12min
completed: 2026-07-10
---

# Phase 07 Plan 07: FormArray Zod parity (pushValue + z.array overload) Summary

**`useFormArray` acepta `z.array(elementSchema)` para derivar items iniciales via `zodSyncValidator`, y `pushValue(value)` agrega items nuevos validados sin que el consumidor arme el `ControlSchema` a mano -- FormArray alcanza paridad completa con FormObject/FormControl en la migracion Zod (D-21).**

## Performance

- **Duration:** ~12 min
- **Tasks:** 2/2 completados
- **Files modified:** 3

## Accomplishments
- `FormArrayAction<T>` gana `pushValue: (value: T) => void`, implementado en `createArray` reusando el mismo patron interno que `push` (`getArrayControl` + `getArrayState` + `set`)
- `CreateArrayOptions<T, P>` extendido con `elementSchema?: ZodType<T>` capturado por closure de la factory -- no forma parte del state reactivo publico
- `useFormArray` acepta `ZodArray<any> | ArraySchema<T>` como primer parametro; con Zod, mapea `opt.initial ?? []` a items validados via `zodSyncValidator(schema.element)` y propaga `elementSchema` a `createArray` para que `pushValue` siga validando items agregados dinamicamente despues del montaje
- Backward-compat verificada: pasar un `ArraySchema` reactivo crudo (sin Zod) sigue funcionando exactamente igual, y `pushValue` sin `elementSchema` cae a un `ControlSchema` minimo `{ value }` sin validators

## Task Commits

Cada task fue commiteado atomicamente:

1. **Task 1: contexts/array.ts + types/array.ts -- elementSchema por closure y pushValue** - `49ee392` (feat)
2. **Task 2: hooks/use-form-array.ts -- overload Zod (z.array) para items iniciales (D-21)** - `e996c88` (feat)

## Files Created/Modified
- `src/modules/forms/types/array.ts` - `FormArrayAction<T>` gana `pushValue: (value: T) => void`
- `src/modules/forms/contexts/array.ts` - `CreateArrayOptions` gana `elementSchema?: ZodType<T>`; `createArray` implementa `pushValue` usando `zodSyncValidator(elementSchema)` cuando esta definido, backward-compat con `{ value }` minimo cuando no lo esta
- `src/modules/forms/hooks/use-form-array.ts` - `useFormArray` acepta `ZodArray<any> | ArraySchema<T>`; nueva opcion `initial?: T[]`; type-guard `"safeParse" in schema` deriva el `ArraySchema<T>` inicial y propaga `elementSchema` a `createArray`

## Decisions Made
- `pushValue` replica el patron exacto de `push` (mismo `getArrayControl`/`getArrayState`/`set`) para minimizar drift entre ambos metodos -- la unica diferencia es que `pushValue` arma el `ControlSchema` a partir de `value` en vez de recibirlo ya armado
- El cast `as ArraySchema<T>` en `use-form-array.ts` es necesario porque `ArraySchema<T>` usa un tipo condicional (`T extends object ? ObjectSchema<T> : ControlSchema<T>`) que TypeScript no puede resolver sobre un `T` generico no acotado -- el mismo problema estructural preexiste en `FormArrayAction.push`, cuya firma usa `ControlSchema<T> | AbstractStore<T>` plano (sin el condicional) precisamente por esta limitacion

## Deviations from Plan

None - plan ejecutado exactamente como esta escrito. La referencia del plan a "mismo type-guard de 07-06" se interpreto directamente segun la especificacion textual del plan (`"safeParse" in schema`) ya que 07-06 es un plan hermano de wave 3 que corre en paralelo en otro worktree y no esta mergeado en este branch al momento de ejecutar -- el criterio usado es identico al que describe el plan, sin necesidad de leer el codigo de 07-06.

## Issues Encountered
- `tsc --noEmit` inicialmente fallaba en `use-form-array.ts` al asignar el array mapeado de `opt.initial` directamente a una variable tipada `ArraySchema<T>` (el tipo condicional de `ArraySchema<T>` no se resuelve sobre `T` generico). Resuelto con un cast explicito `as ArraySchema<T>`, consistente con la limitacion estructural ya presente en `FormArrayAction.push`. Verificado con `bunx tsc --noEmit | grep -c use-form-array` → 0.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- FormArray, FormObject y FormControl (07-04/07-06) comparten ahora el mismo contrato Zod-first (D-21 cerrado): `schema` acepta tanto la forma reactiva cruda como un schema Zod, y las mutaciones dinamicas (`pushValue` en array) validan con el mismo `elementSchema` que los items iniciales
- `bun run scripts/check-foundations.ts` sigue verde (Phase 5 invariantes intactas, sin afectar por este cambio)
- Smoke test manual ejecutado localmente (no persistido, `scripts/` no tiene test runner formal en este template): `pushValue` con `elementSchema` valida correctamente items validos e invalidos; `pushValue` sin `elementSchema` mantiene backward-compat con `ControlSchema` minimo
- Sin bloqueos para 07-08 en adelante

## Self-Check: PASSED

- FOUND: src/modules/forms/types/array.ts
- FOUND: src/modules/forms/contexts/array.ts
- FOUND: src/modules/forms/hooks/use-form-array.ts
- FOUND commit: 49ee392
- FOUND commit: e996c88

---
*Phase: 07-forms-form-fields*
*Completed: 2026-07-10*
