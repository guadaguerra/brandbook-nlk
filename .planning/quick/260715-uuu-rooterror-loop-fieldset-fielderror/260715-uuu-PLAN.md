---
quick_id: 260715-uuu
slug: rooterror-loop-fieldset-fielderror
date: 2026-07-15
files_modified:
  - src/modules/forms/functions/zod-adapter.ts
  - src/modules/forms/functions/root-error.ts
  - src/components/forms/types.ts
  - src/components/forms/fieldset.tsx
  - src/components/forms/index.ts
  - src/app/(dev)/showcase/form/components/fieldset-section.tsx
autonomous: true
---

# Quick Task: Fix loop infinito de `getRootError` + Fieldset consume `FieldError` + showcase label-inside

## Objetivo

Tres cambios independientes, en tres tareas atómicas:

**(A) Bug pre-existente (introducido en Phase 07.2, commit `f537833`, confirmado byte-idéntico contra un worktree baseline — NO relacionado con las pasadas de Fieldset 260715-09t/260715-3ed):** `getRootError` (`src/modules/forms/functions/root-error.ts`) envuelve `rootSchema.safeParse(value)` en un `try/catch` que asume que puede "tragarse" un schema async de forma segura. Es falso: Zod **invoca el cuerpo del refine async ANTES de tirar `$ZodAsyncError`** (mismo hazard ya documentado en `zod-adapter.ts` para `zodSyncValidator`/`probeIsAsync`, D-28/D-29 — ver AGENTS.md § Forms). `getObjectState`/`getArrayState` llaman `getRootError` en CADA agregación de estado (cada vez que cualquier control hijo cambia), así que el side-effect (un server action real, `checkEmailAvailable` en el demo) se dispara en loop infinito, con el consecuente warning de React "Cannot update a component while rendering a different component" (la creación del store, que corre `getObjectState` una vez en su inicializador, ocurre durante el render).

**(B) `Fieldset` (`src/components/forms/fieldset.tsx`) rediseñado para consumir `<FieldError>` (`src/modules/forms/components/field-error.tsx`)** en vez de renderizar el error a mano (lo cual hoy muestra la CLAVE i18n cruda, ej. `⚠ forms.min_length`, en vez de traducirla — bug implícito que el dueño corrige al mandar consumir `FieldError`). `errorTip` pasa a ser una extensión/override manual. `Fieldset` extiende `mode` (mismo union que `FieldError`) para gatear la visibilidad del error (y de `errorTip`). `infoTip` se mueve AFUERA del box (como ya está `errorTip`). Error e info quedan mutuamente excluyentes. `color` default sigue siendo `"neutral"` (ya lo era, no cambia).

**(C) Showcase (`fieldset-section.tsx`)** gana filas `labelPosition="inside"` espejo bajo los grupos Variant y Size, y el ejemplo de error del grupo Tips deja de usar un `errorTip` que imprime la clave cruda — ahora muestra el `<FieldError>` traducido por defecto.

## Parte A — Diagnóstico confirmado + prueba de regresión

**Prueba empírica ya corrida** (script descartable, fuera del repo) contra el `zod` real del proyecto (`4.4.3`), importando el `getRootError` REAL de `src/modules/forms/functions/root-error.ts` por path absoluto:

```
invocations (current/pre-fix code): 5
```

(5 llamadas a `getRootError` sobre un schema con un leaf async marcado -> el refine async se invocó 5 veces — el bug, reproducido con el código actual, sin tocar nada).

**Mecanismo del fix:** el módulo YA tiene la primitiva correcta — `isAsyncLeaf(leaf)` en `zod-adapter.ts`, documentada como *"clasificación side-effect-free (sólo lee meta, nunca ejecuta)"*. Se agrega una función nueva `schemaHasAsyncLeaf(schema)` que camina el árbol del schema (objeto -> shape, array -> element, escalar/intersección -> `flattenIntersection` + `isAsyncLeaf`, recursivo a cualquier profundidad D-36, reusando exactamente `getSchemaKind`/`getObjectShape`/`getArrayElement`/`unwrapToCore` ya exportados) buscando CUALQUIER leaf marcado `.meta({ async: true })`, **sin invocar `safeParse` en ningún punto**. `getRootError` llama a `schemaHasAsyncLeaf(rootSchema)` ANTES de su `safeParse`; si hay algún leaf async en el árbol, devuelve `null` de inmediato — cero invocación del refine, cero side-effect.

**Decisiones (según lo pedido en el brief):**

