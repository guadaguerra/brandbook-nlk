import { ZodType } from "zod"
import { StoreApi } from "zustand"
import { createArray } from "../contexts/array"
import { createControl } from "../contexts/control"
import { createObject } from "../contexts/object"
import { AbstractStore } from "../types/abstract"
import { DebounceFn, DebounceMapFn } from "../types/common"
import { FormObjectSchema } from "../types/object"
import { getArrayElement, getObjectShape, getSchemaKind } from "./zod-adapter"

/**
 * Materializa el store correcto para un field schema (D-36 -- anidamiento Zod-native): `z.object(...)`
 * -> `createObject` anidado, `z.array(...)` -> `createArray` anidado, resto (escalar / intersección del
 * split async) -> `createControl`. El debounce de los hijos anidados se keyea por path punteado
 * (`address.street`, `tags.0`) sobre el MISMO `Map` raíz del hook -- sin crear hooks nuevos por nivel.
 * `initialValue` (del `.default()` del object/array padre, jerarquía superior D-35) siembra el valor;
 * si es `undefined`, cada hijo cae a su propio `.default()`.
 *
 * La agregación (`getObjectState`/`getArrayState`), el sync-chain (`syncFromChild` via `parent`) y
 * `getControlByPath` (dot-path) ya soportan cualquier profundidad -- esto sólo elige QUÉ store crear.
 * Importa `createObject`/`createArray` de `contexts/`, que a su vez usan este dispatcher: el ciclo se
 * resuelve en runtime (las funciones se llaman al construir el form, nunca en la evaluación del módulo).
 */
export function materializeField(name: string | number, schema: ZodType<any>, parent: StoreApi<any>, debounce: DebounceMapFn | undefined, initialValue: unknown): AbstractStore<any> {
	const key = String(name)
	const kind = getSchemaKind(schema)

	// El cast a AbstractStore<any> es por varianza: `createArray` devuelve FormArrayStore<any> y la unión
	// AbstractStore normaliza el element a `unknown` (controls invariante). Los 3 kinds son AbstractStore
	// válidos en runtime -- el cast sólo satisface al type checker.
	if (kind === "object") {
		const nested: DebounceMapFn | undefined = debounce && ((sub, fn, delay) => debounce(`${key}.${sub}`, fn, delay))
		return createObject(getObjectShape(schema) as FormObjectSchema<any>, { name: key, parent, debounce: nested, zodSchema: schema, defaults: initialValue as Record<string, unknown> | undefined }) as AbstractStore<any>
	}

	if (kind === "array") {
		const nested: DebounceMapFn | undefined = debounce && ((idx, fn, delay) => debounce(`${key}.${idx}`, fn, delay))
		// rootSchema = el ZodArray anidado completo (07.2): habilita `.min/.max/.length/.refine` a nivel
		// array en cualquier profundidad D-36. safeParse ignora los wrappers `.default()`/`.optional()`.
		return createArray(getArrayElement(schema), { name: key, parent, debounce: nested, initial: (initialValue as unknown[] | undefined) ?? [], rootSchema: schema as ZodType<unknown[]> }) as AbstractStore<any>
	}

	const scalar: DebounceFn | undefined = debounce && ((fn, delay) => debounce(key, fn, delay))
	return createControl(schema, { name, parent, debounce: scalar, initialValue }) as AbstractStore<any>
}
