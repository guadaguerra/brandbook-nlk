---
phase: 07-forms-form-fields
plan: 15
subsystem: forms
tags: [zod, forms, hooks, zustand, validation, type-safety]

# Dependency graph
requires:
  - phase: 07-forms-form-fields (07-14)
    provides: "createObject(FormObjectSchema) + createArray(ZodType, { initial }) Zod-nativos"
  - phase: 07-forms-form-fields (07-13)
    provides: "createControl(ZodType) + useDebounce/useDebounceMap con delay por-invocacion"
  - phase: 07-forms-form-fields (07-12)
    provides: "types retipados a ZodType + FormObjectSchema (types/object.ts)"
provides:
  - "useFormObject<S extends ZodObject>(schema): deriva fieldMap de schema.shape; z.infer<S> infiere T (D-27)"
  - "useFormControl<S extends ZodType<any>>(schema): pasa el schema directo a createControl (D-26/D-27)"
  - "useFormArray<S extends ZodArray<ZodType>>(schema, { initial }): pasa schema.element directo a createArray (D-27/D-30)"
  - "useAsyncFieldValidation ELIMINADO -- validacion async server-backed se declara dentro del Zod schema (D-28)"
  - "getControlByPath sin dead code: throw defensivo inalcanzable (Audit Finding 8 cerrado)"
affects: [07-16, 07-17, 07-18, 07-19]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "los 3 hooks raiz aceptan un unico Zod schema restringido por generic bound (ZodObject / ZodType<any> / ZodArray<ZodType>), infiriendo T via z.infer<S> sin anotacion en el call-site"
    - "cero ramas isZodSchema/safeParse: no hay deteccion runtime crudo-vs-Zod; Zod es el unico contrato"
    - "validacion async server-backed vive dentro del schema (.refine(async) + meta debounce), no en un hook dedicado"

key-files:
  created: []
  modified:
    - src/modules/forms/hooks/use-form-object.ts
    - src/modules/forms/hooks/use-form-control.ts
    - src/modules/forms/hooks/use-form-array.ts
    - src/modules/forms/hooks/use-control-context.ts
    - src/modules/forms/hooks/index.ts
    - src/modules/forms/hooks/use-async-field-validation.ts (ELIMINADO)

key-decisions:
  - "useFormControl usa bound ZodType<any> (no bare ZodType): con el bound crudo z.infer<S> se resuelve a unknown y rompe el retorno FormControl<z.infer<S>>; ZodType<any> preserva la inferencia del schema concreto pasado en el call-site"
  - "useFormArray recupera el tipo del elemento con z.infer<S>[number] + cast de schema.element: ZodArray<ZodType> pierde el output del elemento (unknown) a nivel de constraint"
  - "el barrel raiz del modulo (index.ts) no requirio edicion: re-exporta hooks via 'export * from ./hooks' y no tenia linea dedicada a useAsyncFieldValidation"

patterns-established:
  - "generic bound como restriccion de tipo real del schema en cada hook raiz (compile-time error al pasar el tipo incorrecto)"
  - "el valor inicial y el field-override viven en el schema (.default() / shape), no en opciones del hook (D-30)"

requirements-completed: [FORM-01, FORM-02, FORM-04]

# Metrics
duration: ~15min
completed: 2026-07-11
---

# Phase 7 Plan 15: Hooks raiz Zod-nativos + eliminar useAsyncFieldValidation Summary

**Los 3 hooks raiz del motor (`useFormObject`/`useFormControl`/`useFormArray`) aceptan ahora un unico Zod schema restringido por generic bound real (`ZodObject` / `ZodType<any>` / `ZodArray<ZodType>`), infiriendo `T` via `z.infer<S>` sin anotacion en el call-site; `useAsyncFieldValidation` fue eliminado (la validacion async server-backed se declara dentro del propio schema, D-28) y el ultimo hallazgo de auditoria abierto (Finding 8, dead code en `getControlByPath`) queda cerrado con un throw defensivo inalcanzable.**

## Performance

