# Phase 7: Forms + Form Fields - Context

**Gathered:** 2026-07-09
**Redesigned:** 2026-07-11 (Zod-native pivot — ver §"Redesign 2026-07-11")
**Status:** Ready for re-planning

> ⚠️ **REDESIGN 2026-07-11.** Los 11 planes de Phase 7 se ejecutaron, pero al revisar la demo `/showcase` el dueño decidió profundizar la premisa "Zod como contrato único". La sección **"Redesign 2026-07-11 (Zod-native)"** en `<decisions>` **supersede** D-08, D-09 y D-10, y agrega D-26..D-34. El resto de las decisiones (D-01..D-07, D-11..D-25) siguen vigentes. Esto deriva en un **replan** de Phase 7 sobre el código ya ejecutado (refinar lo hecho, no empezar de cero).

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
- **D-08:** ~~**Schema de field = derivado + override.**~~ **[SUPERSEDED por D-27, redesign 2026-07-11.]** El schema se define UNA vez en el hook; no hay `initial`/`fields` override por opción — el override es escribir el field-schema en el shape del objeto.
- **D-09:** ~~**Validación async = hook dedicado `useAsyncFieldValidation(name, fn)`.**~~ **[SUPERSEDED por D-28, redesign 2026-07-11.]** La validación async vive DENTRO del schema Zod (`.refine(async)`); el hook se elimina.
- **D-10:** ~~**Debounce = opción del field.**~~ **[SUPERSEDED por D-29, redesign 2026-07-11.]** El debounce se declara en `.meta({ debounce })` dentro del schema.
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

### Redesign 2026-07-11 (Zod-native)

> Profundización de la premisa Zod-único tras revisar `/showcase`. Supersede D-08/D-09/D-10. **Verificado por spikes** contra zod 4.4.3 (ver `<code_context>` §"Spikes de Zod 4 (verificados)"). El motor reactivo Zustand (createControl base → createObject agrega vía syncFromChild) **se conserva intacto**; solo cambia la fuente de reglas/config y la API pública.

- **D-26:** **Borrar los viejos schemas custom.** Se eliminan `ControlSchema`/`ObjectSchema`/`ArraySchema` (`types/schema.ts`) y toda la rama de composición cruda (`isZodSchema` branch en `use-form-object.ts`). **Cero backward-compat**: Zod es el único contrato de schema. Es el cambio más invasivo (toca types/contexts/functions/hooks) pero coherente con la premisa del dueño ("el nuevo es superador, no necesito el viejo").

- **D-27:** **Un solo schema, restringido por tipo.** El schema se pasa UNA vez al hook y el store lo guarda. Cada hook restringe por tipo Zod: `useFormObject` solo `ZodObject`, `useFormArray` solo `ZodArray`, `useFormControl` escalares. Pasar un schema incompatible = **error de compilación**. No existe más la opción `fields`/override por-opción (D-08 muerta): el "override" de un field es simplemente escribir su Zod schema en el shape del objeto.

- **D-28:** **Async validation DENTRO del schema Zod.** Se usa `.refine(async …)` / `.superRefine` en el field schema; el mensaje del refine = clave i18n (ya distilada por `distillIssue`). Se **elimina `useAsyncFieldValidation`** (D-09 muerta). El motor YA tiene el two-phase por-control que necesitamos (`contexts/control.ts:78-83`: `validators` sync inmediato + `asyncValidators` debounced, gated en que el sync pase). Se alimentan ambos arrays desde el mismo Zod field-schema:
  - `validators: [zodSyncValidator(fieldSchema)]` → corre `safeParse`; devuelve el issue sync inmediato. Cachea `$ZodAsyncError` (que Zod tira cuando el valor type-válido alcanza un check async) y en ese caso devuelve "sin veredicto" → deja el veredicto al pass async.
  - `asyncValidators: [zodAsyncValidator(fieldSchema)]` → corre `safeParseAsync`, entra al path debounced ya endurecido (last-wins por contador de generación + `AbortController`, hardened en 07-02). **Se agrega solo si el field es async** (ver D-29).
  - **Debounce es POR-CONTROL** (cada field es su propio store) → el async del `email` NO afecta la validación inmediata del `name`. Limitación aceptada: el `.refine(async)` de Zod no recibe un `AbortSignal` (Zod no lo pasa); el last-wins del motor igual descarta resultados stale, y los Server Actions no se pueden abortar a nivel red de todos modos.

