---
phase: 07-forms-form-fields
plan: 16
subsystem: forms
tags: [zod, forms, form-component, type-safety, zustand, submit-gate]

# Dependency graph
requires:
  - phase: 07-forms-form-fields (07-15)
    provides: "useFormObject<S extends ZodObject>(schema) Zod-nativo -- deriva fieldMap de schema.shape"
provides:
  - "<Form store action> sin prop schema: el gate de submit lee el ZodObject original de store.getState().zodSchema y corre safeParseAsync sobre el VALOR AGREGADO (D-32)"
  - "FormProps<T, FD> generico sobre el flag formData: action tipa exactamente (data: T) => ... con formData omitido, (data: FormData) => ... con formData=true, sin cast externo (D-33)"
  - "FormObjectState<T>.zodSchema: ZodType<T> -- el ZodObject original expuesto en el store del objeto (poblado por createObject/useFormObject)"
affects: [07-17, 07-18, 07-19]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "el ZodObject original vive en el store (FormObjectState.zodSchema), no en props de <Form> -- schema single-source, sin drift"
    - "action tipado condicional sobre el flag formData via FormAction<T, FD> + NoInfer<T> para anclar T exclusivamente al store"

key-files:
  created: []
  modified:
    - src/modules/forms/components/form.tsx
    - src/modules/forms/types/object.ts
    - src/modules/forms/contexts/object.ts
    - src/modules/forms/hooks/use-form-object.ts

key-decisions:
  - "El ZodObject original NO estaba expuesto en el store tras 07-15 (createObject solo guardaba `schema` = el mapa por-campo derivado). Se agrego un campo distinto `zodSchema: ZodType<T>` a FormObjectState, opcion `zodSchema` en createObject, poblado por useFormObject -- desviacion documentada (types/object.ts, contexts/object.ts, use-form-object.ts fuera del files_modified declarado)"
  - "action usa NoInfer<T> (TS 5.4+, disponible en 5.9.3): sin el, con formData=true TS infiere T del parametro FormData de la accion en vez de anclarlo al store (FormObjectStore<FormData>). NoInfer deja a `store` como unico ancla de T y a `formData` como unico ancla de FD"

requirements-completed: [FORM-02, FORM-03]

# Metrics
duration: ~20min
completed: 2026-07-11
---

# Phase 7 Plan 16: `<Form>` store-native schema (D-32) + action tipado condicional (D-33) Summary

**`<Form>` deja de recibir la prop `schema`: el gate real de submit lee el ZodObject original desde `store.getState().zodSchema` y corre `safeParseAsync` sobre el valor agregado (D-32, schema single-source sin drift); y `FormProps<T, FD>` se vuelve generico sobre el flag `formData`, tipando `action` exactamente `(data: T) => ...` cuando `formData` se omite (default) y `(data: FormData) => ...` cuando es `true` (D-33), eliminando el cast `asFormAction` que el showcase de v1 tuvo que introducir.**

## Performance

- **Duration:** ~20 min
- **Completed:** 2026-07-11
- **Tasks:** 1
- **Files modified:** 4