- **Duration:** ~15 min
- **Completed:** 2026-07-11
- **Tasks:** 3
- **Files modified:** 6 (5 modified + 1 deleted)

## Accomplishments
- `useFormObject<S extends ZodObject>`: elimina `isZodSchema`/`deriveObjectSchema`; deriva el `fieldMap` iterando `schema.shape` (cada valor ya es un Zod schema pasado directo a `createObject`). `UseFormObjectProps` queda como tipo vacio reservado (sin `debounce`/`initial`/`fields`, D-30). Pasar `z.string()` es error de compilacion (verificado con snippet ad-hoc).
- `useFormControl<S extends ZodType<any>>`: elimina `isZodSchema`; pasa el schema directo a `createControl` sin construir `ControlSchema` intermedio. `UseFormControl` conserva solo `name`/`control`.
- `useFormArray<S extends ZodArray<ZodType>>`: elimina la rama `"safeParse" in schema`; una sola linea `createArray(schema.element, { initial })` reemplaza toda la logica vieja de mapear items a `ControlSchema`. `UseFormArrayProps` conserva `initial` (items runtime reales, D-30 solo elimina `initial` de object/control).
- `use-async-field-validation.ts` eliminado del modulo; `hooks/index.ts` deja de re-exportarlo. El barrel raiz no tenia linea dedicada (confirmado por grep).
- `getControlByPath`: el `return currentStore` inalcanzable se reemplaza por `throw new Error("unreachable: ...")` documentado (Audit Finding 8 / T-07-25 cerrado con garantia verificable).

## Task Commits

1. **Task 1: useFormObject/useFormControl -- schema unico restringido por tipo** - `5cc7309` (refactor)
2. **Task 2: useFormArray Zod-nativo + eliminar useAsyncFieldValidation + barrels** - `fb7181d` (refactor)
3. **Task 3: cerrar Audit Finding 8 (dead code en getControlByPath)** - `b09eb66` (refactor)

**Plan metadata:** (final docs commit)

## Files Created/Modified
- `src/modules/forms/hooks/use-form-object.ts` - `useFormObject<S extends ZodObject>`; fieldMap desde `schema.shape`; sin `isZodSchema`/`deriveObjectSchema`
- `src/modules/forms/hooks/use-form-control.ts` - `useFormControl<S extends ZodType<any>>`; schema directo a `createControl`; controller tipado `ControlStore<z.infer<S>>`
- `src/modules/forms/hooks/use-form-array.ts` - `useFormArray<S extends ZodArray<ZodType>>`; `createArray(schema.element, { initial })`; sin rama cruda
- `src/modules/forms/hooks/use-control-context.ts` - `getControlByPath` con throw defensivo inalcanzable en vez de dead code
- `src/modules/forms/hooks/index.ts` - quitado `export * from "./use-async-field-validation"`
- `src/modules/forms/hooks/use-async-field-validation.ts` - ELIMINADO (D-28)

## Decisions Made
- **`useFormControl` usa `S extends ZodType<any>`, no bare `ZodType`.** Con el bound crudo, `z.infer<S>` colapsa a `unknown` a nivel de constraint y el retorno anotado `FormControl<z.infer<S>>` no compila. `ZodType<any>` preserva la inferencia del schema concreto que el consumidor pasa en el call-site (el plan ya especificaba "ZodType(any)").
- **`useFormArray` recupera el tipo del elemento con `z.infer<S>[number]`.** `ZodArray<ZodType>` expone `.element` como `ZodType` con output `unknown`; se castea `schema.element as ZodType<z.infer<S>[number]>` para que `createArray` infiera el tipo correcto y el retorno `FormArray<z.infer<S>[number]>` compile.
- **Barrel raiz sin edicion.** `src/modules/forms/index.ts` re-exporta via `export * from "./hooks"` y no referenciaba `useAsyncFieldValidation` por nombre; grep confirma 0 referencias tras eliminar la linea en `hooks/index.ts`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Anotacion de tipo en el controller de useFormControl**
- **Found during:** Task 1 (use-form-control.ts)
- **Issue:** El retorno anotado `FormControl<z.infer<S>>` que pide el plan no compila con `useStore(controller)` cuando `controller` es una union `ControlStore | ControlStore<unknown> | ControlStore<z.infer<S>>` (opt.control es `ControlStore<any>`, el created infiere `unknown` desde `S`).
- **Fix:** Se tipo explicitamente `const controller: ControlStore<z.infer<S>> = opt.control ?? contextControl ?? createdControl` y se fijo el bound a `ZodType<any>`. Cero cambio de comportamiento; solo colapsa la union al tipo esperado.
- **Files modified:** src/modules/forms/hooks/use-form-control.ts
- **Verification:** `bunx tsc --noEmit` sin errores en el archivo; snippet ad-hoc confirma `useFormControl(z.string())` OK.
- **Committed in:** 5cc7309 (Task 1 commit)

