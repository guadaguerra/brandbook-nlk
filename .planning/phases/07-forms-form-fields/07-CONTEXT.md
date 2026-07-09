# Phase 7: Forms + Form Fields - Context

**Gathered:** 2026-07-09
**Status:** Ready for planning

<domain>
## Phase Boundary

Phase 7 **refina un módulo de forms reactivo preexistente** (`src/modules/forms/`, estilo Angular Reactive Forms: `FormControl`/`FormObject`/`FormArray` + hooks + primitivas de campo), NO lo crea de cero. El módulo es código del dueño traído de trabajo previo (commit `5e75af0`); representa su decisión de diseño ya materializada. Ver memoria `project-phase7-forms-preexisting`.

El entregable de la fase es dejar ese módulo:
1. **Alineado a las convenciones del template** (AGENTS.md) — hoy las viola (forwardRef, sin semicolons, carpetas `interfaces/`/`natives/`, `any`, deps sin instalar → no compila).
2. **Validando con Zod** (mensajes = claves i18n) en lugar del sistema `Validators` custom, sin perder el motor reactivo (async + debounce).
3. **Con el bridge server→campo+i18n** que hoy NO existe: los errores que tira el server action (validation `details.fields` + business `formError`) caen al campo correcto, traducidos al locale activo.
4. **Auditado**: pase dedicado de bugs / seguridad / rendimiento sobre el motor (mandato explícito del dueño — le dedicó mucho tiempo y quiere que quede fino).

**Anti-scope-creep:** aclaramos CÓMO refinar lo que ya existe. Capacidades nuevas (nuevos tipos de field, un date-picker, wizard multi-step, etc.) van a otras fases.

</domain>

<decisions>
## Implementation Decisions

### API surface (reconciliación ROADMAP ↔ código real)
- **D-01:** **Gana el código real.** La API oficial es `useFormObject` / `useFormControl` / `useFormArray` / `<Form store={}>`. El ROADMAP describía una API imaginada (`createFormStore` / `useFormField` / `<FormProvider>` / `formError`) que NO existe. **Acción para el planner:** actualizar el texto del ROADMAP (goal + success criteria de Phase 7) a la nomenclatura real. No renombrar el código a la API del ROADMAP.
- **D-02:** No hay colisión de nombres con Phase 6: `src/components/` NO tiene `Input`/`Textarea`/`Select`/`Checkbox`/`Radio` — las únicas del repo son las de `forms/`. Los field primitives del ROADMAP SON los del módulo forms.
- **D-03:** Superficie del barrel `@/modules/forms` = **subset ergonómico**. Expone hooks (`useFormObject`/`useFormControl`/`useFormArray`/`useAsyncFieldValidation`), componentes (`Form`/`Input`/`Textarea`/`Select`/`Checkbox`/`Radio`/`FieldError`), tipos, y helpers (`fileSchema`, `Parsers`). La API imperativa de bajo nivel (`setValue`, `markAsTouched`, `enable/disable`, `add/removeValidators`, etc.) sigue accesible vía el control que devuelve el hook, pero NO se promociona como superficie primaria.
- **D-04:** `forms` se clasifica como **infra** en `eslint.config.mjs` `settings."boundaries/elements"`, registrado ANTES del catch-all `domain` (first-match-wins). Importable por `app/`, pages y cualquier módulo (auth/settings lo consumen). Mismo tratamiento que `toast`. Ver AGENTS.md §"Module boundaries".

