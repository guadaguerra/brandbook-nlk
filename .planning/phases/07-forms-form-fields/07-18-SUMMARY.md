---
phase: 07-forms-form-fields
plan: 18
subsystem: forms
tags: [zod, forms, showcase, async-validation, nesting, checkpoint]

# Dependency graph
requires:
  - phase: 07-forms-form-fields (07-16)
    provides: "<Form> lee zodSchema del store (D-32) + action tipado condicional sobre formData (D-33)"
  - phase: 07-forms-form-fields (07-17)
    provides: "field primitives con prop schema?: ZodType (Zod-nativo)"
provides:
  - "showcase /showcase reescrito a la API Zod-nativa (sin asFormAction, sin <Form schema>, sin useAsyncFieldValidation)"
  - "split sync/async por campo via interseccion .and() + marcador .meta({ async: true }) (D-28 revisado)"
  - "prellenado object/array-level via .default() con jerarquia sobre per-campo (D-35)"
  - "anidamiento object/array-en-object Zod-native, recursivo a cualquier profundidad (D-36)"
  - "inferencia del resultado del action hacia onSuccess (D-37)"
affects: [07-19]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "async por campo = sync.and(asyncLeaf.meta({ async: true, debounce })): getFieldConfig aplana la interseccion (recursivo) y clasifica leaves por el marcador -- side-effect-free (solo lee .meta, nunca ejecuta). Sync instantaneo, async debounced; submit gate corre el schema completo (safeParseAsync)"
    - "un field z.object/z.array del shape materializa un FormObject/FormArray anidado (materializeField dispatch por getSchemaKind); debounce de hijos keyeado por path punteado (address.street) sobre el Map raiz"
    - ".default({...}) a nivel objeto/array prellena modo edicion; extraido via _zod.def.defaultValue SIN parsear (no dispara async); jerarquia superior al .default() por-campo"
    - "<Form> infiere R de la tupla [error, R] del action y lo tipa en onSuccess(data: R)"

key-files:
  created:
    - src/modules/forms/functions/materialize.ts
    - src/app/(dev)/showcase/components/forms-demo.email-check.validator.ts
    - src/app/(dev)/showcase/components/profile-demo.validator.ts
    - src/app/(dev)/showcase/components/profile-section.tsx
    - src/app/(dev)/showcase/components/experience-demo.validator.ts
    - src/app/(dev)/showcase/components/experience-section.tsx
  modified:
    - src/app/(dev)/showcase/components/forms-demo.validator.ts
    - src/app/(dev)/showcase/components/forms-demo.actions.ts
    - src/app/(dev)/showcase/components/forms-demo.email-check.actions.ts
    - src/app/(dev)/showcase/components/forms-section.tsx
    - src/app/(dev)/showcase/page.tsx
    - src/modules/forms/functions/zod-adapter.ts
    - src/modules/forms/functions/control.ts
    - src/modules/forms/functions/object.ts
    - src/modules/forms/functions/array.ts
    - src/modules/forms/contexts/control.ts
    - src/modules/forms/contexts/object.ts
    - src/modules/forms/contexts/array.ts
    - src/modules/forms/components/form.tsx
    - src/modules/forms/hooks/use-form-object.ts
    - src/modules/forms/hooks/use-form-array.ts
    - src/modules/forms/types/index.ts
    - scripts/check-foundations.ts
    - AGENTS.md

key-decisions:
  - "Checkpoint human-verify: durante el recorrido visual aparecieron 3 bugs encadenados que se corrigieron antes de aprobar. (1) forms-demo.email-check.actions.ts exportaba un schema Zod desde un archivo 'use server' -> Next crashea la evaluacion del modulo; el schema se movio a un validator dedicado. (2) createControl disparaba validacion async en el constructor (que corre en render) -> setState-in-render. (3) zodSyncValidator corria safeParse sobre un schema async, invocando el cuerpo del refine (server action) en render -- Zod ejecuta el predicado async ANTES de tirar $ZodAsyncError."
  - "D-28 revisado (supersede el modelo 'async dentro del schema en la misma cadena'): sync y async se SEPARAN via interseccion. Zod acopla sync+async en un schema unico y su safeParse sync invoca los refines async; la unica forma side-effect-free de separar es estructural (.and()) + marcador .meta({ async: true }) por leaf. El motor aplana recursivamente (soporta sync.and(async.and(sync))) y clasifica sin ejecutar."
  - "D-35: .default() a nivel objeto/array tiene jerarquia superior al per-campo. .default() de Zod tipa el valor completo; prellenados parciales caen al per-field default en runtime pero el call-site necesita el objeto completo o cast."
  - "D-36: la agregacion (getObjectState/getArrayState), el sync-chain (syncFromChild via parent) y getControlByPath (dot-path) YA soportaban profundidad -- el anidamiento solo agrega el dispatch (materializeField) que elige createControl/createObject/createArray. Import circular contexts<->functions resuelto en runtime (llamadas lazy)."
  - "D-37: onSuccess recibe R inferido del action, eliminando el unknown/cast de v1."

requirements-completed: [FORM-01, FORM-02, FORM-03, FORM-04]

human-verification:
  status: approved
  gate: "checkpoint:human-verify (Task 3) -- recorrido visual de /showcase"
  notes: "El dueno recorrio /showcase y aprobo: formato email instantaneo + email-taken debounced, consola limpia, forms anidados + arrays (Profile) y useFormArray-de-objetos con reordenamiento + anidamiento de 3 niveles (Experience). Verificacion automatica: bun run build OK, check-foundations con invariantes Wave 0 #7 (split) y #8 (nesting/defaults), tsc 0."
---

## Resumen

Reescritura del demo `/showcase` a la API Zod-nativa completa (Task 1-2) y resolucion del checkpoint `human-verify` (Task 3), que expuso y corrigio 3 bugs de infraestructura y motivo 4 refinements de API pedidos por el dueno durante el review (D-35/D-36/D-37 + D-28 revisado).

El motor de forms quedo con validacion sync/async separada por interseccion, anidamiento object/array recursivo Zod-native, prellenado de modo edicion via `.default()` a nivel objeto/array, e inferencia del resultado del `action` hacia `onSuccess`. El showcase demuestra los tres: el form async (email format instantaneo + taken debounced), `ProfileSection` (objeto anidado + array dinamico, prellenado edit-mode) y `ExperienceSection` (`useFormArray` de objetos con reordenamiento y anidamiento de 3 niveles).

## Self-Check: PASSED
