# Phase 7: Forms + Form Fields - Mapa de Patrones

**Mapeado:** 2026-07-09
**Archivos analizados:** 27 (módulo `src/modules/forms/` completo) + 8 archivos nuevos + 2 renames de carpeta
**Analogs encontrados:** 25 / 27 (los archivos existentes son su propio analog — el patrón a replicar es "cumplir AGENTS.md", no una fuente externa). Los archivos NUEVOS mapean a analogs reales de otros módulos infra.

## Nota de contexto: esta fase es un REFINAMIENTO, no una creación

A diferencia de fases previas, la mayoría de "archivos a tocar" ya existen y su "analog" más cercano es **la convención del template que hoy violan** (ver AGENTS.md raíz + `src/modules/AGENTS.md`), no otro archivo del repo. Por eso esta tabla marca `Match Quality: self (refactor)` para esos casos — el planner debe leer el archivo real (rutas dadas) y aplicarle el fix puntual, no reescribirlo desde cero.

Los archivos genuinamente NUEVOS (distiller, `useAsyncFieldValidation`, `useDebounce`, `fileSchema`, `<FieldError>`) SÍ tienen analogs reales en otros módulos infra (`toast/`, `session/`, `intl/`) y son el foco principal de este documento.

## File Classification

| Archivo (nuevo/modificado) | Rol | Data Flow | Analog más cercano | Match Quality |
|---|---|---|---|---|
| `src/modules/forms/types/` (rename de `interfaces/`) | types | transform | `src/modules/session/types/`, `src/modules/intl/types/` (naming de carpeta) | role-match |
| `src/modules/forms/components/` (rename de `natives/`) | component | request-response (form UI) | `src/modules/intl/components/`, `src/modules/toast/components/` (naming de carpeta) | role-match |
| `src/modules/forms/functions/control.ts` | utility (motor reactivo) | event-driven | el archivo mismo — self (audit fixes, sin analog externo) | self (refactor) |
| `src/modules/forms/functions/object.ts` | utility (motor reactivo) | event-driven | el archivo mismo — self (fix Finding 5 + Finding 9) | self (refactor) |
| `src/modules/forms/functions/equals.ts` | utility | transform | el archivo mismo — self (fix Finding 6, File/Set/Map) | self (refactor) |
| `src/modules/forms/functions/validators.ts` | utility | — | **SE ELIMINA** (D-05) | n/a |
| `src/modules/forms/functions/parsers.ts` | utility | transform | el archivo mismo — self (fix import `@wolfden-ui/system`) | self (refactor) |
| `src/modules/forms/functions/form-data.ts` | utility | transform | el archivo mismo — ya compliant, sin cambios | self (no-op) |
| `src/modules/forms/functions/zod-adapter.ts` **[NUEVO]** | utility (adapter) | transform | `src/services/validate.ts` (patrón `safeParseAsync` + distribución de issues) | exact (patrón de validación Zod) |
| `src/modules/forms/functions/distill-issue.ts` **[NUEVO]** | utility (transform) | transform | `src/services/validate.ts:20-31` (loop de `issue.path`/`issue.message` → `fields`) | exact |
| `src/modules/forms/functions/file-schema.ts` **[NUEVO]** | utility (schema factory) | transform | `src/modules/session/server/validator.ts` (convención Zod: schema builder + mensajes = claves i18n) | role-match |
| `src/modules/forms/contexts/control.ts` | provider (Zustand vanilla) | event-driven | `src/modules/toast/store/toast.ts` (Context + factory function) | role-match |
| `src/modules/forms/contexts/object.ts` | provider (Zustand vanilla) | event-driven | el archivo mismo — self (fix Finding 5 aliasing + Finding 9 `markAllAsUntouched` bug, línea 161) | self (refactor) |
| `src/modules/forms/contexts/array.ts` | provider (Zustand vanilla) | event-driven | el archivo mismo — self (paridad D-21, ya con `markAllAsTouched` correcto) | self (refactor) |
| `src/modules/forms/hooks/use-form-control.ts` | hook | event-driven | `src/modules/toast/components/toast-provider.tsx` (patrón lazy-init `useState`, no `useRef`) | role-match (fix Finding 10) |
| `src/modules/forms/hooks/use-form-object.ts` | hook | event-driven | ídem — `useState(() => createX(...))` | role-match (fix Finding 10) |
| `src/modules/forms/hooks/use-form-array.ts` | hook | event-driven | ídem | role-match (fix Finding 10) |
| `src/modules/forms/hooks/use-control-context.ts` | hook | event-driven | el archivo mismo — self (fix Finding 11, `useMemo` deps) | self (refactor) |
| `src/modules/forms/hooks/use-async-field-validation.ts` **[NUEVO]** | hook | event-driven / request-response | `src/modules/toast/hooks/use-toast.ts` (hook client que consume Context + expone API tipada); patrón de cancelación inspirado en `AbortSignal` ya usado en research | exact (estructura de hook infra) |
| `src/modules/forms/hooks/use-debounce.ts` **[NUEVO]** | hook (utility) | event-driven | ningún analog directo en el repo (es un hook genérico nuevo) — implementación ya provista completa en RESEARCH.md §Code Examples | no-analog (ver sección dedicada abajo) |
| `src/modules/forms/components/form.tsx` | component (client, orquestador) | request-response | `src/modules/session/server/actions.ts` (tupla `[error, data]` de `safe()`) + el archivo mismo para el resto | role-match (bridge nuevo, D-13) |
| `src/modules/forms/components/input.tsx` | component (client, input) | event-driven | el archivo mismo — self (fix `forwardRef`→ref-as-prop, ver `AGENTS.md §UI Primitives` D-20) | self (refactor) |
| `src/modules/forms/components/textarea.tsx` | component | event-driven | ídem | self (refactor) |
| `src/modules/forms/components/select.tsx` | component | event-driven | ídem | self (refactor) |
| `src/modules/forms/components/checkbox.tsx` | component | event-driven | ídem | self (refactor) |
| `src/modules/forms/components/radio.tsx` | component | event-driven | ídem | self (refactor) |
| `src/modules/forms/components/field-error.tsx` **[NUEVO]** | component (client, presentacional) | request-response | `src/modules/toast/hooks/use-toast.ts` (uso de `next-intl`) + `src/modules/intl/components/locale-switcher.tsx` (client component que consume `useTranslations`) | role-match |
| `src/modules/forms/index.ts` | config (barrel) | — | `src/modules/toast/index.ts`, `src/modules/theme/index.ts` (barrel infra, exports nombrados) | exact |
| `eslint.config.mjs` (modificado) | config | — | el bloque `boundaries/elements` ya existente (líneas 16-35) | exact — agregar una línea |
| `AGENTS.md` (modificado, sección "Forms") | config/docs | — | secciones existentes "Theming"/"UI Primitives"/"Adapters" (mismo formato: patrones + anti-patterns + D-refs) | exact |