1. **¿El walk necesita recursar en objetos/arrays anidados?** Sí. Razonamiento: el `rootSchema` que le llega a `getRootError` (vía `getObjectState(controls, zodSchema)`/`getArrayState`) es el `ZodObject`/`ZodArray` COMPLETO de ESE nivel (ver `contexts/object.ts:71` y `functions/materialize.ts:33` — `zodSchema: schema` es el schema entero, no solo los leaves directos). Un `z.object({ a: z.object({ b: asyncLeaf }) })` en ese nivel: `rootSchema.safeParse(value)` recorrería TODO el árbol, incluido `a.b`, e invocaría igual el refine async anidado si no se detecta. `schemaHasAsyncLeaf` recursa: `object -> shape values -> array -> element -> intersección -> leaves`, cualquier profundidad.
2. **¿Es alcanzable `probeIsAsync` (D-29) desde `getRootError`, y es un costo aceptable?** `schemaHasAsyncLeaf` **NO llama a `probeIsAsync`** — deliberadamente. `probeIsAsync` INVOCA el schema para detectar un async no declarado (ese es su propósito, documentado en su JSDoc), así que usarlo acá reintroduciría EXACTAMENTE el mismo bug (side-effect en cada agregación, no una vez). `schemaHasAsyncLeaf` sólo lee `.meta()` — cero ejecución. **Hueco residual, dicho honestamente:** un `.refine(async ...)` SUELTO sin `.meta({ async: true })` (patrón ya marcado como anti-pattern en AGENTS.md D-28: *"❌ Poner un `.refine(async …)` en la MISMA cadena que las reglas sync sin separarlo via `.and()` + `.meta({ async: true })`"*) NO es detectable por el walk estático sin invocarlo, y SÍ dispararía su side-effect en cada agregación si escapa hasta el `safeParse` del `try/catch` residual. Esto es un caso de violación de convención ya documentada como anti-patrón — no un caso soportado. El `try/catch` se conserva únicamente como red de seguridad para que ese caso no rompa la app (atrapa el `$ZodAsyncError` eventual y devuelve `null`), pero NO evita el side-effect si ocurre. Ningún schema real en el repo (`forms-demo.validator.ts`, único consumidor de root-refine hoy) cae en este hueco — todos sus leaves async están correctamente marcados.
3. **¿Memoizar/short-circuitear `getRootError` cuando `rootSchema` no cambia?** NO se agrega. El walk de `schemaHasAsyncLeaf` es puramente estructural y síncrono (lee `_zod.def`/`.meta()`, sin I/O), del orden de la cantidad de campos del form — trivial comparado con el round-trip de red que evita. Memoizar con un `WeakMap` agregaría invalidación (¿cuándo expira la entrada si el schema es el mismo objeto pero cambia su meta? No cambia en runtime, así que técnicamente sería seguro cachear por referencia — pero es complejidad sin beneficio medible). Se sigue la instrucción explícita de no sobre-construir.

**Verificación de la regresión (parte obligatoria del Task 1, no opcional):** un script descartable en el scratchpad importa el `getRootError` REAL (post-fix) por path absoluto y cuenta invocaciones reales del refine async — ver Task 1 abajo. Un `tsc`/`eslint` en verde NO prueba esto (podría pasar con el bug intacto).

## Parte B — Diseño Fieldset (precedencia error/info)

**Precedencia error:** `errorTip !== undefined` -> se usa la extensión del consumidor (string/node literal, o el resultado de invocar la función con el `ValidatorError` no-nulo). `errorTip === undefined` (caso por defecto, sin prop) -> se renderiza `<FieldError store={resolvedControl} mode={mode} className="block text-label text-danger" />`, que YA trae su propia traducción i18n (`useTranslations`) — corrige el bug de mostrar la clave cruda.

**Gate compartido (`hasVisibleError`):** reemplaza el hardcodeo previo `state.isTouched || state.isDirty` por el mismo ladder de `mode` que usa `FieldError` (`never` -> false, `always` -> true, `on-dirty` -> `isDirty`, `on-touched` -> `isTouched`, `on-any` (default) -> `isDirty || isTouched`), duplicado deliberadamente en `Fieldset` (mismo patrón de duplicación que ya usa el módulo en vez de extraer un helper compartido — no hay ese precedente hoy). Este MISMO booleano gatea: (a) `resolvedColor` (`danger` vs `color`), (b) si se muestra el slot de error (override o `<FieldError>`), (c) si se muestra `infoTip` (sólo cuando NO hay error visible — mutuamente exclusivo, XOR literal).

**`infoTip` se mueve AFUERA del box**, al mismo slot que el error (debajo del `<div className={fieldsetVariants...}>`), reemplazando el `<p>` que hoy vive DENTRO del box.

**`FieldError.store` vs `Fieldset.control`:** ambos resuelven el MISMO `resolvedControl` (calculado una sola vez en `Fieldset` vía `control ?? controlContext ?? emptyControlStore`) y se lo pasan a `<FieldError store={resolvedControl} />` explícitamente — `FieldError` NUNCA re-resuelve por su cuenta (no se le pasa `name`), así que no hay forma de que diverjan. Se documenta en JSDoc que `FieldError` usa `store` y `Fieldset` usa `control` — inconsistencia preexistente ya documentada en 260715-3ed, no se renombra ninguno de los dos (fuera de alcance explícito, constraint del brief).

