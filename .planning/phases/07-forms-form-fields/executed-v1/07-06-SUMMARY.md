---
phase: 07-forms-form-fields
plan: 06
subsystem: forms
tags: [zod, zustand, react-hooks, form-engine]

# Dependency graph
requires:
  - phase: 07-forms-form-fields
    provides: "zodSyncValidator (07-04) que adapta un ZodType a ValidatorFn del motor reactivo; createObject/createControl (07-03) con lazy-init via useState"
provides:
  - "useFormObject acepta un Zod object schema como fuente de validacion, derivando un ControlSchema por campo via schema.shape[key]"
  - "useFormControl acepta un Zod schema directo para controles standalone sin objeto padre"
  - "Precedencia field-override (opt.fields) > derivado del schema en useFormObject (D-08)"
affects: [07-07, 07-08, 07-09, 07-10, 07-11]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Type-guard runtime (typeof schema.safeParse === 'function') para distinguir un Zod schema de un ObjectSchema/ControlSchema reactivo crudo -- soporte dual sin overloads separados"
    - "Derivacion de ObjectSchema desde ZodObject.shape, envolviendo cada campo con zodSyncValidator"

key-files:
  created: []
  modified:
    - src/modules/forms/hooks/use-form-object.ts
    - src/modules/forms/hooks/use-form-control.ts

key-decisions:
  - "El type-guard isZodSchema se duplica (no se extrae a zod-adapter.ts) porque el plan solo declara use-form-object.ts y use-form-control.ts en files_modified -- evita tocar un archivo fuera de scope declarado"
  - "opt.fields?.[key] ?? zodSchema.shape[key] implementa field-override > derivado (D-08) exactamente como especifica el plan"

patterns-established:
  - "Hooks del motor de forms aceptan `ZodType<T> | SchemaCrudo<T>` como primer parametro, resuelto en runtime con isZodSchema -- patron a replicar si aparecen mas hooks del motor"

requirements-completed: [FORM-01, FORM-02]

# Metrics
duration: 20min
completed: 2026-07-10
---

# Phase 07 Plan 06: Zod wiring para useFormObject/useFormControl Summary

**useFormObject y useFormControl ahora aceptan un Zod schema directo (object schema para useFormObject, cualquier ZodType para useFormControl standalone), derivando el ControlSchema reactivo por campo via `zodSyncValidator`, con precedencia field-override > derivado (D-08) y backward-compat total con el ObjectSchema/ControlSchema crudo.**

## Performance

- **Duration:** ~20 min
- **Completed:** 2026-07-10
- **Tasks:** 2/2
- **Files modified:** 2

## Accomplishments
- `useFormObject(z.object({...}), { initial, fields })` deriva un `ObjectSchema<T>` local iterando `zodSchema.shape`, con `opt.fields?.[key] ?? shape[key]` implementando la precedencia field-override > derivado (D-08)
- `useFormControl(z.string()..., { initial })` construye un `ControlSchema<T>` standalone envuelto con `zodSyncValidator`, sin afectar el flujo `<Input name="x" />` que resuelve via contexto
- Ambos hooks mantienen el soporte del `ObjectSchema`/`ControlSchema` reactivo crudo sin cambios de comportamiento (composicion de sub-formularios)

## Task Commits

Each task was committed atomically:

1. **Task 1: useFormObject -- overload Zod con derivacion por campo y field-override (D-08)** - `ccb0e30` (feat)
2. **Task 2: useFormControl -- soporte de Zod schema standalone (D-08)** - `061e49f` (feat)

## Files Created/Modified
- `src/modules/forms/hooks/use-form-object.ts` - overload `ZodType<T> | ObjectSchema<T>`, helper `deriveObjectSchema` (itera `zodSchema.shape`, aplica field-override), type-guard `isZodSchema`, nuevas opciones `initial`/`fields` en `UseFormObjectProps<T>`
- `src/modules/forms/hooks/use-form-control.ts` - overload `ZodType<T> | ControlSchema<T>`, construccion inline de `ControlSchema<T>` cuando `schema` es Zod, nueva opcion `initial` en `UseFormControl<T>`

## Decisions Made
- **isZodSchema duplicado en cada hook** en vez de extraido a `functions/zod-adapter.ts`: el plan declara `files_modified: [use-form-object.ts, use-form-control.ts]` explicitamente; tocar `zod-adapter.ts` (fuera de esa lista) se evito para no generar un diff fuera del scope declarado del plan. Es un trade-off DRY vs scope-discipline -- ambas copias son idénticas de 3 líneas.
- **`T extends object` en vez de `T extends Object`** en `UseFormObjectProps<T>` (el archivo original usaba `Object` con mayúscula en la firma de `useFormObject`): se necesitaba `object` (minúscula) para satisfacer el constraint de `ObjectSchema<T extends object>` al pasar `T` a `deriveObjectSchema` y a las nuevas opciones `initial`/`fields`. `useFormObject` mantiene su firma pública `T extends object = any` (antes `Object`), cambio de tipo puro sin impacto runtime -- verificado con `bunx tsc --noEmit` (0 errores en el archivo) y con los call-sites existentes (`form.tsx`, que pasa un `ObjectSchema` crudo) compilando sin cambios.

## Deviations from Plan

None - plan ejecutado tal como se especifico. Las dos decisiones arriba son ajustes de implementación dentro del scope de las tasks (no arquitectónicos), documentadas por transparencia.

## Issues Encountered
- El worktree no tenía `node_modules` (no versionado). Se creó un symlink temporal a `node_modules` del repo principal solo para correr `bunx tsc --noEmit` y `bun run scripts/check-foundations.ts` de verificación, y se eliminó antes de commitear (no aparece en `git status`, no fue trackeado).
- `bunx tsc --noEmit` reporta 1 error preexistente no relacionado (`src/app/layout.tsx(38,56): Cannot find name 'LayoutProps'`) -- artefacto de tipos de rutas generados por Next (`.next/dev/types`) ausentes en un worktree sin build previo, no causado por este plan. Los greps de verify especificados (`use-form-object`, `use-form-control`) devuelven 0 según lo requerido.

## Next Phase Readiness
- `useFormObject`/`useFormControl` ya aceptan Zod como fuente única de validación (D-05 concretado). Los planes siguientes de la wave 3 (componentes de campo, forms de auth, etc.) pueden consumir estos hooks pasando directamente el Zod schema del `server/validator.ts` correspondiente en lugar de construir un `ObjectSchema`/`ControlSchema` a mano.
- Sin bloqueos.

---
*Phase: 07-forms-form-fields*
*Completed: 2026-07-10*

## Self-Check: PASSED

- FOUND: src/modules/forms/hooks/use-form-object.ts
- FOUND: src/modules/forms/hooks/use-form-control.ts
- FOUND: .planning/phases/07-forms-form-fields/07-06-SUMMARY.md
- FOUND: ccb0e30 (Task 1 commit)
- FOUND: 061e49f (Task 2 commit)
- FOUND: 952cef8 (Summary commit)
