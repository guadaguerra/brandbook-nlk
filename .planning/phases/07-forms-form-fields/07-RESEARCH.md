# Phase 7: Forms + Form Fields - Research

**Researched:** 2026-07-09
**Domain:** Refinamiento de un motor de forms reactivo preexistente (Zustand vanilla + máquina de estados estilo Angular Reactive Forms) — integración con Zod, bridge server→campo, auditoría de bugs/seguridad/performance.
**Confidence:** HIGH (código propio leído completo + APIs de Zod4/imask verificadas vía Context7) / MEDIUM en el diseño concreto de los nuevos hooks (`useAsyncFieldValidation`, distiller) porque son código nuevo a discreción del planner, no verificable contra una fuente externa.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

- **D-01:** Gana el código real. La API oficial es `useFormObject` / `useFormControl` / `useFormArray` / `<Form store={}>`. El ROADMAP describía una API imaginada (`createFormStore` / `useFormField` / `<FormProvider>` / `formError`) que NO existe. Acción para el planner: actualizar el texto del ROADMAP (goal + success criteria de Phase 7) a la nomenclatura real. No renombrar el código a la API del ROADMAP.
- **D-02:** No hay colisión de nombres con Phase 6: `src/components/` NO tiene `Input`/`Textarea`/`Select`/`Checkbox`/`Radio` — las únicas del repo son las de `forms/`. Los field primitives del ROADMAP SON los del módulo forms.
- **D-03:** Superficie del barrel `@/modules/forms` = subset ergonómico. Expone hooks (`useFormObject`/`useFormControl`/`useFormArray`/`useAsyncFieldValidation`), componentes (`Form`/`Input`/`Textarea`/`Select`/`Checkbox`/`Radio`/`FieldError`), tipos, y helpers (`fileSchema`, `Parsers`). La API imperativa de bajo nivel sigue accesible vía el control que devuelve el hook, pero NO se promociona como superficie primaria.
- **D-04:** `forms` se clasifica como infra en `eslint.config.mjs` `settings."boundaries/elements"`, registrado ANTES del catch-all `domain`. Importable por `app/`, pages y cualquier módulo.
- **D-05:** Zod es el contrato único de validación. Se remueve la clase `Validators` custom. El mismo Zod schema que consume el server action valida en el cliente.
- **D-06:** El motor reactivo se conserva: async validation, debounce, status `valid|invalid|validating`, touched/dirty, enable/disable/readonly, parse. Lo que cambia es el ORIGEN de las reglas (Zod), no la máquina de estados.
- **D-07:** Validación sync: en change/blur el control corre `fieldSchema.safeParse(value)`; en submit el objeto corre `schema.safeParseAsync(value)` y distribuye `issues` por `issue.path`. El `.message` de cada issue es una clave i18n.
- **D-08:** Schema de field = derivado + override. Por default cada control extrae su slice del schema del objeto por `schema.shape[name]`; si el field pasa un `schema` propio, ese gana (precedencia: field-override > derivado). Controls standalone reciben su field-schema directo.
- **D-09:** Validación async = hook dedicado `useAsyncFieldValidation(name, fn)`, NO un `.refine` async por-keystroke. `fn` recibe `(value, signal)` y devuelve `{ key, params } | null`. El hook maneja debounce (opcional, per-field), cancelación con `AbortController`, last-wins, status `validating → valid/invalid`, cleanup al desmontar. Zod sync corre PRIMERO; el async solo dispara si el shape pasa.
- **D-10:** Debounce queda como opción del field (`useFormControl(schema, { debounce })`), pensado sobre todo para los validadores async.
- **D-11:** File validation = Zod file schema reutilizable, helper del módulo, exportado desde el barrel (`fileSchema({ maxSize, types, extensions })`) con mensajes = claves i18n. Reemplaza `Validators.file`/`Validators.files`.
- **D-12:** Con Zod no hace falta tabla de mapeo `{required:true} → clave`. Todo viaja como claves i18n: mensajes de zod = claves, `validate()` del server ya devuelve `details.fields: Record<dotpath, clave>`. Solo hay que rutear al control correcto y traducir en el cliente.
- **D-13:** Orquestación en el componente: `<Form store action onSuccess onError>`. En submit el `<Form>` hace `safeParseAsync` client → si válido llama la `action` → si el resultado es error-tuple con `details.fields`, distribuye cada `[path, clave]` al control correspondiente (`control.setError`) → si es error de negocio (sin `fields`), lo expone como `formError`. El store queda como fuente de estado.
- **D-14:** Error shape del control = `{ key, params }` distilado. Un distiller convierte `ZodIssue → { key, params }` (ej. `{ key: "forms.min_length", params: { min: 2 } }`). El field renderiza `t(error.key, error.params)`.
- **D-15:** Render del error = componente dedicado `<FieldError name/>` que resuelve `t(error.key, params)` y renderiza. Las natives quedan input-only. `useFormControl`/el control siguen exponiendo el error crudo `{key,params}` para casos custom.
- **D-16:** Form status (`isSubmitting` + `formError`) = slice en el store. `<Form>` lo manipula durante el ciclo de submit. Los `children` aceptan `ReactNode` o render-prop `({ isSubmitting, formError }) => ReactNode`. `onError(exception)` sigue disponible como callback.
- **D-17:** Toast = agnóstico. `<Form>` NO importa el módulo `toast`. El error de negocio llega por `onError`/`formError` y el consumidor decide llamar `useToast()`.
- **D-18:** Styling = headless ahora, estética diferida. UI-03/UI-04 (aesthetics) NO se cierran en Phase 7 — migran a una fase de UI-de-forms posterior.
- **D-19:** Compliance total a AGENTS.md: `forwardRef` → `ref` como prop (React 19); Prettier (semicolons, tabs 4, printWidth 180); `interfaces/` → `types/`; `natives/` → `components/`; reducir `any` → `unknown` + type guards donde sea posible; named exports; barrel OK para infra.
- **D-20:** Deps: instalar `imask` + inline `useDebounce`. `imask` se agrega como dependencia (mantiene máscaras). `useDebounce`/`useDebounceMap` (hoy importados de `@wolfden-ui/system`, sin instalar) se inlinean como hooks chicos del módulo forms → mata la dep del paquete privado. Sin `@wolfden-ui/system` en `package.json`.
- **D-21:** FormArray: refinar completo. Paridad total con control/object: compliance + zod (`z.array(...)`), distribución de errores por índice (`issue.path[i]`), add/del dinámico validado. No se difiere ni se remueve.
- **D-22:** Objeto por default, FormData opt-in. El form serializa el store a objeto plano y lo pasa como `body`. Prop/flag para emitir `FormData` cuando hay uploads multipart. `form-data.ts` queda como helper interno.
- **D-23:** No reset por default. El form conserva valores tras `onSuccess`; reset es responsabilidad del consumidor (`form.reset()` en `onSuccess`) o prop `resetOnSuccess` opcional. Cambiar un field limpia su error client Y el seteado por el server; `formError` se limpia en el próximo submit.
- **D-24:** Sección "Forms" completa en AGENTS.md (API, patrones, anti-patterns, D-refs) — parte del entregable.
- **D-25:** Pase de auditoría dedicado (bugs, seguridad, rendimiento) sobre el motor reactivo. Hallazgos seed en `<code_context>` a verificar por researcher, corregir por executor.

### Claude's Discretion

- Ubicación exacta de sub-carpetas nuevas (ej. `schemas/` para `fileSchema`, dónde vive el distiller `ZodIssue → {key,params}`) — derivar de las convenciones del template.
- Firma fina de `useAsyncFieldValidation` y del helper `fileSchema` más allá del contrato en D-09/D-11.
- Cómo se combinan `status` de zod-sync + async en el estado del control (coherencia con `isValid/isInvalid/isPending`).
- Naming interno de las props nuevas de `<Form>` (`action`/`onSuccess`/`onError`/`resetOnSuccess`/flag FormData).

### Deferred Ideas (OUT OF SCOPE)