## Accomplishments
- **D-32 (schema desde el store):** `<Form>` ya no declara la prop `schema: ZodType<T>`. El submit handler cambia `schema.safeParseAsync(state.value)` por `store.getState().zodSchema.safeParseAsync(state.value)`. El schema deja de duplicarse (antes vivia una vez en el store via `useFormObject(X)` y otra como prop de `<Form>`) -- ahora es single-source.
- **Gap de interfaz resuelto:** el ZodObject original NO estaba expuesto tras 07-15 (`createObject` guardaba `schema` = `FormObjectSchema<T>`, el mapa por-campo derivado, no el ZodObject completo que hace falta para `safeParseAsync` sobre el valor agregado). Se agrego `readonly zodSchema: ZodType<T>` a `FormObjectState`, una opcion `zodSchema?: ZodType<any>` a `createObject`, y `useFormObject` la puebla con el `schema` que recibe.
- **D-33 (action tipado condicional):** `FormProps<T, FD extends boolean = false, E>` + `BaseFormProps<T, FD>`. Nuevo `FormAction<T, FD>` condicional: `FD extends true ? (data: FormData) => ... : (data: T) => ...`. `formData` pasa de `boolean` a `FD`. `Form` se declara `function Form<T, FD extends boolean = false>(...)`. Con `formData` omitido, `action={signIn}` (donde `signIn: (body: SignInBody) => Promise<[...]>`) tipa exacto sin cast externo.
- **Gate + bridge intactos (Audit Findings 1 y 7):** `markAllAsTouched`, distribucion de issues via `getControlByPath`+`distillIssue`, gate `isPending`, `setSubmitting`/`setFormError`, bridge `details.fields → campo` vs `formError`, y `resetOnSuccess` -- ninguno cambio de logica; solo la fuente del schema y el tipo de accion.
- **D-17 sin cambios:** verificado por grep que `<Form>` nunca importa `@/modules/toast`/`useToast` (0 ocurrencias).

## Task Commits

1. **Task 1: store-native submit schema (D-32) + conditional action type (D-33)** - `e186dc6` (refactor)

**Plan metadata:** (final docs commit)

## Files Created/Modified
- `src/modules/forms/components/form.tsx` - quita prop `schema`; `FormProps<T, FD, E>` generico; `FormAction<T, FD>` condicional con `NoInfer<T>`; submit gate lee `store.getState().zodSchema`; cast interno documentado en la invocacion real de `action`
- `src/modules/forms/types/object.ts` - `FormObjectState<T>` gana `readonly zodSchema: ZodType<T>` (el ZodObject original, distinto del mapa `schema`)
- `src/modules/forms/contexts/object.ts` - `CreateObjectOptions` gana `zodSchema?: ZodType<any>`; `createObject` lo puebla en el estado del store
- `src/modules/forms/hooks/use-form-object.ts` - `createObject(fieldMap, { debounce, zodSchema: schema })` -- expone el ZodObject original al store

## Decisions Made
- **`zodSchema` es un campo DISTINTO de `schema`.** `schema: FormObjectSchema<T>` es el mapa por-campo derivado (un `ZodType | AbstractStore` por campo). `<Form>` necesita el ZodObject completo para `safeParseAsync` sobre el valor AGREGADO, no field-por-field. Se agrego `zodSchema: ZodType<T>` en vez de reusar `schema`.
- **`NoInfer<T>` en `action`/`onSubmit`.** Con el `FormAction<T, FD>` condicional, `<Form store={form.store} formData action={upload} />` hacia que TS infiriera `T = FormData` (del parametro de `upload`) en vez de anclarlo al `store`, produciendo `FormObjectStore<{email}> no asignable a FormObjectStore<FormData>`. `NoInfer<T>` (intrinsic desde TS 5.4, disponible en 5.9.3) deja a `store` como unico ancla de `T` y a `formData` como unico ancla de `FD`. Ambos branches (plain + multipart) tipan sin cast externo -- verificado con snippet ad-hoc.
- **Cast interno en la invocacion de `action`.** La precision de tipo vive en la firma PUBLICA (`FormAction<T, FD>`); dentro de `handleOnSubmit` el flag `formData` real determina el `payload` en runtime, asi que la llamada usa un cast explicito documentado `(action as (data: T | FormData) => ...)(payload)` -- mismo patron ya usado en el resto del motor.

## Deviations from Plan

### Auto-added interface plumbing (anticipada por el plan)