### Motor de validación (Zod reemplaza Validators)
- **D-05:** **Zod es el contrato único de validación.** Se **remueve la clase `Validators` custom**. El mismo Zod schema que consume el server action valida en el cliente → cero drift (success criterion 1).
- **D-06:** **El motor reactivo se conserva**: async validation, debounce, status `valid|invalid|validating`, touched/dirty, enable/disable/readonly, parse. Lo que cambia es el ORIGEN de las reglas (Zod), no la máquina de estados.
- **D-07:** **Validación sync:** en change/blur el control corre `fieldSchema.safeParse(value)`; en submit el objeto corre `schema.safeParseAsync(value)` y distribuye `issues` por `issue.path`. El `.message` de cada issue es una clave i18n (convención del template).
- **D-08:** **Schema de field = derivado + override.** Por default cada control extrae su slice del schema del objeto por `schema.shape[name]`; si el field pasa un `schema` propio, ese gana (precedencia: field-override > derivado). Controls standalone (sin objeto padre) reciben su field-schema directo.
- **D-09:** **Validación async = hook dedicado `useAsyncFieldValidation(name, fn)`** (success criterion 5), NO un `.refine` async por-keystroke. Contrato:
  - `fn` recibe `(value, signal)` y devuelve `{ key, params } | null`.
  - El hook maneja: debounce (opcional, per-field), **cancelación de la request in-flight con `AbortController`** al cambiar el value, **last-wins**, setea `status` `validating → valid/invalid`, y limpia al desmontar.
  - Zod sync corre PRIMERO (shape); el async solo dispara si el shape pasa.
- **D-10:** **Debounce** queda como opción del field (`useFormControl(schema, { debounce })`), pensado sobre todo para los validadores async.
- **D-11:** **File validation** = Zod file schema reutilizable, helper del módulo (ej. `src/modules/forms/` schemas/functions), exportado desde el barrel (ej. `fileSchema({ maxSize, types, extensions })`) con mensajes = claves i18n. Reemplaza directo a `Validators.file`/`Validators.files`.

### Bridge error → campo + i18n
- **D-12:** Con Zod, **no hace falta tabla de mapeo `{required:true} → clave`** (esa muere con `Validators`). Todo viaja ya como claves i18n: mensajes de zod = claves, y `validate()` del server ya devuelve `details.fields: Record<dotpath, clave>`. Solo hay que rutear al control correcto y traducir en el cliente.
- **D-13:** **Orquestación en el componente**: `<Form store action onSuccess onError>`. En submit el `<Form>` hace `safeParseAsync` client → si válido llama la `action` → si el resultado es error-tuple con `details.fields`, distribuye cada `[path, clave]` al control correspondiente (`control.setError`) → si es error de negocio (sin `fields`), lo expone como `formError`. El store queda como fuente de estado.
- **D-14:** **Error shape del control = `{ key, params }` distilado.** Un distiller convierte `ZodIssue → { key, params }` (ej. `{ key: "forms.min_length", params: { min: 2 } }`). El field renderiza `t(error.key, error.params)`. Soporta interpolación y desacopla la UI de la shape interna de Zod.
- **D-15:** **Render del error = componente dedicado `<FieldError name/>`** que resuelve `t(error.key, params)` y renderiza. Las natives quedan **input-only** (separación de concerns). `useFormControl`/el control siguen exponiendo el error crudo `{key,params}` para casos custom.
- **D-16:** **Form status (`isSubmitting` + `formError`) = slice en el store** (reactivo, leído por selector). `<Form>` lo manipula durante el ciclo de submit. Los `children` de `<Form>` aceptan `ReactNode` **o** render-prop `({ isSubmitting, formError }) => ReactNode` (opcional). `onError(exception)` sigue disponible como callback para efectos.
- **D-17:** **Toast = agnóstico.** `<Form>` NO importa el módulo `toast`. El error de negocio llega por `onError`/`formError` y el consumidor decide llamar `useToast()`. forms queda puro, cero acoplamiento forms→toast.

### Primitivas + convenciones (deuda técnica del módulo traído)
- **D-18:** **Styling = headless ahora, estética diferida.** Los field primitives quedan funcionales pero sin estilo (o mínimo); el styling completo al sistema de tokens de Phase 6 (color/variant/size, `--ui-*`, CVA folder-per-primitive) se difiere a una fase de UI-de-forms posterior. **Flag de roadmap:** UI-03/UI-04 (estética) NO se cierran en Phase 7 — migran a esa fase futura (ver Deferred Ideas).
- **D-19:** **Compliance total a AGENTS.md.** Phase 7 alinea TODO el módulo:
  - `forwardRef` → `ref` como prop (React 19, D-20 de AGENTS.md). `useImperativeHandle` sigue OK con ref-prop.
  - Correr Prettier: **semicolons**, tabs ancho 4, `printWidth 180`.
  - `interfaces/` → `types/` ; `natives/` → `components/` (memoria `feedback-module-folder-names`).
  - Reducir `any` → `unknown` + type guards donde sea posible (el motor reactivo genérico tiene `any` legítimo, justificar los que queden).
  - Named exports, barrel del módulo (`index.ts`) OK para infra.