- Estética/styling de los field primitives al sistema Phase 6 (UI-03/UI-04): color/variant/size, `--ui-*`, CVA folder-per-primitive, focus-ring. Se difiere a una fase de UI-de-forms posterior (D-18). Requiere ajuste del ROADMAP (mover UI-03/UI-04 de Phase 7).
- Nuevos tipos de field más allá de los 5 base (date-picker, combobox, file-dropzone estilado, etc.).
- Multi-step / wizard forms.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Descripción | Research Support |
|----|-------------|------------------|
| FORM-01 | `createFormStore(schema, action, initial)` — API imaginada del ROADMAP. **Superseded por D-01**: la implementación real es `useFormObject(schema)` devolviendo `FormObjectControl` con `.store` (Zustand vanilla `StoreApi`). Ver §Architecture Patterns Pattern 1, §Standard Stack. | Motor ya existe en `contexts/object.ts` + `hooks/use-form-object.ts`; falta Zod-backing (§Pattern 2) y `isSubmitting`/`formError` slice (§Pattern 4). |
| FORM-02 | `FormProvider` + `useForm()` + `useFormField(name)` — API imaginada. **Superseded por D-01**: `<Form store={}>` monta `FormObjectContext.Provider` (ya existe, `natives/form.tsx`); `useFormField` no existe — el equivalente real es `useFormControl(schema, { name })` que resuelve contra el context vía `useControlContext` (ya existe). | Ver §Audit Finding 1 (submit gate) y §Pattern 4 (bridge) para lo que falta. |
| FORM-03 | Bridge `Exception.details.fields` → claves i18n por campo. | `validate()` (`src/services/validate.ts:20-24`) YA produce `details.fields: Record<dotpath, i18nKey>` — confirmado leyendo el código. Falta la distribución client-side en `<Form>` — ver §Pattern 4 y Code Example "Server error bridge". |
| FORM-04 | `useAsyncFieldValidation(name, fn)` con debounce, last-wins. | No existe hoy — el motor tiene un path async nativo (`control.ts asyncValidate`) con bugs de race (§Audit Finding 3) que D-09 reemplaza. Ver §Pattern 3 y Code Example "useAsyncFieldValidation". |
| UI-03 | Form fields primitives (`Input`/`Textarea`/`Select`/`Checkbox`/`Radio`) consumiendo hook unificado de error i18n. **Aesthetics diferidas (D-18)** — Phase 7 solo cubre el wiring funcional (input-only, `<FieldError>` separado). | Componentes ya existen en `natives/` (a mover a `components/`); requieren `forwardRef`→ref-as-prop (§Audit Finding 9) y separación de error rendering (D-15). |
| UI-04 | Form composition primitives (`FormField`/`FormLabel`/`FormError`/`FormHint`/`FormDescription`). **Aesthetics diferidas (D-18)** — Phase 7 entrega el equivalente funcional mínimo: `<FieldError name />` (D-15). El resto (`FormLabel`/`FormHint`/`FormDescription` estilizados) queda para la fase de UI-de-forms. | Ver §Pattern 5. |
</phase_requirements>

## Summary

`src/modules/forms/` es un motor de reactive-forms completo y funcional (control/object/array + contexts Zustand + hooks + 5 field primitives) que el dueño trajo de un proyecto anterior. La arquitectura — un store Zustand vanilla por control, agregación bottom-up vía `syncFromChild`, subscripción granular por slice (value/error/status) — es sólida y **no debe reescribirse**. El trabajo de Phase 7 es exclusivamente: (1) alinear el código a las convenciones del template (carpetas, forwardRef, semicolons, `any`), (2) reemplazar la clase `Validators` por Zod preservando la máquina de estados, (3) construir el bridge server→campo que hoy no existe, y (4) corregir bugs concretos detectados durante la lectura completa del código.

Los 8 hallazgos "seed" de `07-CONTEXT.md` se confirmaron TODOS contra el código real (con matices en el hallazgo 8 — ver abajo). Además se detectaron **4 hallazgos nuevos** durante esta investigación, el más importante de los cuales es un bug de severidad alta: `markAllAsTouched()` en objetos anidados invoca por error `markAllAsUntouched()` en sub-controles compuestos (`contexts/object.ts:161`), lo que significa que el submit-gate rediseñado (D-07, que depende de tocar todos los campos antes de validar) **no propaga correctamente en formularios con objetos/arrays anidados** si no se corrige junto con el resto del rediseño.

Para el reemplazo de `Validators` por Zod, Zod 4 ya expone `z.file()` con `.min()`/`.max()`/`.mime()` — nativo, verificado vía Context7 — lo que simplifica el helper `fileSchema` de D-11 a un wrapper delgado en vez de reimplementar validación de archivos a mano. El wiring de i18n (`ZodIssue → {key, params}` — D-14) se resuelve leyendo `issue.message` (ya es la clave, por convención existente del template: `z.string().min(1, "auth.password.required")`) y derivando `params` de propiedades tipadas del issue según `issue.code` (`issue.minimum`, `issue.maximum`, confirmado en Zod 4 docs).