**1. [Rule 3 - Blocking] Exponer el ZodObject original en el store (fuera del files_modified declarado)**
- **Found during:** Task 1 (resolucion del gap de interfaz que el propio plan mandaba confirmar)
- **Issue:** El plan declara `files_modified: [src/modules/forms/components/form.tsx]`, pero `<Form>` no podia leer el ZodObject del store porque tras 07-15 `createObject` solo guardaba el mapa por-campo (`schema`), no el ZodObject original. La nota `<interfaces>` del plan anticipa exactamente este caso: "si el ZodObject original no esta expuesto en el store todavia, agregar un campo `readonly zodSchema: S` a FormObjectState en este mismo plan ... es una desviacion documentada, no silenciosa".
- **Fix:** `readonly zodSchema: ZodType<T>` en `FormObjectState` (types/object.ts); opcion `zodSchema?: ZodType<any>` en `CreateObjectOptions` + populacion en `createObject` (contexts/object.ts); `useFormObject` pasa `zodSchema: schema` (use-form-object.ts).
- **Files modified:** src/modules/forms/types/object.ts, src/modules/forms/contexts/object.ts, src/modules/forms/hooks/use-form-object.ts
- **Verification:** `bunx tsc --noEmit` sin errores en ninguno de los 3 archivos; el gate de submit de `<Form>` compila leyendo `store.getState().zodSchema`.
- **Committed in:** e186dc6 (Task 1 commit)

---

**Total deviations:** 1 auto-added (interface plumbing anticipado explicitamente por el plan)
**Impact on plan:** El plan preveía esta desviacion en su nota `<interfaces>`. Cero scope creep -- solo expone al store el ZodObject que `useFormObject` ya recibia, sin tocar la maquina de estados (D-06). El campo `zodSchema` es opcional en `createObject` (composicion avanzada via `createObject` directo puede no proveerlo; ese store nunca alimenta el gate de `<Form>`).

## Issues Encountered
- **tsc 13 → 14 (el +1 es el consumo esperado de D-32).** Ningun error se origina en los 4 archivos de este plan (verificado con filtro por archivo). Los errores restantes viven en consumidores downstream aun no migrados, cerrados por las waves siguientes:
  - `src/app/(dev)/showcase/components/forms-section.tsx` -- el `<Form schema={DemoFormBody} ... action={asFormAction(submitDemoForm)}>` de v1 ahora falla en la prop `schema` (removida por D-32). Este es el consumo DIRECTO y esperado del plan: el showcase se rewirea (drop `schema=` + drop `asFormAction`) en **07-18/07-19**. Sus otros 2 errores (import de `useAsyncFieldValidation` eliminado en 07-15, `value` con any implicito) tambien esperan al rewire del showcase.
  - `components/{checkbox,input,radio,select,textarea}.tsx` (2 c/u = 10) -- importan `ParseFn` (eliminado en 07-12) y la shape vieja de `useFormControl` -> **07-17**.
  - `scripts/check-foundations.ts` (1) -- invariantes v1 con la shape vieja -> **07-19**.
- **Lint/Prettier del modulo (preexistente, NO introducido por este plan).** El modulo `forms/` es codigo preexistente del dueno escrito sin semicolons y con `any`/`Object` upper-case en varios tipos. `bunx eslint` reporta esas violaciones en lineas preexistentes; mis ediciones siguen exactamente el estilo circundante (sin semicolons, `ZodType<any>` como el resto del modulo). Normalizacion module-wide diferida a 07-19 (consistente con lo documentado en 07-15).

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- `<Form>` cierra D-32 y D-33: schema single-source (sin drift) y `action` tipado exacto sin cast. El showcase (07-18/07-19) ya puede escribir `<Form store={form.store} action={submitDemoForm}>` sin `schema=` ni `asFormAction`.
- El campo `zodSchema` esta disponible en cualquier `FormObjectStore` creado por `useFormObject` -- listo para que 07-18 lo consuma en el rewire del showcase.
- Blocker esperado y planificado: el showcase y check-foundations siguen con errores de shape v1 hasta 07-18/07-19; los field primitives hasta 07-17.

## Self-Check: PASSED

---
*Phase: 07-forms-form-fields*
*Completed: 2026-07-11*