## Pattern Assignments

### `src/modules/forms/functions/zod-adapter.ts` (utility, transform) — NUEVO

**Analog:** `src/services/validate.ts`

**Patrón a replicar — `safeParse` + distribución de issues (líneas 14-38 de `validate.ts`):**
```typescript
export async function validate<T extends z.ZodTypeAny, B = unknown>(schema: T, data: B): Promise<[Exception | null, z.infer<T>]> {
	try {
		const validated = await schema.safeParseAsync(data);
		if (validated.error) {
			// First-wins (CONTEXT D-46): zod emite issues en schema order.
			const fields: Record<string, string> = {};
			for (const issue of validated.error.issues) {
				const key = issue.path.map(String).join(".");
				if (!(key in fields)) fields[key] = issue.message;
			}
			const error = new Exception("INVALID_REQUEST_BODY", 400, { fields });
			return [error, null as unknown as z.infer<T>];
		}
		return [null, validated.data];
	} catch (error) {
		const exception = new Exception("INVALID_REQUEST_BODY", 400, { error: String(error) });
		return [exception, null as unknown as z.infer<T>];
	}
}
```
**Qué copiar:** el criterio **first-issue-wins** (mismo criterio ya usado server-side — coherencia total cliente/servidor) y el uso de `schema.safeParse`/`safeParseAsync` como fuente única de verdad. El adapter de forms envuelve esto como `ValidatorFn` (tipo existente en `src/modules/forms/interfaces/common.ts:40`) en vez de producir la tupla `[Exception, data]` — el shape de retorno cambia (`ValidatorError | null`, no `Exception`), pero el mecanismo interno (`safeParse` → loop de `issues` → tomar el primero por path) es exactamente el mismo.