**Primary recommendation:** No tocar la arquitectura control/object/array. Construir el Zod-backing como una capa de *adapter* (`ValidatorFn` que envuelve `schema.safeParse`) que se inyecta en el `ControlSchema.validators` existente — cero cambios en el motor de estados. Corregir los 8+4 bugs de auditoría como parte del mismo pase de refactor (varios se resuelven "gratis" con el rediseño del submit gate y de la validación async).

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Máquina de estados reactiva (control/object/array, touched/dirty/status) | Browser / Client | — | Zustand vanilla client-only (`"use client"` en todos los `contexts/*.ts`); nunca corre en servidor. |
| Validación sync de shape (Zod `safeParse`) | Browser / Client | API / Backend | El mismo Zod schema valida en cliente (feedback inmediato, D-05/D-07) y en el server action (`validate()`, autoridad final). Duplicación intencional — nunca confiar solo en el cliente. |
| Validación async contra server (email-taken) | API / Backend | Browser / Client | La regla de negocio vive en una query/server action (`safe()`-wrapped); `useAsyncFieldValidation` en el cliente solo orquesta debounce/cancelación/last-wins sobre esa llamada. |
| Bridge error→campo (`details.fields` → control) | Browser / Client | API / Backend | El server produce el shape (`validate()` ya lo hace); el cliente (`<Form>`) es responsable de rutear cada `[path, key]` al control y traducir. |
| Resolución i18n de mensajes de error | Browser / Client | — | `<FieldError>` usa `useTranslations()` (next-intl client hook) — nunca se traduce server-side (regla existente del template, AGENTS.md §i18n). |
| Serialización payload → `body`/`FormData` | Browser / Client | — | `toFormData`/`parseFormData` (`functions/form-data.ts`) corren en el cliente antes de invocar la server action. |
| Persistencia final (creación/actualización de entidades) | API / Backend | Database / Storage | Fuera de scope de Phase 7 — lo consume vía `action` prop de `<Form>` (server actions de otros módulos, ej. `signIn`/`signUp` en Phase 8/9). |

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `zod` | `^4.4.3` (resuelto `4.4.3`, ya instalado) [VERIFIED: npm registry + package.json] | Contrato único de validación (D-05) | Ya es la convención del template (`src/modules/session/server/validator.ts`, `src/modules/intl/server/validator.ts`, `src/modules/theme/server/validator.ts`); mismo schema en cliente y servidor. |
| `zustand` | `^5.0.13` (resuelto `5.0.13`, ya instalado; latest npm `5.0.14`) [VERIFIED: npm registry] | Motor de estado por control/object/array (ya en uso, D-06 preserva) | Patrón `createStore` vanilla + Context ya es la convención de todo el template. |
| `imask` | **no instalado — instalar `^7.6.1`** [VERIFIED: npm registry, `npm view imask version` → `7.6.1`, publicado 2024-05-21] | Máscaras de input (`natives/input.tsx` ya importa `IMask, Masked, InputMask, MaskedOptions` de `"imask"`) | D-20 — mantiene el feature de máscaras existente; es UI-lib pura, no vendor-service, no viola "minimizar vendor lock-in" del CLAUDE.md. |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| (ninguna nueva) | — | `useDebounce`/`useDebounceMap` se inlinean (D-20) — no se instala reemplazo de `@wolfden-ui/system` | El inline vive en `src/modules/forms/hooks/use-debounce.ts` (nuevo) — ver Code Example. |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Zod para file validation manual | `Validators.file`/`Validators.files` (actual, a remover) | Zod 4 `z.file()` es nativo, con `.min()`/`.max()`/`.mime()` — reimplementar a mano (como hoy) es exactamente el tipo de "hand-roll" que el template busca evitar (ver §Don't Hand-Roll). |
| `imask` (core) | `react-imask` (wrapper con `useIMask`/`<IMaskInput>`) | El código actual (`natives/input.tsx`) ya usa el patrón imperativo (`IMask(element, opts)` + `useLayoutEffect` + `.on("accept")`) sin el wrapper React — **no cambiar esto**, es más control fino sobre cuándo sincronizar con el store y evita una dependencia adicional. `react-imask` solo aportaría azúcar sintáctica que no es necesaria dado que el control ya expone `.value`/`.setValue`. |

**Installation:**
```bash
bun add imask
```

## Architecture Patterns

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│  Browser / Client                                                    │
│                                                                        │
│  useFormObject(zodSchema, initial)                                   │
│         │ construye ObjectSchema derivando cada campo de              │
│         │ zodSchema.shape[name] (D-08) → wrappea en zodSyncValidator  │
│         ▼                                                              │
│  createObject(schema) ──► FormObjectStore (Zustand vanilla)          │
│         │                                                              │
│         │ mount                                                        │
│         ▼                                                              │
│  <Form store={form.store} action={serverAction} onSuccess onError>   │
│         │                                                              │
│         │ provee FormObjectContext                                    │
│         ▼                                                              │
│  <Input name="email" />  ◄── useFormControl({}, { name }) ──►         │
│         │                     useControlContext("email")               │
│         │ onChange → control.setValue(v)                              │
│         │   → zodSyncValidator corre value contra zodSchema.shape.email│
│         │   → status: valid | invalid (sync, inmediato)                │
│         │                                                              │
│  useAsyncFieldValidation("email", checkEmailTaken)                   │
│         │ (solo dispara si el shape-sync pasó — D-09)                  │
│         │ debounce → AbortController → last-wins                      │
│         │ status: validating → valid | invalid                        │
│         ▼                                                              │
│  onSubmit(e):                                                          │
│    1. store.markAllAsTouched()                                        │
│    2. await schema.safeParseAsync(store.value)   (D-07, gate real)    │
│    3. si falla shape → distiller ZodIssue→{key,params} por path       │
│       → control.setError() por campo, NO llama action                 │
│    4. si pasa shape (y ningún async pending) → isSubmitting=true      │
│       → await action(store.value)                 (server action)     │
└─────────────────────────┬─────────────────────────────────────────────┘
                           │  [error, data] = safe()-tuple
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│  API / Backend (server action, "use server")                         │
│                                                                        │
│  safe(async (body) => {                                              │
│    const [error, data] = await validate(Schema, body)  // FORM-03     │
│    if (error) throw error   // details.fields: {email: "auth..taken"} │
│    ...lógica de negocio...                                            │
│  })                                                                    │
└─────────────────────────┬─────────────────────────────────────────────┘
                           │ tupla [ExceptionPrimitive|null, data]
                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│  Browser / Client — <Form> recibe la tupla                           │
│                                                                        │
│  if (error?.details?.fields) {                                        │
│     for (const [path, key] of Object.entries(error.details.fields))  │
│        getControlByPath(path)?.setError({ key })                      │
│  } else if (error) {                                                   │
│     store.setState({ formError: error })   // business error (D-16)  │
│     onError?.(error)                        // consumidor decide toast│
│  } else {                                                              │
│     onSuccess?.(data)                                                  │
│  }                                                                     │
│  isSubmitting = false                                                 │
└─────────────────────────────────────────────────────────────────────┘
```

### Recommended Project Structure

Refinamiento del árbol existente (rename, no reescritura):

```
src/modules/forms/
├── types/                    # RENAME de interfaces/ (D-19) — mismos 6 archivos
│   ├── abstract.ts
│   ├── array.ts
│   ├── common.ts              # ValidatorError cambia forma: { key: string; params?: Record<string, unknown> } | null
│   ├── control.ts
│   ├── object.ts
│   └── schema.ts
├── functions/
│   ├── control.ts             # motor — fixes de auditoría, sin reescribir estructura
│   ├── object.ts               # fix aliasing (Finding 5) + fix markAllAsTouched (Finding 9)
│   ├── array.ts
│   ├── equals.ts               # fix File/FileList/Set/Map (Finding 6)
│   ├── zod-adapter.ts          # NUEVO — zodSyncValidator(schema): ValidatorFn
│   ├── distill-issue.ts        # NUEVO — ZodIssue → { key, params } (D-14)
│   ├── file-schema.ts          # NUEVO — fileSchema({ maxSize, types, extensions }) (D-11)
│   ├── form-data.ts             # se mantiene, ya compliant
│   └── parsers.ts               # fix @wolfden-ui/system import (D-20)
│   # validators.ts SE ELIMINA (D-05)
├── contexts/
│   ├── control.ts
│   ├── object.ts               # + slice isSubmitting/formError (D-16)
│   ├── array.ts
│   └── index.ts
├── hooks/
│   ├── use-form-control.ts     # fix useRef→useState pattern (Finding 10)
│   ├── use-form-object.ts      # fix useRef→useState pattern (Finding 10)
│   ├── use-form-array.ts       # fix useRef→useState pattern (Finding 10)
│   ├── use-control-context.ts  # fix useMemo missing `name` dep (Finding 11)
│   ├── use-async-field-validation.ts  # NUEVO (D-09, FORM-04)
│   ├── use-debounce.ts         # NUEVO — inline de useDebounce/useDebounceMap (D-20)
│   ├── use-change-error.ts
│   ├── use-change-status.ts
│   └── use-change-value.ts
├── components/                # RENAME de natives/ (D-19)
│   ├── form.tsx                # + submit gate real (Finding 1) + isSubmitting/formError (D-16)
│   ├── input.tsx               # forwardRef → ref-as-prop (Finding 9)
│   ├── textarea.tsx            # ídem
│   ├── select.tsx               # ídem
│   ├── checkbox.tsx             # ídem
│   ├── radio.tsx                # ídem
│   └── field-error.tsx          # NUEVO — <FieldError name /> (D-15)
└── index.ts                    # barrel — subset ergonómico (D-03)
```

### Pattern 1: Zod-backing de un control individual (D-05/D-08)

**What:** Envolver `schema.safeParse` como un `ValidatorFn` estándar del motor existente — cero cambios en `functions/control.ts`.
**When to use:** Siempre que un control derive su validación de un Zod schema (el caso por default).
```typescript
// functions/zod-adapter.ts — NUEVO
import type { ZodType } from "zod";
import type { ValidatorFn } from "../types/common";
import { distillIssue } from "./distill-issue";

export function zodSyncValidator<T>(schema: ZodType<T>): ValidatorFn<T> {
	return function zodSyncValidatorFn(value) {
		const result = schema.safeParse(value);
		if (result.success) return null;
		// D-14: primer issue gana (mismo criterio "first-wins" que src/services/validate.ts)
		return distillIssue(result.error.issues[0]!);
	};
}
```
Un `useFormObject` que recibe un Zod object schema (en vez del `ObjectSchema` reactivo crudo) construye el `ObjectSchema` derivando cada campo:
```typescript
// Pseudocódigo del wiring en useFormObject — exacto shape a discreción del planner
const objectSchema: ObjectSchema<T> = {};
for (const key in zodSchema.shape) {
	objectSchema[key] = {
		value: initial?.[key] ?? null,
		validators: [zodSyncValidator(fieldOverrides?.[key] ?? zodSchema.shape[key])], // D-08 precedencia
	};
}
```

### Pattern 2: Distiller `ZodIssue → { key, params }` (D-14)

**What:** El `.message` de cada `ZodIssue` YA es una clave i18n (convención existente: `z.string().min(1, "auth.password.required")` — confirmado en `src/modules/session/server/validator.ts`). Los `params` se derivan de propiedades tipadas del issue según `issue.code` (Zod 4 issue shapes verificados vía Context7: `$ZodIssueTooSmall.minimum`, `$ZodIssueTooBig.maximum`).
```typescript
// functions/distill-issue.ts — NUEVO
import type { ZodIssue } from "zod";

export type DistilledError = { key: string; params?: Record<string, unknown> };

export function distillIssue(issue: ZodIssue): DistilledError {
	const key = issue.message; // ya es la clave i18n por convención del schema
	switch (issue.code) {
		case "too_small":
			return { key, params: { min: issue.minimum } };
		case "too_big":
			return { key, params: { max: issue.maximum } };
		case "invalid_type":
			return { key, params: { expected: issue.expected } };
		default:
			return { key };
	}
}
```
**Nota de confianza:** el mapeo `issue.code → params` de arriba cubre los casos de uso más comunes (`min`/`max` de string, number, array). Casos adicionales (`too_big`/`too_small` con `origin: "date"`, `invalid_format`, etc.) deben sumarse incrementalmente — el `default: return { key }` es un fallback seguro (el mensaje se muestra sin interpolación) y NUNCA debe filtrar el objeto `issue` crudo al cliente (ver §Common Pitfalls, Info Leak).

### Pattern 3: `useAsyncFieldValidation` (D-09, FORM-04)

**What:** Hook standalone que NO usa el `asyncValidators` array nativo del control (ese path tiene los bugs de auditoría #3/#4) — orquesta debounce + `AbortController` + last-wins directamente sobre `control.setError`/`control.store`.
```typescript
// hooks/use-async-field-validation.ts — NUEVO
"use client";
import { useEffect, useRef } from "react";
import { useStore } from "zustand";
import { useControlContext } from "./use-control-context";
import type { ControlStore } from "../types/control";
import type { DistilledError } from "../functions/distill-issue";

export type AsyncFieldValidatorFn<T> = (value: T, signal: AbortSignal) => Promise<DistilledError | null>;

export function useAsyncFieldValidation<T = any>(name: string, fn: AsyncFieldValidatorFn<T>, opt: { debounce?: number } = {}) {
	const control = useControlContext<ControlStore<T>>(name);
	const value = useStore(control!, (s) => s?.value as T);
	const isShapeValid = useStore(control!, (s) => s?.status !== "invalid");
	const generation = useRef(0);

	useEffect(() => {
		if (!control || !isShapeValid) return; // D-09: async solo si el shape-sync pasó
		const gen = ++generation.current;
		const controller = new AbortController();

		control.getState().setError(null, { captureChange: "status" }); // marca validating sin tocar `value`
		control.setState({ status: "validating" });

		const timer = setTimeout(() => {
			fn(value, controller.signal)
				.then((result) => {
					if (gen !== generation.current || controller.signal.aborted) return; // last-wins
					control.getState().setError(result);
				})
				.catch(() => {
					if (controller.signal.aborted) return;
					// Nunca propagar el error crudo al control (ver Audit Finding 4) — solo loguear.
				});
		}, opt.debounce ?? 0);

		return () => {
			clearTimeout(timer);
			controller.abort();
		};
	}, [control, value, isShapeValid, fn, opt.debounce]);
}
```
**Caso guía (email-taken):**
```typescript
useAsyncFieldValidation("email", async (email, signal) => {
	const [error] = await checkEmailAvailable({ email }, { signal }); // server query safe()-wrapped
	if (error) return null; // error de red/servidor no es "email taken" — no bloquear el campo
	return null; // disponible
});
```

### Pattern 4: Server error bridge en `<Form>` (D-13, FORM-03)

**What:** `<Form>` orquesta: `safeParseAsync` client-side → `action` → distribución de `details.fields` o `formError`.
```typescript
// components/form.tsx — reescritura del submit handler (D-07, D-13, D-16)
async function handleOnSubmit(e: React.FormEvent<HTMLFormElement>) {
	e.preventDefault();
	const state = store.getState();

	state.markAllAsTouched(); // requiere Audit Finding 9 corregido para objetos anidados

	const parsed = await zodSchema.safeParseAsync(state.value); // D-07 — gate real, reemplaza isInvalid stale-check (Finding 1)
	if (!parsed.success) {
		for (const issue of parsed.error.issues) {
			const path = issue.path.map(String).join(".");
			const control = getControlByPath(store.getState(), path); // reusa util existente de use-control-context.ts
			control?.getState().setError(distillIssue(issue));
		}
		return; // NUNCA llama action con shape inválido
	}

	if (state.isPending) return; // Audit Finding 7 — no submit mientras async pendiente

	store.setState({ isSubmitting: true, formError: null });
	const [error, data] = await action(state.value);
	store.setState({ isSubmitting: false });

	if (error?.details?.fields) {
		for (const [path, key] of Object.entries(error.details.fields as Record<string, string>)) {
			getControlByPath(store.getState(), path)?.getState().setError({ key });
		}
		onError?.(error);
		return;
	}

	if (error) {
		store.setState({ formError: error });
		onError?.(error);
		return;
	}

	onSuccess?.(data);
	if (resetOnSuccess) store.getState().reset();
}
```

### Pattern 5: `<FieldError name />` (D-15, UI-04 funcional)

```tsx
// components/field-error.tsx — NUEVO
"use client";
import { useTranslations } from "next-intl";
import { useControlContext } from "../hooks/use-control-context";
import type { ControlStore } from "../types/control";
import { useStore } from "zustand";

export function FieldError({ name }: { name: string }) {
	const control = useControlContext<ControlStore>(name);
	const error = useStore(control!, (s) => s?.error);
	const isTouched = useStore(control!, (s) => s?.isTouched);
	const t = useTranslations();

	if (!error || !isTouched) return null;
	return <span role="alert">{t(error.key, error.params)}</span>;
}
```
**Nota:** `isTouched` gate evita mostrar errores antes de que el usuario interactúe con el campo (patrón estándar; el submit gate en Pattern 4 marca todos como touched, así que errores de submit sí aparecen).

### Anti-Patterns to Avoid

- **Reescribir el motor control/object/array:** el dueño invirtió mucho tiempo en este diseño (ver `<specifics>` de CONTEXT.md). Los cambios de Phase 7 son capas encima (Zod adapter, hooks nuevos), nunca un reemplazo de la arquitectura Zustand-per-control.
- **Traducir en el server:** igual que el resto del template (`AGENTS.md §i18n`), los mensajes de Zod viajan como claves crudas; `<FieldError>`/`useTranslations` traducen client-side.
- **`<Form>` importando `useToast`:** D-17 — mantiene forms agnóstico del módulo toast.
- **Usar el `asyncValidators` nativo del control para casos server-backed:** ese path tiene la race condition de Audit Finding 3; D-09 lo reemplaza explícitamente con `useAsyncFieldValidation`.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Validación de shape/tipo/mínimos | `Validators` custom (a remover, D-05) | `zod` schemas + `zodSyncValidator` adapter | Duplicación de reglas cliente/servidor (drift bugs); Zod ya es el estándar del template en todos los demás módulos. |
| Validación de archivos (tamaño/mime) | `Validators.file`/`Validators.files` a mano | `z.file().min()/.max()/.mime()` (Zod 4 nativo, [VERIFIED: Context7 zod_dev_v4]) | Zod 4 ya soporta esto de forma nativa — reimplementar es exactamente el anti-patrón que el template evita. Extensiones (`.pdf`, `.jpg`) requieren un `.refine()` adicional ya que `z.file().mime()` solo valida MIME type. |
| Máscaras de input | Parser regex a mano para teléfono/moneda/fecha | `imask` (ya integrado en `natives/input.tsx`, solo falta `bun add imask`) | Librería madura, ya integrada correctamente en el código existente — instalar la dependencia, no tocar el wiring. |
| Debounce genérico | `setTimeout` disperso por componente | `useDebounce`/`useDebounceMap` inline (D-20, ~15 líneas c/u) | Ya existe el contrato (`DebounceFn`/`DebounceMapFn` en `types/common.ts`) — solo falta la implementación, no un rediseño. |
| Deep-equality de valores de control | Comparación manual campo-por-campo en cada primitive | `equals()` (`functions/equals.ts`, YA EXISTE, solo falta usarlo + fix de Finding 6) | Ya escrito, sub-utilizado — el bug es no invocarlo, no la ausencia de la utilidad. |

**Key insight:** Casi todo lo que "falta" en este dominio ya existe en el código o en Zod 4 nativo. El riesgo real no es hand-rolling nuevo sino **no conectar** utilidades ya escritas (`equals()`) o **reintroducir** hand-rolling donde Zod 4 ya resuelve el caso nativamente (`z.file()`).

## Audit Findings — Motor Reactivo (D-25)

> Mandato explícito del dueño: pase dedicado de bugs/seguridad/performance. Los 8 hallazgos "seed" de CONTEXT.md se verificaron contra el código real; se agregan 4 hallazgos nuevos encontrados durante la lectura completa.

### Hallazgos seed (verificados)

| # | Hallazgo (seed) | Ubicación | Veredicto | Evidencia |
|---|------------------|-----------|-----------|-----------|
| 1 | Submit sin gate de validación | `natives/form.tsx:47-52` | **CONFIRMADO** | `handleOnSubmit` lee `store.getState().isInvalid` sin llamar `validate()`/`markAllAsTouched()` antes. Un control creado con `status: "valid"` (default cuando no hay validators fallidos al montar) nunca re-evaluado pasa el gate. D-07 (`safeParseAsync` en submit) lo cierra — ver Pattern 4. |
| 2 | Igualdad por referencia en `setValue` | `functions/control.ts:71` | **CONFIRMADO** | `if (oldValue === value && !force) return`. Para `Date`/`File`/objetos, dos valores "iguales" por contenido pero distinta referencia pasan de largo (no re-validan) o dos renders con el mismo objeto disparan updates innecesarios. `equals()` existe (`functions/equals.ts`) pero no se usa acá — fix: `if (equals(oldValue, value) && !force) return`. |
| 3 | Race / sin cancelación en async nativo | `functions/control.ts:88-93` (dentro de `setValue`) | **CONFIRMADO** | `getAsyncErrors(...).then(set)` — sin `AbortController`, sin generación/last-wins. Si el usuario tipea rápido, una promesa vieja puede resolver después de una nueva y pisar `status`/`error` con datos stale. El mismo patrón se repite en `reset()` (líneas 114-119) y en `asyncValidate()` (líneas 140-150) — 3 sitios con el mismo bug, no solo 1. D-09 reemplaza el flujo completo para casos server-backed vía `useAsyncFieldValidation`; si el path nativo (`asyncValidators` en `ControlSchema`) se conserva para algún uso interno, debe recibir el mismo fix de cancelación. |
| 4 | Async serial + leak de error crudo | `functions/control.ts:43-63` (`getAsyncErrors`) | **CONFIRMADO (parcial — matiz)** | El `catch` en la línea 56-62 sí mete el `Error` crudo en `error: { async: true, data: error }` — confirmado, es un info-leak real (stack/mensaje del server puede llegar a la UI) y rompe el contrato i18n (`data` no es una clave). Sobre "serial": el `for await (const validator of validators)` SÍ ejecuta los async validators uno por uno (no en paralelo) — pero esto es una decisión de diseño consistente con el resto del motor (primer-error-gana, igual que los validators sync), no necesariamente un bug de performance a resolver aisladamente; se vuelve moot una vez D-09 mueve la validación async server-backed fuera de este path. El fix necesario e independiente es el error-leak del catch: reemplazar `data: error` por un `{ key: "forms.async_error" }` genérico + loguear el error real server-side/vía `Logger`, nunca en el state del control. |
| 5 | Mutación de store compartido | `functions/object.ts:19-24` (`getObjectControl`) | **CONFIRMADO** | `control.setState({ name: path, parent })` muta un store `AbstractStore` recibido como `schema` (caso: reusar un control ya creado como field de un object). Si el mismo store se pasa a dos objetos distintos (o al mismo objeto dos veces), el segundo `setState` pisa `name`/`parent` del primero — aliasing real. Mismo patrón en `functions/array.ts:8-13` (`getArrayControl`). **Fix recomendado:** documentar como anti-patrón explícito ("nunca reusar un control-store ya montado en un objeto/array padre distinto — crear uno nuevo por composición") + agregar guard dev-only (`if (parent && control.getState().parent && control.getState().parent !== parent) console.warn(...)`) en vez de un refactor estructural mayor (el aliasing es inherente a pasar referencias de store crudas como "schema", que es una feature intencional del diseño para composición de sub-formularios). |
| 6 | `equals()` trata `File`/`FileList`/`Set`/`Map` como objeto plano | `functions/equals.ts:16-23` | **CONFIRMADO** | La rama `typeof a === "object"` hace `Object.keys(a)` — para `File` esto es `[]` (las propiedades de `File` son getters del prototipo, no own-enumerable-keys), así que dos `File` distintos con distinto contenido comparan `true` (iguales). Mismo problema para `FileList`, `Set`, `Map` (sus datos no viven en `Object.keys`). Combinado con Finding 2 (una vez se cablee `equals()` en `setValue`), esto rompe `isDirty`/re-validación para file inputs — relevante para Phase 9 (avatar upload). **Fix:** agregar casos explícitos antes de la rama genérica: `instanceof File` (comparar `.name`+`.size`+`.lastModified`), `instanceof FileList`/`Array.from` (comparar longitud + cada `File`), `instanceof Set`/`instanceof Map` (comparar tamaño + entries). |
| 7 | Submit mientras async pendiente | `functions/object.ts` (`getObjectState`, `status` derivation) + `natives/form.tsx:50` | **CONFIRMADO** | `getObjectState` calcula `isPending` correctamente (`states.status.some(s => s === "validating")`), pero `<Form>.handleOnSubmit` solo chequea `state.isInvalid` — un objeto `"validating"` no es `"invalid"`, así que el submit puede disparar `onSubmit`/`action` antes de que resuelva un validator async (ej. email-taken en curso). Pattern 4 arriba agrega el chequeo `if (state.isPending) return`. |
| 8 | `getControlByPath` en paths anidados | `hooks/use-control-context.ts:9-40` | **NO REPRODUCIBLE TAL COMO SE DESCRIBE — pero hay un bug relacionado real (ver Finding 11)** | Se leyó el loop completo: cada iteración del `for` SIEMPRE retorna (ya sea el `store` en el último segmento, ya sea `null` en el `else`) o reasigna `currentStore` y continúa — nunca llega a completar el loop sin retornar antes. El `return currentStore` posterior al `for` (línea 35) es código muerto en la práctica; no se observó un camino de ejecución donde devuelva un `state` en vez de un `store`. Se recomienda mantener el fix igual (es dead code inofensivo, se puede simplificar/eliminar por claridad) pero el researcher no pudo confirmar el escenario de bug descrito en el seed. **Bug real relacionado (nuevo, ver Finding 11 abajo):** el `useMemo` en `useControlContext` (línea 44-55) tiene un array de dependencias `[context]` que NO incluye `name` pese a que la función interna depende de `name` — ver detalle abajo. |

### Hallazgos nuevos (no estaban en el seed)

| # | Hallazgo | Ubicación | Severidad | Detalle |
|---|----------|-----------|-----------|---------|
| 9 | `markAllAsTouched()` en objetos anidados llama `markAllAsUntouched()` | `contexts/object.ts:161` | **ALTA** | ```ts\nmarkAllAsTouched: () => {\n  for (const path in controls) {\n    const state = controls[path].getState()\n    if ("markAsTouched" in state) state.markAsTouched()\n    else state.markAllAsUntouched()  // ← BUG: debería ser markAllAsTouched()\n  }\n}\n``` Cuando un campo del objeto es a su vez otro `FormObjectControl`/`FormArray` anidado (no tiene `markAsTouched`, tiene `markAllAsTouched`), la rama `else` invoca por error `markAllAsUntouched()` en vez de `markAllAsTouched()`. **Esto es crítico para Phase 7**: el submit-gate rediseñado (Pattern 4, D-07) depende de `store.markAllAsTouched()` para que `<FieldError>` (gateado por `isTouched`, D-15) muestre errores tras un submit fallido. Con este bug, formularios con objetos/arrays anidados (direcciones, items de un pedido, etc.) nunca marcan sus sub-campos como touched en submit → los errores de validación existen en el estado pero `<FieldError>` los oculta (`isTouched === false`). El equivalente en `contexts/array.ts` (líneas ~209-216) está bien implementado (`state.markAllAsTouched()` correcto) — el bug es exclusivo de `object.ts`. |
| 10 | `useRef` + asignación durante render en los 3 hooks raíz (`react-hooks/refs`) | `hooks/use-form-control.ts:45,49,53,56`; `hooks/use-form-object.ts:44,47`; `hooks/use-form-array.ts:45,48` | **MEDIA (compliance + correctness bajo Compiler)** | Los tres hooks hacen `const xRef = useRef(null); if (!xRef.current) xRef.current = createX(...)` y LEEN `xRef.current` en el mismo render (ej. `useStore(controllerRef.current)`). Esto es exactamente el patrón que `src/modules/AGENTS.md` (línea 183, sección `components/`) documenta como **prohibido** bajo React 19 + React Compiler (regla `react-hooks/refs`): "React 19 + React Compiler marcan como error cualquier acceso a `ref.current` durante render." El fix documentado en AGENTS.md para el caso análogo (`*-provider.tsx`) es `useState(() => createStore(...))` con lazy initializer. Para `useFormControl` el fix es más sutil porque hay 3 fuentes posibles de controller (prop `control` externo, `contextControl`, o creación nueva) evaluadas condicionalmente — el planner debe diseñar el lazy-init de forma que solo la rama "crear nuevo" entre al `useState`, ya que `control`/`contextControl` son valores externos estables que no requieren `ref`/`state` propios. Para `useFormObject`/`useFormArray` el fix es directo (`const [store] = useState(() => createObject(schema, {...})); return useStore(store, ...)`) porque siempre crean, nunca reciben un control externo. |
| 11 | `useMemo` sin `name` en deps — contexto stale si `name` cambia post-mount | `hooks/use-control-context.ts:44-55` | **BAJA (edge case)** | `useMemo(() => { if (!context \|\| !name) return {...fakeStore}; return context; }, [context])` — el array de deps solo tiene `context`, pero la condición usa `!name`. Si `context` es truthy y `name` pasa de `""` a un valor real en un render posterior (mismo `context`, ej. un campo de `FormArray` cuyo índice/name se resuelve async), el `useMemo` NO se recalcula y sigue devolviendo el fake store nulo indefinidamente para ese hook instance. Edge case poco común (la mayoría de los `name` son estáticos), pero vale corregir sumando `name` al array de deps ya que es una línea de fix trivial. |
| 12 | Type drift: `FormControlAction.setError` no coincide con la implementación | `types/control.ts:73` vs `functions/control.ts:213-217` | **BAJA (higiene de tipos)** | La interfaz declara `setError: (error: ValidatorError \| null) => void` (un solo parámetro), pero la implementación acepta un segundo parámetro opcional `{ captureChange = true }: FnOptions`. No rompe nada hoy (TS permite llamar con menos args de los que la implementación acepta si el tipo declarado tiene menos), pero es exactamente el tipo de discrepancia que la auditoría del dueño pidió cazar — y se vuelve relevante para Pattern 3 (`useAsyncFieldValidation`) que SÍ necesita pasar el segundo parámetro para no disparar side-effects de `captureChange` no deseados. Alinear la firma de la interfaz con la implementación real. |

## Common Pitfalls

### Pitfall 1: Confiar en `.value` de Zod para producir el error UI directamente

**What goes wrong:** Renderizar `issue.message` directo sin pasar por `useTranslations` — si el schema define el mensaje como string literal en vez de clave, aparecen strings en inglés/español hardcodeados mezclados con las claves reales.
**Why it happens:** Es fácil escribir `z.string().min(1, "El nombre es requerido")` (string final) en vez de `"forms.name.required"` (clave) durante desarrollo rápido.
**How to avoid:** Ningún schema de forms debe tener un string final como segundo argumento de un validador Zod — code review/lint manual (no hay regla eslint automática para esto hoy).
**Warning signs:** Un `<FieldError>` que muestra un string en inglés aunque el locale activo sea `es`.

### Pitfall 2: Info leak de errores async crudos (Audit Finding 4)

**What goes wrong:** Un error de red/server (con stack trace, mensaje interno) llega hasta el DOM vía `control.error`.
**Why it happens:** El path nativo `getAsyncErrors` catch-block mete el `Error` crudo en el state (confirmado, ver Audit Finding 4).
**How to avoid:** `useAsyncFieldValidation` (Pattern 3) nunca debe propagar el `catch` de `fn()` al `control.setError` — solo loguear (vía `Logger`, nunca `console.*` directo per AGENTS.md) y dejar el campo en su último status válido conocido.
**Warning signs:** `control.error` con shape `{ async: true, data: <Error> }` en vez de `{ key, params }`.

### Pitfall 3: Async validation disparando antes de que el shape-sync pase

**What goes wrong:** Un `useAsyncFieldValidation` mal cableado dispara la llamada al server con un valor todavía inválido (ej. `""` para email) — round-trip innecesario, o peor, un endpoint de "email-taken" que no maneja bien un email malformado.
**Why it happens:** D-09 exige explícitamente que el async solo corra "si el shape pasa" — fácil de olvidar si el hook se implementa sin ese gate.
**How to avoid:** Pattern 3 usa `isShapeValid = control.status !== "invalid"` como guard antes de programar el `setTimeout`.
**Warning signs:** Requests de red disparándose con valores vacíos o obviamente inválidos en el Network tab.

### Pitfall 4: `z.file().mime()` no valida extensión de archivo

**What goes wrong:** Un `fileSchema({ extensions: ["pdf"] })` que solo usa `z.file().mime(...)` deja pasar un archivo `.exe` renombrado a `.pdf` con MIME type spoofeado, o rechaza un `.pdf` legítimo cuyo MIME type del browser es inconsistente.
**Why it happens:** `z.file().mime()` valida `file.type` (MIME reportado por el browser, no confiable per se), no la extensión del nombre.
**How to avoid:** D-11 combina `.mime()` + un `.refine()` adicional sobre `file.name.split(".").pop()` — y para casos de seguridad real (ej. avatar upload en Phase 9), la validación de contenido real (magic bytes) debe vivir server-side en el adapter de `UploadService`, nunca confiar solo en el cliente. Ver §Security Domain.
**Warning signs:** Un archivo `.pdf.exe` pasando la validación cliente-side.

## Code Examples

### `useDebounce`/`useDebounceMap` inline (D-20)

```typescript
// hooks/use-debounce.ts — NUEVO, reemplaza el import de "@wolfden-ui/system"
"use client";
import { useEffect, useRef } from "react";
import type { DebounceFn, DebounceMapFn } from "../types/common";

export function useDebounce(delay: number): DebounceFn {
	const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

	useEffect(() => {
		return () => clearTimeout(timerRef.current);
	}, []);

	// Sin useCallback: React Compiler (reactCompiler: true en next.config.ts) memoiza
	// automáticamente — agregar useCallback manual viola el anti-patrón documentado
	// en AGENTS.md §UI Primitives ("NO agregar useMemo/useCallback manualmente").
	return (fn) => {
		clearTimeout(timerRef.current);
		timerRef.current = setTimeout(fn, delay);
	};
}

export function useDebounceMap(delay: number): DebounceMapFn {
	const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

	useEffect(() => {
		return () => timersRef.current.forEach((timer) => clearTimeout(timer));
	}, []);

	return (path, fn) => {
		clearTimeout(timersRef.current.get(path));
		timersRef.current.set(path, setTimeout(fn, delay));
	};
}
```

### `fileSchema` helper (D-11) sobre `z.file()` nativo de Zod 4

```typescript
// functions/file-schema.ts — NUEVO
// Source: https://zod.dev/v4 (z.file() — verificado vía Context7 /websites/zod_dev_v4)
import { z } from "zod";

export type FileSchemaOptions = {
	maxSize?: number;
	types?: string[];
	extensions?: string[];
};

export function fileSchema({ maxSize, types, extensions }: FileSchemaOptions = {}) {
	let schema = z.file();

	if (maxSize) schema = schema.max(maxSize, "forms.file.max_size");
	if (types && types.length > 0) schema = schema.mime(types as [string, ...string[]], "forms.file.type");

	if (extensions && extensions.length > 0) {
		return schema.refine((file) => extensions.includes(file.name.split(".").pop() ?? ""), "forms.file.extension");
	}

	return schema;
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|---------------|--------|
| `Validators.file`/`Validators.files` (regex + checks manuales) | `z.file().min()/.max()/.mime()` | Zod 4 (ya instalado, `^4.4.3`) | El helper `fileSchema` (D-11) se reduce a un wrapper delgado en vez de reimplementar validación de tamaño/tipo. |
| `Validators` class custom con 10 métodos estáticos | Zod schemas + `zodSyncValidator` adapter | D-05 (esta fase) | Elimina drift entre validación cliente/servidor — mismo schema en ambos lados. |
| `getAsyncErrors` nativo sin cancelación (`asyncValidators` array del control) | `useAsyncFieldValidation` hook dedicado con `AbortController` + last-wins | D-09 (esta fase) | El path nativo queda como mecanismo de bajo nivel (posiblemente vestigial); toda validación server-backed nueva debe usar el hook, no `.addAsyncValidators`. |
| `forwardRef` + `useImperativeHandle` en las 5 field primitives | `ref` como prop directa (React 19) | Ya vigente en el resto del template desde Phase 6 (D-20 de AGENTS.md, UI Primitives) | Las 5 primitives (`Input`/`Textarea`/`Select`/`Checkbox`/`Radio`) son código legacy pre-template que aún no migró — Phase 7 lo alinea. |

**Deprecado/desactualizado:**
- `@wolfden-ui/system` (paquete privado no instalado, importado en 4 archivos) — se elimina completamente, reemplazado por inline hooks (D-20).
- `interfaces/`/`natives/` como nombres de carpeta — reemplazados por `types/`/`components/` (convención `src/modules/AGENTS.md`).

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | El wiring exacto de `useFormObject` para aceptar un Zod object schema (en vez de/además del `ObjectSchema` reactivo crudo) — el pseudocódigo en Pattern 1 es una propuesta de diseño, no código verificado contra una implementación existente. | §Architecture Patterns Pattern 1 | Si el planner elige una forma distinta de inyectar el Zod schema (ej. overload separado `useFormObject(zodSchema)` vs `useFormObject(schema, { zodSchema })`), el resto de los code examples (Pattern 4, distiller) siguen siendo válidos porque operan sobre el control ya construido — el riesgo es bajo, es una decisión de forma de API, no de arquitectura. |
| A2 | El mapeo `issue.code → params` en `distillIssue` (Pattern 2) solo cubre `too_small`/`too_big`/`invalid_type` — no es exhaustivo de todos los `$ZodIssue*` de Zod 4. | §Architecture Patterns Pattern 2 | Bajo — el `default: return { key }` es un fallback seguro; el executor debe sumar casos (`invalid_format`, `invalid_union`, etc.) incrementalmente a medida que aparezcan en los schemas reales de Phase 8/9. |
| A3 | `useAsyncFieldValidation` (Pattern 3) asume que `useControlContext` devuelve un store estable entre renders para poder usar `useStore(control, selector)` de forma segura junto con `useEffect([control, value, ...])` — no se verificó exhaustivamente que no haya un ciclo de re-creación del store en algún escenario de `FormArray` con `move`/`swap` (que sí reordenan el array `controls` pero preservan las referencias de store individuales, según lectura de `contexts/array.ts` — confirmado que `move`/`swap` mutan el array de controls, no crean stores nuevos). | §Architecture Patterns Pattern 3 | Bajo-medio — si `useControlContext` devolviera una referencia distinta en cada render por algún motivo no detectado, el `useEffect` de `useAsyncFieldValidation` se re-ejecutaría de más (perf), no rompería correctness. |
| A4 | El Audit Finding 8 (seed) se marcó "no reproducible tal como se describe" en base a lectura estática del control-flow de `getControlByPath` — no se ejecutó el código en runtime con un caso concreto de path anidado profundo (3+ niveles) para confirmar 100%. | §Audit Findings Finding 8 | Bajo — si el executor encuentra un caso real donde sí se alcanza `return currentStore` (código muerto según este análisis), debe re-abrir el finding; el análisis estático es exhaustivo sobre las ramas del `for` pero un test unitario del executor en Phase 7 cerraría la duda definitivamente (ver §Validation Architecture). |

**Si esta tabla estuviera vacía:** no aplica — hay 4 asunciones de diseño nuevo marcadas arriba, todas de riesgo bajo/medio y todas señaladas explícitamente para que el planner las revise.

## Open Questions

1. **¿El path `asyncValidators` nativo del control (`ControlSchema.asyncValidators`, `control.addAsyncValidators`) se conserva para algún caso de uso, o queda completamente vestigial tras D-09?**
   - What we know: D-09 dicta que la validación async server-backed (el caso de uso principal) usa el hook dedicado, NO el array nativo. El array nativo sigue siendo parte del tipo (`FormControlFn.asyncValidators`) y de la API imperativa de bajo nivel (D-03 la mantiene accesible pero no promovida).
   - What's unclear: si algún consumidor interno (ej. un validator async simple sin necesidad de debounce/cancel) seguiría usando `addAsyncValidators` directamente, entonces los bugs de Audit Finding 3/4 en `getAsyncErrors` SIGUEN siendo alcanzables en producción y deben arreglarse igual (no solo "quedan moot").
   - Recommendation: el planner debe decidir explícitamente — o (a) arreglar `getAsyncErrors`/`setValue`/`reset` con `AbortController`+error-safe igual que el hook nuevo (defensive, cubre ambos casos), o (b) marcar el path nativo como deprecado/interno-only en AGENTS.md y garantizar que ningún field primitive lo invoque por default. La opción (a) es más segura dado que el tipo sigue siendo público.

2. **¿Cómo interactúa `resetOnSuccess` (D-23) con los errores seteados por el server bridge (`details.fields`) si el consumidor llama `form.reset()` manualmete en `onSuccess` en vez de usar la prop?**
   - What we know: D-23 dice que cambiar un field limpia su error client Y el seteado por el server; `formError` se limpia en el próximo submit.
   - What's unclear: si `reset()` (ya existe en el motor, `functions/control.ts:98-122` y equivalente en object/array) recalcula el schema por default o necesita recibir explícitamente el Zod-derived schema para no perder los validators Zod al resetear (el `reset()` actual acepta `newSchema?: ControlSchema<T>` — si no se pasa, usa `get().schema`, que en el diseño Zod-backed DEBE seguir teniendo el `zodSyncValidator` en `validators`, no solo el `value` inicial).
   - Recommendation: verificar en la implementación que el `schema` guardado en cada control (usado por `reset()`) efectivamente retiene el validator Zod-wrapped, no solo el valor inicial — si el executor arma el `ObjectSchema` una sola vez en `useFormObject` y ese mismo objeto persiste como `control.schema`, esto ya funciona sin cambios adicionales.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| `zod` | Validación de forms (D-05) | ✓ | `4.4.3` [VERIFIED: package.json + npm registry] | — |
| `zustand` | Motor reactivo (D-06) | ✓ | `5.0.13` [VERIFIED: package.json] | — |
| `imask` | Máscaras de `Input` (ya referenciado en `natives/input.tsx`) | ✗ | — (latest npm `7.6.1`) | Ninguno viable — el código YA importa `"imask"`; sin instalar, el módulo no compila. Debe instalarse (`bun add imask`), no hay fallback aceptable dado que el feature de máscaras ya está implementado y en uso. |
| `@wolfden-ui/system` | `useDebounce`/`useDebounceMap` (import actual, roto) | ✗ | — | Se ELIMINA (D-20) — no se instala, se reemplaza por inline hooks. No es una dependencia faltante a resolver, es código a remover. |
| `next-intl` | `<FieldError>` (`useTranslations`) | ✓ | `^4.11.1` (Phase 3) | — |

**Missing dependencies con no fallback:**
- `imask` — debe instalarse antes de que el módulo compile (`natives/input.tsx` ya lo importa).

**Missing dependencies con fallback (no aplica — se elimina, no se reemplaza):**
- `@wolfden-ui/system` — ver arriba.

## Validation Architecture

> `workflow.nyquist_validation: true` en `.planning/config.json` — sección requerida. No hay framework de test formal instalado aún (Phase 10 lo trae); el patrón vigente en el repo (Phases 1-6) es un smoke-script manual (`scripts/check-foundations.ts`, corrido con `bun run check:foundations`) que el planner debe extender.

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Ninguno formal — smoke-script manual (`scripts/check-foundations.ts`, patrón establecido en Phases 1-6) |
| Config file | `scripts/check-foundations.ts` (no hay `vitest.config.*` — Phase 10 lo instala) |
| Quick run command | `bun run check:foundations` |
| Full suite command | mismo (no hay suite separada aún) |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| FORM-01 | `useFormObject` con Zod schema deriva validators por campo (`schema.shape[name]`) y respeta override de field | smoke-assert | invariante nueva en `check:foundations` | ❌ Wave 0 |
| FORM-02 | `<Form store>` monta `FormObjectContext`; un `Input name="x"` sin `control` prop resuelve contra el context | smoke-assert (requiere DOM — considerar manual/checklist si `check-foundations.ts` no tiene jsdom) | `bun run check:foundations` (solo si es testeable sin DOM) o checklist manual | ❌ Wave 0 |
| FORM-03 | `details.fields` del server se distribuye al control correcto y aparece traducido en `<FieldError>` | manual-only (requiere render + i18n provider — sin RTL instalado hasta Phase 10) | checklist manual documentado en `VALIDATION.md`, justificación: no hay `@testing-library/react` en el repo hasta Phase 10 (`TEST-01`) | ❌ Wave 0 (framework no existe) |
| FORM-04 | `useAsyncFieldValidation` cancela una validación en curso cuando el valor cambia antes de resolver (last-wins) | smoke-assert (lógica pura, sin DOM: se puede testear el motor de generación/AbortController con un mock de `fn` y `vi`-less fake timers) | invariante nueva en `check:foundations` usando `setTimeout` reales (sin fake timers, ya que no hay Vitest) | ❌ Wave 0 |
| Audit Finding 2/6 (equals + File) | `equals(fileA, fileB)` con distinto `name`/`size` devuelve `false` | smoke-assert | invariante nueva en `check:foundations` | ❌ Wave 0 |
| Audit Finding 9 (`markAllAsTouched` anidado) | Un `FormObjectControl` anidado dentro de otro objeto, tras `markAllAsTouched()` del padre, queda con `isAllTouched === true` (no `false`) | smoke-assert | invariante nueva en `check:foundations` | ❌ Wave 0 |

### Sampling Rate

- **Per task commit:** `bun run check:foundations` (rápido, sin DOM, corre en <5s según el patrón de Phases 1-6).
- **Per wave merge:** mismo comando — no hay distinción quick/full hasta Phase 10.
- **Phase gate:** `bun run check:foundations` verde + `bun lint` sin errores de boundaries (D-04, forms como infra) + `bun build` sin errores de tipos antes de `/gsd-verify-work`.

### Wave 0 Gaps

- [ ] Extender `scripts/check-foundations.ts` con invariantes de Phase 7: `equals()` sobre `File`/`Date` (post-fix), `distillIssue()` sobre issues sintéticos de `too_small`/`too_big`, `zodSyncValidator()` sobre un schema simple, `markAllAsTouched()` en un objeto con un sub-objeto anidado (regression del Finding 9).
- [ ] No hay gap de framework — el patrón smoke-script ya existe y se reutiliza (Phase 10 migrará esto a Vitest formal, fuera de scope de Phase 7).
- [ ] FORM-02/FORM-03 (requieren render de componentes React + next-intl provider) quedan como **checklist manual** documentado en `VALIDATION.md` — justificación: `@testing-library/react`/jsdom no están instalados hasta `TEST-01` (Phase 10). Alternativa si el planner prefiere cobertura automatizada ya: instalar un subset mínimo de Vitest+RTL adelantado en Phase 7 (fuera del scope decidido en CONTEXT.md — no recomendado, engorda el phase).

## Security Domain

> `security_enforcement: true`, `security_asvs_level: 1` en `.planning/config.json` — sección requerida.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V5 Input Validation | Sí | Zod schemas (cliente Y servidor, D-05) — el cliente NUNCA es la única línea de defensa; `validate()` server-side (`src/services/validate.ts`) sigue siendo la autoridad. |
| V12 File & Resources (subset de V5 para uploads) | Sí (parcial — el helper existe en Phase 7, el uso real es Phase 9 avatar) | `fileSchema()` valida tamaño + MIME + extensión client-side (UX rápido); la validación de contenido real (magic-bytes, antivirus si aplica) es responsabilidad del adapter de `UploadService` server-side — Phase 7 NO implementa esa segunda capa, solo deja el schema reutilizable. |
| V7 Error Handling / Logging (mapeado a "no leak de info sensible") | Sí | Audit Finding 4 (info leak de `Error` crudo en `control.error`) es exactamente esta categoría — un error interno (posible stack trace, mensaje de excepción del server) no debe llegar al DOM/cliente. Fix: nunca propagar el `catch` de un validador async al state visible; loguear server-side/vía `Logger`. |
| V4 Access Control | No aplica directamente en Phase 7 | El bridge server→campo no introduce nuevos endpoints ni gates de autorización — reutiliza `safe()`/`validate()`/`authorization()` ya existentes en cada server action consumidora. |
| V6 Cryptography | No aplica | Forms no maneja secretos/tokens directamente. |

### Known Threat Patterns for este stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Info leak de error interno vía validación async (Audit Finding 4) | Information Disclosure | Nunca serializar un `Error`/excepción cruda en `control.error`; distiller siempre produce `{key, params}` con params de tipos primitivos conocidos, nunca objetos arbitrarios. |
| MIME-type spoofing en `fileSchema` (Pitfall 4) | Tampering | `z.file().mime()` client-side es UX, no seguridad — la validación de contenido real (magic bytes) debe vivir en el adapter server-side de `UploadService` (fuera de Phase 7, documentar como responsabilidad diferida hacia Phase 9). |
| XSS vía mensajes de error interpolados sin escape | Tampering / Information Disclosure | `<FieldError>` renderiza `t(error.key, error.params)` — next-intl escapa HTML por default en `useTranslations`; NUNCA usar `dangerouslySetInnerHTML` para renderizar mensajes de error, ni interpolar `params` que contengan HTML crudo proveniente de input de usuario sin sanitizar (los `params` deben ser valores primitivos como `min`/`max`, nunca el `value` crudo del campo). |
| Prototype pollution / key injection vía `path` dinámico en `getControlByPath`/`setValue` de objetos | Tampering | `path.split(".")` + acceso a `controls[part]` — el código actual no usa `path` para escribir dinámicamente en `Object.prototype` (usa un `Record` explícito `controls`), pero si el executor extiende esto para aceptar paths arbitrarios de usuario (no debería — los `name` de campos son siempre estáticos/hardcodeados en JSX, no user input), debe evitar keys tipo `__proto__`/`constructor`/`prototype`. Riesgo bajo hoy porque los `path` vienen de `name` props estáticos del código, no de input de usuario en runtime. |

## Sources

### Primary (HIGH confidence)
- Lectura completa del código fuente: `src/modules/forms/**` (30 archivos — interfaces/functions/contexts/hooks/natives/index.ts).
- `src/services/validate.ts`, `src/services/exception.ts`, `src/services/safe.ts` — confirmado el shape `details.fields: Record<string,string>` y el contrato tupla `[ExceptionPrimitive|null, data]`.
- `src/modules/AGENTS.md` — convención `useState` vs `useRef` para stores (línea 183), estructura de carpetas prohibidas (`interfaces/`, `client/`).
- `AGENTS.md` (raíz) — §UI Primitives (D-20 ref-as-prop, anti-`useCallback`/`useMemo` manual), §i18n (traducción solo client-side).
- `.planning/config.json` — `nyquist_validation: true`, `security_enforcement: true`, `security_asvs_level: 1`.
- Context7 `/websites/zod_dev_v4` — `z.file()` API (`.min()`/`.max()`/`.mime()`), Zod 4 issue shapes (`$ZodIssueTooSmall.minimum`, `$ZodIssueTooBig.maximum`), `error` customization API reemplazando `errorMap`, `.shape` sigue disponible en Zod 4 (`BaseSchema.shape`/`AdditionalSchema.shape` en ejemplos de `.extend()`).
- Context7 `/unmanner/imaskjs` — confirma paquete `imask` (core, ya usado en el código) vs `react-imask` (wrapper no usado, correctamente no elegido).
- `npm view imask version` → `7.6.1` (2024-05-21) [VERIFIED: npm registry].
- `npm view zod version` → `4.4.3` [VERIFIED: npm registry, coincide con `package.json`].
- `npm view zustand version` → `5.0.14` (latest; instalado `5.0.13`, dentro del rango `^5.0.13`) [VERIFIED: npm registry].

### Secondary (MEDIUM confidence)
- Ninguna — todo lo verificado en esta investigación se apoyó en lectura directa de código o Context7/npm registry.

### Tertiary (LOW confidence)
- Ninguna.

## Metadata

**Confidence breakdown:**
- Standard stack (Zod/imask/zustand): HIGH — versiones verificadas vía npm registry, uso ya presente en el código.
- Architecture patterns (Zod-adapter, distiller, bridge): MEDIUM-HIGH — el "qué" viene de decisiones lockeadas en CONTEXT.md (D-05 a D-17), el "cómo" concreto (firmas de función) es diseño nuevo del researcher, no verificado contra una implementación externa — marcado explícitamente en §Assumptions Log.
- Audit findings: HIGH — los 8 seed + 4 nuevos se verificaron leyendo el código línea por línea, con cita de archivo:línea para cada uno.
- Validation/Security sections: MEDIUM — se basan en el patrón ya establecido en Phases 1-6 del propio repo (smoke-script, ASVS aplicado por categoría), no en una fuente externa nueva.

**Research date:** 2026-07-09
**Valid until:** Válido mientras no cambie la versión de Zod instalada (`^4.4.3`) o la arquitectura del motor reactivo — sin fecha de expiración corta, ya que el código fuente ya existe y fue leído completo (no es investigación de "estado del arte" externo que se desactualice). Re-verificar `z.file()` API si se actualiza Zod a una versión mayor futura (`^5`).
