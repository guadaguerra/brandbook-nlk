"use client"
import { useState } from "react"
import { z, ZodArray, ZodType } from "zod"
import { useStore } from "zustand"
import { useShallow } from "zustand/shallow"
import { createArray } from "../contexts/array"
import { FormArray } from "../types/array"
import { useDebounceMap } from "./use-debounce"

/**
 * Hook para manejar un formulario como array con elementos dinámicos.
 * Ideal para listas de elementos donde se pueden agregar, eliminar o reordenar items.
 *
 * Acepta exclusivamente un Zod array schema (D-27, restringido por tipo via `S extends ZodArray<ZodType>`):
 * el `schema.element` (elementSchema uniforme) se pasa directo a `createArray`, que materializa un
 * control por item. El prellenado de items runtime viene exclusivamente de un `.default([...])` a nivel
 * array en el propio schema (D-35), mismo mecanismo que `useFormObject` usa a nivel objeto.
 *
 * @template S - Zod array schema del formulario
 * @param schema - Zod array schema; `z.infer<S>[number]` infiere el tipo de UN elemento
 * @returns Control del formulario array con estado y métodos para manipularlo
 *
 * @example
 * ```typescript
 * const todoArray = useFormArray(z.array(z.string().min(1, "forms.required")).default(["a", "b"]))
 *
 * // Agregar nuevo item
 * todoArray.push("Nueva tarea")
 *
 * // Eliminar item por índice
 * todoArray.remove(0)
 *
 * // Acceder a valores
 * console.log(todoArray.value) // Array de valores
 * ```
 */
export function useFormArray<S extends ZodArray<ZodType>>(schema: S | z.ZodDefault<S>): FormArray<z.infer<S>[number]> {
	const debounceMap = useDebounceMap()

	// El schema puede venir envuelto en `.default([...])` a nivel array (D-35): los items del default
	// siembran el array (jerarquía superior al `.default()` del elemento).
	const def = (schema as unknown as { _zod?: { def?: { type?: string; innerType?: S; defaultValue?: unknown } } })._zod?.def
	const array = (def?.type === "default" && def.innerType ? def.innerType : schema) as S
	const rawDefault = def?.type === "default" ? (typeof def.defaultValue === "function" ? (def.defaultValue as () => unknown)() : def.defaultValue) : undefined
	const initial = (rawDefault as z.infer<S>[number][] | undefined) ?? []

	// schema.element pierde el tipo del elemento (ZodArray<ZodType> -> output unknown); se recupera via z.infer<S>[number]
	const [formArray] = useState(() => createArray(array.element as ZodType<z.infer<S>[number]>, { debounce: debounceMap, initial, rootSchema: array as unknown as ZodType<z.infer<S>[number][]> }))

	const store = useStore(
		formArray,
		useShallow((state) => state)
	)

	return store
}
