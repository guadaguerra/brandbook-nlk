# Phase 7: Forms + Form Fields - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-07-09
**Phase:** 7-forms-form-fields
**Areas discussed:** API surface, Motor de validación, Bridge error→campo+i18n, Primitivas+convenciones, FormArray, Toast, useAsyncFieldValidation, Payload, Lifecycle, Docs AGENTS.md, Barrel, eslint boundary, Auditoría del motor

---

## Contexto que reorientó la fase

Hallazgo al scoutear: `src/modules/forms/` YA existe (código del dueño, commit `5e75af0`), es un sistema estilo Angular Reactive Forms (`FormControl`/`FormObject`/`FormArray`). El ROADMAP describía una API imaginada distinta. Además el módulo no compila (deps `imask`/`@wolfden-ui/system` sin instalar), no usa Zod, y viola varias convenciones del template. La fase es **refinamiento**, no greenfield.

---

## API surface

| Option | Description | Selected |
|--------|-------------|----------|
| Gana el código real | `useFormObject`/`useFormControl`/`<Form store>` oficial; actualizar ROADMAP | ✓ |
| Gana el ROADMAP | Renombrar a `createFormStore`/`useFormField`/`<FormProvider>` | |
| Capa de compat encima | Core intacto + wrapper fino con la API del ROADMAP | |

**User's choice:** Gana el código real.
**Notes:** Es el diseño ya validado del dueño; el ROADMAP fue una aproximación.

---

## Motor de validación

| Option | Description | Selected |
|--------|-------------|----------|
| Zod object-level + Validators live | Zod contrato en submit, Validators como sugar | |
| Zod total, remover Validators | Zod única fuente, eliminar Validators | ✓ |
| Validators core + Zod bridge | Validators motor + `Validators.zod()` | |

**User's choice:** Zod total, remover Validators — PERO conservando el motor reactivo.
**Notes:** Reemplazar validaciones custom por Zod (más flexible). No descartar el motor reactivo: debe validar async (ej. email no existente), debounce como elemento opcional del field (control preciso para async). Tiene un Zod file schema reutilizable para sumar. Pidió explícitamente ver "cómo se afinaría para reemplazar Validators por zod" → se le presentó el diseño (schema como contrato, sync safeParse, async como hook dedicado, files como zod schema).

### Sub: field schema source

| Option | Description | Selected |
|--------|-------------|----------|
| Derivado del objeto | Solo el objeto; controls extraen `schema.shape[name]` | |
| Explícito por field | Cada field declara su schema | |
| Ambos (derivado + override) | Deriva por default; override per-field gana | ✓ |

**User's choice:** Ambos (derivado + override).

### Sub: file schema

| Option | Description | Selected |
|--------|-------------|----------|
| En forms como helper | Vive en forms, exportado del barrel, claves i18n | ✓ |
| Lo traigo yo | El dueño lo pega en el plan | |
| Vos proponelo | Claude decide ubicación | |

**User's choice:** En forms como helper.

---

## Bridge error → campo + i18n

### Orquestación

| Option | Description | Selected |
|--------|-------------|----------|
| En el store | `useFormObject(schema, action, initial)` | |
| En el componente | `<Form store action onSuccess onError>` | ✓ |
| Hook separado | `useFormSubmit(form, action)` | |

**User's choice:** En el componente.

### Error shape del control

| Option | Description | Selected |
|--------|-------------|----------|
| `{ key, params }` distilado | Distiller ZodIssue→{key,params}; interpola | ✓ |
| String de clave | Solo primer mensaje | |
| ZodIssue crudo | Filtra shape de Zod a la UI | |

**User's choice:** `{ key, params }` distilado.

### Render del error

| Option | Description | Selected |
|--------|-------------|----------|
| Componente `<FieldError name/>` | Dedicado resuelve t(); natives input-only | ✓ |
| La native lo renderiza | Input muestra su error | |
| Solo el hook | Consumidor renderiza | |

**User's choice:** Componente `<FieldError name/>`.

### Form status (isSubmitting + formError)

| Option | Description | Selected |
|--------|-------------|----------|
| Callbacks + useFormStatus() | Hook context, store limpio | |
| Slice en el store | Estado reactivo en el store | ✓ |
| Solo render-prop | children función | |

**User's choice:** Slice en el store + render-prop opcional.
**Notes:** `children` puede ser `ReactNode` o `({isSubmitting, formError}) => ReactNode`. El estado se consume desde el store; `<Form>` lo manipula según la definición del consumidor.

---

## Primitivas + convenciones

### Styling

| Option | Description | Selected |
|--------|-------------|----------|
| Estilar al sistema Phase 6 | color/variant/size + CVA | |
| Headless ahora, estilar después | Funcional sin estilo; estética diferida | ✓ |
| Envolver primitives existentes | Componer sobre Phase 6 | |