**`mode` reutiliza el tipo de `FieldError` sin redeclarar el union:** `FieldErrorProps` ya está exportado por el barrel público (`@/modules/forms` -> `./components` -> `field-error.tsx`), así que no hace falta tocar ningún barrel de `modules/forms` (a diferencia de 260715-3ed, que sí tuvo que agregar `useControlContext` al barrel de hooks). Se agrega `export type FieldMode = FieldErrorProps["mode"];` en `src/components/forms/types.ts` — mismo lugar donde ya viven `FieldVariant`/`FieldColor`/`FieldSize`/`FieldLabelPosition` (convención D-16 del módulo: los aliases de ejes viven en `types.ts`, no inline en el `.tsx`).

**`color` default:** ya es `"neutral"` en el código actual (`color = "neutral"` en la desestructuración de props) — se confirma, no se toca.

## Parte C — Showcase

- Grupos "Variant" y "Size": se agrega, debajo de cada uno, una fila espejo con `labelPosition="inside"`, con un sub-heading (`labelPosition="outside"` / `labelPosition="inside"`) para que sean claramente distinguibles a simple vista.
- Grupo "Color": sin cambios (ya restringido a brand+neutral).
- Grupo Tips: se mantienen los 3 ejemplos con controles reales vinculados (`infoTip` estático, `infoTip` función con contador en vivo, control real inválido). El ejemplo "Username" deja de pasar `errorTip` (que hoy imprime `⚠ forms.min_length` crudo) — al no pasar `errorTip`, `Fieldset` renderiza su `<FieldError>` por defecto, que traduce la clave.

## Contexto

@AGENTS.md
@CLAUDE.md
@src/modules/forms/functions/root-error.ts
@src/modules/forms/functions/zod-adapter.ts
@src/modules/forms/functions/object.ts
@src/modules/forms/functions/array.ts
@src/modules/forms/components/field-error.tsx
@src/components/forms/fieldset.tsx
@src/components/forms/types.ts
@src/components/forms/variants.ts
@src/components/forms/index.ts
@src/app/(dev)/showcase/form/components/fieldset-section.tsx
@src/app/(dev)/showcase/form/components/forms-demo.validator.ts
@src/modules/forms/types/control.ts
@src/modules/forms/types/common.ts

### Interfaces reutilizadas (no se tocan)

Desde `src/modules/forms/components/field-error.tsx`:

```typescript
export type FieldErrorProps = React.ComponentProps<"span"> & {
	name?: string;
	store?: ControlStore;
	mode?: "on-touched" | "on-dirty" | "on-any" | "always" | "never";
};
export function FieldError({ name, store, mode = "on-any", ...props }: FieldErrorProps): React.ReactElement | null;
```

Ya exportado por el barrel público `@/modules/forms` (`src/modules/forms/components/index.ts` -> `export { FieldError, type FieldErrorProps } from "./field-error"` -> re-exportado por `src/modules/forms/index.ts` vía `export * from "./components"`). Cero cambio de barrel necesario para esta tarea.

Desde `src/modules/forms/functions/zod-adapter.ts` (ya exportadas, se reusan tal cual en la nueva función):

```typescript
export type SchemaKind = "object" | "array" | "scalar"
export function getSchemaKind(schema: ZodType<any>): SchemaKind
export function getObjectShape(schema: ZodType<any>): Record<string, ZodType<any>>
export function getArrayElement(schema: ZodType<any>): ZodType<any>
export function unwrapToCore(schema: ZodType<any>): ZodType<any>
```

`flattenIntersection` e `isAsyncLeaf` son funciones PRIVADAS (no exportadas) de `zod-adapter.ts` — la nueva función `schemaHasAsyncLeaf` vive en el MISMO archivo para poder usarlas directo, sin exportarlas (mantiene la superficie pública del módulo sin crecer innecesariamente).

## Tareas

<task type="auto">
  <name>Task 1 (Parte A): Fix loop infinito de getRootError — guard estático schemaHasAsyncLeaf</name>
  <files>src/modules/forms/functions/zod-adapter.ts, src/modules/forms/functions/root-error.ts</files>
  <action>
En `src/modules/forms/functions/zod-adapter.ts`, insertar la siguiente función nueva EXPORTADA inmediatamente después del cierre de `isAsyncLeaf` (línea 187, `}`) y su línea en blanco, ANTES del bloque JSDoc de `getFieldConfig`:

```typescript
/**
 * Recorre recursivamente un schema (objeto/array/escalar -- D-36, cualquier profundidad) buscando un
 * leaf marcado async (`.meta({ async: true })`) SIN ejecutar ningún parse -- side-effect-free por
 * construcción: sólo lee `_zod.def` (getSchemaKind/getObjectShape/getArrayElement/flattenIntersection)
 * y `.meta()` (isAsyncLeaf), nunca invoca `safeParse`/`safeParseAsync`.
 *
 * Usado por `getRootError` (`root-error.ts`) como guard ESTÁTICO previo a su `safeParse`: Zod INVOCA
 * el cuerpo de un refine async ANTES de tirar `$ZodAsyncError` (mismo hazard documentado arriba para
 * `zodSyncValidator`, D-28) -- un `try/catch` alrededor de `safeParse` NO evita ese side-effect, sólo lo
 * atrapa DESPUÉS de que ya corrió. Este walk detecta la marca ANTES de parsear, así el caller puede
 * saltarse el `safeParse` por completo.
 *
 * Sólo detecta leaves marcados EXPLÍCITAMENTE. Un `.refine(async)` suelto sin `.meta({ async: true })`
 * (D-29, patrón ya marcado como anti-pattern en AGENTS.md) no es detectable sin invocarlo -- ese caso
 * ya paga un side-effect de una sola vez vía `probeIsAsync` cuando `getFieldConfig` construye el CAMPO
 * individual; repetir esa detección acá (por agregación, no por construcción) reintroduciría el mismo
 * bug que este guard corrige.
 */
export function schemaHasAsyncLeaf(schema: ZodType<any>): boolean {
	const kind = getSchemaKind(schema)
	if (kind === "object") return Object.values(getObjectShape(schema)).some(schemaHasAsyncLeaf)
	if (kind === "array") return schemaHasAsyncLeaf(getArrayElement(schema))
	return flattenIntersection(unwrapToCore(schema)).some(isAsyncLeaf)
}
```

Respetar el estilo del archivo (tabs, sin punto y coma final de statement donde el archivo ya no los usa -- ver que `isAsyncLeaf`/`getSchemaKind` etc. no llevan `;`).

En `src/modules/forms/functions/root-error.ts`, reemplazar el contenido completo del archivo por:

```typescript
import { ZodType } from "zod"
import { ValidatorError } from "../types/common"
import { distillIssue } from "./distill-issue"
import { schemaHasAsyncLeaf } from "./zod-adapter"

/**
 * Valida las constraints de NIVEL RAÍZ de un schema (array `.min/.max/.length/.nonempty/.refine`,
 * object `.refine/.superRefine` cross-field) contra el valor agregado y devuelve el primer issue
 * de path vacío distilado a `ValidatorError`. Aísla la validación raíz de la de los hijos: los
 * issues de elemento/campo llevan índice/clave en `issue.path`, los de raíz llevan `path` vacío.
 *
 * Sync-only: si el schema tiene un leaf async en CUALQUIER PARTE de su árbol (a cualquier profundidad,
 * D-36), la pasada se OMITE -- el caso async completo lo cubre el submit gate de `<Form>`
 * (`safeParseAsync`, D-07/D-32). La detección es un guard ESTÁTICO (`schemaHasAsyncLeaf`, corre ANTES
 * de `safeParse` y nunca invoca nada -- ver su JSDoc en `zod-adapter.ts`): `safeParse` de Zod INVOCA el
 * cuerpo de un refine async (side-effect, ej. un server action) ANTES de tirar `$ZodAsyncError`, así que
 * un `try/catch` alrededor de `safeParse` NO evita ese side-effect, sólo lo atrapaba DESPUÉS de que ya
 * corrió -- ese era el bug: `getObjectState`/`getArrayState` llaman a esta función en CADA agregación de
 * estado, así que el side-effect se repetía en loop cada vez que cualquier control hijo cambiaba,
 * disparando el async refine (ej. `checkEmailAvailable`) sin fin.
 *
 * El `try/catch` se conserva como red de seguridad residual para un `.refine(async)` suelto sin
 * `.meta({ async: true })` (D-29, anti-pattern documentado, no detectable sin invocarlo) -- si ese caso
 * escapa hasta acá paga el side-effect una vez y la pasada raíz se omite igual, sin romper el estado.
 */
export function getRootError(rootSchema: ZodType<any> | undefined, value: unknown): ValidatorError {
	if (!rootSchema) return null
	if (schemaHasAsyncLeaf(rootSchema)) return null
	try {
		const result = rootSchema.safeParse(value)
		if (result.success) return null
		const rootIssue = result.error.issues.find((issue) => issue.path.length === 0)
		return rootIssue ? distillIssue(rootIssue) : null
	} catch {
		// Schema con leaf async NO declarado (D-29) -> $ZodAsyncError. Red de seguridad residual: el
		// guard estático de arriba sólo detecta leaves marcados; esto atrapa el caso no-detectable.
		return null
	}
}
```
  </action>
  <verify>
    <automated>bunx tsc --noEmit</automated>
    <automated>bunx eslint src/modules/forms/functions/zod-adapter.ts src/modules/forms/functions/root-error.ts</automated>
    <automated>