**Firma objetivo (contrato D-05/D-08, ya esbozada en RESEARCH.md §Pattern 1):**
```typescript
import type { ZodType } from "zod";
import type { ValidatorFn } from "../types/common";
import { distillIssue } from "./distill-issue";

export function zodSyncValidator<T>(schema: ZodType<T>): ValidatorFn<T> {
	return function zodSyncValidatorFn(value) {
		const result = schema.safeParse(value);
		if (result.success) return null;
		return distillIssue(result.error.issues[0]!);
	};
}
```

---

### `src/modules/forms/functions/distill-issue.ts` (utility, transform) — NUEVO

**Analog:** `src/services/validate.ts:20-31` (el mismo archivo que consume `issue.path`/`issue.message`)

**Patrón a replicar:** el `.message` de cada `ZodIssue` YA es la clave i18n (confirmado en `src/modules/session/server/validator.ts:12,18,23,26,35,36`: `z.string("auth.email.required")`, `z.string().min(1, "auth.password.required")`). El distiller solo necesita mapear `issue.code` a `params` tipados:
```typescript
import type { ZodIssue } from "zod";

export type DistilledError = { key: string; params?: Record<string, unknown> };

export function distillIssue(issue: ZodIssue): DistilledError {
	const key = issue.message; // ya es la clave i18n por convención del schema (ver session/server/validator.ts)
	switch (issue.code) {
		case "too_small": return { key, params: { min: issue.minimum } };
		case "too_big": return { key, params: { max: issue.maximum } };
		case "invalid_type": return { key, params: { expected: issue.expected } };
		default: return { key };
	}
}
```
**Regla de seguridad (Audit Finding 4 / Pitfall 2 de RESEARCH.md):** el `default` NUNCA debe filtrar el `issue` crudo — solo `{ key }` sin params. Mismo principio que `Exception` nunca expone stack traces al cliente (`src/services/exception.ts` no serializa `.stack` en `toJSON()`).

---

### `src/modules/forms/functions/file-schema.ts` (utility, schema factory) — NUEVO

**Analog:** `src/modules/session/server/validator.ts` (convención de schema Zod con mensajes = claves i18n)

**Patrón a replicar — mensajes i18n en cada validador Zod (líneas 11-14 de `session/server/validator.ts`):**
```typescript
const emailField = z
	.string("auth.email.required")
	.transform((s) => s.toLowerCase().trim())
	.pipe(z.email("auth.email.required"));
```
**Aplicado a `fileSchema` (D-11), usando `z.file()` nativo de Zod 4:**
```typescript
import { z } from "zod";

export type FileSchemaOptions = { maxSize?: number; types?: string[]; extensions?: string[] };

export function fileSchema({ maxSize, types, extensions }: FileSchemaOptions = {}) {
	let schema = z.file();
	if (maxSize) schema = schema.max(maxSize, "forms.file.max_size");
	if (types?.length) schema = schema.mime(types as [string, ...string[]], "forms.file.type");
	if (extensions?.length) {
		return schema.refine((file) => extensions.includes(file.name.split(".").pop() ?? ""), "forms.file.extension");
	}
	return schema;
}
```
**Qué copiar:** el nombre del archivo/función usa **naming plano** (`file-schema.ts`, no `fileSchema.schema.ts`), consistente con `src/modules/theme/server/validator.ts` (un archivo, funciones/schemas planas, sin sufijos redundantes). Los strings literales pasados como segundo argumento de cada validador Zod son SIEMPRE claves i18n — nunca texto final (Pitfall 1 de RESEARCH.md).

---

### `src/modules/forms/hooks/use-async-field-validation.ts` (hook) — NUEVO

**Analog:** `src/modules/toast/hooks/use-toast.ts` (hook client de un módulo infra que consume Context + expone API tipada)