**User's choice:** Headless ahora, estilar después.
**Notes:** Implica diferir UI-03/UI-04 a fase posterior (flag de roadmap).

### Compliance

| Option | Description | Selected |
|--------|-------------|----------|
| Compliance total | ref-prop, Prettier, types/, components/, menos any | ✓ |
| Selectivo | Solo lo hard | |
| Solo lo que toco | Mínimo churn | |

**User's choice:** Compliance total.

### Deps

| Option | Description | Selected |
|--------|-------------|----------|
| Instalar imask + inline debounce | imask dep; useDebounce inline | ✓ |
| Drop masking + inline debounce | Sin imask | |
| Instalar ambos paquetes | imask + @wolfden-ui/system | |

**User's choice:** Instalar imask + inline debounce.

---

## FormArray

| Option | Description | Selected |
|--------|-------------|----------|
| Refinar completo | Paridad total: zod array + errores por índice | ✓ |
| Diferir a fase posterior | Solo control+object en v1 | |
| Remover de v1 | Sacar FormArray | |

**User's choice:** Refinar completo.

---

## Toast para formError

| Option | Description | Selected |
|--------|-------------|----------|
| Agnóstico (consumidor decide) | forms no importa toast; onError | ✓ |
| Opt-in via prop | `<Form toastOnError>` | |
| Auto siempre | Todo formError → toast | |

**User's choice:** Agnóstico.

---

## Contrato useAsyncFieldValidation

| Option | Description | Selected |
|--------|-------------|----------|
| Issue + AbortController | `(value, signal) → {key,params}|null`, abort in-flight, last-wins | ✓ |
| Boolean + last-wins | boolean, sin abort | |
| Vos proponelo | Claude decide | |

**User's choice:** Issue + AbortController.

---

## Payload al action

| Option | Description | Selected |
|--------|-------------|----------|
| Objeto plano siempre | body objeto; File dentro | |
| Objeto default, FormData opt-in | Flag para multipart | ✓ |
| FormData siempre | Rompe convención | |

**User's choice:** Objeto default, FormData opt-in.

---

## Lifecycle post-submit

| Option | Description | Selected |
|--------|-------------|----------|
| No reset por default | Consumidor resetea; prop opcional | ✓ |
| Reset automático on success | Reset a initial | |
| Vos proponelo | Claude decide | |

**User's choice:** No reset por default.

---

## Sección Forms en AGENTS.md

| Option | Description | Selected |
|--------|-------------|----------|
| Sí, sección completa | API + patrones + anti-patterns + D-refs | ✓ |
| Sí, mínima ahora | Resumen + link | |
| No por ahora | Diferir doc | |

**User's choice:** Sí, sección Forms completa.

---

## Superficie del barrel

| Option | Description | Selected |
|--------|-------------|----------|
| Subset ergonómico | Hooks + componentes + tipos + helpers | ✓ |
| Exponer todo | Incl. bajo nivel | |
| Vos decidís el corte | Claude decide | |

**User's choice:** Subset ergonómico.

---

## Clasificación eslint

| Option | Description | Selected |
|--------|-------------|----------|
| Infra | Importable por pages + cualquier módulo | ✓ |
| Domain | No importable por otros módulos | |

**User's choice:** Infra.

---

## Auditoría del motor (mandato del dueño)

**Instrucción libre del dueño:** "Además de estos cambios, necesito que observes bien su funcionamiento. Fueron muchas luchas para llegar a ese resultado. En lo posible tratá de buscar bugs, fallos de seguridad o problemas de rendimiento… le dediqué demasiado tiempo a esta librería y creo que por fin puede quedar tan fina como esperaba. Hoy te estoy dando el poder a vos para mejorarla."

Se convirtió en deliverable de primera clase (D-25). Observaciones concretas ya sembradas en CONTEXT `<code_context>` §"Hallazgos de auditoría" (8 hallazgos: submit sin gate, `===` vs deep-equals, races async, async serial + leak de error crudo, mutación de store compartido, `equals` con File, submit con async pendiente, `getControlByPath` en deep paths).

---

## Claude's Discretion

- Ubicación exacta de sub-carpetas nuevas (`schemas/`, distiller).
- Firma fina de `useAsyncFieldValidation` y `fileSchema` más allá del contrato.
- Combinación de `status` zod-sync + async.
- Naming interno de props nuevas de `<Form>`.

## Deferred Ideas

- Estética/styling de field primitives al sistema Phase 6 (UI-03/UI-04) → fase UI-de-forms posterior + ajuste de ROADMAP.
- Nuevos tipos de field (date-picker, combobox, file-dropzone) → fases futuras.
- Multi-step / wizard forms → su propia fase.