- **D-20:** **Deps: instalar `imask` + inline `useDebounce`.** `imask` se agrega como dependencia (mantiene el feature de máscaras; es UI-lib, no vendor-service). `useDebounce` (hoy importado de `@wolfden-ui/system`, sin instalar) se **inlinea** como hook chico del módulo forms → mata la dep del paquete privado. Sin `@wolfden-ui/system` en `package.json`.

### FormArray
- **D-21:** **Refinar completo.** Paridad total con control/object: compliance + zod (schema de array vía `z.array(...)`), distribución de errores por índice (`issue.path[i]`), add/del dinámico validado. No se difiere ni se remueve.

### Payload al server action
- **D-22:** **Objeto por default, FormData opt-in.** El form serializa el store a objeto plano y lo pasa como `body` (convención AGENTS.md: actions toman un body objeto). Prop/flag para emitir `FormData` cuando hay uploads multipart (relevante para Phase 9 avatar: `File` → `Buffer.from(await file.arrayBuffer())`). `form-data.ts` queda como helper interno.

### Lifecycle post-submit
- **D-23:** **No reset por default.** El form conserva valores tras `onSuccess`; el reset es responsabilidad del consumidor (`form.reset()` en `onSuccess`) o una prop `resetOnSuccess` opcional. Cambiar un field limpia su error client Y el seteado por el server; `formError` se limpia en el próximo submit. Predecible, sin magia — sirve igual para crear y editar.

### Documentación
- **D-24:** **Sección "Forms" completa en AGENTS.md** (como UI Primitives/Theming): API, patrones (server-error bridge, async validation, file schema, payload), y anti-patterns, con D-refs. Es parte del entregable — core value del template (replicabilidad/auditabilidad).

### Auditoría del motor (mandato explícito del dueño)
- **D-25:** Phase 7 incluye un **pase de auditoría dedicado** (bugs, seguridad, rendimiento) sobre el motor reactivo, además de aplicar los cambios. Observaciones concretas ya detectadas en la lectura → ver `<code_context>` §"Hallazgos de auditoría (seed)". El researcher/planner deben verificarlas y el executor corregirlas. Algunas se resuelven "gratis" con el rediseño (ej. el gate de submit con `safeParseAsync`); otras son independientes (deep-equals en `setValue`, races async).

### Claude's Discretion
- Ubicación exacta de sub-carpetas nuevas (ej. `schemas/` para `fileSchema`, dónde vive el distiller `ZodIssue → {key,params}`) — derivar de las convenciones del template.
- Firma fina de `useAsyncFieldValidation` y del helper `fileSchema` más allá del contrato en D-09/D-11.
- Cómo se combinan `status` de zod-sync + async en el estado del control (coherencia con `isValid/isInvalid/isPending`).
- Naming interno de las props nuevas de `<Form>` (`action`/`onSuccess`/`onError`/`resetOnSuccess`/flag FormData).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Módulo a refinar (fuente de verdad — leer TODO antes de tocar)
- `src/modules/forms/` — el módulo completo. Es el diseño del dueño; refinar, no reescribir.
  - `src/modules/forms/index.ts` — barrel actual.
  - `src/modules/forms/interfaces/` (→ `types/`) — `abstract.ts`, `common.ts`, `control.ts`, `object.ts`, `array.ts`, `schema.ts`.
  - `src/modules/forms/functions/control.ts` — motor de un control (setValue/validate/async). **Foco de auditoría.**
  - `src/modules/forms/functions/object.ts` — agregación de estado del objeto. **Foco de auditoría.**
  - `src/modules/forms/functions/equals.ts` — deep-equals (hoy NO usado en el hot path). **Foco de auditoría.**
  - `src/modules/forms/functions/validators.ts` — `Validators` custom (**a remover**, reemplazar por Zod).
  - `src/modules/forms/functions/parsers.ts`, `form-data.ts` — parsers + serialización a FormData.
  - `src/modules/forms/hooks/` — `use-form-control.ts`, `use-form-object.ts`, `use-form-array.ts`, `use-control-context.ts`, `use-change-{value,error,status}.ts`.
  - `src/modules/forms/natives/` (→ `components/`) — `input.tsx` (usa `imask` + `forwardRef`), `form.tsx`, `textarea.tsx`, `select.tsx`, `checkbox.tsx`, `radio.tsx`.
  - `src/modules/forms/contexts/` — `control.ts`, `object.ts`, `array.ts`.