**Patrón a replicar — hook `"use client"` que valida contexto y expone funciones tipadas (líneas 1-26 de `use-toast.ts`):**
```typescript
"use client";
import { use } from "react";
import { ToastManagerContext } from "../store/toast";

export function useToast() {
	const maybeManager = use(ToastManagerContext);
	if (!maybeManager) throw new Error("useToast must be used within a ToastProvider");
	const manager = maybeManager;
	// ...funciones tipadas que envuelven manager.add/close/promise
}
```
**Qué copiar de este analog:** el patrón "hook infra valida su precondición y lanza error claro" — aplicado a `useAsyncFieldValidation`, la precondición es `useControlContext(name)` devolviendo un control no-null (ya resuelto por `use-control-context.ts` existente, que devuelve `null` si no hay contexto — el hook nuevo debe manejar ese `null` explícitamente, no asumir).

**Contrato funcional (D-09, ya diseñado en RESEARCH.md §Pattern 3 — usar tal cual, es la firma acordada):**
```typescript
"use client";
import { useEffect, useRef } from "react";
import { useStore } from "zustand";
import { useControlContext } from "./use-control-context";
import type { ControlStore } from "../types/control";
import type { DistilledError } from "../functions/distill-issue";

export type AsyncFieldValidatorFn<T> = (value: T, signal: AbortSignal) => Promise<DistilledError | null>;

export function useAsyncFieldValidation<T = unknown>(name: string, fn: AsyncFieldValidatorFn<T>, opt: { debounce?: number } = {}) {
	const control = useControlContext<ControlStore<T>>(name);
	const value = useStore(control!, (s) => s?.value as T);
	const isShapeValid = useStore(control!, (s) => s?.status !== "invalid");
	const generation = useRef(0);

	useEffect(() => {
		if (!control || !isShapeValid) return; // D-09: async solo si el shape-sync pasó
		const gen = ++generation.current;
		const controller = new AbortController();
		control.setState({ status: "validating" });

		const timer = setTimeout(() => {
			fn(value, controller.signal)
				.then((result) => {
					if (gen !== generation.current || controller.signal.aborted) return; // last-wins
					control.getState().setError(result);
				})
				.catch(() => {
					// Audit Finding 4: NUNCA propagar el error crudo al control — solo loguear vía Logger.
				});
		}, opt.debounce ?? 0);

		return () => { clearTimeout(timer); controller.abort(); };
	}, [control, value, isShapeValid, fn, opt.debounce]);
}
```
**Seguridad (V7 / Audit Finding 4):** el `.catch()` jamás debe hacer `control.setError({ data: error })` — usar `new Logger("forms/use-async-field-validation")` (convención `new Logger("modulo/archivo")`, ver `src/modules/session/server/actions.ts:12`) y dejar el status en su último valor válido.

---

### `src/modules/forms/hooks/use-debounce.ts` (hook, utility) — NUEVO

**No hay analog directo en el repo** — es un hook genérico que reemplaza el import roto de `@wolfden-ui/system` (D-20). El "patrón a replicar" es la convención de comentarios del propio template sobre el anti-patrón `useCallback`/`useMemo` manual bajo React Compiler:

**Regla del template a citar inline (AGENTS.md §UI Primitives, ya usada como comentario en RESEARCH.md §Code Examples):**
> "NO agregar `useMemo`/`useCallback` manualmente en primitives — el React Compiler lo hace."

Implementación ya resuelta en RESEARCH.md §Code Examples (`useDebounce`/`useDebounceMap`, ~30 líneas) — el planner debe usarla tal cual, solo ajustando el import path relativo (`../types/common` en vez de `../interfaces/common` tras el rename D-19).

---

### `src/modules/forms/components/field-error.tsx` (component, presentacional) — NUEVO

**Analog:** `src/modules/intl/components/locale-switcher.tsx` (client component que consume `useTranslations`) + `src/modules/toast/hooks/use-toast.ts` (uso de next-intl-adjacent i18n)

**Patrón a replicar — client component mínimo consumiendo contexto + next-intl:**
```tsx
"use client";
import { useTranslations } from "next-intl";
import { useStore } from "zustand";
import { useControlContext } from "../hooks/use-control-context";
import type { ControlStore } from "../types/control";

export function FieldError({ name }: { name: string }) {
	const control = useControlContext<ControlStore>(name);
	const error = useStore(control!, (s) => s?.error);
	const isTouched = useStore(control!, (s) => s?.isTouched);
	const t = useTranslations();

	if (!error || !isTouched) return null;
	return <span role="alert">{t(error.key, error.params)}</span>;
}
```
**Regla de seguridad (V7 / XSS, Security Domain de RESEARCH.md):** nunca `dangerouslySetInnerHTML`; `next-intl` ya escapa HTML por default en `useTranslations()`. Los `params` interpolados deben ser primitivos (`min`/`max`), nunca el `value` crudo del campo.