Crear (fuera del repo) el script de regresión y ejecutarlo -- DEBE imprimir "PASS" y salir con código 0; si imprime "REGRESSION" y sale con código 1, el fix no funcionó:

cat > /private/tmp/claude-501/-Users-nazareno-ciancaglinigmail-com-Desktop-Proyectos-template-next-wolfden/50c9da56-38ee-4094-bc12-204c7270ec20/scratchpad/verify-root-error-fix.ts << 'SCRIPT'
import { z } from "zod";
import { getRootError } from "/Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/forms/functions/root-error";

let calls = 0;
// Replica exacta del shape del campo email de forms-demo.validator.ts: sync .email() intersectado
// con un refine async marcado .meta({ async: true }).
const Schema = z.object({
	name: z.string().min(1, "x").default(""),
	email: z
		.email("x")
		.and(
			z
				.string()
				.refine(async () => {
					calls++;
					return true;
				}, "x")
				.meta({ async: true, debounce: 400 }),
		)
		.default(""),
});

// Simula 5 re-agregaciones de estado (getObjectState llamando getRootError en cada cambio de hijo).
for (let i = 0; i < 5; i++) getRootError(Schema, { name: "", email: "" });

console.log("invocations:", calls);
if (calls !== 0) {
	console.error(`REGRESSION: el refine async fue invocado ${calls} veces por getRootError (esperado: 0)`);
	process.exit(1);
}

// Sanity: un schema SIN leaves async sigue corriendo la pasada raíz normalmente (comportamiento
// preexistente intacto) -- un refine cross-field roto debe seguir siendo detectado.
const SyncSchema = z
	.object({ password: z.string().min(1, "x"), confirm: z.string().min(1, "x") })
	.refine((v) => v.password === v.confirm, { message: "forms.password_mismatch" });
const rootError = getRootError(SyncSchema, { password: "a", confirm: "b" });
if (!rootError || rootError.key !== "forms.password_mismatch") {
	console.error("REGRESSION: getRootError dejó de detectar un refine cross-field sync (comportamiento preexistente roto)", rootError);
	process.exit(1);
}

console.log("PASS: getRootError nunca invocó el refine async, y el root-refine sync sigue funcionando");
SCRIPT
bun run /private/tmp/claude-501/-Users-nazareno-ciancaglinigmail-com-Desktop-Proyectos-template-next-wolfden/50c9da56-38ee-4094-bc12-204c7270ec20/scratchpad/verify-root-error-fix.ts
    </automated>
  </verify>
  <done>`bunx tsc --noEmit` sin errores nuevos; `bunx eslint` sin errores nuevos en los dos archivos tocados; el script de regresión imprime `PASS` y sale con código 0 (0 invocaciones del refine async en 5 agregaciones, vs. las 5 invocaciones confirmadas con el código pre-fix); el root-refine sync (cross-field, ej. password/confirm) sigue detectándose sin cambios. El script NO se commitea (vive fuera del repo, en el scratchpad).</done>
</task>

<task type="auto">
  <name>Task 2 (Parte B): Fieldset consume FieldError, extiende mode, infoTip afuera, error/info mutuamente excluyentes</name>
  <files>src/components/forms/types.ts, src/components/forms/fieldset.tsx, src/components/forms/index.ts</files>
  <action>
Reemplazar el contenido completo de `src/components/forms/types.ts` por:

```typescript
import { FieldErrorProps } from "@/modules/forms";
import { ColorUI, SizeUI, VariantUI } from "@/types/ui";

export type FieldVariant = VariantUI;

/**
 * Solo brand + neutral. Los colores de feedback (`success`/`warning`/`danger`/`info`) NO son
 * seleccionables via prop -- `Fieldset` deriva `danger` del estado del control vinculado
 * (ver `fieldset.tsx`), nunca se elige a mano.
 */
export type FieldColor = Exclude<ColorUI, "success" | "warning" | "danger" | "info">;

export type FieldSize = Exclude<SizeUI, "xs" | "xl">;

export type FieldLabelPosition = "outside" | "inside";

/** Mismo union que `FieldError` (`@/modules/forms`) -- gatea la visibilidad del error Y de `errorTip`. */
export type FieldMode = FieldErrorProps["mode"];
```

Reemplazar el contenido completo de `src/components/forms/fieldset.tsx` por:

```tsx
"use client";
import { cn } from "@/helpers/cn";
import { ControlStore, FieldError, FormControl, useControlContext, ValidatorError } from "@/modules/forms";
import React from "react";
import { useStore } from "zustand";
import { FieldColor, FieldLabelPosition, FieldMode, FieldSize, FieldVariant } from "./types";
import { fieldsetVariants } from "./variants";

/**
 * Snapshot estable para el caso sin `name`/`control` resuelto (mismo patrón que
 * `emptyControlStore` de `FieldError`, `src/modules/forms/components/field-error.tsx`).
 * CRÍTICO: es una constante módulo-level reusada en cada llamada a `getState`/`getInitialState`.
 * `Fieldset` (a diferencia de `FieldError`) se suscribe SIN selector -- si `getState` devolviera
 * un objeto literal nuevo por llamada, `useSyncExternalStore` vería una referencia distinta en
 * cada invocación y entraría en loop de re-render infinito.
 */
const EMPTY_CONTROL_STATE = { error: null, isTouched: false, isDirty: false } as unknown as FormControl;

const emptyControlStore: ControlStore = {
	getState: () => EMPTY_CONTROL_STATE,
	getInitialState: () => EMPTY_CONTROL_STATE,
	subscribe: () => () => {},
	setState: () => {},
};

export type FieldsetProps = React.ComponentProps<"fieldset"> & {
	/**
	 * Nombre del campo cuyo control se resuelve desde el contexto de forms (`useControlContext`,
	 * mismo mecanismo que `FieldError`/`Input`). Se reenvía también al atributo HTML nativo `name`
	 * del `<fieldset>` (dual-purpose, igual que `Input` hace con su propio `name`).
	 */
	name?: string;

	/**
	 * Store de control externo. Mismo tipo que el `store?: ControlStore` de `FieldError` --
	 * naming inconsistente preexistente en el módulo, no resuelto acá (fuera de alcance). `Fieldset`
	 * usa `control` (nombre de `Input`) porque normalmente se compone junto a un field primitive
	 * pasándole el MISMO store bajo el MISMO nombre de prop.
	 */
	control?: ControlStore;

	variant?: FieldVariant;

	size?: FieldSize;

	/** Solo brand + neutral -- ver `FieldColor`. El color de feedback (`danger`) se deriva del control. */
	color?: FieldColor;

	labelPosition?: FieldLabelPosition;

	label?: React.ReactNode;

	/**
	 * Modo de disparo del error -- mismo union que `FieldErrorProps["mode"]` (`@/modules/forms`).
	 * Gatea el color `danger` del box, el `<FieldError>` interno por defecto, Y `errorTip` (la
	 * extensión manual respeta el mismo gate, nunca se dispara fuera de él). Default `"on-any"`
	 * (tocado O modificado) -- mismo default que `FieldError`.
	 */
	mode?: FieldMode;

	/**
	 * Recibe el `FormControl` resuelto (via `name`/`control`) cuando se usa la forma función --
	 * reactivo por construcción, ya que `Fieldset` se suscribe al control con `useStore`. Sin
	 * binding resuelto, recibe el snapshot vacío `EMPTY_CONTROL_STATE`. Se renderiza AFUERA del
	 * box, en el mismo slot que el error, y sólo cuando NO hay error visible (mutuamente
	 * excluyente con el error -- ver `mode`).
	 */
	infoTip?: React.ReactNode | ((control: FormControl) => React.ReactNode);

	/**
	 * Extensión/override MANUAL del error: si se provee (string/node o función), reemplaza el
	 * `<FieldError>` que `Fieldset` renderiza por defecto para el control vinculado (que ya trae
	 * su propia traducción i18n -- sin `errorTip`, el error NUNCA se muestra como clave cruda).
	 * Comparte el mismo gate que el color `danger` (`mode` + error presente) -- la forma función
	 * sólo se invoca cuando ese gate está activo, por eso el parámetro es `NonNullable`.
	 */
	errorTip?: React.ReactNode | ((error: NonNullable<ValidatorError>) => React.ReactNode);

	startContent?: React.ReactNode;

	endContent?: React.ReactNode;
};

export function Fieldset({
	className,
	name,
	control,
	variant,
	size,
	color = "neutral",
	labelPosition = "outside",
	label,
	mode = "on-any",
	infoTip,
	errorTip,
	startContent,
	endContent,
	ref,
	children,
	...props
}: FieldsetProps) {
	const controlContext = useControlContext<ControlStore>(name || "");
	const resolvedControl = control ?? controlContext ?? emptyControlStore;
	const state = useStore(resolvedControl);

	// Mismo ladder que el default de `mode` en FieldError (field-error.tsx) -- duplicado deliberado,
	// no extraído a un helper compartido (el módulo no tiene ese precedente hoy, D-06 no lo pide).
	let modeAllows: boolean;
	if (mode === "never") modeAllows = false;
	else if (mode === "always") modeAllows = true;
	else if (mode === "on-dirty") modeAllows = state.isDirty;
	else if (mode === "on-touched") modeAllows = state.isTouched;
	else modeAllows = state.isDirty || state.isTouched; // "on-any"

	const hasVisibleError = Boolean(state.error) && modeAllows;
	const resolvedColor: FieldColor | "danger" = hasVisibleError ? "danger" : color;

	// Error XOR info: info sólo se calcula/renderiza cuando NO hay error visible.
	const infoContent = !hasVisibleError && (typeof infoTip === "function" ? infoTip(state) : infoTip);

	// errorTip es una extensión/override manual (ver FieldsetProps) -- si el consumidor lo provee,
	// gana sobre el <FieldError> por defecto. Comparte el gate `hasVisibleError` (mode incluido): la
	// forma función sólo se invoca cuando hay error visible, nunca ve `null`.
	const errorOverrideContent = hasVisibleError && (typeof errorTip === "function" ? (state.error ? errorTip(state.error) : null) : errorTip);

	return (
		<fieldset ref={ref} name={name} className={cn("flex flex-col gap-2xs border-0 p-0 disabled:pointer-events-none disabled:opacity-60", className)} {...props}>
			{/* Nombre accesible real del grupo — única fuente para AT. <legend> solo puede ser hijo
			    directo de <fieldset>, y "inside" pide el label DENTRO del box con su propio border/bg,
			    así que el label VISIBLE se duplica más abajo (afuera o adentro del box), marcado aria-hidden. */}
			{label && <legend className="sr-only">{label}</legend>}

			{labelPosition === "outside" && label && (
				<span aria-hidden className="px-2xs text-label text-foreground/70">
					{label}
				</span>
			)}

			<div className={cn(fieldsetVariants({ variant, size }), `color-${resolvedColor}`)}>
				{labelPosition === "inside" && label && (
					<span aria-hidden className="block text-label text-(--ui-bg)">
						{label}
					</span>
				)}

				<div className="flex items-center gap-sm">
					{startContent && <span className="shrink-0 text-(--ui-bg)">{startContent}</span>}
					<div className="min-w-0 flex-1">{children}</div>
					{endContent && <span className="shrink-0 text-(--ui-bg)">{endContent}</span>}
				</div>
			</div>

			{hasVisibleError ? (
				errorTip !== undefined ? (
					errorOverrideContent && (
						<p role="alert" className="text-label text-danger">
							{errorOverrideContent}
						</p>
					)
				) : (
					<FieldError store={resolvedControl} mode={mode} className="block text-label text-danger" />
				)
			) : (
				infoContent && <p className="text-label text-foreground/60">{infoContent}</p>
			)}
		</fieldset>
	);
}
```