**2. [Rule 3 - Blocking] Cast de schema.element en useFormArray**
- **Found during:** Task 2 (use-form-array.ts)
- **Issue:** `ZodArray<ZodType>.element` tiene output `unknown` a nivel de constraint, asi que `createArray(schema.element)` infiere `T = unknown` y el retorno `FormArray<z.infer<S>[number]>` no compila.
- **Fix:** `createArray(schema.element as ZodType<z.infer<S>[number]>, { ... })` con comentario inline explicando la perdida de tipo. El valor runtime es identico; el cast solo recupera el tipo del elemento que `z.infer<S>[number]` ya conoce.
- **Files modified:** src/modules/forms/hooks/use-form-array.ts
- **Verification:** `bunx tsc --noEmit` sin errores en el archivo.
- **Committed in:** fb7181d (Task 2 commit)

---

**Total deviations:** 2 auto-fixed (2 blocking type-plumbing)
**Impact on plan:** Ambos son ajustes de tipado necesarios para que las firmas de retorno restringidas que el propio plan mandata compilen. Cero cambio de comportamiento runtime, cero scope creep -- el plan ya anticipaba el bound `ZodType(any)` para control.

## Issues Encountered
- **tsc 17 -> 13.** Los 9 errores que los 3 hooks aportaban en el baseline 07-14 (`use-form-array.ts` ×4, `use-form-object.ts` ×3, `use-form-control.ts` ×2) quedaron cerrados. Los 13 restantes viven todos en consumidores downstream aun no migrados, cerrados por las waves siguientes:
  - `components/{checkbox,input,radio,select,textarea}.tsx` (2 c/u = 10) -> importan `ParseFn` (eliminado en 07-12) y usan la firma vieja de `useFormControl` -> **07-17/07-18**.
  - `src/app/(dev)/showcase/components/forms-section.tsx` (2) -> importa `useAsyncFieldValidation` (ahora eliminado, D-28) + un `value` con `any` implicito -> el showcase se rewirea para declarar la validacion async dentro del schema en **07-18/07-19**.
  - `scripts/check-foundations.ts` (1) -> invariantes v1 con la shape vieja -> **07-19**.
- Ningun error tsc se origina en los archivos de este plan (verificado con filtro por archivo).
- **Prettier semicolons (preexistente, NO introducido por este plan).** El modulo `forms/` es codigo preexistente del dueno escrito sin semicolons; los cambios respetan el estilo circundante. Normalizacion module-wide diferida a 07-19.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Los 3 puntos de entrada publicos del motor son Zod-nativos y type-safe: los componentes (07-17), el `<Form>` orquestador y el showcase (07-18) pueden consumir `useFormObject`/`useFormControl`/`useFormArray` con inferencia automatica de `z.infer<S>`.
- `useAsyncFieldValidation` eliminado: el showcase (07-18/07-19) debe migrar su chequeo fake de email a `.refine(async)` dentro del schema (D-28).
- Blocker esperado y planificado: 13 errores tsc en consumidores downstream, resueltos progresivamente hasta 07-19.

## Self-Check: PASSED

---
*Phase: 07-forms-form-fields*
*Completed: 2026-07-11*