---

### `src/modules/forms/components/form.tsx` (component, orquestador) — bridge D-13 (NUEVO submit handler sobre archivo existente)

**Analog:** `src/services/safe.ts` (tupla `[error, data]`) + `src/services/validate.ts` (shape `details.fields`)

**Patrón de consumo de la tupla `safe()` a replicar (convención ya usada en cada `store/*.ts` del template, ver `src/modules/AGENTS.md:148-156`):**
```typescript
// acciones que invocan server actions y actualizan el estado:
const [error, data] = await serverAction(body);
if (error) throw error;
set({ ... });
```
**Aplicado al submit handler de `<Form>` (D-07/D-13/D-16, diseño completo ya en RESEARCH.md §Pattern 4):** correr `zodSchema.safeParseAsync` client-side primero (gate real que cierra Audit Finding 1), y solo si pasa, invocar `action(state.value)` y distribuir la tupla resultante:
```typescript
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
```
**Qué NO copiar:** `<Form>` nunca importa `useToast()` (D-17) — el bridge entrega `formError`/`onError`, el consumidor decide.

---

### Fix in-place: `src/modules/forms/contexts/object.ts` — Audit Finding 9 (bug crítico)

**No es un analog externo — es un fix puntual documentado.** Línea 161 actual:
```typescript
markAllAsTouched: () => {
	for (const path in controls) {
		const state = controls[path].getState()
		if ("markAsTouched" in state) state.markAsTouched()
		else state.markAllAsUntouched()   // BUG: debería ser markAllAsTouched()
	}
}
```
**Analog correcto en el mismo módulo:** `src/modules/forms/contexts/array.ts` (~líneas 209-216, según RESEARCH.md) implementa el caso análogo correctamente (`state.markAllAsTouched()`). Usar esa rama de `array.ts` como referencia exacta del fix a aplicar en `object.ts`.

---

### Fix in-place: `src/modules/forms/hooks/use-form-control.ts` / `use-form-object.ts` / `use-form-array.ts` — Audit Finding 10 (`useRef` en render)

**Analog:** `src/modules/toast/components/toast-provider.tsx:39-48` — comentario inline explícito sobre esta exacta migración:
```tsx
// Lazy init con `useState`: el manager se crea UNA sola vez por provider, sin
// leer `.current` durante render (regla `react-hooks/refs`).
const [manager] = useState(() => createToastManager());
```
Y `src/modules/AGENTS.md:169-183` (sección `components/` — Provider):
```tsx
export const TasksProvider = ({ children, ...initial }: Props) => {
	const [tasks] = useState(() => createTasksStore(initial));
	return <TasksStoreContext.Provider value={tasks}>{children}</TasksStoreContext.Provider>;
};
```
> **Por qué `useState` y no `useRef`:** React 19 + React Compiler marcan como error (`react-hooks/refs`) cualquier acceso a `ref.current` durante render.

**Matiz para `useFormControl` (a diferencia de los providers, que SIEMPRE crean):** el hook tiene 3 fuentes posibles de controller (`opt.control` externo, `contextControl`, o creación nueva) evaluadas condicionalmente. El fix debe aplicar `useState(() => createControl(...))` SOLO en la rama de creación — `opt.control`/`contextControl` son referencias externas estables que no requieren `ref`/`state` propio (ver RESEARCH.md Audit Finding 10 para el detalle completo del diseño). `useFormObject`/`useFormArray` son el caso simple (siempre crean): `const [store] = useState(() => createObject(schema, {...}))`.

## Shared Patterns

### Convención Zod — schema y tipo comparten nombre, mensajes = claves i18n
**Fuente:** `src/modules/session/server/validator.ts`, `src/modules/theme/server/validator.ts`
**Aplica a:** `zod-adapter.ts`, `file-schema.ts`, y cualquier schema Zod que consuma `useFormObject`/`useFormControl` en los módulos que usen `forms/` (auth Phase 8, settings Phase 9).
```typescript
export const SignInBody = z.object({ email: emailField, password: z.string().min(1, "auth.password.required") });
export type SignInBody = z.input<typeof SignInBody>;
```