### Convenciones inviolables del template
- `AGENTS.md` — patrón `safe + Exception + Logger + validate`, Zod con mensajes = claves i18n, `<Form>` NO importa `next-intl` en services, boundaries infra/domain, §"UI Primitives" (contrato D-20 ref-as-prop / React Compiler / no forwardRef), §"i18n" (`validate()` devuelve `details.fields`), §"Theming"/anti-patterns.
- `src/modules/AGENTS.md` — estructura obligatoria por módulo (`server/`, `store/`, `components/`, `hooks/`, `types/`), reglas de comunicación, infra vs domain.
- `.prettierrc` — semicolons, tabs=4, printWidth=180 (compliance D-19).
- `eslint.config.mjs` — `settings."boundaries/elements"`; registrar `forms` como infra antes del catch-all (D-04).

### Integración server / i18n / errores
- `src/services/validate.ts` — devuelve `[Exception | null, data]`; `details.fields` (dot-path → clave i18n) es la fuente del bridge (D-12/D-13).
- `src/services/exception.ts` — `Exception`, `ExceptionCode` (co-located). Códigos de field-validation (`INVALID_REQUEST_BODY`) y business.
- `src/services/safe.ts` — tupla `[error, data]` que consume `<Form>` en submit.
- `src/modules/intl/` — `useTranslations` (client) para `<FieldError>`; catálogos `locales/en.json`/`es.json` deben ganar las claves nuevas de forms (`forms.required`, `forms.min_length`, etc.).
- `src/modules/toast/` — módulo toast (NO importado por forms; consumidor lo usa vía `onError`, D-17).

### Roadmap
- `.planning/ROADMAP.md` §"Phase 7" — goal + 5 success criteria (a re-redactar a la API real, D-01). Requirements: FORM-01..04, UI-03, UI-04 (UI-03/04 se difieren, D-18).

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- **Motor reactivo completo** (`functions/control.ts`, `functions/object.ts`, contexts, hooks): máquina de estados con touched/dirty/status/enable/disable/readonly/indeterminate. Se conserva; solo cambia el origen de reglas a Zod.
- **`equals()` deep-compare** (`functions/equals.ts`): existe pero NO se usa en `setValue` (que compara con `===`). Reutilizar en el hot path (ver auditoría).
- **`natives/` field components** (`Input` con máscara iMask, `Textarea`, `Select`, `Checkbox`, `Radio`, `Form`): wiring de touched/blur/change ya resuelto; refinar a ref-prop + input-only.
- **`Parsers`** (`functions/parsers.ts`): se mantiene y se exporta.

### Established Patterns
- **Zustand vanilla `createStore` + Context** por control/object/array (coherente con el patrón per-module del template).
- **Convención Zod del template**: schema y tipo comparten nombre, `z.input<typeof X>`, mensajes = claves i18n. El módulo debe adoptarla.
- **`validate()` → `details.fields`**: el server ya produce el shape que el bridge consume.

### Integration Points
- `<Form onSubmit>`/nuevo `action` ↔ server actions envueltas en `safe()` (tupla `[error, data]`).
- `<FieldError>` ↔ `useTranslations` de `next-intl` (client).
- `useAsyncFieldValidation` ↔ server queries (ej. email-taken) vía `safe()`.
- Payload `File` ↔ `UploadService` (Phase 9 avatar) — `Buffer.from(await file.arrayBuffer())`.

### Hallazgos de auditoría (seed — verificar y corregir en Phase 7)
> Detectados leyendo el código; el researcher debe confirmarlos, el executor corregirlos. NO son exhaustivos — hacer pase dedicado.