- **D-29:** **`.meta()` = carrier de TODA la config del control que no es validación.** Shape: `.meta({ async?, debounce?, disabled?, readonly?, indeterminate? })`.
  - **Marcador async** = `meta.async === true` **OR** `meta.debounce != null`. Es decir: si tiene `debounce`, ya es async (implícito); `async: true` marca async sin debounce explícito.
  - **Debounce default** para un field async sin delay explícito = **300ms**.
  - **Red de seguridad**: un `.refine(async)` sin ningún marcador se detecta en runtime cuando `zodSyncValidator` cachea `$ZodAsyncError` → se auto-promueve a async con default 300ms + `logger.warn` sugiriendo declarar `.meta`.
  - **Estados = SOLO iniciales (seed).** `disabled`/`readonly`/`indeterminate` siembran el estado inicial del control; después el control manda en runtime (`enable()`/`disable()`/`readonly()`/`indeterminate()`). Keys en adjetivo, sin `is`. Coherente con cómo `.default()` siembra el value.

- **D-30:** **Defaults vía `.default(value)` nativo de Zod.** Se elimina la opción `initial` de `useFormObject`/`useFormControl`. El valor inicial de cada field se deriva introspeccionando su schema: `_zod.def.type === "default"` → `.parse(undefined)` da el valor; si no hay `.default`, el motor cae a su empty type-apropiado (null/""). Verificado por spike.

- **D-31:** **Transform de valor = Zod nativo, output-time.** Se elimina el concepto `parse` suelto del `ControlSchema`. El control **guarda el input crudo** (lo que el usuario tipea); las transformaciones (`z.transform`/`z.coerce`) viven en el schema y se aplican al validar/submit — el output transformado de `safeParseAsync` es lo que va al server action. El masking en vivo (formato mientras se tipea) sigue en **imask** (component `Input`), separado del schema.

- **D-32:** **`<Form>` pierde la prop `schema`.** El store guarda el schema con el que se creó; `<Form store={…}>` lo lee y corre `store.schema.safeParseAsync(store.value)` en submit, distribuyendo `issues` por `issue.path` al control correspondiente (`getControlByPath` → `setError`); error de negocio (sin `fields`/path) → `formError`. Generaliza a object/array/control (path vacío → error al control raíz). Un solo mecanismo de submit gate. (D-13/D-16 siguen rigiendo el resto del ciclo.)

- **D-33:** **`FormProps.action` inferido, sin cast.** Se tipa condicional sobre el flag `formData`: `formData extends true ? (data: FormData) => Promise<…> : (data: T) => Promise<…>`. Elimina el hack `asFormAction` del showcase (era un cast por la firma incondicional `T | FormData`). Con `formData=false` (default), `action` se tipa exactamente `(data: T) => …`.

- **D-34:** **Reescribir la demo `/showcase` a la API nueva** (no `asFormAction`, no `<Form schema>`, no `useAsyncFieldValidation`, `.default` para initials, `.meta` para debounce/estados, email async como `.refine(async)` en el schema). El styling headless del showcase (fieldClass local) es descartable — se rehace con la demo. La sección Forms de AGENTS.md (D-24) se re-redacta a la API nueva.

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

### Spikes de Zod 4 (verificados 2026-07-11 — base del redesign D-26..D-34)
> Corridos contra zod 4.4.3 instalado. Son hechos verificados, el planner/executor pueden confiar en ellos.

1. **`.refine(async)` + `safeParseAsync` funciona** y el `.message` del refine viaja como clave i18n (`distillIssue` lo convierte a `{key}`). Fuente de la validación async in-schema (D-28).
2. **NO hay flag estático de async en Zod 4.** `schema._zod.async` viene `undefined`; el refine async se guarda como check `custom` indistinguible de uno sync. Por eso el marcador es `.meta` (D-29), no detección estática.
3. **`safeParse` (sync) tira `$ZodAsyncError`** (clase en `z.core.$ZodAsyncError`, catcheable) **solo cuando la ejecución ALCANZA un check async con un valor type-válido.** Si el valor falla el check de TIPO base (ej. `undefined` en `z.string()`), no tira. Base de la red de seguridad + del swallow en `zodSyncValidator` (D-28/D-29). Nota: para un valor type-válido que falla un check de formato (ej. `.email()`), `safeParse` igual tira (Zod difiere el field entero a async) → el error de formato en un field async llega por el pass async, no antes.
4. **`safeParseAsync` sirve uniforme** también en schemas puramente sync (devuelve el issue sync normal).
5. **`.meta({ … })` se lee por-field** (`field.meta()`), incluso desde `object.shape[key].meta()`. Carrier válido para debounce/estados (D-29).
6. **`.default()` es introspectable**: `field._zod.def.type === "default"` y `field.parse(undefined)` devuelve el valor default. Base de D-30.
> Scripts de los spikes: `scratchpad/zod-spike{,2,3}.ts` (efímeros, no commiteados).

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
- **`src/components/forms/Fieldset`** (sin trackear al 2026-07-11): exploración del dueño de UI-de-forms (folder-per-primitive: `types.ts`/`variants.ts`/`fieldset.tsx`). Pertenece a la fase futura de estética (Phase 13), NO a Phase 7. Decidir en esa fase si se commitea o se rehace.

</deferred>

---

*Phase: 7-forms-form-fields*
*Context gathered: 2026-07-09 · Redesigned (Zod-native): 2026-07-11*