### `details.fields: Record<dotpath, i18nKey>` — contrato ya estable del server
**Fuente:** `src/services/validate.ts:20-31`
**Aplica a:** el bridge en `components/form.tsx` (D-13) — consumir tal cual, sin transformación adicional del lado servidor.
```typescript
const fields: Record<string, string> = {};
for (const issue of validated.error.issues) {
	const key = issue.path.map(String).join(".");
	if (!(key in fields)) fields[key] = issue.message; // first-wins
}
const error = new Exception("INVALID_REQUEST_BODY", 400, { fields });
```

### `useState(() => createX(...))` — lazy init sin `useRef` (React 19 + Compiler)
**Fuente:** `src/modules/toast/components/toast-provider.tsx:48`, `src/modules/AGENTS.md:177`
**Aplica a:** `use-form-control.ts`, `use-form-object.ts`, `use-form-array.ts` (Audit Finding 10 — obligatorio, no opcional, es un error de lint bajo React Compiler).

### `new Logger("modulo/archivo")` — un logger por archivo, nunca `console.*` en código de módulo
**Fuente:** `src/modules/session/server/actions.ts:12`
**Aplica a:** el `.catch()` de `useAsyncFieldValidation` (Audit Finding 4 — reemplazar `console.error` crudo hoy presente en `functions/control.ts:57`) y cualquier catch nuevo del motor. Excepción documentada en AGENTS.md §Observability: dentro de handlers de `Logger.onLog`/`Exception.onReport` sí se usa `console.warn` raw para evitar reentrancia — no aplica a este caso.

### `ref` como prop, no `forwardRef` (React 19, D-20 de AGENTS.md §UI Primitives)
**Fuente:** `AGENTS.md` raíz, sección "UI Primitives" — contrato D-20
**Aplica a:** las 5 field primitives (`components/input.tsx` hoy usa `forwardRef` + `useImperativeHandle` en `natives/input.tsx:71-121` — debe migrar a `ref` como prop directa, conservando `useImperativeHandle` si necesita exponer `controller` junto al elemento DOM).

### Barrel `index.ts` de módulo infra — exports nombrados, sin default
**Fuente:** `src/modules/toast/index.ts`, `src/modules/theme/index.ts`
**Aplica a:** `src/modules/forms/index.ts` — D-03 acota el subset ergonómico expuesto (hooks/componentes/tipos/helpers `fileSchema`/`Parsers`), sin promover la API imperativa de bajo nivel como superficie primaria.

### `eslint.config.mjs` — registrar módulo infra ANTES del catch-all domain
**Fuente:** `eslint.config.mjs:16-35` (bloque `settings."boundaries/elements"`)
**Aplica a:** agregar `{ type: "infra", pattern: "src/modules/forms/**" }` en la lista de infra (junto a `toast`, `theme`, `intl`), ANTES de `{ type: "domain", pattern: "src/modules/*/**" }` (first-match-wins, D-04).

## No Analog Found

| Archivo | Rol | Data Flow | Razón |
|---|---|---|---|
| `src/modules/forms/hooks/use-debounce.ts` | hook (utility) | event-driven | Hook de debounce genérico sin precedente en el repo — no hay otro módulo con necesidad de debounce hoy. La implementación de referencia ya está resuelta completa en `07-RESEARCH.md` §Code Examples (no requiere diseño adicional del planner). |
| `src/modules/forms/components/form.tsx` submit-gate rediseño completo (D-07/D-13/D-16) | component | request-response | No existe otro `<Form>`-like orquestador en el repo (session/theme/toast no tienen un componente de formulario genérico) — el diseño es nuevo, aunque cada pieza (tupla `safe()`, `details.fields`, i18n client-side) sí tiene analog puntual (documentado arriba). |

## Metadata

**Alcance de búsqueda de analogs:** `src/modules/forms/**` (código fuente completo, 27 archivos), `src/modules/{toast,theme,intl,session}/**` (infra modules de referencia), `src/services/{validate,exception,safe}.ts`, `src/modules/AGENTS.md`, `AGENTS.md` raíz, `eslint.config.mjs`.
**Archivos escaneados:** 27 (forms) + ~25 (infra modules de referencia) + 4 (services) + 2 (docs de convención).
**Fecha de extracción de patrones:** 2026-07-09