1. **Submit sin gate de validación** (`natives/form.tsx:48-51`): `handleOnSubmit` lee `store.getState().isInvalid` pero NO corre validación ni `markAllAsTouched` antes. Un field nunca tocado (que jamás disparó onChange) conserva `status:"valid"` stale → un form nunca tocado con campos requeridos PASA el submit. **El pivote a `safeParseAsync` en submit (D-07) cierra esto — hacerlo explícito.**
2. **Igualdad por referencia en `setValue`** (`functions/control.ts:71`): `oldValue === value`. Para objetos/arrays/`Date`/`File` (date pickers, file arrays) `===` no detecta igualdad → re-validación innecesaria (perf) o `isDirty` incorrecto. Existe `equals()` deep pero no se usa. **Correctness + perf.**
3. **Race / sin cancelación en async** (`functions/control.ts:88-94`): `getAsyncErrors(...).then(set)` sin last-wins. Si el value cambia rápido, un resultado async viejo puede resolver DESPUÉS de uno nuevo y pisar `error`/`status` con datos stale (clobbea un `"validating"` nuevo con un `"valid"` viejo). **El diseño `useAsyncFieldValidation` + AbortController (D-09) debe reemplazar este path.**
4. **Async serial + leak de error crudo** (`functions/control.ts:43-63`): `for await (const v of validators)` corre los async validators en serie (perf) y en catch guarda `error:{ async:true, data:error }` → mete el Error crudo (posible stack/detalle server) en el state, que puede llegar a la UI o serializarse. **Seguridad (info-leak) + i18n (no es clave) + perf.**
5. **Mutación de store compartido** (`functions/object.ts:20-24`): `getObjectControl` hace `control.setState({ name, parent })` sobre un store pasado como schema → si el mismo control se reusa en dos objetos, se pisan `parent`/`name`. **Aliasing hazard.**
6. **`equals` trata `File`/`FileList`/`Set`/`Map` como objeto plano** (`functions/equals.ts:16-23`): `Object.keys(file)` es `[]` → dos `File` distintos comparan iguales. Combinado con #2, los file fields tienen bugs de igualdad (relevante para avatar Phase 9).
7. **Submit mientras async pendiente** (`functions/object.ts` + `form.tsx`): el objeto en `"validating"` NO es `isInvalid`; `<Form>` chequea solo `isInvalid` → puede disparar submit ANTES de que resuelva un async (email-taken). El rediseño debe **await de los async pendientes** (o bloquear submit en `isPending`) antes de llamar la action.
8. **`getControlByPath` en paths anidados** (`hooks/use-control-context.ts:9-40`): para paths con `.` el loop termina devolviendo `currentStore` (un `getState()`, no el store) en algunos casos borde → posible retorno de state en vez de store en deep paths. Verificar con FormArray/objetos anidados.

</code_context>

<specifics>
## Specific Ideas

- El dueño **valora mucho este módulo** ("fueron muchas luchas para llegar a ese resultado", "le dediqué demasiado tiempo"). Trato: **refinar con respeto al diseño**, no reescribir la arquitectura reactiva. Los cambios grandes (Zod, bridge, compliance) son mejoras SOBRE el diseño existente, no un reemplazo del enfoque control/object/array.
- Ejemplo de async validation que quiere soportar bien: **input email que valida contra el server que no exista ya** (email-taken) — el caso guía de `useAsyncFieldValidation` (D-09).
- El file Zod schema reutilizable **lo trae el dueño / lo definimos como helper del módulo** (D-11).

</specifics>

<deferred>
## Deferred Ideas

- **Estética/styling de los field primitives al sistema Phase 6** (UI-03/UI-04): color/variant/size, `--ui-*`, CVA folder-per-primitive, focus-ring. Se difiere a una **fase de UI-de-forms posterior** (D-18). Phase 7 los deja headless/funcionales. Requiere ajuste del ROADMAP (mover UI-03/UI-04 de Phase 7).
- Nuevos tipos de field más allá de los 5 base (date-picker, combobox, file-dropzone estilado, etc.) — fuera de scope, fases futuras.
- Multi-step / wizard forms — capacidad nueva, su propia fase.

</deferred>

---

*Phase: 7-forms-form-fields*
*Context gathered: 2026-07-09*