Editar `src/components/forms/index.ts` agregando `FieldMode` al re-export de tipos (mismo patrón que los demás `Field*`):

```typescript
export { Fieldset, type FieldsetProps } from "./fieldset";
export type { FieldColor, FieldLabelPosition, FieldMode, FieldSize, FieldVariant } from "./types";
export { fieldsetVariants } from "./variants";
```

`variants.ts` NO cambia -- `fieldsetVariants` sigue sin eje `color`/`mode` (el color entra por CSS class, D-09; `mode` no es un eje visual de CVA).
  </action>
  <verify>
    <automated>bunx tsc --noEmit</automated>
    <automated>bunx eslint src</automated>
    <automated>curl -s -o /dev/null -w "%{http_code}" http://localhost:3001/showcase/form | grep -q 200</automated>
  </verify>
  <done>`bunx tsc --noEmit` y `bunx eslint src` sin errores nuevos. `Fieldset` acepta `mode` (mismo union que `FieldErrorProps["mode"]`, default `"on-any"`); sin `errorTip`, renderiza `<FieldError>` (traducido) cuando hay error visible; con `errorTip`, lo usa en su lugar (mismo gate). `infoTip` sólo se muestra cuando NO hay error visible, renderizado en el mismo slot AFUERA del box que antes usaba el error (nunca ambos a la vez). Pasar `color="danger"` sigue siendo error de compilación (sin cambios, `FieldColor` intacto). `curl http://localhost:3001/showcase/form` responde 200 (requiere `bun dev` corriendo en :3001).</done>
</task>

<task type="auto">
  <name>Task 3 (Parte C): Showcase — filas label-inside espejo en Variant/Size + error traducido en Tips</name>
  <files>src/app/(dev)/showcase/form/components/fieldset-section.tsx</files>
  <action>
Reemplazar el contenido completo de `fieldset-section.tsx`:

1. Actualizar el párrafo introductorio para mencionar que `Fieldset` ahora renderiza `<FieldError>` por defecto y que `infoTip`/error comparten el mismo slot afuera del box, mutuamente excluyentes.
2. Grupo "Variant": debajo de la fila existente (`labelPosition="outside"`), agregar un sub-heading `<p className="text-label text-foreground/50">labelPosition="inside"</p>` seguido de una fila espejo idéntica (mismo `VARIANTS.map`, mismo `color="primary"`) pero con `labelPosition="inside"`. Etiquetar también la fila existente con su propio sub-heading `labelPosition="outside"` para que ambas filas sean comparables a simple vista. Usar `key` prefijado (`outside-${variant}` / `inside-${variant}`) para evitar colisión de keys entre las dos filas.
3. Grupo "Size": mismo patrón -- sub-heading + fila espejo `labelPosition="inside"` debajo de la fila `labelPosition="outside"` existente, mismo `color="secondary"`, keys prefijadas.
4. Grupo "Color": sin cambios.
5. Grupo "infoTip / errorTip": el ejemplo "Username" (`control={errorControl.store}`) elimina la prop `errorTip={(error) => \`⚠ ${error.key}\`}` por completo -- sin `errorTip`, `Fieldset` renderiza su `<FieldError>` por defecto, que traduce la clave (ya no se ve la clave cruda). Los otros dos ejemplos (Email `infoTip` estático, Search `infoTip` función con contador en vivo) quedan igual en su lógica -- sólo se benefician automáticamente del reposicionamiento afuera del box que ya viene de Task 2 (sin cambios de código acá).

Mantener `"use client"` al tope del archivo, `fieldClass`, `VARIANTS`/`BRAND_COLORS`/`SIZES`, el `errorControl`/`charCountControl` vía `useFormControl`, y el `useEffect` con `[errorControl.store]` (no `[errorControl]`) exactamente como están -- ninguno de esos cambia.
  </action>
  <verify>
    <automated>bunx tsc --noEmit</automated>
    <automated>bunx eslint src</automated>
    <automated>curl -s -o /dev/null -w "%{http_code}" http://localhost:3001/showcase/form | grep -q 200</automated>
  </verify>
  <done>`bunx tsc --noEmit` y `bunx eslint src` sin errores nuevos; `curl http://localhost:3001/showcase/form` responde 200; visualmente, los grupos "Variant" y "Size" muestran DOS filas cada uno, claramente etiquetadas `labelPosition="outside"` / `labelPosition="inside"`, visualmente distinguibles entre sí; el ejemplo "Username" del grupo Tips nace con el box en `color-danger` y el texto de error TRADUCIDO (no la clave `forms.min_length` cruda) visible sin interacción, vía el `<FieldError>` por defecto de `Fieldset`.</done>
</task>

</tasks>

## Fuera de alcance

- Estilizar los field primitives (`Input`/`Select`/`Textarea`/`Checkbox`/`Radio`) -- headless hasta Phase 13 (D-18).
- Renombrar `FieldError.store` -> `control`, o `Input.control` -> `store` -- inconsistencia preexistente documentada (260715-3ed), no resuelta acá (constraint explícito del brief).
- Cerrar el hueco residual de un `.refine(async)` suelto sin `.meta({ async: true })` en `getRootError` -- ya es un anti-pattern documentado en AGENTS.md (D-28), y cerrarlo requeriría invocar el schema (el mismo problema que se está arreglando). Ningún schema real del repo cae en ese hueco hoy.
- Memoizar `getRootError`/`schemaHasAsyncLeaf` -- el walk es sync/estructural, costo despreciable frente al round-trip de red que evita; memoizar agregaría complejidad sin beneficio medible (decisión justificada en Parte A).
- Actualizar AGENTS.md -- el texto existente sobre "sync-only, se traga el $ZodAsyncError" sigue siendo comportamentalmente correcto post-fix (la pasada raíz se sigue omitiendo para schemas async); sólo cambió el MECANISMO interno (guard estático en vez de depender del catch), que no era un dato de spec sino un bug no documentado.
- Construir `TextField`/`SelectField` u otros wrappers que compongan `Fieldset` -- fuera de alcance de esta pasada.
- Tocar `src/app/(dev)/showcase/form/page.tsx` -- ya está correcto desde pasadas anteriores.

## Criterio de aceptación

- Script de regresión (Task 1) imprime `PASS`: `getRootError` invoca CERO veces el cuerpo de un refine async marcado, en cualquier cantidad de re-agregaciones; el root-refine sync (cross-field) sigue funcionando sin cambios.
- `bunx tsc --noEmit` y `bunx eslint src` sin errores nuevos en todo el repo tras las 3 tareas.
- `Fieldset` consume `<FieldError>` por defecto (error traducido, no clave cruda); `errorTip` sigue disponible como override manual con el mismo gate; `infoTip` vive afuera del box; error e info son mutuamente excluyentes; `mode` gatea todo lo anterior con el mismo union que `FieldErrorProps["mode"]`; `color` default sigue siendo `"neutral"`.
- `/showcase/form` responde 200; los grupos Variant y Size muestran comparación `outside`/`inside` lado a lado (una fila cada modo, claramente etiquetadas); el ejemplo Username de Tips muestra el error real traducido sin interacción del usuario.
</content>
