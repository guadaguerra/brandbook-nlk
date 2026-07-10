"use client"
import { useState } from "react"
import { useStore } from "zustand"
import { useShallow } from "zustand/shallow"
import { ZodArray } from "zod"
import { zodSyncValidator } from "../functions/zod-adapter"
import { createArray } from "../contexts/array"
import { FormArray } from "../types/array"
import { ArraySchema } from "../types/schema"
import { useDebounceMap } from "./use-debounce"

/**
 * Opciones de configuración para el hook useFormArray.
 *
 * @template T - Tipo de cada elemento del array
 */
export type UseFormArrayProps<T = any> = {
	/** Tiempo de debounce en milisegundos para las validaciones (default: 500ms) */
	debounce?: number
	/** Items iniciales cuando `schema` es un `z.array(elementSchema)` (D-21) */
	initial?: T[]
}

/**
 * Hook para manejar un formulario como array con elementos dinámicos.
 * Ideal para listas de elementos donde se pueden agregar, eliminar o reordenar items.
 *
 * @template T - Tipo de cada elemento del array
 * @param schema - Esquema de configuración del formulario array
 * @param opt - Opciones adicionales de configuración
 * @returns Control del formulario array con estado y métodos para manipularlo
 *
 * @example
 * ```typescript
 * const todoArray = useFormArray({
 *   value: [],
 *   template: { value: '', validators: [Validators.required] }
 * })
 *
 * // Agregar nuevo item
 * todoArray.push({ value: 'Nueva tarea' })
 *
 * // Eliminar item por índice
 * todoArray.removeAt(0)
 *
 * // Acceder a valores
 * console.log(todoArray.value) // Array de valores
 * ```
 */
export function useFormArray<T = any>(schema: ZodArray<any> | ArraySchema<T>, opt: UseFormArrayProps<T> = {}): FormArray<T> {
	const debounceMap = useDebounceMap(opt.debounce || 500)

	const [formArray] = useState(() => {
		if ("safeParse" in schema) {
			const elementSchema = schema.element
			const initialSchema = (opt.initial ?? []).map((item) => ({ value: item, validators: [zodSyncValidator(elementSchema)] })) as ArraySchema<T>
			return createArray(initialSchema, { debounce: opt.debounce == 0 ? undefined : debounceMap, elementSchema })
		}

		return createArray(schema, { debounce: opt.debounce == 0 ? undefined : debounceMap })
	})

	const store = useStore(
		formArray,
		useShallow((state) => state)
	)

	return store
}
